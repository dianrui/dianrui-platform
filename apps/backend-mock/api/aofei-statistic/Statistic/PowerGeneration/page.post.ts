import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiPowerGenerationRows } from '~/utils/aofei-pages-store';

/** 太阳能日发电曲线权重（0-23 时） */
const HOUR_WEIGHTS = [
  0, 0, 0, 0, 0, 0.01, 0.03, 0.07, 0.1, 0.12, 0.13, 0.13, 0.12, 0.1, 0.07, 0.04,
  0.02, 0.01, 0, 0, 0, 0, 0, 0,
];

function buildHours(total: number, seed: number) {
  const weighted = HOUR_WEIGHTS.map((weight, hour) => {
    if (!weight) {
      return 0;
    }
    const offset = 1 + ((seed + hour * 7) % 5) / 100;
    return Math.round(total * weight * offset * 10) / 10;
  });
  return weighted;
}

function normalizeDate(value: string) {
  const text = String(value ?? '').replace(/\//g, '-');
  const match = text.match(/\d{4}-\d{2}(-\d{2})?/);
  if (match) {
    return match[0].length === 7 ? `${match[0]}-01` : match[0];
  }
  return '2026-10-01';
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);
  const unit = ['day', 'month', 'year'].includes(String(body.unit))
    ? String(body.unit)
    : 'day';

  let list = aofeiPowerGenerationRows.map((row, index) => {
    const date = normalizeDate(row.createdDate || row.date);
    const day = Number(date.slice(-2)) || 1;
    const stationIndex = Math.floor(index / 30) % 10;
    const total = 1200 + day * 85 + stationIndex * 62;
    const hours = buildHours(total, index);
    return {
      date,
      hours,
      powerstationname: row.powerstationname,
      totalGeneration:
        Math.round(hours.reduce((sum, value) => sum + value, 0) * 10) / 10,
    };
  });

  if (body.powerstationname) {
    const names = (
      Array.isArray(body.powerstationname)
        ? body.powerstationname
        : [body.powerstationname]
    ).map((name: any) => String(name).toLowerCase());
    if (names.length > 0) {
      list = list.filter((row) =>
        names.includes(String(row.powerstationname ?? '').toLowerCase()),
      );
    }
  }

  // 日期筛选：支持区间数组（日/月/年 单位下分别按天/月/年比较）或单个字符串
  const toKey = (value: any) => {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (unit === 'year') {
      return digits.slice(0, 4);
    }
    if (unit === 'month') {
      return digits.slice(0, 6);
    }
    return digits.slice(0, 8);
  };

  const range = Array.isArray(body.date) ? body.date : null;
  if (range && range.length === 2 && (range[0] || range[1])) {
    const start = range[0] ? toKey(range[0]) : '';
    const end = range[1] ? toKey(range[1]) : '';
    list = list.filter((row) => {
      const key = toKey(row.date);
      return (!start || key >= start) && (!end || key <= end);
    });
  } else if (body.date) {
    const keyword = toKey(body.date);
    list = list.filter((row) => toKey(row.date).startsWith(keyword));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
