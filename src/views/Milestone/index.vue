<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="panel_header">
          <div class="panel_title_wrap">
            <span class="panel_title">{{ route.meta.title }}</span>
            <span class="panel_hint">每个里程碑对应一张图片，可直接上传图片新增，支持查看大图、编辑与删除</span>
          </div>
          <el-button v-if="userStore.canWrite" type="success" :icon="Plus" @click="openAdd">新增里程碑</el-button>
        </div>
      </template>

      <el-form class="filter_bar" label-position="top" @submit.prevent="handleSearch">
        <el-form-item label="关键字">
          <el-input
            v-model.trim="filters.keyword"
            class="filter_item"
            placeholder="里程碑名称 / 备注说明"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">查询</el-button>
          <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <div v-loading="loading" class="milestone_wrap">
        <div v-if="tableData.length" class="milestone_grid">
          <div v-for="row in tableData" :key="row.id" class="milestone_card">
            <div class="milestone_cover" title="点击查看大图" @click="openPreview(row)">
              <el-image
                v-if="row.imageName"
                class="cover_img"
                :src="getFileUrl(row.imageName)"
                fit="cover"
                :alt="row.title || '里程碑图片'"
              >
                <template #error>
                  <div class="img_error">图片加载失败</div>
                </template>
              </el-image>
              <div v-else class="img_error">暂无图片</div>
            </div>
            <div class="milestone_body">
              <div class="milestone_title" :title="row.title">{{ row.title || '未命名里程碑' }}</div>
              <div class="milestone_remark" :title="row.remark || ''">{{ row.remark || '暂无备注' }}</div>
              <div class="milestone_meta">创建时间：{{ row.gmtCreate || '--' }}</div>
              <div class="milestone_actions">
                <el-button link type="primary" :icon="ZoomIn" @click="openPreview(row)">查看</el-button>
                <el-button v-if="userStore.canWrite" link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
                <el-popconfirm
                  v-if="userStore.canWrite"
                  title="删除后该里程碑与图片将一并清除，确认删除？"
                  width="250"
                  confirm-button-text="删除"
                  cancel-button-text="取消"
                  confirm-button-type="danger"
                  @confirm="handleDelete(row)"
                >
                  <template #reference>
                    <el-button link type="danger" :icon="Delete">删除</el-button>
                  </template>
                </el-popconfirm>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else-if="!loading" :image-size="70" description="暂无里程碑，点击右上角「新增里程碑」上传图片" />
      </div>

      <el-pagination
        v-if="total > 0"
        v-model:current-page="page.pageNum"
        v-model:page-size="page.pageSize"
        class="pager"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :page-sizes="[8, 12, 24, 48]"
        :total="total"
        @current-change="getList"
        @size-change="handleSizeChange"
      />
    </el-card>

    <el-dialog
      v-model="formVisible"
      :title="formMode === 'add' ? '新增里程碑' : '编辑里程碑'"
      width="min(620px, 94vw)"
      top="6vh"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="96px">
        <el-form-item label="里程碑图片" prop="imageList" required>
          <el-upload
            v-model:file-list="form.imageList"
            class="image_upload"
            list-type="picture-card"
            action="#"
            :auto-upload="false"
            :limit="1"
            accept="image/*"
            :on-preview="handleImagePreview"
            :on-change="handleImageChange"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
          <div class="upload_tip">
            直接选择一张图片上传，支持 jpg、jpeg、png、gif、webp、bmp；再次上传会替换当前图片
          </div>
        </el-form-item>

        <el-form-item label="里程碑名称" prop="title">
          <el-input
            v-model.trim="form.title"
            maxlength="255"
            show-word-limit
            placeholder="选填，留空时默认使用图片文件名"
            clearable
          />
        </el-form-item>

        <el-form-item label="备注说明" prop="remark">
          <el-input
            v-model.trim="form.remark"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="选填，可填写里程碑的相关说明"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ formMode === 'add' ? '确定' : '保存' }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewVisible" title="里程碑预览" width="min(920px, 94vw)" top="5vh">
      <div v-if="previewRow" class="preview_wrap">
        <div class="preview_meta">
          <span class="preview_title">{{ previewRow.title || '未命名里程碑' }}</span>
          <span v-if="previewRow.remark" class="preview_remark">{{ previewRow.remark }}</span>
        </div>
        <el-image
          v-if="previewRow.imageName"
          class="preview_img"
          :src="getFileUrl(previewRow.imageName)"
          :preview-src-list="[getFileUrl(previewRow.imageName)]"
          :preview-teleported="true"
          fit="contain"
        >
          <template #error>
            <div class="img_error preview_img">图片加载失败</div>
          </template>
        </el-image>
        <div class="preview_time">创建时间：{{ previewRow.gmtCreate || '--' }}</div>
      </div>
      <template #footer>
        <el-button type="primary" @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="imagePreviewVisible" title="图片预览" width="min(800px, 94vw)">
      <img v-if="imagePreviewUrl" :src="imagePreviewUrl" class="dialog_preview_img" alt="预览图片" />
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Delete, Edit, Plus, RefreshLeft, Search, ZoomIn } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/user';
import {
  addMilestone,
  deleteMilestone,
  listMilestones,
  updateMilestone,
} from '@/api/milestone';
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
  pageSize: 12,
});

const formVisible = ref(false);
const formMode = ref('add');
const formRef = ref();

function emptyForm () {
  return {
    id: null,
    title: '',
    remark: '',
    imageList: [],
  };
}
const form = reactive(emptyForm());

const formRules = {
  imageList: [{ required: true, type: 'array', min: 1, message: '请上传里程碑图片', trigger: 'change' }],
};

const previewVisible = ref(false);
const previewRow = ref(null);

const imagePreviewVisible = ref(false);
const imagePreviewUrl = ref('');

async function getList () {
  loading.value = true;
  try {
    const res = await listMilestones({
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

function resetForm () {
  if (form.imageList.length) {
    form.imageList.forEach((item) => {
      if (item.raw && item.url && item.url.startsWith('blob:')) URL.revokeObjectURL(item.url);
    });
  }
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
  form.remark = row.remark || '';
  if (row.imageName) {
    form.imageList = [{
      uid: `existing-img-${row.id}`,
      name: row.imageName,
      url: getFileUrl(row.imageName),
      status: 'success',
      isExisting: true,
    }];
  }
  formVisible.value = true;
}

function handleImageChange (file, fileList) {
  // 只保留最新选择的一张，避免多图叠加
  if (fileList.length > 1) {
    form.imageList = [fileList[fileList.length - 1]];
  }
  formRef.value && formRef.value.validateField('imageList').catch(() => {});
}

function handleImagePreview (file) {
  if (file.url) {
    imagePreviewUrl.value = file.url;
  } else if (file.raw) {
    imagePreviewUrl.value = URL.createObjectURL(file.raw);
  } else {
    return;
  }
  imagePreviewVisible.value = true;
}

async function handleSubmit () {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  const first = form.imageList[0];
  if (!first) {
    ElMessage.warning('请上传里程碑图片');
    return;
  }
  const newImage = first.raw || null;
  if (formMode.value === 'add' && !newImage) {
    ElMessage.warning('请选择要上传的里程碑图片');
    return;
  }

  const payload = {
    title: form.title || '',
    remark: form.remark || '',
    image: newImage || undefined,
  };

  submitting.value = true;
  try {
    if (formMode.value === 'edit') {
      await updateMilestone({ ...payload, id: form.id });
      ElMessage.success('保存成功');
    } else {
      await addMilestone(payload);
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

function openPreview (row) {
  previewRow.value = row;
  previewVisible.value = true;
}

async function handleDelete (row) {
  try {
    await deleteMilestone({ id: row.id });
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
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.panel_title_wrap {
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
  margin-bottom: 16px;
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
  width: clamp(220px, 26vw, 300px);
}

.milestone_wrap {
  min-height: 160px;
}

.milestone_grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
}

.milestone_card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--panel2);
  transition: transform 0.18s, box-shadow 0.18s, border-color 0.18s;

  &:hover {
    border-color: rgba(34, 211, 238, 0.45);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
    transform: translateY(-2px);
  }
}

.milestone_cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.2);
  cursor: zoom-in;
}

.cover_img {
  display: block;
  width: 100%;
  height: 100%;
}

.milestone_body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px 10px;
}

.milestone_title {
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.milestone_remark {
  display: -webkit-box;
  min-height: 36px;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  word-break: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.milestone_meta {
  font-size: 11px;
  color: var(--dim);
}

.milestone_actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px dashed var(--line);
}

.pager {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 18px;
}

.upload_tip {
  width: 100%;
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--dim);
}

.image_upload {
  :deep(.el-upload--picture-card),
  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    width: 148px;
    height: 96px;
  }

  :deep(.el-upload-list--picture-card .el-upload-list__item) {
    margin: 0 8px 8px 0;
  }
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

.preview_wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview_meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px;
}

.preview_title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
}

.preview_remark {
  font-size: 13px;
  color: var(--muted);
}

.preview_img {
  display: block;
  width: 100%;
  max-height: 68vh;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.25);
}

.preview_time {
  font-size: 12px;
  color: var(--dim);
}

.dialog_preview_img {
  display: block;
  max-width: 100%;
  margin: 0 auto;
}
</style>
