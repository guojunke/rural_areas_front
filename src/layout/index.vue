<template>
  <div class="app" :class="{ compact: isCollapse }">
    <aside class="sidebar">
      <Sidebar :collapsed="isCollapse" />
    </aside>
    <div class="main">
      <header class="topbar">
        <Navbar :collapsed="isCollapse" @toggle="toggleCollapse" />
      </header>
      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Navbar from './Navbar.vue';
import Sidebar from './Sidebar.vue';

const isCollapse = ref(false);
const NARROW = 1100;
let userToggled = false;

function applyViewport () {
  // 窄屏强制收窄侧栏；用户手动切换后，仅在宽屏恢复展开
  if (window.innerWidth <= NARROW) {
    isCollapse.value = true;
  } else if (!userToggled) {
    isCollapse.value = false;
  }
}

function toggleCollapse () {
  userToggled = true;
  isCollapse.value = !isCollapse.value;
}

onMounted(() => {
  applyViewport();
  window.addEventListener('resize', applyViewport);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', applyViewport);
});
</script>

<style lang="scss" scoped>
.app {
  position: relative;
  z-index: 1;
  display: flex;
  height: 100vh;
  width: 100%;
  overflow: hidden;
}

.sidebar {
  flex: 0 0 248px;
  width: 248px;
  overflow: hidden;
  border-right: 1px solid var(--line);
  background: linear-gradient(180deg, var(--panel), var(--bg2));
  transition: width 0.25s ease, flex-basis 0.25s ease;
}

.app.compact .sidebar {
  flex-basis: 76px;
  width: 76px;
}

.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.topbar {
  flex: 0 0 76px;
  height: 76px;
  border-bottom: 1px solid var(--line);
  background: rgba(8, 17, 32, 0.55);
  backdrop-filter: blur(14px);
}

html[data-theme='light'] .topbar {
  background: rgba(255, 255, 255, 0.72);
}

.content {
  flex: 1;
  overflow: auto;
}
</style>
