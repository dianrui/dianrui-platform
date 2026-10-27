import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStringDetails } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiStringDetails];
  if (body.sn) {
    const v = String(body.sn).toLowerCase();
    list = list.filter((r) => String(r.sn ?? '').toLowerCase().includes(v));
  }
  if (body.deviceName) {
    const v = String(body.deviceName).toLowerCase();
    list = list.filter((r) => String(r.deviceName ?? '').toLowerCase().includes(v));
  }
  if (body.siteName) {
    const v = String(body.siteName).toLowerCase();
    list = list.filter((r) => String(r.siteName ?? '').toLowerCase().includes(v));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
