import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiSettlementOrganRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const index = aofeiSettlementOrganRows.findIndex(
    (row) => row.code === body.code,
  );
  if (index === -1) {
    return aofeiError('结算组织不存在');
  }
  aofeiSettlementOrganRows.splice(index, 1);
  return aofeiSuccess(null);
});
