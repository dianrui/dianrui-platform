import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess, getStringConfigs } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const sn = String(query.sn ?? '');

  const list = getStringConfigs(sn).map((item) => {
    const attachment: Record<string, string> = {};
    for (const id of item.attachmentIdList ?? []) {
      attachment[id] = `/api/aofei-system/system/attachment/download/${id}`;
    }
    return { ...item, attachment };
  });

  return aofeiSuccess(list);
});
