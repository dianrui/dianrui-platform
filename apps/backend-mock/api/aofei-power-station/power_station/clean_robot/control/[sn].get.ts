import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiMonitorDevices, controlDryBrushRobot } from '~/utils/aofei-pages-store';

/** 触发干刷机器人清洗 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const sn = getRouterParam(event, 'sn');
  const device = aofeiMonitorDevices.find(
    (d) => d.sn === sn && d.deviceType === 'robot',
  );
  if (!device) {
    return aofeiError('干刷机器人不存在');
  }
  controlDryBrushRobot(sn);
  return aofeiSuccess(null);
});
