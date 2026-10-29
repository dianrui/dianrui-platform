import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import {
  buildCleaningDailyRows,
  CLEANING_LATEST_DATE,
} from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const startTime = String(query.startTime ?? '2026-09-27');
  const endTime = String(query.endTime ?? CLEANING_LATEST_DATE);
  const data = buildCleaningDailyRows(
    String(query.siteUuid ?? ''),
    startTime,
    endTime,
  );
  return aofeiSuccess(data, data.length);
});
