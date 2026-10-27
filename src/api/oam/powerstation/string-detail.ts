import { requestClient } from '#/api/request';

/**
 * 组串信息 API，路径与 public.aofeine.com 原站保持一致
 */

const BASE = '/aofei-power-station/PowerStation/StringDetail';

export namespace StringDetailApi {
  /** 列表行 */
  export interface StringDetailRow {
    id: string;
    sn: string;
    deviceName: string;
    siteName: string;
    pvIndex: string;
    pvType: string;
    moduleQuantity: number;
    maxModulePower: number;
    stringCapacity: number;
    moduleOpenCircuitVoltage: number;
    moduleShortCircuitCurrent: number;
    optimalModuleOperatingVoltage: number;
    optimalModuleOperatingCurrent: number;
    coefficient: number;
    remark: string;
    [key: string]: any;
  }

  /** 分页参数 */
  export interface PageParams {
    current: number;
    deviceName?: string;
    pageSize: number;
    siteName?: string;
    sn?: string;
  }

  /** 分页响应（原始 envelope） */
  export interface PageBody {
    code: number;
    data: StringDetailRow[];
    msg: string;
    success: boolean;
    total: number;
  }
}

/** 分页查询组串信息列表（返回原始 body，保留 total） */
export async function getStringDetailPage(
  params: StringDetailApi.PageParams,
) {
  return requestClient.post<StringDetailApi.PageBody>(
    `${BASE}/v2/getStringDetailList`,
    params,
    { responseReturn: 'body' },
  );
}

/** 组串详情 */
export async function getStringDetail(id: string) {
  return requestClient.get<StringDetailApi.StringDetailRow>(
    `${BASE}/getStringDetail`,
    { params: { id } },
  );
}

/** 更新组串信息 */
export async function updateStringDetail(
  data: Partial<StringDetailApi.StringDetailRow> & { id: string },
) {
  return requestClient.post<StringDetailApi.StringDetailRow>(
    `${BASE}/updateStringDetail`,
    data,
  );
}

/** 删除组串 */
export async function deleteStringDetail(id: string) {
  return requestClient.post<unknown>(`${BASE}/v2/deleteStringDetail/${id}`, {});
}
