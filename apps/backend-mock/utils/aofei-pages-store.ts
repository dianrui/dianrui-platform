/**
 * 菜单各页面（电站/分析/统计/电费/运维/配置/系统/告警）的 mock 数据
 * 结构与 public.aofeine.com 原站各页面表格列对齐
 */
import {
  aofeiDevices,
  HARDWARE_MODELS,
  POWERSTATIONS,
} from './aofei-store';

const pad = (n: number, len = 2) => `${n}`.padStart(len, '0');

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length]!;
}

export const PROVINCES = [
  { province: '浙江省', city: '杭州市', district: '滨江区' },
  { province: '浙江省', city: '宁波市', district: '慈溪市' },
  { province: '江苏省', city: '苏州市', district: '工业园区' },
  { province: '安徽省', city: '合肥市', district: '肥东县' },
  { province: '上海市', city: '上海市', district: '临港新片区' },
  { province: '内蒙古自治区', city: '乌兰察布市', district: '商都县' },
  { province: '内蒙古自治区', city: '乌兰察布市', district: '商都县' },
  { province: '山西省', city: '大同市', district: '云冈区' },
  { province: '陕西省', city: '渭南市', district: '大荔县' },
  { province: '山东省', city: '潍坊市', district: '寒亭区' },
];

const PERSONS = ['张伟', '王芳', '李强', '刘洋', '陈静', '杨帆'];

/** 工单转派可选人员（工作负责人 / 接单人） */
export const aofeiWorkOrderPersons = PERSONS.map((fullName, index) => ({
  fullName,
  uuid: `person-${index + 1}`,
}));
const ORGANS = ['浙江奥伏能源有限公司', '宁波奥伏新能源有限公司', '上海奥伏电力有限公司'];

// ---------------------------------------------------------------- 电站列表

export interface AofeiStationRow {
  address: string;
  builddate: string;
  chargeperson: string;
  gridsupplypointvoltage: string;
  id: string;
  installcapacity: number;
  investmentTotal: number;
  name: string;
  phone: string;
  powergenerationmode: string;
  powerstationtype: string;
  province: string;
  provincecitydistrict: string;
  siteno: string;
  uuid: string;
  [key: string]: any;
}

export const aofeiStations: AofeiStationRow[] = POWERSTATIONS.map((ps, i) => {
  const p = pick(PROVINCES, i);
  return {
    address: `${p.province}${p.city}${p.district}某某路${i + 1}号`,
    builddate: `2023-${pad(i + 1)}-15`,
    chargeperson: pick(PERSONS, i),
    gridsupplypointvoltage: pick(['10kV', '20kV', '35kV'], i),
    id: ps.uuid,
    installcapacity: 500 + i * 350,
    investmentTotal: 300 + i * 180,
    name: ps.name,
    phone: `139${pad(57000000 + i * 111111, 8)}`,
    powergenerationmode: pick(['UserInternet', 'Use', 'Internet'], i),
    powerstationtype: pick(['Centralization', 'Distributed'], i),
    province: p.province,
    provincecitydistrict: `${p.province}${p.city}${p.district}`,
    siteno: `PS-${pad(i + 1, 4)}`,
    uuid: ps.uuid,
  };
});

// ---------------------------------------------------------------- 区域-电站树

export interface AofeiAreaSiteNode {
  children?: AofeiAreaSiteNode[] | null;
  count: number;
  id: string;
  parentuuid: string;
  path: string;
  pathDesc: string;
  regionname: string;
  suggestCleaned?: string;
  uuid: string;
  [key: string]: any;
}

export function buildAreaSiteTree(): AofeiAreaSiteNode[] {
  const provinces = new Map<string, AofeiAreaSiteNode>();
  const cities = new Map<string, AofeiAreaSiteNode>();
  const districts = new Map<string, AofeiAreaSiteNode>();

  aofeiStations.forEach((station, i) => {
    const p = pick(PROVINCES, i);
    let province = provinces.get(p.province);
    if (!province) {
      province = {
        children: [],
        count: 0,
        id: `prov-${p.province}`,
        parentuuid: '0',
        path: `0/${p.province}`,
        pathDesc: p.province,
        regionname: p.province,
        uuid: `prov-${p.province}`,
      };
      provinces.set(p.province, province);
    }

    let city = cities.get(`${p.province}-${p.city}`);
    if (!city) {
      city = {
        children: [],
        count: 0,
        id: `city-${p.province}-${p.city}`,
        parentuuid: province.uuid,
        path: `${province.path}/${p.city}`,
        pathDesc: `${p.province}-${p.city}`,
        regionname: p.city,
        uuid: `city-${p.province}-${p.city}`,
      };
      cities.set(`${p.province}-${p.city}`, city);
      province.children!.push(city);
    }

    let district = districts.get(`${p.province}-${p.city}-${p.district}`);
    if (!district) {
      district = {
        children: [],
        count: 0,
        id: `district-${p.province}-${p.city}-${p.district}`,
        parentuuid: city.uuid,
        path: `${city.path}/${p.district}`,
        pathDesc: `${city.pathDesc}-${p.district}`,
        regionname: p.district,
        uuid: `district-${p.province}-${p.city}-${p.district}`,
      };
      districts.set(`${p.province}-${p.city}-${p.district}`, district);
      city.children!.push(district);
    }

    district.children!.push({
      children: null,
      count: 0,
      id: station.uuid,
      parentuuid: district.uuid,
      path: `${district.path}/${station.uuid}`,
      pathDesc: `${district.pathDesc}-${station.name}`,
      regionname: station.name,
      uuid: station.uuid,
    });
    province.count += 1;
    city.count += 1;
    district.count += 1;
  });

  return [...provinces.values()];
}

// ---------------------------------------------------------------- 清洗日志

export interface AofeiCleanLogRow {
  endTime: string;
  id: string;
  siteUuid: string;
  startTime: string;
}

export const aofeiCleanLogs: AofeiCleanLogRow[] = aofeiStations
  .filter((_, i) => i === 1 || i === 3)
  .map((station, i) => ({
    endTime: `2026-09-${pad(20 + i)} 17:00:00`,
    id: `clean-${i + 1}`,
    siteUuid: station.uuid,
    startTime: `2026-09-${pad(20 + i)} 09:00:00`,
  }));

// ---------------------------------------------------------------- 组串信息

export interface AofeiStringDetailRow {
  coefficient: number;
  deviceName: string;
  id: string;
  maxModulePower: number;
  moduleOpenCircuitVoltage: number;
  moduleQuantity: number;
  moduleShortCircuitCurrent: number;
  optimalModuleOperatingCurrent: number;
  optimalModuleOperatingVoltage: number;
  pvIndex: string;
  pvType: string;
  remark: string;
  siteName: string;
  sn: string;
  stringCapacity: number;
  [key: string]: any;
}

export const aofeiStringDetails: AofeiStringDetailRow[] = (() => {
  const rows: AofeiStringDetailRow[] = [];
  for (let d = 1; d <= 6; d++) {
    for (let p = 1; p <= 6; p++) {
      const quantity = 18 + (p % 3) * 4;
      rows.push({
        coefficient: 1,
        deviceName: `${pad(d)}号逆变器`,
        id: `sd-${d}-${p}`,
        maxModulePower: 550,
        moduleOpenCircuitVoltage: 49.8,
        moduleQuantity: quantity,
        moduleShortCircuitCurrent: 14.2,
        optimalModuleOperatingCurrent: 13.1,
        optimalModuleOperatingVoltage: 41.5,
        pvIndex: `PV${p}`,
        pvType: p % 4 === 0 ? 'Unfeasible' : 'Feasible',
        remark: p === 2 && d % 2 === 0 ? '组件老化，建议更换' : '',
        siteName: pick(POWERSTATIONS, d - 1).name,
        sn: `INV2024030${pad(d)}`,
        stringCapacity: quantity * 550,
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 实时监测

export interface AofeiRealtimeRow {
  ac: number;
  alarmState: string;
  dc: number;
  e: number;
  eff: number;
  freq: number;
  i: number;
  name: string;
  p: number;
  pf: number;
  q: number;
  sn: string;
  temp: number;
  time: string;
  u: number;
  [key: string]: any;
}

export const aofeiRealtimeRows: AofeiRealtimeRow[] = (() => {
  const rows: AofeiRealtimeRow[] = [];
  for (let d = 1; d <= 12; d++) {
    const h = 10 + (d % 6);
    rows.push({
      ac: 380 + (d % 5),
      alarmState: d === 5 ? 'Alarm' : d === 9 ? 'Offline' : 'Normal',
      dc: 700 + d * 12,
      e: 120 + d * 26,
      eff: 96 + (d % 4) * 0.6,
      freq: 50,
      i: 18 + d * 1.5,
      name: `${pad(d)}号逆变器`,
      p: 40 + d * 5,
      pf: 0.98,
      q: 5 + (d % 3),
      sn: `INV2024030${pad(d)}`,
      temp: 35 + (d % 8),
      time: `2026-10-${pad(20 + (d % 5))} ${pad(h)}:30:00`,
      u: 320 + d * 3,
    });
  }
  return rows;
})();

// ---------------------------------------------------------------- 区域分析

export interface AofeiAreaRow {
  areaHour: number;
  DoYouRecommendCleaning: string;
  exceptionPowerGeneration: number;
  finalHealth: number;
  fullLoadHour: number;
  installcapacity: number;
  lastCleanDate: string;
  month: string;
  powerGeneration: number;
  provincecitydistrict: string;
  siteName: string;
  [key: string]: any;
}

export const aofeiAreaRows: AofeiAreaRow[] = POWERSTATIONS.map((ps, i) => {
  const p = pick(PROVINCES, i);
  return {
    areaHour: 92 + i * 3,
    DoYouRecommendCleaning: i % 3 === 0 ? '是' : '否',
    exceptionPowerGeneration: 120 + i * 40,
    finalHealth: 88 + i * 2,
    fullLoadHour: 96 + i * 3,
    installcapacity: 500 + i * 350,
    lastCleanDate: `2026-0${(i % 9) + 1}-10`,
    month: '2026-09',
    powerGeneration: 52000 + i * 9000,
    provincecitydistrict: `${p.province}${p.city}${p.district}`,
    siteName: ps.name,
  };
});

// ---------------------------------------------------------------- 电站清洗分析

/** 清洗分析的基准日，与页面默认查询的“昨天”保持一致 */
export const CLEANING_LATEST_DATE = '2026-10-27';

const CLEANING_CAPACITIES = [500, 850, 1200, 1550, 1900, 2250, 2600, 2950, 3300, 3650];
const CLEANING_PRICES = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85];
const CLEANING_POLLUTION = [0.031, 0.047, 0.064, 0.081, 0.098, 0.115, 0.132, 0.149, 0.166, 0.183];
const CLEANING_RECOMMEND = [true, false, true, false, true, false, true, false, true, false];
const CLEANING_LOSS_BASE = [820, 1080, 1340, 1600, 1880, 2140, 2400, 2680, 2940, 3200];
const CLEANING_LAST_CLEAN = [
  '2026-10-12 09:00:00',
  '2026-09-28 10:30:00',
  '2026-10-08 08:40:00',
  '2026-09-21 09:20:00',
  '2026-10-15 10:00:00',
  '2026-09-18 09:10:00',
  '2026-10-03 08:50:00',
  '2026-09-25 09:30:00',
  '2026-10-18 08:20:00',
  '2026-09-30 10:10:00',
];

export interface AofeiCleaningRow {
  countEndTime: string;
  id: string;
  installcapacity: number;
  lastCleanTime: string;
  lossEnergyTotal: number;
  lossIncomeTotal: number;
  pollute: number;
  priceEnergy: number;
  priceTotalClean: number;
  provincecitydistrict: string;
  recommendCleaning: boolean;
  siteName: string;
  siteUuid: string;
  suggestCleaned: string;
  [key: string]: any;
}

const cleaningConfig = (i: number) => {
  const capacity = CLEANING_CAPACITIES[i] ?? 500 + i * 350;
  const priceEnergy = CLEANING_PRICES[i] ?? 0.4 + i * 0.05;
  const pollute = CLEANING_POLLUTION[i] ?? 0.05 + i * 0.01;
  const recommend = CLEANING_RECOMMEND[i] ?? pollute >= 0.1;
  return {
    capacity,
    lastCleanTime: CLEANING_LAST_CLEAN[i] ?? '2026-09-20 09:00:00',
    lossEnergyTotal: CLEANING_LOSS_BASE[i] ?? 820 + i * 260,
    pollute,
    priceEnergy,
    priceTotalClean: Math.round((capacity * 22 + 1200) * 100) / 100,
    recommend,
  };
};

export const aofeiCleaningRows: AofeiCleaningRow[] = POWERSTATIONS.map((ps, i) => {
  const p = pick(PROVINCES, i);
  const cfg = cleaningConfig(i);
  return {
    countEndTime: CLEANING_LATEST_DATE,
    id: `clean-row-${i + 1}`,
    installcapacity: cfg.capacity,
    lastCleanTime: cfg.lastCleanTime,
    lossEnergyTotal: cfg.lossEnergyTotal,
    lossIncomeTotal: Math.round(cfg.lossEnergyTotal * cfg.priceEnergy * 100) / 100,
    pollute: cfg.pollute,
    priceEnergy: cfg.priceEnergy,
    priceTotalClean: cfg.priceTotalClean,
    provincecitydistrict: `${p.province}${p.city}${p.district}`,
    recommendCleaning: cfg.recommend,
    siteName: ps.name,
    siteUuid: ps.uuid,
    suggestCleaned: cfg.recommend ? 'true' : 'false',
  };
});

function cleaningRowByUuid(siteUuid: string) {
  return aofeiCleaningRows.find((row) => row.siteUuid === siteUuid);
}

function dateList(startTime: string, endTime: string): string[] {
  const start = new Date(`${startTime}T00:00:00`);
  const end = new Date(`${endTime}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [];
  }
  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end && dates.length < 400) {
    dates.push(
      `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}-${pad(cursor.getDate())}`,
    );
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export interface AofeiCleaningDailyRow {
  countEndTime: string;
  dateCleaned: boolean;
  energyKwh: number;
  id: string;
  installcapacity: number;
  lastCleanTime: string;
  lossEnergy: number;
  lossEnergyTotal: number;
  lossIncome: number;
  lossIncomeTotal: number;
  pollute: number;
  priceEnergy: number;
  priceTotalClean: number;
  siteName: string;
  siteUuid: string;
  suggestCleaned: string;
  [key: string]: any;
}

/** 生成某电站指定日期区间的逐日清洗分析数据 */
export function buildCleaningDailyRows(
  siteUuid: string,
  startTime: string,
  endTime: string,
): AofeiCleaningDailyRow[] {
  const row = cleaningRowByUuid(siteUuid);
  if (!row) {
    return [];
  }
  const cfg = cleaningConfig(aofeiCleaningRows.indexOf(row));
  const priceEnergy = row.priceEnergy;
  const dates = dateList(startTime, endTime);
  const cleanDate = cfg.lastCleanTime.slice(0, 10);
  let cumulative = cfg.lossEnergyTotal;
  const result: AofeiCleaningDailyRow[] = [];
  for (let index = 0; index < dates.length; index++) {
    const date = dates[index]!;
    const wave =
      Math.sin(index * 0.55 + row.siteUuid.length) * 0.14 +
      Math.cos(index * 0.21) * 0.06;
    const pollute = Math.max(
      0.01,
      Math.min(0.36, cfg.pollute * (1 + wave) + (date === cleanDate ? -0.02 : 0)),
    );
    const lossEnergy =
      Math.round(cfg.capacity * 4 * 0.012 * (1 + wave * 1.8) * 100) / 100;
    const energyKwh =
      Math.round(cfg.capacity * 4 * (1 + wave * 1.2) * 100) / 100;
    cumulative += lossEnergy;
    const lossIncome = Math.round(lossEnergy * priceEnergy * 100) / 100;
    const suggestCleaned = pollute >= 0.1;
    result.push({
      countEndTime: date,
      dateCleaned: date === cleanDate,
      energyKwh,
      id: `${siteUuid}-${date}`,
      installcapacity: cfg.capacity,
      lastCleanTime: cfg.lastCleanTime,
      lossEnergy: Math.max(lossEnergy, 0),
      lossEnergyTotal: Math.round(cumulative * 100) / 100,
      lossIncome,
      lossIncomeTotal: Math.round(cumulative * priceEnergy * 100) / 100,
      pollute: Math.round(pollute * 10_000) / 10_000,
      priceEnergy,
      priceTotalClean: row.priceTotalClean,
      siteName: row.siteName,
      siteUuid,
      suggestCleaned: suggestCleaned ? 'true' : 'false',
    });
  }
  return result;
}

export function buildCleaningSummary(keyword = '', regionName = '') {
  const key = keyword.trim().toLowerCase();
  const list = aofeiCleaningRows.filter(
    (row) =>
      (!key || row.siteName.toLowerCase().includes(key)) &&
      (!regionName ||
        String(row.provincecitydistrict).includes(String(regionName))),
  );
  const installCapacity = list.reduce((sum, row) => sum + row.installcapacity, 0);
  const lossEnergyTotal = list.reduce((sum, row) => sum + row.lossEnergyTotal, 0);
  const pollute = list.length
    ? list.reduce((sum, row) => sum + row.pollute, 0) / list.length
    : 0;
  return {
    installCapacity,
    lossEnergyTotal,
    pollute,
    recommendedCount: list.filter((row) => row.recommendCleaning).length,
  };
}

export function buildCleaningAreaPage(params: Record<string, any>) {
  const current = Math.max(Number(params.current ?? 1), 1);
  const pageSize = Math.max(Number(params.pageSize ?? 10), 1);
  let list = [...aofeiCleaningRows];
  if (
    params.suggestOnly === true ||
    params.suggestOnly === 'true' ||
    params.suggestOnly === '1'
  ) {
    list = list.filter((row) => row.recommendCleaning);
  }
  if (params.regionName) {
    list = list.filter((row) =>
      String(row.provincecitydistrict).includes(String(params.regionName)),
    );
  }
  if (params.siteName) {
    const keyword = String(params.siteName).toLowerCase();
    list = list.filter((row) => row.siteName.toLowerCase().includes(keyword));
  }

  const sortable: Array<[string, keyof AofeiCleaningRow]> = [
    ['siteNameAsc', 'siteName'],
    ['installcapacityAsc', 'installcapacity'],
    ['lossEnergyAsc', 'lossEnergyTotal'],
    ['lossIncomeAsc', 'lossIncomeTotal'],
    ['polluteAsc', 'pollute'],
    ['lastCleanTimeAsc', 'lastCleanTime'],
  ];
  let sorted = false;
  for (const [param, field] of sortable) {
    if (
      typeof params[param] === 'boolean' ||
      params[param] === 'true' ||
      params[param] === 'false'
    ) {
      const asc = params[param] === true || params[param] === 'true';
      list.sort((a, b) => {
        const left = a[field];
        const right = b[field];
        if (typeof left === 'number' && typeof right === 'number') {
          return asc ? left - right : right - left;
        }
        return asc
          ? String(left).localeCompare(String(right), 'zh-CN')
          : String(right).localeCompare(String(left), 'zh-CN');
      });
      sorted = true;
      break;
    }
  }
  if (!sorted) {
    list.sort((a, b) => b.pollute - a.pollute);
  }

  const total = list.length;
  return {
    data: list.slice((current - 1) * pageSize, current * pageSize),
    total,
  };
}

export function buildCleaningSetting(siteUuid: string, month?: string) {
  const row = cleaningRowByUuid(siteUuid);
  if (!row) {
    return null;
  }
  const cfg = cleaningConfig(aofeiCleaningRows.indexOf(row));
  const override = cleaningSettingOverrides.get(siteUuid);
  return {
    installCapacity: cfg.capacity,
    lossEnergy: Math.round(cfg.capacity * 4 * 0.012 * 1.12 * 100) / 100,
    lossEnergyTotal: cfg.lossEnergyTotal,
    month: month || CLEANING_LATEST_DATE.slice(0, 7),
    priceEnergy: override?.priceEnergy ?? cfg.priceEnergy,
    priceTotalClean: override?.priceTotalClean ?? cfg.priceTotalClean,
    siteUuid,
  };
}

const cleaningSettingOverrides = new Map<string, { priceEnergy?: number; priceTotalClean?: number }>();

export function updateCleaningSetting(body: Record<string, any>) {
  const item = body?.itemList?.[0];
  if (item?.siteUuid) {
    const current = cleaningSettingOverrides.get(item.siteUuid) ?? {};
    cleaningSettingOverrides.set(item.siteUuid, {
      ...current,
      ...(item.priceEnergy === undefined ? {} : { priceEnergy: Number(item.priceEnergy) }),
      ...(item.priceTotalClean === undefined
        ? {}
        : { priceTotalClean: Number(item.priceTotalClean) }),
    });
    const row = cleaningRowByUuid(item.siteUuid);
    if (row) {
      if (item.priceEnergy !== undefined) {
        row.priceEnergy = Number(item.priceEnergy);
        row.lossIncomeTotal =
          Math.round(row.lossEnergyTotal * row.priceEnergy * 100) / 100;
      }
      if (item.priceTotalClean !== undefined) {
        row.priceTotalClean = Number(item.priceTotalClean);
      }
    }
  }
  return { success: true };
}

export function buildCleaningStringGroups(siteUuid: string) {
  const row = cleaningRowByUuid(siteUuid);
  if (!row) {
    return [];
  }
  const cfg = cleaningConfig(aofeiCleaningRows.indexOf(row));
  return Array.from({ length: 2 }, (_, inverterIndex) => {
    const sn = `INV${siteUuid.replace(/\D/g, '').padStart(4, '0')}${pad(inverterIndex + 1)}`;
    return {
      name: `${pad(inverterIndex + 1)}号逆变器`,
      sn,
      itemList: Array.from({ length: 8 }, (_, stringIndex) => {
        const delta =
          Math.sin((inverterIndex + 1) * 1.4 + (stringIndex + 1) * 0.7) * 0.035;
        const pollute = Math.max(0, Math.round((cfg.pollute + delta) * 10_000) / 10_000);
        const level =
          pollute === 0
            ? -1
            : pollute < 0.05
              ? 4
              : pollute < 0.08
                ? 3
                : pollute < 0.11
                  ? 2
                  : pollute < 0.14
                    ? 1
                    : 0;
        return {
          id: `${sn}-${stringIndex + 1}`,
          pollute,
          pvIndex: `PV${stringIndex + 1}`,
          stringHealthScore: 100,
          stringPolluteLevel: level,
        };
      }),
    };
  });
}

/** 清洗分析左侧地区树：count 表示该地区建议清洗的电站数量 */
export function buildCleaningAreaSiteTree() {
  const tree = buildAreaSiteTree();
  const recommendByName = new Map(
    aofeiCleaningRows.map((row) => [row.siteName, row.recommendCleaning]),
  );
  const visit = (node: AofeiAreaSiteNode): number => {
    if (node.children?.length) {
      node.count = node.children.reduce((sum, child) => sum + visit(child), 0);
      return node.count;
    }
    node.count = recommendByName.get(node.regionname) ? 1 : 0;
    node.suggestCleaned = node.count > 0 ? 'true' : 'false';
    return node.count;
  };
  tree.forEach((node) => visit(node));
  return tree;
}

export function buildCleaningExportCsv(
  regionName?: string,
  suggestOnly = false,
) {
  let rows = regionName
    ? aofeiCleaningRows.filter((row) =>
        String(row.provincecitydistrict).includes(regionName),
      )
    : [...aofeiCleaningRows];
  if (suggestOnly) {
    rows = rows.filter((row) => row.recommendCleaning);
  }
  if (suggestOnly) {
    const headers = [
      '电站名称',
      '所在地区',
      '装机容量(kWp)',
      '电站污染度',
      '上次清洗时间',
      '清洗成本(元)',
      '预计挽回损失电费(元)',
    ];
    const body = rows.map((row) => {
      const recoverEnergy =
        row.installcapacity * 4 * 30 * row.pollute * 0.6;
      const recoverIncome = recoverEnergy * row.priceEnergy;
      return [
        row.siteName,
        row.provincecitydistrict,
        row.installcapacity.toFixed(2),
        `${(row.pollute * 100).toFixed(0)}%`,
        row.lastCleanTime,
        row.priceTotalClean.toFixed(2),
        recoverIncome.toFixed(0),
      ];
    });
    return [headers, ...body]
      .map((cells) =>
        cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
      )
      .join('\r\n');
  }
  const headers = [
    '电站名称',
    '所在地区',
    '装机容量(kWp)',
    '累计损失发电量(kWh)',
    '度电单价(元/kWh)',
    '累计损失电费(元)',
    '电站污染度',
    '是否建议清洗',
    '上次清洗时间',
  ];
  const body = rows.map((row) => [
    row.siteName,
    row.provincecitydistrict,
    row.installcapacity.toFixed(2),
    row.lossEnergyTotal.toFixed(2),
    row.priceEnergy.toFixed(2),
    row.lossIncomeTotal.toFixed(2),
    `${(row.pollute * 100).toFixed(0)}%`,
    row.recommendCleaning ? '是' : '否',
    row.lastCleanTime,
  ]);
  return [headers, ...body]
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
}

// ---------------------------------------------------------------- 逆变器分析（图表）

export interface AofeiInverterChart {
  actualPower: number[];
  powerRatio: number[];
  stringCurrentDispersion: number[];
  theoreticalPower: number[];
  time: string[];
  transferEfficiency: number[];
}

export const aofeiInverterChart: AofeiInverterChart = (() => {
  const time: string[] = [];
  const theoreticalPower: number[] = [];
  const actualPower: number[] = [];
  const powerRatio: number[] = [];
  const stringCurrentDispersion: number[] = [];
  const transferEfficiency: number[] = [];
  for (let h = 6; h <= 18; h++) {
    const bell = Math.sin(((h - 6) / 12) * Math.PI);
    const t = Math.round(100 * bell * 10) / 10;
    const a = Math.round(t * (0.9 + ((h % 3) * 0.03)) * 10) / 10;
    time.push(`${pad(h)}:00`);
    theoreticalPower.push(t);
    actualPower.push(a);
    powerRatio.push(Math.round((a / (t || 1)) * 1000) / 10);
    stringCurrentDispersion.push(Math.round((2 + ((h % 5) * 0.6)) * 10) / 10);
    transferEfficiency.push(Math.round((96 + ((h % 4) * 0.5)) * 10) / 10);
  }
  return { actualPower, powerRatio, stringCurrentDispersion, theoreticalPower, time, transferEfficiency };
})();

// ---------------------------------------------------------------- 异常组串分析

export interface AofeiUnusualStringRow {
  area: string;
  broken: number;
  devName: string;
  diff: number;
  diodeFault: number;
  firstSeen: string;
  fullServiceHours: number;
  lastSeen: string;
  lowEfficiency: number;
  lowEfficiencyShade: number;
  shade: number;
  siteName: string;
  stringName: string;
  voltageAbnormal: number;
  workAbnormal: number;
}

export const aofeiUnusualStrings: AofeiUnusualStringRow[] = (() => {
  const rows: AofeiUnusualStringRow[] = [];
  let seq = 0;
  for (const ps of POWERSTATIONS) {
    for (let p = 1; p <= 3; p++) {
      seq += 1;
      const p2 = pick(PROVINCES, seq);
      rows.push({
        area: `${p2.province}${p2.city}`,
        broken: seq % 3 === 0 ? 1 : 0,
        devName: `${pad((seq % 5) + 1)}号逆变器`,
        diff: -(0.5 + ((seq % 5) * 0.4)),
        diodeFault: seq % 4 === 0 ? 1 : 0,
        firstSeen: `2026-09-${pad(10 + (seq % 15))} 08:00:00`,
        fullServiceHours: Math.round((3.2 + (seq % 4) * 0.4) * 10) / 10,
        lastSeen: `2026-09-${pad(20 + (seq % 8))} 18:00:00`,
        lowEfficiency: seq % 2 === 0 ? 1 : 0,
        lowEfficiencyShade: seq % 5 === 0 ? 1 : 0,
        shade: seq % 3 === 1 ? 1 : 0,
        siteName: ps.name,
        stringName: `PV${p}`,
        voltageAbnormal: seq % 4 === 1 ? 1 : 0,
        workAbnormal: seq % 6 === 0 ? 1 : 0,
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 电站组串分析

export interface AofeiStringAnalysisRow {
  abnormalStringQuantity: number;
  avgFullServiceHours: number;
  installcapacity: number;
  maxFullServiceHours: number;
  stringCapacity: number;
  stringQuantity: number;
  siteName: string;
}

export const aofeiStringAnalysisRows = POWERSTATIONS.map((ps, i) => ({
  abnormalStringQuantity: i % 3,
  avgFullServiceHours: Math.round((3.5 + i * 0.3) * 10) / 10,
  installcapacity: 500 + i * 350,
  maxFullServiceHours: Math.round((4.2 + i * 0.2) * 10) / 10,
  stringCapacity: (500 + i * 350) * 1000,
  siteName: ps.name,
  stringQuantity: 24 + i * 6,
}));

// ---------------------------------------------------------------- 组串健康度

export interface AofeiStringHealthRow {
  abnormalReason: string;
  createdDate: string;
  devName: string;
  maxModulePower: number;
  moduleQuantity: number;
  processState: string;
  pvIndex: string;
  serviceHours: number;
  siteName: string;
  stringCapacity: number;
  stringHealthLevel: string;
  stringHealthScore: number;
}

export const aofeiStringHealthRows: AofeiStringHealthRow[] = (() => {
  const rows: AofeiStringHealthRow[] = [];
  const devices = ['6#NB', '1#NB', '2#NB', '3#NB', '4#NB', '5#NB', '7#NB'];
  for (let i = 0; i < 81; i++) {
    const isBad = i === 0;
    rows.push({
      abnormalReason: isBad ? '组串电压异常' : '运行正常',
      createdDate: `2026-10-${pad(26 - (i % 10))} 10:00:00`,
      devName: devices[Math.min(Math.floor(i / 12), devices.length - 1)]!,
      maxModulePower: 610,
      moduleQuantity: 18,
      processState: isBad ? '已处理' : '已派单',
      pvIndex: isBad ? 'PV20' : `PV${(20 - (i % 19)).toString().padStart(2, '0')}`,
      serviceHours: isBad
        ? -0.01
        : Math.round((1.4 + (i % 20) * 0.12) * 100) / 100,
      siteName: '不冻河净水厂光伏',
      stringCapacity: 10980,
      stringHealthLevel: isBad ? '差' : '优',
      stringHealthScore: isBad ? 0 : 100,
    });
  }
  return rows;
})();

// ---------------------------------------------------------------- 发电量统计

export interface AofeiPowerGenerationRow {
  createdDate: string;
  date: string;
  dph: number;
  generation: number;
  installCapacity: number;
  lossEnergy: number;
  moduleType: string;
  powerstationname: string;
  stringDispersion: number;
}

export const aofeiPowerGenerationRows: AofeiPowerGenerationRow[] = (() => {
  const rows: AofeiPowerGenerationRow[] = [];
  POWERSTATIONS.forEach((ps, idx) => {
    for (let month = 1; month <= 12; month++) {
      const daysInMonth = new Date(2026, month, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        rows.push({
          createdDate: `2026-${pad(month)}-${pad(day)} 10:00:00`,
          date: `2026-${pad(month)}-${pad(day)}`,
          dph: Math.round((90 + day * 0.8) * 10) / 10,
          generation:
            Math.round((48000 + month * 900 + day * 520 + idx * 1500) * 10) /
            10,
          installCapacity: 500 + idx * 350,
          lossEnergy: Math.round((600 + day * 8 + idx * 40) * 10) / 10,
          moduleType: idx % 2 === 0 ? '单晶硅' : '多晶硅',
          powerstationname: ps.name,
          stringDispersion:
            Math.round((2.4 + ((day * 7 + idx) % 30) / 10) * 10) / 10,
        });
      }
    }
  });
  return rows;
})();

// ---------------------------------------------------------------- 发电曲线

export function buildCurveData(sn: string[]) {
  const days: string[] = [];
  for (let i = 0; i < 30; i++) {
    days.push(`2026-09-${pad(i + 1)}`);
  }
  return {
    days,
    series: sn.map((name, idx) => ({
      data: days.map((_, i) =>
        Math.round((900 + Math.sin((i + idx) / 4) * 220 + idx * 60) * 10) / 10,
      ),
      name,
    })),
  };
}

// ---------------------------------------------------------------- 告警统计

export interface AofeiAlarmStatRow {
  acfault: number;
  alarmsum: number;
  dcfault: number;
  electricalFault: number;
  environmentalAbnormal: number;
  esfault: number;
  faultWarning: number;
  inverterFault: number;
  offline: number;
  optimizerFault: number;
  powerstationname: string;
  timerange: string;
}

export const aofeiAlarmStatRows: AofeiAlarmStatRow[] = POWERSTATIONS.map((ps, i) => {
  const ac = i + 1;
  const dc = i % 3;
  const inv = i % 2;
  return {
    acfault: ac,
    alarmsum: ac + dc + inv + 2,
    dcfault: dc,
    electricalFault: i % 4,
    environmentalAbnormal: i % 2,
    esfault: i % 5,
    faultWarning: i % 3,
    inverterFault: inv,
    offline: i % 6,
    optimizerFault: i % 4,
    powerstationname: ps.name,
    timerange: '2026-09-01 ~ 2026-09-30',
  };
});

// ---------------------------------------------------------------- 工单统计

export interface AofeiWorkOrderStatRow {
  complete_: number;
  overdue_: number;
  pendingacceptance_: number;
  processing_: number;
  sitename: string;
  total_: number;
  unstarted_: number;
  yearmonth: string;
}

export const aofeiWorkOrderStatRows: AofeiWorkOrderStatRow[] = (() => {
  const rows: AofeiWorkOrderStatRow[] = [];
  for (const ps of POWERSTATIONS) {
    for (const ym of ['2026-08', '2026-09']) {
      const unstarted = 2;
      const processing = 5;
      const pending = 3;
      const complete = 12;
      const overdue = 1;
      rows.push({
        complete_: complete,
        overdue_: overdue,
        pendingacceptance_: pending,
        processing_: processing,
        sitename: ps.name,
        total_: unstarted + processing + pending + complete + overdue,
        unstarted_: unstarted,
        yearmonth: ym,
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 收益统计

export interface AofeiEarningRow {
  datetime: string;
  electricityconsumption: number;
  generatedenergy: number;
  generateelectricitydays: number;
  givenearning: number;
  givenenergy: number;
  greenelectricityratio: number;
  matching: number;
  onlineearning: number;
  onlineenergy: number;
  subsidiesearning: number;
  sitename: string;
  systemloss: number;
  totalearning: number;
}

export const aofeiEarningRows: AofeiEarningRow[] = (() => {
  const rows: AofeiEarningRow[] = [];
  for (const ps of POWERSTATIONS) {
    for (const m of ['2026-08', '2026-09']) {
      const gen = 52000 + rows.length * 1300;
      const given = Math.round(gen * 0.42);
      const online = gen - given - 800;
      rows.push({
        datetime: m,
        electricityconsumption: given,
        generatedenergy: gen,
        generateelectricitydays: 31,
        givenearning: Math.round(given * 0.6),
        givenenergy: given,
        greenelectricityratio: 0.97,
        matching: 0.99,
        onlineearning: Math.round(online * 0.43),
        onlineenergy: online,
        subsidiesearning: Math.round(gen * 0.02),
        sitename: ps.name,
        systemloss: 800,
        totalearning:
          Math.round(given * 0.6 + online * 0.43 + gen * 0.02),
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 减排统计

export interface AofeiEmissionRow {
  area: string;
  co2Reduction: number;
  coalReduction: number;
  dph: number;
  name: string;
  time: string;
  totalGeneration: number;
  treeEquivalence: number;
}

export const aofeiEmissionRows: AofeiEmissionRow[] = POWERSTATIONS.map((ps, i) => {
  const p = pick(PROVINCES, i);
  return {
    area: `${p.province}${p.city}`,
    co2Reduction: 480 + i * 120,
    coalReduction: 180 + i * 45,
    dph: Math.round((90 + i * 4) * 10) / 10,
    name: ps.name,
    time: '2026-09',
    totalGeneration: 52000 + i * 8000,
    treeEquivalence: 26000 + i * 6500,
  };
});

// ---------------------------------------------------------------- 用电量确认单

export interface AofeiEnergyRow {
  difference: number;
  gaugeEnergy: number;
  id: string;
  inverterEnergy: number;
  siteName: string;
  statisticsMonth: string;
  status: string;
}

export const aofeiEnergyRows: AofeiEnergyRow[] = POWERSTATIONS.map((ps, i) => {
  const inv = 50000 + i * 8000;
  const gauge = inv - (i % 3) * 350;
  return {
    difference: Math.round(((gauge - inv) / inv) * 1000) / 10,
    gaugeEnergy: gauge,
    id: `en-${pad(i + 1, 3)}`,
    inverterEnergy: inv,
    siteName: ps.name,
    statisticsMonth: '2026-09',
    status: i % 4 === 3 ? 'Error' : 'Normal',
  };
});

// ---------------------------------------------------------------- 电费账单

export interface AofeiBillingRow {
  customerconfirmername: string;
  electricityCharge: number;
  flat: number;
  id: string;
  peak: number;
  saveElectricitySum: number;
  siteName: string;
  statisticsMonth: string;
  status: string;
  valley: number;
}

export const aofeiBillingRows: AofeiBillingRow[] = POWERSTATIONS.map((ps, i) => {
  const total = 21000 + i * 3600;
  return {
    customerconfirmername: pick(PERSONS, i),
    electricityCharge: total,
    flat: Math.round(total * 0.4),
    id: `bl-${pad(i + 1, 3)}`,
    peak: Math.round(total * 0.35),
    saveElectricitySum: Math.round(total * 0.12),
    siteName: ps.name,
    statisticsMonth: '2026-09',
    status: i % 5 === 4 ? 'UnpaidFee' : 'PaidUp',
    valley: Math.round(total * 0.25),
  };
});

// ---------------------------------------------------------------- 账龄统计

export interface AofeiAgingRow {
  accountsPaid: number;
  accountsPayment: number;
  accountsReceivable: number;
  aging: number;
  invoiceState: string;
  lastUpdateDatetime: string;
  powerStationName: string;
  settlementOrganizationName: string;
  statisticsMonth: string;
  status: string;
}

export const aofeiAgingRows: AofeiAgingRow[] = (() => {
  const rows: AofeiAgingRow[] = [];
  let seq = 0;
  for (const organ of ORGANS) {
    for (const ps of POWERSTATIONS.slice(0, 3)) {
      seq += 1;
      const receivable = 20000 + seq * 3000;
      const paid = seq % 3 === 0 ? 0 : Math.round(receivable * 0.6);
      rows.push({
        accountsPaid: paid,
        accountsPayment: receivable - paid,
        accountsReceivable: receivable,
        aging: 30 + seq * 15,
        invoiceState: seq % 2 === 0 ? 'already' : 'not',
        lastUpdateDatetime: `2026-10-${pad(seq)} 14:00:00`,
        powerStationName: ps.name,
        settlementOrganizationName: organ,
        statisticsMonth: '2026-09',
        status: paid === 0 ? 'UnpaidFee' : paid < receivable ? 'PartialPayment' : 'PaidUp',
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 违约金管理

export interface AofeiLiquidatedRow {
  accountsPayment: number;
  damages: number;
  dayRate: number;
  days: number;
  electricityBillName: string;
  isLiquidated: string;
  liquidatedTime: string;
  settlementOrganizationName: string;
  siteName: string;
  status: string;
}

export const aofeiLiquidatedRows: AofeiLiquidatedRow[] = (() => {
  const rows: AofeiLiquidatedRow[] = [];
  let seq = 0;
  for (const organ of ORGANS) {
    for (const ps of POWERSTATIONS.slice(0, 2)) {
      seq += 1;
      const days = 10 + seq * 6;
      rows.push({
        accountsPayment: 12000 + seq * 2400,
        damages: Math.round((12000 + seq * 2400) * days * 0.0005),
        dayRate: 0.0005,
        days,
        electricityBillName: `2026-09 电费账单`,
        isLiquidated: seq % 3 === 0 ? 'Liquidated' : 'normal',
        liquidatedTime: seq % 3 === 0 ? `2026-10-${pad(seq)}` : '',
        settlementOrganizationName: organ,
        siteName: ps.name,
        status: seq % 3 === 0 ? 'PaidUp' : 'UnpaidFee',
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 计费管理

export interface AofeiChargingRow {
  billServiceCharge: number;
  contact: string;
  contractNo: string;
  disCountMethod: string;
  electricityPriceChargeMode: string;
  hasAdditionalSubsidies: string;
  id: string;
  powerStationName: string;
  settlementName: string;
}

export const aofeiChargingRows: AofeiChargingRow[] = POWERSTATIONS.map((ps, i) => ({
  billServiceCharge: 0.06,
  contact: pick(PERSONS, i),
  contractNo: `HT-2026-${pad(i + 1, 3)}`,
  disCountMethod: i % 2 === 0 ? 'Age' : 'Absorption',
  electricityPriceChargeMode: i % 2 === 0 ? 'TouPrice' : 'UnifiedPrice',
  hasAdditionalSubsidies: i % 3 === 0 ? 'true' : 'false',
  id: `ch-${pad(i + 1, 3)}`,
  powerStationName: ps.name,
  settlementName: pick(ORGANS, i),
}));

// ---------------------------------------------------------------- 上网电量结算统计

export interface AofeiOngridRow {
  aftertaxelectricitycharge: number;
  electricitycharge: number;
  electricitysum: number;
  electricitysumratio: number;
  siteName: string;
  statisticstime: string;
  status: string;
  supplyelectricitysum: number;
}

export const aofeiOngridRows: AofeiOngridRow[] = POWERSTATIONS.map((ps, i) => {
  const supply = 22000 + i * 4100;
  const sum = 52000 + i * 8000;
  return {
    aftertaxelectricitycharge: Math.round(supply * 0.43 * 0.94),
    electricitycharge: Math.round(supply * 0.43),
    electricitysum: sum,
    electricitysumratio: Math.round((supply / sum) * 1000) / 10,
    siteName: ps.name,
    statisticstime: '2026-09',
    status: i % 4 === 3 ? 'Await' : 'Errorless',
    supplyelectricitysum: supply,
  };
});

// ---------------------------------------------------------------- 工单管理

export interface AofeiInspectionItem {
  attachmentUrlList: string[];
  checkItem: string;
  checkResult: null | string;
  checkResultCode?: null | string;
  checkResultRemark?: null | string;
  checkType: string;
  id: string;
  remark: string;
  showUrlList: string[];
}

export interface AofeiWorkOrderRow {
  actualProcessingEndTime: string;
  actualProcessingStartTime: string;
  /** 派单时间 */
  appointTime?: string;
  /** 业主名 */
  contactOwner?: string;
  /** 业主电话 */
  contactPhone?: string;
  createPerson: string;
  createdDate: string;
  description: string;
  extensionEndTime?: string;
  extensionRemark?: string;
  extensionStartTime?: string;
  id: string;
  /** 巡检类型 */
  inspectionType?: string;
  /** 巡检项目列表（巡检单详情） */
  itemList?: AofeiInspectionItem[];
  operationMan: string;
  /** 业主联系电话 */
  phone?: string;
  /** 区域 id */
  regionId?: number;
  /** 备注 */
  remark?: string;
  /** 摘要 */
  remarkPrompt?: string;
  responsiblePerson: string;
  /** 屋顶结构 */
  roofStructure?: null | string;
  siteName: string;
  workOrderAudit: string;
  workOrderName: string;
  workOrderState: string;
  workOrderStepState: string;
  workOrderType: string;
}

export const AOFEI_WORK_ORDER_TYPES = [
  { type: 'ALARM_LOSS_ORDER', name: '告警消缺单' },
  { type: 'INSPECTION_ORDER', name: '巡检单' },
  { type: 'STRING_UPHOLD_ORDER', name: '组串维护单' },
];

/** 巡检类型（与原站字典 order_inspection_item 对齐） */
export const AOFEI_INSPECTION_TYPES = [
  '电站清洗',
  '协查',
  '电站巡检',
  '漏水',
  '功率因数',
  '厂房拆装',
  '数据补采',
  '抄表器',
];

const INSPECTION_CHECK_ITEMS = [
  '光伏逆变器检查',
  '光伏组件检查',
  '桥架外观检查',
  '光伏并网柜检查',
  '直/交流电缆检查',
  'mc4接头检查',
  'pv组串检查',
];

/** 按巡检类型生成巡检项目列表（巡检项目 / 检查范围 / 备注 / 检查结果） */
function buildInspectionItems(
  inspectionType: string,
  seq: number,
): AofeiInspectionItem[] {
  if (inspectionType === '电站巡检') {
    return INSPECTION_CHECK_ITEMS.map((checkItem, index) => ({
      attachmentUrlList: [],
      checkItem,
      checkResult: index === 2 ? '异常' : index === 5 ? null : '正常',
      checkResultCode: index === 2 ? 'exception' : index === 5 ? null : 'normal',
      checkResultRemark: index === 2 ? '组件表面存在遮挡，已安排清理。' : '',
      checkType: inspectionType,
      id: `ii-${pad(seq)}-${index + 1}`,
      remark: '',
      showUrlList: [],
    }));
  }
  return [
    {
      attachmentUrlList: [],
      checkItem: inspectionType === '协查' ? '其他' : inspectionType,
      checkResult: null,
      checkResultCode: null,
      checkResultRemark: '',
      checkType: inspectionType,
      id: `ii-${pad(seq)}-1`,
      remark: inspectionType === '协查' ? '具体问题请在摘要中填写' : '',
      showUrlList: [],
    },
  ];
}

export const aofeiWorkOrders: AofeiWorkOrderRow[] = (() => {
  const rows: AofeiWorkOrderRow[] = [];
  const states = ['Unstarted', 'Processing', 'PendingAudit', 'Complete'];
  let seq = 0;
  for (const t of AOFEI_WORK_ORDER_TYPES) {
    for (let i = 1; i <= 6; i++) {
      seq += 1;
      const station = pick(POWERSTATIONS, i - 1);
      const inspectionType = pick(AOFEI_INSPECTION_TYPES, seq);
      const description = `${station.name}${t.name}，请按计划完成现场处理并上传处理结果。`;
      rows.push({
        actualProcessingEndTime: `2026-10-${pad(i)} 16:00:00`,
        actualProcessingStartTime: `2026-10-${pad(i)} 09:00:00`,
        appointTime: `2026-09-${pad(20 + i)} 10:00:00`,
        createPerson: pick(PERSONS, seq),
        createdDate: `2026-09-${pad(20 + i)} 10:00:00`,
        description,
        id: `wo-${pad(seq, 3)}`,
        operationMan: pick(PERSONS, seq + 1),
        responsiblePerson: pick(PERSONS, seq + 2),
        siteName: station.name,
        workOrderAudit: i % 3 === 0 ? 'Pass' : 'NotAudit',
        workOrderName: `${t.name}-${pad(seq, 3)}`,
        workOrderState: pick(states, i),
        workOrderStepState: pick(['待处理', '处理中', '已完成'], i),
        workOrderType: t.type,
        ...(t.type === 'INSPECTION_ORDER'
          ? {
              contactOwner: pick(['姜总', '王经理', '李总', '赵总'], i),
              contactPhone: `1389275483${i}`,
              inspectionType,
              itemList: buildInspectionItems(inspectionType, seq),
              phone: `1570669376${i}`,
              regionId: 20 + i,
              remark: '',
              remarkPrompt: description,
              roofStructure: i % 2 === 0 ? '彩钢瓦' : null,
            }
          : {}),
        ...(t.type === 'STRING_UPHOLD_ORDER' && i === 2
          ? {
              extensionEndTime: '2026-10-20 00:00:00',
              extensionRemark: '现场天气原因，无法按原计划完成，申请延期。',
              extensionStartTime: '2026-10-15 00:00:00',
            }
          : {}),
      });
    }
  }
  return rows;
})();

// ---------------------------------------------------------------- 巡检记录

export interface AofeiMaintenanceRow {
  chargePerson: string;
  completeTime: string;
  createPerson: string;
  createdDate: string;
  name: string;
  number: string;
  siteNames: string;
  startTime: string;
  workOrderState: string;
  workOrderTypeUuid: string;
}

export const aofeiMaintenanceRows: AofeiMaintenanceRow[] = (() => {
  const rows: AofeiMaintenanceRow[] = [];
  const states = ['Unstarted', 'Processing', 'Complete', 'Pass', 'Notpass'];
  for (let i = 1; i <= 10; i++) {
    rows.push({
      chargePerson: pick(PERSONS, i),
      completeTime: i % 3 === 0 ? '' : `2026-10-${pad(i)} 17:00:00`,
      createPerson: pick(PERSONS, i + 3),
      createdDate: `2026-09-${pad(10 + i)} 09:30:00`,
      name: `9月例行巡检-${pad(i)}`,
      number: `XJ202609${pad(i, 3)}`,
      siteNames: pick(POWERSTATIONS, i - 1).name,
      startTime: `2026-10-${pad(i)} 09:00:00`,
      workOrderState: pick(states, i),
      workOrderTypeUuid: 'INSPECTION_ORDER',
    });
  }
  return rows;
})();

// ---------------------------------------------------------------- 电价配置

export interface AofeiElectricityPriceRow {
  id: string;
  month: string;
  name: string;
  provinceCityNames: string;
  sort: number;
}

export const aofeiElectricityPriceRows: AofeiElectricityPriceRow[] = [
  { id: 'ep-001', month: '2026-09', name: '浙江一般工商业电价', provinceCityNames: '浙江省', sort: 1 },
  { id: 'ep-002', month: '2026-09', name: '江苏一般工商业电价', provinceCityNames: '江苏省', sort: 2 },
  { id: 'ep-003', month: '2026-09', name: '上海大工业电价', provinceCityNames: '上海市', sort: 3 },
  { id: 'ep-004', month: '2026-09', name: '合肥一般工商业电价', provinceCityNames: '安徽省合肥市', sort: 4 },
];

// ---------------------------------------------------------------- 上网电价

export interface AofeiOnlinePriceRow {
  onlineprice: number;
  province: string;
}

export const aofeiOnlinePriceRows: AofeiOnlinePriceRow[] = [
  { onlineprice: 0.4155, province: '浙江省' },
  { onlineprice: 0.391, province: '江苏省' },
  { onlineprice: 0.365, province: '安徽省' },
  { onlineprice: 0.35, province: '上海市' },
];

// ---------------------------------------------------------------- 购电方信息

export interface AofeiGridConnectionRow {
  electricitybuyer: string;
  electricitybuyercompany: string;
  electricitybuyercompanycode: string;
  electricitysales: string;
  powerplantsn: string;
  powerusersn: string;
  sitename: string;
  taxrate: number;
}

export const aofeiGridConnectionRows: AofeiGridConnectionRow[] = POWERSTATIONS.map((ps, i) => ({
  electricitybuyer: pick(PERSONS, i),
  electricitybuyercompany: pick(ORGANS, i),
  electricitybuyercompanycode: `91330100MA2${pad(i, 2)}XK`,
  electricitysales: '国网浙江省电力公司',
  powerplantsn: `PS-METER-${pad(i + 1, 3)}`,
  powerusersn: `USER-METER-${pad(i + 1, 3)}`,
  sitename: ps.name,
  taxrate: 13,
}));

// ---------------------------------------------------------------- 结算组织

export interface AofeiSettlementOrganBank {
  bankAccount: string;
  bankType: string;
  id: number;
}

export interface AofeiSettlementOrganRow {
  account: string;
  bankType: string;
  banks: AofeiSettlementOrganBank[];
  code: string;
  createrName: string;
  createdDate: string;
  name: string;
  number: number;
  organParentName: string;
  status: string;
  submitter: string;
  taxpayerNum: string;
}

export const aofeiSettlementOrganRows: AofeiSettlementOrganRow[] = (() => {
  const bankNames = ['兴业银行', '建设银行', '交通银行', '平安银行', '浦发银行', '招商银行', '广东农村信用社'];
  return ORGANS.map((organ, i) => {
    const account = `6222${pad(200001 + i * 3517, 12)}`;
    const bankType = pick(bankNames, i);
    return {
      account,
      bankType,
      banks: [{ bankAccount: account, bankType, id: i + 1 }],
      code: `ORG-${pad(i + 1, 3)}`,
      createrName: pick(PERSONS, i),
      createdDate: `2023-0${i + 1}-01 00:00:00`,
      name: organ,
      number: i + 1,
      organParentName: '奥伏能源集团',
      status: '正常',
      submitter: pick(PERSONS, i + 1),
      taxpayerNum: `91330100MA2${pad(i, 2)}XL`,
    };
  });
})();

// ---------------------------------------------------------------- 账号管理

export interface AofeiAccountRow {
  createdDate: string;
  fullName: string;
  id: string;
  phone: string;
  roleName: string;
  siteUuid: string;
  state: string;
  tenantName: string;
  username: string;
  validityPeriod: string;
}

export const aofeiAccountRows: AofeiAccountRow[] = PERSONS.map((person, i) => ({
  createdDate: `2023-0${(i % 9) + 1}-01 00:00:00`,
  fullName: person,
  id: `acc-${pad(i + 1, 3)}`,
  phone: `139${pad(58000000 + i * 222222, 8)}`,
  roleName: pick(
    ['系统管理员', '基本角色', '小程序用户', '全部权限角色', '仅发电量角色'],
    i,
  ),
  siteUuid: pick(POWERSTATIONS, i).name,
  state: i % 5 === 4 ? '1' : '0',
  tenantName: pick(ORGANS, i),
  username: `user${pad(i + 1, 2)}`,
  validityPeriod: '长期有效',
}));

// ---------------------------------------------------------------- 角色管理

export interface AofeiRoleRow {
  code: string;
  createTime: string;
  id: string;
  name: string;
  remark: string;
}

export const aofeiRoleRows: AofeiRoleRow[] = [
  { code: 'ROLE-001', createTime: '2023-01-10 09:00:00', id: 'role-001', name: '系统管理员', remark: '拥有全部权限' },
  { code: 'ROLE-002', createTime: '2023-03-21 14:30:00', id: 'role-002', name: '基本角色', remark: '基础业务权限' },
  { code: 'ROLE-003', createTime: '2023-06-05 10:00:00', id: 'role-003', name: '小程序用户', remark: '小程序访问权限' },
  { code: 'ROLE-004', createTime: '2024-01-18 16:20:00', id: 'role-004', name: '全部权限角色', remark: '拥有全部权限' },
  { code: 'ROLE-005', createTime: '2024-02-18 16:20:00', id: 'role-005', name: '仅发电量角色', remark: '仅查看发电量' },
];

// ---------------------------------------------------------------- 日志

export interface AofeiActionLogRow {
  errorMsg: string;
  method: string;
  operIp: string;
  operName: string;
  operParam: string;
  operTime: string;
  status: string;
  title: string;
}

export const aofeiActionLogRows: AofeiActionLogRow[] = (() => {
  const rows: AofeiActionLogRow[] = [];
  const modules = ['电站管理', '设备管理', '账号管理', '电价配置', '工单管理'];
  for (let i = 1; i <= 12; i++) {
    const ok = i % 4 !== 0;
    rows.push({
      errorMsg: ok ? '' : '请求参数校验失败',
      method: 'POST',
      operIp: `192.168.1.${100 + i}`,
      operName: pick(PERSONS, i),
      operParam: `{"id":"${i}"}`,
      operTime: `2026-10-${pad(10 + (i % 10))} 1${i % 8}:${pad(i * 3 % 60)}:00`,
      status: ok ? '0' : '1',
      title: pick(modules, i),
    });
  }
  return rows;
})();

export interface AofeiLoginLogRow {
  errorMsg: string;
  fullName: string;
  loginIp: string;
  loginTime: string;
  loginType: string;
  loginUsername: string;
  state: string;
  tenantName: string;
}

export const aofeiLoginLogRows: AofeiLoginLogRow[] = PERSONS.concat(PERSONS.slice(0, 3)).map(
  (person, i) => ({
    errorMsg: i % 5 === 4 ? '账户或密码错误' : '',
    fullName: person,
    loginIp: `192.168.1.${50 + i}`,
    loginTime: `2026-10-${pad(15 + (i % 10))} 08:${pad(i * 7 % 60)}:00`,
    loginType: i % 3 === 2 ? 'wx' : i % 3 === 1 ? 'app' : 'sys',
    loginUsername: `user${pad(i + 1, 2)}`,
    state: i % 5 === 4 ? '1' : '0',
    tenantName: pick(ORGANS, i),
  }),
);

// ---------------------------------------------------------------- 字典管理

export interface AofeiDictKeyRow {
  chargeDate: string;
  chargePerson: string;
  code: string;
  createPerson: string;
  createdDate: string;
  desc: string;
  disabled: string;
  id: string;
}

export const aofeiDictKeyRows: AofeiDictKeyRow[] = [
  { chargeDate: '2026-09-01', chargePerson: '张伟', code: 'pv_type', createPerson: '系统', createdDate: '2023-01-01 00:00:00', desc: '组串类型', disabled: '0', id: 'dict-001' },
  { chargeDate: '2026-09-01', chargePerson: '张伟', code: 'alarm_level', createPerson: '系统', createdDate: '2023-01-01 00:00:00', desc: '告警级别', disabled: '0', id: 'dict-002' },
  { chargeDate: '2026-09-02', chargePerson: '王芳', code: 'bank_type', createPerson: '李强', createdDate: '2023-05-12 09:00:00', desc: '银行名称', disabled: '0', id: 'dict-003' },
  { chargeDate: '', chargePerson: '', code: 'device_state', createPerson: '系统', createdDate: '2024-02-03 11:24:00', desc: '设备状态', disabled: '1', id: 'dict-004' },
];

// ---------------------------------------------------------------- 告警分类

export interface AofeiAlarmClassRow {
  alarmLevel: string;
  category: string;
  id: string;
  inventoryObject: string;
  measurementSeries: string;
  measurementType: string;
  name: string;
  parameterMeasurementType: string;
}

export const aofeiAlarmClassRows: AofeiAlarmClassRow[] = [
  { alarmLevel: '严重', category: '电气量', id: 'ac-001', inventoryObject: '逆变器', measurementSeries: 'SUN2000', measurementType: '交流电流', name: '交流过流', parameterMeasurementType: 'Iac' },
  { alarmLevel: '重要', category: '状态量', id: 'ac-002', inventoryObject: '逆变器', measurementSeries: 'SUN2000', measurementType: '绝缘阻抗', name: '绝缘阻抗异常', parameterMeasurementType: 'Riso' },
  { alarmLevel: '一般', category: '电气量', id: 'ac-003', inventoryObject: '组串', measurementSeries: '通用', measurementType: '直流电流', name: '组串电流异常', parameterMeasurementType: 'Idc' },
  { alarmLevel: '重要', category: '通信', id: 'ac-004', inventoryObject: '采集器', measurementSeries: 'DTU-4G', measurementType: '心跳', name: '设备离线', parameterMeasurementType: 'Online' },
];

export interface AofeiAlarmMappingRow {
  alarmFaultClassificationId: string;
  alarmId: string;
  alarmLevelDesc: string;
  category: string;
  deviceModel: string;
  id: string;
  inventoryObject: string;
  name: string;
}

export const aofeiAlarmMappingRows: AofeiAlarmMappingRow[] = [
  { alarmFaultClassificationId: 'ac-001', alarmId: '401', alarmLevelDesc: '严重', category: '电气量', deviceModel: 'SUN2000-100KTL', id: 'am-001', inventoryObject: '逆变器', name: 'GridOverCurrent' },
  { alarmFaultClassificationId: 'ac-002', alarmId: '402', alarmLevelDesc: '重要', category: '状态量', deviceModel: 'SUN2000-100KTL', id: 'am-002', inventoryObject: '逆变器', name: 'IsoResistanceLow' },
  { alarmFaultClassificationId: 'ac-003', alarmId: '403', alarmLevelDesc: '一般', category: '电气量', deviceModel: '通用', id: 'am-003', inventoryObject: '组串', name: 'StringCurrentLow' },
  { alarmFaultClassificationId: 'ac-004', alarmId: '404', alarmLevelDesc: '重要', category: '通信', deviceModel: 'DTU-4G', id: 'am-004', inventoryObject: '采集器', name: 'DeviceOffline' },
];

// ---------------------------------------------------------------- 设备监测（deviceMonitor 单设备详情）

export type AofeiMonitorDeviceType =
  | 'camera'
  | 'gauge'
  | 'inverter'
  | 'municipal'
  | 'robot';

export interface AofeiMonitorDevice {
  alarmstate: string;
  deviceType: AofeiMonitorDeviceType;
  effective?: number;
  id: string;
  model: string;
  name: string;
  powerStationName: string;
  powerStationUuid: string;
  sn: string;
  title: string;
  value?: number;
  [key: string]: any;
}

const MONITOR_TYPE_TITLES: Record<AofeiMonitorDeviceType, string> = {
  camera: '摄像头',
  gauge: '计量表',
  inverter: '逆变器',
  municipal: '市电监测',
  robot: '干刷机器人',
};

function hashStr(s: string) {
  let h = 0;
  for (const c of s) {
    h = (h * 31 + c.charCodeAt(0)) % 99_731;
  }
  return h;
}

function monitorTime(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const INVERTER_RATED_POWER: Record<string, number> = {
  'Ginlong 15KTL': 15_000,
  'SG110CX': 110_000,
  'SUN2000-100KTL': 100_000,
  'SUN2000-30KTL': 30_000,
};

const CAMERA_MODELS = ['海康威视 DS-2DC4423IW', '大华 DH-IPC-HFW5442T'];
const MUNICIPAL_MODELS = ['安科瑞 ARCM310', '正泰 ACM352'];
const ROBOT_MODELS = ['伏科 PV-C1 干刷机器人', '曜阳 YH-R2 干刷机器人'];

/** 设备取自设备列表（逆变器/计量表）+ 每个电站摄像头/市电监测/干刷机器人各 1 */
export const aofeiMonitorDevices: AofeiMonitorDevice[] = (() => {
  const rows: AofeiMonitorDevice[] = [];
  const inverterModels = HARDWARE_MODELS.Inverter!.hardwareModelVO;
  const gaugeModels = HARDWARE_MODELS.GaugeTable!.hardwareModelVO;

  aofeiDevices
    .filter((d) => d.dynamictype === 'Inverter')
    .forEach((d, idx) => {
      const model =
        inverterModels.find((m) => m.uuid === d.modeluuid)?.modelname ??
        inverterModels[idx % inverterModels.length]!.modelname;
      rows.push({
        alarmstate: d.alarmstate,
        deviceType: 'inverter',
        effective: Math.round((3 + (idx % 5) * 0.4) * 10) / 10,
        id: `mon-inv-${d.id}`,
        model,
        name: d.name,
        powerStationName: d.powerStationName ?? '',
        powerStationUuid: d.stationUuid ?? '',
        sn: d.sn,
        title: MONITOR_TYPE_TITLES.inverter,
        value: INVERTER_RATED_POWER[model] ?? 50_000,
      });
    });

  aofeiDevices
    .filter((d) => d.dynamictype === 'GaugeTable')
    .forEach((d, idx) => {
      const model =
        gaugeModels.find((m) => m.uuid === d.modeluuid)?.modelname ??
        gaugeModels[idx % gaugeModels.length]!.modelname;
      rows.push({
        alarmstate: d.alarmstate,
        deviceType: 'gauge',
        id: `mon-gt-${d.id}`,
        model,
        name: d.name,
        powerStationName: d.powerStationName ?? '',
        powerStationUuid: d.stationUuid ?? '',
        sn: d.sn,
        title: MONITOR_TYPE_TITLES.gauge,
      });
    });

  POWERSTATIONS.forEach((ps, s) => {
    rows.push({
      alarmstate: s === 4 ? 'Offline' : 'Normal',
      deviceType: 'camera',
      id: `mon-cam-${pad(s + 1)}`,
      model: CAMERA_MODELS[s % 2]!,
      name: `${pad(s + 1)}号摄像头`,
      powerStationName: ps.name,
      powerStationUuid: ps.uuid,
      sn: `CAM2024030${pad(s + 1)}`,
      title: MONITOR_TYPE_TITLES.camera,
    });
    rows.push({
      alarmstate: 'Normal',
      deviceType: 'municipal',
      id: `mon-mun-${pad(s + 1)}`,
      model: MUNICIPAL_MODELS[s % 2]!,
      name: `${pad(s + 1)}号市电监测`,
      powerStationName: ps.name,
      powerStationUuid: ps.uuid,
      sn: `MUN2024030${pad(s + 1)}`,
      title: MONITOR_TYPE_TITLES.municipal,
    });
    rows.push({
      alarmstate: 'Normal',
      deviceType: 'robot',
      id: `mon-rob-${pad(s + 1)}`,
      model: ROBOT_MODELS[s % 2]!,
      name: `${pad(s + 1)}号干刷机器人`,
      powerStationName: ps.name,
      powerStationUuid: ps.uuid,
      sn: `ROB2024030${pad(s + 1)}`,
      title: MONITOR_TYPE_TITLES.robot,
    });
  });
  return rows;
})();

// ---------------------------------------------------------------- 市电监测记录

export interface AofeiDetectorRecord {
  alarmState: string;
  id: string;
  sn: string;
  statusChangeTime: string;
}

export const aofeiDetectorRecords: AofeiDetectorRecord[] = (() => {
  const rows: AofeiDetectorRecord[] = [];
  aofeiMonitorDevices
    .filter((d) => d.deviceType === 'municipal')
    .forEach((dev, s) => {
      for (let k = 0; k < 12; k++) {
        const state = k % 6 === 3 ? 'Alarm' : k % 7 === 5 ? 'Offline' : 'Normal';
        rows.push({
          alarmState: state,
          id: `dr-${dev.sn}-${k}`,
          sn: dev.sn,
          statusChangeTime: `2026-10-${pad(25 - k)} ${pad(8 + ((k + s) % 14))}:${pad((k * 7) % 60)}:00`,
        });
      }
    });
  return rows;
})();

// ---------------------------------------------------------------- 干刷机器人清洗记录

export interface AofeiRobotRecord {
  cleanEndTime: string;
  cleanStartTime: string;
  cleanState: string;
  id: string;
  sn: string;
}

export const aofeiRobotRecords: AofeiRobotRecord[] = (() => {
  const rows: AofeiRobotRecord[] = [];
  aofeiMonitorDevices
    .filter((d) => d.deviceType === 'robot')
    .forEach((dev, s) => {
      for (let k = 0; k < 8; k++) {
        rows.push({
          cleanEndTime: k === 0 ? '' : `2026-10-${pad(24 - k)} 11:${pad((k * 11) % 60)}:00`,
          cleanStartTime: `2026-10-${pad(24 - k)} 09:${pad((k * 13) % 60)}:00`,
          cleanState: k === 0 && s % 2 === 0 ? 'cleaning' : 'over',
          id: `rr-${dev.sn}-${k}`,
          sn: dev.sn,
        });
      }
    });
  return rows;
})();

/** 触发一次清洗（原站为异步任务，mock 直接生成一条已完成记录便于查看报告） */
export function controlDryBrushRobot(sn: string): AofeiRobotRecord {
  const now = Date.now();
  const record: AofeiRobotRecord = {
    cleanEndTime: monitorTime(now),
    cleanStartTime: monitorTime(now - 2 * 3600_000),
    cleanState: 'over',
    id: `rr-${sn}-${now}`,
    sn,
  };
  const idx = aofeiRobotRecords.findIndex((r) => r.sn === sn);
  if (idx >= 0) {
    aofeiRobotRecords.splice(idx, 0, record);
  } else {
    aofeiRobotRecords.unshift(record);
  }
  return record;
}

export interface AofeiRobotReport {
  afterPowerGeneration: number;
  agoPowerGeneration: number;
  cleanEndTime: string;
  cleanStartTime: string;
  efficiency: number;
}

export function getRobotReport(id: string): AofeiRobotReport {
  const record = aofeiRobotRecords.find((r) => r.id === id);
  const h = hashStr(id);
  const ago = 1500 + (h % 900);
  const after = Math.round(ago * (1.06 + (h % 7) / 100) * 10) / 10;
  return {
    afterPowerGeneration: after,
    agoPowerGeneration: ago,
    cleanEndTime: record?.cleanEndTime ?? '',
    cleanStartTime: record?.cleanStartTime ?? '',
    efficiency: Math.round(((after - ago) / ago) * 1000) / 1000,
  };
}
