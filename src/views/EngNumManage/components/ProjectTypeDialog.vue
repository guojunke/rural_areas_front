<template>
  <el-dialog
    v-model="visible"
    class="type-dialog"
    :title="isEdit ? '编辑工程量' : '新增工程量'"
    width="760px"
    :style="{ maxWidth: '95vw' }"
    :close-on-click-modal="false"
    append-to-body
    @closed="handleClosed"
  >
    <div class="type-dialog_breadcrumb">
      所属：{{ parent.projectName || '—' }} / {{ parent.tenderName || '—' }}
    </div>

    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" @submit.prevent>
      <el-form-item label="工程种类" prop="type">
        <el-select
          v-model="form.type"
          placeholder="请选择工程种类"
          :loading="typesLoading"
          style="width: 240px"
        >
          <el-option v-for="item in typeOptions" :key="item.code" :label="item.label" :value="item.code" />
        </el-select>
      </el-form-item>

      <el-form-item :label="schema.nameLabel" prop="name">
        <el-input
          v-model.trim="form.name"
          :maxlength="MAX_NAME"
          :placeholder="`请输入${schema.nameLabel}`"
          clearable
        />
      </el-form-item>

      <el-form-item v-if="schema.standards" :label="schema.standards.label" prop="standards">
        <div class="type-dialog_inline">
          <el-input
            v-model.trim="form.standards"
            :maxlength="MAX_STANDARDS"
            :placeholder="schema.standards.placeholder"
            class="type-dialog_inline_input"
          />
          <span v-if="schema.standards.unit" class="type-dialog_unit">{{ schema.standards.unit }}</span>
        </div>
      </el-form-item>

      <el-form-item v-if="schema.quantity" :label="schema.quantity.label" prop="quantity">
        <div class="type-dialog_inline">
          <el-input
            v-model.trim="form.quantity"
            :maxlength="MAX_QUANTITY"
            :placeholder="schema.quantity.placeholder"
            class="type-dialog_inline_input"
          />
          <span v-if="schema.quantity.unit" class="type-dialog_unit">{{ schema.quantity.unit }}</span>
        </div>
      </el-form-item>

      <el-form-item label="综合单价" prop="contractPrice">
        <el-input-number
          v-model="form.contractPrice"
          :min="0"
          :precision="2"
          :controls="false"
          placeholder="请输入综合单价"
          class="type-dialog_price"
        />
        <span class="type-dialog_unit">元</span>
      </el-form-item>

      <el-form-item label="经纬度">
        <div class="type-dialog_inline">
          <el-input
            v-model.trim="form.dimension"
            :maxlength="32"
            placeholder="经度，如 116.397428"
            class="type-dialog_coord"
          />
          <span class="type-dialog_coord_sep">,</span>
          <el-input
            v-model.trim="form.longitude"
            :maxlength="32"
            placeholder="纬度，如 39.90923"
            class="type-dialog_coord"
          />
        </div>
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <!-- 契约 1.4：legacy 的 desc 是 MySQL 保留字，这里字段名一律 description，不出现 desc -->
        <el-input
          v-model.trim="form.description"
          type="textarea"
          :rows="3"
          :maxlength="MAX_DESCRIPTION"
          show-word-limit
          placeholder="请输入描述"
        />
      </el-form-item>

      <el-form-item label="环境图片">
        <div class="type-dialog_upload">
          <el-upload
            v-model:file-list="environmentUploadFiles"
            list-type="picture-card"
            :auto-upload="false"
            :limit="MAX_IMAGES"
            accept="image/*"
            multiple
          >
            <el-icon><Plus /></el-icon>
            <div class="el-upload__text">选择环境图片</div>
            <template #tip>
              <div class="el-upload__tip">支持多张图片，保存工程量后自动上传</div>
            </template>
          </el-upload>
          <div v-if="environmentImages.length" class="type-dialog_thumbs">
            <div v-for="name in environmentImages" :key="`env-${name}`" class="type-dialog_thumb">
              <el-image :src="getFileUrl(name)" fit="cover" :preview-src-list="imageUrls(environmentImages)" />
              <span class="type-dialog_thumb_name" :title="name">{{ name }}</span>
              <el-button link type="danger" size="small" @click="removeExistingImage('environment', name)">删除</el-button>
            </div>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="图纸图片">
        <div class="type-dialog_upload">
          <el-upload
            v-model:file-list="drawingUploadFiles"
            list-type="picture-card"
            :auto-upload="false"
            :limit="MAX_IMAGES"
            accept="image/*"
            multiple
          >
            <el-icon><Plus /></el-icon>
            <div class="el-upload__text">选择图纸图片</div>
            <template #tip>
              <div class="el-upload__tip">支持多张图片，保存工程量后自动上传</div>
            </template>
          </el-upload>
          <div v-if="drawingImages.length" class="type-dialog_thumbs">
            <div v-for="name in drawingImages" :key="`drawing-${name}`" class="type-dialog_thumb">
              <el-image :src="getFileUrl(name)" fit="cover" :preview-src-list="imageUrls(drawingImages)" />
              <span class="type-dialog_thumb_name" :title="name">{{ name }}</span>
              <el-button link type="danger" size="small" @click="removeExistingImage('drawing', name)">删除</el-button>
            </div>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="复验报告">
        <div class="type-dialog_upload">
          <el-upload
            v-model:file-list="recheckUploadFiles"
            :auto-upload="false"
            :limit="MAX_REPORTS"
            multiple
          >
            <el-button type="primary" plain><el-icon><Plus /></el-icon>选择文件或图片</el-button>
            <template #tip>
              <div class="el-upload__tip">支持 PDF、Word、图片等文件，最多 {{ MAX_REPORTS }} 个，保存工程量后自动上传</div>
            </template>
          </el-upload>
          <div v-if="recheckReports.length" class="type-dialog_files">
            <div v-for="name in recheckReports" :key="`recheck-${name}`" class="type-dialog_file">
              <el-link :href="getFileUrl(name)" target="_blank" type="primary" :title="name">{{ name }}</el-link>
              <el-button link type="danger" size="small" @click="removeExistingImage('recheck', name)">删除</el-button>
            </div>
          </div>
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import {
  addProjectType,
  deleteProjectTypeImage,
  getAllProjectType,
  updateProjectType,
  uploadProjectTypeImages,
} from '@/api/projectType';
import { getFileUrl } from '@/api/file';

const MAX_NAME = 128;
const MAX_STANDARDS = 128;
const MAX_QUANTITY = 128;
const MAX_DESCRIPTION = 512;
const MAX_IMAGES = 20;
const MAX_REPORTS = 20;

/**
 * 契约 2.4 的按类型显示规则：
 * 坝 = 名称 + 合同规格(米)；路 = 名称 + 合同规格(路宽,米) + 工程量；桥 = 名称 + 桥宽(米) + 桥长(米)；
 * 井/塘/绿化/电/智能/其他 = 仅名称。
 * 字典里的 key 只有工程类型码是稳定的，nameLabel 只是输入框标题，未知类型自动退回「仅名称」。
 */
const NAME_LABELS = {
  DAM: '坝名',
  ROAD: '路名',
  BRIDGE: '桥名',
  WELL: '井名',
  POOL: '塘名',
  GREEN: '绿化名',
};

const SIZE_FIELDS = {
  DAM: {
    standards: { label: '合同规格', placeholder: '请输入规格', unit: '米', number: false },
  },
  ROAD: {
    standards: { label: '合同规格', placeholder: '请输入路宽', unit: '米', number: true },
    quantity: { label: '工程量', placeholder: '请输入工程量', unit: '', number: true },
  },
  BRIDGE: {
    standards: { label: '桥宽', placeholder: '请输入桥宽', unit: '米', number: true },
    quantity: { label: '桥长', placeholder: '请输入桥长', unit: '米', number: true },
  },
};

const props = defineProps({
  /** null 表示新增；否则为待编辑的工程量行 */
  record: {
    type: Object,
    default: null,
  },
  /** 所在标段：{projectId, tenderId, tenderName}（projectId 仅用于接口，界面不展示） */
  parent: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['saved']);

const visible = defineModel({ type: Boolean, default: false });

const formRef = ref();
const submitting = ref(false);
const typesLoading = ref(false);
const typeOptions = ref([]);
const savedId = ref(null);
const environmentUploadFiles = ref([]);
const drawingUploadFiles = ref([]);
const recheckUploadFiles = ref([]);
const environmentImages = ref([]);
const drawingImages = ref([]);
const recheckReports = ref([]);

const form = reactive({
  type: '',
  name: '',
  standards: '',
  quantity: '',
  contractPrice: null,
  dimension: '',
  longitude: '',
  description: '',
});

// savedId：新增保存成功但图片上传失败时保留记录 id，再次提交走更新，避免重复新增
const effectiveId = computed(() => {
  if (props.record && props.record.id !== undefined && props.record.id !== null) return props.record.id;
  return savedId.value;
});
const isEdit = computed(() => effectiveId.value !== null && effectiveId.value !== undefined);

const schema = computed(() => {
  const size = SIZE_FIELDS[form.type] || {};
  return {
    nameLabel: NAME_LABELS[form.type] || '名称',
    standards: size.standards || null,
    quantity: size.quantity || null,
  };
});

const rules = computed(() => {
  const fieldRules = {
    type: [{ required: true, message: '请选择工程种类', trigger: 'change' }],
    name: [
      { required: true, message: `请输入${schema.value.nameLabel}`, trigger: 'blur' },
      { max: MAX_NAME, message: `名称不超过 ${MAX_NAME} 个字`, trigger: 'blur' },
    ],
    description: [{ max: MAX_DESCRIPTION, message: `描述不超过 ${MAX_DESCRIPTION} 个字`, trigger: 'blur' }],
    dimension: [
      {
        validator: (rule, value, callback) => {
          if (value === '' || value === null || value === undefined) return callback();
          const num = Number(value);
          if (!Number.isFinite(num) || num < -180 || num > 180) {
            return callback(new Error('经度应在 -180 ~ 180 之间'));
          }
          callback();
        },
        trigger: 'blur',
      },
    ],
    longitude: [
      {
        validator: (rule, value, callback) => {
          if (value === '' || value === null || value === undefined) return callback();
          const num = Number(value);
          if (!Number.isFinite(num) || num < -90 || num > 90) {
            return callback(new Error('纬度应在 -90 ~ 90 之间'));
          }
          callback();
        },
        trigger: 'blur',
      },
    ],
  };
  if (schema.value.standards) {
    fieldRules.standards = [{ required: true, message: `请输入${schema.value.standards.placeholder}`, trigger: 'blur' }];
    if (schema.value.standards.number) {
      fieldRules.standards.push({ pattern: /^\d+(\.\d+)?$/, message: `请输入${schema.value.standards.label}（数字）`, trigger: 'blur' });
    }
  }
  if (schema.value.quantity) {
    fieldRules.quantity = [{ required: true, message: `请输入${schema.value.quantity.placeholder}`, trigger: 'blur' }];
    if (schema.value.quantity.number) {
      fieldRules.quantity.push({ pattern: /^\d+(\.\d+)?$/, message: `请输入${schema.value.quantity.label}（数字）`, trigger: 'blur' });
    }
  }
  return fieldRules;
});

/** 工程类型码 -> 中文名来自 /api/projectType/getAllProjectType，不在前端硬编码 */
async function loadTypeOptions () {
  if (typeOptions.value.length) return;
  typesLoading.value = true;
  try {
    const res = await getAllProjectType();
    const map = (res && res.data) || {};
    typeOptions.value = Object.keys(map).map((code) => ({ code, label: map[code] }));
  } catch (error) {
    // 拦截器已提示
  } finally {
    typesLoading.value = false;
  }
}

watch(visible, (opened) => {
  if (!opened) return;
  loadTypeOptions();
  savedId.value = null;
  environmentUploadFiles.value = [];
  drawingUploadFiles.value = [];
  recheckUploadFiles.value = [];
  const source = props.record || {};
  environmentImages.value = source.environmentImageList || [];
  drawingImages.value = source.drawingImageList || [];
  recheckReports.value = source.recheckReportList || [];
  form.type = source.type || '';
  form.name = source.name || '';
  form.standards = source.standards || '';
  form.quantity = source.quantity || '';
  form.contractPrice = source.contractPrice === null || source.contractPrice === undefined || source.contractPrice === ''
    ? null
    : Number(source.contractPrice);
  form.description = source.description || '';
  form.dimension = source.dimension || '';
  form.longitude = source.longitude || '';
  formRef.value && formRef.value.clearValidate();
});

// 切换类型时把不再显示的字段清掉，避免把上一次填写的规格/数量带进新类型
watch(() => form.type, () => {
  if (!schema.value.standards) form.standards = '';
  if (!schema.value.quantity) form.quantity = '';
  formRef.value && formRef.value.clearValidate(['standards', 'quantity']);
});

function handleClosed () {
  submitting.value = false;
  savedId.value = null;
  environmentUploadFiles.value = [];
  drawingUploadFiles.value = [];
  recheckUploadFiles.value = [];
  environmentImages.value = [];
  drawingImages.value = [];
  recheckReports.value = [];
  formRef.value && formRef.value.resetFields();
}

function orNull (value) {
  return value === '' || value === undefined || value === null ? null : value;
}

function imageUrls (names) {
  return (names || []).map((name) => getFileUrl(name));
}

function selectedFiles (fileList) {
  return (fileList || []).filter((item) => item.raw).map((item) => item.raw);
}

async function uploadCategoryFiles (proTypeId, category, fileList) {
  const files = selectedFiles(fileList);
  if (!files.length) return;
  await uploadProjectTypeImages({ proTypeId, category, files });
}

async function removeExistingImage (category, name) {
  const labels = { environment: '环境图片', drawing: '图纸图片', recheck: '复验报告' };
  const label = labels[category] || '附件';
  try {
    await ElMessageBox.confirm(`确定删除这个${label}吗？`, '提示', { type: 'warning' });
  } catch (error) {
    return;
  }
  const targetList = category === 'environment'
    ? environmentImages
    : category === 'drawing' ? drawingImages : recheckReports;
  const previous = [...targetList.value];
  targetList.value = previous.filter((item) => item !== name);
  try {
    await deleteProjectTypeImage({ proTypeId: effectiveId.value, category, fileName: name });
    ElMessage.success(`${label}已删除`);
  } catch (error) {
    targetList.value = previous;
  }
}

async function handleSubmit () {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  // 契约 2.4：父级 id 由所在节点决定。legacy 编辑时读 typeObj.tendersId / projectId，
  // 而 getBackendProjectIndex 返回的工程量行里根本没有这两个字段，更新会带 undefined。
  const tenderId = (props.record && props.record.tenderId) || props.parent.tenderId;
  const projectId = (props.record && props.record.projectId) || props.parent.projectId;
  if (tenderId === undefined || projectId === undefined) {
    ElMessage.warning('缺少所属标段，请重新选择');
    return;
  }

  const payload = {
    type: form.type,
    name: form.name,
    // 类型不需要的字段传 null，而不是把隐藏输入框的残值提交上去
    standards: schema.value.standards ? orNull(form.standards) : null,
    quantity: schema.value.quantity ? orNull(form.quantity) : null,
    contractPrice: form.contractPrice === null || form.contractPrice === undefined ? null : form.contractPrice,
    dimension: orNull(form.dimension),
    longitude: orNull(form.longitude),
    description: orNull(form.description),
    tenderId,
    projectId,
  };
  if (effectiveId.value !== null && effectiveId.value !== undefined) payload.id = effectiveId.value;

  submitting.value = true;
  let mode = isEdit.value ? 'update' : 'add';
  try {
    // legacy 编辑用 FormData 把整行字段混进去提交，契约 2.4 明确只收表单自身字段 -> 走 JSON
    if (effectiveId.value !== null && effectiveId.value !== undefined) {
      await updateProjectType(payload);
      ElMessage.success('工程量更新成功');
    } else {
      const res = await addProjectType(payload);
      savedId.value = res && res.data !== undefined ? res.data : null;
      if (savedId.value === null) {
        ElMessage.warning('工程量已保存，但未返回记录编号，附件暂未上传');
        return;
      }
      mode = 'add';
      ElMessage.success('工程量新增成功');
    }

    await uploadCategoryFiles(savedId.value || props.record.id, 'environment', environmentUploadFiles.value);
    await uploadCategoryFiles(savedId.value || props.record.id, 'drawing', drawingUploadFiles.value);
    await uploadCategoryFiles(savedId.value || props.record.id, 'recheck', recheckUploadFiles.value);
    visible.value = false;
    emit('saved', { mode, tenderId, projectId });
  } catch (error) {
    // 拦截器已提示；新增成功但图片上传失败时保留 savedId，下次提交走更新
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
/* 弹窗内容通过 slot 渲染，自带本组件的 scope id；弹窗骨架（.el-dialog__body）不做覆盖 */
.type-dialog_breadcrumb {
  margin-bottom: 12px;
  padding: 8px 10px;
  font-size: 13px;
  color: var(--muted);
  background: var(--panel2);
  border: 1px solid var(--line);
  border-left: 3px solid var(--cyan);
  border-radius: 6px;
}

.type-dialog_inline {
  display: flex;
  align-items: center;
  width: 100%;
}

.type-dialog_inline_input {
  max-width: 220px;
}

.type-dialog_unit {
  margin-left: 8px;
  color: var(--dim);
}

.type-dialog_price {
  width: 220px;

  :deep(.el-input__inner) {
    text-align: left;
  }
}

.type-dialog_coord {
  width: 200px;
}

.type-dialog_coord_sep {
  margin: 0 10px;
  color: var(--dim);
}

.type-dialog_upload {
  width: 100%;
}

.type-dialog_thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.type-dialog_thumb {
  width: 92px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--panel2);
  text-align: center;

  .el-image {
    width: 100%;
    height: 62px;
    border-radius: 4px;
  }
}

.type-dialog_thumb_name {
  display: block;
  overflow: hidden;
  margin: 4px 0 2px;
  color: var(--muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.type-dialog_files {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 8px;
}

.type-dialog_file {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--panel2);

  .el-link {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
