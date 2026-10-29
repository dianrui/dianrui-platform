/**
 * 设备监测（/PowerStation/deviceMonitor）真实接口适配
 *
 * GET  /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationList
 * GET  /api/aofei-online-monitor/app/power_device/getDeviceByStation?StationUuid=
 * GET  /api/aofei-online-monitor/app/power_device/getRealTimeGaugeTable?devSN=
 * POST /api/aofei-online-monitor/app/power_device/getRealTimeDev
 * POST /api/aofei-online-monitor/app/power_device/getHistoryGaugeTable
 * POST /api/aofei-online-monitor/app/power_device/getHistoryDev
 */
import { requestClient } from '#/api/request';

export interface MonitorStation {
  address: string;
  capacity: number;
  name: string;
  status: '告警' | '离线' | '正常';
  uuid: string;
}

export interface MonitorDeviceRow {
  /** 页面使用的设备类别（与页签一致） */
  type: '环境监测仪' | '计量表' | '逆变器';
  id: string;
  model: string;
  name: string;
  sn: string;
  status: '告警' | '离线' | '正常';
  title: string;
}

function text(value: any): string {
  return value === null || value === undefined ? '' : String(value).trim();
}

function mapStationStatus(value: any): MonitorStation['status'] {
  const raw = text(value);
  if (/alarm|告警/i.test(raw)) return '告警';
  if (/offline|离线/i.test(raw)) return '离线';
  return '正常';
}

function mapDeviceStatus(value: any): MonitorDeviceRow['status'] {
  const raw = text(value);
  if (/alarm|告警/i.test(raw)) return '告警';
  if (/offline|离线/i.test(raw)) return '离线';
  return '正常';
}

function deviceTypeOf(title: string): MonitorDeviceRow['type'] {
  if (title.includes('逆变')) return '逆变器';
  if (title.includes('环境')) return '环境监测仪';
  return '计量表';
}

/** 电站下拉/列表 */
export async function fetchMonitorStations(): Promise<MonitorStation[]> {
  const rows: any[] = await requestClient.get<any[]>(
    '/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationList',
  );
  return (rows ?? []).map((row) => ({
    address: text(row?.address),
    capacity: Number(row?.installcapacity ?? 0),
    name: text(row?.name),
    status: mapStationStatus(row?.powerstationalarmstate),
    uuid: text(row?.uuid),
  }));
}

/** 某电站下的设备列表 */
export async function fetchMonitorDevices(
  stationUuid: string,
): Promise<MonitorDeviceRow[]> {
  const rows: any[] = await requestClient.get<any[]>(
    '/aofei-online-monitor/app/power_device/getDeviceByStation',
    { params: { StationUuid: stationUuid } },
  );
  return (rows ?? []).map((row) => {
    const title = text(row?.title);
    return {
      id: text(row?.id),
      model: text(row?.modelname),
      name: text(row?.name),
      sn: text(row?.sn),
      status: mapDeviceStatus(row?.alarmstate),
      title,
      type: deviceTypeOf(title),
    };
  });
}

/** 计量表实时电量（尖峰平谷正反向，lm* 为上月） */
export interface GaugeRealtime {
  lastForward: number[];
  lastReverse: number[];
  currentForward: number[];
  currentReverse: number[];
  time: string;
}

export async function fetchGaugeRealtime(sn: string): Promise<GaugeRealtime> {
  const data: any = await requestClient.get<any>(
    '/aofei-online-monitor/app/power_device/getRealTimeGaugeTable',
    { params: { devSN: sn } },
  );
  const energy = data?.energy ?? {};
  const num = (key: string) => Number(energy?.[key] ?? 0);
  return {
    currentForward: [
      num('topPhPlus'),
      num('peakPhPlus'),
      num('flatPhPlus'),
      num('valleyPhPlus'),
    ],
    currentReverse: [
      num('topPhMinus'),
      num('peakPhMinus'),
      num('flatPhMinus'),
      num('valleyPhMinus'),
    ],
    lastForward: [
      num('lmtopPhPlus'),
      num('lmpeakPhPlus'),
      num('lmflatPhPlus'),
      num('lmvalleyPhPlus'),
    ],
    lastReverse: [
      num('lmtopPhMinus'),
      num('lmpeakPhMinus'),
      num('lmflatPhMinus'),
      num('lmvalleyPhMinus'),
    ],
    time: text(energy?.time ?? data?.time),
  };
}

/** 逆变器实时数据 */
export interface InverterRealtime {
  acCurrents: number[];
  acVoltages: number[];
  dailyEnergy: number;
  dcCurrents: number[];
  dcPower: number;
  dcVoltages: number[];
  efficiency: number;
  frequency: number;
  power: number;
  powerFactor: number;
  status: string;
  temp: number;
  time: string;
  totalEnergy: number;
}

function firstNumber(obj: any): number {
  if (!obj) return 0;
  if (typeof obj === 'number') return obj;
  const values = Object.values(obj).filter((v) => typeof v === 'number') as number[];
  return values.length > 0 ? Number(values[0]) : 0;
}

function numberList(obj: any): number[] {
  if (!obj || typeof obj !== 'object') return [];
  return Object.values(obj)
    .filter((v) => typeof v === 'number')
    .map((v) => Number(v));
}

export async function fetchInverterRealtime(
  sn: string,
): Promise<InverterRealtime> {
  const data: any = await requestClient.post<any>(
    '/aofei-online-monitor/app/power_device/getRealTimeDev',
    { devSN: sn },
  );
  return {
    acCurrents: numberList(data?.current),
    acVoltages: numberList(data?.voltage),
    dailyEnergy: firstNumber(data?.energy?.dph),
    dcCurrents: numberList(data?.dcCurrent),
    dcPower: firstNumber(data?.dcPower?.pdc ?? data?.dcPower),
    dcVoltages: numberList(data?.dcVoltage),
    efficiency: firstNumber(data?.tf),
    frequency: firstNumber(data?.frequency?.pgf ?? data?.frequency),
    power: firstNumber(data?.power?.p ?? data?.power),
    powerFactor: firstNumber(data?.powerFactor?.pf ?? data?.powerFactor),
    status: text(data?.status?.inverterStatus) || '运行中',
    temp: firstNumber(data?.temp?.tcin ?? data?.temp),
    time: text(data?.time),
    totalEnergy: firstNumber(data?.energy?.tph),
  };
}

/** 历史曲线 */
export interface HistoryPoint {
  time: string;
  value: number;
}

export async function fetchGaugeHistory(params: {
  deviceParameterEnum: string;
  endTime: string;
  sn: string;
  startTime: string;
}): Promise<HistoryPoint[]> {
  const rows: any[] = await requestClient.post<any[]>(
    '/aofei-online-monitor/app/power_device/getHistoryGaugeTable',
    params,
  );
  return flattenHistory(rows);
}

export async function fetchInverterHistory(params: {
  deviceParameterEnum: string;
  endTime: string;
  sn: string;
  startTime: string;
}): Promise<HistoryPoint[]> {
  const rows: any[] = await requestClient.post<any[]>(
    '/aofei-online-monitor/app/power_device/getHistoryDev',
    params,
  );
  return flattenHistory(rows);
}

/** 接口返回 [{ category, echartVOList: [{ data, time }] }] */
function flattenHistory(rows: any[]): HistoryPoint[] {
  const list: HistoryPoint[] = [];
  for (const row of rows ?? []) {
    const points: any[] = Array.isArray(row?.echartVOList)
      ? row.echartVOList
      : [];
    for (const point of points) {
      list.push({
        time: text(point?.time),
        value: Number(point?.data ?? point?.value ?? 0),
      });
    }
  }
  return list;
}
