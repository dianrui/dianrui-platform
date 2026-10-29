import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';
import { buildStringUpholdDetail } from '~/utils/aofei-string-uphold-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const id = getRouterParam(event, 'id');
  const row = aofeiWorkOrders.find((w) => w.id === id);
  if (!row) {
    return aofeiError('工单不存在');
  }

  return aofeiSuccess(buildStringUpholdDetail(row));
});
