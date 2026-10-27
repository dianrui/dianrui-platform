import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);

  let list = [...aofeiStations];
  if (body.name) {
    const v = String(body.name).toLowerCase();
    list = list.filter((r) => String(r.name ?? '').toLowerCase().includes(v));
  }
  if (body.provincecitydistrict) {
    const v = String(body.provincecitydistrict).toLowerCase();
    list = list.filter((r) => String(r.provincecitydistrict ?? '').toLowerCase().includes(v));
  }
  if (body.chargeperson) {
    const v = String(body.chargeperson).toLowerCase();
    list = list.filter((r) => String(r.chargeperson ?? '').toLowerCase().includes(v));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
