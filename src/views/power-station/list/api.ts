/**
 * 电站列表页数据适配层
 *
 * 真实接口：/api/aofei-power-station/PowerStation/power_station/*
 * 原站字段命名（installcapacity / gridsupplypointvoltage / provincecitydistrict …）
 * 与页面模型（installcapacity / voltage / region …）不同，这里统一做一层映射。
 */
import {
  huaweiDeviceSyncDeviceSn,
  powerStationAdd,
  powerStationDeleteById,
  powerStationPage,
  powerStationUpdate,
} from '#/api/charging';

import type {
  PowerStation,
  StationPageParams,
  StationPageResult,
  StationType,
} from './seed';

/** 原站发电模式枚举 <-> 页面文案 */
const GENERATION_MODE_TO_LABEL: Record<string, string> = {
  AllInternet: '全额上网',
  SelfUse: '自发自用',
  UserInternet: '自发自用&余电上网',
};

const GENERATION_MODE_TO_VALUE: Record<string, string> = {
  全额上网: 'AllInternet',
  自发自用: 'SelfUse',
  '自发自用&余电上网': 'UserInternet',
};

/** 原站电站类型枚举 <-> 页面文案 */
const STATION_TYPE_TO_LABEL: Record<string, StationType> = {
  Centralized: '集中式',
  Distributed: '分布式',
  分布式光伏: '分布式',
  集中式光伏: '集中式',
};

const STATION_TYPE_TO_VALUE: Record<StationType, string> = {
  分布式: '分布式光伏',
  集中式: '集中式光伏',
};

/** 并网点电压脏数据（_380V）归一化 */
function normalizeVoltage(value: null | string): string {
  if (!value) return '';
  return value.replace(/^_+/, '');
}

/** 区域：原站用 “-” 分隔，页面用 “/” 分隔 */
function normalizeRegion(value: null | string): string {
  if (!value) return '';
  return value.replace(/-/g, '/');
}

function toNumber(value: any): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** 接口行 -> 页面模型 */
export function mapStation(raw: any): PowerStation {
  return {
    address: raw?.address ?? '',
    builddate: raw?.builddate ?? '',
    category: raw?.powerStationCategoryName ?? raw?.powerstationcategory ?? '',
    chargeperson: raw?.chargeperson ?? '',
    generationMode:
      GENERATION_MODE_TO_LABEL[raw?.powergenerationmode] ??
      raw?.powergenerationmode ??
      '',
    id: String(raw?.id ?? ''),
    installcapacity: toNumber(raw?.installcapacity),
    investmentTotal: toNumber(raw?.investmentTotal),
    latitude: raw?.latitude ?? null,
    longitude: raw?.longitude ?? null,
    name: raw?.name ?? '',
    phone: raw?.phone ?? '',
    region: normalizeRegion(raw?.provincecitydistrict),
    siteno: raw?.siteno ?? '',
    stationType: STATION_TYPE_TO_LABEL[raw?.powerstationtype] ?? '',
    voltage: normalizeVoltage(raw?.gridsupplypointvoltage),
    uuid: raw?.uuid ?? '',
  };
}

/** 页面模型 -> 接口提交体 */
export function toStationPayload(station: Partial<PowerStation>) {
  const payload: Record<string, any> = {
    address: station.address ?? '',
    builddate: station.builddate ?? '',
    chargeperson: station.chargeperson ?? '',
    gridsupplypointvoltage: station.voltage ?? '',
    installcapacity: toNumber(station.installcapacity),
    investmentTotal: toNumber(station.investmentTotal),
    latitude: station.latitude ?? null,
    longitude: station.longitude ?? null,
    name: station.name ?? '',
    phone: station.phone ?? '',
    powergenerationmode:
      GENERATION_MODE_TO_VALUE[station.generationMode ?? ''] ?? '',
    powerstationcategory: station.category ?? '',
    powerstationtype:
      STATION_TYPE_TO_VALUE[station.stationType as StationType] ?? '',
    provincecitydistrict: (station.region ?? '').replace(/\//g, '-'),
  };
  return payload;
}

/** 分页查询电站 */
export async function queryPowerStations(
  params: StationPageParams,
): Promise<StationPageResult> {
  const body: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  const keyword = params.name?.trim();
  if (keyword) {
    body.name = keyword;
  }

  // responseReturn: 'body' 以拿到统一响应里的 total
  const envelope: any = await powerStationPage(body, {
    responseReturn: 'body',
  });
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    items: rows.map(mapStation),
    total: Number(envelope?.total ?? rows.length ?? 0),
  };
}

/** 新建电站 */
export async function createStation(station: Partial<PowerStation>) {
  return powerStationAdd(toStationPayload(station));
}

/** 更新电站 */
export async function updateStation(id: string, station: Partial<PowerStation>) {
  return powerStationUpdate({ ...toStationPayload(station), id });
}

/** 删除电站 */
export async function deleteStation(id: string) {
  return powerStationDeleteById(id, {});
}

/** 同步华为设备 SN（原站“同步”按钮） */
export async function syncStationDevices(station: PowerStation) {
  return huaweiDeviceSyncDeviceSn({ stationUuid: station.uuid });
}
