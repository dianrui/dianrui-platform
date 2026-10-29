/**
 * 真实接口分页辅助
 *
 * 营帐接口的统一响应为 { code, success, msg, total, data }，
 * requestClient 默认只返回 data；需要 total 时用 responseReturn: 'body' 取整包。
 */
export interface PageEnvelope<T = any> {
  code: number;
  data: T;
  msg: string;
  success: boolean;
  total: null | number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
}

/**
 * 调用分页接口并返回 { items, total }
 *
 * @param fetcher 生成的接口函数，如 powerStationPage
 * @param params  查询参数（current / pageSize / 业务筛选字段）
 * @param mapper  行映射函数，把原站字段映射成页面行模型
 */
export async function fetchPage<T = any>(
  fetcher: (params?: any, config?: any) => Promise<any>,
  params: Record<string, any> = {},
  mapper?: (raw: any) => T,
): Promise<PageResult<T>> {
  const envelope: PageEnvelope<any[]> = await fetcher(params, {
    responseReturn: 'body',
  });
  const rows = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    items: mapper ? rows.map(mapper) : (rows as T[]),
    total: Number(envelope?.total ?? rows.length ?? 0),
  };
}

/** 判断接口返回是否成功（部分写接口只返回 success） */
export function isOk(result: any) {
  return result?.code === 200 || result?.success === true || result === true;
}
