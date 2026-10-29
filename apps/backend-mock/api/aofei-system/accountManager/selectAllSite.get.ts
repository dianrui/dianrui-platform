import { eventHandler } from 'h3';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';
import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

/**
 * 工单时间线 - 电站下拉（源站：/api/aofei-system/accountManager/selectAllSite）
 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const data = aofeiStations.map((station) => ({
    address: station.address,
    area: station.provincecitydistrict,
    id: station.id,
    siteName: station.name,
    siteUuid: station.uuid,
  }));

  return aofeiSuccess(data, data.length);
});
