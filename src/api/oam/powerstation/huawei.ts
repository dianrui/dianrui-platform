import { requestClient } from '#/api/request';

/**
 * 华为云数据同步 API，路径与 public.aofeine.com 原站保持一致
 */

export namespace HuaweiApi {
  /** 华为云电站 */
  export interface HuaweiStation {
    capacity: number;
    id: string;
    name: string;
    province: string;
    sn: string;
    status: string;
    [key: string]: any;
  }

  /** 华为云设备 */
  export interface HuaweiDevice {
    deviceName: string;
    deviceType: string;
    id: string;
    online: string;
    sn: string;
    station: string;
    [key: string]: any;
  }
}

/** 获取华为云电站列表 */
export async function getHuaweiStations() {
  return requestClient.get<HuaweiApi.HuaweiStation[]>(
    '/aofei-power-station/PowerStation/power_station/huawei',
  );
}

/** 获取华为云设备列表 */
export async function getHuaweiDevices() {
  return requestClient.get<HuaweiApi.HuaweiDevice[]>(
    '/aofei-power-station/PowerStation/device_management/huawei',
  );
}
