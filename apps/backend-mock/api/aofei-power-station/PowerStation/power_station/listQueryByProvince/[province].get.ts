import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { listSitesByProvince } from '~/utils/aofei-curve';

/** 发电曲线左侧树：按省份查询电站 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  const province = decodeURIComponent(String(getRouterParam(event, 'province') ?? ''));
  return aofeiSuccess(listSitesByProvince(province));
});
