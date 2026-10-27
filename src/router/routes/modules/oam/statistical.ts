import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'oam',
      icon: 'ant-design:area-chart',
      order: 4,
      title: $t('menu.Statistical.Statistical'),
    },
    name: 'Statistical',
    path: '/Statistical',
    redirect: '/Statistical/powerGeneration',
    children: [
      {
        name: 'StatisticalPowerGeneration',
        path: '/Statistical/powerGeneration',
        component: () => import('#/views/oam/statistical/power-generation/index.vue'),
        meta: {
          title: $t('menu.Statistical.StatisticalPowerGeneration'),
        },
      },
      {
        name: 'StatisticalAlarm',
        path: '/Statistical/alarm',
        component: () => import('#/views/oam/statistical/alarm/index.vue'),
        meta: {
          authority: ['oam'],
          hideInMenu: true,
          title: $t('menu.Statistical.StatisticalAlarm'),
        },
      },
      {
        name: 'StatisticalWorkOrder',
        path: '/Statistical/workOrder',
        component: () => import('#/views/oam/statistical/work-order/index.vue'),
        meta: {
          authority: ['oam'],
          hideInMenu: true,
          title: $t('menu.Statistical.StatisticalWorkOrder'),
        },
      },
      {
        name: 'StatisticalEarning',
        path: '/Statistical/earning',
        component: () => import('#/views/oam/statistical/earning/index.vue'),
        meta: {
          authority: ['oam'],
          hideInMenu: true,
          title: $t('menu.Statistical.StatisticalEarning'),
        },
      },
      {
        name: 'StatisticalEmissionReduction',
        path: '/Statistical/emissionReduction',
        component: () => import('#/views/oam/statistical/emission/index.vue'),
        meta: {
          authority: ['oam'],
          hideInMenu: true,
          title: $t('menu.Statistical.StatisticalEmissionReduction'),
        },
      },
      {
        name: 'StatisticalCurve',
        path: '/Statistical/curve',
        component: () => import('#/views/oam/statistical/curve/index.vue'),
        meta: {
          authority: ['oam'],
          hideInMenu: true,
          title: $t('menu.Statistical.StatisticalCurve'),
        },
      },
    ],
  },
];

export default routes;
