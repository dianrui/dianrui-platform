import { requestClient } from '#/api/request';

/**
 * 统计模块 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-statistic/Statistic';

export namespace StatisticApi {
  /** 分页响应（原始 envelope） */
  export interface PageBody<T = any> {
    code: number;
    data: T[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 发电量统计 · 单个时段电量（time 的含义随 granularity 变化） */
  export interface PowerGenerationBucket {
    /** 统计周期：day -> yyyy-MM-dd，month -> yyyy-M，year -> yyyy */
    date: string;
    powerstationname: string;
    /** 日视图 0-23 时，月视图 1-31 日，年视图 1-12 月 */
    time: string;
    /** 该时段发电量(kWh) */
    dph: number;
  }

  /** 发电量统计 · 一个电站一个周期的数据（原站 dphVo 结构） */
  export interface PowerGenerationGroup {
    /** 该周期合计发电量(kWh) */
    dph: number;
    dphVo: PowerGenerationBucket[];
  }

  /** 发电量查询参数（与原站「统计报表 · 发电量统计」一致） */
  export interface PowerGenerationParams {
    /** 统计单位：日 / 月 / 年 */
    granularity: 'day' | 'month' | 'year';
    /** 开始日期 yyyy-MM-dd */
    startTime: string;
    /** 结束日期 yyyy-MM-dd */
    endTime: string;
    /** 电站 uuid，多个用英文逗号分隔 */
    powerstationuuidlist: string;
  }

  /** 发电曲线 */
  export interface CurveData {
    days: string[];
    series: Array<{ name: string; data: number[] }>;
  }

  /** 省份电站数量（发电曲线左侧树） */
  export interface ProvinceStationStatistic {
    inverterNum: number;
    province: string;
    stationNumber: number;
    totalInstallcapacity: number;
  }

  /** 省份下的电站（发电曲线左侧树第二层） */
  export interface ProvinceSite {
    address: string;
    id: string;
    name: string;
    powerstationalarmstate: string;
    provincecitydistrict: string;
    siteno: string;
    uuid: string;
  }

  /** 发电曲线数据点 */
  export interface CurvePoint {
    powerStationName: string;
    /** yyyyMMdd */
    time: number;
    value: number;
  }

  /** 告警统计行 */
  export interface AlarmStatRow {
    powerstationname: string;
    timerange: string;
    acfault: number;
    optimizerFault: number;
    esfault: number;
    faultWarning: number;
    environmentalAbnormal: number;
    electricalFault: number;
    dcfault: number;
    inverterFault: number;
    offline: number;
    alarmsum: number;
    [key: string]: any;
  }

  /** 告警统计分页参数 */
  export interface AlarmStatParams {
    current: number;
    pageSize: number;
    powerstationname?: string;
  }

  /** 工单统计行 */
  export interface WorkOrderStatRow {
    sitename: string;
    yearmonth: string;
    unstarted_: number;
    processing_: number;
    pendingacceptance_: number;
    complete_: number;
    overdue_: number;
    total_: number;
    [key: string]: any;
  }

  /** 工单统计分页参数 */
  export interface WorkOrderStatParams {
    current: number;
    pageSize: number;
    sitename?: string;
    yearmonth?: string;
  }

  /** 收益统计行 */
  export interface EarningRow {
    sitename: string;
    datetime: string;
    generatedenergy: number;
    generateelectricitydays: number;
    electricityconsumption: number;
    givenenergy: number;
    onlineenergy: number;
    systemloss: number;
    matching: number;
    greenelectricityratio: number;
    givenearning: number;
    onlineearning: number;
    subsidiesearning: number;
    totalearning: number;
    [key: string]: any;
  }

  /** 收益统计分页参数 */
  export interface EarningParams {
    current: number;
    pageSize: number;
    sitename?: string;
    datetime?: string;
  }

  /** 减排统计行 */
  export interface EmissionRow {
    name: string;
    area: string;
    dph: number;
    co2Reduction: number;
    coalReduction: number;
    totalGeneration?: number;
    treeEquivalence: number;
    time: string;
    [key: string]: any;
  }

  /** 减排统计分页参数 */
  export interface EmissionParams {
    current: number;
    pageSize: number;
    name?: string;
    area?: string;
  }
}

/**
 * 发电量统计（原站 GET /Statistic/PowerGeneration/getPowerGeneration）
 * 注意：
 *  - 原站页面进入时若未选电站不会发请求；后端在缺电站时返回 500。
 *  - 该接口按电站逐个统计，实测单站日/月约 1s、单站年约 5s、多站年可到 10s 以上，
 *    所以这里把超时从默认 10s 放宽到 120s，避免大范围查询被误判为失败。
 */
export async function getPowerGeneration(
  params: StatisticApi.PowerGenerationParams,
) {
  return requestClient.get<StatisticApi.PowerGenerationGroup[]>(
    `${BASE}/PowerGeneration/getPowerGeneration`,
    { params, timeout: 120_000 },
  );
}

/** 发电曲线（响应 data 自动解包） */
export async function getCurve(siteNames: string[]) {
  return requestClient.post<StatisticApi.CurveData>(
    `${BASE}/PowerGeneration/curve`,
    { siteNames },
  );
}

/** 发电曲线：按电站 uuid 与基准日期查询（运维平台） */
export async function getGenerationCurve(params: {
  date?: string;
  powerStationUuids: string[];
}) {
  return requestClient.post<StatisticApi.CurvePoint[][]>(
    `${BASE}/PowerGeneration/curve`,
    params,
  );
}

/** 发电曲线左侧树：各省电站数量 */
export async function getStationNumberByProvince() {
  return requestClient.get<StatisticApi.ProvinceStationStatistic[]>(
    '/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince',
  );
}

/** 发电曲线左侧树：按省份查询电站 */
export async function getSitesByProvince(province: string) {
  return requestClient.get<StatisticApi.ProvinceSite[]>(
    `/aofei-power-station/PowerStation/power_station/listQueryByProvince/${encodeURIComponent(
      province,
    )}`,
  );
}

/** 告警统计分页查询（返回原始 body，保留 total；原站为 GET，POST 会 405） */
export async function getAlarmStatPage(params: StatisticApi.AlarmStatParams) {
  return requestClient.get<StatisticApi.PageBody<StatisticApi.AlarmStatRow>>(
    `${BASE}/Alarm/GetAlarmInfo`,
    { params, responseReturn: 'body' },
  );
}

/** 工单统计分页查询（返回原始 body，保留 total；原站为 GET） */
export async function getWorkOrderStatPage(
  params: StatisticApi.WorkOrderStatParams,
) {
  return requestClient.get<
    StatisticApi.PageBody<StatisticApi.WorkOrderStatRow>
  >(`${BASE}/WorkOrder/GetWorkOrderStatistic`, {
    params,
    responseReturn: 'body',
  });
}

/** 收益统计分页查询（返回原始 body，保留 total；原站为 GET） */
export async function getEarningPage(params: StatisticApi.EarningParams) {
  return requestClient.get<StatisticApi.PageBody<StatisticApi.EarningRow>>(
    `${BASE}/Earning/getEarning`,
    { params, responseReturn: 'body' },
  );
}

/** 减排统计分页查询（返回原始 body，保留 total；原站为 GET）
 *  granularity / startTime / endTime / district 为必填，缺省由后端抛 500，这里补默认值
 */
export async function getEmissionPage(params: StatisticApi.EmissionParams) {
  const now = new Date();
  const year = now.getFullYear();
  return requestClient.get<StatisticApi.PageBody<StatisticApi.EmissionRow>>(
    `${BASE}/EmissionReduction/getEmissionReduction`,
    {
      params: {
        granularity: 'month',
        startTime: `${year}-01-01`,
        endTime: `${year}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
        district: '',
        ...params,
      },
      responseReturn: 'body',
    },
  );
}
