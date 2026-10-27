import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess, POWERSTATIONS } from '~/utils/aofei-store';
import { buildCurveData } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const names: string[] =
    Array.isArray(body.siteNames) && body.siteNames.length > 0
      ? body.siteNames.slice(0, 10)
      : POWERSTATIONS.map((p) => p.name).slice(0, 3);
  return aofeiSuccess(buildCurveData(names));
});
