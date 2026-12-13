/**
 * 标段优先的数据范围工具。
 *
 * 业务上标段是最高维度，界面不再展示"项目区"。
 * 但后端部分接口契约仍要求 projectId，这里由选中的标段反查得到，
 * 仅作为隐式参数传递，不在任何页面上呈现。
 */
import { getTendersList } from '@/api/tender';

/** 加载当前账号可见的全部标段（后端已按数据权限过滤） */
export async function loadTenders () {
  const res = await getTendersList({});
  return (res && res.data) || [];
}

/** 由标段 id 反查所属项目区 id，供后端必传 projectId 的接口使用 */
export function projectIdOf (tenderId, tenders) {
  const hit = (tenders || []).find((item) => String(item.id) === String(tenderId));
  if (!hit) return undefined;
  return hit.projectId;
}

/** 由标段 id 取标段名 */
export function tenderNameOf (tenderId, tenders) {
  const hit = (tenders || []).find((item) => String(item.id) === String(tenderId));
  return hit ? hit.tenderName : '';
}

/** 由工程类型树（项目区 -> 标段）拍平成标段数组，并补回隐式 projectId */
export function flattenTenders (tree) {
  const list = [];
  (tree || []).forEach((project) => {
    (project.tenderList || []).forEach((tender) => {
      list.push({ ...tender, projectId: tender.projectId || project.id });
    });
  });
  return list;
}
