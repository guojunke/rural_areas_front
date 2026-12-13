<template>
  <div class="login-mask">
    <div class="login-grid"></div>
    <div class="login-card">
      <div class="login-badge"><span>◈</span> 安全访问</div>
      <h1>智慧高标 · 数字指挥中心</h1>
      <p class="desc">请输入账号登录，继续使用进度、工程量与现场资料管理。</p>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="login-form"
        @submit.prevent="handleSubmit"
      >
        <el-form-item label="账号 / 手机号" prop="mobile">
          <el-input
            v-model.trim="form.mobile"
            :maxlength="64"
            placeholder="请输入管理员分配的账号（手机号或自定义账号）"
            :prefix-icon="User"
            clearable
            @focus="clearError"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleSubmit"
            @focus="clearError"
          />
        </el-form-item>
        <p v-if="errorMessage" class="login-err">{{ errorMessage }}</p>
        <el-button
          class="login-btn"
          type="primary"
          size="large"
          :loading="loading"
          @click="handleSubmit"
        >
          登 录 系 统
        </el-button>
      </el-form>

      <p class="login-hint">账号由超级管理员在「用户管理」中创建，登录状态仅保存在当前浏览器会话。</p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Lock, User } from '@element-plus/icons-vue';
import { useUserStore } from '@/store/user';

const DEFAULT_HOME = '/Dashboard';

const router = useRouter();
const userStore = useUserStore();

const formRef = ref();
const loading = ref(false);
const errorMessage = ref('');
const form = reactive({
  mobile: '',
  password: '',
});

const rules = {
  mobile: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function clearError () {
  errorMessage.value = '';
}

async function handleSubmit () {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  loading.value = true;
  errorMessage.value = '';
  try {
    await userStore.login({ mobile: form.mobile, password: form.password });
    router.replace(DEFAULT_HOME);
  } catch (error) {
    errorMessage.value = (error && error.message) || '登录失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}
</script>

<style lang="scss" scoped>
.login-mask {
  position: relative;
  display: grid;
  place-items: center;
  height: 100vh;
  padding: 20px;
  overflow: hidden;
  background:
    radial-gradient(900px 500px at 15% 5%, rgba(34, 211, 238, 0.14), transparent 60%),
    radial-gradient(800px 500px at 90% 90%, rgba(79, 140, 255, 0.14), transparent 60%),
    var(--bg);
}

.login-grid {
  position: absolute;
  inset: 0;
  opacity: 0.28;
  background-image: linear-gradient(var(--line) 1px, transparent 1px),
    linear-gradient(90deg, var(--line) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(circle at 50% 50%, #000, transparent 78%);
}

.login-card {
  position: relative;
  width: min(430px, 100%);
  padding: 34px 34px 28px;
  border: 1px solid var(--line2);
  border-radius: 18px;
  background: linear-gradient(160deg, var(--panel), var(--panel2));
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.4);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--cyan), var(--blue), var(--violet));
  }
}

.login-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px;
  border: 1px solid rgba(34, 211, 238, 0.3);
  border-radius: 20px;
  background: rgba(34, 211, 238, 0.09);
  color: var(--cyan);
  font-size: 11px;
  font-weight: 600;
}

h1 {
  margin-top: 18px;
  font-size: 21px;
  letter-spacing: 0.4px;
}

.desc {
  margin-top: 7px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.login-form {
  display: grid;
  gap: 14px;
  margin-top: 24px;

  :deep(.el-form-item__label) {
    color: var(--muted);
    font-size: 11px;
    font-weight: 600;
  }

  :deep(.el-input__wrapper) {
    height: 42px;
    background: var(--bg2) !important;
  }
}

.login-err {
  min-height: 16px;
  color: var(--red);
  font-size: 11px;
}

.login-btn {
  height: 44px;
  font-size: 13px;
  letter-spacing: 1px;
}

.login-hint {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  color: var(--dim);
  font-size: 10px;
  line-height: 1.8;
}
</style>
