import { requestClient } from '#/api/request';

/**
 * 电站管理 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-power-station/PowerStation/power_station';

export namespace StationApi {
  /** 异常类型字典项（abnormal_type） */
  export interface AbnormalType {
    code: string;
    desc: string;
    id?: string;
  }

  /** 电站情况说明（siteExceptionFactor） */
  export interface ExceptionFactor {
    exceptionFactor: string;
    exceptionFactorDesc: string;
    id?: string;
    remark: string;
    siteUuid: string;
  }

  /** 电站分类选项 */
  export interface StationCategory {
    id: string;
    name: string;
    uuid: string;
  }

  /** 列表行 */
  export interface StationRow {
    address: string;
    builddate: string;
    chargeperson: string;
    /** 业主名 */
    contactOwner?: string;
    /** 业主电话 */
    contactPhone?: string;
    gridsupplypointvoltage: string;
    id: string;
    installcapacity: number;
    investmentTotal: number;
    latitude?: number | string;
    longitude?: number | string;
    name: string;
    phone: string;
    /** 电站类别 uuid */
    powerstationcategory?: string;
    /** 电站类别名称 */
    powerStationCategoryName?: string;
    powergenerationmode: string;
    powerstationtype: string;
    provincecitydistrict: string;
    /** 能源公司（结算组织） */
    settlementorganizationname?: string;
    siteno: string;
    uuid: string;
    [key: string]: any;
  }

  /** 分页参数 */
  export interface PageParams {
    chargeperson?: string;
    current: number;
    name?: string;
    pageSize: number;
    provincecitydistrict?: string;
  }

  /** 分页响应（原始 envelope） */
  export interface PageBody {
    code: number;
    data: StationRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 新增/更新电站（主体） */
  export interface StationPayload {
    address?: string;
    builddate?: string;
    chargeperson?: string;
    contactOwner?: string;
    contactPhone?: string;
    gridsupplypointvoltage?: string;
    installcapacity?: number;
    investmentTotal?: number;
    latitude?: number | string;
    longitude?: number | string;
    name: string;
    phone?: string;
    powerstationcategory?: string;
    powergenerationmode?: string;
    powerstationtype?: string;
    provincecitydistrict?: string;
    settlementorganizationname?: string;
    uuid?: string;
  }
}

/**
 * 分页查询电站列表（返回原始 body，保留 total）
 *
 * 原站 power_station/page 只接受 GET（POST 返回 405 Method Not Allowed），
 * 查询条件走 query：current/pageSize/name/provincecitydistrict/chargeperson
 */
export async function getStationPage(params: StationApi.PageParams) {
  return requestClient.get<StationApi.PageBody>(`${BASE}/page`, {
    params,
    responseReturn: 'body',
  });
}

/** 电站详情 */
export async function getStationDetail(id: string) {
  return requestClient.get<StationApi.StationRow>(
    `${BASE}/selectById/${id}`,
  );
}

/** 电站类别选项（uuid -> 名称） */
export async function getStationCategories() {
  return requestClient.get<StationApi.StationCategory[]>(
    `${BASE}/powerstationcategory`,
  );
}

/** 新增电站 */
export async function addStation(data: StationApi.StationPayload) {
  return requestClient.post<any>(`${BASE}/Add`, data, {
    responseReturn: 'body',
  });
}

/** 更新电站 */
export async function updateStation(data: StationApi.StationPayload) {
  return requestClient.post<any>(`${BASE}/update`, data, {
    responseReturn: 'body',
  });
}

/** 删除电站 */
export async function deleteStation(id: string) {
  return requestClient.post<any>(
    `${BASE}/deleteById/${id}`,
    {},
    { responseReturn: 'body' },
  );
}

/** 同步电站下设备名称与SN号 */
export async function syncStationDeviceSn(data: { siteUuid: string }) {
  return requestClient.post<any>(
    '/aofei-power-station/PowerStation/huawei_device/syncDeviceSn',
    data,
    { responseReturn: 'body' },
  );
}

const EXCEPTION_BASE = '/aofei-power-station/siteExceptionFactor';

/**
 * 电站「情况说明」列表
 *
 * 原站路径为 `/siteExceptionFactor/list/{siteUuid}`（路径参数，不是 query）。
 */
export async function getSiteExceptionFactors(siteUuid: string) {
  return requestClient.get<StationApi.ExceptionFactor[]>(
    `${EXCEPTION_BASE}/list/${siteUuid}`,
  );
}

/** 保存电站「情况说明」，items 只提交有内容的行 */
export async function saveSiteExceptionFactors(data: {
  items: StationApi.ExceptionFactor[];
  siteUuid: string;
}) {
  return requestClient.post<any>(`${EXCEPTION_BASE}/save`, data, {
    responseReturn: 'body',
  });
}

/** 异常类型字典（污染 / 故障 / 纠纷） */
export async function getAbnormalTypes() {
  const res = await requestClient.get<{ valueList: StationApi.AbnormalType[] }>(
    '/aofei-system/system/dict/getKey/abnormal_type',
  );
  return res?.valueList ?? [];
}
