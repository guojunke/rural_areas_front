<template>
  <div class="sidebar" :class="{ compact: collapsed }">
    <div class="brand" :title="collapsed ? '智慧高标 · 数字指挥中心' : ''">
      <div class="brand-mark">
        <el-icon><Odometer /></el-icon>
      </div>
      <div v-if="!collapsed" class="brand-txt">
        <b>智慧高标</b>
        <span>Command Center</span>
      </div>
    </div>

    <nav class="nav">
      <template v-for="group in groups" :key="group.name">
        <div v-if="!collapsed" class="nav-group">{{ group.name }}</div>
        <button
          v-for="item in group.items"
          :key="item.path"
          class="nav-item"
          :class="{ active: route.path === item.path }"
          :title="collapsed ? item.title : ''"
          @click="router.push(item.path)"
        >
          <el-icon><component :is="iconMap[item.icon]" /></el-icon>
          <span v-if="!collapsed">{{ item.title }}</span>
        </button>
      </template>
    </nav>

    <div class="side-foot">
      <div class="health" title="当前后端服务状态">
        <span class="dot"></span>
        <span v-if="!collapsed" class="txt">系统运行正常 · <b>在线</b></span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Bell,
  Document,
  Flag,
  Folder,
  Grid,
  Money,
  Notebook,
  Odometer,
  Printer,
  TrendCharts,
  Upload,
  User,
  VideoCamera,
} from '@element-plus/icons-vue';
import { groupedRoutes } from '@/router/menu';
import { useUserStore } from '@/store/user';

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
});

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
// 用户管理仅超管/业主可见；监理与施工单位不展示该入口。
const groups = computed(() => groupedRoutes().map((group) => ({
  ...group,
  items: group.items.filter((item) => item.name !== 'UserManage' || userStore.canManageUsers),
})).filter((group) => group.items.length));

const iconMap = {
  Odometer,
  Grid,
  TrendCharts,
  Upload,
  Bell,
  VideoCamera,
  Folder,
  Document,
  Money,
  Notebook,
  Printer,
  Flag,
  User,
};
</script>

<style lang="scss" scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.brand {
  display: flex;
  align-items: center;
  flex: 0 0 76px;
  gap: 12px;
  height: 76px;
  padding: 0 20px;
  border-bottom: 1px solid var(--line);
  overflow: hidden;
}

.brand-mark {
  position: relative;
  display: grid;
  flex: 0 0 38px;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--line2);
  border-radius: 11px;
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.18), rgba(79, 140, 255, 0.1));
  color: var(--cyan);
  font-size: 21px;

  &::after {
    content: '';
    position: absolute;
    inset: -3px;
    border: 1px solid rgba(34, 211, 238, 0.22);
    border-radius: 14px;
    animation: pulseRing 3s ease-in-out infinite;
  }
}

@keyframes pulseRing {
  0%, 100% { opacity: 0.25; transform: scale(1); }
  50% { opacity: 0.75; transform: scale(1.06); }
}

.brand-txt {
  min-width: 0;
  white-space: nowrap;

  b {
    display: block;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.5px;
  }

  span {
    display: block;
    margin-top: 2px;
    color: var(--dim);
    font-size: 10px;
    letter-spacing: 2.2px;
    text-transform: uppercase;
  }
}

.nav {
  flex: 1;
  padding: 18px 12px;
  overflow-x: hidden;
  overflow-y: auto;
}

.nav-group {
  padding: 0 12px;
  margin: 8px 0 10px;
  color: var(--dim);
  font-size: 10px;
  letter-spacing: 2px;
  white-space: nowrap;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 13px;
  width: 100%;
  height: 44px;
  padding: 0 12px;
  margin-bottom: 5px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  cursor: pointer;
  text-align: left;
  white-space: nowrap;
  transition: background 0.18s, color 0.18s, transform 0.18s;

  .el-icon {
    flex: 0 0 18px;
    font-size: 18px;
  }

  &:hover {
    background: rgba(79, 140, 255, 0.09);
    color: var(--text);
    transform: translateX(2px);
  }

  &.active {
    background: linear-gradient(90deg, rgba(34, 211, 238, 0.16), rgba(79, 140, 255, 0.06));
    color: var(--text);

    &::before {
      content: '';
      position: absolute;
      top: 9px;
      bottom: 9px;
      left: -12px;
      width: 3px;
      border-radius: 0 3px 3px 0;
      background: var(--cyan);
      box-shadow: 0 0 12px var(--cyan);
    }

    .el-icon { color: var(--cyan); }
  }
}

.compact .nav-item {
  justify-content: center;
  padding: 0;
}

.side-foot {
  flex: 0 0 auto;
  padding: 14px;
  border-top: 1px solid var(--line);
}

.health {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(52, 211, 153, 0.05);
  white-space: nowrap;

  .dot {
    flex: 0 0 7px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--green);
    box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.13);
    animation: blink 2.2s ease-in-out infinite;
  }

  .txt {
    color: var(--muted);
    font-size: 11px;

    b { color: var(--green); font-weight: 600; }
  }
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
</style>
