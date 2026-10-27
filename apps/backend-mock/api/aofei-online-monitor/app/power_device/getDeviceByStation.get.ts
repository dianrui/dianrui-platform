import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiMonitorDevices } from '~/utils/aofei-pages-store';

/** 按电站查询设备监测可选设备列表 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const uuid = query.powerStationUuid ?? query.uuid;
  let list = [...aofeiMonitorDevices];
  if (uuid) {
    list = list.filter((d) => d.powerStationUuid === String(uuid));
  }
  return aofeiSuccess(list);
});
