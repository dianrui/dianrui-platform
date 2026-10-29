/**
 * 计费管理（/Charge/setting）真实接口适配
 *
 * GET  /api/aofei-system-setting/charging/selectCharging
 * GET  /api/aofei-system-setting/charging/selectChargingById/{id}
 * POST /api/aofei-system-setting/charging/updateCharging
 * GET  /api/aofei-system-setting/charging/selectAllSettlementOrgan
 */
import {
  chargingSelectAllSettlementOrgan,
  chargingSelectCharging,
  chargingSelectChargingById,
  chargingUpdateCharging,
} from '#/api/charging';

function text(value: any): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

/** 接口布尔/空值 -> 页面「是/否/-」 */
export function triStateOf(value: any): '是' | '否' | '-' {
  if (value === true || value === 1 || value === '1' || value === 'true') {
    return '是';
  }
  if (value === false || value === 0 || value === '0' || value === 'false') {
    return '否';
  }
  return '-';
}

/** 页面「是/否」 -> 接口布尔 */
export function boolOf(value: any): boolean | undefined {
  if (value === '是' || value === true) return true;
  if (value === '否' || value === false) return false;
  return undefined;
}

/** 接口行 -> 页面行（字段与 ChargeSettingRow 对齐） */
export function mapChargeSetting(raw: any) {
  return {
    absorptionDiscounts: (raw?.absorptionDiscountVOS ?? []).map((item: any) => ({
      disCount: Number(item?.disCount ?? 0),
      id: String(item?.id ?? ''),
      maxValue: Number(item?.maxValue ?? 0),
      minValue: Number(item?.minValue ?? 0),
    })),
    ageDiscounts: (raw?.ageDiscountsVOS ?? []).map((item: any) => ({
      disCount: Number(item?.disCount ?? 0),
      endMonth: text(item?.endMonth),
      id: String(item?.id ?? ''),
      startMonth: text(item?.startMonth),
    })),
    billServiceCharge: triStateOf(raw?.billServiceCharge),
    channel: text(raw?.channelName ?? raw?.channel ?? '') || '-',
    channelUuId: text(raw?.channelUuId),
    concatno: text(raw?.concatno) || '-',
    contact: text(raw?.contact) || '-',
    contractNo: text(raw?.contractNo) || '-',
    disCountMethod: text(raw?.disCountMethod) || '-',
    electricityPriceChargeMode: text(raw?.electricityPriceChargeMode) || '-',
    electricityType: text(raw?.electricityType) || undefined,
    hasAdditionalSubsidies: triStateOf(raw?.hasAdditionalSubsidies),
    hasStipulation7DayConfirmation: triStateOf(
      raw?.hasStipulation7DayConfirmation,
    ),
    id: String(raw?.id ?? ''),
    localSubsidies:
      raw?.localSubsidies === null || raw?.localSubsidies === undefined
        ? undefined
        : Number(raw.localSubsidies),
    organUuid: text(raw?.organUuid),
    organization: text(raw?.settlementName) || '-',
    paymentStatement: text(raw?.paymentStatement) || '-',
    powerStationId: text(raw?.powerStationId ?? raw?.siteUuid),
    projectcode: text(raw?.projectcode) || '-',
    projectname: text(raw?.projectname) || '-',
    settlementType: text(raw?.settlementType) || undefined,
    station: text(raw?.powerStationName) || '-',
    taxpayerNum: text(raw?.taxpayerNum) || '-',
    unifiedPrice:
      raw?.unifiedPrice === null || raw?.unifiedPrice === undefined
        ? undefined
        : Number(raw.unifiedPrice),
  };
}

/** 一次性拉取全部计费设置（当前账号 182 条，页面仍按本地分页/筛选展示） */
export async function fetchAllChargeSettings() {
  const envelope: any = await chargingSelectCharging(
    { current: 1, pageSize: 500 },
    { responseReturn: 'body' },
  );
  const rows: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    items: rows.map((row) => ({ ...mapChargeSetting(row), raw: row })),
    total: Number(envelope?.total ?? rows.length ?? 0),
  };
}

/** 计费设置详情（编辑弹窗回填） */
export async function fetchChargeSettingDetail(id: string) {
  const data: any = await chargingSelectChargingById(id);
  return data ?? null;
}

/** 保存计费设置 */
export async function saveChargeSetting(payload: Record<string, any>) {
  return chargingUpdateCharging(payload);
}

/** 结算组织下拉 */
export async function loadSettlementOrganizations(): Promise<
  Array<{ label: string; uuid: string; value: string }>
> {
  try {
    const data: any = await chargingSelectAllSettlementOrgan();
    const rows: any[] = Array.isArray(data) ? data : [];
    return rows
      .map((row) => {
        const name = text(row?.name ?? row?.organName);
        const uuid = text(row?.organUuid ?? row?.uuid);
        return { label: name, uuid, value: uuid };
      })
      .filter((item) => item.label && item.uuid);
  } catch {
    return [];
  }
}
