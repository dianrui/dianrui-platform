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
          order: 1,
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
          order: 2,
          title: $t('menu.Statistical.StatisticalCurve'),
        },
      },
      {
        name: 'StatisticalOperationsObjectivesReport',
        path: '/Statistical/operationsObjectivesReport/:defaultFullName?',
        component: () => import('#/views/oam/statistical/objectives-report/index.vue'),
        meta: {
          authority: ['oam'],
          order: 3,
          title: $t('menu.Statistical.StatisticalOperationsObjectivesReport'),
        },
      },
      {
        name: 'StatisticalOperationAndMaintenanceTargetPanel',
        path: '/Statistical/operationAndMaintenanceTargetPanel/:defaultFullName?',
        component: () => import('#/views/oam/statistical/objectives-panel/index.vue'),
        meta: {
          authority: ['oam'],
          order: 4,
          title: $t('menu.Statistical.StatisticalOperationAndMaintenanceTargetPanel'),
        },
      },
    ],
  },
];

export default routes;
