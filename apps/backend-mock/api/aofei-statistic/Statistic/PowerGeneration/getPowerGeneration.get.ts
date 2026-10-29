import { eventHandler, getQuery } from 'h3';

import { aofeiStations } from '~/utils/aofei-pages-store';
import { aofeiSuccess } from '~/utils/aofei-store';
import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

/**
 * 统计报表 · 发电量统计（对齐线上 GET
 * /aofei-statistic/Statistic/PowerGeneration/getPowerGeneration）
 *
 * 入参：granularity=day|month|year、startTime、endTime、powerstationuuidlist（逗号分隔）
 * 出参：每个电站每个统计周期一条 { dph, dphVo:[{ date, powerstationname, time, dph }] }
 */

const HOUR_WEIGHTS = [
  0, 0, 0, 0, 0, 0.01, 0.03, 0.07, 0.1, 0.12, 0.13, 0.13, 0.12, 0.1, 0.07, 0.04,
  0.02, 0.01, 0, 0, 0, 0, 0, 0,
];

const pad = (value: number) => String(value).padStart(2, '0');

function parseDate(text: string): Date | null {
  const matched = String(text ?? '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!matched) return null;
  return new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3]));
}

function toDateText(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 按粒度取下一个周期起点 */
function nextPeriod(date: Date, granularity: string) {
  if (granularity === 'year') {
    return new Date(date.getFullYear() + 1, 0, 1);
  }
  if (granularity === 'month') {
    return new Date(date.getFullYear(), date.getMonth() + 1, 1);
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

/** 统计周期标签：日 yyyy-MM-dd、月 yyyy-M、年 yyyy（与线上一致，月不补零） */
function periodLabel(date: Date, granularity: string) {
  if (granularity === 'year') return `${date.getFullYear()}`;
  if (granularity === 'month') {
    return `${date.getFullYear()}-${date.getMonth() + 1}`;
  }
  return toDateText(date);
}

/** 该周期的时刻桶：日 0-23 时、月 1-31 日、年 1-12 月 */
function buildBuckets(date: Date, granularity: string, stationIndex: number) {
  if (granularity === 'year') {
    return Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      return {
        dph: 20_000 + ((stationIndex * 7 + month * 311) % 9_000) / 100,
        time: String(month),
      };
    });
  }
  if (granularity === 'month') {
    const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      return {
        dph: 300 + ((stationIndex * 13 + day * 29) % 900) / 10,
        time: String(day),
      };
    });
  }
  const total = 1_200 + stationIndex * 60;
  return HOUR_WEIGHTS.map((weight, hour) => ({
    dph: weight
      ? Math.round(
          total *
            weight *
            (1 + ((stationIndex + hour * 7) % 5) / 100) *
            10,
        ) / 10
      : 0,
    time: String(hour),
  }));
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const granularity = ['day', 'month', 'year'].includes(String(query.granularity))
    ? String(query.granularity)
    : 'day';
  const uuids = String(query.powerstationuuidlist ?? '')
    .split(',')
    .map((uuid) => uuid.trim())
    .filter(Boolean);

  if (uuids.length === 0) {
    // 线上缺电站时会返回 500，这里给出同样的空结果并附带提示
    return aofeiSuccess([], 0);
  }

  const start = parseDate(String(query.startTime ?? '')) ?? new Date();
  const end = parseDate(String(query.endTime ?? '')) ?? start;
  const safeEnd = end < start ? start : end;

  const groups: any[] = [];
  for (const uuid of uuids) {
    const stationIndex = Math.max(
      0,
      aofeiStations.findIndex((row) => row.uuid === uuid),
    );
    const stationName = aofeiStations[stationIndex]?.name ?? uuid;
    for (
      let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      cursor <= safeEnd;
      cursor = nextPeriod(cursor, granularity)
    ) {
      const period = periodLabel(cursor, granularity);
      const buckets = buildBuckets(cursor, granularity, stationIndex);
      const dphVo = buckets.map((bucket) => ({
        date: period,
        dph: bucket.dph,
        powerstationname: stationName,
        time: bucket.time,
      }));
      groups.push({
        dph:
          Math.round(
            dphVo.reduce((sum, bucket) => sum + bucket.dph, 0) * 100,
          ) / 100,
        dphVo,
      });
    }
  }

  return aofeiSuccess(groups, groups.length);
});
