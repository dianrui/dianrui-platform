import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStringDetails } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const id = getRouterParam(event, 'id');
  const index = aofeiStringDetails.findIndex((r) => r.id === id);
  if (index < 0) {
    return aofeiError('组串信息不存在');
  }
  aofeiStringDetails.splice(index, 1);
  return aofeiSuccess(true);
});
