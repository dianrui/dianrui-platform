import { getStoredPlatform } from '#/platforms';

import { authRequestClient, requestClient } from '#/api/request';

export namespace AuthApi {
  /** 登录接口参数 */
  export interface LoginParams {
    password: string;
    /** charging=营帐平台，oam=运维平台 */
    platform?: 'charging' | 'oam';
    username: string;
  }

  /** 登录接口返回值（/auth-server/doLogin 的 data） */
  export interface LoginResult {
    accessToken: string;
    active: boolean;
    expiresIn: number;
    ip: string;
    isFirstLogin: boolean;
    port: number;
    serverIp: string;
  }

  export interface RefreshTokenResult {
    data: string;
    status: number;
  }
}

/**
 * 登录
 * POST /auth-server/doLogin
 *
 * 后端域名同样由平台决定：charging -> public，oam -> gfgj。
 * 这里不写死默认值，跟随登录页选中的平台（已写入 localStorage）。
 */
export async function loginApi(data: AuthApi.LoginParams) {
  const { username, password, platform } = data;
  return authRequestClient.post<AuthApi.LoginResult>('/auth-server/doLogin', {
    loginType: 'sys',
    password,
    platform: platform ?? getStoredPlatform(),
    username,
  });
}

/**
 * 刷新accessToken
 *
 * aofeine 后端未提供刷新接口（token 24h 有效），保留签名仅为兼容请求拦截器。
 */
export async function refreshTokenApi(): Promise<AuthApi.RefreshTokenResult> {
  throw new Error('aofeine 后端不支持刷新 token，请重新登录');
}

/**
 * 退出登录
 * POST /auth-server/doLogout
 */
export async function logoutApi() {
  return authRequestClient.post('/auth-server/doLogout', {});
}

/**
 * 获取用户权限码
 *
 * 当前项目使用前端权限模式（accessMode=frontend），路由权限由本地角色控制，
 * 这里取后端权限码，便于后续切换为后端权限模式。
 * GET /api/aofei-system/menu/getMenuForTree -> permsList
 */
export async function getAccessCodesApi() {
  const data = await requestClient.get<{
    menuList: any[];
    permsList: string[];
  }>('/aofei-system/menu/getMenuForTree');
  return data?.permsList ?? [];
}
