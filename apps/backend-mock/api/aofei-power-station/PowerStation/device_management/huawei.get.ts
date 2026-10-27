import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiSuccess } from '~/utils/aofei-store';

/**
 * 华为云设备列表（获取设备）
 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const list = aofeiDevices.slice(0, 12).map((d) => ({
    deviceName: d.name,
    deviceType: d.dynamictype,
    id: `hwd-${d.id}`,
    online: d.alarmstate,
    sn: `HW-${d.sn}`,
    station: d.powerStationName ?? '',
  }));

  return aofeiSuccess(list, list.length);
});
