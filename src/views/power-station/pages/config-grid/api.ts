/**
 * 购电方信息（并网点）数据适配层
 *
 * 真实接口（营帐平台 /api/aofei-energy-benefits/gridConnection）：
 * - 查询：selectGridConnection（current / pageSize / siteUuid）
 * - 新增：insertGridConnection、更新：updateGridConnection（body，字段用原站小写命名）
 * - 删除：deleteGridConnection/{id}
 * - 售电方名称预填：getOrganizaionName/{siteuuid}
 *
 * 原站字段：id / sitename / siteuuid / electricitysales / electricitybuyer /
 *           electricitybuyercompanycode / electricitybuyercompany / powerplantsn /
 *           powerusersn / taxrate
 */
import {
  gridConnectionDeleteGridConnection,
  gridConnectionGetOrganizaionName,
  gridConnectionInsertGridConnection,
  gridConnectionSelectGridConnection,
  gridConnectionUpdateGridConnection,
  powerStationPage,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export interface GridConnectionRow {
  /** 购电方公司编码 */
  buyerCompanyCode: string;
  /** 购电方公司名称 */
  buyerCompanyName: string;
  /** 购电方名称 */
  buyerName: string;
  id: string;
  /** 用电户编号 */
  meterNo: string;
  /** 电厂编号 */
  plantCode: string;
  /** 售电方名称 */
  sellerName: string;
  /** 电站 uuid（提交时写 siteuuid） */
  siteUuid: string;
  /** 电站名称 */
  station: string;
  /** 税率（%），源站为纯文本输入 */
  taxRate: string;
}

export interface GridQuery {
  current: number;
  pageSize: number;
  /** 电站 uuid */
  siteUuid?: string;
}

function text(value: any): string {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value).trim();
}

/** 税率：13.0 -> "13"，空值保持空串（列表显示「-」） */
function normalizeTaxRate(value: any): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const num = Number(value);
  return Number.isFinite(num) ? String(num) : text(value);
}

/** 接口行 -> 页面行模型 */
export function mapGrid(raw: any): GridConnectionRow {
  return {
    buyerCompanyCode: text(raw?.electricitybuyercompanycode),
    buyerCompanyName: text(raw?.electricitybuyercompany),
    buyerName: text(raw?.electricitybuyer),
    id: String(raw?.id ?? ''),
    meterNo: text(raw?.powerusersn),
    plantCode: text(raw?.powerplantsn),
    sellerName: text(raw?.electricitysales),
    siteUuid: text(raw?.siteuuid ?? raw?.siteUuid),
    station: text(raw?.sitename ?? raw?.siteName),
    taxRate: normalizeTaxRate(raw?.taxrate),
  };
}

/** 页面模型 -> 接口提交体 */
export function toGridPayload(row: Partial<GridConnectionRow>) {
  const taxRate = text(row.taxRate);
  return {
    electricitybuyer: text(row.buyerName),
    electricitybuyercompany: text(row.buyerCompanyName),
    electricitybuyercompanycode: text(row.buyerCompanyCode),
    electricitysales: text(row.sellerName),
    powerplantsn: text(row.plantCode),
    powerusersn: text(row.meterNo),
    siteuuid: text(row.siteUuid),
    taxrate: taxRate === '' ? null : Number(taxRate),
  };
}

/** 分页查询购电方信息 */
export async function queryGridConnections(
  params: GridQuery,
): Promise<{ items: GridConnectionRow[]; total: number }> {
  const query: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  if (params.siteUuid) {
    query.siteUuid = params.siteUuid;
  }
  return fetchPage<GridConnectionRow>(
    gridConnectionSelectGridConnection,
    query,
    mapGrid,
  );
}

/** 一次取回全部购电方信息（导出用） */
export async function queryAllGridConnections(siteUuid?: string) {
  return queryGridConnections({ current: 1, pageSize: 1000, siteUuid });
}

/** 新增购电方信息 */
export async function createGridConnection(row: Partial<GridConnectionRow>) {
  return gridConnectionInsertGridConnection(toGridPayload(row), {}, {});
}

/** 更新购电方信息 */
export async function updateGridConnection(
  id: string,
  row: Partial<GridConnectionRow>,
) {
  return gridConnectionUpdateGridConnection(
    { ...toGridPayload(row), id },
    {},
    {},
  );
}

/** 删除购电方信息 */
export async function deleteGridConnection(id: string) {
  return gridConnectionDeleteGridConnection(id, {}, {}, {});
}

/** 售电方名称（登录机构）预填 */
export async function fetchSellerName(siteUuid: string): Promise<string> {
  if (!siteUuid) {
    return '';
  }
  const data: any = await gridConnectionGetOrganizaionName(siteUuid, {}, {});
  return typeof data === 'string' ? data : text(data?.name);
}

/** 电站下拉选项（取电站分页接口的全量数据） */
export async function fetchStationOptions(): Promise<
  Array<{ label: string; value: string }>
> {
  const envelope: any = await powerStationPage(
    { current: 1, pageSize: 1000 },
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return rows
    .map((raw) => ({
      label: text(raw?.name),
      value: text(raw?.uuid),
    }))
    .filter((item) => item.value && item.label);
}
