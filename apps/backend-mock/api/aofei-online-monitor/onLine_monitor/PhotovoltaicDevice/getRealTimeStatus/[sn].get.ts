import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiRobotRecords } from '~/utils/aofei-pages-store';

/** 干刷机器人实时状态 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const sn = getRouterParam(event, 'sn');
  const latest = aofeiRobotRecords.find((r) => r.sn === sn);
  const realTimeState =
    latest && latest.cleanState === 'cleaning' ? 'cleaning' : 'standby';
  return aofeiSuccess({ realTimeState, sn });
});
