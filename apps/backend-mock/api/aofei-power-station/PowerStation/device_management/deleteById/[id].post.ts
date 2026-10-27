import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiError, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const id = getRouterParam(event, 'id');
  const index = aofeiDevices.findIndex((d) => d.id === id);
  if (index === -1) {
    return aofeiError('设备不存在');
  }
  aofeiDevices.splice(index, 1);
  return aofeiSuccess(true);
});
