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
  if (!body?.name) {
    return aofeiError('电站名称不能为空');
  }
  const uuid = `ps-${Date.now()}`;
  aofeiStations.push({ ...body, uuid });
  return aofeiSuccess({ uuid });
});
