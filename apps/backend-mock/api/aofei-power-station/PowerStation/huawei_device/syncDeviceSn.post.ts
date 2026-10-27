import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const siteUuid = String(body.siteUuid ?? '');

  const devices = aofeiDevices.filter(
    (d) => !siteUuid || d.stationUuid === siteUuid || d.powerstationuuid?.includes(siteUuid),
  );
  devices.forEach((d, idx) => {
    d.name = `${d.name}（华为同步${idx + 1}）`;
  });

  return aofeiSuccess({ syncCount: devices.length });
});
