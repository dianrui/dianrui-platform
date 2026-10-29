/**
 * 系统日志（操作日志 / 登录日志）真实接口适配
 *
 * GET /api/aofei-system/log/selectLog
 * GET /api/aofei-system/loginLog/selectLoginLog
 */
import { logSelectLog, loginLogSelectLoginLog } from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

function text(value: any): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function dash(value: any): string {
  const t = text(value);
  return t === '' ? '-' : t;
}

/** 操作日志：接口行 -> 页面行 */
export function mapActionLog(raw: any) {
  const method = text(raw?.method);
  return {
    id: String(raw?.id ?? `${raw?.operTime}-${raw?.operName}`),
    ip: dash(raw?.operIp),
    message: raw?.status === 0 || raw?.status === '0' ? '操作成功' : dash(raw?.errorMsg),
    method: method.includes('.') ? method.slice(method.lastIndexOf('.') + 1) : dash(method),
    module: dash(raw?.title),
    operator: dash(raw?.operName),
    params: dash(raw?.operParam),
    status: raw?.status === 0 || raw?.status === '0' ? '成功' : '失败',
    time: dash(raw?.operTime),
  };
}

/** 登录日志：接口行 -> 页面行 */
export function mapLoginLog(raw: any) {
  const errorMsg = text(raw?.errorMsg);
  const success = errorMsg === '' || errorMsg === 'ok';
  return {
    id: String(
      raw?.id ??
        `${raw?.loginUsername}-${raw?.loginTime}-${raw?.loginIp}`,
    ),
    ip: dash(raw?.loginIp),
    message: success ? '登录成功' : errorMsg,
    realName: dash(raw?.fullName),
    status: success ? '成功' : '失败',
    tenant: dash(raw?.tenantName),
    time: dash(raw?.loginTime),
    type: dash(raw?.loginType),
    username: dash(raw?.loginUsername),
  };
}

/** 操作日志分页查询 */
export async function queryActionLogPage(params: Record<string, any>) {
  const query: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  if (params.operator) query.operName = params.operator;
  if (params.ip) query.operIp = params.ip;
  return fetchPage(logSelectLog, query, mapActionLog);
}

/** 登录日志分页查询 */
export async function queryLoginLogPage(params: Record<string, any>) {
  const query: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  if (params.username) query.username = params.username;
  if (params.ip) query.loginIp = params.ip;
  return fetchPage(loginLogSelectLoginLog, query, mapLoginLog);
}
