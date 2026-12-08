import { ref } from 'vue';
import { defineStore } from 'pinia';

const THEME_KEY = 'hgb-theme';

function initialTheme () {
  const saved = window.localStorage.getItem(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'dark';
}

/** 明暗主题：写 html[data-theme]，全局 CSS 变量随之切换 */
export const useThemeStore = defineStore('theme', () => {
  const theme = ref(initialTheme());

  function apply () {
    document.documentElement.dataset.theme = theme.value;
    window.localStorage.setItem(THEME_KEY, theme.value);
  }

  function toggle () {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
    apply();
  }

  apply();

  return { theme, toggle, apply };
});
