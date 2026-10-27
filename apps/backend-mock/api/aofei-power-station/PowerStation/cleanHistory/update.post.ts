import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiCleanLogs } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const siteUuid = String(body.siteUuid ?? '');
  if (!siteUuid) {
    return aofeiError('电站不能为空');
  }

  const existed = body.id
    ? aofeiCleanLogs.find((r) => r.id === String(body.id))
    : undefined;
  if (existed) {
    existed.startTime = body.startTime ?? existed.startTime;
    existed.endTime = body.endTime ?? existed.endTime;
    return aofeiSuccess(existed);
  }

  const row = {
    endTime: String(body.endTime ?? ''),
    id: `clean-${aofeiCleanLogs.length + 1}`,
    siteUuid,
    startTime: String(body.startTime ?? ''),
  };
  aofeiCleanLogs.unshift(row);
  return aofeiSuccess(row);
});
