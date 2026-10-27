import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { HARDWARE_MODELS, aofeiError, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const name = getRouterParam(event, 'name');
  const model = HARDWARE_MODELS[name ?? ''];
  if (!model) {
    return aofeiError('未找到对应的硬件型号');
  }

  return aofeiSuccess(model);
});
