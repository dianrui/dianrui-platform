import type { RouteRecordRaw } from 'vue-router';

const list = () => import('#/views/power-station/list/index.vue');
const platformHomepage = () =>
  import('#/views/power-station/pages/platform-homepage/index.vue');
const tablePage = () => import('#/views/power-station/table-page.vue');
const statPage = () => import('#/views/power-station/stat-page.vue');
const powerGeneration = () => import('#/views/power-station/stat/power-generation.vue');
const realtime = () => import('#/views/power-station/device/realtime.vue');
const deviceMonitor = () => import('#/views/power-station/device/monitor.vue');
const deviceEdit = () => import('#/views/power-station/device/edit.vue');
const chargeEnergy = () => import('#/views/power-station/charge/energy.vue');
const chargeBilling = () => import('#/views/power-station/charge/billing.vue');
const deviceList = () => import('#/views/power-station/pages/device-list/index.vue');
const chargeAging = () => import('#/views/power-station/pages/charge-aging/index.vue');
const chargeLiquidated = () => import('#/views/power-station/pages/charge-liquidated/index.vue');
const chargeSetting = () => import('#/views/power-station/pages/charge-setting/index.vue');
const chargeOngrid = () => import('#/views/power-station/pages/charge-ongrid/index.vue');
const configPrice = () => import('#/views/power-station/pages/config-price/index.vue');
const configGrid = () => import('#/views/power-station/pages/config-grid/index.vue');
const systemOrgan = () => import('#/views/power-station/pages/system-organ/index.vue');
const systemAccount = () => import('#/views/power-station/pages/system-account/index.vue');
const systemRole = () => import('#/views/power-station/pages/system-role/index.vue');


/**
 * 光伏营账平台菜单
 *
 * 菜单结构参考目标站点左侧导航：
 * 电站管理 / 电费管理 / 统计报表 / 系统配置 / 系统管理
 * 当前账号无权限的页面保留路由但隐藏菜单，便于按 URL 直接查看。
 */
const routes: RouteRecordRaw[] = [
  {
    meta: {
      platform: 'charging',
      icon: 'ant-design:unordered-list-outlined',
      order: 1,
      title: '电站管理',
    },
    name: 'PowerStation',
    path: '/PowerStation',
    children: [
      {
        name: 'PlatformHomepage',
        path: '/PowerStation/platformHomepage',
        component: platformHomepage,
        meta: {
          icon: 'ant-design:home-outlined',
          order: 0,
          title: '国内首页',
        },
      },
      {
        name: 'PowerStationList',
        path: '/PowerStation/powerStationList',
        component: list,
        meta: {
          affixTab: true,
          icon: 'ant-design:profile-outlined',
          order: 1,
          title: '电站列表',
        },
      },
      {
        name: 'PowerStationDevice',
        path: '/PowerStation/device',
        component: deviceList,
        meta: {
          icon: 'ant-design:cluster-outlined',
          order: 2,
          title: '设备列表',
        },
      },
      {
        name: 'PowerStationDeviceEdit',
        path: '/PowerStation/device/edit/:id',
        component: deviceEdit,
        meta: {
          hideInMenu: true,
          order: 6,
          title: '设备信息',
        },
      },
      {
        name: 'PowerStationString',
        path: '/PowerStation/string',
        component: tablePage,
        meta: {
          hideInMenu: true,
          icon: 'ant-design:apartment-outlined',
          order: 3,
          title: '组串信息',
        },
      },
      {
        name: 'PowerStationRealTimeMonitoring',
        path: '/PowerStation/RealTimeMonitoring',
        component: realtime,
        meta: {
          hideInMenu: true,
          icon: 'ant-design:dashboard-outlined',
          order: 4,
          title: '实时监测',
        },
      },
      {
        name: 'PowerStationDeviceMonitor',
        path: '/PowerStation/deviceMonitor',
        component: deviceMonitor,
        meta: {
          icon: 'ant-design:fund-projection-screen-outlined',
          order: 5,
          title: '设备监测',
        },
      },
    ],
  },
  {
    meta: {
      platform: 'charging',
      icon: 'ant-design:bar-chart-outlined',
      order: 3,
      title: '统计报表',
    },
    name: 'Statistical',
    path: '/Statistical',
    children: [
      {
        name: 'StatisticalPowerGeneration',
        path: '/Statistical/powerGeneration',
        component: powerGeneration,
        meta: { order: 1, title: '发电量统计' },
      },
      {
        name: 'StatisticalAlarm',
        path: '/Statistical/alarm',
        component: statPage,
        meta: { hideInMenu: true, order: 2, title: '告警统计' },
      },
      {
        name: 'StatisticalWorkOrder',
        path: '/Statistical/workOrder',
        component: statPage,
        meta: { hideInMenu: true, order: 3, title: '工单统计' },
      },
      {
        name: 'StatisticalEarning',
        path: '/Statistical/earning',
        component: statPage,
        meta: { hideInMenu: true, order: 4, title: '收益统计' },
      },
      {
        name: 'StatisticalEmissionReduction',
        path: '/Statistical/emissionReduction',
        component: statPage,
        meta: { hideInMenu: true, order: 5, title: '减排统计' },
      },
      {
        name: 'StatisticalCurve',
        path: '/Statistical/curve',
        component: statPage,
        meta: { hideInMenu: true, order: 6, title: '发电曲线' },
      },
    ],
  },
  {
    meta: {
      platform: 'charging',
      icon: 'ant-design:account-book-outlined',
      order: 2,
      title: '电费管理',
    },
    name: 'Charge',
    path: '/Charge',
    children: [
      {
        name: 'ChargeEnergy',
        path: '/Charge/energy',
        component: chargeEnergy,
        meta: { order: 1, title: '用电量确认单' },
      },
      {
        name: 'ChargeEnergyDetail',
        path: '/Charge/energy/detail/:id',
        component: () => import('#/views/power-station/charge/energy-detail.vue'),
        meta: { hideInMenu: true, title: '用电量确认单详情' },
      },
      {
        name: 'ChargeBilling',
        path: '/Charge/billing',
        component: chargeBilling,
        meta: { order: 2, title: '电费账单' },
      },
      {
        name: 'ChargeBillingDetail',
        path: '/Charge/billing/detail/:id',
        component: () =>
          import('#/views/power-station/charge/bill-detail.vue'),
        meta: { hideInMenu: true, title: '节能电费账单详情' },
      },
      {
        name: 'ChargeAging',
        path: '/Charge/aging',
        component: chargeAging,
        meta: { order: 3, title: '账龄统计' },
      },
      {
        name: 'ChargeLiquidated',
        path: '/Charge/liquidated',
        component: chargeLiquidated,
        meta: { order: 4, title: '违约金管理' },
      },
      {
        name: 'ChargeSetting',
        path: '/Charge/setting',
        component: chargeSetting,
        meta: { order: 5, title: '计费管理' },
      },
      {
        name: 'ChargeOngrid',
        path: '/Charge/ongrid',
        component: chargeOngrid,
        meta: { order: 6, title: '上网电量结算统计' },
      },
    ],
  },
  {
    meta: {
      platform: 'charging',
      icon: 'ant-design:money-collect-outlined',
      order: 4,
      title: '系统配置',
    },
    name: 'SysConfig',
    path: '/SysConfig',
    children: [
      {
        name: 'SysConfigElectricityPrice',
        path: '/SysConfig/electricityPrice',
        component: configPrice,
        meta: { order: 1, title: '电价配置' },
      },
      {
        name: 'SysConfigOnlinePrice',
        path: '/SysConfig/onlinePrice',
        component: tablePage,
        meta: { hideInMenu: true, order: 2, title: '上网电价' },
      },
      {
        name: 'SysConfigGridConnection',
        path: '/SysConfig/gridConnection',
        component: configGrid,
        meta: { order: 3, title: '购电方信息' },
      },
    ],
  },
  {
    meta: {
      platform: 'charging',
      icon: 'ant-design:setting-outlined',
      order: 5,
      title: '系统管理',
    },
    name: 'System',
    path: '/System',
    children: [
      {
        name: 'SystemSettlementOrgan',
        path: '/System/settlementOrgan',
        component: systemOrgan,
        meta: { order: 1, title: '结算组织' },
      },
      {
        name: 'SystemAccount',
        path: '/System/account',
        component: systemAccount,
        meta: { order: 2, title: '账号管理' },
      },
      {
        name: 'SystemRole',
        path: '/System/role',
        component: systemRole,
        meta: { order: 3, title: '角色管理' },
      },
      {
        name: 'SystemLogAction',
        path: '/System/log/action',
        component: tablePage,
        meta: { hideInMenu: true, order: 4, title: '操作日志' },
      },
      {
        name: 'SystemLogLogin',
        path: '/System/log/login',
        component: tablePage,
        meta: { hideInMenu: true, order: 5, title: '登录日志' },
      },
    ],
  },
  {
    name: 'Profile',
    path: '/profile',
    component: () => import('#/views/_core/profile/index.vue'),
    meta: {
      hideInMenu: true,
      icon: 'lucide:user',
      title: '个人中心',
    },
  },
];

export default routes;
