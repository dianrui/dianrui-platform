/**
 * 上网电价真实接口适配
 *
 * GET  /api/aofei-system-setting/onlinePrice/selectOnlineprice
 * POST /api/aofei-system-setting/onlinePrice/deleteOnlineprice/{id}
 * GET  /api/aofei-system-setting/onlinePrice/getAllProvince
 */
import {
  onlinePriceDeleteOnlineprice,
  onlinePriceGetAllProvince,
  onlinePriceSelectOnlineprice,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

function text(value: any): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function dash(value: any): string {
  const t = text(value);
  return t === '' ? '-' : t;
}

/** 接口行 -> 页面行 */
export function mapOnlinePrice(raw: any) {
  const price = raw?.onlineprice ?? raw?.price;
  return {
    id: String(raw?.id ?? `${raw?.province}-${price}`),
    price:
      price === null || price === undefined || price === ''
        ? '-'
        : Number(price).toFixed(4),
    province: dash(raw?.province),
    updateTime: dash(raw?.changeddate ?? raw?.updatedate ?? raw?.createTime),
  };
}

/** 分页查询上网电价 */
export async function queryOnlinePricePage(params: Record<string, any>) {
  const query: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  if (params.province) query.province = params.province;
  return fetchPage(onlinePriceSelectOnlineprice, query, mapOnlinePrice);
}

/** 省份下拉 */
export async function loadProvinces(): Promise<Array<{ label: string; value: string }>> {
  try {
    const data: any = await onlinePriceGetAllProvince();
    const rows: any[] = Array.isArray(data) ? data : [];
    return rows
      .map((row) => ({
        label: text(row?.province ?? row?.name ?? row),
        value: text(row?.province ?? row?.name ?? row),
      }))
      .filter((item) => item.label);
  } catch {
    return [];
  }
}

/** 删除上网电价 */
export async function deleteOnlinePrice(id: string) {
  return onlinePriceDeleteOnlineprice(id, {});
}
