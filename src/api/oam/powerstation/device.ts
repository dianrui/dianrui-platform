import { requestClient } from '#/api/request';

/**
 * 电站设备管理 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-power-station/PowerStation/device_management';
const STRING_BASE = '/aofei-power-station/PowerStation/string_management';

export namespace DeviceApi {
  /** 设备类型（dynamictype） */
  export interface DeviceType {
    name: string;
    title: string;
  }

  /** 列表行 */
  export interface DeviceRow {
    alarmstate: string;
    area?: string;
    changeddate?: string;
    createdDate: string;
    esnCode?: string;
    id: string;
    isVirtually: boolean;
    name: string;
    offlinetime?: string;
    powerStationName?: string;
    province?: string;
    sn: string;
    [key: string]: any;
  }

  /** 分页参数 */
  export interface PageParams {
    current: number;
    pageSize: number;
    alarmstate?: string;
    id?: string;
    isVirtually?: boolean | string;
    name?: string;
    powerStationName?: string;
    province?: string;
    sn?: string;
    title?: string;
  }

  /** 分页响应（原始 envelope） */
  export interface PageBody {
    code: number;
    data: DeviceRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 动态字段定义 */
  export interface DynamicField {
    fieldId: string;
    id: string;
    title: string;
    type: string;
    units?: string;
    validationtype?: string;
  }

  /** 硬件型号信息 */
  export interface HardwareModelResult {
    dynamicFieldVO: DynamicField[];
    hardwareModelVO: Array<{ modelname: string; uuid: string }>;
  }

  /** 设备详情 */
  export interface DeviceDetail {
    dynamicValueVOs: Array<{
      changevalue?: string;
      fieldId: string;
      id: string;
      objectId: string;
      value?: string;
    }>;
    photovoltaicDeviceVO: DeviceRow;
  }

  /** 新增/更新设备（主体） */
  export interface DevicePayload {
    acquisitionfrequency?: string;
    alarmstate?: string;
    area?: string;
    dynamictype: string;
    gaugetablecategory?: string;
    generateelectricitytype?: string;
    id?: string;
    iscommunication?: string;
    isdirectcurrent?: string;
    isVirtually?: boolean;
    modeluuid: string;
    name: string;
    photovoltaicdevicetype?: string;
    powerstationuuid?: string[];
    sn: string;
    usagestatus?: string;
  }

  /** 动态参数值 */
  export interface DynamicValue {
    dynamicobjectid: string;
    fieldId: string;
    id: string;
    value: string;
  }

  /** 组串配置行 */
  export interface StringConfigItem {
    attachmentIdList?: string[];
    attachment?: Record<string, string>;
    coefficient?: number;
    id?: string;
    maxModulePower?: number;
    moduleQuantity?: number;
    pvIndex: string;
    pvType?: string;
    remark?: string;
    sn?: string;
    stringCapacity?: number;
  }

  /** 字典项 */
  export interface DictItem {
    code: string;
    desc: string;
    id: string;
  }

  export interface DictResult {
    valueList: DictItem[];
  }
}

/** 设备类型列表 */
export async function getDeviceTypes() {
  return requestClient.get<DeviceApi.DeviceType[]>(
    `${BASE}/dynamictype`,
  );
}

/** 分页查询设备列表（返回原始 body，保留 total） */
export async function getDevicePage(params: DeviceApi.PageParams) {
  return requestClient.get<DeviceApi.PageBody>(`${BASE}/page`, {
    params,
    responseReturn: 'body',
  });
}

/** 删除设备 */
export async function deleteDevice(id: string) {
  return requestClient.post<any>(`${BASE}/deleteById/${id}`, {
    responseReturn: 'body',
  });
}

/** 设备详情 */
export async function getDeviceDetail(id: string) {
  return requestClient.get<DeviceApi.DeviceDetail>(
    `${BASE}/selectById/${id}`,
  );
}

/** 新增设备 */
export async function addDevice(data: DeviceApi.DevicePayload) {
  return requestClient.post<any>(`${BASE}/Add`, data, {
    responseReturn: 'body',
  });
}

/** 更新设备 */
export async function updateDevice(data: DeviceApi.DevicePayload) {
  return requestClient.post<any>(`${BASE}/update`, data, {
    responseReturn: 'body',
  });
}

/** 新增设备动态参数值 */
export async function addDeviceValues(data: DeviceApi.DynamicValue[]) {
  return requestClient.post<any>(`${BASE}/add/value`, data, {
    responseReturn: 'body',
  });
}

/** 更新设备动态参数值 */
export async function updateDeviceValues(data: DeviceApi.DynamicValue[]) {
  return requestClient.post<any>(`${BASE}/update/value`, data, {
    responseReturn: 'body',
  });
}

/** 按设备类型查询硬件型号与动态字段 */
export async function getHardwareModel(name: string) {
  return requestClient.get<DeviceApi.HardwareModelResult>(
    `${BASE}/hardwaremodel/${name}`,
  );
}

/** 查询单个设备的组串配置 */
export async function getStringConfig(sn: string) {
  return requestClient.get<DeviceApi.StringConfigItem[]>(
    `${STRING_BASE}/v2/getStringConfig`,
    { params: { sn } },
  );
}

/** 保存单个设备的组串配置 */
export async function setStringConfig(data: {
  sn: string;
  stringConfigDTOList: DeviceApi.StringConfigItem[];
}) {
  return requestClient.post<any>(`${STRING_BASE}/v2/setStringConfig`, data, {
    responseReturn: 'body',
  });
}

/** 批量保存逆变器组串配置 */
export async function batchSetInverterStringConfig(data: {
  snList: string[];
  stringConfigDTOList: DeviceApi.StringConfigItem[];
}) {
  return requestClient.post<any>(
    `${STRING_BASE}/batchSetInverterStringConfig`,
    data,
    { responseReturn: 'body' },
  );
}

/** 按字典 code 获取字典项 */
export async function getDictByKey(code: string) {
  return requestClient.get<DeviceApi.DictResult>(
    `/aofei-system/system/dict/getKey/${code}`,
  );
}

/** 通过 Iot 平台 id 获取设备（生成 SN 用） */
export async function getDeviceByIot(id: string) {
  return requestClient.get<any>(
    `/aofei-online-monitor/app/power_device/getDeviceByIot/${id}`,
  );
}

/** 电站选项列表 */
export async function getPowerstationList() {
  return requestClient.get<
    Array<{ latitude?: number; longitude?: number; name: string; province?: string; uuid: string }>
  >('/aofei-power-station/PowerStation/powerstation_management/list');
}
