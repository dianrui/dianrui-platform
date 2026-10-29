import { eventHandler, getQuery, setHeader } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { buildCleaningExportCsv } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const csv = buildCleaningExportCsv(
    query.regionName ? String(query.regionName) : undefined,
    query.suggestOnly === 'true' || query.suggestOnly === '1',
  );
  setHeader(event, 'Content-Type', 'application/vnd.ms-excel; charset=utf-8');
  setHeader(
    event,
    'Content-Disposition',
    'attachment; filename="photovoltaic-cleaning-analysis.xls"',
  );
  return `\uFEFF${csv}`;
});
