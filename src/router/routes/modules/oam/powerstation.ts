import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'oam',
      icon: 'ant-design:unordered-list',
      order: 1,
      title: $t('menu.PowerStation.PowerStation'),
    },
    name: 'PowerStation',
    path: '/PowerStation',
    redirect: '/PowerStation/powerStation',
    children: [
      {
        name: 'PlatformHomepage',
        path: '/PowerStation/platformHomepage',
        component: () =>
          import('#/views/oam/powerstation/platform-homepage/index.vue'),
        meta: {
          authority: ['oam'],
          title: '国内首页',
        },
      },
      {
        name: 'PowerStationPowerStation',
        path: '/PowerStation/powerStation',
        component: () => import('#/views/oam/powerstation/station-dashboard/index.vue'),
        meta: {
          authority: ['oam'],
          title: $t('menu.PowerStation.PowerStationPowerStation'),
        },
      },
      {
        name: 'PowerStationList',
        path: '/PowerStation/powerStationList',
        component: () => import('#/views/oam/powerstation/station/index.vue'),
        meta: {
          authority: ['charging'],
          title: $t('menu.PowerStation.PowerStationList'),
        },
      },
      {
        name: 'PowerStationDevice',
        path: '/PowerStation/device',
        component: () => import('#/views/oam/powerstation/device/index.vue'),
        meta: {
          title: $t('menu.PowerStation.PowerStationDevice'),
        },
      },
      {
        name: 'PowerStationHuaweiPowerstation',
        path: '/PowerStation/huawei/powerstation',
        component: () =>
          import('#/views/oam/powerstation/huawei/powerstation/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.PowerStation.PowerStationHuaweiPowerstation'),
        },
      },
      {
        name: 'PowerStationHuaweiDevice',
        path: '/PowerStation/huawei/device',
        component: () => import('#/views/oam/powerstation/huawei/device/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.PowerStation.PowerStationHuaweiDevice'),
        },
      },
      {
        name: 'PowerStationPowerStationEdit',
        path: '/PowerStation/powerStation/edit/:id',
        component: () => import('#/views/oam/powerstation/station/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.PowerStation.PowerStationPowerStationEdit'),
        },
      },
      {
        name: 'PowerStationDeviceEdit',
        path: '/PowerStation/device/edit/:id',
        component: () => import('#/views/oam/powerstation/device/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.PowerStation.PowerStationDeviceEdit'),
        },
      },
      {
        name: 'PowerStationString',
        path: '/PowerStation/string',
        component: () => import('#/views/oam/powerstation/string/index.vue'),
        meta: {
          title: $t('menu.PowerStation.PowerStationString'),
        },
      },
      {
        name: 'PowerStationStringEdit',
        path: '/PowerStation/string/edit/:id',
        component: () => import('#/views/oam/powerstation/string/edit.vue'),
        meta: {
          hideInMenu: true,
          title: '组串详情',
        },
      },
      {
        name: 'RealTimeMonitoring',
        path: '/PowerStation/RealTimeMonitoring',
        component: () => import('#/views/oam/powerstation/monitor/index.vue'),
        meta: {
          title: $t('menu.PowerStation.RealTimeMonitoring'),
        },
      },
      {
        name: 'deviceMonitor',
        path: '/PowerStation/deviceMonitor',
        component: () =>
          import('#/views/oam/powerstation/device-monitor/index.vue'),
        meta: {
          authority: ['charging'],
          title: $t('menu.PowerStation.deviceMonitor'),
        },
      },
    ],
  },
];

export default routes;
