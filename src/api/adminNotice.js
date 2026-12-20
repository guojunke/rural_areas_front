/**
 * 后台通知单管理：读取/删除监理端写入的 supervisor_notice 数据。
 * 与 app 端 /api/supervisorNotice 相互独立，不改变其权限与流转逻辑。
 */
import request from '@/utils/request';

/**
 * GET /api/adminNotice/list
 * @param {Object} params {status, projectId, tenderId, pageNum, pageSize}
 * -> 分页，行 {id, serialNo, title, status, statusName, content, issuerName, tenderName, submitTime, entryCount, fileNameList}
 */
export function listAdminNotice (params) {
  return request({
    url: '/adminNotice/list',
    method: 'get',
    params,
  });
}

/** GET /api/adminNotice/detail?id= -> {id, serialNo, title, status, statusName, issuerName, tenderName, submitTime, entries:[{round,phase,content,userName,submitTime,reviewerName,reviewComment,reviewedAt,fileNameList}]} */
export function getAdminNoticeDetail (id) {
  return request({
    url: '/adminNotice/detail',
    method: 'get',
    params: { id },
  });
}

/** DELETE /api/adminNotice/delete?id= — 仅超管/业主可用，施工/监理由后端拦截 */
export function deleteAdminNotice (id) {
  return request({
    url: '/adminNotice/delete',
    method: 'delete',
    params: { id },
  });
}
