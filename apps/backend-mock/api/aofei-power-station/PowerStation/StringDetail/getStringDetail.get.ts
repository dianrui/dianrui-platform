import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStringDetails } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const row = aofeiStringDetails.find((r) => r.id === String(query.id ?? ''));
  if (!row) {
    return aofeiError('组串信息不存在');
  }

  return aofeiSuccess(row);
});
