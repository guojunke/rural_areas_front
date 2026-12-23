<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <span class="panel_title">{{ route.meta.title }}</span>
          <span class="panel_hint">记录会议主题、时间、参会人员与内容，支持上传现场图片和会议文件</span>
        </div>
      </template>

      <el-form class="filter_bar" label-position="top" @submit.prevent="handleSearch">
        <el-form-item label="关键字">
          <el-input
            v-model.trim="filters.keyword"
            class="filter_item"
            placeholder="会议主题 / 地点 / 主持人 / 内容"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
          <el-button v-if="userStore.canWrite" type="success" :icon="Plus" @click="openAdd">新增</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="tableData" border stripe table-layout="auto">
        <el-table-column type="index" label="序号" width="64" align="center" :index="indexOf" />
        <el-table-column prop="title" label="会议主题" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.title || '--' }}</template>
        </el-table-column>
        <el-table-column prop="meetingTime" label="会议时间" min-width="145" align="center">
          <template #default="{ row }">{{ row.meetingTime || '--' }}</template>
        </el-table-column>
        <el-table-column prop="location" label="会议地点" min-width="130" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.location || '--' }}</template>
        </el-table-column>
        <el-table-column prop="host" label="主持人" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.host || '--' }}</template>
        </el-table-column>
        <el-table-column prop="attendees" label="参会人员" min-width="150" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ row.attendees || '--' }}</template>
        </el-table-column>
        <el-table-column label="图片" width="74" align="center">
          <template #default="{ row }">{{ (row.imageList || []).length }}</template>
        </el-table-column>
        <el-table-column label="文件" width="74" align="center">
          <template #default="{ row }">{{ (row.fileList || []).length }}</template>
        </el-table-column>
        <el-table-column prop="gmtCreate" label="创建时间" min-width="155" align="center">
          <template #default="{ row }">{{ row.gmtCreate || '--' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">查看</el-button>
            <el-button v-if="userStore.canWrite" link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm
              v-if="userStore.canWrite"
              title="删除后会议纪要与关联图片、文件将一并清除，确认删除？"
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
          <el-empty :image-size="60" description="暂无会议纪要" />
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

    <el-dialog
      v-model="formVisible"
      :title="formMode === 'add' ? '新增会议纪要' : '编辑会议纪要'"
      width="min(780px, 94vw)"
      top="6vh"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="96px">
        <el-form-item label="会议主题" prop="title">
          <el-input
            v-model.trim="form.title"
            maxlength="255"
            show-word-limit
            placeholder="请输入会议主题"
            clearable
          />
        </el-form-item>

        <el-row :gutter="16">
          <el-col :xs="24" :sm="12">
            <el-form-item label="会议时间" prop="meetingTime">
              <el-date-picker
                v-model="form.meetingTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                format="YYYY-MM-DD HH:mm"
                placeholder="选择会议时间"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="会议地点" prop="location">
              <el-input
                v-model.trim="form.location"
                maxlength="255"
                placeholder="请输入会议地点"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :xs="24" :sm="12">
            <el-form-item label="主持人" prop="host">
              <el-input
                v-model.trim="form.host"
                maxlength="128"
                placeholder="请输入主持人"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="参会人员" prop="attendees">
              <el-input
                v-model.trim="form.attendees"
                maxlength="512"
                placeholder="多人可用逗号分隔"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="会议内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="6"
            maxlength="200000"
            placeholder="请输入会议纪要内容"
          />
        </el-form-item>

        <el-form-item label="会议图片" prop="imageList">
          <el-upload
            v-model:file-list="form.imageList"
            class="image_upload"
            list-type="picture-card"
            action="#"
            :auto-upload="false"
            multiple
            accept="image/*"
            :on-preview="handleImagePreview"
          >
            <el-icon><Plus /></el-icon>
            <template #tip>
              <div class="upload_tip">支持 jpg、jpeg、png、gif、webp、bmp，可一次选择多张；点击缩略图可预览</div>
            </template>
          </el-upload>
        </el-form-item>

        <el-form-item label="会议文件" prop="fileList">
          <el-upload
            v-model:file-list="form.fileList"
            action="#"
            :auto-upload="false"
            multiple
            :on-preview="handleFilePreview"
          >
            <el-button :icon="UploadFilled">选择文件</el-button>
            <template #tip>
              <div class="upload_tip">支持 PDF、Word、Excel、压缩包等文件，可一次选择多个</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ formMode === 'add' ? '确定' : '保存' }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="会议纪要详情" width="min(860px, 94vw)" top="5vh">
      <div v-loading="detailLoading" class="detail_wrap">
        <template v-if="detail">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="会议主题" :span="2">{{ detail.title || '--' }}</el-descriptions-item>
            <el-descriptions-item label="会议时间">{{ detail.meetingTime || '--' }}</el-descriptions-item>
            <el-descriptions-item label="会议地点">{{ detail.location || '--' }}</el-descriptions-item>
            <el-descriptions-item label="主持人">{{ detail.host || '--' }}</el-descriptions-item>
            <el-descriptions-item label="参会人员">{{ detail.attendees || '--' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间" :span="2">{{ detail.gmtCreate || '--' }}</el-descriptions-item>
          </el-descriptions>

          <div class="detail_section">
            <div class="detail_label">会议内容</div>
            <div v-if="detail.content" class="detail_content">{{ detail.content }}</div>
            <span v-else class="attachment_empty">暂无内容</span>
          </div>

          <div class="detail_section">
            <div class="detail_label">会议图片（{{ (detail.imageList || []).length }}）</div>
            <div v-if="(detail.imageList || []).length" class="image_grid">
              <el-image
                v-for="(name, idx) in detail.imageList"
                :key="`img-${name}-${idx}`"
                class="detail_img"
                :src="getFileUrl(name)"
                :preview-src-list="detailImages"
                :initial-index="idx"
                :preview-teleported="true"
                fit="cover"
                :alt="name"
              >
                <template #error>
                  <div class="img_error">加载失败</div>
                </template>
              </el-image>
            </div>
            <span v-else class="attachment_empty">暂无图片</span>
          </div>

          <div class="detail_section">
            <div class="detail_label">会议文件（{{ (detail.fileList || []).length }}）</div>
            <div v-if="(detail.fileList || []).length" class="attachment_list">
              <a
                v-for="(name, idx) in detail.fileList"
                :key="`file-${name}-${idx}`"
                class="attachment_link"
                :href="getFileUrl(name)"
                :download="name"
                target="_blank"
                rel="noopener"
              >
                {{ name }}
              </a>
            </div>
            <span v-else class="attachment_empty">暂无文件</span>
          </div>
        </template>
      </div>

      <template #footer>
        <el-button type="primary" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewVisible" title="图片预览" width="min(800px, 94vw)">
      <img v-if="previewUrl" :src="previewUrl" class="preview_img" alt="预览图片" />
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
  addMeetingMinutes,
  deleteMeetingMinutes,
  getMeetingMinutesDetail,
  listMeetingMinutes,
  updateMeetingMinutes,
} from '@/api/meetingMinutes';
import { getFileUrl } from '@/api/file';

const route = useRoute();
const userStore = useUserStore();

const loading = ref(false);
const submitting = ref(false);
const tableData = ref([]);
const total = ref(0);

const filters = reactive({ keyword: '' });
const page = reactive({
  pageNum: 1,
  pageSize: 20,
});

const formVisible = ref(false);
const formMode = ref('add');
const formRef = ref();

function emptyForm () {
  return {
    id: null,
    title: '',
    meetingTime: '',
    location: '',
    host: '',
    attendees: '',
    content: '',
    imageList: [],
    fileList: [],
  };
}
const form = reactive(emptyForm());

const formRules = {
  title: [{ required: true, message: '请输入会议主题', trigger: 'blur' }],
};

const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref(null);
const detailImages = computed(() => ((detail.value && detail.value.imageList) || []).map(getFileUrl));

const previewVisible = ref(false);
const previewUrl = ref('');

function indexOf (index) {
  return (page.pageNum - 1) * page.pageSize + index + 1;
}

async function getList () {
  loading.value = true;
  try {
    const res = await listMeetingMinutes({
      keyword: filters.keyword,
      pageNum: page.pageNum,
      pageSize: page.pageSize,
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

/** 列表返回 yyyy-MM-dd HH:mm，日期选择器 value-format 需要到秒 */
function normalizeMeetingTime (value) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return `${value}:00`;
  return value;
}

function existingImages (row) {
  return (row.imageList || []).map((name, idx) => ({
    uid: `existing-img-${row.id}-${idx}`,
    name,
    url: getFileUrl(name),
    status: 'success',
    isExisting: true,
  }));
}

function existingFiles (row) {
  return (row.fileList || []).map((name, idx) => ({
    uid: `existing-file-${row.id}-${idx}`,
    name,
    url: getFileUrl(name),
    status: 'success',
    isExisting: true,
  }));
}

function resetForm () {
  Object.assign(form, emptyForm());
  formRef.value && formRef.value.clearValidate();
}

function openAdd () {
  formMode.value = 'add';
  resetForm();
  formVisible.value = true;
}

function openEdit (row) {
  formMode.value = 'edit';
  resetForm();
  form.id = row.id;
  form.title = row.title || '';
  form.meetingTime = normalizeMeetingTime(row.meetingTime);
  form.location = row.location || '';
  form.host = row.host || '';
  form.attendees = row.attendees || '';
  form.content = row.content || '';
  form.imageList = existingImages(row);
  form.fileList = existingFiles(row);
  formVisible.value = true;
}

function handleImagePreview (file) {
  if (file.url) {
    previewUrl.value = file.url;
  } else if (file.raw) {
    previewUrl.value = URL.createObjectURL(file.raw);
  } else {
    return;
  }
  previewVisible.value = true;
}

function handleFilePreview (file) {
  const url = file.url || (file.raw ? URL.createObjectURL(file.raw) : '');
  if (url) window.open(url, '_blank', 'noopener');
}

async function handleSubmit () {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  const keepImages = form.imageList.filter((item) => item.isExisting && !item.raw).map((item) => item.name);
  const newImages = form.imageList.filter((item) => item.raw).map((item) => item.raw);
  const keepFiles = form.fileList.filter((item) => item.isExisting && !item.raw).map((item) => item.name);
  const newFiles = form.fileList.filter((item) => item.raw).map((item) => item.raw);

  const payload = {
    title: form.title,
    meetingTime: form.meetingTime || '',
    location: form.location || '',
    host: form.host || '',
    attendees: form.attendees || '',
    content: form.content || '',
    images: newImages,
    files: newFiles,
  };

  submitting.value = true;
  try {
    if (formMode.value === 'edit') {
      await updateMeetingMinutes({
        ...payload,
        id: form.id,
        keepImages,
        keepFiles,
      });
      ElMessage.success('保存成功');
    } else {
      await addMeetingMinutes(payload);
      ElMessage.success('添加成功');
      page.pageNum = 1;
    }
    formVisible.value = false;
    getList();
  } catch (e) {
    // 拦截器已提示
  } finally {
    submitting.value = false;
  }
}

async function openDetail (row) {
  detail.value = row;
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const res = await getMeetingMinutesDetail(row.id);
    if (res && res.data) detail.value = res.data;
  } catch (e) {
    // 保留列表行数据展示
  } finally {
    detailLoading.value = false;
  }
}

async function handleDelete (row) {
  try {
    await deleteMeetingMinutes({ id: row.id });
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
  width: clamp(200px, 24vw, 280px);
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
  margin-top: 4px;
  font-size: 12px;
  color: var(--dim);
}

.image_upload {
  :deep(.el-upload--picture-card),
  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    width: 96px;
    height: 96px;
  }

  :deep(.el-upload-list--picture-card) {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    margin: 0;
  }
}

.detail_wrap {
  min-height: 120px;
}

.detail_section {
  margin-top: 16px;
}

.detail_label {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
}

.detail_content {
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel2);
  font-size: 13px;
  line-height: 1.75;
  white-space: pre-wrap;
  word-break: break-word;
}

.image_grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.detail_img {
  width: 108px;
  height: 108px;
  border-radius: 8px;
  cursor: zoom-in;
}

.img_error {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  font-size: 12px;
  color: var(--dim);
  background: var(--panel2);
}

.attachment_list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
}

.attachment_link {
  color: var(--cyan);
  word-break: break-all;
}

.attachment_empty {
  font-size: 13px;
  color: var(--dim);
}

.preview_img {
  display: block;
  max-width: 100%;
  margin: 0 auto;
}
</style>
