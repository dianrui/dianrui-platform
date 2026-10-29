import { eventHandler, getRouterParam, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';

function pad(n: number, len = 2) {
  return `${n}`.padStart(len, '0');
}

function parseTime(v: unknown) {
  if (typeof v !== 'string' || v === '') {
    return null;
  }
  const d = new Date(v.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * 历史监控数据（原站按 apiurl 区分：getHistoryDev 逆变器 / getHistoryGaugeTable 计量表）
 * body: { sn, startTime, endTime, deviceParameterEnum }
 */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const apiurl = getRouterParam(event, 'apiurl');
  if (apiurl !== 'getHistoryDev' && apiurl !== 'getHistoryGaugeTable') {
    return aofeiError(`unknown apiurl: ${apiurl}`);
  }
  const isGauge = apiurl === 'getHistoryGaugeTable';

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const sn = String(body.sn ?? '');
  const param = String(body.deviceParameterEnum ?? '');
  const start = parseTime(body.startTime) ?? new Date(Date.now() - 86_400_000);
  const end = parseTime(body.endTime) ?? new Date();

  let h = 0;
  for (const c of `${sn}:${param}`) {
    h = (h * 31 + c.charCodeAt(0)) % 99_731;
  }

  const points: Array<{
    daily?: number;
    time: string;
    total?: number;
    value: number;
  }> = [];
  const maxPoints = 24 * 32;
  const cursor = new Date(start);
  cursor.setMinutes(0, 0, 0);
  let cumulative = 0;
  let count = 0;
  // 发电量指标额外返回「累计发电量 / 当日发电量」，与原站历史表格两列一致
  const lifetimeBase = 300_000 + (h % 120_000);
  let daily = 0;
  let currentDay = '';
  while (cursor <= end && count < maxPoints) {
    const hour = cursor.getHours();
    const dayBell = hour >= 6 && hour <= 18 ? Math.sin(((hour - 6) / 12) * Math.PI) : 0;
    const jitter = 0.92 + (((h + count * 7) % 99) / 99) * 0.16;
    let value = 0;
    const beforeCumulative = cumulative;

    if (isGauge) {
      // 电量类参数：按小时递增累计
      cumulative += Math.round((18 + (h % 11)) * jitter * 10) / 10;
      value = Math.round(cumulative * 10) / 10;
    } else {
      switch (param) {
        case 'CURRENT_AC': {
          value = Math.round(dayBell * 80 * jitter * 10) / 10;
          break;
        }
        case 'CURRENT_DC': {
          value = Math.round(dayBell * 15 * jitter * 10) / 10;
          break;
        }
        case 'EFFICIENCY': {
          value = Math.round((96 + ((h + count) % 3)) * 10) / 10;
          break;
        }
        case 'FREQUENCY': {
          value = Math.round((49.9 + (((h + count) % 5) / 5) * 0.2) * 100) / 100;
          break;
        }
        case 'GENERATION': {
          cumulative += Math.round(dayBell * 32 * jitter * 10) / 10;
          value = Math.round(cumulative * 10) / 10;
          break;
        }
        case 'POWER_ACTIVE': {
          value = Math.round(dayBell * 45 * jitter * 10) / 10;
          break;
        }
        case 'POWER_DC': {
          value = Math.round(dayBell * 46_500 * jitter);
          break;
        }
        case 'POWER_FACTOR': {
          value = Math.round((0.95 + dayBell * 0.04) * 1000) / 1000;
          break;
        }
        case 'POWER_REACTIVE': {
          value = Math.round(dayBell * 10 * jitter * 10) / 10;
          break;
        }
        case 'STATUS': {
          value = dayBell > 0 ? 1 : 0;
          break;
        }
        case 'TEMPERATURE': {
          value = Math.round((22 + dayBell * 22) * jitter * 10) / 10;
          break;
        }
        case 'VOLTAGE_AC': {
          value = Math.round((380 + (((h + count) % 4) - 1.5) * 3) * 10) / 10;
          break;
        }
        case 'VOLTAGE_DC': {
          value = Math.round((620 + (h % 5) * 5) * jitter * 10) / 10;
          break;
        }
        default: {
          value = Math.round(dayBell * 100 * jitter * 10) / 10;
        }
      }
    }

    const stamp = `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}-${pad(cursor.getDate())} ${pad(hour)}:${pad(cursor.getMinutes())}:${pad(cursor.getSeconds())}`;

    if (param === 'GENERATION' && !isGauge) {
      const dayKey = `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}-${pad(cursor.getDate())}`;
      if (dayKey !== currentDay) {
        currentDay = dayKey;
        daily = 0;
      }
      daily += cumulative - beforeCumulative;
      points.push({
        daily: Math.round(daily * 100) / 100,
        time: stamp,
        total: Math.round((lifetimeBase + cumulative) * 100) / 100,
        value,
      });
    } else {
      points.push({ time: stamp, value });
    }
    cursor.setMinutes(
      cursor.getMinutes() + (param === 'GENERATION' ? 5 : 60),
    );
    count += 1;
  }

  return aofeiSuccess(points);
});
