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
    /** dayMppt/site/page 原始达成率（PR） */
    achievementRate?: string;
    /** dayMppt/site/page 原始清洗标记 */
    cleaned?: boolean;
    /** dayMppt/site/page 原始日期 */
    date?: string;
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

  /** 清洗分析-单站 AI 清洗报告 */
  export interface CleaningSiteConclusion {
    bill: number;
    cleanBill: number;
    cleanDateEnd: string;
    cleanDateStart: string;
    cleanDesc: string;
    cleanEnergy: number;
    cleanServiceHours: number;
    cost: number;
    energy: number;
    profitBill: number;
    profitEnergy: number;
    remark: string;
    roi: number;
    serviceHours: number;
    [key: string]: any;
  }

  export interface CleaningSiteReport {
    conclusion: CleaningSiteConclusion;
    date: string;
    diagnosisDetails: string;
    generalDiagnosticOutline: string;
    response: any;
    review: string;
    [key: string]: any;
  }

  /** 清洗分析-地区 AI 清洗报告 */
  export interface CleaningRegionItem {
    bill: number;
    capacity: number;
    cleanBill: number;
    cleanDateEnd: string;
    cleanDateStart: string;
    cleanDesc: string;
    cleanEnergy: number;
    cleanServiceHours: number;
    cost: number;
    energy: number;
    profitBill: number;
    profitEnergy: number;
    roi: number;
    serviceHours: number;
    siteId: number;
    siteName: string;
    [key: string]: any;
  }

  export interface CleaningRegionReport {
    bill: number;
    capacity: number;
    city: null | string;
    cleanBill: number;
    cleanEnergy: number;
    cleanServiceHours: number;
    cost: number;
    date: string;
    energy: number;
    generalDiagnosticOutline: string;
    items: CleaningRegionItem[];
    profitBill: number;
    profitEnergy: number;
    province: string;
    roi: number;
    serviceHours: number;
    [key: string]: any;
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

  /** 清洗分析-单站组串污染度（dayMppt/pv/detail） */
  export interface CleaningPvStringItem {
    achievementRate: string;
    cleanType: string;
    cleanTypeDesc: string;
    id: string;
    pvIndex: string;
    pollute: number;
    stringPolluteLevel?: number | string;
    [key: string]: any;
  }

  export interface CleaningPvGroup {
    itemList: CleaningPvStringItem[];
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

  /**
   * 组串健康度行
   * 原站接口：GET /PowerStation/string_management/v2/getPowerStationStringAnalysisList
   * - stringHealthLevel：4 优 / 3 良 / 2 中 / 1 可 / 0 差（数值，不是中文）
   * - stringCapacity / maxModulePower 单位是 W，不是 kW
   */
  export interface StringHealthRow {
    devName: string;
    id?: string;
    maxModulePower: number;
    moduleQuantity: number;
    provincecitydistrict?: string;
    pvIndex: string;
    pvType?: string;
    pvTypeDesc?: string;
    serviceHours: number;
    siteName: string;
    siteUuid?: string;
    sn?: string;
    stringCapacity: number;
    stringHealthLevel: number;
    stringHealthLevelDesc?: string;
    stringHealthScore: number;
    [key: string]: any;
  }

  /** 组串健康度批次（id "0" 表示最新批次） */
  export interface StringHealthBatch {
    countEndTime: string;
    countStartTime: string;
    id: string;
    [key: string]: any;
  }

  /** 组串健康度汇总（接口固定返回全量等级汇总，不受 stringHealthLevelList 影响） */
  export interface StringHealthOverview {
    countEndTime?: string;
    countStartTime?: string;
    differenceCapacity: number;
    differenceQuantity: number;
    generalCapacity: number;
    generalQuantity: number;
    goodCapacity: number;
    goodQuantity: number;
    niceCapacity: number;
    niceQuantity: number;
    noPowerGenerationCapacity: number;
    noPowerGenerationQuantity: number;
    stringHealthBatchId?: string;
    totalCapacity: number;
    totalQuantity: number;
  }

  /** 组串健康度查询参数 */
  export interface StringHealthParams {
    current: number;
    pageSize: number;
    siteUuid: string;
    /** 批次 id，最新批次为 "0" */
    stringHealthBatchId?: string;
    /**
     * 逗号分隔的健康等级数值，如 "4,3,2,1,0"
     * 必传：缺省时后端返回 500
     */
    stringHealthLevelList: string;
  }

  /** 组串健康度分页响应（原始 envelope，total 在顶层） */
  export interface StringHealthPageBody {
    code: number;
    data: StringHealthOverview & {
      list: StringHealthRow[];
      pageNumber: number;
      pageSize: number;
      totalCount: number;
      totalPage: number;
      [key: string]: any;
    };
    msg: string;
    success: boolean;
    total: number;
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
    mustCount?: number;
    parentuuid: string;
    path: string;
    pathDesc: string;
    regionname: string;
    suggestCleaned?: string;
    suggestCount?: number;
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

/** 区域分析分页查询（返回原始 body，保留 total）
 *  原站该接口是 GET + query（POST 会 405）
 */
export async function getAreaPage(params: AnalysisApi.PageParams) {
  return requestClient.get<AnalysisApi.PageBody<AnalysisApi.AreaRow>>(
    '/aofei-power-station/PowerStation/health/area/page',
    { params, responseReturn: 'body' },
  );
}

/** 清洗分析左侧地区-电站树
 *  原站：GET /dayMppt/getAreaSiteTree?endDate=YYYY-MM-DD
 *  节点上的 mustCount / suggestCount 由后端按 endDate 统计，可能全为 0，
 *  建议清洗数量以 getCleaningRecommendations 返回的清单为准。
 */
export async function getAreaSiteTree(params?: { endDate?: string }) {
  return requestClient.get<AnalysisApi.AreaSiteNode[]>(
    '/aofei-power-station/dayMppt/getAreaSiteTree',
    { params },
  );
}

/** 清洗分析-建议清洗电站清单（key=siteUuid，value='建议清洗'，非 envelope） */
export async function getCleaningRecommendations(params?: { date?: string }) {
  const body = await requestClient.get<
    Record<string, string> | { data: Record<string, string> }
  >('/aofei-weather/ai/getRecommendationsGroup', {
    params,
    responseReturn: 'body',
  });
  if (body && typeof body === 'object' && 'data' in body) {
    return (body.data ?? {}) as Record<string, string>;
  }
  return (body ?? {}) as Record<string, string>;
}

/** 清洗分析-地区 AI 清洗报告（综合诊断概要 + 清洗建议列表） */
export async function getCleaningRegionReport(params: {
  city?: string;
  date?: string;
  province: string;
}) {
  return requestClient.get<AnalysisApi.CleaningRegionReport>(
    '/aofei-weather/ai/getReport/region',
    { params, responseReturn: 'body' },
  );
}

/** 清洗分析-单站 AI 清洗报告（结论、诊断详情、综合评述） */
export async function getCleaningSiteReport(params: {
  date?: string;
  siteUuid: string;
}) {
  return requestClient.get<AnalysisApi.CleaningSiteReport>(
    '/aofei-weather/ai/getReport',
    { params, responseReturn: 'body' },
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

/** 清洗分析-单个电站逐日趋势（原站实际使用的接口）
 *  GET /dayMppt/site/page?siteUuid&startDate&endDate&current&pageSize
 *  current / pageSize 为必填，缺省会返回 code=-1「参数有误」。
 *  返回行字段为 date / cleaned / achievementRate / pollute / energyKwh 等。
 */
export async function getCleaningDailyPage(params: {
  current?: number;
  endDate: string;
  pageSize?: number;
  siteUuid: string;
  startDate: string;
}) {
  return requestClient.get<AnalysisApi.PageBody<AnalysisApi.CleaningDailyRow>>(
    '/aofei-power-station/dayMppt/site/page',
    {
      params: { current: 1, pageSize: 9999, ...params },
      responseReturn: 'body',
    },
  );
}

/** getSetting 的 month 是 java.time.LocalDate，必须传 yyyy-MM-dd，
 *  只传 yyyy-MM 会被后端判为「参数有误」。
 */
function toSettingMonth(month?: string) {
  if (!month) {
    return undefined;
  }
  const text = String(month).trim();
  return /^\d{4}-\d{2}$/.test(text) ? `${text}-01` : text;
}

/** 清洗分析-度电单价/清洗成本配置 */
export async function getCleaningSetting(params: {
  month?: string;
  siteUuid: string;
}) {
  return requestClient.get<AnalysisApi.CleaningSetting | null>(
    '/aofei-power-station/powerStationPollute/getSetting',
    {
      params: {
        siteUuid: params.siteUuid,
        ...(params.month ? { month: toSettingMonth(params.month) } : {}),
      },
    },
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

/** 清洗分析-组串污染度（返回原始 body，保留 total）
 *  原站「组串」页签使用 dayMppt/pv/detail，按逆变器分组。
 */
export async function getCleaningPvDetail(params: {
  endDate: string;
  siteUuid: string;
  startDate: string;
}) {
  return requestClient.get<AnalysisApi.PageBody<AnalysisApi.CleaningPvGroup>>(
    '/aofei-power-station/dayMppt/pv/detail',
    { params, responseReturn: 'body' },
  );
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

/** 异常组串分析分页查询（返回原始 body，保留 total；原站为 GET，POST 会 405） */
export async function getUnusualStringPage(params: AnalysisApi.PageParams) {
  return requestClient.get<
    AnalysisApi.PageBody<AnalysisApi.UnusualStringRow>
  >('/aofei-diagnostic-analysis/PowerStationAnalysis/v2/getUnusualString', {
    params,
    responseReturn: 'body',
  });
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

/**
 * 组串健康度批次列表
 * 原站：GET /PowerStation/string_management/getStringHealthBatchList
 * 返回 [{ id: "0", countStartTime, countEndTime }, ...]，id "0" 为最新批次
 */
export async function getStringHealthBatchList() {
  return requestClient.get<AnalysisApi.StringHealthBatch[]>(
    '/aofei-power-station/PowerStation/string_management/getStringHealthBatchList',
  );
}

/**
 * 组串健康度分页查询（返回原始 body，保留 total）
 * 原站：GET /PowerStation/string_management/getStringHealthList
 *
 * 该接口一次返回两部分数据：
 * - data 顶层的 nice/good/general/difference/noPowerGeneration 汇总（总览卡片用，
 *   不受 stringHealthLevelList 筛选影响）
 * - data.list 按 stringHealthLevelList 筛选后的分页明细（表格用），total 在顶层
 *
 * 注意：这里原来打的是 POST /aofei-diagnostic-analysis/StringAnalysis/stringHealth/page，
 * 后端诊断分析服务没有该路由（网关转发后返回 404 "No message available"），
 * 组串健康度数据实际在 power-station 服务的 string_management 下。
 */
export async function getStringHealthPage(
  params: AnalysisApi.StringHealthParams,
) {
  return requestClient.get<AnalysisApi.StringHealthPageBody>(
    '/aofei-power-station/PowerStation/string_management/getStringHealthList',
    { params, responseReturn: 'body' },
  );
}

/** 逆变器分析图表数据（envelope 由 requestClient 默认解包，直接返回 data）
 *  原站契约：GET ?sn=<设备SN>&time=yyyy-MM-dd（POST 会 405，缺 time 会报“时间类型不能为空”）
 */
export async function getInverterChart(params?: {
  sn?: string;
  time?: string;
}) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return requestClient.get<AnalysisApi.InverterChart>(
    '/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPower',
    { params: { sn: '', time: today, ...params } },
  );
}
