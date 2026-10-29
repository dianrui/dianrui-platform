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
  const id = String(body.id ?? '');
  const index = aofeiWorkOrders.findIndex((w) => w.id === id);
  if (index === -1) {
    return aofeiError('工单不存在');
  }
  if (aofeiWorkOrders[index]!.workOrderState === 'Complete') {
    return aofeiError('工单已完成，无法取消');
  }

  const [removed] = aofeiWorkOrders.splice(index, 1);
  return aofeiSuccess(removed);
});
