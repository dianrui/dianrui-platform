import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiElectricityPriceRows } from '~/utils/aofei-pages-store';

function pad(n: number, len = 3) {
  return `${n}`.padStart(len, '0');
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const id = String(body.id ?? '');

  if (id) {
    const row = aofeiElectricityPriceRows.find((r) => r.id === id);
    if (!row) {
      return aofeiError('电价配置不存在');
    }
    Object.assign(row, {
      month: body.month ?? row.month,
      name: body.name ?? row.name,
      provinceCityNames: body.provinceCityNames ?? row.provinceCityNames,
      sort: Number(body.sort ?? row.sort),
    });
    return aofeiSuccess(row);
  }

  const seq = aofeiElectricityPriceRows.length + 1;
  const row = {
    id: `ep-${pad(seq)}`,
    month: body.month ?? '',
    name: body.name ?? '',
    provinceCityNames: body.provinceCityNames ?? '',
    sort: Number(body.sort ?? seq),
  };
  aofeiElectricityPriceRows.unshift(row);
  return aofeiSuccess(row);
});
