import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiRobotRecords } from '~/utils/aofei-pages-store';

/** 干刷机器人清洗记录（分页），params: current/pageSize/sn/beginTime/endTime */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const current = Number(query.current ?? 1);
  const pageSize = Number(query.pageSize ?? 10);

  let list = [...aofeiRobotRecords];
  if (query.sn) {
    list = list.filter((r) => r.sn === String(query.sn));
  }
  if (query.beginTime) {
    const day = String(query.beginTime).slice(0, 10);
    list = list.filter((r) => r.cleanStartTime.slice(0, 10) >= day);
  }
  if (query.endTime) {
    const day = String(query.endTime).slice(0, 10);
    list = list.filter((r) => r.cleanStartTime.slice(0, 10) <= day);
  }
  list.sort((a, b) => b.cleanStartTime.localeCompare(a.cleanStartTime));

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);
  return aofeiSuccess(data, total);
});
