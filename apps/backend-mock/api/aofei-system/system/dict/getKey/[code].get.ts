import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { DICTS, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const code = getRouterParam(event, 'code');
  return aofeiSuccess(DICTS[code ?? ''] ?? { valueList: [] });
});
