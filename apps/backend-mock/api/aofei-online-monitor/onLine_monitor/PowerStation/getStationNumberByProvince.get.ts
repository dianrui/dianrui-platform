import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { buildProvinceStationStatistics } from '~/utils/aofei-curve';

/** 发电曲线左侧树：各省电站数量 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  return aofeiSuccess(buildProvinceStationStatistics());
});
