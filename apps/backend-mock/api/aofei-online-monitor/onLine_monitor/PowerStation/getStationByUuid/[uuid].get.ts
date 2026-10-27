import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const uuid = getRouterParam(event, 'uuid');
  const station = aofeiStations.find((s) => s.uuid === uuid || s.id === uuid);
  if (!station) {
    return aofeiError('电站不存在');
  }

  return aofeiSuccess({
    address: station.address,
    chargeperson: station.chargeperson,
    gridsupplypointvoltage: station.gridsupplypointvoltage,
    id: station.id,
    innerSiteId: null,
    installcapacity: station.installcapacity,
    latitude: '39.495832',
    longitude: '112.261666',
    name: station.name,
    phone: station.phone,
    powerStationCategoryName: null,
    uuid: station.uuid,
  });
});
