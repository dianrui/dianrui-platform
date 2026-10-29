/**
 * 结算组织数据适配层
 *
 * 真实接口：/api/aofei-system/SettlementOrgan/*
 * 银行子表在接口里叫 organizationAccountDOList（bankType 为银行代码、account 为账号），
 * 页面模型用 banks[{bankType(名称), bankAccount}]，这里统一做双向映射。
 */
import {
  settlementOrganDeleteByIds,
  settlementOrganInsertOrgan,
  settlementOrganSelectOrgan,
  settlementOrganUpdateOrganName,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export interface OrganBank {
  bankAccount: string;
  /** 银行名称；接口返回的是代码，未知代码原样保留 */
  bankType: string;
  id: string;
}

export interface OrganRow {
  banks: OrganBank[];
  /** 组织编码，如 `01` */
  code: string;
  /** 创建时间，只到日期 */
  createTime: string;
  /** 创建人 */
  creator: string;
  /** 接口原始对象 */
  echo: any;
  /** 能源公司名称 */
  energyCompany: string;
  id: string;
  /** 组织名称 */
  name: string;
  /** 编号，如 `01` */
  number: string;
  /** 提交人，未提交为空字符串 */
  submitter: string;
  /** 纳税人识别号 */
  taxpayerNum: string;
}

/** 银行代码 <-> 名称（与源站 valueEnum 一致） */
const BANK_TYPE_TO_NAME: Record<string, string> = {
  BCM: '交通银行',
  CCB: '建设银行',
  CIB: '兴业银行',
  CMB: '招商银行',
  GDRCC: '广东农村信用社',
  SPABANK: '平安银行',
  SPDB: '浦发银行',
};

const NAME_TO_BANK_TYPE: Record<string, string> = Object.fromEntries(
  Object.entries(BANK_TYPE_TO_NAME).map(([code, name]) => [name, code]),
);

/** 银行名称下拉选项 */
export const BANK_OPTIONS = Object.values(BANK_TYPE_TO_NAME).map((name) => ({
  label: name,
  value: name,
}));

function toText(value: any): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

/** '2025-08-27 22:27:26' -> '2025-08-27' */
function toDateText(value: any): string {
  const text = toText(value);
  if (!text) return '';
  const match = text.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : text;
}

/** 接口行 -> 页面模型 */
export function mapOrganRow(raw: any): OrganRow {
  const rawBanks = Array.isArray(raw?.organizationAccountDOList)
    ? raw.organizationAccountDOList
    : [];

  return {
    banks: rawBanks.map((bank: any, index: number) => {
      const code = toText(bank?.bankType);
      return {
        bankAccount: toText(bank?.account),
        bankType: BANK_TYPE_TO_NAME[code] ?? code,
        id: String(bank?.id ?? `${raw?.id ?? 'bank'}-${index}`),
      };
    }),
    code: toText(raw?.code),
    createTime: toDateText(raw?.createdDate),
    creator: toText(raw?.createrName),
    echo: raw ?? {},
    energyCompany: toText(raw?.organParentName),
    id: String(raw?.id ?? ''),
    name: toText(raw?.name),
    number: toText(raw?.number),
    submitter: toText(raw?.submitter),
    taxpayerNum: toText(raw?.taxpayerNum),
  };
}

/** 服务端分页查询参数 */
export interface OrganQuery {
  code?: string;
  current: number;
  name?: string;
  pageSize: number;
}

/** 分页查询结算组织 */
export async function queryOrganizations(params: OrganQuery) {
  return fetchPage(settlementOrganSelectOrgan, params, mapOrganRow);
}

export interface OrganSaveInput {
  banks: OrganBank[];
  code: string;
  id?: string;
  name: string;
  number: string;
  submitter: string;
  taxpayerNum: string;
}

/** 页面模型 -> 接口提交体 */
export function toOrganPayload(input: OrganSaveInput) {
  return {
    ...(input.id ? { id: input.id } : {}),
    code: input.code,
    name: input.name,
    number: input.number,
    organizationAccountDOList: input.banks.map((bank, index) => ({
      account: bank.bankAccount,
      accountType: '',
      bankName: '',
      bankType: NAME_TO_BANK_TYPE[bank.bankType] ?? bank.bankType,
      id: bank.id || `${Date.now() + index}`,
    })),
    submitter: input.submitter,
    taxpayerNum: input.taxpayerNum,
  };
}

/** 新建结算组织 */
export async function createOrganization(input: OrganSaveInput) {
  return settlementOrganInsertOrgan(toOrganPayload(input));
}

/** 更新结算组织 */
export async function updateOrganization(input: OrganSaveInput) {
  return settlementOrganUpdateOrganName(toOrganPayload(input));
}

/** 删除结算组织（接口是批量路径参数，单个也走同一接口） */
export async function deleteOrganization(id: string) {
  return settlementOrganDeleteByIds(id, {});
}
