<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑标段' : '新增标段'"
    width="min(680px, 94vw)"
    :close-on-click-modal="false"
    append-to-body
    @closed="handleClosed"
  >
    <el-form ref="formRef" class="tender-dialog_form" :model="form" :rules="rules" label-width="190px" @submit.prevent>
      <el-form-item label="标段类别" prop="category">
        <el-input v-model.trim="form.category" :maxlength="MAX_CATEGORY" placeholder="请输入标段类别" clearable />
      </el-form-item>

      <el-form-item label="标段编号及名称" prop="tenderName">
        <el-input
          v-model.trim="form.tenderName"
          :maxlength="MAX_NAME"
          placeholder="请输入标段编号及名称"
          clearable
        />
      </el-form-item>

      <el-form-item label="中标（成交）单位" prop="company">
        <el-input v-model.trim="form.company" :maxlength="MAX_COMPANY" placeholder="请输入中标（成交）单位" clearable />
      </el-form-item>

      <el-form-item label="统一社会信用代码" prop="creditCode">
        <el-input
          v-model.trim="form.creditCode"
          :maxlength="MAX_CREDIT_CODE"
          placeholder="请输入18位统一社会信用代码"
          clearable
        />
      </el-form-item>

      <el-form-item label="单位性质" prop="companyNature">
        <el-input
          v-model.trim="form.companyNature"
          :maxlength="MAX_NATURE"
          placeholder="请输入单位性质，如国有企业、民营企业"
          clearable
        />
      </el-form-item>

      <el-form-item label="单位注册地址" prop="registeredAddress">
        <el-input
          v-model.trim="form.registeredAddress"
          :maxlength="MAX_ADDRESS"
          placeholder="请输入单位注册地址"
          clearable
        />
      </el-form-item>

      <el-form-item label="单位负责人" prop="unitLeader">
        <el-input v-model.trim="form.unitLeader" :maxlength="MAX_UNIT_LEADER" placeholder="请输入单位负责人" clearable />
      </el-form-item>

      <el-form-item label="单位负责人联系方式" prop="unitLeaderPhone">
        <el-input
          v-model.trim="form.unitLeaderPhone"
          :maxlength="MAX_UNIT_LEADER_PHONE"
          placeholder="请输入单位负责人联系方式"
          clearable
        />
      </el-form-item>

      <el-form-item label="项目经理／总监理工程师" prop="leader">
        <el-input
          v-model.trim="form.leader"
          :maxlength="MAX_LEADER"
          placeholder="请输入项目经理／总监理工程师"
          clearable
        />
      </el-form-item>

      <el-form-item label="项目经理／总监理工程师联系方式" prop="phone">
        <el-input
          v-model.trim="form.phone"
          :maxlength="MAX_PHONE"
          placeholder="请输入项目经理／总监理工程师联系方式"
          clearable
        />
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
import { ElMessage } from 'element-plus';
import { addTender, updateTender } from '@/api/tender';

// 长度上限对齐后端 tender 表列定义：
// tender_name 128 / category 64 / company 128 / credit_code 18(64) / company_nature 64
// registered_address 255 / unit_leader 64 / unit_leader_phone 64 / leader 64 / phone 32
const MAX_CATEGORY = 64;
const MAX_NAME = 128;
const MAX_COMPANY = 128;
const MAX_CREDIT_CODE = 18;
const MAX_NATURE = 64;
const MAX_ADDRESS = 255;
const MAX_UNIT_LEADER = 64;
const MAX_UNIT_LEADER_PHONE = 64;
const MAX_LEADER = 64;
const MAX_PHONE = 32;

const props = defineProps({
  /** null 表示新增；否则为待编辑的标段行 */
  tender: {
    type: Object,
    default: null,
  },
  /** 后端归属 id（界面不展示）：{id, projectName} */
  parentProject: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(['saved']);

const visible = defineModel({ type: Boolean, default: false });

const formRef = ref();
const submitting = ref(false);
const form = reactive({
  category: '',
  tenderName: '',
  company: '',
  creditCode: '',
  companyNature: '',
  registeredAddress: '',
  unitLeader: '',
  unitLeaderPhone: '',
  leader: '',
  phone: '',
});

const isEdit = computed(() => !!(props.tender && props.tender.id !== undefined && props.tender.id !== null));

// 契约 1.4：统一 projectId，不再沿用 legacy 的 proId
const projectId = computed(() => {
  if (isEdit.value && props.tender.projectId !== undefined && props.tender.projectId !== null) {
    return props.tender.projectId;
  }
  return props.parentProject && props.parentProject.id;
});

const rules = {
  tenderName: [
    { required: true, message: '请输入标段编号及名称', trigger: 'blur' },
    { max: MAX_NAME, message: `标段编号及名称不超过 ${MAX_NAME} 个字`, trigger: 'blur' },
  ],
  category: [{ max: MAX_CATEGORY, message: `标段类别不超过 ${MAX_CATEGORY} 个字`, trigger: 'blur' }],
  company: [{ max: MAX_COMPANY, message: `中标（成交）单位不超过 ${MAX_COMPANY} 个字`, trigger: 'blur' }],
  // 选填字段：空值会跳过 pattern 校验，所以只有填了才校验格式
  creditCode: [
    { max: MAX_CREDIT_CODE, message: `统一社会信用代码不超过 ${MAX_CREDIT_CODE} 位`, trigger: 'blur' },
    { pattern: /^[0-9A-Za-z]{18}$/, message: '请输入18位统一社会信用代码', trigger: 'blur' },
  ],
  companyNature: [{ max: MAX_NATURE, message: `单位性质不超过 ${MAX_NATURE} 个字`, trigger: 'blur' }],
  registeredAddress: [{ max: MAX_ADDRESS, message: `单位注册地址不超过 ${MAX_ADDRESS} 个字`, trigger: 'blur' }],
  unitLeader: [{ max: MAX_UNIT_LEADER, message: `单位负责人不超过 ${MAX_UNIT_LEADER} 个字`, trigger: 'blur' }],
  unitLeaderPhone: [{ max: MAX_UNIT_LEADER_PHONE, message: `单位负责人联系方式不超过 ${MAX_UNIT_LEADER_PHONE} 个字`, trigger: 'blur' }],
  leader: [{ max: MAX_LEADER, message: `项目经理／总监理工程师不超过 ${MAX_LEADER} 个字`, trigger: 'blur' }],
  phone: [{ max: MAX_PHONE, message: `项目经理／总监理工程师联系方式不超过 ${MAX_PHONE} 个字`, trigger: 'blur' }],
};

watch(visible, (opened) => {
  if (!opened) return;
  const source = props.tender || {};
  form.category = source.category || '';
  form.tenderName = source.tenderName || '';
  form.company = source.company || '';
  form.creditCode = source.creditCode || '';
  form.companyNature = source.companyNature || '';
  form.registeredAddress = source.registeredAddress || '';
  form.unitLeader = source.unitLeader || '';
  form.unitLeaderPhone = source.unitLeaderPhone || '';
  form.leader = source.leader || '';
  form.phone = source.phone || '';
  formRef.value && formRef.value.clearValidate();
});

function handleClosed () {
  submitting.value = false;
  formRef.value && formRef.value.resetFields();
}

/** 空字符串一律转 null：契约 2.3 的可空列不该收到 "" */
function orNull (value) {
  return value === '' || value === undefined || value === null ? null : value;
}

async function handleSubmit () {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  const payload = {
    category: orNull(form.category),
    tenderName: form.tenderName,
    // 标段是最高维度：归属由后端自动补齐，界面不再强制要求
    projectId: projectId.value || null,
    company: orNull(form.company),
    creditCode: orNull(form.creditCode),
    companyNature: orNull(form.companyNature),
    registeredAddress: orNull(form.registeredAddress),
    unitLeader: orNull(form.unitLeader),
    unitLeaderPhone: orNull(form.unitLeaderPhone),
    leader: orNull(form.leader),
    phone: orNull(form.phone),
  };

  submitting.value = true;
  try {
    if (isEdit.value) {
      await updateTender({ id: props.tender.id, ...payload });
      ElMessage.success('标段更新成功');
    } else {
      await addTender(payload);
      ElMessage.success('标段新增成功');
    }
    visible.value = false;
    emit('saved', { mode: isEdit.value ? 'update' : 'add', tenderName: form.tenderName });
  } catch (error) {
    // 拦截器已提示，见 utils/request.js
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
/* 同上：不覆盖弹窗骨架，只约束自己的表单宽度 */
.tender-dialog_form {
  padding-right: 8px;
  max-height: 66vh;
  overflow-y: auto;
}
</style>
