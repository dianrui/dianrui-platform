import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiError, aofeiSuccess, ensureDynamicValues } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const id = getRouterParam(event, 'id');
  const device = aofeiDevices.find((d) => d.id === id);
  if (!device) {
    return aofeiError('设备不存在');
  }

  return aofeiSuccess({
    dynamicValueVOs: ensureDynamicValues(device),
    photovoltaicDeviceVO: device,
  });
});
