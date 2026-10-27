import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiAccountRows } from '~/utils/aofei-pages-store';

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
    const row = aofeiAccountRows.find((r) => r.id === id);
    if (!row) {
      return aofeiError('账号不存在');
    }
    Object.assign(row, {
      fullName: body.fullName ?? row.fullName,
      phone: body.phone ?? row.phone,
      roleName: body.roleName ?? row.roleName,
      siteUuid: body.siteUuid ?? row.siteUuid,
      state: body.state ?? row.state,
      tenantName: body.tenantName ?? row.tenantName,
      username: body.username ?? row.username,
      validityPeriod: body.validityPeriod ?? row.validityPeriod,
    });
    return aofeiSuccess(row);
  }

  const seq = aofeiAccountRows.length + 1;
  const row = {
    fullName: body.fullName ?? '',
    id: `acc-${pad(seq)}`,
    phone: body.phone ?? '',
    roleName: body.roleName ?? '',
    siteUuid: body.siteUuid ?? '',
    state: body.state ?? '0',
    tenantName: body.tenantName ?? '',
    username: body.username ?? `user${pad(seq, 2)}`,
    validityPeriod: body.validityPeriod ?? '长期有效',
  };
  aofeiAccountRows.unshift(row);
  return aofeiSuccess(row);
});
