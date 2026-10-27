/**
 * 设备监测页面本地 mock 数据与通用工具。
 *
 * 数据字段参考真实站点：
 * - 电站卡片字段：name / address / powerstationalarmstate（正常、告警、离线）
 * - 设备卡片字段：name / sn / title（设备类型）/ alarmstate
 * - 平台设备类型：计量表、逆变器、摄像头、市电监测、干刷机器人
 */

export type MonitorDeviceType =
  | '计量表'
  | '逆变器'
  | '摄像头'
  | '市电监测'
  | '干刷机器人';

export type MonitorStatus = '正常' | '告警' | '离线';

export interface StationItem {
  address: string;
  capacity: number;
  name: string;
  status: MonitorStatus;
  uuid: string;
}

export interface DeviceItem {
  /** 当日有效利用时长（h），逆变器设备信息展示 */
  effective?: number;
  id: string;
  model: string;
  name: string;
  /** 额定输出功率（W），逆变器设备信息展示 */
  ratedPower?: number;
  /** 干刷机器人实时状态 */
  realtimeState?: string;
  sn: string;
  stationUuid: string;
  status: MonitorStatus;
  type: MonitorDeviceType;
}

export const deviceTypes: MonitorDeviceType[] = [
  '计量表',
  '逆变器',
  '摄像头',
  '市电监测',
  '干刷机器人',
];

const stationSeed: Array<[string, string?]> = [
  ['梁家庄收费站'],
  ['长治北互通'],
  ['临汾收费站'],
  ['长平路产维护站'],
  ['新丽都三期项目B7屋顶110KW', '山西省临汾市洪洞县大槐树镇好太太晾衣机'],
  ['端氏收费站'],
  ['朔州西互通'],
  ['广灵服务区北区'],
  ['新荣北互通'],
  ['广灵服务区南区'],
  ['灵丘服务区南区'],
  ['西贾互通'],
  ['兴县服务区西区'],
  ['义井互通（边坡）'],
  ['云中山隧道'],
  ['洪洞新丽都(1期)增容60kW', '临汾洪洞新丽都装饰城'],
  ['和顺服务区2期'],
  ['新丽都三期项目A7屋顶110KW', '山西省临汾市洪洞县大槐树镇好太太晾衣机'],
  ['大营服务区西区'],
  ['临县西服务区北区'],
  ['临县北收费站'],
  ['白文服务区东区'],
  ['临汾锦悦城1号楼屋顶', '山西省临汾市尧都区尧庙镇锦悦城'],
  ['北柴收费站'],
  ['御西收费站'],
  ['山阴北互通'],
  ['平型关收费站'],
  ['100mw郑庄互通'],
  ['洪洞新丽都电站一期3-1', '山西省临汾市洪洞县大槐树镇八维教育'],
  ['黎城互通'],
];

export const stations: StationItem[] = stationSeed.map(([name, address], index) => ({
  address: address ?? '',
  capacity: [1, 110, 60, 65340, 64800][index % 5] ?? 1,
  name,
  status: '正常',
  uuid: `station-${index + 1}`,
}));

/** 真实站点采集到的华为逆变器 SN，作为设备 SN 种子 */
const inverterSns = [
  'GW_NKETCJH17V',
  'GW_PEKDCLC0KL',
  'GW_PEKDCLC0L6',
  'GW_DUK0BLN08S',
  'GW_PEKDCLC0KJ',
  'GW_NKEUCKF0KX',
  'GW_GDNAF3P041',
  'GW_GDNAF3M025',
  'GW_GDNAF3P043',
  'GW_NKEUCKF014',
  'GW_PEKDCLC0E8',
  'GW_GDN0D7X01Y',
  'GW_XKK9CLS0EH',
  'GW_PFK6CE90MK',
];

const meterNames = ['总表', '光伏表', '上网表', '发电表'];

const statusPattern: MonitorStatus[] = ['正常', '正常', '告警', '正常', '离线', '正常'];

const typeIndexMap: Record<MonitorDeviceType, number> = {
  计量表: 0,
  逆变器: 1,
  摄像头: 2,
  市电监测: 3,
  干刷机器人: 4,
};

function deviceStatus(
  stationIndex: number,
  type: MonitorDeviceType,
  index: number,
): MonitorStatus {
  // 首个站点刻意覆盖三种通讯状态，便于查看状态标签与空/离线表现
  if (stationIndex === 0 && type === '逆变器') {
    return (['正常', '告警', '正常', '离线'] as MonitorStatus[])[index] ?? '正常';
  }
  const seed =
    (stationIndex * 3 + typeIndexMap[type] * 5 + index) % statusPattern.length;
  return statusPattern[seed] ?? '正常';
}

export function buildDevices(
  station: StationItem,
  stationIndex: number,
): DeviceItem[] {
  const devices: DeviceItem[] = [];

  // 计量表：总表 / 光伏表 / 上网表 / 发电表
  for (let index = 0; index < 4; index += 1) {
    devices.push({
      id: `${station.uuid}-meter-${index}`,
      model: 'DTSU666',
      name: meterNames[index] ?? `计量表${index + 1}`,
      sn: `25230497${String(719 + stationIndex * 4 + index).padStart(3, '0')}`,
      stationUuid: station.uuid,
      status: deviceStatus(stationIndex, '计量表', index),
      type: '计量表',
    });
  }

  // 逆变器：设备名称沿用真实站点的 SN 命名
  const inverterCount = stationIndex === 4 ? 1 : 4;
  for (let index = 0; index < inverterCount; index += 1) {
    const sn =
      inverterSns[(stationIndex * 4 + index) % inverterSns.length] ??
      `GW_DEV${stationIndex}${index}`;
    devices.push({
      effective: Number((4.8 + ((stationIndex + index) % 9) * 0.24).toFixed(2)),
      id: `${station.uuid}-inverter-${index}`,
      model: 'SUN2000-100KTL-M1',
      name: sn,
      ratedPower: 100_000,
      sn,
      stationUuid: station.uuid,
      status: deviceStatus(stationIndex, '逆变器', index),
      type: '逆变器',
    });
  }

  // 摄像头：部分站点配置，便于复现“暂无数据”空状态
  if (stationIndex % 3 === 0) {
    for (let index = 0; index < 2; index += 1) {
      devices.push({
        id: `${station.uuid}-camera-${index}`,
        model: 'DS-2CD3T46WDV3-L',
        name: `摄像头-0${index + 1}`,
        sn: `3201170${String(8 + stationIndex * 2 + index).padStart(3, '0')}`,
        stationUuid: station.uuid,
        status: deviceStatus(stationIndex, '摄像头', index),
        type: '摄像头',
      });
    }
  }

  // 市电监测
  if (stationIndex % 4 === 0) {
    devices.push({
      id: `${station.uuid}-municipal-0`,
      model: 'GW-PM100',
      name: '市电监测',
      sn: `PM2024${String(1000 + stationIndex).slice(-4)}`,
      stationUuid: station.uuid,
      status: deviceStatus(stationIndex, '市电监测', 0),
      type: '市电监测',
    });
  }

  // 干刷机器人
  if (stationIndex % 5 === 0) {
    devices.push({
      id: `${station.uuid}-robot-0`,
      model: 'GBR-1200',
      name: '干刷机器人',
      realtimeState: stationIndex === 0 ? '待机' : '运行中',
      sn: `GBR2024${String(2000 + stationIndex).slice(-4)}`,
      stationUuid: station.uuid,
      status: deviceStatus(stationIndex, '干刷机器人', 0),
      type: '干刷机器人',
    });
  }

  return devices;
}

export function statusTagColor(status: MonitorStatus): string {
  if (status === '正常') return 'green';
  if (status === '告警') return 'orange';
  return 'red';
}

export function hashSeed(text: string): number {
  let seed = 7;
  for (let index = 0; index < text.length; index += 1) {
    seed = (seed * 31 + text.charCodeAt(index)) % 100_000_007;
  }
  return seed;
}

export function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString('zh-CN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

export function round(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** 市电监测状态筛选 */
export const municipalStatusOptions = [
  { label: '全部', value: '全部' },
  { label: '正常', value: '正常' },
  { label: '告警', value: '告警' },
  { label: '离线', value: '离线' },
];

/** 表格每页条数选项，与列表页保持一致 */
export const pageSizeOptions = [10, 20, 50].map((value) => ({
  label: `${value} 条/页`,
  value,
}));
