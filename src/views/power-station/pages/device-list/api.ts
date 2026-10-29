/**
 * 设备列表数据适配层
 *
 * 真实接口（营帐平台 /api/aofei-power-station/PowerStation/device_management）：
 * - 分页：page（current / pageSize / title / sn / name / powerStationName / alarmstate /
 *         isVirtually / province）
 * - 详情：selectById/{id}、删除：deleteById/{id}
 * - 新增 / 更新：Add、update（设备编辑页使用）
 *
 * 原站字段：id / sn / esnCode / name / powerStationName / modelname / alarmstate /
 *           usagestatus / isVirtually / province / createddate / offlinetime / changeddate
 */
import {
  deviceManagementAdd,
  deviceManagementDeleteById,
  deviceManagementPage,
  deviceManagementSelectById,
  deviceManagementUpdate,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export type DeviceCategory = '环境监测仪' | '计量表' | '逆变器';
export type DeviceStatus = '告警' | '离线' | '在线' | '未知';
export type UsageStatus = '使用中' | '已弃用';

export interface DeviceRow {
  area: string;
  createTime: string;
  gaugeCategory: DeviceCategory;
  id: string;
  isVirtual: '否' | '是';
  model: string;
  name: string;
  offlineTime: string;
  replaceTime: string;
  sn: string;
  station: string;
  status: DeviceStatus;
  usageStatus: UsageStatus;
}

export interface DeviceQuery {
  /** 状态（接口枚举 Normal / Alarm / Offline） */
  alarmstate?: string;
  current: number;
  /** 是否虚拟 */
  isVirtually?: boolean;
  name?: string;
  pageSize: number;
  powerStationName?: string;
  province?: string;
  sn?: string;
  /** 设备类型页签（计量表 / 逆变器 / 环境监测仪） */
  title?: string;
}

/** 接口状态枚举 -> 页面文案 */
const STATUS_LABEL: Record<string, DeviceStatus> = {
  Alarm: '告警',
  Normal: '在线',
  Offline: '离线',
};

/** 页面文案 -> 接口状态枚举（筛选） */
export function toAlarmState(status: string): string | undefined {
  const entry = Object.entries(STATUS_LABEL).find(
    ([, label]) => label === status,
  );
  return entry?.[0];
}

/** 接口使用状态枚举 -> 页面文案 */
const USAGE_LABEL: Record<string, UsageStatus> = {
  Discard: '已弃用',
  InUse: '使用中',
  NotUse: '已弃用',
  Scrapped: '已弃用',
  Unused: '已弃用',
};

function text(value: any): string {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value).trim();
}

/** 日期统一为 YYYY-MM-DD，空值显示「-」 */
function toDate(value: any): string {
  const raw = text(value);
  if (!raw) {
    return '-';
  }
  const matched = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  return matched ? matched[0] : raw.slice(0, 10);
}

function toCategory(value: any): DeviceCategory {
  const raw = text(value);
  if (raw === '逆变器' || raw === '环境监测仪' || raw === '计量表') {
    return raw;
  }
  if (raw === 'Inverter') {
    return '逆变器';
  }
  return '计量表';
}

/** 接口行 -> 页面行模型 */
export function mapDevice(raw: any): DeviceRow {
  const alarmstate = text(raw?.alarmstate);
  return {
    area: text(raw?.province ?? raw?.area),
    createTime: toDate(raw?.createddate),
    gaugeCategory: toCategory(raw?.title),
    id: String(raw?.id ?? ''),
    isVirtual: raw?.isVirtually === true || Number(raw?.isVirtually) === 1 ? '是' : '否',
    model: text(raw?.modelname),
    name: text(raw?.name),
    offlineTime: alarmstate === 'Offline' ? toDate(raw?.offlinetime) : '-',
    replaceTime: raw?.changeddate ? toDate(raw?.changeddate) : '-',
    sn: text(raw?.sn),
    station: text(raw?.powerStationName),
    status: STATUS_LABEL[alarmstate] ?? '未知',
    usageStatus: text(raw?.usagestatus)
      ? (USAGE_LABEL[text(raw?.usagestatus)] ?? '已弃用')
      : '使用中',
  };
}

/** 分页查询设备 */
export async function queryDevices(
  params: DeviceQuery,
): Promise<{ items: DeviceRow[]; total: number }> {
  const query: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  if (params.title) {
    query.title = params.title;
  }
  if (params.sn) {
    query.sn = params.sn;
  }
  if (params.name) {
    query.name = params.name;
  }
  if (params.powerStationName) {
    query.powerStationName = params.powerStationName;
  }
  if (params.alarmstate) {
    query.alarmstate = params.alarmstate;
  }
  if (params.isVirtually !== undefined) {
    query.isVirtually = params.isVirtually;
  }
  if (params.province) {
    query.province = params.province;
  }

  return fetchPage<DeviceRow>(deviceManagementPage, query, mapDevice);
}

/** 一次取回全部设备（导出用） */
export async function queryAllDevices(params: Omit<DeviceQuery, 'current' | 'pageSize'>) {
  return queryDevices({ ...params, current: 1, pageSize: 2000 });
}

/** 删除设备 */
export async function deleteDevice(id: string) {
  return deviceManagementDeleteById(id, {}, {}, {});
}

/* --------------------------- 设备编辑页（/device/edit/:id）使用 --------------------------- */

/** 设备详情：原站返回 { photovoltaicDeviceVO, dynamicValueVOs } */
export async function fetchDeviceDetail(id: string) {
  const data: any = await deviceManagementSelectById(id, {}, {});
  if (!data) {
    return null;
  }
  return {
    device: data?.photovoltaicDeviceVO ? mapDevice(data.photovoltaicDeviceVO) : null,
    raw: data?.photovoltaicDeviceVO ?? null,
    values: Array.isArray(data?.dynamicValueVOs) ? data.dynamicValueVOs : [],
  };
}

/** 新增设备（设备编辑页保存时调用，成功后回列表即可看到新数据） */
export async function createDevice(payload: Record<string, any>) {
  return deviceManagementAdd(payload, {}, {});
}

/** 更新设备 */
export async function updateDevice(payload: Record<string, any>) {
  return deviceManagementUpdate(payload, {}, {});
}
