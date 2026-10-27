import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStringDetails } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const row = aofeiStringDetails.find((r) => r.id === String(body.id ?? ''));
  if (!row) {
    return aofeiError('组串信息不存在');
  }

  const fields = [
    'coefficient',
    'maxModulePower',
    'moduleOpenCircuitVoltage',
    'moduleQuantity',
    'moduleShortCircuitCurrent',
    'optimalModuleOperatingCurrent',
    'optimalModuleOperatingVoltage',
    'pvIndex',
    'pvType',
    'remark',
    'stringCapacity',
  ];
  fields.forEach((field) => {
    if (body[field] !== undefined) {
      (row as any)[field] = body[field];
    }
  });

  return aofeiSuccess(row);
});
