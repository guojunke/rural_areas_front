import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';

import App from './App.vue';
import router from './router';
import { useThemeStore } from '@/store/theme';
import '@/styles/index.scss';

const app = createApp(App);

// pinia 必须先于 router 安装：路由守卫里会 useUserStore()
const pinia = createPinia();
app.use(pinia);

// 在挂载前应用已保存的明暗主题，避免首屏闪白
useThemeStore(pinia);

app.use(router);
app.use(ElementPlus, { locale: zhCn });

app.mount('#app');
