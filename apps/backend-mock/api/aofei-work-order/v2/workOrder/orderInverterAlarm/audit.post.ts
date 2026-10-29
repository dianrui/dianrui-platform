import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { auditAlarmOrder } from '~/utils/aofei-alarm-store';

/**
 * 审核告警消缺工单
 * body: { id, audit: 'PASS' | 'REJECT', auditRemark }
 */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const row = auditAlarmOrder(
    String(body.id ?? ''),
    String(body.audit ?? ''),
    String(body.auditRemark ?? ''),
  );
  if (!row) {
    return aofeiError('工单不存在');
  }
  return aofeiSuccess(row);
});
