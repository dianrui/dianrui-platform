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

  /** 发电量统计行（按小时统计） */
  export interface PowerGenerationRow {
    powerstationname: string;
    /** 统计日期 yyyy-MM-dd */
    date: string;
    /** 0-23 时发电量，下标即小时 */
    hours: number[];
    /** 总发电量(kWh) */
    totalGeneration: number;
    [key: string]: any;
  }

  /** 发电量分页/筛选参数 */
  export interface PowerGenerationParams {
    current: number;
    pageSize: number;
    powerstationname?: string[] | string;
    /** 日期区间，格式随 unit 变化 */
    date?: [string, string] | string;
    /** 统计单位：日 / 月 / 年 */
    unit?: 'day' | 'month' | 'year';
  }

  /** 发电曲线 */
  export interface CurveData {
    days: string[];
    series: Array<{ name: string; data: number[] }>;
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

/** 发电量统计分页查询（返回原始 body，保留 total） */
export async function getPowerGenerationPage(
  params: StatisticApi.PowerGenerationParams,
) {
  return requestClient.post<StatisticApi.PageBody<StatisticApi.PowerGenerationRow>>(
    `${BASE}/PowerGeneration/page`,
    params,
    { responseReturn: 'body' },
  );
}

/** 发电曲线（响应 data 自动解包） */
export async function getCurve(siteNames: string[]) {
  return requestClient.post<StatisticApi.CurveData>(
    `${BASE}/PowerGeneration/curve`,
    { siteNames },
  );
}

/** 告警统计分页查询（返回原始 body，保留 total） */
export async function getAlarmStatPage(params: StatisticApi.AlarmStatParams) {
  return requestClient.post<StatisticApi.PageBody<StatisticApi.AlarmStatRow>>(
    `${BASE}/Alarm/GetAlarmInfo`,
    params,
    { responseReturn: 'body' },
  );
}

/** 工单统计分页查询（返回原始 body，保留 total） */
export async function getWorkOrderStatPage(
  params: StatisticApi.WorkOrderStatParams,
) {
  return requestClient.post<
    StatisticApi.PageBody<StatisticApi.WorkOrderStatRow>
  >(`${BASE}/WorkOrder/GetWorkOrderStatistic`, params, {
    responseReturn: 'body',
  });
}

/** 收益统计分页查询（返回原始 body，保留 total） */
export async function getEarningPage(params: StatisticApi.EarningParams) {
  return requestClient.post<StatisticApi.PageBody<StatisticApi.EarningRow>>(
    `${BASE}/Earning/getEarning`,
    params,
    { responseReturn: 'body' },
  );
}

/** 减排统计分页查询（返回原始 body，保留 total） */
export async function getEmissionPage(params: StatisticApi.EmissionParams) {
  return requestClient.post<StatisticApi.PageBody<StatisticApi.EmissionRow>>(
    `${BASE}/EmissionReduction/getEmissionReduction`,
    params,
    { responseReturn: 'body' },
  );
}
