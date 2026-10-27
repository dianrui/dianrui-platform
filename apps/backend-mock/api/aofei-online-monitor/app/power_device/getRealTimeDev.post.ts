import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';

function pad(n: number, len = 2) {
  return `${n}`.padStart(len, '0');
}

/** 逆变器实时数据（结构对齐原站 getRealTimeDev） */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const devSN = String(body.devSN ?? body.sn ?? '');

  let h = 0;
  for (const c of devSN) {
    h = (h * 31 + c.charCodeAt(0)) % 9973;
  }
  const minute = Math.floor(Date.now() / 60_000);
  // 0..1 的确定性伪随机，随分钟轻微变化模拟轮询刷新
  const rnd = (salt: number) => ((h + minute * (salt + 3)) % 997) / 997;
  const scale = 0.85 + rnd(1) * 0.3;

  const dcVoltage: Record<string, number> = {};
  const dcCurrent: Record<string, number> = {};
  for (let l = 1; l <= 30; l++) {
    dcVoltage[String(l)] = Math.round((620 + (l % 5) * 6 + rnd(l) * 8) * 10) / 10;
    dcCurrent[String(l)] = Math.round((11 + (l % 4) + rnd(l + 50) * 2) * 10) / 10;
  }

  const now = new Date();
  return aofeiSuccess({
    current: {
      ia: Math.round((52 + rnd(7) * 6) * 10) / 10,
      ib: Math.round((51 + rnd(8) * 6) * 10) / 10,
      ic: Math.round((53 + rnd(9) * 6) * 10) / 10,
    },
    dcCurrent,
    dcPower: { pdc: Math.round(46_500 * scale) },
    dcVoltage,
    energy: {
      dph: Math.round((320 + rnd(11) * 40) * 10) / 10,
      tph: Math.round((125_000 + rnd(12) * 500) * 10) / 10,
    },
    frequency: { pgf: Math.round((49.95 + rnd(13) * 0.1) * 100) / 100 },
    power: {
      p: Math.round((45 + rnd(14) * 8) * scale * 10) / 10,
      q: Math.round((8 + rnd(15) * 3) * 10) / 10,
    },
    powerFactor: { pf: Math.round((0.96 + rnd(16) * 0.03) * 1000) / 1000 },
    status: { inverterStatus: 'running' },
    temp: { tcin: Math.round((38 + rnd(17) * 8) * 10) / 10 },
    time: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    tf: Math.round((96.5 + rnd(18) * 2.5) * 10) / 10,
    voltage: {
      ua: Math.round((220 + rnd(19) * 5) * 10) / 10,
      ub: Math.round((219 + rnd(20) * 5) * 10) / 10,
      uc: Math.round((221 + rnd(21) * 5) * 10) / 10,
    },
  });
});
