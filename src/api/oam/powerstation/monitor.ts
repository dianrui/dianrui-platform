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
    /** 额定容量（逆变器为额定输出功率，后端返回数字或字符串） */
    value?: number | string;
    [key: string]: any;
  }

  /**
   * 逆变器实时数据
   *
   * 原站（`/PowerStation/RealTimeMonitoring`）按下面的字段渲染，注意：
   * - 直流通道：电压 `dcVoltage.u1 ~ u30`、电流 `dcCurrent.i1 ~ i30`；
   * - 转换效率在 `transFactor.tf`，不在顶层 `tf`；
   * - 设备状态是数值型 `status.inverterStatus`，原站原样展示。
   */
  export interface RealtimeDev {
    current: { ia: number; ib: number; ic: number; [key: string]: any };
    dcCurrent: Record<string, number>;
    dcPower: { pdc: number; [key: string]: any };
    dcVoltage: Record<string, number>;
    energy: { dph: number; tph: number; [key: string]: any };
    frequency: { pgf: number; [key: string]: any };
    power: { p: number; q: number; [key: string]: any };
    powerFactor: { pf: number; [key: string]: any };
    status: { inverterStatus: number | string; [key: string]: any };
    temp: { tcin: number; [key: string]: any };
    /** 转换效率等运行系数 */
    transFactor: { tf: number; [key: string]: any };
    voltage: {
      ua: number;
      uab: number;
      ub: number;
      ubc: number;
      uc: number;
      uca: number;
      [key: string]: any;
    };
    time?: string;
    /** 兼容旧字段：部分机型把效率放在顶层 */
    tf?: number;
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

  /** 历史监控曲线上的一个点（原站字段名为 data） */
  export interface HistoryValue {
    data: number;
    time: string;
  }

  /**
   * 历史监控返回的单条曲线
   *
   * 原站 `getHistoryDev` / `getHistoryGaugeTable` 返回的是
   * `[{ category, echartVOList: [{ data, time }] }]`，一个指标可能带多条曲线
   * （例如「直流电压」会返回 直流电压1 … 直流电压30）。
   */
  export interface HistorySeries {
    category: string;
    echartVOList: HistoryValue[];
  }

  /** 归一化后的历史数据点（单曲线场景使用） */
  export interface HistoryPoint {
    time: string;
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

/** 按电站查询设备监测可选设备列表（原站参数名为 StationUuid，首字母大写） */
export async function getMonitorDevicesByStation(powerStationUuid?: string) {
  return requestClient.get<MonitorApi.MonitorDevice[]>(
    `${POWER_DEVICE_BASE}/getDeviceByStation`,
    { params: powerStationUuid ? { StationUuid: powerStationUuid } : {} },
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

/** 逆变器历史监控（返回按 category 分组的曲线） */
export async function getHistoryDev(data: MonitorApi.HistoryParams) {
  return requestClient.post<MonitorApi.HistorySeries[]>(
    `${POWER_DEVICE_BASE}/getHistoryDev`,
    data,
  );
}

/** 计量表历史监控（返回按 category 分组的曲线） */
export async function getHistoryGaugeTable(data: MonitorApi.HistoryParams) {
  return requestClient.post<MonitorApi.HistorySeries[]>(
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

/**
 * 把历史曲线拍平成单曲线数据点（按时间合并，同一时间取最后一条）
 * 适用于只需要一条曲线的场景，例如设备监测页的历史图表。
 */
export function flattenHistorySeries(
  series: MonitorApi.HistorySeries[] | null | undefined,
): MonitorApi.HistoryPoint[] {
  const map = new Map<string, number>();
  for (const item of series ?? []) {
    for (const point of item?.echartVOList ?? []) {
      if (!point?.time) {
        continue;
      }
      map.set(point.time, Number(point.data ?? 0));
    }
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([time, value]) => ({ time, value }));
}

