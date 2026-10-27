import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { POWERSTATIONS, aofeiSuccess } from '~/utils/aofei-store';

const COORDS = [
  { latitude: 30.2741, longitude: 120.1551 },
  { latitude: 30.1696, longitude: 121.2665 },
  { latitude: 31.2989, longitude: 120.6721 },
  { latitude: 31.8206, longitude: 117.2272 },
  { latitude: 30.9, longitude: 121.9 },
  { latitude: 41.7022, longitude: 113.5773 },
  { latitude: 41.5603, longitude: 113.5605 },
  { latitude: 40.0768, longitude: 113.3001 },
  { latitude: 34.7971, longitude: 109.9437 },
  { latitude: 36.7166, longitude: 119.1618 },
];

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  return aofeiSuccess(
    POWERSTATIONS.map(({ name, province, uuid }, i) => {
      const coord = COORDS[i % COORDS.length]!;
      return {
        installcapacity: 500 + i * 350,
        latitude: coord.latitude,
        longitude: coord.longitude,
        name,
        power: Math.round((120 + i * 60) * 100) / 100,
        province,
        status: i === 2 ? 'Offline' : 'Normal',
        todayEnergy: Math.round((860 + i * 420) * 100) / 100,
        uuid,
      };
    }),
  );
});
