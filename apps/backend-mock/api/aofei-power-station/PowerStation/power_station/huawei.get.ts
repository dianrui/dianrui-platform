import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess, POWERSTATIONS } from '~/utils/aofei-store';

function pad(n: number, len = 3) {
  return `${n}`.padStart(len, '0');
}

/**
 * 华为云电站列表（获取电站）
 */
export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const list = POWERSTATIONS.map((ps, i) => ({
    capacity: 1200 + i * 350,
    id: `hw-${ps.uuid}`,
    name: ps.name,
    province: ps.province,
    sn: `HW-${pad(i + 1)}-PV`,
    status: i % 4 === 3 ? 'Offline' : 'Normal',
  }));

  return aofeiSuccess(list, list.length);
});
