/**
 * 上网电量结算统计（并网结算单）页数据适配层
 *
 * 真实接口（/api/aofei-energy-benefits/gridConnectionStatement）：
 * - 查询：GET  selectGridConnectionStatement（current/pageSize/settlementuuid/siteuuid/month/status/province）
 * - 生成：GET  generateGridConnectionStatement（按电站 + 月份带出电量与电费）
 * - 计算：GET  calculateElectricityCharge（按电站 + 合计电量重算电费）
 * - 新建：POST SaveGridConnectionStatement
 * - 更新：POST updateGridConnectionStatement
 * - 删除：POST deleteGridConnectionStatement/{id}
 * - 确认：POST confirmedStatus/{id}
 * - 批量确认：POST updateBatchConfirmedStatus（{ idList }）
 *
 * 接口字段（sitename / statisticstime / electricitysum / supplyelectricitysum /
 * electricitycharge / aftertaxelectricitycharge / multiplyingpower /
 * currentperiodenergy / priorperiodenergy / powerplantsn / electricitybuyer /
 * electricitysales / note / status）与页面模型不同，统一在此映射。
 */
import {
  billingSelectSite,
  chargingSelectAllSettlementOrgan,
  gridConnectionStatementCalculateElectricityCharge,
  gridConnectionStatementConfirmedStatus,
  gridConnectionStatementDeleteGridConnectionStatement,
  gridConnectionStatementGenerateGridConnectionStatement,
  gridConnectionStatementSaveGridConnectionStatement,
  gridConnectionStatementSelectGridConnectionStatement,
  gridConnectionStatementUpdateBatchConfirmedStatus,
  gridConnectionStatementUpdateGridConnectionStatement,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export type OngridStatus = '已确认' | '未确认';

export interface OngridQuery {
  current?: number;
  /** YYYY-MM */
  month?: string;
  pageSize?: number;
  province?: string;
  settlementuuid?: string;
  siteuuid?: string;
  /** confirmed / unconfirmed */
  status?: string;
}

export interface OngridRow {
  buyerName: string;
  currentReading: number;
  diffRatio: number;
  id: string;
  /** 统计月份，格式 YYYY-MM */
  month: string;
  netFee: number;
  plantCode: string;
  previousReading: number;
  province: string;
  /** 原站整行，更新时回传 */
  raw: Record<string, any>;
  /** 综合倍率 */
  ratio: number;
  remark: string;
  sellerName: string;
  settlementOrg: string;
  /** 电站 uuid，更新/计算时使用 */
  siteUuid: string;
  station: string;
  status: OngridStatus | string;
  supplyEnergy: number;
  totalEnergy: number;
  totalFee: number;
}

/** 差异比例 =（合计电量 - 供电电量）/ 合计电量 */
export function computeDiffRatio(totalEnergy: number, supplyEnergy: number) {
  const total = Number(totalEnergy) || 0;
  const supply = Number(supplyEnergy) || 0;
  if (total <= 0) return 0;
  return Number((((total - supply) / total) * 100).toFixed(2));
}

function toNumber(value: any): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** 接口行 -> 页面行 */
export function mapOngridRow(raw: any): OngridRow {
  const totalEnergy = toNumber(raw?.electricitysum);
  const supplyEnergy = toNumber(raw?.supplyelectricitysum);
  return {
    buyerName: raw?.electricitybuyer ?? '',
    currentReading: toNumber(raw?.currentperiodenergy),
    diffRatio:
      raw?.electricitysumratio === null || raw?.electricitysumratio === undefined
        ? computeDiffRatio(totalEnergy, supplyEnergy)
        : toNumber(raw.electricitysumratio),
    id: String(raw?.id ?? ''),
    month: String(raw?.statisticstime ?? '').slice(0, 7),
    netFee: toNumber(raw?.aftertaxelectricitycharge),
    plantCode: raw?.powerplantsn ?? '',
    previousReading: toNumber(raw?.priorperiodenergy),
    province: raw?.province ?? '',
    raw: raw ?? {},
    ratio: toNumber(raw?.multiplyingpower),
    remark: raw?.note ?? '',
    sellerName: raw?.electricitysales ?? '',
    settlementOrg: raw?.settlementOrganizationName ?? '',
    siteUuid: raw?.siteuuid ?? '',
    station: raw?.sitename ?? '-',
    status: raw?.status === 'confirmed' ? '已确认' : '未确认',
    supplyEnergy,
    totalEnergy,
    totalFee: toNumber(raw?.electricitycharge),
  };
}

/** 分页查询并网结算单（查询条件走服务端） */
export async function queryOngridPage(params: OngridQuery = {}) {
  return fetchPage<OngridRow>(
    gridConnectionStatementSelectGridConnectionStatement,
    {
      current: params.current ?? 1,
      month: params.month,
      pageSize: params.pageSize ?? 10,
      province: params.province,
      settlementuuid: params.settlementuuid,
      siteuuid: params.siteuuid,
      status: params.status,
    },
    mapOngridRow,
  );
}

/** 新建时按电站 + 月份生成结算单草稿（带出电量与电费） */
export async function generateOngridStatement(params: {
  siteuuid: string;
  statisticstime: string;
}): Promise<
  { message: string; ok: false } | { ok: true; row: OngridRow } | null
> {
  const envelope: any =
    await gridConnectionStatementGenerateGridConnectionStatement(params, {
      responseReturn: 'body',
    });
  const data = envelope?.data;
  if (typeof data === 'number') {
    return { message: envelope?.msg ?? '该月份无法生成结算单', ok: false };
  }
  if (!data) return null;
  return { ok: true, row: mapOngridRow(data) };
}

/** 按合计电量重算电费 */
export async function calculateElectricityCharge(params: {
  electricitysum: number;
  siteuuid: string;
}) {
  const data = await gridConnectionStatementCalculateElectricityCharge(params);
  return {
    netFee: toNumber(data?.aftertaxelectricitycharge),
    totalFee: toNumber(data?.electricitycharge),
  };
}

/** 新建并网结算单 */
export async function saveOngridStatement(payload: Record<string, any>) {
  return gridConnectionStatementSaveGridConnectionStatement(payload);
}

/** 更新并网结算单：回传整行 + 编辑后的字段 */
export async function updateOngridStatement(
  row: OngridRow,
  patch: Record<string, any>,
) {
  const payload: Record<string, any> = { ...row.raw, ...patch };
  payload.id = row.raw?.id ?? row.id;
  return gridConnectionStatementUpdateGridConnectionStatement(payload);
}

/** 删除并网结算单 */
export async function deleteOngridStatement(row: OngridRow) {
  const id = row.raw?.id ?? row.id;
  return gridConnectionStatementDeleteGridConnectionStatement(id, { id });
}

/** 确认单条 */
export async function confirmOngridStatement(row: OngridRow) {
  const id = row.raw?.id ?? row.id;
  return gridConnectionStatementConfirmedStatus(id, { id });
}

/** 批量确认 */
export async function batchConfirmOngridStatement(ids: string[]) {
  return gridConnectionStatementUpdateBatchConfirmedStatus({ idList: ids });
}

/** 结算组织下拉（uuid 作为查询条件） */
export async function querySettlementOrganizations() {
  const data = await chargingSelectAllSettlementOrgan();
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows.map((item) => ({
    label: item?.name ?? '',
    value: item?.organUuid ?? '',
  }));
}

/** 电站下拉（uuid 作为查询条件） */
export async function querySiteOptions() {
  const data = await billingSelectSite();
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows.map((item) => ({
    label: item?.siteName ?? '',
    value: item?.siteUuid ?? '',
  }));
}

export { toNumber };
