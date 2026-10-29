import type { RouteRecordStringComponent } from '@vben/types';

import { requestClient } from '#/api/request';

/**
 * 获取用户所有菜单（原站接口，按登录账号权限返回）
 * GET /api/aofei-manager/loginUser/getAllMenuList
 *
 * 说明：当前项目使用前端权限模式，菜单由本地路由表生成；
 * 该接口保留用于后续切换后端菜单模式或做菜单对比。
 */
export async function getAllMenusApi() {
  const menus = await requestClient.get<any[]>(
    '/aofei-manager/loginUser/getAllMenuList',
  );
  return (menus ?? []) as unknown as RouteRecordStringComponent[];
}
