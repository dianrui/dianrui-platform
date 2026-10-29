import { requestClient } from '#/api/request';

/**
 * 电站组串分析（/Analysis/StringInverterAnalysis）接口
 *
 * 单独成文件，避免与 analysis/index.ts 里组串健康度（异常组串派单页）的接口互相干扰：
 * 两个页面用的是不同接口，派单页走 getStringHealthList，本页走
 * v2/getPowerStationStringAnalysisList。
 */

/** 区域电站树节点（省 - 市 - 电站 三级，children 为空即电站） */
export interface StringAnalysisAreaNode {
  children?: null | StringAnalysisAreaNode[];
  count: number;
  id: string;
  parentuuid: string;
  path: string;
  pathDesc: string;
  regionname: string;
  uuid: string;
  [key: string]: any;
}

/** 区域电站树响应：total 为当前筛选条件下匹配的组串数量 */
export interface StringAnalysisAreaTreeBody {
  code: number;
  data: StringAnalysisAreaNode[];
  msg: string;
  success: boolean;
  total: number;
}

/** 单个组串明细行 */
export interface StringAnalysisStringRow {
  devName: string;
  id: string;
  maxModulePower: number;
  moduleQuantity: number;
  provincecitydistrict?: string;
  pvIndex: string;
  pvType: string;
  pvTypeDesc: string;
  serviceHours: number;
  siteName: string;
  siteUuid: string;
  sn: string;
  stringCapacity: number;
  stringHealthLevel: number;
  stringHealthLevelDesc: string;
  stringHealthScore: number;
  [key: string]: any;
}

/** 单个电站的明细 + 汇总（汇总字段不受 stringHealthLevelList 影响） */
export interface StringAnalysisDetailData {
  countEndTime?: string;
  countStartTime?: string;
  /** 可: 1 */
  differenceCapacity: number;
  differenceQuantity: number;
  /** 中: 2 */
  generalCapacity: number;
  generalQuantity: number;
  /** 无法处理型 */
  giveUpTreatmentCapacity: number;
  giveUpTreatmentQuantity: number;
  /** 良: 3 */
  goodCapacity: number;
  goodQuantity: number;
  installCapacity: number;
  list: StringAnalysisStringRow[];
  /** 优: 4 */
  niceCapacity: number;
  niceQuantity: number;
  noPowerGenerationCapacity: number;
  /** 差: 0（未发电） */
  noPowerGenerationQuantity: number;
  /** 正常运维型 */
  normalCapacity: number;
  normalQuantity: number;
  pageNumber: number;
  pageSize: number;
  serviceHoursAvg: number;
  serviceHoursMax: number;
  stringHealthBatchId?: string;
  totalCapacity: number;
  totalCount: number;
  totalPage: number;
  totalQuantity: number;
  /** 等待恢复型 */
  waitingForRecoveryCapacity: number;
  waitingForRecoveryQuantity: number;
  [key: string]: any;
}

export interface StringAnalysisDetailBody {
  code: number;
  data: StringAnalysisDetailData;
  msg: string;
  success: boolean;
  total: null | number;
}

/**
 * 左侧区域电站树
 * 原站：GET /PowerStation/power_station/v3/getAreaTreePowerStationList
 *
 * - `areaLevel=2` 返回省/市/电站三级
 * - `pvTypeList` 按运维可行性（NORMAL / WAITING_FOR_RECOVERY / GIVE_UP_TREATMENT）统计
 * - `stringHealthLevelList` 为空时节点 count 为异常组串数（差 + 未发电），
 *   传 4,3,2,1,0 时统计对应健康等级的组串数
 * - 顶层 `total` 即页面上的「异常组串数量」
 */
export async function getStringAnalysisAreaTree(params: {
  areaLevel?: number | string;
  pvTypeList?: string;
  stringHealthBatchId?: string;
  stringHealthLevelList?: string;
}) {
  return requestClient.get<StringAnalysisAreaTreeBody>(
    '/aofei-power-station/PowerStation/power_station/v3/getAreaTreePowerStationList',
    { params, responseReturn: 'body' },
  );
}

/**
 * 选中电站的组串明细与汇总
 * 原站：GET /PowerStation/string_management/v2/getPowerStationStringAnalysisList
 *
 * `current` / `pageSize` / `siteUuid` / `stringHealthBatchId` / `stringHealthLevelList`
 * 均需传值，`stringHealthLevelList` 缺省会返回 500。
 *
 * `stringHealthLevelList` 是个复用参数：既可传健康等级（0~5），也可传运维可行性
 * （`NORMAL` / `WAITING_FOR_RECOVERY` / `GIVE_UP_TREATMENT`）。两者混传时按「与」过滤，
 * 例如 `WAITING_FOR_RECOVERY` 只返回等待恢复型组串，`NORMAL,4` 只返回正常运维型里的「优」。
 * 汇总字段（`totalQuantity`、`normalQuantity` 等）不受该参数影响，始终是整个电站的口径。
 */
export async function getStringAnalysisDetail(params: {
  current: number;
  pageSize: number;
  siteUuid: string;
  stringHealthBatchId?: string;
  stringHealthLevelList?: string;
}) {
  return requestClient.get<StringAnalysisDetailBody>(
    '/aofei-power-station/PowerStation/string_management/v2/getPowerStationStringAnalysisList',
    { params, responseReturn: 'body' },
  );
}
