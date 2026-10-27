import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';

function pad(n: number, len = 3) {
  return `${n}`.padStart(len, '0');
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
      description: body.description ?? row.description,
      operationMan: body.operationMan ?? row.operationMan,
      responsiblePerson: body.responsiblePerson ?? row.responsiblePerson,
      siteName: body.siteName ?? row.siteName,
      workOrderName: body.workOrderName ?? row.workOrderName,
      workOrderState: body.workOrderState ?? row.workOrderState,
      workOrderType: body.workOrderType ?? row.workOrderType,
    });
    return aofeiSuccess(row);
  }

  const seq = aofeiWorkOrders.length + 1;
  const row = {
    actualProcessingEndTime: body.actualProcessingEndTime ?? '',
    actualProcessingStartTime: body.actualProcessingStartTime ?? '',
    createPerson: String(userInfo.username ?? 'admin'),
    createdDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
    description: body.description ?? '',
    id: `wo-${pad(seq)}`,
    operationMan: body.operationMan ?? '',
    responsiblePerson: body.responsiblePerson ?? '',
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
