import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiChargingRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const row = aofeiChargingRows.find((r) => r.id === String(body.id ?? ''));
  if (!row) {
    return aofeiError('计费配置不存在');
  }

  Object.assign(row, {
    billServiceCharge: Number(body.billServiceCharge ?? row.billServiceCharge),
    contact: body.contact ?? row.contact,
    contractNo: body.contractNo ?? row.contractNo,
    disCountMethod: body.disCountMethod ?? row.disCountMethod,
    electricityPriceChargeMode:
      body.electricityPriceChargeMode ?? row.electricityPriceChargeMode,
    hasAdditionalSubsidies:
      body.hasAdditionalSubsidies ?? row.hasAdditionalSubsidies,
    settlementName: body.settlementName ?? row.settlementName,
  });
  return aofeiSuccess(row);
});
