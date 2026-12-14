<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">汇总三类资料生成 Word 并打印（按时间正序）</span>
        </div>
      </template>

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
import { nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Document, Download, Printer } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { renderAsync } from 'docx-preview';
import { downloadWordBlob, generatePrintWord, listPrintRecords } from '@/api/print';

const route = useRoute();

const loading = ref(false);
const wordLoading = ref(false);
const tableData = ref([]);
const total = ref(0);
const activeTab = ref('notice');

const previewVisible = ref(false);
const previewLoading = ref(false);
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

/** 当前生效的筛选条件（仅 tab 类别），供列表与 Word 共用。 */
function currentParams (withPage) {
  const params = { category: activeTab.value };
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

function handleSizeChange () {
  page.pageNum = 1;
  getList();
}

function handleTabChange () {
  page.pageNum = 1;
  getList();
}

/** 生成 Word：汇总三类资料，按时间正序（不按 tab 过滤）。 */
async function buildWord () {
  wordLoading.value = true;
  try {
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

/** 列表操作列打印：先生成 Word 预览，再调用打印。 */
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
