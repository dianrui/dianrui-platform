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
  const capacity = station?.installcapacity ?? 1;

  const type = String(query.type ?? '');

  const list =
    type === 'month'
      ? Array.from({ length: 12 }, (_, i) => {
          const date = new Date(Date.UTC(2026, 9, 1));
          date.setUTCMonth(date.getUTCMonth() - (11 - i));
          const factor = 90 + ((i * 37) % 60);
          return {
            date: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`,
            powerGeneration: Math.round(capacity * factor * 100) / 100,
          };
        })
      : Array.from({ length: 30 }, (_, i) => {
          const date = new Date('2026-09-27T00:00:00');
          date.setDate(date.getDate() + i);
          const factor = 3.2 + ((i * 7) % 23) / 10;
          return {
            date: `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
            powerGeneration: Math.round(capacity * factor * 100) / 100,
          };
        });

  return aofeiSuccess(list);
});
