import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';

function pad(n: number) {
  return `${n}`.padStart(2, '0');
}

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const uuid = String(query.powerStationUuid ?? query.uuid ?? '');
  const station = aofeiStations.find((s) => s.uuid === uuid || s.id === uuid);
  const capacity = (station?.installcapacity ?? 1) / 3;

  const list = Array.from({ length: 24 }, (_, hour) => {
    const bell =
      hour >= 6 && hour <= 18
        ? Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI))
        : 0;
    return {
      actualPower: Math.round(capacity * bell * 0.82 * 100) / 100,
      time: `${pad(hour)}:00`,
    };
  });

  return aofeiSuccess(list);
});
