import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const uuid = String(query.powerStationUuid ?? '');
  const station = aofeiStations.find((s) => s.uuid === uuid || s.id === uuid);
  if (!station) {
    return aofeiSuccess([]);
  }

  const capacity = station.installcapacity || 1;
  const actual = Math.round(capacity * 4.72 * 100) / 100;
  const theoretical = Math.round(capacity * 5.18 * 100) / 100;

  return aofeiSuccess([
    {
      actualElectricityGeneration: actual,
      effectiveHourUtilization: Math.round((actual / capacity) * 100) / 100,
      powerStationName: station.name,
      pr: Math.round((actual / theoretical) * 10000) / 100,
      solarIrradiance: 4.83,
      theoreticalPowerGeneration: theoretical,
    },
  ]);
});
