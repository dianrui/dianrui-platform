import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'oam',
      icon: 'ant-design:setting',
      order: 5,
      title: $t('menu.System.System'),
    },
    name: 'System',
    path: '/System',
    redirect: '/System/settlementOrgan',
    children: [
      {
        name: 'SysConfigSettlementOrgan',
        path: '/System/settlementOrgan',
        component: () => import('#/views/oam/system/settlement-organ/index.vue'),
        meta: {
          title: $t('menu.System.SysConfigSettlementOrgan'),
        },
      },
      {
        name: 'SystemAccount',
        path: '/System/account',
        component: () => import('#/views/oam/system/account/index.vue'),
        meta: {
          title: $t('menu.System.SystemAccount'),
        },
      },
      {
        name: 'SystemRole',
        path: '/System/role',
        component: () => import('#/views/oam/system/role/index.vue'),
        meta: {
          title: $t('menu.System.SystemRole'),
        },
      },
      {
        name: 'SystemLogAction',
        path: '/System/log/action',
        component: () => import('#/views/oam/system/log-action/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.System.SystemLogAction'),
        },
      },
      {
        name: 'SystemLogLogin',
        path: '/System/log/login',
        component: () => import('#/views/oam/system/log-login/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.System.SystemLogLogin'),
        },
      },
      {
        name: 'SystemRoleEdit',
        path: '/System/role/edit/:id',
        component: () => import('#/views/oam/system/role/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.System.SystemRoleEdit'),
        },
      },
      {
        name: 'SystemAccountEdit',
        path: '/System/account/edit/:id',
        component: () => import('#/views/oam/system/account/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.System.SystemAccountEdit'),
        },
      },
      {
        name: 'DataDictionary',
        path: '/System/dataDictionary',
        component: () => import('#/views/oam/system/dictionary/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.System.DataDictionary'),
        },
      },
      {
        name: 'DataDictionaryValue',
        path: '/System/dataDictionaryValue/:keyId',
        component: () => import('#/views/oam/system/dictionary-value/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.System.DataDictionaryValue'),
        },
      },
    ],
  },
];

export default routes;
