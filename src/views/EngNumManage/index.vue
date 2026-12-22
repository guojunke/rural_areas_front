<template>
  <div class="app-container eng-num">
    <el-card shadow="never">
      <template #header>
        <div class="eng-num_header">
          <span class="eng-num_header_title">{{ route.meta.title }}</span>
          <span class="eng-num_header_summary">标段 {{ summary.tenders }} 个 · 工程量 {{ summary.types }} 条</span>
        </div>
      </template>

      <div class="eng-num_filter">
        <div class="eng-num_filter_item">
          <span class="eng-num_filter_label">标段：</span>
          <el-select
            v-model="filters.tenderId"
            class="eng-num_filter_select"
            placeholder="全部标段"
            clearable
            :loading="tenderOptionsLoading"
          >
            <el-option v-for="item in tenderOptions" :key="item.id" :label="item.tenderName" :value="item.id" />
          </el-select>
        </div>

        <el-button type="primary" :loading="treeLoading" @click="loadTree">搜索</el-button>
        <el-button @click="resetFilter">重置</el-button>

        <div class="eng-num_filter_right">
          <el-button link type="primary" @click="expandAll(true)">展开全部</el-button>
          <el-button link type="primary" @click="expandAll(false)">收起全部</el-button>
          <el-button v-if="userStore.canWrite" type="primary" :icon="Plus" @click="openTenderDialog()">新增标段</el-button>
        </div>
      </div>

      <el-table
        v-loading="treeLoading"
        class="eng-num_table"
        :data="tenderTree"
        :row-key="rowKeyOf"
        :expand-row-keys="expandedRowKeys"
        border
        stripe
        table-layout="auto"
        @expand-change="handleExpandChange"
      >
        <el-table-column type="expand" width="44">
          <template #default="{ row }">
            <div class="eng-num_expand">
              <el-table
                v-if="(row.projectTypeList || []).length"
                class="eng-num_subtable"
                :data="row.projectTypeList"
                border
                size="small"
                table-layout="auto"
              >
                <el-table-column label="工程量名称" min-width="190">
                  <template #default="{ row: record }">
                    <span class="eng-num_type-cell">
                      <span class="eng-num_level eng-num_level_type">工程量</span>
                      <span class="eng-num_name" :title="record.name">{{ record.name }}</span>
                    </span>
                  </template>
                </el-table-column>
                <el-table-column label="类型" min-width="86" align="center">
                  <template #default="{ row: record }">{{ record.typeName || record.type || '—' }}</template>
                </el-table-column>
                <el-table-column label="规格/桥宽" min-width="100" align="center" show-overflow-tooltip>
                  <template #default="{ row: record }">{{ dash(record.standards) }}</template>
                </el-table-column>
                <el-table-column label="工程量/桥长" min-width="100" align="center" show-overflow-tooltip>
                  <template #default="{ row: record }">{{ dash(record.quantity) }}</template>
                </el-table-column>
                <el-table-column label="综合单价" min-width="110" align="center">
                  <template #default="{ row: record }">
                    {{ record.contractPrice === null || record.contractPrice === undefined || record.contractPrice === '' ? '—' : `${record.contractPrice} 元` }}
                  </template>
                </el-table-column>
                <el-table-column label="描述" min-width="160" show-overflow-tooltip>
                  <template #default="{ row: record }">{{ dash(record.description) }}</template>
                </el-table-column>
                <el-table-column label="经纬度" min-width="140" show-overflow-tooltip>
                  <template #default="{ row: record }">{{ coordText(record) }}</template>
                </el-table-column>
                <el-table-column label="复验报告" min-width="200">
                  <template #default="{ row: record }">
                    <div v-if="reportNames(record).length" class="eng-num_report_list">
                      <el-link
                        v-for="(name, reportIndex) in reportNames(record)"
                        :key="`report-${record.id}-${reportIndex}`"
                        :href="getFileUrl(name)"
                        target="_blank"
                        type="primary"
                        class="eng-num_report_link"
                        :title="name"
                      >
                        {{ reportNames(record).length > 1 ? `${reportIndex + 1}. ` : '' }}{{ name }}
                      </el-link>
                    </div>
                    <span v-else>—</span>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="156" align="center">
                  <template #default="{ row: record }">
                    <el-button v-if="userStore.canWrite" size="small" type="success" @click="openTypeDialog(row, record)">编辑</el-button>
                    <el-button v-if="userStore.canWrite" size="small" type="danger" @click="openDeleteDialog('projectType', record, row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <div v-else class="eng-num_expand_empty">暂无工程量，可点击“添加工程量”新增</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="标段类别" min-width="110" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.category) }}</template>
        </el-table-column>
        <el-table-column label="标段编号及名称" min-width="220">
          <template #default="{ row }">
            <span class="eng-num_tender-cell">
              <span class="eng-num_level eng-num_level_tender">标段</span>
              <span class="eng-num_name" :title="row.tenderName" @click="toggleTender(row)">{{ dash(row.tenderName) }}</span>
            </span>
          </template>
        </el-table-column>
        <el-table-column label="中标（成交）单位" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.company) }}</template>
        </el-table-column>
        <el-table-column label="统一社会信用代码" min-width="170" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.creditCode) }}</template>
        </el-table-column>
        <el-table-column label="单位性质" min-width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.companyNature) }}</template>
        </el-table-column>
        <el-table-column label="单位注册地址" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.registeredAddress) }}</template>
        </el-table-column>
        <el-table-column label="单位负责人" min-width="110" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.unitLeader) }}</template>
        </el-table-column>
        <el-table-column label="单位负责人联系方式" min-width="160" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.unitLeaderPhone) }}</template>
        </el-table-column>
        <el-table-column label="项目经理／总监理工程师" min-width="170" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.leader) }}</template>
        </el-table-column>
        <el-table-column label="项目经理／总监理工程师联系方式" min-width="210" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ dash(row.phone) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="250" align="center">
          <template #default="{ row }">
            <el-button v-if="userStore.canWrite" size="small" type="primary" @click="openTypeDialog(row)">添加工程量</el-button>
            <el-button v-if="userStore.canWrite" size="small" type="success" @click="openTenderDialog(row)">编辑</el-button>
            <el-button v-if="userStore.canWrite" size="small" type="danger" @click="openDeleteDialog('tender', row)">删除</el-button>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty :image-size="60" description="暂无标段数据" />
        </template>
      </el-table>
    </el-card>

    <tender-dialog
      v-model="tenderDialogVisible"
      :tender="editingTender"
      :parent-project="tenderParent"
      @saved="handleTenderSaved"
    />
    <project-type-dialog
      v-model="typeDialogVisible"
      :record="editingType"
      :parent="typeParent"
      @saved="handleTypeSaved"
    />
    <delete-dialog v-model="deleteDialogVisible" :target="deleteTarget" @deleted="handleDeleted" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import { getBackendProjectIndex, getProjectList } from '@/api/project';
import { getTendersList } from '@/api/tender';
import { getProjectTypeByTenderId } from '@/api/projectType';
import { getFileUrl } from '@/api/file';
import { useUserStore } from '@/store/user';
import { flattenTenders } from '@/utils/scope';
import TenderDialog from './components/TenderDialog.vue';
import ProjectTypeDialog from './components/ProjectTypeDialog.vue';
import DeleteDialog from './components/DeleteDialog.vue';

const route = useRoute();
const userStore = useUserStore();

/** 后端仍按 标段 -> 父级 的树返回，前端只在内部保留父级 id，界面上不展示 */
const tree = ref([]);
const tenderOptions = ref([]);
const filters = reactive({ tenderId: '' });

const treeLoading = ref(false);
const tenderOptionsLoading = ref(false);
const fallbackProjectId = ref(null);

/** 展开状态存标段 id 字符串，与 el-table 的 expand-row-keys 对应，刷新数据不会错位 */
const expanded = ref(new Set());

const tenderDialogVisible = ref(false);
const editingTender = ref(null);
const tenderParent = ref({});
const typeDialogVisible = ref(false);
const editingType = ref(null);
const typeParent = ref({});
const deleteDialogVisible = ref(false);
const deleteTarget = ref(null);

const tenderTree = computed(() => flattenTenders(tree.value));
const summary = computed(() => ({
  tenders: tenderTree.value.length,
  types: tenderTree.value.reduce((total, tender) => total + (tender.projectTypeList || []).length, 0),
}));
const expandedRowKeys = computed(() => [...expanded.value]);

function rowKeyOf (row) {
  return String(row.id);
}

function dash (value) {
  return value === null || value === undefined || value === '' ? '—' : value;
}

function reportNames (row) {
  return row && Array.isArray(row.recheckReportList) ? row.recheckReportList : [];
}

/** dimension=经度、longitude=纬度（沿用旧系统列名），两者都没填时显示占位符 */
function coordText (row) {
  const lng = row && row.dimension !== null && row.dimension !== undefined && row.dimension !== '' ? row.dimension : '';
  const lat = row && row.longitude !== null && row.longitude !== undefined && row.longitude !== '' ? row.longitude : '';
  if (!lng && !lat) return '—';
  return `${lng || '—'}, ${lat || '—'}`;
}

function expandKey (tenderId) {
  return String(tenderId);
}

function toggleTender (row) {
  const key = expandKey(row.id);
  if (expanded.value.has(key)) expanded.value.delete(key);
  else expanded.value.add(key);
}

/** el-table 点击展开箭头时同步外部展开集合，保证“展开全部/收起全部”与手动点击一致 */
function handleExpandChange (row, expandedRows) {
  const key = expandKey(row.id);
  const opened = Array.isArray(expandedRows) && expandedRows.some((item) => String(item.id) === String(row.id));
  const next = new Set(expanded.value);
  if (opened) next.add(key);
  else next.delete(key);
  expanded.value = next;
}

function expandAll (open) {
  expanded.value = open ? new Set(tenderTree.value.map((tender) => expandKey(tender.id))) : new Set();
}

/** 删除或筛选后清掉已经不存在的标段 id */
function pruneExpanded () {
  const alive = new Set(tenderTree.value.map((tender) => expandKey(tender.id)));
  expanded.value = new Set([...expanded.value].filter((key) => alive.has(key)));
}

/**
 * 返回 tree 中的原始标段节点（tenderTree 是 flattenTenders 生成的副本，
 * 直接改副本不会触发界面更新，刷新工程量时必须改这里）。
 */
function findTender (tenderId) {
  for (const project of tree.value || []) {
    const hit = (project.tenderList || []).find(
      (tender) => String(tender.id) === String(tenderId)
    );
    if (hit) return hit;
  }
  return null;
}

/* ------------------------------ 数据加载 ------------------------------ */

async function loadTree () {
  treeLoading.value = true;
  try {
    const res = await getBackendProjectIndex({ tenderId: filters.tenderId });
    tree.value = (res && res.data) || [];
    pruneExpanded();
  } catch (error) {
    tree.value = [];
  } finally {
    treeLoading.value = false;
  }
}

async function loadTenderOptions () {
  tenderOptionsLoading.value = true;
  try {
    const res = await getTendersList({});
    tenderOptions.value = (res && res.data) || [];
  } catch (error) {
    tenderOptions.value = [];
  } finally {
    tenderOptionsLoading.value = false;
  }
}

/** 新增标段时后端仍需要一个归属 id：优先取当前账号绑定值，超管取列表首项，界面均不展示 */
async function loadFallbackProjectId () {
  const bound = userStore.userInfo && userStore.userInfo.projectId;
  if (bound) {
    fallbackProjectId.value = bound;
    return;
  }
  try {
    const res = await getProjectList();
    const list = (res && res.data) || [];
    fallbackProjectId.value = list.length ? list[0].id : null;
  } catch (error) {
    fallbackProjectId.value = null;
  }
}

function resetFilter () {
  filters.tenderId = '';
  loadTree();
}

/* ------------------------------ 弹窗调度 ------------------------------ */

function openTenderDialog (tender = null) {
  editingTender.value = tender;
  tenderParent.value = tender
    ? { id: tender.projectId, projectName: '' }
    : { id: fallbackProjectId.value, projectName: '' };
  tenderDialogVisible.value = true;
}

function openTypeDialog (tender, record = null) {
  typeParent.value = {
    projectId: tender.projectId,
    tenderId: tender.id,
    tenderName: tender.tenderName,
  };
  editingType.value = record;
  typeDialogVisible.value = true;
  expanded.value.add(expandKey(tender.id));
}

function openDeleteDialog (level, record, tender) {
  deleteTarget.value = {
    level,
    id: record.id,
    name: record.tenderName || record.name,
    tenderId: level === 'projectType' && tender ? tender.id : undefined,
  };
  deleteDialogVisible.value = true;
}

/* ------------------------------ 保存 / 删除后刷新 ------------------------------ */

async function handleTenderSaved (payload = {}) {
  await loadTree();
  const hit = tenderTree.value.find((tender) => tender.tenderName === payload.tenderName);
  if (hit) expanded.value.add(expandKey(hit.id));
  await loadTenderOptions();
}

async function handleTypeSaved (payload = {}) {
  await refreshTenderTypes(payload.tenderId);
}

async function handleDeleted (target) {
  if (target.level === 'projectType') {
    await refreshTenderTypes(target.tenderId);
    return;
  }
  await loadTree();
  await loadTenderOptions();
}

/** 工程量只影响单个标段，用 getByTenderId 精准刷新原始树节点 */
async function refreshTenderTypes (tenderId) {
  if (tenderId === undefined || tenderId === null || tenderId === '') {
    await loadTree();
    return;
  }
  const tender = findTender(tenderId);
  if (!tender) {
    await loadTree();
    return;
  }
  try {
    const res = await getProjectTypeByTenderId({ tenderId });
    tender.projectTypeList = (res && res.data) || [];
  } catch (error) {
    await loadTree();
  }
}

onMounted(async () => {
  await Promise.all([loadTenderOptions(), loadTree()]);
  loadFallbackProjectId().catch(() => {});
});
</script>

<style lang="scss" scoped>
.eng-num_header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  &_title {
    padding-left: 10px;
    border-left: 3px solid var(--cyan);
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.3px;
  }

  &_summary {
    font-size: 13px;
    color: var(--dim);
  }
}

.eng-num_filter {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel2);

  &_item {
    display: flex;
    align-items: center;
  }

  &_label {
    color: var(--muted);
    white-space: nowrap;
  }

  &_select {
    width: 200px;
  }

  &_right {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }
}

.eng-num_table {
  width: 100%;
  min-height: 240px;
  border-radius: 12px;
  overflow: hidden;
}

.eng-num_expand {
  padding: 8px 12px 8px 32px;
  background: var(--panel2);

  &_empty {
    padding: 12px;
    font-size: 13px;
    color: var(--dim);
    text-align: center;
  }
}

.eng-num_subtable {
  width: 100%;
}

.eng-num_tender-cell,
.eng-num_type-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.eng-num_name {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
}

.eng-num_level {
  flex: none;
  padding: 0 6px;
  font-size: 12px;
  line-height: 18px;
  font-family: var(--mono);
  border-radius: 4px;

  &_tender {
    color: var(--amber);
    background: color-mix(in srgb, var(--amber) 12%, var(--panel));
  }

  &_type {
    color: var(--green);
    background: color-mix(in srgb, var(--green) 12%, var(--panel));
  }
}

.eng-num_report_list {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  min-width: 0;
}

/* 每个附件独占一行，超长名称单行省略号；完整名称由 el-link 的 title 在 hover 时显示 */
.eng-num_report_link {
  display: block;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  line-height: 1.4;
  font-size: 12px;
  text-align: left;

  :deep(.el-link__inner) {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}
</style>
