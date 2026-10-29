/**
 * 该文件可自行根据业务逻辑进行调整
 */
import type { RequestClientOptions } from '@vben/request';

import { useAppConfig } from '@vben/hooks';
import { preferences } from '@vben/preferences';
import {
  authenticateResponseInterceptor,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  RequestClient,
} from '@vben/request';
import { useAccessStore } from '@vben/stores';

import { message } from 'ant-design-vue';

import { getStoredPlatform } from '#/platforms';
import { useAuthStore } from '#/store';

import { refreshTokenApi } from './core';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

function createRequestClient(baseURL: string, options?: RequestClientOptions) {
  const client = new RequestClient({
    ...options,
    baseURL,
  });

  /**
   * 重新认证逻辑
   */
  async function doReAuthenticate() {
    console.warn('Access token or refresh token is invalid or expired. ');
    const accessStore = useAccessStore();
    const authStore = useAuthStore();
    accessStore.setAccessToken(null);
    if (
      preferences.app.loginExpiredMode === 'modal' &&
      accessStore.isAccessChecked
    ) {
      accessStore.setLoginExpired(true);
    } else {
      await authStore.logout();
    }
  }

  /**
   * 刷新token逻辑：aofeine 后端未提供刷新接口，重新登录即可
   */
  async function doRefreshToken() {
    const accessStore = useAccessStore();
    const resp = await refreshTokenApi();
    const newToken = resp.data;
    accessStore.setAccessToken(newToken);
    return newToken;
  }

  /**
   * aofeine 后端要求 Authorization 直接放 accessToken 原值，不能带 Bearer 前缀
   */
  function formatToken(token: null | string) {
    return token ?? null;
  }

  // 请求头处理
  client.addRequestInterceptor({
    fulfilled: async (config) => {
      const accessStore = useAccessStore();

      config.headers.Authorization = formatToken(accessStore.accessToken);
      config.headers['Accept-Language'] = preferences.app.locale;

      // 按当前平台切换后端域名：
      // 营帐(charging) -> /api、/auth-server；运维(oam) -> /oam/api、/oam/auth-server
      // 由 dev server（或生产 Nginx）去掉 /oam 前缀后转发到 gfgj.aofeine.com
      const platformPrefix = getStoredPlatform() === 'oam' ? '/oam' : '';
      const baseURL = (config.baseURL ?? '').replace(/^\/oam/, '');
      config.baseURL = `${platformPrefix}${baseURL}`;
      return config;
    },
  });

  // 处理返回的响应数据格式
  client.addResponseInterceptor(
    defaultResponseInterceptor({
      codeField: 'code',
      dataField: 'data',
      // vben mock 返回 code 0，aofeine 原始后端返回 code 200
      successCode: (code: number) => code === 0 || code === 200,
    }),
  );

  // token过期的处理
  client.addResponseInterceptor(
    authenticateResponseInterceptor({
      client,
      doReAuthenticate,
      doRefreshToken,
      enableRefreshToken: preferences.app.enableRefreshToken,
      formatToken,
    }),
  );

  // aofeine 业务码处理
  // 原站鉴权失败时 HTTP 状态仍是 200，只有 body 里的 code=401/425/-1，
  // 所以 authenticateResponseInterceptor（只看 HTTP 401）接不住，这里补一层。
  client.addResponseInterceptor({
    rejected: async (error: any) => {
      const data = error?.response?.data;
      const code = data && typeof data === 'object' ? data.code : undefined;
      if (code === undefined) {
        throw error;
      }

      // 401 未登录 / token 过期：清登录态并回到登录页
      if (code === 401) {
        const url = String(error?.config?.url ?? '');
        // 登录接口的 401 是“账号或密码错误”，交给通用错误提示，不触发重新认证
        if (url.includes('doLogin')) {
          throw error;
        }
        error.__aofeiHandled = true;
        // 登出接口本身返回 401 时不再触发重新认证，避免递归
        if (!url.includes('doLogout')) {
          await doReAuthenticate();
        }
        throw error;
      }

      // 425 无权限 / -1 参数错误：直接提示后端 msg，避免落到通用“服务器错误”
      if (code === 425 || code === -1) {
        error.__aofeiHandled = true;
        message.error(data.msg || (code === 425 ? '无权限访问' : '参数有误'));
        throw error;
      }

      throw error;
    },
  });

  // 通用的错误处理,如果没有进入上面的错误处理逻辑，就会进入这里
  client.addResponseInterceptor(
    errorMessageResponseInterceptor((msg: string, error) => {
      // 业务码已处理过的不再重复提示
      if ((error as any)?.__aofeiHandled) {
        return;
      }
      // 这里可以根据业务进行定制,你可以拿到 error 内的信息进行定制化处理，根据不同的 code 做不同的提示，而不是直接使用 message.error 提示 msg
      // 当前mock接口返回的错误字段是 error 或者 message
      const responseData = error?.response?.data ?? {};
      const errorMessage =
        responseData?.error ?? responseData?.message ?? responseData?.msg ?? '';
      // 如果没有错误信息，则会根据状态码进行提示
      message.error(errorMessage || msg);
    }),
  );

  return client;
}

export const requestClient = createRequestClient(apiURL, {
  responseReturn: 'data',
});

/**
 * 认证接口（/auth-server/...）不在 /api 前缀下，使用独立客户端；
 * 复用同一套拦截器，因此同样会自动带上 Authorization 并解包 data。
 */
export const authRequestClient = createRequestClient('', {
  responseReturn: 'data',
});

export const baseRequestClient = new RequestClient({ baseURL: apiURL });
