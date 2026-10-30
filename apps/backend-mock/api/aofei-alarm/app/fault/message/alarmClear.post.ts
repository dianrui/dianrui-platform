import { eventHandler, readBody } from 'h3';
import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';
import { aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) return unAuthorizedResponse(event);
  await readBody(event).catch(() => ({}));
  return aofeiSuccess(true);
});
