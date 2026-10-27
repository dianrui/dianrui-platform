import { powerStations } from '#/views/power-station/list/data';

export const stationOptions = powerStations.map((item) => ({
  label: item.name,
  value: item.name,
}));

export const stationNames = powerStations.map((item) => item.name);

export const organizationOptions = [
  { label: '奥飞新能源科技有限公司', value: '奥飞新能源科技有限公司' },
  { label: '江苏奥飞光伏能源有限公司', value: '江苏奥飞光伏能源有限公司' },
  { label: '南通奥飞智慧能源有限公司', value: '南通奥飞智慧能源有限公司' },
  { label: '苏州奥飞新能源有限公司', value: '苏州奥飞新能源有限公司' },
  { label: '常州奥飞能源服务有限公司', value: '常州奥飞能源服务有限公司' },
];

export const organizationNames = organizationOptions.map((item) => item.value);

export const provinceOptions = [
  '江苏省',
  '浙江省',
  '安徽省',
  '山东省',
  '上海市',
].map((item) => ({ label: item, value: item }));

export const statusOptions = {
  payment: [
    { label: '已缴清', value: '已缴清' },
    { label: '未缴费', value: '未缴费' },
    { label: '未缴清', value: '未缴清' },
  ],
  invoice: [
    { label: '已开票', value: '已开票' },
    { label: '未开票', value: '未开票' },
    { label: '开票中', value: '开票中' },
  ],
  yesNo: [
    { label: '是', value: '是' },
    { label: '否', value: '否' },
  ],
  device: [
    { label: '在线', value: '在线' },
    { label: '离线', value: '离线' },
    { label: '告警', value: '告警' },
  ],
};

export const userNames = [
  '张伟',
  '李强',
  '王芳',
  '陈晓明',
  '刘洋',
  '赵敏',
  '周杰',
  '孙浩',
  '吴静',
  '郑凯',
  '冯丽',
  '蒋斌',
];

export const roleNames = ['超级管理员', '运营管理员', '财务专员', '运维专员', '只读用户'];

export const deviceModels = [
  'SUN2000-100KTL-M1',
  'SG110CX',
  'GW75K-MT',
  'DTSU666',
  'HUAWEI SmartLogger',
  'EMS-3000',
  'SUN2000-50KTL-M3',
];

export const deviceTypes = ['逆变器', '电表', '环境监测仪', '储能设备', '数据采集器'];

export const months = [
  '2026-10',
  '2026-09',
  '2026-08',
  '2026-07',
  '2026-06',
  '2026-05',
  '2026-04',
  '2026-03',
];

export const dates = [
  '2026-10-26',
  '2026-10-25',
  '2026-10-24',
  '2026-10-23',
  '2026-10-22',
  '2026-10-21',
  '2026-10-20',
  '2026-10-19',
  '2026-10-18',
  '2026-10-17',
];

export function pick<T>(list: T[], index: number): T {
  return list[index % list.length] as T;
}

export function formatMoney(value: number): string {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatNumber(value: number, digits = 2): string {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const stationSnMap = new Map(
  powerStations.map((item) => [item.name, item.siteno]),
);
