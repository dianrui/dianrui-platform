import { defineConfig } from '@vben/vite-config';

import { loadEnv } from 'vite';

/**
 * 两个平台 = 两个后端域名：
 *  - 营帐平台（charging） -> https://public.aofeine.com
 *  - 运维平台（oam）      -> https://gfgj.aofeine.com
 *
 * 用路径前缀区分，浏览器始终同源，天然没有跨域：
 *
 *   /api/*            -> public  /api/*
 *   /auth-server/*    -> public  /auth-server/*
 *   /oam/api/*        -> gfgj    /api/*          （去掉 /oam 前缀）
 *   /oam/auth-server/*-> gfgj    /auth-server/*
 *
 * 请求层按当前平台自动给 baseURL 加 /oam 前缀，业务代码无感知。
 *
 * 环境变量（.env.development）：
 *  - VITE_PROXY_TARGET       营帐平台后端，默认 https://public.aofeine.com
 *  - VITE_PROXY_TARGET_OAM   运维平台后端，默认 https://gfgj.aofeine.com
 *  - VITE_NITRO_MOCK         true 时走本地 Mock，不启用真实转发
 */
export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const useMock = env.VITE_NITRO_MOCK === 'true';

  const chargingTarget = env.VITE_PROXY_TARGET || 'https://public.aofeine.com';
  const oamTarget = env.VITE_PROXY_TARGET_OAM || 'https://gfgj.aofeine.com';

  const stripOam = (path: string) => path.replace(/^\/oam/, '');

  const proxy = useMock
    ? {
        '/api': {
          changeOrigin: true,
          rewrite: (path: string) => path.replace(/^\/api/, ''),
          // mock代理目标地址
          target: 'http://localhost:5320/api',
          ws: true,
        },
      }
    : {
        '/oam/api': {
          changeOrigin: true,
          rewrite: stripOam,
          target: oamTarget,
          ws: true,
        },
        '/oam/auth-server': {
          changeOrigin: true,
          rewrite: stripOam,
          target: oamTarget,
        },
        '/api': {
          changeOrigin: true,
          target: chargingTarget,
          ws: true,
        },
        '/auth-server': {
          changeOrigin: true,
          target: chargingTarget,
        },
      };

  return {
    application: {},
    vite: {
      server: {
        watch: {
          // 避免截图、构建产物等临时文件触发无意义的热更新
          ignored: ['**/.tmp/**', '**/dist/**'],
        },
        proxy,
      },
    },
  };
});
