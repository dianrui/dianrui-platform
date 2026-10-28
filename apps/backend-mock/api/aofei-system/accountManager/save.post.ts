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
      roleNames: body.roleNames ?? row.roleNames,
      siteUuid: body.siteUuid ?? row.siteUuid,
      state: body.state ?? row.state,
      tenantName: body.tenantName ?? row.tenantName,
      username: body.username ?? row.username,
      validityPeriod: body.validityPeriod ?? row.validityPeriod,
      areaPermissions: body.areaPermissions ?? row.areaPermissions,
      blockedStations: body.blockedStations ?? row.blockedStations,
      description: body.description ?? row.description,
      gender: body.gender ?? row.gender,
      jobNumber: body.jobNumber ?? row.jobNumber,
      outsideStations: body.outsideStations ?? row.outsideStations,
      password: body.password ?? row.password,
      position: body.position ?? row.position,
      serviceExpireDate: body.serviceExpireDate ?? row.serviceExpireDate,
      serviceExpireType: body.serviceExpireType ?? row.serviceExpireType,
    });
    return aofeiSuccess(row);
  }

  const seq = aofeiAccountRows.length + 1;
  const row = {
    fullName: body.fullName ?? '',
    id: `acc-${pad(seq)}`,
    phone: body.phone ?? '',
    roleName: body.roleName ?? '',
    roleNames: body.roleNames ?? [],
    siteUuid: body.siteUuid ?? '',
    state: body.state ?? '0',
    tenantName: body.tenantName ?? '',
    username: body.username ?? `user${pad(seq, 2)}`,
    validityPeriod: body.validityPeriod ?? '长期有效',
    areaPermissions: body.areaPermissions ?? [],
    blockedStations: body.blockedStations ?? [],
    description: body.description ?? '',
    gender: body.gender ?? 'male',
    jobNumber: body.jobNumber ?? '',
    outsideStations: body.outsideStations ?? [],
    password: body.password ?? '',
    position: body.position ?? '',
    serviceExpireDate: body.serviceExpireDate,
    serviceExpireType: body.serviceExpireType ?? 'temporary',
  };
  aofeiAccountRows.unshift(row);
  return aofeiSuccess(row);
});
