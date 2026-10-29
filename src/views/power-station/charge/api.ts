/**
 * 电费账单 / 用电量确认单 数据适配层
 *
 * 真实接口：/api/aofei-energy-benefits/billing/*、/api/aofei-energy-benefits/energyConfirmation/*
 * 原站字段命名（billingName / statisticalTime / discountCharge* / monthOnGridEnergy …）
 * 与页面模型（station / month / tip / onGrid …）不同，这里统一做一层映射。
 */
import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';

import {
  billingBillPush,
  billingBillReSign,
  billingDeleteBillsById,
  billingEnergySaving,
  billingGenerateBills,
  billingGetBillsPdf,
  billingSelectBilling,
  billingSelectBillingById,
  billingSelectSite,
  billingSystemConfirmBill,
  chargingSelectAllSettlementOrgan,
  energyConfirmationCheckingEnergy,
  energyConfirmationDeleteEnergy,
  energyConfirmationGeneratingEnergy,
  energyConfirmationGetBillsPdf,
  energyConfirmationSelectEnergyById,
  energyConfirmationSelectEnergyConfirmation,
  energyConfirmationShowGaugeEnergy,
  energyConfirmationUpdateGaugeEnergy,
} from '#/api/charging';

import { downloadBlob } from './energy-pdf';

export type AlarmStatus = '正常' | '异常';
export type BillStatus = '待确认' | '已确认' | '已驳回';
export type EnergyStatus = '核对无误' | '等待核对';

export interface Bill {
  billStatus: string;
  confirmer: string;
  confirmTime: string;
  createTime: string;
  energyId: string;
  flat: number;
  id: string;
  month: string;
  organization: string;
  peak: number;
  rejectReason: string;
  siteUuid: string;
  station: string;
  status: BillStatus;
  timeout: '否' | '是';
  tip: number;
  total: number;
  valley: number;
}

export interface MeterRow {
  curr: string;
  direction: string;
  groupIndex?: number;
  id: string;
  meterName: string;
  meterNo: string;
  period: string;
  periodIndex?: number;
  prev: string;
  ratio: string;
}

export interface EnergyRecord {
  alarm: AlarmStatus;
  billSetId: string;
  checkedAt: string;
  checker: string;
  energyId: string;
  generatedAt: string;
  id: string;
  inverterGeneration: number;
  meters?: MeterRow[];
  monthValue: string;
  onGrid: number;
  organization: string;
  selfUse: number;
  siteUuid: string;
  station: string;
  status: EnergyStatus;
}

export interface Option {
  label: string;
  value: string;
}

export interface BillFilters {
  /** 结算组织 uuid */
  organization?: string;
  /** 电站 uuid */
  site?: string;
  /** 统计月份区间 */
  months?: [Dayjs, Dayjs] | null;
  status?: string;
  timeout?: string;
}

export interface EnergyFilters {
  alarm?: string;
  checkDate?: [Dayjs, Dayjs] | null;
  diff?: string;
  month?: [Dayjs, Dayjs] | null;
  organization?: string;
  station?: string;
  status?: string;
}

/** 原站账单状态枚举 <-> 页面文案 */
const BILL_STATUS_TO_LABEL: Record<string, BillStatus> = {
  A_ToBeConfirmed: '待确认',
  B_Unpaid: '已确认',
  C_HasPay: '已确认',
  D_Rejection: '已驳回',
};

const BILL_STATUS_TO_VALUE: Record<BillStatus, string> = {
  已确认: 'B_Unpaid',
  已驳回: 'D_Rejection',
  待确认: 'A_ToBeConfirmed',
};

/** 原站电量确认状态枚举 <-> 页面文案 */
const ENERGY_STATUS_TO_LABEL: Record<string, EnergyStatus> = {
  Await: '等待核对',
  Errorless: '核对无误',
};

const ENERGY_STATUS_TO_VALUE: Record<EnergyStatus, string> = {
  核对无误: 'Errorless',
  等待核对: 'Await',
};

/** 差异比例筛选项 -> 接口数值（原站下拉框使用数值枚举） */
const DIFF_FILTER_TO_VALUE: Record<string, number> = {
  '0%-3%': 0,
  '小于0%': 2,
  '大于3%': 3,
};

export function toNumber(value: any): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** 统一月份为 YYYY-MM（兼容 2026-09-01 / 2026年09月01日 …） */
export function normalizeMonth(value: any): string {
  if (!value) return '';
  const text = String(value);
  const matched = /(\d{4})\D{0,2}(\d{1,2})/.exec(text);
  if (!matched?.[1] || !matched[2]) return '';
  return `${matched[1]}-${String(matched[2]).padStart(2, '0')}`;
}

export function mapBillStatus(value: any): BillStatus {
  const raw = String(value ?? '');
  if (!raw) return '待确认';
  if (/reject/i.test(raw)) return '已驳回';
  if (/to\s*be/i.test(raw)) return '待确认';
  if (/confirm|unpaid|haspay/i.test(raw)) return '已确认';
  return BILL_STATUS_TO_LABEL[raw] ?? '待确认';
}

export function billStatusToValue(value: string): string {
  return BILL_STATUS_TO_VALUE[value as BillStatus] ?? '';
}

export function mapEnergyStatus(value: any): EnergyStatus {
  const raw = String(value ?? '');
  if (raw === 'Errorless' || /errorless|checked|已核对/i.test(raw)) {
    return '核对无误';
  }
  return ENERGY_STATUS_TO_LABEL[raw] ?? '等待核对';
}

export function energyStatusToValue(value: string): string {
  return ENERGY_STATUS_TO_VALUE[value as EnergyStatus] ?? '';
}

/** 合同约定 7 日确认是否已超时 */
function resolveTimeout(raw: any): '否' | '是' {
  const flag = raw?.hasStipulation7DayConfirmation;
  if (typeof flag === 'boolean') return flag ? '是' : '否';
  if (flag === 1 || flag === '1' || flag === 'true') return '是';
  if (flag === 0 || flag === '0' || flag === 'false') return '否';
  const created = raw?.createTime;
  if (created && dayjs(created).isValid()) {
    return dayjs(created).add(7, 'day').isBefore(dayjs()) ? '是' : '否';
  }
  return '否';
}

/** 接口行 -> 页面账单模型 */
export function mapBill(raw: any, organization = ''): Bill {
  const tip = raw?.discountChargeTip ?? raw?.electricityChargeTip;
  const peak = raw?.discountChargePeak ?? raw?.electricityChargePeak;
  const flat = raw?.discountChargeFlat ?? raw?.electricityChargeFlat;
  const valley = raw?.discountChargeValley ?? raw?.electricityChargeValley;
  const total =
    raw?.discountChargeSum ?? raw?.actualCharge ?? raw?.electricityCharge;
  return {
    billStatus: String(raw?.billStatus ?? ''),
    confirmer: raw?.customerconfirmername ?? '',
    confirmTime: raw?.confirmationtime ?? '',
    createTime: raw?.createTime ?? '',
    energyId: raw?.energyId ? String(raw.energyId) : '',
    flat: toNumber(flat),
    id: String(raw?.id ?? ''),
    month: normalizeMonth(raw?.statisticalTime),
    organization,
    peak: toNumber(peak),
    rejectReason: raw?.reasonsForRejection ?? '',
    siteUuid: raw?.siteUuid ?? '',
    station: raw?.billingName ?? raw?.siteName ?? '',
    status: mapBillStatus(raw?.billStatus),
    timeout: resolveTimeout(raw),
    tip: toNumber(tip),
    total:
      total === null || total === undefined
        ? Number(
            (
              toNumber(tip) +
              toNumber(peak) +
              toNumber(flat) +
              toNumber(valley)
            ).toFixed(2),
          )
        : toNumber(total),
    valley: toNumber(valley),
  };
}

/** 接口行 -> 页面电量确认单模型 */
export function mapEnergy(raw: any, organization = ''): EnergyRecord {
  return {
    alarm: Number(raw?.alarm) === 1 ? '异常' : '正常',
    billSetId: raw?.billSetId ? String(raw.billSetId) : '',
    checkedAt: raw?.checkTime ?? '',
    checker: raw?.checkUsername ?? '',
    energyId: raw?.id ? String(raw.id) : '',
    generatedAt: raw?.createTime ?? '',
    id: String(raw?.id ?? ''),
    inverterGeneration: toNumber(raw?.inverterEnergy),
    monthValue: normalizeMonth(raw?.statisticalTime),
    onGrid: toNumber(raw?.monthOnGridEnergy),
    organization,
    selfUse: toNumber(raw?.monthElectricityConsumption),
    siteUuid: raw?.siteUuid ?? '',
    station: raw?.siteName ?? raw?.name ?? '',
    status: mapEnergyStatus(raw?.checkStatus),
  };
}

/** 账单查询条件 -> 接口请求体 */
export function buildBillQuery(filters: BillFilters, current = 1, pageSize = 9) {
  const body: Record<string, any> = { current, pageSize };
  if (filters.organization) body.organUuid = filters.organization;
  if (filters.site) body.siteUuid = [filters.site];
  if (filters.months?.[0]) body.startTime = dayjs(filters.months[0]).format('YYYY-MM');
  if (filters.months?.[1]) body.endTime = dayjs(filters.months[1]).format('YYYY-MM');
  if (filters.status && filters.status !== '全部') {
    body.billingState = billStatusToValue(filters.status);
  }
  if (filters.timeout && filters.timeout !== '全部') {
    body.hasStipulation7DayConfirmation = filters.timeout === '是';
  }
  return body;
}

/** 电量查询条件 -> 接口请求体 */
export function buildEnergyQuery(
  filters: EnergyFilters,
  current = 1,
  pageSize = 9,
) {
  const body: Record<string, any> = { current, pageSize };
  if (filters.organization) body.organUuid = filters.organization;
  if (filters.station) body.siteUuid = [filters.station];
  if (filters.month?.[0]) body.startTime = dayjs(filters.month[0]).format('YYYY-MM');
  if (filters.month?.[1]) body.endTime = dayjs(filters.month[1]).format('YYYY-MM');
  if (filters.checkDate?.[0]) {
    body.checkStartTime = dayjs(filters.checkDate[0]).format('YYYY-MM-DD');
  }
  if (filters.checkDate?.[1]) {
    body.checkEndTime = dayjs(filters.checkDate[1]).format('YYYY-MM-DD');
  }
  if (filters.status && filters.status !== '全部') {
    body.checkStatus = energyStatusToValue(filters.status);
  }
  if (filters.alarm) body.alarm = filters.alarm === '异常' ? 1 : 0;
  if (filters.diff) body.diff = DIFF_FILTER_TO_VALUE[filters.diff] ?? '';
  return body;
}

/** 分页结果 */
export interface QueryResult<T> {
  items: T[];
  total: number;
}

/** 账单分页查询（POST 查询接口，需要整包 total） */
export async function queryBillPage(
  body: Record<string, any>,
  organization = '',
): Promise<QueryResult<Bill>> {
  const envelope: any = await billingSelectBilling(body, undefined, {
    responseReturn: 'body',
  });
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    items: rows.map((row) => mapBill(row, organization)),
    total: Number(envelope?.total ?? rows.length ?? 0),
  };
}

/** 电量确认单分页查询 */
export async function queryEnergyPage(
  body: Record<string, any>,
  organization = '',
): Promise<QueryResult<EnergyRecord>> {
  const envelope: any = await energyConfirmationSelectEnergyConfirmation(
    body,
    undefined,
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    items: rows.map((row) => mapEnergy(row, organization)),
    total: Number(envelope?.total ?? rows.length ?? 0),
  };
}

/** 账单详情 */
export async function getBillDetail(id: string) {
  return billingSelectBillingById(String(id));
}

/** 电量确认单详情 */
export async function getEnergyDetail(id: string) {
  return energyConfirmationSelectEnergyById(String(id));
}

/** 按 id 查询账单行（详情页补全金额，真实接口没有 id 精确查询） */
export async function findBillRow(
  id: string,
  month: string,
  organization = '',
) {
  const envelope: any = await billingSelectBilling(
    { current: 1, endTime: month, pageSize: 200, startTime: month },
    undefined,
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  const matched = rows.find((row) => String(row?.id) === String(id));
  return matched ? mapBill(matched, organization) : null;
}

/** 账单详情页数据拼装：优先取详情接口，金额用同月账单行补齐 */
export async function buildBillDetailRecord(
  id: string,
  fallback: any,
  organization = '',
): Promise<Bill | null> {
  const detail: any = await getBillDetail(id);
  const month = normalizeMonth(detail?.statisticalTime) || fallback?.month || '';
  let row: Bill | null = null;
  if (month) {
    try {
      row = await findBillRow(id, month, organization);
    } catch {
      row = null;
    }
  }
  if (!detail && !row && !fallback) return null;
  const base = row ?? (fallback ? mapBill(fallback, organization) : null);
  return {
    billStatus: String(detail?.billStatus ?? base?.billStatus ?? ''),
    confirmer: detail?.checkUsername ?? base?.confirmer ?? '',
    confirmTime: detail?.checkTime ?? base?.confirmTime ?? '',
    createTime: detail?.createTime ?? base?.createTime ?? '',
    energyId: String(detail?.energyId ?? base?.energyId ?? ''),
    flat: base?.flat ?? 0,
    id: String(id),
    month: month || base?.month || '',
    organization: base?.organization || organization,
    peak: base?.peak ?? 0,
    rejectReason: base?.rejectReason ?? '',
    siteUuid: base?.siteUuid ?? '',
    station: detail?.siteName ?? base?.station ?? '',
    status: mapBillStatus(detail?.billStatus ?? base?.billStatus),
    timeout: base?.timeout ?? '否',
    tip: base?.tip ?? 0,
    total: base?.total ?? 0,
    valley: base?.valley ?? 0,
  };
}

/** 展示电表读数（showGaugeEnergy） */
export async function getEnergyGauge(id: string): Promise<any> {
  return energyConfirmationShowGaugeEnergy({ id: String(id) });
}

/** 台账电表读数 -> 表格行 */
export function buildMeterRows(gauge: any): MeterRow[] {
  const groups: any[] = Array.isArray(gauge?.electricityStatisticsList)
    ? gauge.electricityStatisticsList
    : [];
  const rows: MeterRow[] = [];
  groups.forEach((group, groupIndex) => {
    const list: any[] = Array.isArray(group?.list) ? group.list : [];
    list.forEach((item, periodIndex) => {
      rows.push({
        curr: String(item?.value ?? ''),
        direction: periodIndex === 0 ? (group?.ActivePower ?? '') : '',
        groupIndex,
        id: `${group?.id ?? groupIndex}-${item?.field ?? periodIndex}`,
        meterName: periodIndex === 0 ? (group?.GaugeTableCategory ?? '') : '',
        meterNo:
          periodIndex === 0 ? (group?.ElectricityMeterNumber ?? '') : '',
        period: String(item?.label ?? ''),
        periodIndex,
        prev: String(item?.prevalue ?? ''),
        ratio: periodIndex === 0 ? (group?.MultiplyingPower ?? '') : '',
      });
    });
  });
  return rows;
}

/** 编辑保存后的电表读数 -> updateGaugeEnergy 请求体 */
export function buildGaugeUpdatePayload(
  gauge: any,
  options: { inverter: number; notes?: string },
  meterRows: MeterRow[],
) {
  const statisticsList: any[] = Array.isArray(gauge?.electricityStatisticsList)
    ? gauge.electricityStatisticsList
    : [];
  const electricityStatisticsList = statisticsList.map((group, groupIndex) => ({
    ...group,
    list: (Array.isArray(group?.list) ? group.list : []).map(
      (item: any, periodIndex: number) => {
        const row = meterRows.find(
          (meter) =>
            meter.groupIndex === groupIndex && meter.periodIndex === periodIndex,
        );
        return {
          ...item,
          prevalue: row?.prev ?? item?.prevalue,
          value: row?.curr ?? item?.value,
        };
      },
    ),
  }));
  return {
    conservationId: gauge?.conservationId,
    currentRealityElectricDays: gauge?.currentRealityElectricDays ?? null,
    electricityStatisticsList,
    flat: null,
    inverterEnergy: toNumber(options.inverter).toFixed(2),
    notes: options.notes?.trim() ? options.notes.trim() : null,
    peak: null,
    priceConfig: Boolean(gauge?.priceConfig),
    tip: null,
    valley: null,
  };
}

/** showGaugeEnergy 的 recordList 里带当月汇总，解析出来补充详情页 */
export function extractGaugeSummary(gauge: any) {
  const records: any[] = Array.isArray(gauge?.recordList)
    ? gauge.recordList
    : [];
  for (const record of [...records].reverse()) {
    try {
      const parsed = JSON.parse(record?.jsonResult ?? '');
      const data = parsed?.data;
      if (!data) continue;
      return {
        alarm: Number(data.alarm ?? 0),
        inverter: toNumber(data.inverterEnergy ?? gauge?.inverterEnergy),
        onGrid: toNumber(data.monthOnGridEnergy),
        selfUse: toNumber(data.monthElectricityConsumption),
      };
    } catch {
      // 忽略脏数据，继续找上一条
    }
  }
  return null;
}

/** 电量确认单详情页数据拼装 */
export async function buildEnergyDetailRecord(
  id: string,
  fallback: any,
  organization = '',
): Promise<EnergyRecord | null> {
  const [detail, gauge] = await Promise.all([
    getEnergyDetail(id),
    getEnergyGauge(id).catch(() => null),
  ]);
  const summary = gauge ? extractGaugeSummary(gauge) : null;
  if (!detail && !gauge && !fallback) return null;
  const monthValue =
    normalizeMonth((detail as any)?.selectMonth) ||
    normalizeMonth((detail as any)?.statisticalTime) ||
    fallback?.monthValue ||
    '';
  const meters = gauge ? buildMeterRows(gauge) : fallback?.meters;
  return {
    alarm: (summary?.alarm ?? 0) === 1 ? '异常' : '正常',
    billSetId: String((detail as any)?.billSetId ?? fallback?.billSetId ?? ''),
    checkedAt: (detail as any)?.checkTime ?? fallback?.checkedAt ?? '',
    checker: (detail as any)?.checkUsername ?? fallback?.checker ?? '',
    energyId: String(id),
    generatedAt: (detail as any)?.createTime ?? fallback?.generatedAt ?? '',
    id: String(id),
    inverterGeneration:
      toNumber((gauge as any)?.inverterEnergy) ||
      summary?.inverter ||
      fallback?.inverterGeneration ||
      0,
    meters,
    monthValue,
    onGrid: summary?.onGrid ?? fallback?.onGrid ?? 0,
    organization: fallback?.organization || organization,
    selfUse: summary?.selfUse ?? fallback?.selfUse ?? 0,
    siteUuid: (detail as any)?.siteUuid ?? fallback?.siteUuid ?? '',
    station: (detail as any)?.siteName ?? fallback?.station ?? '',
    status: mapEnergyStatus((detail as any)?.checkStatus),
  };
}

/** 当页账单对应的 id 集合（一键下载用） */
export async function queryAllBills(
  body: Record<string, any>,
  organization = '',
) {
  return queryBillPage({ ...body, current: 1, pageSize: 9999 }, organization);
}

/** 当页电量确认单对应的 id 集合（一键下载用） */
export async function queryAllEnergy(
  body: Record<string, any>,
  organization = '',
) {
  return queryEnergyPage({ ...body, current: 1, pageSize: 9999 }, organization);
}

/** 结算组织下拉 */
export async function loadOrganizations(): Promise<Option[]> {
  const data: any = await chargingSelectAllSettlementOrgan();
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows
    .map((row) => ({
      label: String(row?.name ?? row?.organName ?? ''),
      value: String(row?.organUuid ?? row?.uuid ?? ''),
    }))
    .filter((item) => item.label && item.value);
}

/** 电站下拉（账单/电量共用） */
export async function loadSites(): Promise<Option[]> {
  const data: any = await billingSelectSite();
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows
    .map((row) => ({
      label: String(row?.siteName ?? ''),
      value: String(row?.siteUuid ?? ''),
    }))
    .filter((item) => item.label && item.value);
}

/** 生成账单前先校验该电站当月确认单已核对 */
export async function generateBillForSite(siteUuid: string, month: string) {
  const saved: any = await billingEnergySaving({
    siteUuid: [siteUuid],
    statisticalTime: month,
  });
  const energy = Array.isArray(saved)
    ? saved.find((item: any) => item?.siteUuid === siteUuid) ?? saved[0]
    : null;
  if (!energy?.energyId || energy?.statue !== 'Errorless') {
    return { ok: false as const, energy };
  }
  const result: any = await billingGenerateBills({
    siteUuid: [siteUuid],
    statisticalTime: month,
  });
  return { energy, ok: true as const, result };
}

export async function pushBill(id: string) {
  return billingBillPush({ id: String(id) });
}

export async function reSignBill(bill: Bill) {
  return billingBillReSign({
    siteUuid: bill.siteUuid ? [bill.siteUuid] : [],
    statisticalTime: bill.month,
  });
}

export async function systemConfirmBill(bill: Bill) {
  return billingSystemConfirmBill({
    siteUuid: bill.siteUuid ? [bill.siteUuid] : [],
    statisticalTime: bill.month,
  });
}

export async function deleteBill(id: string) {
  return billingDeleteBillsById(String(id));
}

/** 生成电量确认单（ifinsert=true 表示直接插入生成） */
export async function generateEnergyForSite(siteUuid: string, month: string) {
  return energyConfirmationGeneratingEnergy({
    ifinsert: true,
    siteUuid,
    statisticalMonth: month,
  });
}

export async function checkEnergy(id: string) {
  return energyConfirmationCheckingEnergy(String(id));
}

export async function deleteEnergy(id: string) {
  return energyConfirmationDeleteEnergy(String(id));
}

export async function updateEnergyGauge(payload: Record<string, any>) {
  return energyConfirmationUpdateGaugeEnergy(payload);
}

/** 官方账单 PDF 文件流 */
export async function getBillPdfBlob(id: string): Promise<Blob> {
  const data: any = await billingGetBillsPdf(String(id), {}, {
    responseReturn: 'body',
    responseType: 'blob',
  } as any);
  return new Blob([data], { type: 'application/pdf' });
}

/** 官方电量确认单 PDF 文件流 */
export async function getEnergyPdfBlob(id: string): Promise<Blob> {
  const data: any = await energyConfirmationGetBillsPdf(String(id), {}, {
    responseReturn: 'body',
    responseType: 'blob',
  } as any);
  return new Blob([data], { type: 'application/pdf' });
}

/** 下载官方账单 PDF */
export async function saveBillPdf(id: string, filename: string) {
  downloadBlob(await getBillPdfBlob(id), filename);
}

/** 下载官方电量确认单 PDF */
export async function saveEnergyPdf(id: string, filename: string) {
  downloadBlob(await getEnergyPdfBlob(id), filename);
}
