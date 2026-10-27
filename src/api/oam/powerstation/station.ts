import { requestClient } from '#/api/request';

/**
 * 电站管理 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-power-station/PowerStation/power_station';

export namespace StationApi {
  /** 列表行 */
  export interface StationRow {
    address: string;
    builddate: string;
    chargeperson: string;
    gridsupplypointvoltage: string;
    id: string;
    installcapacity: number;
    investmentTotal: number;
    name: string;
    phone: string;
    powergenerationmode: string;
    powerstationtype: string;
    provincecitydistrict: string;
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
    gridsupplypointvoltage?: string;
    installcapacity?: number;
    investmentTotal?: number;
    name: string;
    phone?: string;
    powergenerationmode?: string;
    powerstationtype?: string;
    provincecitydistrict?: string;
    uuid?: string;
  }
}

/** 分页查询电站列表（返回原始 body，保留 total） */
export async function getStationPage(params: StationApi.PageParams) {
  return requestClient.post<StationApi.PageBody>(`${BASE}/page`, params, {
    responseReturn: 'body',
  });
}

/** 电站详情 */
export async function getStationDetail(id: string) {
  return requestClient.get<StationApi.StationRow>(
    `${BASE}/selectById/${id}`,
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
