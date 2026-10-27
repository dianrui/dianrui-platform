import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiMonitorDevices } from '~/utils/aofei-pages-store';

/** 按 SN 查询设备监测头部信息 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const sn = getRouterParam(event, 'sn');
  const device = aofeiMonitorDevices.find((d) => d.sn === sn);
  return aofeiSuccess(device ? { ...device } : null);
});
