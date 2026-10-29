/**
 * 账龄统计页数据适配层
 *
 * 真实接口：/api/aofei-energy-benefits/energyBenefits/aging_statistics/*
 * （GET page、GET queryById/{id}、POST update / updateBatch / updateInvoice /
 *  updateBatchInvoice / delete / exportAgingExcel）
 *
 * 接口字段（settlementOrganizationName / powerStationName / statisticsMonth /
 * status / invoiceState / accountsReceivable / accountsPaid / accountsPayment /
 * aging / lastUpdateDatetime / invoiceTime）与页面模型不同，统一在此映射。
 */
import {
  agingStatisticsDelete,
  agingStatisticsExportAgingExcel,
  agingStatisticsPage,
  agingStatisticsQueryById,
  agingStatisticsUpdate,
  agingStatisticsUpdateBatch,
  agingStatisticsUpdateBatchInvoice,
  agingStatisticsUpdateInvoice,
  bankTradeExportBankTradeExcel,
  bankTradeInsert,
  bankTradeListQuery,
  billingSelectSite,
  chargingSelectAllSettlementOrgan,
  exportInvoiceExcel,
  exportInvoiceInsert,
  exportInvoiceListQuery,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

/** 缴费状态：原站枚举 <-> 页面文案 */
const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PaidUp: '已缴清',
  PartialPayment: '未缴清',
  UnpaidFee: '未缴费',
};

const PAYMENT_STATUS_VALUE: Record<string, string> = {
  已缴清: 'PaidUp',
  未缴清: 'PartialPayment',
  未缴费: 'UnpaidFee',
};

/** 开票状态：原站枚举 <-> 页面文案 */
const INVOICE_STATE_LABEL: Record<string, string> = {
  already: '已开票',
  not_yet: '未开票',
};

const INVOICE_STATE_VALUE: Record<string, string> = {
  已开票: 'already',
  未开票: 'not_yet',
};

export interface AgingQuery {
  /** 统计月份范围：开始月的 1 号 */
  beginTime?: string;
  current?: number;
  /** 统计月份范围：结束月的月末 */
  endTime?: string;
  pageSize?: number;
  powerStationUuid?: string;
  settlementOrganizationUuid?: string;
  /** PaidUp / PartialPayment / UnpaidFee，空表示全部 */
  status?: string;
}

export interface AgingRow {
  /** 账龄天数（原站 aging 形如 “27天”） */
  agingDays: number;
  id: string;
  invoiceStatus: string;
  invoiceTime: string;
  lastUpdate: string;
  /** 统计月份 YYYY-MM */
  month: string;
  organization: string;
  paid: string;
  paymentStatus: string;
  pending: string;
  receivable: string;
  /** 原站整行，更新时回传，避免丢失后端字段 */
  raw: Record<string, any>;
  station: string;
  uuid: string;
}

export interface AgingPageResult {
  items: AgingRow[];
  total: number;
}

function toNumber(value: any): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** 金额展示：0 显示 0，其余保留两位（与源站表格一致） */
function formatAmount(value: any): string {
  const num = toNumber(value);
  if (num === 0) return '0';
  return (Math.round(num * 100) / 100).toFixed(2);
}

/** “27天” -> 27；“-”/null -> 0 */
function parseAgingDays(value: any): number {
  if (value === null || value === undefined) return 0;
  const matched = String(value).match(/\d+/);
  return matched ? Number(matched[0]) : 0;
}

/** 接口行 -> 页面行 */
export function mapAgingRow(raw: any): AgingRow {
  const receivable = toNumber(raw?.accountsReceivable);
  const paid = toNumber(raw?.accountsPaid);
  const statisticsMonth = String(raw?.statisticsMonth ?? '');
  return {
    agingDays: parseAgingDays(raw?.aging),
    id: String(raw?.id ?? ''),
    invoiceStatus:
      INVOICE_STATE_LABEL[raw?.invoiceState] ?? raw?.invoiceState ?? '未开票',
    invoiceTime: raw?.invoiceTime
      ? String(raw.invoiceTime).slice(0, 10)
      : '-',
    lastUpdate: raw?.lastUpdateDatetime ?? '-',
    month: statisticsMonth ? statisticsMonth.slice(0, 7) : '',
    organization: raw?.settlementOrganizationName ?? '-',
    paid: formatAmount(paid),
    paymentStatus:
      PAYMENT_STATUS_LABEL[raw?.status] ?? raw?.status ?? '未缴费',
    pending: formatAmount(
      raw?.accountsPayment === null || raw?.accountsPayment === undefined
        ? Math.max(receivable - paid, 0)
        : raw.accountsPayment,
    ),
    raw: raw ?? {},
    receivable: formatAmount(receivable),
    station: raw?.powerStationName ?? '-',
    uuid: raw?.uuid ?? '',
  };
}

/** 分页查询账龄（查询条件全部走服务端） */
export async function queryAgingPage(
  params: AgingQuery = {},
): Promise<AgingPageResult> {
  return fetchPage<AgingRow>(
    agingStatisticsPage,
    {
      beginTime: params.beginTime,
      current: params.current ?? 1,
      endTime: params.endTime,
      pageSize: params.pageSize ?? 10,
      powerStationUuid: params.powerStationUuid,
      settlementOrganizationUuid: params.settlementOrganizationUuid,
      status: params.status,
    },
    mapAgingRow,
  );
}

/** 按 ID 查询账龄详情 */
export async function queryAgingDetail(id: string) {
  const data = await agingStatisticsQueryById(id);
  return data ? mapAgingRow(data) : null;
}

/** 单条更新：已缴账款 + 开票状态/时间（与源站一致，回传整行） */
export async function updateAging(
  row: AgingRow,
  patch: {
    accountsPaid: number;
    invoiceState: string;
    invoiceTime?: null | string;
  },
) {
  const payload: Record<string, any> = { ...row.raw };
  payload.id = row.raw?.id ?? row.id;
  payload.accountsPaid = toNumber(patch.accountsPaid);
  payload.invoiceState = patch.invoiceState;
  payload.invoiceTime = patch.invoiceTime || null;
  // 源站更新时会剔除这两个只读字段
  delete payload.accountsReceivable;
  delete payload.powerStationName;
  return agingStatisticsUpdate(payload);
}

/** 批量更新：逐条回传 id + 已缴账款 + 开票状态/时间 */
export async function batchUpdateAging(
  ids: string[],
  patch: {
    accountsPaid: number;
    invoiceState: string;
    invoiceTime?: null | string;
  },
) {
  const payload = ids.map((id) => ({
    accountsPaid: toNumber(patch.accountsPaid),
    id,
    invoiceState: patch.invoiceState,
    invoiceTime: patch.invoiceTime || null,
  }));
  return agingStatisticsUpdateBatch(payload);
}

/** 仅更新开票信息（单条） */
export async function updateAgingInvoice(
  id: string,
  patch: { invoiceState: string; invoiceTime?: null | string },
) {
  return agingStatisticsUpdateInvoice({
    id,
    invoiceState: patch.invoiceState,
    invoiceTime: patch.invoiceTime || null,
  });
}

/** 仅更新开票信息（批量） */
export async function batchUpdateAgingInvoice(
  ids: string[],
  patch: { invoiceState: string; invoiceTime?: null | string },
) {
  return agingStatisticsUpdateBatchInvoice(
    ids.map((id) => ({
      id,
      invoiceState: patch.invoiceState,
      invoiceTime: patch.invoiceTime || null,
    })),
  );
}

/** 删除账龄记录 */
export async function deleteAging(ids: string[]) {
  return agingStatisticsDelete({ idList: ids });
}

/** 下载 Blob（导出接口统一走这里，优先使用响应头里的文件名） */
async function downloadBlob(response: any, fallbackName: string) {
  const data = response?.data ?? response;
  const blob: Blob = data instanceof Blob ? data : new Blob([data as any]);
  if (blob.type.includes('json')) {
    const text = await blob.text();
    let msg = '导出失败';
    try {
      msg = JSON.parse(text)?.msg ?? msg;
    } catch {
      // 非 JSON 时保留默认提示
    }
    throw new Error(msg);
  }
  let filename = fallbackName;
  const disposition = String(response?.headers?.['content-disposition'] ?? '');
  const matched = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  if (matched?.[1]) {
    try {
      filename = decodeURIComponent(matched[1]);
    } catch {
      filename = matched[1];
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function timestamp() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

/** 导出账龄 Excel（POST Blob） */
export async function exportAgingExcel(params: AgingQuery = {}) {
  const body = {
    beginTime: params.beginTime,
    endTime: params.endTime,
    powerStationUuid: params.powerStationUuid,
    settlementOrganizationUuid: params.settlementOrganizationUuid,
    status: params.status,
  };
  const response = await agingStatisticsExportAgingExcel(body, undefined, {
    responseReturn: 'raw',
    responseType: 'blob',
  });
  return downloadBlob(response, `账龄统计-${timestamp()}.xlsx`);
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

/* -------------------------------------------------------------------------- */
/* 银行流水 / 收票（源站账龄统计下的附属能力，接口与映射在此备好）                 */
/* -------------------------------------------------------------------------- */

/** 银行流水列表（POST 查询，需自行取整包拿 total） */
export async function queryBankTrades(params: Record<string, any> = {}) {
  const envelope: any = await bankTradeListQuery(
    { current: params.current ?? 1, pageSize: params.pageSize ?? 10 },
    undefined,
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return { items: rows, total: Number(envelope?.total ?? rows.length ?? 0) };
}

export async function insertBankTrade(data: Record<string, any>) {
  return bankTradeInsert(data);
}

export async function exportBankTrades(params: Record<string, any> = {}) {
  const response = await bankTradeExportBankTradeExcel(params, undefined, {
    responseReturn: 'raw',
    responseType: 'blob',
  });
  return downloadBlob(response, `银行流水-${timestamp()}.xlsx`);
}

/** 收票列表（POST 查询，需自行取整包拿 total） */
export async function queryExportInvoices(params: Record<string, any> = {}) {
  const envelope: any = await exportInvoiceListQuery(
    { current: params.current ?? 1, pageSize: params.pageSize ?? 10 },
    undefined,
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return { items: rows, total: Number(envelope?.total ?? rows.length ?? 0) };
}

export async function insertExportInvoice(data: Record<string, any>) {
  return exportInvoiceInsert(data);
}

export async function exportInvoices(params: Record<string, any> = {}) {
  const response = await exportInvoiceExcel(params, undefined, {
    responseReturn: 'raw',
    responseType: 'blob',
  });
  return downloadBlob(response, `收票-${timestamp()}.xlsx`);
}

/** 页面文案 -> 接口枚举（供页面提交时使用） */
export function toInvoiceState(label: string) {
  return INVOICE_STATE_VALUE[label] ?? label;
}

export function toPaymentStatus(label: string) {
  return PAYMENT_STATUS_VALUE[label] ?? label;
}

export { formatAmount, parseAgingDays, toNumber };
