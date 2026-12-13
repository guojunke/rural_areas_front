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

      <div v-loading="treeLoading" class="eng-num_table">
        <div class="eng-num_row eng-num_row_head">
          <span class="eng-num_col eng-num_col_name">名称</span>
          <span class="eng-num_col eng-num_col_type">类型</span>
          <span class="eng-num_col">规格/桥宽</span>
          <span class="eng-num_col">工程量/桥长</span>
          <span class="eng-num_col">综合单价</span>
          <span class="eng-num_col eng-num_col_desc">描述</span>
          <span class="eng-num_col">中标单位</span>
          <span class="eng-num_col">项目经理</span>
          <span class="eng-num_col eng-num_col_phone">项目经理电话</span>
          <span class="eng-num_col eng-num_col_coord">经纬度</span>
          <span class="eng-num_col eng-num_col_report">复验报告</span>
          <span class="eng-num_col eng-num_col_action">操作</span>
        </div>

        <el-empty v-if="!treeLoading && !tenderTree.length" description="暂无标段数据" />

        <div v-for="tender in tenderTree" :key="`tender-${tender.id}`" class="eng-num_sub">
          <div class="eng-num_row eng-num_row_tender">
            <span class="eng-num_col eng-num_col_name">
              <el-icon
                v-if="hasChildren(tender)"
                class="eng-num_arrow"
                :class="{ 'is-expanded': isExpanded('t', tender.id) }"
                @click="toggle('t', tender.id)"
              >
                <ArrowRight />
              </el-icon>
              <el-icon v-else class="eng-num_arrow eng-num_arrow_placeholder"><ArrowRight /></el-icon>
              <span class="eng-num_level eng-num_level_tender">标段</span>
              <span class="eng-num_name" :title="tender.tenderName" @click="toggle('t', tender.id)">
                {{ tender.tenderName }}
              </span>
              <span class="eng-num_count">{{ countOf(tender.projectTypeList) }} 项工程量</span>
            </span>
            <span class="eng-num_col eng-num_col_type">—</span>
            <span class="eng-num_col" :title="tender.standards">{{ dash(tender.standards) }}</span>
            <span class="eng-num_col">—</span>
            <span class="eng-num_col">—</span>
            <span class="eng-num_col eng-num_col_desc" :title="tender.description || tender.title">{{ dash(tender.description || tender.title) }}</span>
            <span class="eng-num_col" :title="tender.company">{{ dash(tender.company) }}</span>
            <span class="eng-num_col" :title="tender.leader">{{ dash(tender.leader) }}</span>
            <span class="eng-num_col eng-num_col_phone" :title="tender.phone">{{ dash(tender.phone) }}</span>
            <span class="eng-num_col eng-num_col_coord">—</span>
            <span class="eng-num_col eng-num_col_report">—</span>
            <span class="eng-num_col eng-num_col_action">
              <el-button v-if="userStore.canWrite" size="small" type="primary" @click="openTypeDialog(tender)">添加工程量</el-button>
              <el-button v-if="userStore.canWrite" size="small" type="success" @click="openTenderDialog(tender)">编辑</el-button>
              <el-button v-if="userStore.canWrite" size="small" type="danger" @click="openDeleteDialog('tender', tender)">删除</el-button>
            </span>
          </div>

          <template v-if="isExpanded('t', tender.id)">
            <div
              v-for="record in tender.projectTypeList || []"
              :key="`type-${record.id}`"
              class="eng-num_row eng-num_row_type"
            >
              <span class="eng-num_col eng-num_col_name eng-num_col_name_type">
                <span class="eng-num_level eng-num_level_type">工程量</span>
                <span class="eng-num_name" :title="record.name">{{ record.name }}</span>
              </span>
              <span class="eng-num_col eng-num_col_type">{{ record.typeName || record.type || '—' }}</span>
              <span class="eng-num_col" :title="record.standards">{{ dash(record.standards) }}</span>
              <span class="eng-num_col" :title="record.quantity">{{ dash(record.quantity) }}</span>
              <span class="eng-num_col">{{ record.contractPrice === null || record.contractPrice === undefined || record.contractPrice === '' ? '—' : `${record.contractPrice} 元` }}</span>
              <span class="eng-num_col eng-num_col_desc" :title="record.description">{{ dash(record.description) }}</span>
              <span class="eng-num_col">—</span>
              <span class="eng-num_col">—</span>
              <span class="eng-num_col eng-num_col_phone">—</span>
              <span class="eng-num_col eng-num_col_coord" :title="coordText(record)">{{ coordText(record) }}</span>
              <span class="eng-num_col eng-num_col_report">
                <template v-if="reportNames(record).length">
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
                </template>
                <template v-else>—</template>
              </span>
              <span class="eng-num_col eng-num_col_action">
                <el-button v-if="userStore.canWrite" size="small" type="success" @click="openTypeDialog(tender, record)">编辑</el-button>
                <el-button v-if="userStore.canWrite" size="small" type="danger" @click="openDeleteDialog('projectType', record, tender)">删除</el-button>
              </span>
            </div>
          </template>
        </div>
      </div>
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
import { ArrowRight, Plus } from '@element-plus/icons-vue';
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

/** 展开状态按标段 id 记录，刷新数据不会错位 */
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

function countOf (list) {
  return (list || []).length;
}

function hasChildren (node) {
  return (node.projectTypeList || []).length > 0;
}

function expandKey (tenderId) {
  return `t:${tenderId}`;
}

function isExpanded (kind, id) {
  return expanded.value.has(expandKey(id));
}

function toggle (kind, id) {
  const key = expandKey(id);
  if (expanded.value.has(key)) expanded.value.delete(key);
  else expanded.value.add(key);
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
$grid-columns: minmax(240px, 1.5fr) 72px 100px 90px 104px minmax(150px, 1.1fr) 130px 90px 118px 140px 190px 210px;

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
  overflow-x: auto;
  min-height: 240px;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: var(--shadow);
}

.eng-num_row {
  display: grid;
  grid-template-columns: $grid-columns;
  align-items: center;
  min-width: 1370px;
  border-bottom: 1px solid var(--line);

  &.eng-num_row_head {
    font-weight: 600;
    color: var(--text);
    background: var(--panel2);
    letter-spacing: 0.3px;
  }

  &.eng-num_row_project {
    background: var(--panel3);
  }

  &:hover:not(.eng-num_row_head) {
    background: var(--panel3);
  }
}

/* 只做视觉分组：容器上加 padding/border 会让内层 grid 变窄，列就与表头错位了 */
.eng-num_sub {
  .eng-num_row_tender {
    background: color-mix(in srgb, var(--amber) 6%, var(--panel));
  }

  .eng-num_row_type {
    background: var(--panel2);
  }
}

.eng-num_col {
  padding: 8px 6px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  border-right: 1px solid var(--line);

  &:last-child {
    border-right: none;
  }
}

.eng-num_col_name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;

  /* 缩进只加在名称单元格里：外层容器加 padding 会让子级 grid 变窄、列对不齐 */
  &_tender {
    padding-left: 0;
  }

  &_type {
    padding-left: 28px;
  }
}

.eng-num_col_desc {
  min-width: 120px;
}

.eng-num_col_phone {
  min-width: 100px;
}

.eng-num_col_coord {
  font-family: var(--mono);
  font-size: 12px;
}

.eng-num_col_report {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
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

.eng-num_col_action {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.eng-num_arrow {
  flex: none;
  font-size: 14px;
  color: var(--dim);
  cursor: pointer;
  transition: transform 0.2s ease;

  &.is-expanded {
    transform: rotate(90deg);
  }

  &_placeholder {
    opacity: 0;
    pointer-events: none;
  }
}

.eng-num_level {
  flex: none;
  padding: 0 6px;
  font-size: 12px;
  line-height: 18px;
  font-family: var(--mono);
  border-radius: 4px;

  &_project {
    color: var(--cyan);
    background: color-mix(in srgb, var(--cyan) 12%, var(--panel));
  }

  &_tender {
    color: var(--amber);
    background: color-mix(in srgb, var(--amber) 12%, var(--panel));
  }

  &_type {
    color: var(--green);
    background: color-mix(in srgb, var(--green) 12%, var(--panel));
  }
}

.eng-num_name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
}

.eng-num_count {
  flex: none;
  font-size: 12px;
  font-family: var(--mono);
  color: var(--dim);
}
</style>
