import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiActionLogRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiActionLogRows];
  if (body.title) {
    const v = String(body.title).toLowerCase();
    list = list.filter((r) => String(r.title ?? '').toLowerCase().includes(v));
  }
  if (body.operName) {
    const v = String(body.operName).toLowerCase();
    list = list.filter((r) => String(r.operName ?? '').toLowerCase().includes(v));
  }
  if (body.status) {
    list = list.filter((r) => String(r.status) === String(body.status));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
