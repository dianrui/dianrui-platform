import { requestClient } from '#/api/request';

/**
 * 告警管理 API，路径与 public.aofeine.com 原站保持一致
 */

const ALARM_CLASS_URL = '/aofei-alarm/fault/type/page';
const ALARM_MAPPING_URL = '/aofei-alarm/fault/type/mapping/page';

export namespace AlarmApi {
  /** 告警分类列表行 */
  export interface AlarmClassRow {
    alarmLevel: string;
    category: string;
    id: string;
    inventoryObject: string;
    measurementSeries: string;
    measurementType: string;
    name: string;
    parameterMeasurementType: string;
    [key: string]: any;
  }

  /** 告警分类分页查询参数 */
  export interface AlarmClassPageParams {
    alarmLevel?: string;
    current: number;
    name?: string;
    pageSize: number;
  }

  /** 告警分类分页响应（原始 envelope） */
  export interface AlarmClassPageBody {
    code: number;
    data: AlarmClassRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 告警分类映射列表行 */
  export interface AlarmMappingRow {
    alarmFaultClassificationId: string;
    alarmId: string;
    alarmLevelDesc: string;
    category: string;
    deviceModel: string;
    id: string;
    inventoryObject: string;
    name: string;
    [key: string]: any;
  }

  /** 告警分类映射分页查询参数 */
  export interface AlarmMappingPageParams {
    current: number;
    deviceModel?: string;
    name?: string;
    pageSize: number;
  }

  /** 告警分类映射分页响应（原始 envelope） */
  export interface AlarmMappingPageBody {
    code: number;
    data: AlarmMappingRow[];
    msg: string;
    success: boolean;
    total: number;
  }
}

/** 分页查询告警分类列表（返回原始 body，保留 total；原站为 GET，POST 会 405） */
export async function getAlarmClassPage(
  params: AlarmApi.AlarmClassPageParams,
) {
  return requestClient.get<AlarmApi.AlarmClassPageBody>(ALARM_CLASS_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 分页查询告警分类映射列表（返回原始 body，保留 total；原站为 GET） */
export async function getAlarmMappingPage(
  params: AlarmApi.AlarmMappingPageParams,
) {
  return requestClient.get<AlarmApi.AlarmMappingPageBody>(ALARM_MAPPING_URL, {
    params,
    responseReturn: 'body',
  });
}
