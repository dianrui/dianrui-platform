import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiSuccess, HARDWARE_MODELS } from '~/utils/aofei-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const current = Number(query.current ?? 1);
  const pageSize = Number(query.pageSize ?? 10);

  let list = [...aofeiDevices];

  // title 为设备类型（dynamictype）名称，对应列表页 tab
  if (query.title) {
    list = list.filter((d) => d.dynamictype === query.title);
  }
  if (query.id) {
    const id = String(query.id).toLowerCase();
    list = list.filter((d) => d.id?.toLowerCase().includes(id));
  }
  if (query.sn) {
    const sn = String(query.sn).toLowerCase();
    list = list.filter((d) => d.sn?.toLowerCase().includes(sn));
  }
  if (query.name) {
    const name = String(query.name).toLowerCase();
    list = list.filter((d) => d.name?.toLowerCase().includes(name));
  }
  if (query.powerStationName) {
    const ps = String(query.powerStationName).toLowerCase();
    list = list.filter((d) => d.powerStationName?.toLowerCase().includes(ps));
  }
  if (query.alarmstate) {
    list = list.filter((d) => d.alarmstate === query.alarmstate);
  }
  if (query.isVirtually !== undefined && query.isVirtually !== '') {
    list = list.filter(
      (d) => String(d.isVirtually) === String(query.isVirtually),
    );
  }
  if (query.province) {
    const province = String(query.province).toLowerCase();
    list = list.filter((d) => d.province?.toLowerCase().includes(province));
  }

  const total = list.length;
  const data = list
    .slice((current - 1) * pageSize, current * pageSize)
    .map((device) => ({
      ...device,
      modelname:
        HARDWARE_MODELS[device.dynamictype]?.hardwareModelVO.find(
          (m) => m.uuid === device.modeluuid,
        )?.modelname ?? '',
    }));

  return aofeiSuccess(data, total);
});
