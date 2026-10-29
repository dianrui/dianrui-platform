import { requestClient } from '#/api/request';

/**
 * 电站设备管理 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-power-station/PowerStation/device_management';
const STRING_BASE = '/aofei-power-station/PowerStation/string_management';
const STRING_DETAIL_BASE = '/aofei-power-station/PowerStation/StringDetail';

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

  /** 组串信息页 / StringDetail/getDeviceList 行 */
  export interface StringDeviceRow {
    deviceName: string;
    siteName: string;
    sn: string;
    usageStatus?: string;
    uuid: string;
  }

  /** 组串信息页设备分页响应 */
  export interface StringDevicePage {
    code: number;
    data: StringDeviceRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** StringDetail 组串明细行 */
  export interface StringDetailItem {
    cellQuantity?: null | string;
    coefficient?: null | number | string;
    deviceName?: string;
    fillFactor?: null | string;
    gridConnectionDate?: null | string;
    groupStringOrientation?: null | string;
    id: string;
    id2?: null | string;
    maxModulePower?: null | number | string;
    maxPowerTemperatureCoefficient?: null | string;
    maxWorkTemperature?: null | string;
    minWorkTemperature?: null | string;
    moduleDegradationRateFromSecondYear?: null | string;
    moduleDegradationRateInFirstYear?: null | string;
    moduleManufacturer?: null | string;
    moduleModel?: null | string;
    moduleOpenCircuitVoltage?: null | number | string;
    moduleQuantity?: null | number | string;
    moduleShortCircuitCurrent?: null | number | string;
    moduleType?: null | string;
    nominalModuleEfficiency?: null | string;
    northSouthSlope?: null | string;
    openCircuitVoltageTemperatureCoefficient?: null | string;
    optimalModuleOperatingCurrent?: null | number | string;
    optimalModuleOperatingVoltage?: null | number | string;
    pvIndex: string;
    pvType?: null | string;
    remark?: null | string;
    shortCircuitCurrentTemperatureCoefficient?: null | string;
    siteName?: string;
    sn: string;
    stringCapacity?: null | number | string;
    [key: string]: any;
  }

  /** 疑似配置异常组串行 */
  export interface ConfigErrorItem extends StringDetailItem {
    chargeperson?: string;
    dcCurrent?: null | number | string;
    moduleType?: null | string;
    siteUuid?: string;
  }

  /** 疑似配置异常组串分页响应（原站 total 与 data.length 一致） */
  export interface ConfigErrorPage {
    code: number;
    data: ConfigErrorItem[];
    msg: string;
    success: boolean;
    total: number | null;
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

/** 电站选项列表（原站无 /powerstation_management/list，改用电站分页接口取全量） */
export async function getPowerstationList() {
  const body = await requestClient.get<{ data: any[] }>(
    '/aofei-power-station/PowerStation/power_station/page',
    { params: { current: 1, pageSize: 500 }, responseReturn: 'body' },
  );
  return (body?.data ?? []).map((row: any) => ({
    latitude: row.latitude,
    longitude: row.longitude,
    name: row.name,
    province: row.provincecitydistrict,
    uuid: row.uuid,
  }));
}

/** 电站区域树节点（getAreaTreePowerStationList） */
export interface StationAreaNode {
  children?: null | StationAreaNode[];
  id: string;
  parentuuid: string;
  path: string;
  pathDesc: string;
  /** 节点名称：省份级为省份名，电站级为电站全名 */
  regionname: string;
  uuid: string;
}

/** 电站区域树（原站新建巡检单选择电站的接口，电站节点带省份 regionId） */
export async function getStationAreaTree() {
  return requestClient.get<StationAreaNode[]>(
    '/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList',
    { params: { areaLevel: 1, stringHealthBatchId: '' } },
  );
}

/**
 * 扁平化电站区域树，只保留电站节点：
 * uuid = 电站 uuid，regionId = 省份 uuid（parentuuid），用于新建巡检单。
 */
export async function getStationAreaList() {
  const tree = (await getStationAreaTree()) ?? [];
  const list: Array<{
    name: string;
    province: string;
    regionId: string;
    uuid: string;
  }> = [];
  for (const province of tree) {
    for (const station of province.children ?? []) {
      list.push({
        name: station.regionname,
        province: province.regionname,
        regionId: station.parentuuid,
        uuid: station.uuid,
      });
    }
  }
  return list;
}

/* -------------------------------------------------------------------------- */
/* 组串信息（与原站 /PowerStation/string 保持一致）                            */
/* -------------------------------------------------------------------------- */

/** 组串信息页设备分页（原站 StringDetail/getDeviceList） */
export async function getStringDevicePage(params: {
  current: number;
  pageSize: number;
  sn?: string;
  uuid?: string;
}) {
  return requestClient.get<DeviceApi.StringDevicePage>(
    `${STRING_DETAIL_BASE}/getDeviceList`,
    { params, responseReturn: 'body' },
  );
}

/** 单个逆变器的组串明细（原站 StringDetail/v2/getStringDetailList） */
export async function getStringDetailList(sn: string) {
  return requestClient.get<DeviceApi.StringDetailItem[]>(
    `${STRING_DETAIL_BASE}/v2/getStringDetailList`,
    { params: { sn } },
  );
}

/** 单条组串明细（编辑页） */
export async function getStringDetail(id: string) {
  return requestClient.get<DeviceApi.StringDetailItem>(
    `${STRING_DETAIL_BASE}/getStringDetail`,
    { params: { id } },
  );
}

/** 更新单条组串明细（编辑页） */
export async function updateStringDetail(data: DeviceApi.StringDetailItem) {
  return requestClient.post<any>(`${STRING_DETAIL_BASE}/updateStringDetail`, data, {
    responseReturn: 'body',
  });
}

/** 删除单条组串明细 */
export async function deleteStringDetail(data: {
  id: string;
  id2?: null | string;
}) {
  return requestClient.post<any>(
    `${STRING_DETAIL_BASE}/v2/deleteStringDetail/${data.id}`,
    data,
    { responseReturn: 'body' },
  );
}

/** 疑似配置异常组串列表（原站忽略分页，返回全量） */
export async function getStringConfigError(params?: {
  chargeperson?: string;
  configuredDcCurrent?: number;
  filterError?: boolean;
  notConfiguredDcCurrent?: number;
  siteUuid?: string;
  sns?: string;
}) {
  return requestClient.get<DeviceApi.ConfigErrorPage>(
    `${STRING_BASE}/configError`,
    { params, responseReturn: 'body', timeout: 60_000 },
  );
}

/** 导出疑似配置异常组串（xlsx） */
export async function exportStringConfigError(params?: {
  chargeperson?: string;
  configuredDcCurrent?: number;
  filterError?: boolean;
  notConfiguredDcCurrent?: number;
  siteUuid?: string;
  sns?: string;
}) {
  return requestClient.download<Blob>(`${STRING_BASE}/configError/export`, {
    params,
    timeout: 60_000,
  });
}

/** 批量同步逆变器组串配置 */
export async function batchSyncStringConfig(snList: string[]) {
  return requestClient.post<any>(
    `${STRING_BASE}/getBatchStringConfigByFunsionSolar`,
    { snList },
    { responseReturn: 'body' },
  );
}

/** 运维经理（负责人）选项 */
export async function getResponsiblePersons() {
  return requestClient.get<Array<{ fullName: string; id: string }>>(
    '/aofei-power-station/powerStationProductionPlanning/list/responsiblePerson',
    { params: { filtered: true } },
  );
}

/** 当前账号可见电站（原站组串页电站下拉） */
export async function getAllSites() {
  return requestClient.get<
    Array<{ siteName: string; siteUuid: string; [key: string]: any }>
  >('/aofei-system/accountManager/selectAllSite');
}
