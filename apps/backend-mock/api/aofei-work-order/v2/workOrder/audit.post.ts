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
  const row = aofeiWorkOrders.find((w) => w.id === String(body.id ?? ''));
  if (!row) {
    return aofeiError('工单不存在');
  }

  const pass = body.audit !== 'Reject';
  row.workOrderAudit = pass ? 'Pass' : 'NotPass';
  row.workOrderState = pass ? 'Complete' : 'Processing';
  return aofeiSuccess(row);
});
