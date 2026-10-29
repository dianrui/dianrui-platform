import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { getAlarmOrderDetail } from '~/utils/aofei-alarm-store';

/**
 * 告警消缺工单明细（基础信息 + 告警逆变器列表）
 */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const id = String(event.context.params?.id ?? '');
  const detail = getAlarmOrderDetail(id);
  if (!detail) {
    return aofeiError('工单不存在');
  }
  return aofeiSuccess(detail);
});
