import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { buildStationDeviceGroups } from '~/utils/aofei-realtime-store';

/** 实时监测页电站下的设备类型分组（计量表 / 逆变器） */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  return aofeiSuccess(buildStationDeviceGroups(String(query.siteUuid ?? '')));
});
