import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const station = aofeiStations.find((s) => s.uuid === body?.uuid);
  if (!station) {
    return aofeiError('电站不存在');
  }
  Object.assign(station, body);
  return aofeiSuccess(true);
});
