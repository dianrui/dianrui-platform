import type { UserInfo } from '@vben/types';

import { getStoredPlatform } from '#/platforms';

import { requestClient } from '#/api/request';

/** 原站登录用户信息（GET /api/aofei-manager/loginUser/getLoginDetail 的 data） */
export interface AofeineLoginDetail {
  active: boolean;
  avatar: null | string;
  fullName: string;
  platform: string;
  role: null | string;
  sex: string;
  tenantName: string;
  tenantUuid: string;
  userId: string;
  userUuId: string;
  username: string;
}

/**
 * 获取用户信息（对接原站“获取登录用户信息”接口）
 * GET /api/aofei-manager/loginUser/getLoginDetail
 */
export async function getUserInfoApi(): Promise<UserInfo> {
  const detail = await requestClient.get<AofeineLoginDetail>(
    '/aofei-manager/loginUser/getLoginDetail',
  );

  return {
    avatar: detail?.avatar ?? '',
    desc: detail?.tenantName ?? '',
    homePath: '',
    realName: detail?.fullName ?? detail?.username ?? '',
    // 路由的 authority 用的是平台代号（oam / charging），因此把当前平台并入角色列表，
    // 同时保留后端返回的角色名（如“运维经理”），两类权限声明都能命中
    roles: [getStoredPlatform(), ...(detail?.role ? [detail.role] : [])],
    token: '',
    userId: detail?.userId ?? '',
    username: detail?.username ?? '',
  };
}
