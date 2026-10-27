import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiMaintenanceRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiMaintenanceRows];
  if (body.name) {
    const v = String(body.name).toLowerCase();
    list = list.filter((r) => String(r.name ?? '').toLowerCase().includes(v));
  }
  if (body.number) {
    const v = String(body.number).toLowerCase();
    list = list.filter((r) => String(r.number ?? '').toLowerCase().includes(v));
  }
  if (body.workOrderState) {
    list = list.filter((r) => String(r.workOrderState) === String(body.workOrderState));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
