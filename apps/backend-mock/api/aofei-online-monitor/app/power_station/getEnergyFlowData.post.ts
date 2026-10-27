import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const station = aofeiStations.find(
    (s) => s.uuid === body.stationUUID || s.id === body.stationUUID,
  );
  const installCapacity = station?.installcapacity ?? 1;
  const p = Math.round(installCapacity * 0.72 * 100) / 100;

  return aofeiSuccess({
    installCapacity,
    p,
    pdc: Math.round(p * 1.03 * 100) / 100,
  });
});
