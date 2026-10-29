import { requestClient } from '#/api/request';

/**
 * 运维目标报表 / 运维目标看板 API。
 *
 * 路径与 gfgj.aofeine.com（光伏运维平台）原站保持一致：
 *   /aofei-power-station/powerStationProductionPlanning/...
 */

const BASE = '/aofei-power-station/powerStationProductionPlanning';

export namespace ObjectiveApi {
  /** 运维经理（负责人） */
  export interface ResponsiblePerson {
    avatar: string;
    fullName: string;
    id: string;
    phone?: string;
    uuid: string;
  }

  /** 报表行（与原站 pageTarget 字段一致） */
  export interface TargetRow {
    chargeperson: string;
    [key: string]: any;
  }

  /** 报表查询参数 */
  export interface TargetQuery {
    chargeperson?: string;
    current?: number;
    pageSize?: number;
    siteName?: string;
    /** 统计年份，原站仅 2026 年有目标数据 */
    year?: number | string;
  }

  /** 月度明细 */
  export interface StatisticMonth {
    energyKwh: number;
    energyKwhTarget: number;
    month: string;
    progress: number;
    serviceHours: number;
    serviceHoursTarget: number;
  }

  /** 电站节点 */
  export interface StatisticStation {
    chargeperson: string;
    energyKwh: number;
    energyKwhLastYear?: number;
    energyKwhTarget: number;
    factorList?: Array<{ exceptionFactorDesc?: string; remark?: string }>;
    installcapacity: number;
    items: StatisticMonth[];
    lastYearItems?: any[];
    numOfMonthsOnline: string;
    phone?: string;
    progress: number;
    province: string;
    samePeriodLastYear: number;
    serviceHours: number;
    serviceHoursTarget: number;
    siteName: string;
    siteUuid: string;
    workStatisticList?: Array<{
      processing: number | string;
      unstarted: number | string;
      workOrderType: string;
      workOrderTypeDesc: string;
    }>;
  }

  /** 省份节点 */
  export interface StatisticProvince {
    energyKwh: number;
    energyKwhLastYear?: number;
    energyKwhTarget: number;
    installcapacity: number;
    items: StatisticStation[];
    progress: number;
    province: string;
    serviceHours: number;
    serviceHoursTarget: number;
    siteCount: string;
  }

  /** 看板整体数据 */
  export interface StatisticOverview {
    avatar?: string;
    chargeperson: string;
    energyKwh: number;
    energyKwhTarget: number;
    installcapacity: number;
    items: StatisticProvince[];
    phone?: string;
    progress: number;
    serviceHours: number;
    serviceHoursTarget: number;
    siteCount: string;
  }
}

/** 运维经理（负责人）列表 */
export async function getObjectivePersons() {
  return requestClient.get<ObjectiveApi.ResponsiblePerson[]>(
    `${BASE}/list/responsiblePerson`,
    { params: { filtered: true } },
  );
}

/** 运维目标报表分页查询（保留 total） */
export async function getObjectiveTargetPage(params: ObjectiveApi.TargetQuery) {
  return requestClient.get<{
    code: number;
    data: ObjectiveApi.TargetRow[];
    msg: string;
    success: boolean;
    total: number;
  }>(`${BASE}/pageTarget`, {
    params: {
      current: 1,
      pageSize: 9999,
      ...params,
    },
    responseReturn: 'body',
  });
}

/** 运维目标看板数据 */
export async function getObjectiveStatistic(params: {
  chargeperson?: string;
  siteName?: string;
  year?: number | string;
}) {
  return requestClient.get<ObjectiveApi.StatisticOverview[]>(
    `${BASE}/operationManager/statistic`,
    { params },
  );
}

/** 保存看板「情况说明」 */
export async function saveObjectiveException(params: {
  remark: string;
  siteUuid: string;
}) {
  return requestClient.post(`${BASE}/exception/save`, params);
}
