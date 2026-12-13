import request from '@/utils/request';

/** 驾驶舱总览：项目/标段/工程量统计、进度排行、类型分布、动态与待办 */
export function overview () {
  return request({
    url: '/dashboard/overview',
    method: 'get',
    // 后端未启动时驾驶舱用占位数据渲染，不弹出全局错误提示
    silent: true,
  });
}
