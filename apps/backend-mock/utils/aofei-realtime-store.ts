/**
 * 实时监测（/PowerStation/RealTimeMonitoring）设备树 mock
 *
 * 对齐原站接口：
 * - GET /PowerStation/power_station/getPowerStationDeviceTree?areaLevel=2&query=
 * - GET /PowerStation/power_station/getSiteTreeDeviceList?siteUuid=
 *
 * 数据来源为本项目已有的电站（aofeiStations）与监测设备（aofeiMonitorDevices），
 * 并按电站补齐 4 块计量表 + 8 台逆变器，使设备树与原站一样可直接展开查看实时/历史数据。
 */
import { aofeiMonitorDevices, aofeiStations } from './aofei-pages-store';
import { HARDWARE_MODELS } from './aofei-store';

const pad = (n: number, len = 2) => `${n}`.padStart(len, '0');

export interface StationTreeNode {
  children: null | StationTreeNode[];
  id: string;
  parentuuid: string;
  path: null | string;
  pathDesc: string;
  regionname: string;
  uuid: string;
}

export interface StationDeviceLeaf {
  alarmState: string;
  children: null;
  effective?: number;
  id: string;
  isLeaf: boolean;
  model?: string;
  parentuuid: string;
  path: string;
  pathDesc: string;
  ratedPower?: number;
  regionname: string;
  sn: string;
  typeName: string;
  uuid: string;
}

export interface StationDeviceGroup {
  alarmDeviceCount: number;
  alarmState: null | string;
  children: StationDeviceLeaf[];
  deviceCount: number;
  id: string;
  normalDeviceCount: number;
  offlineDeviceCount: number;
  parentuuid: string;
  path: string;
  pathDesc: string;
  regionname: string;
  uuid: string;
}

/** 省市拆分：电站 provincecitydistrict 形如「浙江省杭州市滨江区」 */
function splitArea(text: string) {
  const provinceMatch = text.match(/^(.+?自治区|.+?特别行政区|.+?省|北京市|天津市|上海市|重庆市)/);
  const province = provinceMatch?.[1] ?? '其他';
  const rest = text.slice(province.length);
  const municipality = ['北京市', '天津市', '上海市', '重庆市'].includes(province);
  const cityMatch = rest.match(/^(.+?自治州|.+?地区|.+?市)/);
  return { city: municipality ? province : (cityMatch?.[1] ?? rest), province };
}

const GAUGE_MODELS = HARDWARE_MODELS.GaugeTable!.hardwareModelVO;
const INVERTER_MODELS = HARDWARE_MODELS.Inverter!.hardwareModelVO;

const INVERTER_RATED_POWER: Record<string, number> = {
  'Ginlong 15KTL': 15_000,
  'SG110CX': 110_000,
  'SUN2000-100KTL': 100_000,
  'SUN2000-30KTL': 30_000,
  '华为 SUN2000-100KTL': 100_000,
  '华为 SUN2000-30KTL': 30_000,
  '锦浪 Ginlong 15KTL': 15_000,
  '阳光电源 SG110CX': 110_000,
};

const TYPE_KEY: Record<'gauge' | 'inverter', string> = {
  gauge: 'gauge',
  inverter: 'inverter',
};

const TYPE_TITLE: Record<'gauge' | 'inverter', string> = {
  gauge: '计量表',
  inverter: '逆变器',
};

function stationAlarmState(stationIndex: number, deviceIndex: number) {
  if ((stationIndex + deviceIndex) % 11 === 0) {
    return 'Offline';
  }
  if ((stationIndex + deviceIndex) % 13 === 0) {
    return 'Alarm';
  }
  return 'Normal';
}

/** 每个电站的设备（真实设备 + 补齐到 4 计量表 / 8 逆变器） */
function stationDevices(station: { name: string; uuid: string }, stationIndex: number) {
  const gauges = aofeiMonitorDevices.filter(
    (d) => d.powerStationUuid === station.uuid && d.deviceType === 'gauge',
  );
  const inverters = aofeiMonitorDevices.filter(
    (d) => d.powerStationUuid === station.uuid && d.deviceType === 'inverter',
  );

  const result: Array<{
    alarmState: string;
    effective?: number;
    id: string;
    model: string;
    name: string;
    ratedPower?: number;
    sn: string;
    type: 'gauge' | 'inverter';
  }> = [];

  gauges.forEach((d) => {
    result.push({
      alarmState: d.alarmstate,
      effective: d.effective,
      id: d.id,
      model: d.model,
      name: d.name,
      ratedPower: d.value,
      sn: d.sn,
      type: 'gauge',
    });
  });
  inverters.forEach((d) => {
    result.push({
      alarmState: d.alarmstate,
      effective: d.effective,
      id: d.id,
      model: d.model,
      name: d.name,
      ratedPower: INVERTER_RATED_POWER[d.model] ?? d.value,
      sn: d.sn,
      type: 'inverter',
    });
  });

  for (let i = gauges.length; i < 4; i++) {
    const model = GAUGE_MODELS[(stationIndex + i) % GAUGE_MODELS.length]!.modelname;
    const sn = `GT9${pad(stationIndex + 1)}${pad(i + 1)}`;
    result.push({
      alarmState: stationAlarmState(stationIndex, i),
      id: `mon-gt-syn-${sn}`,
      model,
      name: `${pad(i + 1)}号计量表`,
      sn,
      type: 'gauge',
    });
  }

  for (let i = inverters.length; i < 8; i++) {
    const model = INVERTER_MODELS[(stationIndex + i) % INVERTER_MODELS.length]!.modelname;
    const sn = `INV9${pad(stationIndex + 1)}${pad(i + 1)}`;
    result.push({
      alarmState: stationAlarmState(stationIndex, i),
      effective: Math.round((3 + ((stationIndex * 7 + i) % 20) / 10) * 10) / 10,
      id: `mon-inv-syn-${sn}`,
      model,
      name: `${pad(i + 1)}号逆变器`,
      ratedPower: INVERTER_RATED_POWER[model] ?? 50_000,
      sn,
      type: 'inverter',
    });
  }

  return result;
}

/** 省 → 市 → 电站 三级树（areaLevel=2），query 过滤电站名/市名/省名 */
export function buildStationDeviceTree(query?: string): StationTreeNode[] {
  const keyword = (query ?? '').trim().toLowerCase();
  const provinceMap = new Map<string, StationTreeNode>();
  const cityMap = new Map<string, StationTreeNode>();

  aofeiStations.forEach((station) => {
    const area = splitArea(station.provincecitydistrict);
    if (
      keyword &&
      !station.name.toLowerCase().includes(keyword) &&
      !area.city.toLowerCase().includes(keyword) &&
      !area.province.toLowerCase().includes(keyword)
    ) {
      return;
    }

    let province = provinceMap.get(area.province);
    if (!province) {
      province = {
        children: [],
        id: `prov-${area.province}`,
        parentuuid: '0',
        path: `0/${area.province}`,
        pathDesc: area.province,
        regionname: area.province,
        uuid: `prov-${area.province}`,
      };
      provinceMap.set(area.province, province);
    }

    const cityKey = `${area.province}-${area.city}`;
    let city = cityMap.get(cityKey);
    if (!city) {
      city = {
        children: [],
        id: `city-${cityKey}`,
        parentuuid: province.uuid,
        path: `${province.path}/${area.city}`,
        pathDesc: `${area.province}-${area.city}`,
        regionname: area.city,
        uuid: `city-${cityKey}`,
      };
      cityMap.set(cityKey, city);
      province.children!.push(city);
    }

    city.children!.push({
      children: null,
      id: station.uuid,
      parentuuid: city.uuid,
      path: null,
      pathDesc: `${city.pathDesc}-${station.name}`,
      regionname: station.name,
      uuid: station.uuid,
    });
  });

  return [...provinceMap.values()];
}

/** 电站下的设备类型分组：计量表、逆变器 */
export function buildStationDeviceGroups(siteUuid: string): StationDeviceGroup[] {
  const stationIndex = aofeiStations.findIndex((s) => s.uuid === siteUuid);
  if (stationIndex < 0) {
    return [];
  }
  const station = aofeiStations[stationIndex]!;
  const devices = stationDevices(station, stationIndex);

  const order: Array<'gauge' | 'inverter'> = ['gauge', 'inverter'];
  return order
    .map((type) => {
      const typeKey = TYPE_KEY[type];
      const title = TYPE_TITLE[type];
      const groupId = `type-${siteUuid}-${typeKey}`;
      const children = devices
        .filter((d) => d.type === type)
        .map<StationDeviceLeaf>((d) => ({
          alarmState: d.alarmState,
          children: null,
          effective: d.effective,
          id: d.id,
          isLeaf: true,
          model: d.model,
          parentuuid: groupId,
          path: `${siteUuid}/${typeKey}/${d.sn}`,
          pathDesc: `${station.name}-${title}-${d.name}`,
          ratedPower: d.ratedPower,
          regionname: d.name,
          sn: d.sn,
          typeName: title,
          uuid: d.id,
        }));
      return {
        alarmDeviceCount: children.filter((d) => d.alarmState === 'Alarm').length,
        alarmState: null,
        children,
        deviceCount: children.length,
        id: groupId,
        normalDeviceCount: children.filter((d) => d.alarmState === 'Normal').length,
        offlineDeviceCount: children.filter((d) => d.alarmState === 'Offline').length,
        parentuuid: siteUuid,
        path: `${siteUuid}/${typeKey}`,
        pathDesc: `${station.name}-${title}`,
        regionname: title,
        uuid: groupId,
      };
    })
    .filter((group) => group.children.length > 0);
}
