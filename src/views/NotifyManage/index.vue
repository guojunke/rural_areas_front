<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">数据由监理端发起、施工单位回复后同步{{ userStore.canWrite ? '，超管/业主可删除' : '，当前角色仅支持查看' }}</span>
        </div>
      </template>

      <!-- 筛选区：标段 / 状态 -->
      <el-form class="filter_bar" :inline="true" label-width="0" @submit.prevent="handleSearch">
        <el-form-item label="标段">
          <el-select
            v-model="filters.tenderId"
            placeholder="全部标段"
            clearable
            class="filter_item"
            :loading="tenderLoading"
          >
            <el-option
              v-for="item in tenders"
              :key="item.id"
              :label="item.tenderName || '--'"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="状态">
          <el-select v-model="filters.status" class="filter_item">
            <el-option
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column prop="serialNo" label="编号" width="90" align="center">
          <template #default="{ row }">{{ row.serialNo || '--' }}</template>
        </el-table-column>
        <el-table-column prop="tenderName" label="标段" min-width="140" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.tenderName || '--' }}</template>
        </el-table-column>
        <el-table-column prop="title" label="通知事项" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">{{ row.title || '--' }}</template>
        </el-table-column>
        <el-table-column prop="statusName" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ row.statusName || '--' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.content || '--' }}</template>
        </el-table-column>
        <el-table-column prop="issuerName" label="发起人" width="110" align="center">
          <template #default="{ row }">{{ row.issuerName || '--' }}</template>
        </el-table-column>
        <el-table-column prop="submitTime" label="最近提交" width="160" align="center">
          <template #default="{ row }">{{ row.submitTime || '--' }}</template>
        </el-table-column>
        <el-table-column label="附件" width="70" align="center">
          <template #default="{ row }">{{ (row.fileNameList || []).length }}</template>
        </el-table-column>
        <el-table-column :label="'操作'" :width="userStore.canWrite ? 140 : 90" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">查看</el-button>
            <el-button
              v-if="userStore.canWrite"
              link
              type="danger"
              @click="handleDelete(row)"
            >删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :image-size="60" description="暂无通知单" />
        </template>
      </el-table>

      <el-pagination
        v-model:current-page="page.pageNum"
        v-model:page-size="page.pageSize"
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        @current-change="getList"
        @size-change="handleSizeChange"
      />
    </el-card>

    <!-- 详情：展示通知单基本信息 + 各轮发起/回复及附件 -->
    <el-dialog v-model="detailVisible" title="通知单信息" width="720px">
      <el-descriptions v-if="detail" :column="1" border size="small">
        <el-descriptions-item label="编号">{{ detail.serialNo || '--' }}</el-descriptions-item>
        <el-descriptions-item label="标段">{{ detail.tenderName || '--' }}</el-descriptions-item>
        <el-descriptions-item label="通知事项">{{ detail.title || '--' }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ detail.statusName || '--' }}</el-descriptions-item>
        <el-descriptions-item label="发起人">{{ detail.issuerName || '--' }}</el-descriptions-item>
        <el-descriptions-item label="最近提交">{{ detail.submitTime || '--' }}</el-descriptions-item>
      </el-descriptions>

      <div v-if="detail" class="rounds">
        <div v-for="entry in detail.entries" :key="entry.round" class="round_item">
          <div class="round_head">
            <span class="round_tag">{{ entry.round === 1 ? '发起' : '回复' }} · 第 {{ entry.round }} 轮</span>
            <span class="round_time">{{ entry.submitTime }}</span>
          </div>
          <div class="round_content">{{ entry.content }}</div>
          <div v-if="entry.userName" class="round_meta">提交人：{{ entry.userName }}</div>
          <div v-if="entry.reviewComment" class="round_meta">审核意见：{{ entry.reviewComment }}（{{ entry.reviewerName || '--' }}）</div>
          <div v-if="(entry.fileNameList || []).length" class="attachment_list">
            <a
              v-for="name in entry.fileNameList"
              :key="name"
              class="attachment_link"
              :href="getFileUrl(name)"
              :download="name"
              :title="name"
            >{{ name }}</a>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button type="primary" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { RefreshLeft, Search } from '@element-plus/icons-vue';
import { deleteAdminNotice, getAdminNoticeDetail, listAdminNotice } from '@/api/adminNotice';
import { getFileUrl } from '@/api/file';
import { useUserStore } from '@/store/user';
import { loadTenders, projectIdOf } from '@/utils/scope';

const route = useRoute();
const userStore = useUserStore();

const STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '待回复', value: 'pending' },
  { label: '待审核', value: 'replied' },
  { label: '已通过', value: 'approved' },
  { label: '已驳回', value: 'rejected' },
];
const statusOptions = STATUS_OPTIONS;

const loading = ref(false);
const tenderLoading = ref(false);
const tableData = ref([]);
const total = ref(0);
const tenders = ref([]);
const detailVisible = ref(false);
const detail = ref(null);

const filters = reactive({
  tenderId: '',
  status: '',
});
const page = reactive({
  pageNum: 1,
  pageSize: 20,
});

function statusTagType (status) {
  const map = {
    pending: 'warning',
    replied: 'primary',
    approved: 'success',
    rejected: 'danger',
  };
  return map[status] || 'info';
}

/** 加载当前账号可见的全部标段 */
async function fetchTenderList () {
  tenderLoading.value = true;
  try {
    tenders.value = await loadTenders();
  } catch (e) {
    tenders.value = [];
  } finally {
    tenderLoading.value = false;
  }
}

async function getList () {
  loading.value = true;
  try {
    const res = await listAdminNotice({
      pageNum: page.pageNum,
      pageSize: page.pageSize,
      projectId: projectIdOf(filters.tenderId, tenders.value),
      tenderId: filters.tenderId,
      status: filters.status,
    });
    const data = (res && res.data) || {};
    tableData.value = data.dataList || [];
    total.value = data.total || 0;
  } catch (e) {
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

function handleSearch () {
  page.pageNum = 1;
  getList();
}

function handleSizeChange () {
  page.pageNum = 1;
  getList();
}

function handleReset () {
  filters.tenderId = '';
  filters.status = '';
  page.pageNum = 1;
  fetchTenderList();
  getList();
}

async function openDetail (row) {
  detail.value = null;
  detailVisible.value = true;
  try {
    const res = await getAdminNoticeDetail(row.id);
    detail.value = (res && res.data) || null;
  } catch (e) {
    detailVisible.value = false;
  }
}

async function handleDelete (row) {
  if (!userStore.canWrite) return;
  const label = row.title ? `「${row.title}」` : `编号 ${row.serialNo || row.id}`;
  try {
    await ElMessageBox.confirm(`确定删除通知单 ${label} 吗？删除后不可恢复。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  try {
    await deleteAdminNotice(row.id);
    ElMessage.success('删除成功');
    // 删除后回到第一页重新拉取，避免当前页空列表
    if (tableData.value.length === 1 && page.pageNum > 1) {
      page.pageNum -= 1;
    }
    getList();
  } catch (e) {
    // 请求层已统一提示错误
  }
}

onMounted(() => {
  fetchTenderList();
  getList();
});
</script>

<style lang="scss" scoped>
.panel_header {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.panel_title {
  padding-left: 10px;
  border-left: 3px solid var(--cyan);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.3px;
}

.panel_hint {
  font-size: 12px;
  color: var(--dim);
}

.filter_bar {
  margin-bottom: 4px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel2);
}

.filter_item {
  width: 180px;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.attachment_list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.attachment_link {
  color: var(--cyan);
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rounds {
  margin-top: 16px;
  max-height: 420px;
  overflow-y: auto;
}

.round_item {
  padding: 10px 12px;
  margin-bottom: 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel2);
}

.round_head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.round_tag {
  font-size: 13px;
  font-weight: 600;
  color: var(--cyan);
}

.round_time {
  font-size: 12px;
  color: var(--dim);
}

.round_content {
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}

.round_meta {
  margin-top: 4px;
  font-size: 12px;
  color: var(--dim);
}
</style>
