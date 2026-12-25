/**
 * 菜单与业务路由的唯一来源：路径、中文名、图标、分组、页面组件。
 * router/index.js 据此生成布局路由的 children，layout/Sidebar.vue 据此渲染菜单。
 * 单独成文件是为了断开 Sidebar -> router -> Layout -> Sidebar 的循环引用。
 */
export const menuRoutes = [
  {
    path: '/Dashboard',
    name: 'Dashboard',
    title: '总览驾驶舱',
    icon: 'Odometer',
    group: '指挥中心',
    component: () => import('@/views/Dashboard/index.vue'),
  },
  {
    path: '/EngNumManage',
    name: 'EngNumManage',
    title: '工程量管理',
    icon: 'Grid',
    group: '业务管理',
    component: () => import('@/views/EngNumManage/index.vue'),
  },
  {
    path: '/EngRateManage',
    name: 'EngRateManage',
    title: '工程进度管理',
    icon: 'TrendCharts',
    group: '业务管理',
    component: () => import('@/views/EngRateManage/index.vue'),
  },
  {
    path: '/UploadLocalImg',
    name: 'UploadLocalImg',
    title: '上传定位图片',
    icon: 'Upload',
    group: '业务管理',
    hidden: true, // 暂时隐藏入口，后续恢复时去掉该字段即可
    component: () => import('@/views/UploadLocalImg/index.vue'),
  },
  {
    path: '/NotifyManage',
    name: 'NotifyManage',
    title: '通知单管理',
    icon: 'Bell',
    group: '业务管理',
    component: () => import('@/views/NotifyManage/index.vue'),
  },
  {
    path: '/PrintManage',
    name: 'PrintManage',
    title: '资料打印',
    icon: 'Printer',
    group: '业务管理',
    component: () => import('@/views/PrintManage/index.vue'),
  },
  {
    path: '/SceneVideo',
    name: 'SceneVideo',
    title: '现场影音',
    icon: 'VideoCamera',
    group: '业务管理',
    component: () => import('@/views/SceneVideo/index.vue'),
  },
  {
    path: '/TenderManage',
    name: 'TenderManage',
    title: '标段资料管理',
    icon: 'Folder',
    group: '业务管理',
    component: () => import('@/views/TenderManage/index.vue'),
  },
  {
    path: '/PolicyDocument',
    name: 'PolicyDocument',
    title: '规范政策文件管理',
    icon: 'Document',
    group: '业务管理',
    component: () => import('@/views/PolicyDocument/index.vue'),
  },
  {
    path: '/FundPayment',
    name: 'FundPayment',
    title: '资金拨付',
    icon: 'Money',
    group: '业务管理',
    component: () => import('@/views/FundPayment/index.vue'),
  },
  {
    path: '/MeetingMinutes',
    name: 'MeetingMinutes',
    title: '会议纪要',
    icon: 'Notebook',
    group: '业务管理',
    component: () => import('@/views/MeetingMinutes/index.vue'),
  },
  {
    path: '/Milestone',
    name: 'Milestone',
    title: '里程碑管理',
    icon: 'Flag',
    group: '业务管理',
    component: () => import('@/views/Milestone/index.vue'),
  },
  {
    path: '/UserManage',
    name: 'UserManage',
    title: '用户管理',
    icon: 'User',
    group: '系统设置',
    component: () => import('@/views/UserManage/index.vue'),
  },
];

/** 按 group 分组，保持声明顺序 */
export function groupedRoutes () {
  const groups = new Map();
  menuRoutes.forEach((item) => {
    if (item.hidden) return;
    const key = item.group || '业务管理';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return Array.from(groups, ([name, items]) => ({ name, items }));
}
