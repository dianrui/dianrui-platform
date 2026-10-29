import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { buildCleaningStringGroups } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const data = buildCleaningStringGroups(String(query.siteUuid ?? ''));
  return aofeiSuccess(data, data.length);
});
