import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { saveObjectiveException } from '~/utils/aofei-objectives';

/** 看板「情况说明」保存：POST /aofei-power-station/powerStationProductionPlanning/exception/save */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  return aofeiSuccess(
    saveObjectiveException(String(body.siteUuid ?? ''), String(body.remark ?? '')),
  );
});
