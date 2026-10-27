import { eventHandler, getRouterParam } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiDevices, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiMonitorDevices } from '~/utils/aofei-pages-store';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const id = getRouterParam(event, 'id');
  // 原站生成 SN 后会先通过 Iot id 查询是否已存在
  const device = aofeiDevices.find((d) => d.sn === id);
  if (device) {
    return aofeiSuccess(device);
  }
  // 设备监测页摄像头：按设备 id 查询，返回视频流动态值
  const monitorDevice = aofeiMonitorDevices.find(
    (d) => d.id === id || d.sn === id,
  );
  if (monitorDevice?.deviceType === 'camera') {
    return aofeiSuccess({
      dynamicValueVOs: [
        { id: `dv-${monitorDevice.id}`, name: 'flvStream', value: `aofei-${monitorDevice.sn}` },
      ],
      id: monitorDevice.id,
      name: monitorDevice.name,
      sn: monitorDevice.sn,
    });
  }
  return aofeiSuccess(monitorDevice ?? null);
});
