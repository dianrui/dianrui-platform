import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess, POWERSTATIONS } from '~/utils/aofei-store';
import { buildGenerationCurve } from '~/utils/aofei-curve';
import { buildCurveData } from '~/utils/aofei-pages-store';

/**
 * 发电曲线数据。
 *
 * - 运维平台（/Statistical/curve）：{ date, powerStationUuids } → 每个电站一组 { time, value }
 * - 营账平台：{ siteNames } → { days, series }
 */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  const body = (await readBody(event).catch(() => ({}))) ?? {};

  const uuids: string[] = Array.isArray(body.powerStationUuids)
    ? body.powerStationUuids.slice(0, 10)
    : [];
  if (uuids.length > 0) {
    return aofeiSuccess(
      buildGenerationCurve(uuids, body.date ? String(body.date) : undefined),
    );
  }

  const names: string[] =
    Array.isArray(body.siteNames) && body.siteNames.length > 0
      ? body.siteNames.slice(0, 10)
      : POWERSTATIONS.map((p) => p.name).slice(0, 3);
  return aofeiSuccess(buildCurveData(names));
});
