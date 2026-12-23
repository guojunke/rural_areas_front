<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">列表按提交时间倒序；生成 Word 按时间正序，每页最多 4 张图片</span>
        </div>
      </template>

      <!-- 三个 Tab -->
      <el-tabs v-model="activeTab" class="print_tabs" @tab-change="handleTabChange">
        <el-tab-pane label="监理通知单" name="notice" />
        <el-tab-pane label="监理日志" name="supervision" />
        <el-tab-pane label="施工日志" name="construction" />
      </el-tabs>

      <!-- 时间筛选 + 查询 + 一键生成 -->
      <el-form class="filter_form" :inline="true" @submit.prevent>
        <el-form-item label="提交时间">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :clearable="true"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" :loading="loading" @click="handleSearch">查询</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="warning" :icon="Document" :loading="batchLoading" @click="handleBatchGenerate">
            一键生成Word
          </el-button>
        </el-form-item>
        <el-form-item>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe>
        <el-table-column label="日期" prop="date" width="170" align="center">
          <template #default="{ row }">{{ row.date || '--' }}</template>
        </el-table-column>
        <el-table-column label="标题" prop="title" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.title || '--' }}</template>
        </el-table-column>
        <el-table-column label="内容" prop="content" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">{{ row.content || '--' }}</template>
        </el-table-column>
        <el-table-column label="填报人" prop="person" width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.person || '--' }}</template>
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
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :icon="Document"
              :loading="wordLoading && generatingKey === row.key"
              @click="handleGenerateWord(row)"
            >
              生成Word文档
            </el-button>
            <el-button link type="success" :icon="Printer" @click="handlePrint(row)">打印</el-button>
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
      :title="previewTitle"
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
import { nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Document, Download, Printer, RefreshLeft, Search } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { renderAsync } from 'docx-preview';
import { downloadWordBlob, generatePrintWord, listPrintRecords } from '@/api/print';

const route = useRoute();

const loading = ref(false);
const wordLoading = ref(false);
const batchLoading = ref(false);
const generatingKey = ref('');
const tableData = ref([]);
const total = ref(0);
const activeTab = ref('notice');
const dateRange = ref([]);

const previewVisible = ref(false);
const previewLoading = ref(false);
const previewTitle = ref('Word 文档预览');
const docxContainer = ref(null);
const currentBlob = ref(null);

const page = reactive({
  pageNum: 1,
  pageSize: 20,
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

/** 当前生效的筛选条件（Tab + 时间范围），列表与一键生成共用。 */
function currentParams (withPage) {
  const params = { category: activeTab.value };
  const [startTime, endTime] = dateRange.value || [];
  if (startTime) params.startTime = startTime;
  if (endTime) params.endTime = endTime;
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

function handleReset () {
  dateRange.value = [];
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

/**
 * 生成 Word：传 row 时按 key 只生成这一条；不传时按当前 Tab + 时间范围
 * 对列表全部数据一次性生成（不受分页限制），后端按时间正序排版。
 */
async function buildWord (row, title) {
  if (row) {
    generatingKey.value = row.key;
    wordLoading.value = true;
  } else {
    batchLoading.value = true;
  }
  try {
    const params = row ? { key: row.key } : currentParams(false);
    const blob = await generatePrintWord(params);
    currentBlob.value = blob;
    previewTitle.value = title;
    return blob;
  } finally {
    wordLoading.value = false;
    generatingKey.value = '';
    batchLoading.value = false;
  }
}

async function renderPreview (blob) {
  previewVisible.value = true;
  previewLoading.value = true;
  await nextTick();
  await renderAsync(blob, docxContainer.value, null, {
    className: 'docx-print-view',
    inWrapper: true,
    breakPages: true,
    ignoreWidth: false,
    ignoreHeight: false,
  });
}

async function handleGenerateWord (row) {
  try {
    const blob = await buildWord(row, '单条资料 Word 预览');
    await renderPreview(blob);
  } catch (e) {
    ElMessage.error('Word 生成或预览失败');
  } finally {
    previewLoading.value = false;
  }
}

/** 一键生成：按当前筛选条件生成列表全部数据（时间正序）。 */
async function handleBatchGenerate () {
  try {
    const blob = await buildWord(null, '批量资料 Word 预览');
    await renderPreview(blob);
  } catch (e) {
    ElMessage.error('一键生成 Word 失败');
  } finally {
    previewLoading.value = false;
  }
}

function handleDownload () {
  if (!currentBlob.value) return;
  downloadWordBlob(currentBlob.value, `工程资料_${Date.now()}.docx`);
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

/** 列表操作列打印：先生成该条资料的 Word 预览，再调用打印。 */
async function handlePrint (row) {
  previewLoading.value = false;
  try {
    const blob = await buildWord(row, '单条资料 Word 预览');
    await renderPreview(blob);
    previewLoading.value = false;
    await nextTick();
    printPreview();
  } catch (e) {
    previewLoading.value = false;
    ElMessage.error('打印失败');
  }
}

onMounted(() => {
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

.print_tabs {
  margin-bottom: 4px;
}

.filter_form {
  margin-bottom: 8px;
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
