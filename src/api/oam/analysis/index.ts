import { requestClient } from '#/api/request';

/**
 * 诊断分析 API，路径与 public.aofeine.com 原站保持一致
 */

export namespace AnalysisApi {
  /** 区域分析行 */
  export interface AreaRow {
    month: string;
    siteName: string;
    provincecitydistrict: string;
    areaHour: number;
    installcapacity: number;
    powerGeneration: number;
    fullLoadHour: number;
    exceptionPowerGeneration: number;
    lastCleanDate: string;
    finalHealth: number;
    DoYouRecommendCleaning: string;
    [key: string]: any;
  }

  /** 电站清洗分析行 */
  export interface CleaningRow {
    countEndTime: string;
    id: string;
    installcapacity: number;
    lastCleanTime: string;
    lossEnergyTotal: number;
    lossIncomeTotal: number;
    pollute: number;
    priceEnergy: number;
    priceTotalClean: number;
    provincecitydistrict: string;
    recommendCleaning: boolean;
    siteName: string;
    siteUuid: string;
    suggestCleaned: string;
    [key: string]: any;
  }

  /** 清洗分析汇总卡 */
  export interface CleaningSummary {
    installCapacity: number;
    lossEnergyTotal: number;
    pollute: number;
    recommendedCount: number;
  }

  /** 清洗分析-逐日数据 */
  export interface CleaningDailyRow {
    countEndTime: string;
    dateCleaned: boolean;
    energyKwh: number;
    id: string;
    installcapacity: number;
    lastCleanTime: string;
    lossEnergy: number;
    lossEnergyTotal: number;
    lossIncome: number;
    lossIncomeTotal: number;
    pollute: number;
    priceEnergy: number;
    priceTotalClean: number;
    siteName: string;
    siteUuid: string;
    suggestCleaned: string;
    [key: string]: any;
  }

  /** 清洗分析-价格配置 */
  export interface CleaningSetting {
    installCapacity: number;
    lossEnergy: number;
    lossEnergyTotal: number;
    month: string;
    priceEnergy: number;
    priceTotalClean: number;
    siteUuid: string;
  }

  /** 清洗分析-组串污染度分组 */
  export interface CleaningStringGroup {
    itemList: Array<{
      id: string;
      pollute: number;
      pvIndex: string;
      stringHealthScore: number;
      stringPolluteLevel: number;
    }>;
    name: string;
    sn: string;
  }

  /** 异常组串分析行 */
  export interface UnusualStringRow {
    siteName: string;
    area: string;
    stringName: string;
    fullServiceHours: number;
    diff: number;
    devName?: string;
    firstSeen?: string;
    lastSeen?: string;
    broken?: number;
    shade?: number;
    voltageAbnormal?: number;
    diodeFault?: number;
    lowEfficiency?: number;
    lowEfficiencyShade?: number;
    workAbnormal?: number;
  }

  /** 电站组串分析行 */
  export interface StringAnalysisRow {
    siteName: string;
    installcapacity: number;
    stringCapacity: number;
    stringQuantity: number;
    maxFullServiceHours: number;
    avgFullServiceHours: number;
    abnormalStringQuantity: number;
  }

  /** 组串健康度行 */
  export interface StringHealthRow {
    siteName: string;
    devName: string;
    pvIndex: string;
    stringHealthLevel: string;
    stringHealthScore: number;
    serviceHours: number;
    stringCapacity: number;
    moduleQuantity: number;
    maxModulePower: number;
  }

  /** 逆变器分析图表数据 */
  export interface InverterChart {
    time: string[];
    theoreticalPower: number[];
    actualPower: number[];
    powerRatio: number[];
    stringCurrentDispersion: number[];
    transferEfficiency: number[];
  }

  /** 区域-电站树节点（清洗分析左侧地区树） */
  export interface AreaSiteNode {
    children?: AreaSiteNode[] | null;
    count: number;
    id: string;
    parentuuid: string;
    path: string;
    pathDesc: string;
    regionname: string;
    suggestCleaned?: string;
    uuid: string;
    [key: string]: any;
  }

  /** 分页参数 */
  export interface PageParams {
    current?: number;
    pageSize?: number;
    devName?: string;
    month?: string;
    siteName?: string;
    siteUuid?: string;
    startTime?: string;
    endTime?: string;
    regionName?: string;
    keyword?: string;
    date?: string;
    stringHealthLevel?: string;
    area?: string;
    areaLevel?: string;
    dateRange?: string[];
    unit?: string;
    [key: string]: any;
  }

  /** 分页响应（原始 envelope） */
  export interface PageBody<Row> {
    code: number;
    data: Row[];
    msg: string;
    success: boolean;
    total: number;
  }
}

/** 区域分析分页查询（返回原始 body，保留 total） */
export async function getAreaPage(params: AnalysisApi.PageParams) {
  return requestClient.post<AnalysisApi.PageBody<AnalysisApi.AreaRow>>(
    '/aofei-power-station/PowerStation/health/area/page',
    params,
    { responseReturn: 'body' },
  );
}

/** 清洗分析左侧地区-电站树 */
export async function getAreaSiteTree() {
  return requestClient.get<AnalysisApi.AreaSiteNode[]>(
    '/aofei-power-station/powerStationPollute/getAreaSiteTree',
  );
}

/** 清洗分析-地区汇总（装机容量、损失电量、平均污染度） */
export async function getCleaningSummary(params?: {
  keyword?: string;
  date?: string;
  regionName?: string;
}) {
  return requestClient.get<AnalysisApi.CleaningSummary>(
    '/aofei-power-station/powerStationPollute/count',
    { params },
  );
}

/** 清洗分析-地区/电站列表分页（返回原始 body，保留 total） */
export async function getCleaningAreaPage(params: AnalysisApi.PageParams) {
  return requestClient.get<AnalysisApi.PageBody<AnalysisApi.CleaningRow>>(
    '/aofei-power-station/powerStationPollute/page/area',
    { params, responseReturn: 'body' },
  );
}

/** 清洗分析-单个电站逐日数据（返回原始 body，保留 total） */
export async function getCleaningSitePage(params: AnalysisApi.PageParams) {
  return requestClient.get<AnalysisApi.PageBody<AnalysisApi.CleaningDailyRow>>(
    '/aofei-power-station/powerStationPollute/page/site',
    { params, responseReturn: 'body' },
  );
}

/** 清洗分析-度电单价/清洗成本配置 */
export async function getCleaningSetting(params: {
  month?: string;
  siteUuid: string;
}) {
  return requestClient.get<AnalysisApi.CleaningSetting | null>(
    '/aofei-power-station/powerStationPollute/getSetting',
    { params },
  );
}

/** 清洗分析-保存度电单价/清洗成本 */
export async function updateCleaningSetting(data: {
  itemList: Array<{
    priceEnergy: number;
    priceTotalClean: number;
    siteUuid: string;
  }>;
  month: string;
}) {
  return requestClient.post('/aofei-power-station/powerStationPollute/updateSetting', data);
}

/** 清洗分析-组串污染度（返回原始 body，保留 total） */
export async function getCleaningStringPage(params: AnalysisApi.PageParams) {
  return requestClient.get<
    AnalysisApi.PageBody<AnalysisApi.CleaningStringGroup>
  >('/aofei-power-station/powerStationPollute/page/site/string', {
    params,
    responseReturn: 'body',
  });
}

/** 清洗分析-导出 Excel 列表 */
export async function downloadCleaningExcel(params?: {
  regionName?: string;
  suggestOnly?: string;
}) {
  return requestClient.get<Blob>(
    '/aofei-power-station/powerStationPollute/download/excel',
    {
      params,
      responseReturn: 'body',
      responseType: 'blob',
    },
  );
}

/** 异常组串分析分页查询（返回原始 body，保留 total） */
export async function getUnusualStringPage(params: AnalysisApi.PageParams) {
  return requestClient.post<
    AnalysisApi.PageBody<AnalysisApi.UnusualStringRow>
  >(
    '/aofei-diagnostic-analysis/PowerStationAnalysis/v2/getUnusualString',
    params,
    { responseReturn: 'body' },
  );
}

/** 电站组串分析分页查询（返回原始 body，保留 total） */
export async function getStringAnalysisPage(params: AnalysisApi.PageParams) {
  return requestClient.post<
    AnalysisApi.PageBody<AnalysisApi.StringAnalysisRow>
  >(
    '/aofei-power-station/PowerStation/string_management/v2/getPowerStationStringAnalysisList',
    params,
    { responseReturn: 'body' },
  );
}

/** 组串健康度分页查询（返回原始 body，保留 total） */
export async function getStringHealthPage(params: AnalysisApi.PageParams) {
  return requestClient.post<
    AnalysisApi.PageBody<AnalysisApi.StringHealthRow>
  >(
    '/aofei-diagnostic-analysis/StringAnalysis/stringHealth/page',
    params,
    { responseReturn: 'body' },
  );
}

/** 逆变器分析图表数据（envelope 由 requestClient 默认解包，直接返回 data） */
export async function getInverterChart() {
  return requestClient.post<AnalysisApi.InverterChart>(
    '/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPower',
    {},
  );
}
