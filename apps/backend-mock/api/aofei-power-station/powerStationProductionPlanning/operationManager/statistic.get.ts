import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { buildObjectiveStatistic } from '~/utils/aofei-objectives';

/** 运维目标看板：GET /aofei-power-station/powerStationProductionPlanning/operationManager/statistic */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  return aofeiSuccess(
    buildObjectiveStatistic({
      chargeperson: query.chargeperson ? String(query.chargeperson) : '',
      siteName: query.siteName ? String(query.siteName) : '',
      year: query.year as string,
    }),
  );
});
