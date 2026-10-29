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

  /** 获取逆变器 · 第一步：华为云电站（getAllStation） */
  export interface HuaweiStationRow {
    address: string;
    chargeperson?: string;
    id: string;
    installcapacity: number;
    name: string;
    phone?: string;
    siteno: string;
    uuid: string;
    [key: string]: any;
  }

  /** 获取逆变器 · 第二步：华为云逆变器（getHuaWeiDevice） */
  export interface HuaweiInverterRow {
    devName: string;
    esnCode?: string;
    /** 逆变器 ESN，同时作为设备 SN 使用 */
    id: string;
    latitude?: number;
    longitude?: number;
    ratedOutputPower?: number;
    stationCode: string;
    [key: string]: any;
  }

  /** 分页返回（保留原始 envelope，便于读取 total） */
  export interface HuaweiStationPage {
    code: number;
    data: HuaweiStationRow[];
    msg?: string;
    success?: boolean;
    total?: number;
  }

  export interface HuaweiInverterPage {
    code: number;
    data: HuaweiInverterRow[];
    msg?: string;
    success?: boolean;
    total?: number;
  }

  /** 生成逆变器提交体 */
  export interface HuaweiDevicePayload {
    esncode?: string;
    latitude?: number;
    longitude?: number;
    name: string;
    powerstationuuid?: string;
    sn: string;
  }
}

/** 获取华为云电站列表
 *  原站没有 /power_station/huawei，实际用的是 huawei_device/getHuaWeiStation（一次取全量）
 */
export async function getHuaweiStations() {
  const body = await requestClient.get<HuaweiApi.HuaweiStationPage>(
    '/aofei-power-station/PowerStation/huawei_device/getHuaWeiStation',
    { params: { current: 1, pageSize: 999 }, responseReturn: 'body' },
  );
  return (body?.data ?? []) as unknown as HuaweiApi.HuaweiStation[];
}

/** 获取华为云设备列表
 *  原站没有 /device_management/huawei，实际用的是 huawei_device/getHuaWeiDevice
 */
export async function getHuaweiDevices() {
  const body = await requestClient.get<HuaweiApi.HuaweiStationPage>(
    '/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice',
    { params: { current: 1, pageSize: 999 }, responseReturn: 'body' },
  );
  return (body?.data ?? []) as unknown as HuaweiApi.HuaweiStation[];
}

/**
 * 获取逆变器 · 第一步：华为云电站列表。
 * 原站固定传 current=1、pageSize=999，一次取全量后在前端分页。
 */
export async function getAllHuaweiStations(params?: {
  current?: number;
  pageSize?: number;
}) {
  return requestClient.get<HuaweiApi.HuaweiStationPage>(
    '/aofei-power-station/PowerStation/huawei_device/getAllStation',
    {
      params: { current: 1, pageSize: 999, ...params },
      responseReturn: 'body',
    },
  );
}

/** 获取逆变器 · 第二步：按电站编号批量获取华为云逆变器 */
export async function getHuaweiInverters(params: {
  current?: number;
  pageSize?: number;
  stationCode: string;
}) {
  return requestClient.get<HuaweiApi.HuaweiInverterPage>(
    '/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice',
    {
      params: { current: 1, pageSize: 999, ...params },
      responseReturn: 'body',
    },
  );
}

/** 获取逆变器 · 第三步：批量生成设备 */
export async function addHuaweiDevices(data: HuaweiApi.HuaweiDevicePayload[]) {
  return requestClient.post<any>(
    '/aofei-power-station/PowerStation/huawei_device/addDevices',
    data,
    { responseReturn: 'body' },
  );
}

/** 获取逆变器 · 第三步：写入设备动态参数（额定输出功率） */
export async function addHuaweiDeviceValues(
  data: Array<{ dynamicobjectid: string; fieldId: string; value?: number }>,
) {
  return requestClient.post<any>(
    '/aofei-power-station/PowerStation/device_management/add/value',
    data,
    { responseReturn: 'body' },
  );
}
