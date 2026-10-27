import { requestClient } from '#/api/request';

/**
 * 电站列表（OAM 看板）API，路径与 public.aofeine.com 原站保持一致
 */

export namespace DashboardApi {
  /** 区域-电站树节点 */
  export interface AreaSiteNode {
    children?: AreaSiteNode[] | null;
    count: number;
    id: string;
    parentuuid: string;
    path: string;
    pathDesc: string;
    regionname: string;
    uuid: string;
  }

  /** 电站当日指标 */
  export interface DayStat {
    actualElectricityGeneration: number;
    effectiveHourUtilization: number;
    powerStationName: string;
    pr: number;
    solarIrradiance: number;
    theoreticalPowerGeneration: number;
  }

  /** 能量流动数据 */
  export interface EnergyFlow {
    installCapacity: number;
    p: number;
    pdc: number;
  }

  /** 电站详情 */
  export interface StationInfo {
    address?: string;
    chargeperson?: string;
    gridsupplypointvoltage?: string;
    id: string;
    innerSiteId?: string;
    installcapacity: number;
    latitude?: string;
    longitude?: string;
    name: string;
    phone?: string;
    powerStationCategoryName?: string;
    uuid: string;
  }

  /** 天气预报 */
  export interface ForecastDay {
    city?: string;
    date: string;
    high: number;
    low: number;
    weather: string;
    weekday: string;
  }

  /** 清洗日志 */
  export interface CleanLogRow {
    endTime: string;
    id: string;
    siteUuid: string;
    startTime: string;
  }

  /** 清洗日志分页响应（原始 envelope） */
  export interface CleanLogPageBody {
    code: number;
    data: CleanLogRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 发电历史行 */
  export interface HistoryRow {
    date: string;
    powerGeneration: number;
  }

  /** 功率曲线点 */
  export interface PowerPoint {
    actualPower: number;
    time: string;
  }

  /** 实时监测电站 */
  export interface MapStation {
    installcapacity?: number;
    latitude: number;
    longitude: number;
    name: string;
    power?: number;
    province?: string;
    status?: string;
    todayEnergy?: number;
    uuid: string;
  }
}

/** 区域-电站树 */
export async function getAreaSiteTree(params?: Record<string, any>) {
  return requestClient.get<DashboardApi.AreaSiteNode[]>(
    '/aofei-power-station/powerStationPollute/getAreaSiteTree',
    { params: { areaLevel: 2, ...params } },
  );
}

/** 电站当日分析指标 */
export async function getAreaAnalysisData(params: Record<string, any>) {
  return requestClient.get<DashboardApi.DayStat[]>(
    '/aofei-diagnostic-analysis/areaAnalysis/data',
    { params },
  );
}

/** 能量流动数据 */
export async function getEnergyFlowData(data: { stationUUID: string }) {
  return requestClient.post<DashboardApi.EnergyFlow>(
    '/aofei-online-monitor/app/power_station/getEnergyFlowData',
    data,
  );
}

/** 电站详情 */
export async function getStationByUuid(uuid: string) {
  return requestClient.get<DashboardApi.StationInfo>(
    `/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/${uuid}`,
  );
}

/** 天气预报 */
export async function getForecast(data: { siteUuid: string }) {
  return requestClient.post<DashboardApi.ForecastDay[]>(
    '/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi',
    data,
  );
}

/** 清洗日志（返回原始 body，保留 total） */
export async function getCleanLogPage(params: {
  current: number;
  pageSize: number;
  siteUuid?: string;
}) {
  return requestClient.get<DashboardApi.CleanLogPageBody>(
    '/aofei-power-station/PowerStation/cleanHistory/page',
    { params, responseReturn: 'body' },
  );
}

/** 更新清洗时间 */
export async function updateCleanLog(data: {
  endTime: string;
  id?: string;
  siteUuid: string;
  startTime: string;
}) {
  return requestClient.post<unknown>(
    '/aofei-power-station/PowerStation/cleanHistory/update',
    data,
  );
}

/** 发电历史 */
export async function getPowerGenerationHistory(
  params: Record<string, any>,
) {
  return requestClient.get<DashboardApi.HistoryRow[]>(
    '/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory',
    { params },
  );
}

/** 电站功率曲线 */
export async function getGeneratedPowerOfStation(
  params: Record<string, any>,
) {
  return requestClient.get<DashboardApi.PowerPoint[]>(
    '/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation',
    { params },
  );
}

/** 逆变器功率曲线 */
export async function getGeneratedPowerOfInverter(
  params: Record<string, any>,
) {
  return requestClient.get<DashboardApi.PowerPoint[]>(
    '/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter',
    { params },
  );
}

/** 实时监测电站列表（含经纬度与实时功率） */
export async function getMonitorStationList() {
  return requestClient.get<DashboardApi.MapStation[]>(
    '/aofei-power-station/PowerStation/powerstation_management/list',
  );
}

/** 同步逆变器历史数据 */
export async function syncStationHistoryData(data: {
  endDate: string;
  siteUuids: string[];
  startDate: string;
}) {
  return requestClient.post<unknown>(
    '/aofei-power-station/PowerStation/device_management/syncHistoryData',
    data,
  );
}
