import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const id = String(body.id ?? body.data ?? '');
  const row = aofeiWorkOrders.find((w) => w.id === id);
  if (!row) {
    return aofeiError('工单不存在');
  }
  if (row.workOrderState === 'Complete') {
    return aofeiError('工单已完成，请勿重复操作');
  }

  row.workOrderState = 'Complete';
  row.workOrderStepState = '已完成';
  if (!row.actualProcessingEndTime) {
    row.actualProcessingEndTime = new Date()
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');
  }

  return aofeiSuccess(row);
});
