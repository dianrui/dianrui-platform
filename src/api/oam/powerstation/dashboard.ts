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
    /** 有效利用时长（h） */
    effectiveDuration?: number;
    powerGeneration: number;
  }

  /** 功率曲线点 */
  export interface PowerPoint {
    actualPower: number;
    theoreticalPower?: number;
    time: string;
  }

  /** 单台逆变器的功率曲线 */
  export interface InverterPowerSeries {
    inverterName: string;
    plist: PowerPoint[];
  }

  /** 实时监测电站 */
  export interface MapStation {
    city?: string;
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

/** 天气预报（原站按经纬度取预报：body { lat, lng, day }）
 *
 * 原站返回 { date, skycon:{code,value}, maxTemperature, minTemperature, ... }，
 * 这里映射成页面使用的 ForecastDay。
 */
export async function getForecast(data: {
  day?: number;
  lat: number;
  lng: number;
}) {
  const list = await requestClient.post<any[]>(
    '/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi',
    { day: 7, ...data },
  );
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return (list ?? []).map((item): DashboardApi.ForecastDay => {
    const d = new Date(item.date);
    return {
      date: item.date,
      high: item.maxTemperature ?? 0,
      low: item.minTemperature ?? 0,
      weather: item.skycon?.code ?? item.skycon?.value ?? '',
      weekday: Number.isNaN(d.getTime()) ? '' : weekdays[d.getDay()]!,
    };
  });
}

/** 清洗日志（返回原始 body，保留 total）
 *
 * 原站的 data 是分页对象 { pageNumber, pageSize, totalCount, totalPage, list }，
 * 不是数组，这里拍平成 { data: [...], total } 供表格直接使用。
 */
export async function getCleanLogPage(params: {
  current: number;
  pageSize: number;
  siteUuid?: string;
}) {
  const body = await requestClient.get<any>(
    '/aofei-power-station/PowerStation/cleanHistory/page',
    { params, responseReturn: 'body' },
  );
  const page = body?.data;
  const rows: any[] = (Array.isArray(page) ? page : page?.list) ?? [];
  return {
    code: body?.code,
    data: rows.map((row) => ({
      ...row,
      // 原站字段是 actualProcessingStartTime/EndTime，表格用 start/end
      endTime: row.endTime ?? row.actualProcessingEndTime ?? '',
      startTime: row.startTime ?? row.actualProcessingStartTime ?? '',
    })) as DashboardApi.CleanLogRow[],
    msg: body?.msg,
    success: body?.success,
    total: page?.totalCount ?? body?.total ?? 0,
  } as DashboardApi.CleanLogPageBody;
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

/** 发电历史
 *
 * 原站契约：GET ?dateTime=<月 YYYY-MM | 年 YYYY>&powerstationuuid=<uuid>&granularity=month|year|all
 * 返回 { itemList: [{ date, powerGeneration, effective_Duration }], ... }：
 * - granularity=month 时 date 是「日」（01~31）
 * - granularity=year  时 date 是「月」（01~12）
 * - granularity=all   时 date 是「年」（2021…）
 * 这里只拍平 itemList，日期含义由调用方按 granularity 解释。
 */
export async function getPowerGenerationHistory(params: {
  /** month 视图传 YYYY-MM，year / all 视图传 YYYY */
  dateTime: string;
  granularity: 'all' | 'month' | 'year';
  powerStationUuid: string;
}) {
  const body = await requestClient.get<{ data?: { itemList?: any[] } }>(
    '/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory',
    {
      params: {
        dateTime: params.dateTime,
        granularity: params.granularity,
        powerstationuuid: params.powerStationUuid,
      },
      responseReturn: 'body',
    },
  );

  const detail = body?.data ?? {};
  const items: any[] = Array.isArray(detail?.itemList) ? detail.itemList : [];
  return items.map((item) => ({
    date: String(item.date ?? ''),
    effectiveDuration: item.effective_Duration,
    powerGeneration: item.powerGeneration,
  })) as DashboardApi.HistoryRow[];
}

/** 电站功率曲线
 *
 * 原站契约：GET ?time=yyyy-MM-dd&powerStationUuid=<uuid>（time 只接受 LocalDate）
 * 页面按“日/月”切换，月视图退化为当月首日的一天曲线。
 */
export async function getGeneratedPowerOfStation(params: {
  endTime?: string;
  powerStationUuid: string;
  startTime?: string;
  timeType?: string;
}) {
  const time = (params.startTime ?? params.endTime ?? '').slice(0, 10);
  return requestClient.get<DashboardApi.PowerPoint[]>(
    '/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation',
    { params: { powerStationUuid: params.powerStationUuid, time } },
  );
}

/** 逆变器功率曲线
 *
 * 原站契约：GET ?time=yyyy-MM-dd&powerStationUuid=<uuid>
 * 不传 inverterSn 时一次返回该电站下全部逆变器：
 * `[{ inverterName, plist: [{ time, actualPower, theoreticalPower }] }]`
 */
export async function getGeneratedPowerOfInverter(params: {
  powerStationUuid: string;
  time: string;
}) {
  const list = await requestClient.get<DashboardApi.InverterPowerSeries[]>(
    '/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter',
    {
      params: {
        powerStationUuid: params.powerStationUuid,
        time: params.time.slice(0, 10),
      },
    },
  );
  return list ?? [];
}

/** 实时监测电站列表（含经纬度与实时功率）
 *
 * 原站没有 /powerstation_management/list，改用在线监控的电站分页接口，
 * 一次取全量（当前租户 300+ 座，pageSize=500 足够）后映射成地图点位。
 */
export async function getMonitorStationList() {
  // power_station/page 带 provincecitydistrict（如「安徽省-安庆市-怀宁县」），
  // 而 getPowerStationPage 只有 address，无法按省市分组，故用前者做电站树
  const body = await requestClient.get<{ data: any[]; total: number }>(
    '/aofei-power-station/PowerStation/power_station/page',
    { params: { current: 1, pageSize: 500 }, responseReturn: 'body' },
  );
  return (body?.data ?? []).map((row: any): DashboardApi.MapStation => {
    const [province, city] = String(row.provincecitydistrict ?? '').split('-');
    return {
      city: city || '其他',
      installcapacity: row.installcapacity,
      latitude: row.latitude,
      longitude: row.longitude,
      name: row.name,
      province: province || '其他',
      status: row.powerstationalarmstate,
      uuid: row.uuid,
    };
  });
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
