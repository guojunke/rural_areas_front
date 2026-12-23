/**
 * 会议纪要管理：后台维护，支持纪要字段与图片、文件附件。
 * 列表/详情返回的 imageList、fileList 为文件名，直接用 @/api/file.js 的 getFileUrl 访问。
 */
import request from '@/utils/request';

function appendFileList (formData, field, files) {
  (files || []).forEach((file) => {
    if (file) formData.append(field, file);
  });
}

function buildFormData (payload = {}, withKeep = false) {
  const formData = new FormData();
  if (payload.id !== undefined && payload.id !== null && payload.id !== '') {
    formData.append('id', payload.id);
  }
  const fields = {
    title: payload.title,
    meetingTime: payload.meetingTime,
    location: payload.location,
    host: payload.host,
    attendees: payload.attendees,
    content: payload.content,
  };
  Object.keys(fields).forEach((key) => {
    const value = fields[key];
    if (value === undefined || value === null) return;
    formData.append(key, value);
  });
  if (withKeep) {
    (payload.keepImages || []).forEach((name) => formData.append('keepImages', name));
    (payload.keepFiles || []).forEach((name) => formData.append('keepFiles', name));
  }
  appendFileList(formData, 'images', payload.images);
  appendFileList(formData, 'files', payload.files);
  return formData;
}

/** GET /api/meetingMinutes/list params: {keyword?, pageNum, pageSize} */
export function listMeetingMinutes (params) {
  return request({
    url: '/meetingMinutes/list',
    method: 'get',
    params,
  });
}

/** GET /api/meetingMinutes/detail?id= -> {id, title, meetingTime, location, host, attendees, content, imageList, fileList, gmtCreate, gmtModified} */
export function getMeetingMinutesDetail (id) {
  return request({
    url: '/meetingMinutes/detail',
    method: 'get',
    params: { id },
  });
}

/**
 * POST /api/meetingMinutes/add （multipart）
 * @param {Object} payload {title, meetingTime?, location?, host?, attendees?, content?, images?: File[], files?: File[]}
 */
export function addMeetingMinutes (payload = {}) {
  return request({
    url: '/meetingMinutes/add',
    method: 'post',
    data: buildFormData(payload, false),
  });
}

/**
 * POST /api/meetingMinutes/update （multipart）
 * @param {Object} payload {id, title, meetingTime?, location?, host?, attendees?, content?,
 *   keepImages?: string[], keepFiles?: string[], images?: File[], files?: File[]}
 */
export function updateMeetingMinutes (payload = {}) {
  return request({
    url: '/meetingMinutes/update',
    method: 'post',
    data: buildFormData(payload, true),
  });
}

/** POST /api/meetingMinutes/delete data: {id} */
export function deleteMeetingMinutes (data) {
  return request({
    url: '/meetingMinutes/delete',
    method: 'post',
    data,
  });
}
