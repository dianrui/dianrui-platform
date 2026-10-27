import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStringHealthRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiStringHealthRows];
  if (body.siteName) {
    const v = String(body.siteName).toLowerCase();
    list = list.filter((r) => String(r.siteName ?? '').toLowerCase().includes(v));
  }
  if (body.devName) {
    const v = String(body.devName).toLowerCase();
    list = list.filter((r) => String(r.devName ?? '').toLowerCase().includes(v));
  }
  if (body.stringHealthLevel) {
    list = list.filter((r) => String(r.stringHealthLevel) === String(body.stringHealthLevel));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
