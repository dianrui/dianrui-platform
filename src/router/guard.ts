import type { Router } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { preferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';
import { startProgress, stopProgress } from '@vben/utils';

import { accessRoutes, coreRouteNames } from '#/router/routes';
import { getPlatformHomePath, getStoredPlatform } from '#/platforms';
import { useAuthStore } from '#/store';

import { generateAccess } from './access';

/**
 * 通用守卫配置
 * @param router
 */
function setupCommonGuard(router: Router) {
  // 记录已经加载的页面
  const loadedPaths = new Set<string>();

  router.beforeEach((to) => {
    to.meta.loaded = loadedPaths.has(to.path);

    // 页面加载进度条
    if (!to.meta.loaded && preferences.transition.progress) {
      startProgress();
    }
    return true;
  });

  router.afterEach((to) => {
    // 记录页面是否加载,如果已经加载，后续的页面切换动画等效果不在重复执行

    loadedPaths.add(to.path);

    // 关闭页面加载进度条
    if (preferences.transition.progress) {
      stopProgress();
    }
  });
}

/**
 * 权限访问守卫配置
 * @param router
 */
function setupAccessGuard(router: Router) {
  router.beforeEach(async (to, from) => {
    // 国内首页已迁移到运维平台，营账平台旧链接/旧标签回退到电站列表
    if (
      getStoredPlatform() === 'charging' &&
      to.path === '/PowerStation/platformHomepage'
    ) {
      return { path: getPlatformHomePath('charging'), replace: true };
    }

    const accessStore = useAccessStore();
    const userStore = useUserStore();
    const authStore = useAuthStore();

    // 基本路由，这些路由不需要进入权限拦截
    if (coreRouteNames.includes(to.name as string)) {
      if (to.path === LOGIN_PATH && accessStore.accessToken) {
        return decodeURIComponent(
          (to.query?.redirect as string) ||
            userStore.userInfo?.homePath ||
            preferences.app.defaultHomePath,
        );
      }
      return true;
    }

    // accessToken 检查
    if (!accessStore.accessToken) {
      // 明确声明忽略权限访问权限，则可以访问
      if (to.meta.ignoreAccess) {
        return true;
      }

      // 没有访问权限，跳转登录页面
      if (to.fullPath !== LOGIN_PATH) {
        return {
          path: LOGIN_PATH,
          // 如不需要，直接删除 query
          query:
            to.fullPath === preferences.app.defaultHomePath
              ? {}
              : { redirect: encodeURIComponent(to.fullPath) },
          // 携带当前跳转的页面，登录后重新跳转该页面
          replace: true,
        };
      }
      return to;
    }

    // 是否已经生成过动态路由
    if (accessStore.isAccessChecked) {
      return true;
    }

    // 生成路由表
    // 当前登录用户拥有的角色标识列表
    let userInfo;
    try {
      userInfo = userStore.userInfo || (await authStore.fetchUserInfo());
    } catch {
      // token 失效或用户信息接口异常：请求层已清理登录态，这里回登录页，
      // 避免异常直接冒泡成 VUE_ROUTER_R0010/R0011
      return { path: LOGIN_PATH, replace: true };
    }
    const userRoles = userInfo.roles ?? [];

    // 生成菜单和路由：只加载当前登录平台的路由，避免两套菜单混在一起
    const activePlatform = getStoredPlatform();
    const platformRoutes = accessRoutes.filter((route) => {
      const routePlatform = route.meta?.platform;
      return !routePlatform || routePlatform === activePlatform;
    });

    const { accessibleMenus, accessibleRoutes } = await generateAccess({
      roles: userRoles,
      router,
      // 则会在菜单中显示，但是访问会被重定向到403
      routes: platformRoutes,
    });

    // 保存菜单信息和路由信息
    accessStore.setAccessMenus(accessibleMenus);
    accessStore.setAccessRoutes(accessibleRoutes);
    accessStore.setIsAccessChecked(true);
    const fallbackPath = getPlatformHomePath(activePlatform);
    const redirectPath = (from.query.redirect ?? to.fullPath) as string;
    const resolved = router.resolve(decodeURIComponent(redirectPath));
    const targetPlatform = resolved.matched.find(
      (route) => route.meta?.platform,
    )?.meta?.platform;

    // 后端 homePath、旧标签或 redirect 参数可能指向已删除/另一平台路由
    if (
      resolved.matched.length === 0 ||
      (targetPlatform && targetPlatform !== activePlatform)
    ) {
      if (to.path === fallbackPath) {
        return true;
      }
      return { path: fallbackPath, replace: true };
    }

    if (resolved.path === to.path && resolved.matched.length > 0) {
      // 动态路由刚注册时，首次 to 的 matched 仍是 404 兜底，需要重新解析一次
      return { ...resolved, replace: true };
    }

    return {
      ...resolved,
      replace: true,
    };
  });
}

/**
 * 项目守卫配置
 * @param router
 */
function createRouterGuard(router: Router) {
  /** 通用 */
  setupCommonGuard(router);
  /** 权限访问 */
  setupAccessGuard(router);
}

export { createRouterGuard };
