import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'oam',
      authority: ['oam'],
      icon: 'ant-design:team',
      order: 2,
      title: $t('menu.DevOps.DevOps'),
    },
    name: 'DevOps',
    path: '/DevOps',
    redirect: '/DevOps/workOrder/ALARM_LOSS_ORDER',
    children: [
      {
        name: 'DevOpsAlarmDispatch',
        path: '/DevOps/workOrderNew/alarmDispatch',
        component: () =>
          import('#/views/oam/devops/work-order/alarm/dispatch.vue'),
        meta: {
          hideInMenu: true,
          title: '一键派单',
        },
      },
      {
        name: 'DevOpsWorkOrderAlarm',
        path: '/DevOps/workOrder/ALARM_LOSS_ORDER',
        component: () => import('#/views/oam/devops/work-order/alarm/list.vue'),
        meta: {
          title: $t('menu.DevOps.DevOpsWorkOrderAlarm'),
        },
      },
      {
        name: 'DevOpsWorkOrdeInspection',
        path: '/DevOps/workOrder/INSPECTION_ORDER',
        component: () => import('#/views/oam/devops/work-order/index.vue'),
        meta: {
          title: $t('menu.DevOps.DevOpsWorkOrdeInspection'),
        },
      },
      {
        name: 'DevOpsWorkOrderString',
        path: '/DevOps/workOrder/STRING_UPHOLD_ORDER',
        component: () => import('#/views/oam/devops/work-order/index.vue'),
        meta: {
          title: $t('menu.DevOps.DevOpsWorkOrderString'),
        },
      },
      {
        name: 'DevOpsWorkOrderTimeline',
        path: '/DevOps/workOrderTimeline',
        component: () => import('#/views/oam/devops/work-order-timeline/index.vue'),
        meta: {
          title: $t('menu.DevOps.DevOpsWorkOrderTimeline'),
        },
      },
      {
        name: 'DevOpsWorkOrder',
        path: '/DevOps/workOrder',
        component: () => import('#/views/oam/devops/work-order/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrder'),
        },
      },
      {
        name: 'DevOpsMaintenance',
        path: '/DevOps/maintenance',
        component: () => import('#/views/oam/devops/maintenance/index.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsMaintenance'),
        },
      },
      {
        name: 'DevOpsWorkOrderEdit',
        path: '/DevOps/workOrder/edit/:id',
        component: () => import('#/views/oam/devops/work-order/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderEdit'),
        },
      },
      {
        name: 'DevOpsWorkOrderLook',
        path: '/DevOps/workOrder/look/:id',
        component: () => import('#/views/oam/devops/work-order/detail.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderLook'),
        },
      },
      {
        name: 'DevOpsWorkOrderStringEdit',
        path: '/DevOps/workOrderNew/stringEdit/:id',
        component: () => import('#/views/oam/devops/work-order/string-order.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderStringEdit'),
        },
      },
      {
        name: 'DevOpsWorkOrderStringDetail',
        path: '/DevOps/workOrderNew/stringDetail/:id',
        component: () => import('#/views/oam/devops/work-order/string-order.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderStringDetail'),
        },
      },
      {
        name: 'DevOpsWorkOrderStringAudit',
        path: '/DevOps/workOrderNew/stringAudit/:id',
        component: () => import('#/views/oam/devops/work-order/detail.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderStringAudit'),
        },
      },
      {
        name: 'DevOpsWorkOrderInspectionEdit',
        path: '/DevOps/workOrderNew/inspectionEdit/:id',
        component: () => import('#/views/oam/devops/work-order/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderInspectionEdit'),
        },
      },
      {
        name: 'DevOpsWorkOrderInspectionDetail',
        path: '/DevOps/workOrderNew/inspectionDetail/:id',
        component: () => import('#/views/oam/devops/work-order/detail.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderInspectionDetail'),
        },
      },
      {
        name: 'DevOpsWorkOrderAlarmEdit',
        path: '/DevOps/workOrderNew/alarmEdit/:id',
        component: () => import('#/views/oam/devops/work-order/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderAlarmEdit'),
        },
      },
      {
        name: 'DevOpsWorkOrderAlarmDetail',
        path: '/DevOps/workOrderNew/alarmDetail/:id',
        component: () => import('#/views/oam/devops/work-order/alarm/detail.vue'),
        props: { mode: 'view' },
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderAlarmDetail'),
        },
      },
      {
        name: 'DevOpsWorkOrderAlarmAudit',
        path: '/DevOps/workOrderNew/alarmAudit/:id',
        component: () => import('#/views/oam/devops/work-order/alarm/detail.vue'),
        props: { mode: 'audit' },
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsWorkOrderAlarmAudit'),
        },
      },
      {
        name: 'DevOpsAddInspection',
        path: '/DevOps/workOrderNew/addInspection',
        component: () => import('#/views/oam/devops/work-order/edit.vue'),
        meta: {
          hideInMenu: true,
          title: $t('menu.DevOps.DevOpsAddInspection'),
        },
      },
    ],
  },
];

export default routes;
