import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';

function pad(n: number, len = 2) {
  return `${n}`.padStart(len, '0');
}

/** 计量表实时电量（结构对齐原站 getRealTimeGaugeTable：lm 上月 / 当前 × 正向/反向 × 尖峰平谷） */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const devSN = String(query.devSN ?? query.sn ?? '');

  let h = 0;
  for (const c of devSN) {
    h = (h * 31 + c.charCodeAt(0)) % 9973;
  }
  const minute = Math.floor(Date.now() / 60_000);
  const rnd = (salt: number) => ((h + minute * (salt + 3)) % 997) / 997;

  const base = 1000 + (h % 500);
  const energy: Record<string, number> = {};
  for (const prefix of ['', 'lm']) {
    for (const suffix of ['Plus', 'Minus']) {
      // 上月数据按约 0.78 折算，与当前月区分；反向电量显著小于正向
      const groupBase =
        (suffix === 'Plus' ? base : base * 0.15) * (prefix === 'lm' ? 0.78 : 1);
      for (const [field, ratio] of [
        ['topPh', 0.18],
        ['peakPh', 0.27],
        ['flatPh', 0.35],
        ['valleyPh', 0.12],
        ['ph', 1],
      ] as const) {
        const value =
          field === 'ph'
            ? Math.round(groupBase * 100) / 100
            : Math.round(
                groupBase *
                  ratio *
                  (0.95 + rnd(h + field.length + prefix.length * 17) * 0.1) *
                  10,
              ) / 10;
        energy[`${prefix}${field}${suffix}`] = value;
      }
    }
  }

  const now = new Date();
  return aofeiSuccess({
    energy,
    time: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
  });
});
