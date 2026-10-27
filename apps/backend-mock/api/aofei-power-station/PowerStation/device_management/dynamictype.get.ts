import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { DEVICE_TYPES, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }
  return aofeiSuccess(DEVICE_TYPES);
});
