import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiRoleRows } from '~/utils/aofei-pages-store';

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
    const row = aofeiRoleRows.find((r) => r.id === id);
    if (!row) {
      return aofeiError('角色不存在');
    }
    row.name = body.name ?? row.name;
    row.remark = body.remark ?? row.remark;
    row.handleWorkOrder = body.handleWorkOrder ?? row.handleWorkOrder;
    row.menuPermissions = body.menuPermissions ?? row.menuPermissions;
    return aofeiSuccess(row);
  }

  const seq = aofeiRoleRows.length + 1;
  const row = {
    createTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
    id: `role-${pad(seq)}`,
    name: body.name ?? `角色${seq}`,
    remark: body.remark ?? '',
  };
  aofeiRoleRows.unshift(row);
  return aofeiSuccess(row);
});
