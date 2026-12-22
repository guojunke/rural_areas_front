<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">仅支持上传表格文件（xls / xlsx / csv），同一时间有且只有一个文件处于启用状态</span>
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

        <el-form-item>
          <el-button :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
          <el-button v-if="userStore.canWrite" type="success" :icon="UploadFilled" @click="openUpload">上传表格</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe table-layout="auto">
        <el-table-column type="index" label="序号" width="64" align="center" :index="indexOf" />
        <el-table-column prop="fileName" label="文件名称" min-width="220" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.fileName || '--' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.enabled" type="success" effect="dark">启用中</el-tag>
            <el-tag v-else type="info">未启用</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="gmtCreate" label="上传时间" min-width="165" align="center">
          <template #default="{ row }">{{ row.gmtCreate || '--' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="openPreview(row)">查看</el-button>
            <el-button
              v-if="userStore.canWrite"
              link
              type="warning"
              :disabled="row.enabled"
              @click="handleEnable(row)"
            >启用</el-button>
            <el-popconfirm
              v-if="userStore.canWrite"
              title="删除将同时清除文件记录和服务器文件，确认删除？"
              width="260"
              confirm-button-text="删除"
              cancel-button-text="取消"
              confirm-button-type="danger"
              @confirm="handleDelete(row)"
            >
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :image-size="60" description="暂无资金拨付文件" />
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

    <el-dialog v-model="uploadVisible" title="上传表格" width="min(560px, 94vw)" @closed="resetUpload">
      <el-upload
        v-model:file-list="uploadFiles"
        drag
        multiple
        :auto-upload="false"
        accept=".xls,.xlsx,.csv"
        action="#"
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">将表格文件拖到此处，或 <em>点击选择</em></div>
        <template #tip>
          <div class="upload_tip">仅支持 .xls、.xlsx、.csv 表格文件，可一次选择多个</div>
        </template>
      </el-upload>

      <template #footer>
        <el-button @click="uploadVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleUpload">确定上传</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="previewVisible"
      :title="previewTitle"
      width="min(1100px, 96vw)"
      top="4vh"
      destroy-on-close
    >
      <div v-if="previewLoading" class="preview_loading">表格解析中…</div>
      <div v-else-if="previewError" class="preview_error">{{ previewError }}</div>
      <template v-else>
        <el-tabs v-if="previewSheets.length > 1" v-model="activeSheet" class="sheet_tabs">
          <el-tab-pane
            v-for="(sheet, index) in previewSheets"
            :key="sheet.name + index"
            :label="sheet.name"
            :name="String(index)"
          />
        </el-tabs>
        <div class="sheet_toolbar">
          <div class="sheet_toolbar_info">
            <span class="sheet_name">{{ currentSheet.name }}</span>
            <span class="sheet_size">共 {{ currentSheet.rowCount }} 行</span>
          </div>
          <div class="sheet_zoom_tools">
            <span class="sheet_zoom_hint">Ctrl+滚轮 / 双指缩放</span>
            <el-button
              size="small"
              :icon="ZoomOut"
              :disabled="sheetZoom <= MIN_ZOOM"
              title="缩小"
              @click="changeZoom(-ZOOM_STEP)"
            />
            <el-button size="small" class="zoom_value" title="点击恢复 100%" @click="resetZoom">
              {{ sheetZoom }}%
            </el-button>
            <el-button
              size="small"
              :icon="ZoomIn"
              :disabled="sheetZoom >= MAX_ZOOM"
              title="放大"
              @click="changeZoom(ZOOM_STEP)"
            />
          </div>
        </div>
        <div
          ref="viewportRef"
          class="sheet_viewport"
          @wheel="handleZoomWheel"
          @touchstart="handleZoomTouchStart"
          @touchmove="handleZoomTouchMove"
          @touchend="handleZoomTouchEnd"
          @touchcancel="handleZoomTouchEnd"
        >
          <div class="sheet_zoom" :style="{ zoom: sheetZoom / 100 }" v-html="currentSheet.html" />
        </div>
      </template>

      <template #footer>
        <el-button type="primary" @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { RefreshLeft, Search, UploadFilled, ZoomIn, ZoomOut } from '@element-plus/icons-vue';
import * as XLSX from 'xlsx';
import { useUserStore } from '@/store/user';
import {
  addFundPayment,
  deleteFundPayment,
  enableFundPayment,
  fetchFundPaymentFile,
  listFundPayment,
} from '@/api/fundPayment';

const ALLOWED_EXTENSIONS = ['xls', 'xlsx', 'csv'];
const MIN_ZOOM = 60;
const MAX_ZOOM = 300;
const ZOOM_STEP = 20;

const userStore = useUserStore();
const route = useRoute();

const loading = ref(false);
const submitting = ref(false);
const tableData = ref([]);
const total = ref(0);
const uploadVisible = ref(false);
const uploadFiles = ref([]);
const previewVisible = ref(false);
const previewLoading = ref(false);
const previewError = ref('');
const previewFileName = ref('');
const previewSheets = ref([]);
const activeSheet = ref('0');
const sheetZoom = ref(100);

let pinchStartDistance = 0;
let pinchStartZoom = 100;
const viewportRef = ref(null);

function clampZoom (value) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value)));
}

/**
 * 应用缩放并保持锚点不动
 * @param {number} next 目标缩放值
 * @param {{x:number, y:number}|null} anchor 相对滚动容器左上角的锚点，空则取容器中心
 */
function applyZoom (next, anchor) {
  const clamped = clampZoom(next);
  if (clamped === sheetZoom.value) return;
  const viewport = viewportRef.value;
  const previous = sheetZoom.value;
  sheetZoom.value = clamped;
  if (!viewport) return;
  nextTick(() => {
    const ratio = clamped / previous;
    const ax = anchor ? anchor.x : viewport.clientWidth / 2;
    const ay = anchor ? anchor.y : viewport.clientHeight / 2;
    viewport.scrollLeft = (viewport.scrollLeft + ax) * ratio - ax;
    viewport.scrollTop = (viewport.scrollTop + ay) * ratio - ay;
  });
}

function changeZoom (delta) {
  applyZoom(sheetZoom.value + delta, null);
}

function resetZoom () {
  applyZoom(100, null);
}

function touchDistance (touches) {
  return Math.hypot(
    touches[0].clientX - touches[1].clientX,
    touches[0].clientY - touches[1].clientY,
  );
}

function touchAnchor (viewport, touches) {
  const rect = viewport.getBoundingClientRect();
  return {
    x: (touches[0].clientX + touches[1].clientX) / 2 - rect.left,
    y: (touches[0].clientY + touches[1].clientY) / 2 - rect.top,
  };
}

function handleZoomWheel (event) {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  const viewport = viewportRef.value;
  if (!viewport) return;
  const rect = viewport.getBoundingClientRect();
  applyZoom(sheetZoom.value + (event.deltaY < 0 ? 10 : -10), {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  });
}

function handleZoomTouchStart (event) {
  if (event.touches.length === 2) {
    pinchStartDistance = touchDistance(event.touches);
    pinchStartZoom = sheetZoom.value;
  }
}

function handleZoomTouchMove (event) {
  if (event.touches.length !== 2 || pinchStartDistance <= 0) return;
  const viewport = viewportRef.value;
  if (!viewport) return;
  event.preventDefault();
  const ratio = touchDistance(event.touches) / pinchStartDistance;
  applyZoom(pinchStartZoom * ratio, touchAnchor(viewport, event.touches));
}

function handleZoomTouchEnd (event) {
  if (event.touches.length < 2) pinchStartDistance = 0;
}

const filters = reactive({
  keyword: '',
});
const page = reactive({
  pageNum: 1,
  pageSize: 20,
});

const previewTitle = computed(() => `查看表格 - ${previewFileName.value || ''}`);
const currentSheet = computed(() => {
  const index = Number(activeSheet.value) || 0;
  return previewSheets.value[index] || { name: '', rowCount: 0, html: '' };
});

function indexOf (index) {
  return (page.pageNum - 1) * page.pageSize + index + 1;
}

function extensionOf (name) {
  const raw = String(name || '');
  const dot = raw.lastIndexOf('.');
  return dot < 0 ? '' : raw.slice(dot + 1).toLowerCase();
}

async function getList () {
  loading.value = true;
  try {
    const res = await listFundPayment({
      pageNum: page.pageNum,
      pageSize: page.pageSize,
      keyword: filters.keyword,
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
  page.pageNum = 1;
  getList();
}

function openUpload () {
  resetUpload();
  uploadVisible.value = true;
}

function resetUpload () {
  uploadFiles.value = [];
}

async function handleUpload () {
  const files = uploadFiles.value.map((item) => item.raw).filter(Boolean);
  if (!files.length) {
    ElMessage.warning('请选择要上传的表格文件');
    return;
  }
  const invalid = files.find((file) => !ALLOWED_EXTENSIONS.includes(extensionOf(file.name)));
  if (invalid) {
    ElMessage.warning(`仅支持上传表格文件（xls、xlsx、csv）：${invalid.name}`);
    return;
  }

  submitting.value = true;
  try {
    await addFundPayment(files);
    ElMessage.success('上传成功');
    uploadVisible.value = false;
    page.pageNum = 1;
    getList();
  } catch (e) {
    // 拦截器已提示
  } finally {
    submitting.value = false;
  }
}

async function handleEnable (row) {
  try {
    await enableFundPayment({ id: row.id });
    ElMessage.success('已启用该文件');
    getList();
  } catch (e) {
    // 拦截器已提示
  }
}

async function handleDelete (row) {
  try {
    await deleteFundPayment({ id: row.id });
    ElMessage.success('删除成功');
    if (tableData.value.length === 1 && page.pageNum > 1) page.pageNum -= 1;
    getList();
  } catch (e) {
    // 拦截器已提示
  }
}

async function openPreview (row) {
  previewFileName.value = row.fileName || '';
  previewSheets.value = [];
  previewError.value = '';
  activeSheet.value = '0';
  sheetZoom.value = 100;
  previewLoading.value = true;
  previewVisible.value = true;
  try {
    const blob = await fetchFundPaymentFile(row.id);
    const buffer = await blob.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheets = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name];
      const html = XLSX.utils.sheet_to_html(sheet, { editable: false });
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false });
      return { name, html, rowCount: rows.length };
    });
    if (!sheets.length) {
      previewError.value = '表格内容为空';
    } else {
      previewSheets.value = sheets;
    }
  } catch (e) {
    previewError.value = '表格解析失败，请确认文件格式是否正确';
  } finally {
    previewLoading.value = false;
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
  width: clamp(180px, 20vw, 240px);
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

.preview_loading,
.preview_error {
  padding: 40px 0;
  text-align: center;
  color: var(--dim);
}

.preview_error {
  color: #f87171;
}

.sheet_tabs {
  margin-bottom: 4px;
}

.sheet_toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-bottom: 8px;
}

.sheet_toolbar_info {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
}

.sheet_zoom_tools {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sheet_zoom_hint {
  margin-right: 4px;
  color: var(--dim);
  font-size: 12px;
}

.zoom_value {
  min-width: 64px;
  font-variant-numeric: tabular-nums;
}

.sheet_zoom {
  display: inline-block;
  vertical-align: top;
}

.sheet_name {
  font-size: 13px;
  font-weight: 600;
}

.sheet_size {
  font-size: 12px;
  color: var(--dim);
}

.sheet_viewport {
  max-height: 64vh;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: #fff;
  overscroll-behavior: contain;
  touch-action: pan-x pan-y;

  :deep(table) {
    border-collapse: collapse;
    min-width: 100%;
    color: #1f2937;
    font-size: 13px;
  }

  :deep(td),
  :deep(th) {
    min-width: 80px;
    padding: 6px 10px;
    border: 1px solid #d1d5db;
    white-space: pre-wrap;
    word-break: break-word;
    vertical-align: middle;
  }

  :deep(td) {
    background: #fff;
  }
}

@media (max-width: 720px) {
  .panel_header {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
