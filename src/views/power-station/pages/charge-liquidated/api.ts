/**
 * 违约金管理页数据适配层
 *
 * 真实接口（/api/aofei-energy-benefits）：
 * - 列表：GET  energyBenefits/liquidated/listQuery
 * - 编辑：POST energyBenefits/liquidated/update
 * - 归零：POST energyBenefits/liquidated/update_clearLiquidated/{id}
 * - 生成：POST energyBenefits/liquidated/insert
 * - 设置：GET  energyBenefits/liquidatedSetting/listQuery
 *          POST energyBenefits/liquidatedSetting/update_list
 *
 * 接口字段（siteName / electricityBillName / accountsPayment / liquidatedTime /
 * dayRate / isLiquidated / status / damages）与页面模型不同，统一在此映射。
 */
import {
  billingListQuery,
  billingSelectSite,
  chargingSelectAllSettlementOrgan,
  liquidatedInsert,
  liquidatedListQuery,
  liquidatedSettingListQuery,
  liquidatedSettingUpdateList,
  liquidatedUpdate,
  liquidatedUpdateClearLiquidated,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export type PaymentStatus = '未缴清' | '未缴费' | '已缴清';
export type YesNo = '否' | '是';

/** 缴费状态：原站枚举 <-> 页面文案 */
const PAYMENT_STATUS_LABEL: Record<string, PaymentStatus> = {
  PaidUp: '已缴清',
  PartialPayment: '未缴清',
  UnpaidFee: '未缴费',
};

const PAYMENT_STATUS_VALUE: Record<string, string> = {
  已缴清: 'PaidUp',
  未缴清: 'PartialPayment',
  未缴费: 'UnpaidFee',
};

/** 是否违约：原站枚举 <-> 页面文案 */
const LIQUIDATED_LABEL: Record<string, YesNo> = {
  Liquidated: '是',
  normal: '否',
};

const LIQUIDATED_VALUE: Record<string, string> = {
  是: 'Liquidated',
  否: 'normal',
};

export interface LiquidatedQuery {
  current?: number;
  /** 账单名称（模糊查询） */
  electricityBillName?: string;
  /** Liquidated / normal */
  isLiquidated?: string;
  pageSize?: number;
  settlementOrganizationUuid?: string;
}

export interface LiquidatedRow {
  /** 违约金（元） */
  amount: number;
  billName: string;
  /** 违约日利率，百分数（0.05 表示 0.05%/天） */
  dailyRate: number;
  days: number;
  id: string;
  isLiquidated: YesNo;
  organization: string;
  paymentStatus: PaymentStatus | string;
  /** 待缴金额（元） */
  pending: number;
  /** 原站整行，更新时回传 */
  raw: Record<string, any>;
  startDate: string;
  station: string;
}

/** 违约金设置：按电站维护缴费期限与违约日利率 */
export interface StationRule {
  dayRate: number;
  id: string;
  /** 缴费期限（天） */
  paymentPeriod: number;
  raw: Record<string, any>;
  station: string;
}

export interface StationBillOption {
  agingId: string;
  billUuid: string;
  label: string;
  pending: number;
}

function toNumber(value: any): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** 接口行 -> 页面行 */
export function mapLiquidatedRow(raw: any): LiquidatedRow {
  const isLiquidated =
    LIQUIDATED_LABEL[raw?.isLiquidated] ??
    (raw?.isLiquidated === '是' || raw?.isLiquidated === '否'
      ? raw.isLiquidated
      : '否');
  return {
    amount: toNumber(raw?.damages),
    billName: raw?.electricityBillName ?? '-',
    dailyRate: toNumber(raw?.dayRate),
    days: toNumber(raw?.days),
    id: String(raw?.id ?? ''),
    isLiquidated,
    organization: raw?.settlementOrganizationName ?? '-',
    paymentStatus:
      PAYMENT_STATUS_LABEL[raw?.status] ?? raw?.status ?? '未缴费',
    pending: toNumber(raw?.accountsPayment),
    raw: raw ?? {},
    startDate: raw?.liquidatedTime
      ? String(raw.liquidatedTime).slice(0, 10)
      : '',
    station: raw?.siteName ?? '-',
  };
}

/** 分页查询违约金（查询条件走服务端） */
export async function queryLiquidatedPage(
  params: LiquidatedQuery = {},
) {
  return fetchPage<LiquidatedRow>(
    liquidatedListQuery,
    {
      current: params.current ?? 1,
      electricityBillName: params.electricityBillName,
      isLiquidated: params.isLiquidated,
      pageSize: params.pageSize ?? 10,
      settlementOrganizationUuid: params.settlementOrganizationUuid,
    },
    mapLiquidatedRow,
  );
}

/** 编辑违约金：回传整行 + 编辑后的违约开始日期 / 日利率 */
export async function updateLiquidated(
  row: LiquidatedRow,
  patch: {
    dailyRate: number;
    isLiquidated: YesNo;
    paymentStatus: string;
    startDate: string;
  },
) {
  const payload: Record<string, any> = { ...row.raw };
  payload.id = row.raw?.id ?? row.id;
  payload.dayRate = toNumber(patch.dailyRate);
  payload.liquidatedTime = patch.startDate || null;
  payload.isLiquidated = LIQUIDATED_VALUE[patch.isLiquidated] ?? patch.isLiquidated;
  payload.status = PAYMENT_STATUS_VALUE[patch.paymentStatus] ?? patch.paymentStatus;
  return liquidatedUpdate(payload);
}

/** 违约金归零（源站行操作「归零」） */
export async function clearLiquidated(row: LiquidatedRow) {
  return liquidatedUpdateClearLiquidated(row.raw?.id ?? row.id, {
    id: row.raw?.id ?? row.id,
  });
}

/** 生成违约金：账单 + 违约开始日期 + 日利率 */
export async function insertLiquidated(payload: {
  agingId: string;
  dayRate: number;
  electricityBillUuid: string;
  liquidatedTime: string;
}) {
  return liquidatedInsert({
    agingId: payload.agingId,
    dayRate: toNumber(payload.dayRate),
    electricityBillUuid: payload.electricityBillUuid,
    liquidatedTime: payload.liquidatedTime,
  });
}

/** 违约金设置分页 */
export async function queryLiquidatedSettings(params: {
  current?: number;
  pageSize?: number;
} = {}) {
  return fetchPage<StationRule>(
    liquidatedSettingListQuery,
    {
      current: params.current ?? 1,
      pageSize: params.pageSize ?? 10,
    },
    (raw: any) => ({
      dayRate: toNumber(raw?.dayRate),
      id: String(raw?.id ?? ''),
      paymentPeriod: toNumber(raw?.paymentPeriod),
      raw: raw ?? {},
      station: raw?.siteName ?? '-',
    }),
  );
}

/** 全量违约金设置（用于按电站带出默认日利率） */
export async function queryAllLiquidatedSettings() {
  const { items } = await queryLiquidatedSettings({ current: 1, pageSize: 500 });
  return items;
}

/** 保存违约金设置（接口接收数组，单条编辑也按数组提交） */
export async function saveLiquidatedSetting(
  rule: StationRule,
  patch: { dayRate: number; paymentPeriod: number },
) {
  const payload: Record<string, any> = { ...rule.raw };
  payload.id = rule.raw?.id ?? rule.id;
  payload.paymentPeriod = toNumber(patch.paymentPeriod);
  payload.dayRate = toNumber(patch.dayRate);
  return liquidatedSettingUpdateList([payload]);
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

/** 电站下拉（uuid 用于查询账单） */
export async function querySiteOptions() {
  const data = await billingSelectSite();
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows.map((item) => ({
    label: item?.siteName ?? '',
    value: item?.siteUuid ?? '',
  }));
}

/** 电站下可生成违约金的账单（含 agingId 与 billUuid） */
export async function queryStationBills(
  siteUuid: string,
): Promise<StationBillOption[]> {
  const envelope: any = await billingListQuery(
    siteUuid,
    { current: 1, pageSize: 200 },
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return rows.map((item) => ({
    agingId: String(item?.agingId ?? ''),
    billUuid: item?.billUuid ?? '',
    label: item?.billShowName ?? item?.billRealName ?? '-',
    pending: toNumber(item?.accountsPayment),
  }));
}

export { PAYMENT_STATUS_VALUE, toNumber };
