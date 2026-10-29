import { aofeiStations, PROVINCES } from './aofei-pages-store';

/**
 * 发电曲线（/Statistical/curve）的 mock 数据。
 *
 * 原站接口：
 *   GET  /aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince
 *   GET  /aofei-power-station/PowerStation/power_station/listQueryByProvince/:province
 *   POST /aofei-statistic/Statistic/PowerGeneration/curve  { date, powerStationUuids }
 */

const DAY_MS = 86_400_000;

const pad = (value: number) => `${value}`.padStart(2, '0');

const toIntDate = (date: Date) =>
  Number(
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`,
  );

export interface AofeiProvinceStationStatistic {
  inverterNum: number;
  province: string;
  stationNumber: number;
  totalInstallcapacity: number;
}

/** 省份电站数量（用于左侧树第一层，源站只展示 stationNumber > 0 的省份） */
export function buildProvinceStationStatistics(): AofeiProvinceStationStatistic[] {
  const map = new Map<string, AofeiProvinceStationStatistic>();
  for (const item of PROVINCES) {
    if (!map.has(item.province)) {
      map.set(item.province, {
        province: item.province,
        stationNumber: 0,
        totalInstallcapacity: 0,
        inverterNum: 0,
      });
    }
  }
  for (const station of aofeiStations) {
    const target = map.get(station.province);
    if (target) {
      target.stationNumber += 1;
      target.totalInstallcapacity += Number(station.installcapacity);
      target.inverterNum += 6;
    }
  }
  return [...map.values()].map((item) => ({
    ...item,
    totalInstallcapacity:
      Math.round((item.totalInstallcapacity / 1000) * 100) / 100,
  }));
}

/** 按省份取电站（左侧树第二层） */
export function listSitesByProvince(province: string) {
  return aofeiStations
    .filter((station) => station.province === province)
    .map((station) => ({
      id: station.id,
      name: station.name,
      siteno: station.siteno,
      provincecitydistrict: station.provincecitydistrict,
      address: station.address,
      powerstationalarmstate: 'Normal',
      uuid: station.uuid,
    }));
}

export interface AofeiCurvePoint {
  powerStationName: string;
  time: number;
  value: number;
}

/**
 * 发电曲线：每个电站一组按日期升序的点。
 *
 * 口径与原站提示一致：以查询日为基准倒推 365 天（并网不足 365 天则取并网天数）；
 * 每个点展示「并网以来累计发电量 / 365」。并网时间越短，曲线起点越低、上升越明显，
 * 与源站新电站曲线的形态一致；老电站整体平缓上升。
 */
export function buildGenerationCurve(
  powerStationUuids: string[],
  date?: string,
): AofeiCurvePoint[][] {
  const uuids = new Set(powerStationUuids);
  const end = date ? new Date(`${date}T00:00:00`) : new Date();
  const endTime = Number.isNaN(end.getTime()) ? Date.now() : end.getTime();
  const windowStart = endTime - 364 * DAY_MS;

  return aofeiStations
    .filter((station) => uuids.has(station.uuid))
    .map((station, index) => {
      const build = new Date(`${station.builddate}T00:00:00`);
      const onlineStart = Math.min(
        Number.isNaN(build.getTime()) ? windowStart : build.getTime(),
        windowStart,
      );
      const capacity = Number(station.installcapacity) || 500;

      const points: AofeiCurvePoint[] = [];
      let cumulative = 0;
      for (let time = onlineStart; time <= endTime; time += DAY_MS) {
        const current = new Date(time);
        const dayOfYear = Math.floor(
          (time - new Date(current.getFullYear(), 0, 0).getTime()) / DAY_MS,
        );
        // 夏季发电高、冬季低
        const seasonal =
          0.62 + 0.46 * Math.sin(((dayOfYear - 80) / 365) * Math.PI * 2);
        // 稳定的逐日波动
        const noise =
          0.88 + (Math.sin(time / DAY_MS / 2.7 + index * 1.3) + 1) * 0.12;
        cumulative += capacity * 3.4 * seasonal * noise;
        if (time < windowStart) {
          continue;
        }
        points.push({
          powerStationName: station.name,
          time: toIntDate(current),
          value: Math.round((cumulative / 365) * 100) / 100,
        });
      }
      return points;
    })
    .filter((points) => points.length > 0);
}
