import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { buildStationDeviceTree } from '~/utils/aofei-realtime-store';

/** 实时监测页左侧「省 / 市 / 电站」设备树（电站节点由 getSiteTreeDeviceList 懒加载） */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  return aofeiSuccess(buildStationDeviceTree(String(query.query ?? '')));
});
