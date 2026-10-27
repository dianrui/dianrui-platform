import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiCleanLogs } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const current = Number(query.current ?? 1);
  const pageSize = Number(query.pageSize ?? 10);
  const siteUuid = String(query.siteUuid ?? '');

  const list = siteUuid
    ? aofeiCleanLogs.filter((r) => r.siteUuid === siteUuid)
    : [...aofeiCleanLogs];
  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
