<template>
  <div class="navbar">
    <div class="crumb">
      数字指挥中心 <b>{{ route.meta.title || '总览驾驶舱' }}</b>
    </div>
    <div class="spacer"></div>

    <label class="gsearch">
      <el-icon><Search /></el-icon>
      <input
        ref="searchInput"
        v-model="keyword"
        placeholder="搜索功能…"
        autocomplete="off"
        @keydown.enter="goFirst"
        @keydown.esc="keyword = ''"
      />
      <span v-if="keyword" class="kbd">↵</span>
      <span v-else class="kbd">⌘K</span>
      <div v-if="keyword && matches.length" class="search-pop">
        <button v-for="item in matches" :key="item.path" @click="go(item.path)">
          <el-icon><component :is="iconMap[item.icon]" /></el-icon>
          {{ item.title }}
        </button>
      </div>
    </label>

    <button class="icon-btn" title="明暗主题切换" @click="themeStore.toggle">
      <el-icon><component :is="themeStore.theme === 'dark' ? Sunny : Moon" /></el-icon>
    </button>
    <button class="icon-btn" title="工程进度" @click="router.push('/EngRateManage')">
      <el-icon><Bell /></el-icon>
      <span class="notify"></span>
    </button>
    <button class="icon-btn" title="展开/收起菜单" @click="emit('toggle')">
      <el-icon><component :is="collapsed ? Expand : Fold" /></el-icon>
    </button>
    <button class="icon-btn" title="退出登录" @click="handleLogout">
      <el-icon><SwitchButton /></el-icon>
    </button>

    <div class="user-chip" :title="userStore.userInfo?.roleName || ''">
      <div class="avatar">{{ avatarText }}</div>
      <div class="uinfo">
        <b>{{ userStore.username || '未登录' }}</b>
        <span>{{ userStore.userInfo?.roleName || '系统用户' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Bell,
  Expand,
  Folder,
  Fold,
  Grid,
  Moon,
  Odometer,
  Search,
  Sunny,
  SwitchButton,
  TrendCharts,
  Upload,
  User,
  VideoCamera,
} from '@element-plus/icons-vue';
import { menuRoutes } from '@/router/menu';
import { logout as logoutApi } from '@/api/user';
import { useThemeStore } from '@/store/theme';
import { useUserStore } from '@/store/user';

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits(['toggle']);

const route = useRoute();
const router = useRouter();
const themeStore = useThemeStore();
const userStore = useUserStore();

const keyword = ref('');
const searchInput = ref(null);

const iconMap = {
  Odometer, Grid, TrendCharts, Upload, Bell, VideoCamera, Folder, User,
};

const matches = computed(() => {
  const key = keyword.value.trim().toLowerCase();
  if (!key) return [];
  return menuRoutes.filter((item) => !item.hidden && item.title.toLowerCase().includes(key)).slice(0, 6);
});

const avatarText = computed(() => {
  const name = userStore.username || '系统';
  return name.charAt(0).toUpperCase();
});

function go (path) {
  router.push(path);
  keyword.value = '';
  searchInput.value?.blur();
}

function goFirst () {
  if (matches.value.length) go(matches.value[0].path);
}

function onGlobalKey (event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.value?.focus();
  }
}

async function handleLogout () {
  try {
    await logoutApi();
  } catch (e) {
    // 退出以本地状态为准，接口失败不阻塞跳转
  }
  userStore.logout();
  router.replace('/login');
}

onMounted(() => window.addEventListener('keydown', onGlobalKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey));
</script>

<style lang="scss" scoped>
.navbar {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 100%;
  padding: 0 24px;
}

.crumb {
  color: var(--dim);
  font-size: 13px;
  white-space: nowrap;

  b {
    margin-left: 8px;
    color: var(--text);
    font-weight: 600;
  }
}

.spacer { flex: 1; }

.gsearch {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  width: 240px;
  height: 38px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--panel);
  color: var(--dim);
  transition: border-color 0.2s, box-shadow 0.2s;

  &:focus-within {
    border-color: var(--cyan);
    box-shadow: 0 0 0 3px var(--glow);
  }

  .el-icon { flex: 0 0 16px; font-size: 16px; }

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    color: var(--text);
    font-size: 12px;

    &::placeholder { color: var(--dim); }
  }

  .kbd {
    padding: 2px 5px;
    border: 1px solid var(--line2);
    border-radius: 4px;
    color: var(--dim);
    font: 600 10px var(--mono);
  }
}

.search-pop {
  position: absolute;
  top: 44px;
  left: 0;
  right: 0;
  z-index: 20;
  padding: 6px;
  border: 1px solid var(--line2);
  border-radius: 10px;
  background: var(--panel2);
  box-shadow: var(--shadow);

  button {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    height: 34px;
    padding: 0 10px;
    border-radius: 7px;
    color: var(--muted);
    font-size: 12px;
    text-align: left;

    &:hover { background: var(--panel3); color: var(--cyan); }
  }
}

.icon-btn {
  position: relative;
  display: grid;
  flex: 0 0 38px;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--panel);
  color: var(--muted);
  font-size: 17px;
  transition: 0.18s;

  &:hover {
    color: var(--cyan);
    border-color: var(--cyan);
    transform: translateY(-1px);
  }

  .notify {
    position: absolute;
    top: 7px;
    right: 8px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--red);
    box-shadow: 0 0 0 3px var(--bg);
  }
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 12px 4px 4px;
  border: 1px solid var(--line);
  border-radius: 30px;
  background: var(--panel);
  cursor: default;
}

.avatar {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--cyan), var(--blue));
  color: #04121f;
  font-size: 12px;
  font-weight: 700;
}

.uinfo {
  line-height: 1.3;
  white-space: nowrap;

  b { display: block; font-size: 12px; }
  span { color: var(--dim); font-size: 10px; }
}

@media (max-width: 1180px) {
  .gsearch { width: 170px; }
  .uinfo { display: none; }
}
</style>
