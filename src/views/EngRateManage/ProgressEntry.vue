<template>
  <div class="rate_panel">
    <!-- 筛选区：标段 / 工程类型（契约 2.5 getTenderProgressList） -->
    <el-form class="rate_filter" inline @submit.prevent="handleSearch">
      <el-form-item label="标段" required>
        <el-select
          v-model="query.tenderId"
          placeholder="请选择标段"
          clearable
          style="width: 160px"
          @change="handleTenderChange"
        >
          <el-option
            v-for="item in tenders"
            :key="item.id"
            :label="item.tenderName"
            :value="item.id"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="工程类型">
        <el-select
          v-model="query.type"
          placeholder="全部类型"
          clearable
          style="width: 140px"
          @change="handleTypeChange"
        >
          <el-option
            v-for="item in typeOptions"
            :key="item.type"
            :label="item.typeName"
            :value="item.type"
          />
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 选中类型时直接展示服务端字典，进度项名称完全来自 getProcessItems，前端不维护任何映射表 -->
    <p v-if="typeHint" class="rate_hint">
      <el-icon><InfoFilled /></el-icon>
      「{{ typeLabel }}」的进度项字典：{{ typeHint }}
    </p>

    <div v-loading="loading" class="rate_groups">
      <el-empty v-if="!groups.length && searched && !loading" description="该标段下暂无符合条件的工程量" />

      <section v-for="(group, gi) in groups" :key="`${group.type}-${gi}`" class="rate_group">
        <div class="rate_group_head">
          <span class="rate_group_name">{{ group.name || typeLabelOf(group.type) }}</span>
          <el-tag size="small" type="info">{{ group.type }}</el-tag>
          <span class="rate_group_count">{{ (group.projectTypes || []).length }} 项工程量</span>
        </div>

        <el-table :data="group.projectTypes || []" border size="small" class="rate_table">
          <el-table-column prop="tenderName" label="标段" min-width="90" align="center" />
          <el-table-column prop="name" label="工程量名称" min-width="120" align="center" show-overflow-tooltip />
          <el-table-column prop="standards" label="规格" min-width="110" align="center">
            <template #default="{ row }">{{ row.standards || '--' }}</template>
          </el-table-column>

          <!-- 动态列：字典里有几个进度项就渲染几列 -->
          <el-table-column
            v-for="col in columnsOf(group)"
            :key="col.key"
            :label="col.label"
            min-width="92"
            align="center"
          >
            <template #header>
              <div class="rate_col_head">
                <span class="ellipsis">{{ col.label }}</span>
                <span v-if="col.unit" class="rate_col_unit">{{ col.unit }}</span>
              </div>
            </template>
            <template #default="{ row }">
              <div class="rate_cell">
                <span class="rate_cell_total">累计 {{ numOf(row, col.key, 'totalNum') }}{{ col.unit || '' }}</span>
                <span class="rate_cell_day">昨日 {{ numOf(row, col.key, 'dayNum') }}{{ col.unit || '' }}</span>
              </div>
            </template>
          </el-table-column>

          <el-table-column v-if="columnsOf(group).length" label="操作" width="112" align="center">
            <template #default="{ row }">
              <el-button v-if="userStore.canWrite" type="primary" size="small" @click="handleUpdate(group, row)">更新进度</el-button>
            </template>
          </el-table-column>
        </el-table>
      </section>
    </div>

    <ProgressUpdateDialog
      v-model:visible="dialogVisible"
      :row="dialogRow"
      :columns="dialogColumns"
      @saved="loadList"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useUserStore } from '@/store/user';
import { ElMessage } from 'element-plus';
import { InfoFilled } from '@element-plus/icons-vue';
import { getAllProjectType } from '@/api/projectType';
import { getProcessItems, getTenderProgressList } from '@/api/progress';
import { loadTenders, projectIdOf } from '@/utils/scope';
import ProgressUpdateDialog from './ProgressUpdateDialog.vue';

const userStore = useUserStore();
const query = reactive({
  tenderId: '',
  type: '',
});

const tenders = ref([]);
const typeMap = ref({});
const groups = ref([]);
const loading = ref(false);
const dictLoading = ref(false);
const searched = ref(false);
const dialogVisible = ref(false);
const dialogRow = ref(null);
const dialogColumns = ref([]);

/** type -> 服务端进度项字典；前端不内置任何 类型->字段 映射 */
const dictMap = reactive({});
const dictRequested = {};

const typeOptions = computed(() =>
  Object.keys(typeMap.value).map((type) => ({ type, typeName: typeMap.value[type] }))
);

const typeLabel = computed(() => typeMap.value[query.type] || query.type);

const typeHint = computed(() => {
  const items = dictMap[query.type];
  if (!items || !items.length) return '';
  return items.map((item) => `${item.label}(${item.key})`).join('、');
});

function typeLabelOf (type) {
  return typeMap.value[type] || type || '未分类';
}

function columnsOf (group) {
  const dict = dictMap[group.type];
  if (dict && dict.length) return dict;
  // 字典接口不可用时，退回服务端在 detailProcess.items 里一并下发的 label，
  // 依然不在前端硬编码类型字段
  const first = ((group.projectTypes || [])[0] || {}).detailProcess || {};
  return (first.items || []).map((item) => ({ key: item.key, label: item.label, unit: item.unit }));
}

function cellOf (row, key) {
  const items = ((row && row.detailProcess) || {}).items || [];
  return items.find((item) => item.key === key) || null;
}

function numOf (row, key, field) {
  const cell = cellOf(row, key);
  const value = cell ? cell[field] : undefined;
  return value === undefined || value === null || value === '' ? 0 : value;
}

async function ensureDict (types) {
  const pending = [...new Set(types.filter(Boolean))].filter((type) => !dictRequested[type]);
  pending.forEach((type) => {
    dictRequested[type] = true;
  });
  if (!pending.length) return;
  dictLoading.value = true;
  try {
    await Promise.all(
      pending.map(async (type) => {
        try {
          const res = await getProcessItems({ type });
          dictMap[type] = ((res.data && res.data.items) || []).map((item) => ({
            key: item.key,
            label: item.label,
            unit: item.unit,
          }));
        } catch (e) {
          dictMap[type] = [];
        }
      })
    );
  } finally {
    dictLoading.value = false;
  }
}

async function loadTypes () {
  const res = await getAllProjectType();
  typeMap.value = res.data || {};
}

function handleTenderChange () {
  query.type = '';
}

function handleTypeChange () {
  if (query.type) ensureDict([query.type]);
}

async function loadList () {
  if (!query.tenderId) {
    ElMessage.warning('请选择标段');
    return;
  }
  loading.value = true;
  try {
    const res = await getTenderProgressList({
      projectId: projectIdOf(query.tenderId, tenders.value),
      tenderId: query.tenderId,
      type: query.type,
    });
    groups.value = res.data || [];
    searched.value = true;
    await ensureDict(groups.value.map((group) => group.type));
  } catch (e) {
    groups.value = [];
  } finally {
    loading.value = false;
  }
}

const handleSearch = loadList;

function handleReset () {
  query.tenderId = '';
  query.type = '';
  groups.value = [];
  searched.value = false;
}

function handleUpdate (group, row) {
  // group / row 均由 el-table 插槽直接提供，同步设值并打开弹窗，
  // 避免字典预热或 v-loading 遮罩把点击“吃掉”导致看起来无响应。
  const columns = columnsOf(group);
  if (!columns.length) {
    ElMessage.warning('该工程类型的进度项字典为空，无法填报');
    return;
  }
  if (!row || !row.detailProcess || !row.detailProcess.proTypeId) {
    ElMessage.warning('该工程量缺少 proTypeId，无法提交进度');
    return;
  }
  dialogColumns.value = columns;
  dialogRow.value = row;
  dialogVisible.value = true;
  // 字典预热放到后台，不阻塞弹窗
  ensureDict([group.type]).catch(() => {});
}

onMounted(() => {
  loadTenders()
    .then((data) => {
      tenders.value = data;
    })
    .catch(() => {});
  loadTypes()
    .then(() => {
      // 字典预热：进入页面即可切换类型看到服务端字段，未选类型时不请求
      if (query.type) ensureDict([query.type]);
    })
    .catch(() => {});
});
</script>

<style lang="scss" scoped>
.rate_panel {
  min-height: 320px;
}

.rate_filter {
  padding: 4px 0 0;
}

.rate_hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 12px;
  padding: 8px 10px;
  font-size: 12px;
  color: var(--muted);
  background: var(--panel2);
  border: 1px solid var(--line);
  border-left: 3px solid var(--cyan);
  border-radius: 6px;
}

.rate_group {
  margin-bottom: 18px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel2);
  box-shadow: var(--shadow);
}

.rate_group_head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.rate_group_name {
  padding-left: 10px;
  border-left: 3px solid var(--cyan);
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.3px;
}

.rate_group_count {
  font-size: 12px;
  color: var(--dim);
}

.rate_col_head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.rate_col_unit {
  flex: none;
  font-size: 12px;
  color: var(--dim);
}

.rate_cell {
  display: flex;
  flex-direction: column;
  line-height: 1.5;
}

.rate_cell_total {
  font-family: var(--mono);
  color: var(--text);
}

.rate_cell_day {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--cyan);
}
</style>
