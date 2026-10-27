import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiRoleRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const index = aofeiRoleRows.findIndex((row) => row.id === body.id);
  if (index === -1) {
    return aofeiError('角色不存在');
  }
  aofeiRoleRows.splice(index, 1);
  return aofeiSuccess(null);
});
