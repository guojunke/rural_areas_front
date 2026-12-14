/**
 * 打印资料模块：监理通知单 / 监理日志 / 施工日志 三合一归档打印。
 *
 * 后端由移动端写入的三类数据统一聚合，前端提供 Word 生成预览与浏览器打印。
 */
import request from '@/utils/request';

/**
 * GET /api/print/list
 * @param {Object} params {category, startTime, endTime, pageNum, pageSize}
 *  category: notice | supervision | construction；留空为全部
 *  startTime/endTime: yyyy-MM-dd，按提交时间(last_submit_at)筛选
 * -> 分页，行 {key, category, categoryName, id, title, date, content, person,
 *    status, imageCount, images:[{fileName,url}]}
 */
export function listPrintRecords (params) {
  return request({
    url: '/print/list',
    method: 'get',
    params,
  });
}

/**
 * GET /api/print/word —— 生成 Word 文档（二进制流）。
 * 传 key（`category:id`）时只生成该条记录（操作列「生成Word文档」使用）；
 * 不传 key 时按当前 Tab + 时间范围对列表全部数据一次性生成（一键生成使用）。
 * 后端按时间正序生成，每页最多 4 张图片。
 * @param {Object} params {key} 或 {category, startTime, endTime}
 * @returns {Promise<Blob>} docx 二进制
 */
export function generatePrintWord (params) {
  return request({
    url: '/print/word',
    method: 'get',
    params,
    responseType: 'blob',
    // Word 生成可能较慢，单独放宽超时
    timeout: 120000,
  });
}

/** 触发浏览器下载 Blob（生成 Word 后用）。 */
export function downloadWordBlob (blob, fileName) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
