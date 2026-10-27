import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiLoginLogRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiLoginLogRows];
  if (body.loginUsername) {
    const v = String(body.loginUsername).toLowerCase();
    list = list.filter((r) => String(r.loginUsername ?? '').toLowerCase().includes(v));
  }
  if (body.fullName) {
    const v = String(body.fullName).toLowerCase();
    list = list.filter((r) => String(r.fullName ?? '').toLowerCase().includes(v));
  }
  if (body.loginType) {
    list = list.filter((r) => String(r.loginType) === String(body.loginType));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
