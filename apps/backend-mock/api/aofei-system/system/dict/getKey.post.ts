import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiDictKeyRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiDictKeyRows];
  if (body.desc) {
    const v = String(body.desc).toLowerCase();
    list = list.filter((r) => String(r.desc ?? '').toLowerCase().includes(v));
  }
  if (body.code) {
    const v = String(body.code).toLowerCase();
    list = list.filter((r) => String(r.code ?? '').toLowerCase().includes(v));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
