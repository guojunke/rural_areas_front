/**
 * 资金拨付管理：上传表格文件（仅 xls / xlsx / csv），支持查看、启用、删除。
 * 表内记录有且只有一条处于启用状态，app 端业主查看启用的表格。
 */
import request from '@/utils/request';

/** GET /api/fundPayment/list params: {keyword?, pageNum, pageSize} */
export function listFundPayment (params) {
  return request({
    url: '/fundPayment/list',
    method: 'get',
    params,
  });
}

/**
 * POST /api/fundPayment/add （multipart）
 * @param {File[]} files 表格文件数组，以同名多部件 files 上传
 */
export function addFundPayment (files = []) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });
  return request({
    url: '/fundPayment/add',
    method: 'post',
    data: formData,
  });
}

/** POST /api/fundPayment/delete data: {id} 删除记录并清理附件与磁盘文件 */
export function deleteFundPayment (data) {
  return request({
    url: '/fundPayment/delete',
    method: 'post',
    data,
  });
}

/** POST /api/fundPayment/enable data: {id} 启用该文件（其余自动停用） */
export function enableFundPayment (data) {
  return request({
    url: '/fundPayment/enable',
    method: 'post',
    data,
  });
}

/** GET /api/fundPayment/file?id= 读取表格文件二进制流，供 SheetJS 解析 */
export function fetchFundPaymentFile (id) {
  return request({
    url: '/fundPayment/file',
    method: 'get',
    params: { id },
    responseType: 'blob',
  });
}
