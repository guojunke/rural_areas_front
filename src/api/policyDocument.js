/**
 * 规范政策文件管理：全局数据，上传时按类型区分，支持多个附件。
 */
import request from '@/utils/request';

/** 文件类型，与后端 PolicyDocumentServiceImpl 的白名单保持一致 */
export const POLICY_TYPES = ['标段规范', '政策'];

/** GET /api/policyDocument/listPolicyDocumentData params: {type?, keyword?, pageNum, pageSize} */
export function listPolicyDocumentData (params) {
  return request({
    url: '/policyDocument/listPolicyDocumentData',
    method: 'get',
    params,
  });
}

/**
 * POST /api/policyDocument/add （multipart）
 * @param {Object} payload {fileName, type, files} —— files 为 File/Blob 数组
 */
export function addPolicyDocument (payload = {}) {
  const { fileName, type, files = [] } = payload;
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });
  const fields = { fileName, type };
  Object.keys(fields).forEach((key) => {
    const value = fields[key];
    if (value === undefined || value === null || value === '') return;
    formData.append(key, value);
  });
  return request({
    url: '/policyDocument/add',
    method: 'post',
    data: formData,
  });
}

/** POST /api/policyDocument/delete data: {id} */
export function deletePolicyDocument (data) {
  return request({
    url: '/policyDocument/delete',
    method: 'post',
    data,
  });
}
