/**
 * 账号管理数据适配层
 *
 * 真实接口：/api/aofei-system/accountManager/*
 * 列表接口必须带 roleId（页签即角色），否则后端返回空集；
 * 账号与电站/角色是多对多关系，列表只返回概要，编辑时再调 dataEcho 取详情。
 */
import {
  accountManagerDataEcho,
  accountManagerDeleteById,
  accountManagerDuplicateQuery,
  accountManagerInsertAccount,
  accountManagerResetPassword,
  accountManagerSelectAccount,
  accountManagerSelectAllRole,
  accountManagerSelectAllSite,
  accountManagerUpdateAccount,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export interface AccountRow {
  /** 列表接口返回的原始行，编辑时作为兜底 */
  echo: any;
  /** 能源公司 */
  company: string;
  /** 账号 id（雪花字符串） */
  id: string;
  /** 登陆账号 */
  login: string;
  /** 账号是否长期有效 */
  longTerm: boolean;
  /** 用户名称 */
  name: string;
  /** 手机号码 */
  phone: string;
  /** 所属角色（列表返回的角色名） */
  role: string;
  /** 状态文案：接口 state 为空时页面显示「-」 */
  state: '' | '停用' | '启用';
  /** 状态筛选取值：接口 state 为空视为启用 */
  stateValue: '停用' | '启用';
  /** 账号有效期：长期有效 / YYYY-MM-DD / '-' */
  validity: string;
}

export interface RoleOption {
  id: string;
  name: string;
}

export interface SiteOption {
  address: string;
  siteName: string;
  siteUuid: string;
}

/** 服务端分页查询参数 */
export interface AccountQuery {
  current: number;
  /** 用户名称，后端按 name 过滤 */
  name?: string;
  pageSize: number;
  phone?: string;
  /** enable / disable */
  state?: string;
  siteUuid?: string;
}

function toText(value: any): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

/** '2026-12-31 18:00:00' -> '2026-12-31' */
function toDateText(value: any): string {
  const text = toText(value);
  if (!text) return '';
  const match = text.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : text;
}

/** 接口行 -> 页面模型 */
export function mapAccountRow(raw: any): AccountRow {
  const stateRaw = toText(raw?.state);
  const validityRaw = toText(raw?.validityPeriod);
  const longTerm = !validityRaw || validityRaw === '长期有效';

  return {
    company: toText(raw?.tenantName),
    echo: raw ?? {},
    id: String(raw?.id ?? ''),
    login: toText(raw?.username),
    longTerm,
    name: toText(raw?.fullName),
    phone: toText(raw?.phone),
    role: toText(raw?.roleName),
    state: stateRaw === 'enable' ? '启用' : stateRaw === 'disable' ? '停用' : '',
    stateValue: stateRaw === 'disable' ? '停用' : '启用',
    validity: !validityRaw ? '-' : longTerm ? '长期有效' : toDateText(validityRaw),
  };
}

/** 查询全部角色（页签 + 新建/编辑下拉） */
export async function queryAccountRoles(): Promise<RoleOption[]> {
  const { items } = await fetchPage(accountManagerSelectAllRole, {});
  return items
    .map((raw) => ({ id: String(raw?.id ?? ''), name: toText(raw?.name) }))
    .filter((role) => role.id !== '' && role.name !== '');
}

/** 查询全部电站（筛选 + 新建/编辑下拉） */
export async function queryAccountSites(): Promise<SiteOption[]> {
  const { items } = await fetchPage(accountManagerSelectAllSite, {
    current: 1,
    pageSize: 99_999,
  });
  return items
    .map((raw) => ({
      address: toText(raw?.address),
      siteName: toText(raw?.siteName),
      siteUuid: String(raw?.siteUuid ?? ''),
    }))
    .filter((site) => site.siteUuid !== '');
}

/** 按角色 + 查询条件分页查询账号 */
export async function queryAccounts(
  roleId: string,
  params: AccountQuery,
): Promise<{ items: AccountRow[]; total: number }> {
  if (!roleId) return { items: [], total: 0 };
  return fetchPage(accountManagerSelectAccount, { ...params, roleId }, mapAccountRow);
}

/** 账号详情（角色 id、电站 uuid、备注等） */
export async function getAccountDetail(id: string) {
  return accountManagerDataEcho(id);
}

/** 登陆账号是否可用：duplicateQuery 的 msg 为 ok 表示可注册 */
export async function checkLoginAvailable(login: string): Promise<boolean> {
  const envelope: any = await accountManagerDuplicateQuery(
    { loginUsername: login },
    { responseReturn: 'body' },
  );
  return envelope?.msg === 'ok';
}

export interface AccountSaveInput {
  areaList: string[];
  /** dataEcho 原始对象，用于保留备注/性别/工号等页面未展示字段 */
  echo: any;
  id?: string;
  login: string;
  longTerm: boolean;
  name: string;
  phone: string;
  roleIds: string[];
  siteUuidBlocklist: string[];
  siteUuids: string[];
  state: '停用' | '启用';
  /** 非长期有效时的到期日 YYYY-MM-DD */
  validityDate: string;
}

/** 页面模型 -> 接口提交体（字段与源站编辑页请求体一致） */
export function toAccountPayload(input: AccountSaveInput) {
  const base = input.echo && typeof input.echo === 'object' ? input.echo : {};
  return {
    ...base,
    areaList: input.areaList ?? [],
    id: input.id ?? '0',
    longTimeSwitch: input.longTerm,
    name: input.name,
    password: input.id ? '' : 'aoFEI123*',
    phone: input.phone,
    roleIds: input.roleIds,
    // 源站新建账号默认性别为 Male
    sex: base.sex ?? 'Male',
    siteUuidBlocklist: input.siteUuidBlocklist ?? [],
    siteUuids: input.siteUuids,
    state: input.state === '停用' ? 'disable' : 'enable',
    userLoginName: input.login,
    validityPeriod: input.longTerm ? '' : input.validityDate,
  };
}

/** 新建账号 */
export async function createAccount(input: AccountSaveInput) {
  return accountManagerInsertAccount(toAccountPayload(input));
}

/** 更新账号 */
export async function updateAccount(input: AccountSaveInput) {
  return accountManagerUpdateAccount(toAccountPayload(input));
}

/** 删除账号 */
export async function deleteAccount(id: string) {
  return accountManagerDeleteById(id);
}

/** 重置密码：接口 data 即新的初始密码 */
export async function resetAccountPassword(id: string): Promise<string> {
  const password = await accountManagerResetPassword(id);
  return typeof password === 'string' ? password : '';
}
