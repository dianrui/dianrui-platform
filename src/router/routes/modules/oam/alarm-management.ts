import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'oam',
      hideInMenu: true,
      icon: 'ant-design:warning',
      order: 8,
      title: $t('menu.AlarmManagement.AlarmManagement'),
    },
    name: 'AlarmManagement',
    path: '/AlarmManagement',
    redirect: '/AlarmManagement/alarmClassification',
    children: [
      {
        name: 'AlarmClassification',
        path: '/AlarmManagement/alarmClassification',
        component: () => import('#/views/oam/alarm/classification/index.vue'),
        meta: {
          title: $t('menu.AlarmManagement.AlarmClassification'),
        },
      },
      {
        name: 'AlarmClassificationMapping',
        path: '/AlarmManagement/alarmClassificationMapping',
        component: () => import('#/views/oam/alarm/classification-mapping/index.vue'),
        meta: {
          title: $t('menu.AlarmManagement.AlarmClassificationMapping'),
        },
      },
    ],
  },
];

export default routes;
