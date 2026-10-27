import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess, saveStringConfigs } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = await readBody(event);
  if (
    !Array.isArray(body?.snList) ||
    body.snList.length === 0 ||
    !Array.isArray(body.stringConfigDTOList)
  ) {
    return aofeiError('参数不完整');
  }

  for (const sn of body.snList) {
    saveStringConfigs(sn, structuredClone(body.stringConfigDTOList));
  }
  return aofeiSuccess(true);
});
