import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';

const WEEKDAYS = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
const WEATHERS = ['晴', '多云', '阴', '小雨', '晴', '多云', '晴'];

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const base = Date.UTC(2026, 9, 26);
  const list = WEEKDAYS.map((weekday, i) => {
    const day = new Date(base + i * 24 * 3600 * 1000);
    return {
      city: '杭州市',
      date: day.toISOString().slice(0, 10),
      high: 20 + ((i * 3) % 7),
      low: 9 + (i % 5),
      weather: WEATHERS[i],
      weekday,
    };
  });

  return aofeiSuccess(list);
});
