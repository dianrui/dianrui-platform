import { requestClient } from '#/api/request';

/**
 * 在线监测 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-online-monitor/onLine_monitor/Device';
const POWER_DEVICE_BASE = '/aofei-online-monitor/app/power_device';
const PV_DEVICE_BASE = '/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice';
const STATION_BASE = '/aofei-power-station/PowerStation/power_station';

export namespace MonitorApi {
  /** 实时监测列表行 */
  export interface RealtimeRow {
    time: string;
    sn: string;
    name: string;
    e: number;
    dc: number;
    u: number;
    i: number;
    p: number;
    pf: number;
    freq: number;
    eff: number;
    temp: number;
    alarmState: string;
    [key: string]: any;
  }

  /** 分页参数 */
  export interface PageParams {
    alarmState?: string;
    current: number;
    pageSize: number;
    sn?: string;
    name?: string;
  }

  /** 分页响应（原始 envelope） */
  export interface PageBody {
    code: number;
    data: RealtimeRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  // ------------------------------------------------ 设备监测（deviceMonitor）

  export type MonitorDeviceType =
    | 'camera'
    | 'gauge'
    | 'inverter'
    | 'municipal'
    | 'robot';

  /** 设备监测可选设备 */
  export interface MonitorDevice {
    alarmstate: string;
    deviceType: MonitorDeviceType;
    effective?: number;
    id: string;
    model: string;
    name: string;
    powerStationName: string;
    powerStationUuid: string;
    sn: string;
    title: string;
    value?: number;
    [key: string]: any;
  }

  /** 逆变器实时数据 */
  export interface RealtimeDev {
    current: { ia: number; ib: number; ic: number };
    dcCurrent: Record<string, number>;
    dcPower: { pdc: number };
    dcVoltage: Record<string, number>;
    energy: { dph: number; tph: number };
    frequency: { pgf: number };
    power: { p: number; q: number };
    powerFactor: { pf: number };
    status: { inverterStatus: string };
    temp: { tcin: number };
    time: string;
    tf: number;
    voltage: { ua: number; ub: number; uc: number };
    [key: string]: any;
  }

  /** 计量表实时电量 */
  export interface GaugeRealtime {
    energy: Record<string, number>;
    time: string;
  }

  /** 历史监控查询参数 */
  export interface HistoryParams {
    deviceParameterEnum: string;
    endTime: string;
    sn: string;
    startTime: string;
  }

  /** 历史监控数据点 */
  export interface HistoryPoint {
    /** 当日发电量（发电量指标返回） */
    daily?: number;
    time: string;
    /** 累计发电量（发电量指标返回） */
    total?: number;
    value: number;
  }

  /** 市电监测记录行 */
  export interface DetectorRecord {
    alarmState: string;
    id: string;
    sn: string;
    statusChangeTime: string;
  }

  /** 市电监测记录分页参数 */
  export interface DetectorPageParams {
    alarmState?: string;
    beginTime?: string;
    current: number;
    endTime?: string;
    pageSize: number;
    sn?: string;
  }

  /** 干刷机器人清洗记录行 */
  export interface RobotRecord {
    cleanEndTime: string;
    cleanStartTime: string;
    cleanState: string;
    id: string;
    sn: string;
  }

  /** 干刷机器人清洗记录分页参数 */
  export interface RobotPageParams {
    beginTime?: string;
    current: number;
    endTime?: string;
    pageSize: number;
    sn?: string;
  }

  /** 清洗报告 */
  export interface RobotReport {
    afterPowerGeneration: number;
    agoPowerGeneration: number;
    cleanEndTime: string;
    cleanStartTime: string;
    efficiency: number;
  }

  export interface RecordPageBody<T> {
    code: number;
    data: T[];
    msg: string;
    success: boolean;
    total: number;
  }
}

/** 分页查询实时监测列表（返回原始 body，保留 total） */
export async function getRealtimePage(params: MonitorApi.PageParams) {
  return requestClient.post<MonitorApi.PageBody>(`${BASE}/page`, params, {
    responseReturn: 'body',
  });
}

/** 按电站查询设备监测可选设备列表 */
export async function getMonitorDevicesByStation(powerStationUuid?: string) {
  return requestClient.get<MonitorApi.MonitorDevice[]>(
    `${POWER_DEVICE_BASE}/getDeviceByStation`,
    { params: powerStationUuid ? { powerStationUuid } : {} },
  );
}

/** 按 SN 查询设备监测头部信息 */
export async function getMonitorDeviceBySn(sn: string) {
  return requestClient.get<MonitorApi.MonitorDevice | null>(
    `${POWER_DEVICE_BASE}/getDeviceBySn/${sn}`,
  );
}

/** 逆变器实时数据 */
export async function getRealTimeDev(devSN: string) {
  return requestClient.post<MonitorApi.RealtimeDev>(
    `${POWER_DEVICE_BASE}/getRealTimeDev`,
    { devSN },
  );
}

/** 计量表实时电量 */
export async function getRealTimeGaugeTable(devSN: string) {
  return requestClient.get<MonitorApi.GaugeRealtime>(
    `${POWER_DEVICE_BASE}/getRealTimeGaugeTable`,
    { params: { devSN } },
  );
}

/** 逆变器历史监控 */
export async function getHistoryDev(data: MonitorApi.HistoryParams) {
  return requestClient.post<MonitorApi.HistoryPoint[]>(
    `${POWER_DEVICE_BASE}/getHistoryDev`,
    data,
  );
}

/** 计量表历史监控 */
export async function getHistoryGaugeTable(data: MonitorApi.HistoryParams) {
  return requestClient.post<MonitorApi.HistoryPoint[]>(
    `${POWER_DEVICE_BASE}/getHistoryGaugeTable`,
    data,
  );
}

/** 市电监测告警记录（分页，返回原始 body 保留 total） */
export async function getDetectorRecord(params: MonitorApi.DetectorPageParams) {
  return requestClient.get<
    MonitorApi.RecordPageBody<MonitorApi.DetectorRecord>
  >(`${PV_DEVICE_BASE}/getDetectorRecord`, {
    params,
    responseReturn: 'body',
  });
}

/** 干刷机器人清洗记录（分页，返回原始 body 保留 total） */
export async function getDryBrushRobot(params: MonitorApi.RobotPageParams) {
  return requestClient.get<MonitorApi.RecordPageBody<MonitorApi.RobotRecord>>(
    `${PV_DEVICE_BASE}/getDryBrushRobot`,
    {
      params,
      responseReturn: 'body',
    },
  );
}

/** 干刷机器人实时状态 */
export async function getRealTimeStatus(sn: string) {
  return requestClient.get<{ realTimeState: string; sn: string }>(
    `${PV_DEVICE_BASE}/getRealTimeStatus/${sn}`,
  );
}

/** 清洗报告详情 */
export async function getDryBrushRobotDetails(id: string) {
  return requestClient.get<MonitorApi.RobotReport>(
    `${PV_DEVICE_BASE}/getDryBrushRobotDetails`,
    { params: { id } },
  );
}

/** 触发干刷机器人清洗 */
export async function cleanRobotControl(sn: string) {
  return requestClient.get<any>(
    `/aofei-power-station/power_station/clean_robot/control/${sn}`,
    { responseReturn: 'body' },
  );
}

// ------------------------------------------------ 实时监测设备树

/** 省 / 市 / 电站 三级树节点 */
export interface StationTreeNode {
  children: null | StationTreeNode[];
  id: string;
  parentuuid: string;
  path: null | string;
  pathDesc: string;
  regionname: string;
  uuid: string;
}

/** 设备叶子节点 */
export interface StationDeviceLeaf {
  alarmState: string;
  children: null;
  effective?: number;
  id: string;
  isLeaf: boolean;
  model?: string;
  parentuuid: string;
  path: string;
  pathDesc: string;
  ratedPower?: number;
  regionname: string;
  sn: string;
  typeName: string;
  uuid: string;
}

/** 设备类型分组（计量表 / 逆变器） */
export interface StationDeviceGroup {
  alarmDeviceCount: number;
  alarmState: null | string;
  children: StationDeviceLeaf[];
  deviceCount: number;
  id: string;
  normalDeviceCount: number;
  offlineDeviceCount: number;
  parentuuid: string;
  path: string;
  pathDesc: string;
  regionname: string;
  uuid: string;
}

/** 查询省 / 市 / 电站树（query 支持电站名、市名、省名） */
export async function getPowerStationDeviceTree(params?: {
  areaLevel?: number;
  query?: string;
}) {
  return requestClient.get<StationTreeNode[]>(
    `${STATION_BASE}/getPowerStationDeviceTree`,
    { params: { areaLevel: params?.areaLevel ?? 2, query: params?.query ?? '' } },
  );
}

/** 查询电站下的设备类型分组 */
export async function getSiteTreeDeviceList(siteUuid: string) {
  return requestClient.get<StationDeviceGroup[]>(
    `${STATION_BASE}/getSiteTreeDeviceList`,
    { params: { siteUuid } },
  );
}

