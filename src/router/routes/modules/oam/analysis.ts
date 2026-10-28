import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'oam',
      authority: ['oam'],
      icon: 'ant-design:pie-chart',
      order: 3,
      title: $t('menu.Analysis.Analysis'),
    },
    name: 'Analysis',
    path: '/Analysis',
    redirect: '/Analysis/powerstation',
    children: [
      {
        name: 'AnalysisPowerStation',
        path: '/Analysis/powerstation',
        component: () => import('#/views/oam/analysis/powerstation/index.vue'),
        meta: {
          order: 1,
          title: $t('menu.Analysis.AnalysisPowerStation'),
        },
      },
      {
        name: 'StringHealth',
        path: '/Analysis/StringHealth/:defaultSiteId?',
        component: () => import('#/views/oam/analysis/string-health/index.vue'),
        meta: {
          order: 4,
          title: $t('menu.Analysis.StringHealth'),
        },
      },
      {
        name: 'StringInverterAnalysis',
        path: '/Analysis/StringInverterAnalysis',
        component: () => import('#/views/oam/analysis/string-analysis/index.vue'),
        meta: {
          order: 3,
          title: $t('menu.Analysis.StringInverterAnalysis'),
        },
      },
      {
        name: 'PowerPlantCleaningAnalysis',
        path: '/Analysis/powerPlantCleaningAnalysis',
        component: () => import('#/views/oam/analysis/cleaning/index.vue'),
        meta: {
          order: 2,
          title: $t('menu.Analysis.PowerPlantCleaningAnalysis'),
        },
      },
      {
        name: 'AnalysisArea',
        path: '/Analysis/area',
        component: () => import('#/views/oam/analysis/area/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.Analysis.AnalysisArea'),
        },
      },
      {
        name: 'AnalysisInverter',
        path: '/Analysis/inverter',
        component: () => import('#/views/oam/analysis/inverter/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.Analysis.AnalysisInverter'),
        },
      },
      {
        name: 'StringDispatch',
        path: '/Analysis/StringDispatch',
        component: () => import('#/views/oam/analysis/string-dispatch/index.vue'),
        meta: {
          hideInMenu: true,
          title: '组串派单',
        },
      },
      {
        name: 'AnalysisString',
        path: '/Analysis/string',
        component: () => import('#/views/oam/analysis/unusual-string/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.Analysis.AnalysisString'),
        },
      },
    ],
  },
];

export default routes;
