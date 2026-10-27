import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess, upsertDynamicValues } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = await readBody(event);
  if (!Array.isArray(body)) {
    return aofeiError('参数不合法');
  }

  upsertDynamicValues(body);
  return aofeiSuccess(true);
});
