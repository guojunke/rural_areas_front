<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">按标段 / 工程类型 / 工程量级联筛选，汇总三类资料生成 Word 并打印</span>
        </div>
      </template>

      <!-- 三级级联筛选：标段 -> 工程类型 -> 工程量名称 -->
      <el-form class="filter_bar" :inline="true" label-width="0" @submit.prevent="handleSearch">
        <el-form-item label="标段">
          <el-select
            v-model="filters.tenderId"
            placeholder="全部标段"
            clearable
            class="filter_item"
            :loading="loadingTender"
            @change="onTenderChange"
          >
            <el-option
              v-for="item in tenders"
              :key="item.id"
              :label="item.tenderName || '--'"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="工程类型">
          <el-select
            v-model="filters.proType"
            placeholder="全部类型"
            clearable
            class="filter_item"
            :disabled="!filters.tenderId"
            @change="onProTypeChange"
          >
            <el-option
              v-for="item in typeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="工程量名称">
          <el-select
            v-model="filters.proTypeId"
            placeholder="全部工程量"
            clearable
            class="filter_item"
            :loading="loadingQuantity"
            :disabled="!filters.tenderId"
          >
            <el-option
              v-for="item in quantityOptions"
              :key="item.id"
              :label="item.name || '--'"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 三个 Tab -->
      <el-tabs v-model="activeTab" class="print_tabs" @tab-change="handleTabChange">
        <el-tab-pane label="监理通知单" name="notice" />
        <el-tab-pane label="监理日志" name="supervision" />
        <el-tab-pane label="施工日志" name="construction" />
      </el-tabs>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column label="日期" prop="date" width="170" align="center">
          <template #default="{ row }">{{ row.date || '--' }}</template>
        </el-table-column>
        <el-table-column label="标题" prop="title" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.title || '--' }}</template>
        </el-table-column>
        <el-table-column label="内容" prop="content" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">{{ row.content || '--' }}</template>
        </el-table-column>
        <el-table-column label="标段" prop="tenderName" width="140" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.tenderName || '--' }}</template>
        </el-table-column>
        <el-table-column label="工程类型" prop="proTypeName" width="110" align="center">
          <template #default="{ row }">{{ row.proTypeName || '--' }}</template>
        </el-table-column>
        <el-table-column label="工程量" prop="proQuantityName" width="140" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.proQuantityName || '--' }}</template>
        </el-table-column>
        <el-table-column label="图片" width="80" align="center">
          <template #default="{ row }">{{ row.imageCount || 0 }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" align="center" fixed="right">
          <template #default>
            <el-button link type="primary" :icon="Document" :loading="wordLoading" @click="handleGenerateWord">
              生成Word文档
            </el-button>
            <el-button link type="success" :icon="Printer" @click="handlePrint">打印</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :image-size="60" description="暂无资料" />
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

    <!-- Word 预览弹窗：docx-preview 渲染，查看排版后可下载 / 打印 -->
    <el-dialog
      v-model="previewVisible"
      title="Word 文档预览"
      width="900px"
      top="3vh"
      class="word-preview-dialog"
      destroy-on-close
    >
      <div v-loading="previewLoading" class="docx-viewport">
        <div ref="docxContainer" class="docx-container" />
      </div>
      <template #footer>
        <span class="preview_tip">按时间正序排版，每页最多 4 张图片</span>
        <el-button @click="previewVisible = false">关闭</el-button>
        <el-button type="primary" :icon="Download" @click="handleDownload">下载 Word</el-button>
        <el-button type="success" :icon="Printer" @click="printPreview">打印</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Document, Download, Printer, RefreshLeft, Search } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { renderAsync } from 'docx-preview';
import { downloadWordBlob, generatePrintWord, listPrintRecords } from '@/api/print';
import { getFileUrl } from '@/api/file';
import { getAllProjectType, getProjectTypeByTenderId } from '@/api/projectType';
import { loadTenders } from '@/utils/scope';

const route = useRoute();

const loading = ref(false);
const loadingTender = ref(false);
const loadingQuantity = ref(false);
const wordLoading = ref(false);
const tableData = ref([]);
const total = ref(0);
const tenders = ref([]);
const typeMap = ref({});
const quantityList = ref([]);
const activeTab = ref('notice');

const previewVisible = ref(false);
const previewLoading = ref(false);
const docxContainer = ref(null);
const currentBlob = ref(null);

const filters = reactive({
  tenderId: '',
  proType: '',
  proTypeId: '',
});
const page = reactive({
  pageNum: 1,
  pageSize: 20,
});

/** 工程类型下拉：由标段下的工程量去重得到，label 用后端类型中文名映射。 */
const typeOptions = computed(() => {
  const codes = [...new Set(quantityList.value.map((item) => item.type).filter(Boolean))];
  return codes.map((code) => ({ value: code, label: typeMap.value[code] || code }));
});

/** 工程量名称下拉：来自所选标段下的工程量，并按已选工程类型收敛（三级级联的末级）。 */
const quantityOptions = computed(() => {
  const list = quantityList.value || [];
  const code = filters.proType;
  return code ? list.filter((item) => item && item.type === code) : list;
});

function statusText (status) {
  const map = {
    pending: '待审核',
    replied: '待审核',
    approved: '已通过',
    rejected: '已驳回',
  };
  return map[status] || status || '--';
}

function statusTagType (status) {
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'danger';
  if (status === 'pending' || status === 'replied') return 'warning';
  return 'info';
}

/** 当前生效的筛选条件（拼接 tab 类别），供列表与 Word 共用。 */
function currentParams (withPage) {
  const params = {
    category: activeTab.value,
    tenderId: filters.tenderId,
    proType: filters.proType,
    proTypeId: filters.proTypeId,
  };
  if (withPage) {
    params.pageNum = page.pageNum;
    params.pageSize = page.pageSize;
  }
  return params;
}

async function getList () {
  loading.value = true;
  try {
    const res = await listPrintRecords(currentParams(true));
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

function handleTabChange () {
  page.pageNum = 1;
  getList();
}

function handleReset () {
  filters.tenderId = '';
  filters.proType = '';
  filters.proTypeId = '';
  quantityList.value = [];
  page.pageNum = 1;
  getList();
}

async function fetchTenders () {
  loadingTender.value = true;
  try {
    tenders.value = await loadTenders();
  } catch (e) {
    tenders.value = [];
  } finally {
    loadingTender.value = false;
  }
}

async function fetchTypeMap () {
  try {
    const res = await getAllProjectType();
    typeMap.value = (res && res.data) || {};
  } catch (e) {
    typeMap.value = {};
  }
}

async function fetchQuantities (tenderId) {
  filters.proTypeId = '';
  if (!tenderId) {
    quantityList.value = [];
    return;
  }
  loadingQuantity.value = true;
  try {
    const res = await getProjectTypeByTenderId({ tenderId });
    quantityList.value = (res && res.data) || [];
  } catch (e) {
    quantityList.value = [];
  } finally {
    loadingQuantity.value = false;
  }
}

function onTenderChange () {
  fetchQuantities(filters.tenderId);
}

function onProTypeChange () {
  // 类型变化时工程量可选范围由 computed 自动收敛；清除已选工程量避免条件冲突。
  filters.proTypeId = '';
}

/** 生成 Word：取当前 tab + 级联条件，按时间正序生成。 */
async function buildWord () {
  wordLoading.value = true;
  try {
    // 需求：Word 汇总监理通知单 + 监理日志 + 施工日志，时间正序；此处不按 tab 过滤
    const params = currentParams(false);
    params.category = '';
    const blob = await generatePrintWord(params);
    currentBlob.value = blob;
    return blob;
  } finally {
    wordLoading.value = false;
  }
}

async function handleGenerateWord () {
  try {
    await buildWord();
    previewVisible.value = true;
    previewLoading.value = true;
    await nextTick();
    await renderAsync(currentBlob.value, docxContainer.value, null, {
      className: 'docx-print-view',
      inWrapper: true,
      breakPages: true,
      ignoreWidth: false,
      ignoreHeight: false,
    });
  } catch (e) {
    ElMessage.error('Word 生成或预览失败');
  } finally {
    previewLoading.value = false;
  }
}

function handleDownload () {
  if (!currentBlob.value) return;
  downloadWordBlob(currentBlob.value, `工程资料_${activeTab.value}_${Date.now()}.docx`);
}

/** 弹窗内打印：只打印 .docx-container 内容，隐藏后台界面。 */
function printPreview () {
  const node = docxContainer.value;
  if (!node) return;
  // 克隆预览内容到独立打印根节点，避免破坏 Vue 管理的 DOM
  let root = document.getElementById('print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'print-root';
    document.body.appendChild(root);
  }
  root.innerHTML = '';
  root.appendChild(node.cloneNode(true));
  const finish = () => {
    window.removeEventListener('afterprint', finish);
    if (root && root.parentNode) root.parentNode.removeChild(root);
  };
  window.addEventListener('afterprint', finish);
  window.print();
  // 兼容部分浏览器不触发 afterprint
  setTimeout(finish, 2000);
}

/** 列表操作列打印：先生成 Word 再打开预览打印。 */
async function handlePrint () {
  try {
    await buildWord();
    previewVisible.value = true;
    previewLoading.value = true;
    await nextTick();
    await renderAsync(currentBlob.value, docxContainer.value, null, {
      className: 'docx-print-view',
      inWrapper: true,
      breakPages: true,
    });
    previewLoading.value = false;
    await nextTick();
    printPreview();
  } catch (e) {
    previewLoading.value = false;
    ElMessage.error('打印失败');
  }
}

onMounted(() => {
  fetchTenders();
  fetchTypeMap();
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

.print_tabs {
  margin-bottom: 4px;
}

.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.preview_tip {
  float: left;
  font-size: 12px;
  color: var(--dim);
  line-height: 32px;
}
</style>

<style lang="scss">
.docx-viewport {
  height: 68vh;
  overflow: auto;
  background: #e9e9eb;
  padding: 12px;
}

.docx-container {
  min-height: 200px;
}

:deep(.docx-print-view) {
  background: #fff;
}

@media print {
  body > *:not(#print-root) {
    display: none !important;
  }
  #print-root {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
  }
  #print-root .docx-print-view {
    width: 100%;
  }
  #print-root .docx-page {
    box-shadow: none !important;
    margin: 0 !important;
  }
}
</style>
