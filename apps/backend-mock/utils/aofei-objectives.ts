import type {
  AofeiObjectiveManager,
  AofeiObjectiveSiteSeed,
} from './aofei-objectives-store';

import {
  aofeiObjectiveManagers,
} from './aofei-objectives-store';

/**
 * 运维目标报表 / 运维目标看板 的 mock 计算逻辑。
 *
 * 原站接口：
 *   GET /aofei-power-station/powerStationProductionPlanning/list/responsiblePerson
 *   GET /aofei-power-station/powerStationProductionPlanning/pageTarget
 *   GET /aofei-power-station/powerStationProductionPlanning/operationManager/statistic
 *
 * 种子数据只保存站点 2026 年的月度目标 / 完成电量，其余聚合值（装机、满发小时、
 * 省 / 整体合计）在此按原站口径实时计算。
 */

/** 有目标数据的年份（原站仅 2026 年有目标） */
export const AOFEI_OBJECTIVE_YEAR = 2026;

/** 看板「情况说明」编辑结果（内存保存，重启 mock 后重置） */
const objectiveExceptions = new Map<
  string,
  Array<{ exceptionFactorDesc: string; remark: string }>
>();

export function listObjectiveExceptions(siteUuid: string) {
  return objectiveExceptions.get(siteUuid) ?? [];
}

export function saveObjectiveException(siteUuid: string, remark: string) {
  const text = String(remark ?? '').trim();
  if (!siteUuid || !text) {
    return [];
  }
  const list = objectiveExceptions.get(siteUuid) ?? [];
  list.push({ exceptionFactorDesc: '情况说明', remark: text });
  objectiveExceptions.set(siteUuid, list);
  return list;
}

const r2 = (value: number) => Math.round(value * 100) / 100;

const depth = (value: number) => Math.round(value * 10000) / 10000;

interface SiteSummary {
  actual: number;
  capacity: number;
  hours: number;
  hoursTarget: number;
  orm: number;
  target: number;
}

function summarizeSite(seed: AofeiObjectiveSiteSeed): SiteSummary {
  const capacity = Number(seed[4]);
  const annualTarget = seed[13].reduce((sum, item) => sum + Number(item), 0);
  const annualActual = seed[14].reduce((sum, item) => sum + Number(item), 0);
  return {
    actual: r2(annualActual),
    capacity,
    hours: r2(annualActual / capacity),
    hoursTarget: r2(annualTarget / capacity),
    orm: Number(seed[10]),
    target: r2(annualTarget),
  };
}

function sumBy(items: SiteSummary[], key: 'actual' | 'capacity' | 'target') {
  return r2(items.reduce((sum, item) => sum + item[key], 0));
}

/** 运维经理（负责人）下拉选项 */
export function listObjectivePersons() {
  return aofeiObjectiveManagers.map((item) => ({
    id: item.uuid,
    uuid: item.uuid,
    fullName: item.fullName,
    avatar: item.avatar,
    phone: item.phone,
    regionIdList: [] as string[],
  }));
}

export function findObjectiveManager(fullName?: string) {
  const name = String(fullName ?? '').trim();
  if (!name) {
    return aofeiObjectiveManagers[0];
  }
  return aofeiObjectiveManagers.find((item) => item.fullName === name);
}

interface SiteEntry {
  manager: AofeiObjectiveManager;
  province: string;
  seed: AofeiObjectiveSiteSeed;
  summary: SiteSummary;
}

function listSiteEntries(manager: AofeiObjectiveManager): SiteEntry[] {
  const entries: SiteEntry[] = [];
  for (const province of manager.provinces) {
    for (const seed of province.sites) {
      entries.push({
        manager,
        province: province.province,
        seed,
        summary: summarizeSite(seed),
      });
    }
  }
  return entries;
}

/** 运维目标报表分页数据（与 pageTarget 接口结构一致） */
export function pageObjectiveTargets(query: {
  chargeperson?: string;
  current?: number | string;
  pageSize?: number | string;
  siteName?: string;
  year?: number | string;
}) {
  const year = Number(query.year ?? AOFEI_OBJECTIVE_YEAR);
  if (year !== AOFEI_OBJECTIVE_YEAR) {
    return { list: [] as Record<string, any>[], total: 0 };
  }

  const manager = findObjectiveManager(query.chargeperson);
  const managers = manager ? [manager] : aofeiObjectiveManagers;
  const keyword = String(query.siteName ?? '')
    .trim()
    .toLowerCase();

  let entries = managers.flatMap((item) => listSiteEntries(item));
  if (keyword) {
    entries = entries.filter((entry) =>
      String(entry.seed[0]).toLowerCase().includes(keyword),
    );
  }

  const total = entries.length;
  const current = Number(query.current ?? 1) || 1;
  const pageSize = Number(query.pageSize ?? 10) || 10;
  const offset = (current - 1) * pageSize;

  const list = entries.slice(offset, offset + pageSize).map((entry, index) => {
    const { seed, summary } = entry;
    const row: Record<string, any> = {
      id: String(offset + index + 1),
      innerSiteId: seed[6],
      siteUuid: `${seed[0]}`,
      year,
      chargeperson: entry.manager.fullName,
      siteName: seed[0],
      provincecitydistrict: seed[2],
      builddate: seed[3],
      installcapacity: seed[4],
      numOfMonthsOnline: String(seed[5]),
      phone: seed[6],
      investmentTotal: seed[7],
      costPerWatt: seed[8],
      energyKwh: seed[12],
      serviceHours: r2(seed[12] / seed[4]),
      energyKwhAsOfToday: seed[12],
      energyKwhCurrentAsOfToday: summary.actual,
      energyKwhCurrentAsOfTodayServiceHours: summary.hours,
      progressAsOfToday: summary.orm,
    };
    for (let month = 1; month <= 12; month++) {
      const target = Number(seed[13][month - 1] ?? 0);
      const actual = Number(seed[14][month - 1] ?? 0);
      row[`energyKwhMonth${month}`] = r2(target);
      row[`energyKwhCurrentMonth${month}`] = r2(actual);
      row[`energyKwhServiceHoursMonth${month}`] = r2(target / seed[4]);
      row[`energyKwhCurrentServiceHoursMonth${month}`] = r2(actual / seed[4]);
      row[`progressMonth${month}`] = target > 0 ? depth(actual / target) : 0;
    }
    return row;
  });

  return { list, total };
}

export interface ObjectiveStationNode {
  chargeperson: string;
  energyKwh?: number;
  energyKwhLastYear?: number;
  factorList: any[];
  installcapacity?: number;
  items?: ObjectiveStationNode[];
  lastYearItems: any[];
  numOfMonthsOnline?: string;
  phone?: string;
  progress?: number;
  province?: string;
  samePeriodLastYear?: number;
  serviceHours?: number;
  serviceHoursTarget?: number;
  siteUuid?: string;
  siteName?: string;
  workStatisticList?: Array<Record<string, any>>;
}

function buildStationNode(entry: SiteEntry, year: number): ObjectiveStationNode {
  const { seed, manager, summary } = entry;
  const months = seed[13].map((target: number, index: number) => {
    const actual = Number(seed[14][index] ?? 0);
    return {
      avatar: manager.avatar,
      siteName: seed[0],
      siteUuid: `${seed[0]}`,
      chargeperson: manager.fullName,
      builddate: `${seed[3]} 00:00:00`,
      installcapacity: seed[4],
      phone: seed[6],
      month: `${year}-${String(index + 1).padStart(2, '0')}-01`,
      province: seed[1],
      energyKwh: r2(actual),
      serviceHours: r2(actual / seed[4]),
      energyKwhTarget: r2(Number(target)),
      serviceHoursTarget: r2(Number(target) / seed[4]),
      progress: Number(target) > 0 ? depth(actual / Number(target)) : 0,
    };
  });

  const workOrderTypes = [
    ['ALARM_LOSS_ORDER', '告警消缺单'],
    ['INSPECTION_ORDER', '巡检单'],
    ['STRING_UPHOLD_ORDER', '组串维护单'],
  ];

  return {
    siteName: seed[0],
    siteUuid: `${seed[0]}`,
    chargeperson: manager.fullName,
    builddate: `${seed[3]} 00:00:00`,
    installcapacity: seed[4],
    numOfMonthsOnline: String(seed[5]),
    phone: seed[6],
    province: seed[1],
    energyKwh: summary.actual,
    energyKwhLastYear: 0,
    serviceHours: summary.hours,
    energyKwhTarget: summary.target,
    serviceHoursTarget: summary.hoursTarget,
    progress: summary.orm,
    samePeriodLastYear: seed[9],
    factorList: listObjectiveExceptions(`${seed[0]}`),
    lastYearItems: [],
    workStatisticList: workOrderTypes.map(([type, desc], index) => ({
      siteUuid: `${seed[0]}`,
      workOrderType: type,
      workOrderTypeDesc: desc,
      unstarted: String(seed[11][index] ?? 0),
      processing: '0',
      complete: '0',
    })),
    items: months,
  };
}

/** 运维目标看板数据（与 operationManager/statistic 接口结构一致） */
export function buildObjectiveStatistic(query: {
  chargeperson?: string;
  siteName?: string;
  year?: number | string;
}) {
  const year = Number(query.year ?? AOFEI_OBJECTIVE_YEAR);
  const manager = findObjectiveManager(query.chargeperson);
  if (!manager || year !== AOFEI_OBJECTIVE_YEAR) {
    return [];
  }

  const keyword = String(query.siteName ?? '')
    .trim()
    .toLowerCase();
  const allEntries = listSiteEntries(manager);
  const entries = keyword
    ? allEntries.filter((entry) =>
        String(entry.seed[0]).toLowerCase().includes(keyword),
      )
    : allEntries;

  if (entries.length === 0) {
    return [];
  }

  const totals = sumBy(
    entries.map((entry) => entry.summary),
    'actual',
  );
  const capacity = sumBy(
    entries.map((entry) => entry.summary),
    'capacity',
  );
  const target = sumBy(
    entries.map((entry) => entry.summary),
    'target',
  );

  const provinces = manager.provinces
    .map((province) => {
      const provinceEntries = entries.filter(
        (entry) => entry.province === province.province,
      );
      if (provinceEntries.length === 0) {
        return null;
      }
      const provinceActual = sumBy(
        provinceEntries.map((entry) => entry.summary),
        'actual',
      );
      const provinceCapacity = sumBy(
        provinceEntries.map((entry) => entry.summary),
        'capacity',
      );
      const provinceTarget = sumBy(
        provinceEntries.map((entry) => entry.summary),
        'target',
      );
      return {
        province: province.province,
        siteCount: String(provinceEntries.length),
        installcapacity: provinceCapacity,
        energyKwh: provinceActual,
        energyKwhLastYear: 0,
        serviceHours: provinceCapacity
          ? r2(provinceActual / provinceCapacity)
          : 0,
        energyKwhTarget: provinceTarget,
        serviceHoursTarget: provinceCapacity
          ? r2(provinceTarget / provinceCapacity)
          : 0,
        progress: keyword
          ? provinceTarget
            ? depth(provinceActual / provinceTarget)
            : 0
          : province.progress,
        items: provinceEntries.map((entry) => buildStationNode(entry, year)),
      };
    })
    .filter(Boolean);

  return [
    {
      chargeperson: manager.fullName,
      phone: manager.phone,
      avatar: manager.avatar,
      siteCount: String(entries.length),
      installcapacity: capacity,
      energyKwh: totals,
      serviceHours: capacity ? r2(totals / capacity) : 0,
      energyKwhTarget: target,
      serviceHoursTarget: capacity ? r2(target / capacity) : 0,
      progress: keyword
        ? target
          ? depth(totals / target)
          : 0
        : manager.progress,
      items: provinces,
    },
  ];
}
