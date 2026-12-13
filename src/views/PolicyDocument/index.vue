<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">规范政策文件为全局数据，上传时按类型区分，支持多个附件</span>
        </div>
      </template>

      <el-form class="filter_bar" label-position="top" @submit.prevent="handleSearch">
        <el-form-item label="文件名称">
          <el-input
            v-model.trim="filters.keyword"
            class="filter_item"
            placeholder="请输入文件名称关键字"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>

        <el-form-item label="类型">
          <el-select v-model="filters.type" class="filter_item">
            <el-option label="全部" value="" />
            <el-option v-for="item in POLICY_TYPES" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
          <el-button v-if="userStore.canWrite" type="success" :icon="Plus" @click="openAdd">新增</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe table-layout="auto">
        <el-table-column type="index" label="序号" width="64" align="center" :index="indexOf" />
        <el-table-column prop="gmtCreate" label="上传时间" min-width="155" align="center">
          <template #default="{ row }">{{ row.gmtCreate || '--' }}</template>
        </el-table-column>
        <el-table-column prop="fileName" label="文件名称" min-width="180" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.fileName || '--' }}</template>
        </el-table-column>
        <el-table-column prop="type" label="类型" min-width="120" align="center">
          <template #default="{ row }">{{ row.type || '--' }}</template>
        </el-table-column>
        <el-table-column label="附件" width="80" align="center">
          <template #default="{ row }">{{ (row.fileNameList || []).length }}</template>
        </el-table-column>
        <el-table-column label="操作" width="130" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">查看</el-button>
            <el-popconfirm
              title="确认删除该文件记录？"
              width="220"
              confirm-button-text="删除"
              cancel-button-text="取消"
              confirm-button-type="danger"
              @confirm="handleDelete(row)"
            >
              <template #reference>
                <el-button v-if="userStore.canWrite" link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :image-size="60" description="暂无规范政策文件" />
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

    <el-dialog v-model="addVisible" title="新增规范政策文件" width="min(560px, 94vw)" @closed="resetForm">
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="100px">
        <el-form-item label="文件名称" prop="fileName">
          <el-input
            v-model.trim="addForm.fileName"
            maxlength="255"
            placeholder="请输入文件名称"
            clearable
          />
        </el-form-item>

        <el-form-item label="类型" prop="type">
          <el-select v-model="addForm.type" placeholder="请选择类型" class="dialog_item">
            <el-option v-for="item in POLICY_TYPES" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>

        <el-form-item label="附件" prop="fileList">
          <el-upload
            v-model:file-list="addForm.fileList"
            multiple
            :auto-upload="false"
            action="#"
          >
            <el-button :icon="UploadFilled">选择文件</el-button>
            <template #tip>
              <div class="upload_tip">支持多个文件，提交时以同名多部件 files 上传</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAdd">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" :title="detail && detail.fileName" width="min(560px, 94vw)">
      <el-descriptions v-if="detail" :column="1" border size="small">
        <el-descriptions-item label="文件名称">{{ detail.fileName || '--' }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ detail.type || '--' }}</el-descriptions-item>
        <el-descriptions-item label="上传时间">{{ detail.gmtCreate || '--' }}</el-descriptions-item>
        <el-descriptions-item label="附件">
          <div v-if="detailFiles.length" class="attachment_list">
            <a
              v-for="name in detailFiles"
              :key="name"
              class="attachment_link"
              :href="getFileUrl(name)"
              :download="name"
            >
              {{ name }}
            </a>
          </div>
          <span v-else class="attachment_empty">无附件</span>
        </el-descriptions-item>
      </el-descriptions>

      <template #footer>
        <el-button type="primary" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Plus, RefreshLeft, Search, UploadFilled } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/user';
import {
  POLICY_TYPES,
  addPolicyDocument,
  deletePolicyDocument,
  listPolicyDocumentData,
} from '@/api/policyDocument';
import { getFileUrl } from '@/api/file';

const userStore = useUserStore();
const route = useRoute();

const loading = ref(false);
const submitting = ref(false);
const tableData = ref([]);
const total = ref(0);
const addVisible = ref(false);
const detailVisible = ref(false);
const detail = ref(null);
const addFormRef = ref();

const filters = reactive({
  keyword: '',
  type: '',
});
const page = reactive({
  pageNum: 1,
  pageSize: 20,
});
const addForm = reactive({
  fileName: '',
  type: '',
  fileList: [],
});

const detailFiles = computed(() => (detail.value && detail.value.fileNameList) || []);

const addRules = {
  fileName: [{ required: true, message: '请输入文件名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  fileList: [
    {
      required: true,
      validator: (rule, value, callback) => {
        if (!value || !value.length) {
          callback(new Error('请至少选择一个附件'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
};

function indexOf (index) {
  return (page.pageNum - 1) * page.pageSize + index + 1;
}

async function getList () {
  loading.value = true;
  try {
    const res = await listPolicyDocumentData({
      pageNum: page.pageNum,
      pageSize: page.pageSize,
      keyword: filters.keyword,
      type: filters.type,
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
  filters.keyword = '';
  filters.type = '';
  page.pageNum = 1;
  getList();
}

function openAdd () {
  resetForm();
  addVisible.value = true;
}

function resetForm () {
  addForm.fileName = '';
  addForm.type = '';
  addForm.fileList = [];
  addFormRef.value && addFormRef.value.clearValidate();
}

async function handleAdd () {
  const valid = await addFormRef.value.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    const files = addForm.fileList.map((item) => item.raw).filter(Boolean);
    await addPolicyDocument({
      fileName: addForm.fileName,
      type: addForm.type,
      files,
    });
    ElMessage.success('添加成功');
    addVisible.value = false;
    page.pageNum = 1;
    getList();
  } catch (e) {
    // 拦截器已提示
  } finally {
    submitting.value = false;
  }
}

function openDetail (row) {
  detail.value = row;
  detailVisible.value = true;
}

async function handleDelete (row) {
  try {
    await deletePolicyDocument({ id: row.id });
    ElMessage.success('删除成功');
    if (tableData.value.length === 1 && page.pageNum > 1) page.pageNum -= 1;
    getList();
  } catch (e) {
    // 拦截器已提示
  }
}

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.panel_header {
  display: flex;
  flex-wrap: wrap;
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
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0 12px;
  margin-bottom: 4px;
  padding: 10px 12px 4px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel2);

  :deep(.el-form-item) {
    margin-bottom: 10px;
  }

  :deep(.el-form-item__label) {
    display: block;
    float: none;
    width: auto !important;
    padding: 0 0 6px;
    line-height: 1.4;
  }

  :deep(.el-form-item__content) {
    margin-left: 0 !important;
    line-height: normal;
  }
}

.filter_item {
  width: clamp(160px, 18vw, 220px);
}

.dialog_item {
  width: 100%;
  max-width: 320px;
}

.pager {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 16px;
}

:deep(.el-table) {
  width: 100%;
}

.upload_tip {
  font-size: 12px;
  color: var(--dim);
}

.attachment_list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}

.attachment_link {
  color: var(--cyan);
  word-break: break-all;
}

.attachment_empty {
  color: var(--dim);
}

@media (max-width: 720px) {
  .panel_header {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
