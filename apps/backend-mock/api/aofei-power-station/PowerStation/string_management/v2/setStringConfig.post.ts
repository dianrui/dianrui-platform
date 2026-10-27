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
  if (!body?.sn || !Array.isArray(body.stringConfigDTOList)) {
    return aofeiError('参数不完整');
  }

  saveStringConfigs(body.sn, body.stringConfigDTOList);
  return aofeiSuccess(true);
});
