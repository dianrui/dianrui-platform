import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiError, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = await readBody(event);
  const device = aofeiDevices.find((d) => d.id === body?.id);
  if (!device) {
    return aofeiError('设备不存在');
  }

  Object.assign(device, body);
  return aofeiSuccess(true);
});
