import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { pageObjectiveTargets } from '~/utils/aofei-objectives';

/** 运维目标报表：GET /aofei-power-station/powerStationProductionPlanning/pageTarget */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const { list, total } = pageObjectiveTargets({
    chargeperson: query.chargeperson ? String(query.chargeperson) : '',
    current: query.current as string,
    pageSize: query.pageSize as string,
    siteName: query.siteName ? String(query.siteName) : '',
    year: query.year as string,
  });

  return aofeiSuccess(list, total);
});
