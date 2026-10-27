import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiDetectorRecords } from '~/utils/aofei-pages-store';

/** 市电监测告警记录（分页），params: current/pageSize/sn/alarmState/beginTime/endTime */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const current = Number(query.current ?? 1);
  const pageSize = Number(query.pageSize ?? 10);

  let list = [...aofeiDetectorRecords];
  if (query.sn) {
    list = list.filter((r) => r.sn === String(query.sn));
  }
  if (query.alarmState) {
    list = list.filter((r) => r.alarmState === String(query.alarmState));
  }
  if (query.beginTime) {
    const day = String(query.beginTime).slice(0, 10);
    list = list.filter((r) => r.statusChangeTime.slice(0, 10) >= day);
  }
  if (query.endTime) {
    const day = String(query.endTime).slice(0, 10);
    list = list.filter((r) => r.statusChangeTime.slice(0, 10) <= day);
  }
  // 原站按时间倒序展示
  list.sort((a, b) => b.statusChangeTime.localeCompare(a.statusChangeTime));

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);
  return aofeiSuccess(data, total);
});
