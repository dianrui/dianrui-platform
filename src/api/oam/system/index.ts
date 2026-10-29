import { requestClient } from '#/api/request';

/**
 * 系统管理 API，路径与 public.aofeine.com 原站保持一致
 */

const SETTLEMENT_ORGAN_URL = '/aofei-system/SettlementOrgan/selectOrgan';
const ACCOUNT_URL = '/aofei-system/accountManager/selectAccount';
const ROLE_URL = '/aofei-system/role/selectRole';
const ACTION_LOG_URL = '/aofei-system/log/selectLog';
const LOGIN_LOG_URL = '/aofei-system/loginLog/selectLoginLog';
const DICT_KEY_URL = '/aofei-system/system/dict/getKey';
const DICT_VALUE_URL = '/aofei-system/system/dict/getValue';

export namespace SystemApi {
  /** 结算组织列表行 */
  export interface SettlementOrganRow {
    account: string;
    bankType: string;
    banks?: SettlementOrganBank[];
    code: string;
    createrName: string;
    createdDate: string;
    energyCompanyName?: string;
    name: string;
    number: number;
    organParentName: string;
    submitter: string;
    taxpayerNum: string;
    [key: string]: any;
  }

  /** 结算组织银行账户 */
  export interface SettlementOrganBank {
    bankAccount: string;
    bankType: string;
    id: number;
  }

  /** 结算组织保存入参 */
  export interface SettlementOrganPayload {
    banks?: SettlementOrganBank[];
    code: string;
    createrName?: string;
    energyCompanyName?: string;
    name: string;
    number?: number;
    originalCode?: string;
    submitter?: string;
    taxpayerNum?: string;
  }

  /** 结算组织分页查询参数 */
  export interface SettlementOrganPageParams {
    code?: string;
    current: number;
    name?: string;
    pageSize: number;
  }

  /** 结算组织分页响应（原始 envelope） */
  export interface SettlementOrganPageBody {
    code: number;
    data: SettlementOrganRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 账号管理列表行 */
  export interface AccountRow {
    fullName: string;
    id: string;
    phone: string;
    roleName: string;
    siteUuid: string;
    state: string;
    tenantName: string;
    username: string;
    validityPeriod: string;
    [key: string]: any;
  }

  /** 账号管理保存入参 */
  export interface AccountPayload {
    areaPermissions?: string[];
    blockedStations?: string[];
    description?: string;
    fullName?: string;
    gender?: string;
    id?: string;
    jobNumber?: string;
    outsideStations?: string[];
    password?: string;
    phone?: string;
    position?: string;
    roleName?: string;
    roleNames?: string[];
    serviceExpireDate?: string;
    serviceExpireType?: string;
    siteUuid?: string;
    state?: string;
    tenantName?: string;
    username?: string;
    validityPeriod?: string;
  }

  /** 账号管理分页查询参数 */
  export interface AccountPageParams {
    current: number;
    fullName?: string;
    pageSize: number;
    phone?: string;
    /** 原站按 roleId 过滤，roleName 仅作前端展示，接口会忽略 */
    roleId?: string;
    roleName?: string;
    siteUuid?: string;
    state?: string;
    username?: string;
  }

  /** 账号管理分页响应（原始 envelope） */
  export interface AccountPageBody {
    code: number;
    data: AccountRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 角色管理列表行 */
  export interface RoleRow {
    createTime: string;
    id: string;
    name: string;
    remark: string;
    [key: string]: any;
  }

  /** 角色管理保存入参 */
  export interface RolePayload {
    handleWorkOrder?: boolean;
    id?: string;
    menuPermissions?: string[];
    name: string;
    remark?: string;
  }

  /** 角色管理分页查询参数 */
  export interface RolePageParams {
    current: number;
    name?: string;
    pageSize: number;
  }

  /** 角色管理分页响应（原始 envelope） */
  export interface RolePageBody {
    code: number;
    data: RoleRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 操作日志列表行 */
  export interface ActionLogRow {
    errorMsg: string;
    method: string;
    operIp: string;
    operName: string;
    operParam: string;
    operTime: string;
    status: string;
    title: string;
    [key: string]: any;
  }

  /** 操作日志分页查询参数 */
  export interface ActionLogPageParams {
    current: number;
    operName?: string;
    pageSize: number;
    status?: string;
    title?: string;
  }

  /** 操作日志分页响应（原始 envelope） */
  export interface ActionLogPageBody {
    code: number;
    data: ActionLogRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 登录日志列表行 */
  export interface LoginLogRow {
    errorMsg: string;
    fullName: string;
    loginIp: string;
    loginTime: string;
    loginType: string;
    loginUsername: string;
    state: string;
    tenantName: string;
    [key: string]: any;
  }

  /** 登录日志分页查询参数 */
  export interface LoginLogPageParams {
    current: number;
    fullName?: string;
    loginType?: string;
    loginUsername?: string;
    pageSize: number;
  }

  /** 登录日志分页响应（原始 envelope） */
  export interface LoginLogPageBody {
    code: number;
    data: LoginLogRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 字典管理列表行 */
  export interface DictKeyRow {
    chargeDate: string;
    chargePerson: string;
    code: string;
    createPerson: string;
    createdDate: string;
    desc: string;
    disabled: string;
    id: string;
    [key: string]: any;
  }

  /** 字典管理分页查询参数 */
  export interface DictKeyPageParams {
    code?: string;
    current: number;
    desc?: string;
    pageSize: number;
  }

  /** 字典管理分页响应（原始 envelope） */
  export interface DictKeyPageBody {
    code: number;
    data: DictKeyRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 字典数据列表行 */
  export interface DictValueRow {
    chargeDate: string;
    chargePerson: string;
    code: string;
    defaulted: string;
    desc: string;
    disabled: string;
    id: string;
    keyId: string;
    remark: string;
    sort: number;
    [key: string]: any;
  }

  /** 字典数据分页查询参数 */
  export interface DictValuePageParams {
    code?: string;
    current: number;
    desc?: string;
    keyId: string;
    pageSize: number;
  }

  /** 字典数据分页响应（原始 envelope） */
  export interface DictValuePageBody {
    code: number;
    data: DictValueRow[];
    msg: string;
    success: boolean;
    total: number;
  }
}

/** 分页查询结算组织列表（返回原始 body，保留 total；原站为 GET，POST 会 405） */
export async function getSettlementOrganPage(
  params: SystemApi.SettlementOrganPageParams,
) {
  return requestClient.get<SystemApi.SettlementOrganPageBody>(
    SETTLEMENT_ORGAN_URL,
    { params, responseReturn: 'body' },
  );
}

/** 新增/更新结算组织 */
export async function saveSettlementOrgan(
  data: SystemApi.SettlementOrganPayload,
) {
  return requestClient.post<SystemApi.SettlementOrganRow>(
    '/aofei-system/SettlementOrgan/save',
    data,
  );
}

/** 删除结算组织 */
export async function deleteSettlementOrgan(code: string) {
  return requestClient.post('/aofei-system/SettlementOrgan/delete', { code });
}

/** 分页查询账号列表（返回原始 body，保留 total） */
/** 原站 selectAccount 必须带 roleId，否则恒返回 0 条；这里做一次角色解析与缓存 */
let accountRoleCache: Array<{ id: string; name: string }> | null = null;
async function resolveAccountRoleId(roleId?: string, roleName?: string) {
  if (roleId) {
    return roleId;
  }
  if (!accountRoleCache) {
    const roles =
      (await requestClient.get<Array<{ id: string; name: string }>>(
        '/aofei-system/accountManager/selectAllRole',
      )) ?? [];
    accountRoleCache = roles.map((item) => ({ id: item.id, name: item.name }));
  }
  if (roleName) {
    return accountRoleCache.find((item) => item.name === roleName)?.id;
  }
  // 默认取第一个角色，避免页面进来一片空白
  return accountRoleCache[0]?.id;
}

export async function getAccountPage(
  params: SystemApi.AccountPageParams,
) {
  // 原站：GET + query（POST 会 405），且 roleId 必填
  const { roleId, roleName, ...rest } = params;
  const resolvedRoleId = await resolveAccountRoleId(roleId, roleName);
  return requestClient.get<SystemApi.AccountPageBody>(ACCOUNT_URL, {
    params: { ...rest, roleId: resolvedRoleId },
    responseReturn: 'body',
  });
}

/** 分页查询角色列表（返回原始 body，保留 total；原站为 GET） */
export async function getRolePage(params: SystemApi.RolePageParams) {
  return requestClient.get<SystemApi.RolePageBody>(ROLE_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 分页查询操作日志列表（返回原始 body，保留 total；原站为 GET） */
export async function getActionLogPage(
  params: SystemApi.ActionLogPageParams,
) {
  return requestClient.get<SystemApi.ActionLogPageBody>(ACTION_LOG_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 分页查询登录日志列表（返回原始 body，保留 total；原站为 GET） */
export async function getLoginLogPage(
  params: SystemApi.LoginLogPageParams,
) {
  return requestClient.get<SystemApi.LoginLogPageBody>(LOGIN_LOG_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 分页查询字典列表（返回原始 body，保留 total；原站为 GET） */
export async function getDictKeyPage(params: SystemApi.DictKeyPageParams) {
  return requestClient.get<SystemApi.DictKeyPageBody>(DICT_KEY_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 分页查询字典数据列表（返回原始 body，保留 total；原站为 GET） */
export async function getDictValuePage(
  params: SystemApi.DictValuePageParams,
) {
  return requestClient.get<SystemApi.DictValuePageBody>(DICT_VALUE_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 角色详情 */
export async function getRoleDetail(id: string) {
  return requestClient.get<SystemApi.RoleRow>(`/aofei-system/role/${id}`);
}

/** 新增/更新角色 */
export async function saveRole(data: SystemApi.RolePayload) {
  return requestClient.post<SystemApi.RoleRow>(
    '/aofei-system/role/save',
    data,
  );
}

/** 账号详情 */
export async function getAccountDetail(id: string) {
  return requestClient.get<SystemApi.AccountRow>(
    `/aofei-system/accountManager/${id}`,
  );
}

/** 新增/更新账号 */
export async function getAccountStationOptions() {
  return requestClient.get<
    Array<{
      city: string;
      district: string;
      name: string;
      province: string;
      uuid: string;
    }>
  >('/aofei-system/accountManager/stationOptions');
}
export async function saveAccount(data: SystemApi.AccountPayload) {
  return requestClient.post<SystemApi.AccountRow>(
    '/aofei-system/accountManager/save',
    data,
  );
}

/** 删除账号 */
export async function deleteAccount(id: string) {
  return requestClient.post('/aofei-system/accountManager/delete', { id });
}

/** 重置账号密码 */
export async function resetAccountPassword(id: string) {
  return requestClient.post('/aofei-system/accountManager/resetPassword', {
    id,
  });
}

/** 删除角色 */
export async function deleteRole(id: string) {
  return requestClient.post('/aofei-system/role/delete', { id });
}
