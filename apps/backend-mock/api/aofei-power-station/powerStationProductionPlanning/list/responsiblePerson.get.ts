import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { listObjectivePersons } from '~/utils/aofei-objectives';

/** 运维经理（负责人）下拉：GET /aofei-power-station/powerStationProductionPlanning/list/responsiblePerson */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  return aofeiSuccess(listObjectivePersons());
});
