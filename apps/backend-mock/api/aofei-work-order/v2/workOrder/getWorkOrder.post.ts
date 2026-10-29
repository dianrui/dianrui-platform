import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiWorkOrders];
  if (body.workOrderName) {
    const v = String(body.workOrderName).toLowerCase();
    list = list.filter((r) => String(r.workOrderName ?? '').toLowerCase().includes(v));
  }
  if (body.siteName) {
    const v = String(body.siteName).toLowerCase();
    list = list.filter((r) => String(r.siteName ?? '').toLowerCase().includes(v));
  }
  if (body.workOrderState) {
    list = list.filter((r) => String(r.workOrderState) === String(body.workOrderState));
  }
  if (body.workOrderAudit) {
    list = list.filter((r) => String(r.workOrderAudit) === String(body.workOrderAudit));
  }
  if (body.workOrderType) {
    list = list.filter((r) => String(r.workOrderType) === String(body.workOrderType));
  }
  if (body.inspectionType) {
    list = list.filter((r) => String(r.inspectionType) === String(body.inspectionType));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
