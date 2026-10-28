import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiAccountRows } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiAccountRows];
  if (body.username) {
    const v = String(body.username).toLowerCase();
    list = list.filter((r) => String(r.username ?? '').toLowerCase().includes(v));
  }
  if (body.fullName) {
    const v = String(body.fullName).toLowerCase();
    list = list.filter((r) => String(r.fullName ?? '').toLowerCase().includes(v));
  }
  if (body.phone) {
    const v = String(body.phone).toLowerCase();
    list = list.filter((r) => String(r.phone ?? '').toLowerCase().includes(v));
  }
  if (body.roleName) {
    list = list.filter(
      (r) => String(r.roleName ?? '') === String(body.roleName),
    );
  }
  if (body.state) {
    list = list.filter((r) => String(r.state) === String(body.state));
  }
  if (body.siteUuid) {
    list = list.filter(
      (r) => String(r.siteUuid ?? '') === String(body.siteUuid),
    );
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
