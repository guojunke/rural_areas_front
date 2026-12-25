/**
 * 里程碑管理：后台维护，每个里程碑对应一张图片。
 * 列表/详情返回的 imageName 为文件名，直接用 @/api/file.js 的 getFileUrl 访问。
 */
import request from '@/utils/request';

function buildFormData (payload = {}) {
  const formData = new FormData();
  if (payload.id !== undefined && payload.id !== null && payload.id !== '') {
    formData.append('id', payload.id);
  }
  if (payload.title !== undefined && payload.title !== null) {
    formData.append('title', payload.title);
  }
  if (payload.remark !== undefined && payload.remark !== null) {
    formData.append('remark', payload.remark);
  }
  if (payload.image) {
    formData.append('image', payload.image);
  }
  return formData;
}

/** GET /api/milestone/list params: {keyword?, pageNum, pageSize} */
export function listMilestones (params) {
  return request({
    url: '/milestone/list',
    method: 'get',
    params,
  });
}

/** GET /api/milestone/detail?id= -> {id, title, remark, imageName, gmtCreate, gmtModified} */
export function getMilestoneDetail (id) {
  return request({
    url: '/milestone/detail',
    method: 'get',
    params: { id },
  });
}

/**
 * POST /api/milestone/add （multipart）
 * @param {Object} payload {title?, remark?, image: File}
 */
export function addMilestone (payload = {}) {
  return request({
    url: '/milestone/add',
    method: 'post',
    data: buildFormData(payload),
  });
}

/**
 * POST /api/milestone/update （multipart）
 * @param {Object} payload {id, title?, remark?, image?: File}
 */
export function updateMilestone (payload = {}) {
  return request({
    url: '/milestone/update',
    method: 'post',
    data: buildFormData(payload),
  });
}

/** POST /api/milestone/delete data: {id} */
export function deleteMilestone (data) {
  return request({
    url: '/milestone/delete',
    method: 'post',
    data,
  });
}
