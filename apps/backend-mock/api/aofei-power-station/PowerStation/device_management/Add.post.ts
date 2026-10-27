import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiError, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = await readBody(event);
  if (!body?.sn || !body?.name || !body?.dynamictype) {
    return aofeiError('参数不完整');
  }
  if (aofeiDevices.some((d) => d.sn === body.sn)) {
    return aofeiError('该设备已存在');
  }

  const id = `dev-${Date.now()}`;
  aofeiDevices.unshift({
    ...body,
    alarmstate: body.alarmstate ?? 'Normal',
    createdDate: new Date().toLocaleString('zh-CN', { hour12: false }),
    id,
    isVirtually: body.isVirtually ?? false,
    powerStationName: body.powerStationName,
    usagestatus: body.usagestatus ?? 'InUse',
  });

  // 返回新设备 id，供后续 add/value 关联
  return aofeiSuccess(id);
});
