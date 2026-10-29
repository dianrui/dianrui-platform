import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';

function pad(n: number, len = 3) {
  return `${n}`.padStart(len, '0');
}

/** 本地时间（YYYY-MM-DD HH:mm:ss），避免 toISOString 的 UTC 偏移 */
function nowText() {
  const date = new Date();
  const pad2 = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(
    date.getSeconds(),
  )}`;
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const id = String(body.id ?? '');

  if (id) {
    const row = aofeiWorkOrders.find((w) => w.id === id);
    if (!row) {
      return aofeiError('工单不存在');
    }
    Object.assign(row, {
      actualProcessingEndTime: body.actualProcessingEndTime ?? row.actualProcessingEndTime,
      actualProcessingStartTime: body.actualProcessingStartTime ?? row.actualProcessingStartTime,
      contactOwner: body.contactOwner ?? row.contactOwner,
      contactPhone: body.contactPhone ?? row.contactPhone,
      description: body.remarkPrompt ?? body.description ?? row.description,
      inspectionType: body.inspectionType ?? row.inspectionType,
      itemList: Array.isArray(body.itemList) ? body.itemList : row.itemList,
      operationMan: body.operationMan ?? row.operationMan,
      remark: body.remark ?? row.remark,
      remarkPrompt: body.remarkPrompt ?? row.remarkPrompt,
      responsiblePerson: body.responsiblePerson ?? row.responsiblePerson,
      roofStructure: body.roofStructure ?? row.roofStructure,
      siteName: body.siteName ?? row.siteName,
      workOrderName: body.workOrderName ?? row.workOrderName,
      workOrderState: body.workOrderState ?? row.workOrderState,
      workOrderType: body.workOrderType ?? row.workOrderType,
    });
    return aofeiSuccess(row);
  }

  const seq = aofeiWorkOrders.length + 1;
  const inspectionProjects: string[] = Array.isArray(body.inspectionProjects)
    ? body.inspectionProjects
    : [];
  const itemList =
    Array.isArray(body.itemList) && body.itemList.length > 0
      ? body.itemList.map((item: any, index: number) => ({
          attachmentUrlList: item.attachmentUrlList ?? [],
          checkItem: item.checkItem ?? '',
          checkResult: item.checkResult ?? null,
          checkResultCode: item.checkResultCode ?? null,
          checkType: item.checkType ?? body.inspectionType ?? '',
          id: item.id ?? `ii-${pad(seq)}-${index + 1}`,
          remark: item.remark ?? '',
          showUrlList: item.showUrlList ?? [],
        }))
      : inspectionProjects.map((project: string, index: number) => ({
          attachmentUrlList: [],
          checkItem: project,
          checkResult: null,
          checkResultCode: null,
          checkType: body.inspectionType ?? '电站巡检',
          id: `ii-${pad(seq)}-${index + 1}`,
          remark: '',
          showUrlList: [],
        }));
  const row = {
    actualProcessingEndTime: body.actualProcessingEndTime ?? '',
    actualProcessingStartTime: body.actualProcessingStartTime ?? '',
    appointTime: nowText(),
    contactOwner: body.contactOwner ?? '',
    contactPhone: body.contactPhone ?? '',
    createPerson: String(userInfo.username ?? 'admin'),
    createdDate: nowText(),
    description: body.remarkPrompt ?? body.description ?? '',
    id: `wo-${pad(seq)}`,
    inspectionType: body.inspectionType ?? inspectionProjects[0] ?? '协查',
    itemList,
    operationMan: body.operationMan ?? '',
    phone: body.phone ?? '',
    regionId: body.regionId ?? 0,
    remark: body.remark ?? '',
    remarkPrompt: body.remarkPrompt ?? body.description ?? '',
    responsiblePerson: body.responsiblePerson ?? '',
    roofStructure: body.roofStructure ?? null,
    siteName: body.siteName ?? '',
    workOrderAudit: 'NotAudit',
    workOrderName: body.workOrderName ?? `工单-${pad(seq)}`,
    workOrderState: body.workOrderState ?? 'Unstarted',
    workOrderStepState: '待处理',
    workOrderType: body.workOrderType ?? 'INSPECTION_ORDER',
  };
  aofeiWorkOrders.unshift(row);
  return aofeiSuccess(row);
});
