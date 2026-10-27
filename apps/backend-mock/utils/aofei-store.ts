/**
 * aofeine 原站接口的 mock 数据存储（模块级单例，跨 handler 共享）
 * envelope 与原站一致：{ code: 200, success: true, msg: 'ok', total, data }
 */

export interface AofeiDynamicField {
  fieldId: string;
  id: string;
  title: string;
  type: string;
  units?: string;
  validationtype?: string;
}

export interface AofeiHardwareModel {
  dynamicFieldVO: AofeiDynamicField[];
  hardwareModelVO: Array<{ modelname: string; uuid: string }>;
}

export interface AofeiDevice {
  acquisitionfrequency?: string;
  alarmstate: string;
  area?: string;
  changeddate?: string;
  createdDate: string;
  dynamictype: string;
  esnCode?: string;
  gaugetablecategory?: string;
  id: string;
  isVirtually: boolean;
  iscommunication: string;
  isdirectcurrent?: string;
  meterNumber?: string;
  modeluuid: string;
  name: string;
  offlinetime?: string;
  photovoltaicdevicetype?: string;
  powerStationName?: string;
  powerstationuuid?: string[];
  province?: string;
  sn: string;
  stationUuid?: string;
  usagestatus: string;
  [key: string]: any;
}

export interface AofeiDynamicValue {
  changevalue?: string;
  fieldId: string;
  id: string;
  objectId: string;
  value?: string;
}

export function aofeiSuccess(data: any, total?: number) {
  const body: Record<string, any> = {
    code: 200,
    success: true,
    msg: 'ok',
    data,
  };
  if (total !== undefined) {
    body.total = total;
  }
  return body;
}

export function aofeiError(msg: string) {
  return { code: 500, success: false, msg, data: null };
}

// ---------------------------------------------------------------- 设备类型

export const DEVICE_TYPES = [
  { name: 'Inverter', title: '逆变器' },
  { name: 'GaugeTable', title: '计量表' },
  { name: 'WeatherStation', title: '气象站' },
  { name: 'Collector', title: '采集器' },
];

// ---------------------------------------------------------------- 电站

export const POWERSTATIONS = [
  { name: '杭州滨江屋顶分布式电站', province: '浙江省', uuid: 'ps-0001' },
  { name: '宁波慈溪渔光互补电站', province: '浙江省', uuid: 'ps-0002' },
  { name: '苏州工业园区地面电站', province: '江苏省', uuid: 'ps-0003' },
  { name: '合肥肥东山丘电站', province: '安徽省', uuid: 'ps-0004' },
  { name: '上海临港屋顶电站', province: '上海市', uuid: 'ps-0005' },
  { name: '乌兰察布不冻河净水厂光伏', province: '内蒙古自治区', uuid: 'ps-0006' },
  { name: '商都三大倾污水厂光伏', province: '内蒙古自治区', uuid: 'ps-0007' },
  { name: '大同云冈区山地电站', province: '山西省', uuid: 'ps-0008' },
  { name: '渭南大荔农光互补电站', province: '陕西省', uuid: 'ps-0009' },
  { name: '潍坊寒亭分布式电站', province: '其他', uuid: 'ps-0010' },
];

// ---------------------------------------------------------------- 硬件型号与动态字段

const inverterFields: AofeiDynamicField[] = [
  { fieldId: 'f001', id: 'df001', title: '额定功率(kW)', type: 'Textbox', units: 'kW', validationtype: 'Required' },
  { fieldId: 'f002', id: 'df002', title: '最大直流输入电压(V)', type: 'Textbox', units: 'V' },
  { fieldId: 'f003', id: 'df003', title: 'MPPT路数', type: 'Textbox' },
  { fieldId: 'f004', id: 'df004', title: '最大效率(%)', type: 'Textbox', units: '%' },
  { fieldId: 'f005', id: 'df005', title: '防护等级', type: 'Dropdown' },
];

const gaugeTableFields: AofeiDynamicField[] = [
  { fieldId: 'f101', id: 'df101', title: '额定电压(V)', type: 'Textbox', units: 'V', validationtype: 'Required' },
  { fieldId: 'f102', id: 'df102', title: '额定电流(A)', type: 'Textbox', units: 'A' },
  { fieldId: 'f103', id: 'df103', title: '功率因数', type: 'Textbox' },
  { fieldId: 'f104', id: 'df104', title: '电表常数(imp/kWh)', type: 'Textbox' },
];

const weatherStationFields: AofeiDynamicField[] = [
  { fieldId: 'f201', id: 'df201', title: '环境温度(℃)', type: 'Textbox', units: '℃', validationtype: 'Required' },
  { fieldId: 'f202', id: 'df202', title: '组件温度(℃)', type: 'Textbox', units: '℃' },
  { fieldId: 'f203', id: 'df203', title: '风速(m/s)', type: 'Textbox', units: 'm/s' },
  { fieldId: 'f204', id: 'df204', title: '辐照度(W/m²)', type: 'Textbox', units: 'W/m²' },
];

const collectorFields: AofeiDynamicField[] = [
  { fieldId: 'f301', id: 'df301', title: '通信协议', type: 'Textbox', validationtype: 'Required' },
  { fieldId: 'f302', id: 'df302', title: '心跳周期(分钟)', type: 'Textbox', units: 'min' },
  { fieldId: 'f303', id: 'df303', title: '采集频率(秒)', type: 'Textbox', units: 's' },
];

export const HARDWARE_MODELS: Record<string, AofeiHardwareModel> = {
  Collector: {
    dynamicFieldVO: collectorFields,
    hardwareModelVO: [
      { modelname: '颂德 DTU-4G', uuid: 'hm-col-1' },
      { modelname: '有人 USR-IOT', uuid: 'hm-col-2' },
    ],
  },
  GaugeTable: {
    dynamicFieldVO: gaugeTableFields,
    hardwareModelVO: [
      { modelname: '正泰 DDSU666', uuid: 'hm-gt-1' },
      { modelname: '安科瑞 DTSD1352', uuid: 'hm-gt-2' },
      { modelname: '华立 DTZY545', uuid: 'hm-gt-3' },
    ],
  },
  Inverter: {
    dynamicFieldVO: inverterFields,
    hardwareModelVO: [
      { modelname: '华为 SUN2000-100KTL', uuid: 'hm-inv-1' },
      { modelname: '华为 SUN2000-30KTL', uuid: 'hm-inv-2' },
      { modelname: '阳光电源 SG110CX', uuid: 'hm-inv-3' },
      { modelname: '锦浪 Ginlong 15KTL', uuid: 'hm-inv-4' },
    ],
  },
  WeatherStation: {
    dynamicFieldVO: weatherStationFields,
    hardwareModelVO: [
      { modelname: '福布斯 FST100', uuid: 'hm-ws-1' },
      { modelname: '建恒 JH-QX100', uuid: 'hm-ws-2' },
    ],
  },
};

const FIELD_DEFAULT_VALUES: Record<string, string> = {
  f001: '110',
  f002: '1100',
  f003: '10',
  f004: '98.8',
  f005: 'IP65',
  f101: '220',
  f102: '80',
  f103: '0.99',
  f104: '1600',
  f201: '25.6',
  f202: '42.3',
  f203: '3.2',
  f204: '860',
  f301: 'Modbus-TCP',
  f302: '5',
  f303: '10',
};

// ---------------------------------------------------------------- 设备种子数据

function pad(n: number, len = 2) {
  return `${n}`.padStart(len, '0');
}

function seedDevices(): AofeiDevice[] {
  const devices: AofeiDevice[] = [];
  let seq = 0;

  const push = (
    d: Partial<AofeiDevice> & Pick<AofeiDevice, 'dynamictype' | 'name' | 'sn' | 'modeluuid'>,
    stationIndex?: number,
  ) => {
    seq += 1;
    const station =
      POWERSTATIONS[
        stationIndex ?? (seq - 1) % POWERSTATIONS.length
      ]!;
    devices.push({
      acquisitionfrequency: 'Day',
      alarmstate: 'Normal',
      createdDate: `2024-03-${pad(((seq * 3) % 27) + 1)} 09:${pad(seq % 60)}:00`,
      dynamictype: d.dynamictype,
      esnCode: d.esnCode,
      gaugetablecategory: d.gaugetablecategory,
      id: `dev-${pad(seq, 3)}`,
      isVirtually: false,
      iscommunication: 'true',
      isdirectcurrent: d.isdirectcurrent,
      meterNumber: d.meterNumber,
      modeluuid: d.modeluuid,
      name: d.name,
      photovoltaicdevicetype: d.photovoltaicdevicetype,
      powerStationName: station.name,
      powerstationuuid: [station.uuid],
      province: station.province,
      sn: d.sn,
      stationUuid: station.uuid,
      usagestatus: 'InUse',
      ...d,
    } as AofeiDevice);
  };

  // 30 台逆变器：前 2 台属于 1 号电站，其余分布在 6 号电站（1#NB ~ 7#NB）
  const inverterModels = HARDWARE_MODELS.Inverter!.hardwareModelVO;
  for (let i = 1; i <= 30; i++) {
    const offline = i === 4 || i === 11;
    const isMainStation = i > 2;
    push(
      {
        alarmstate: i === 7 ? 'Alarm' : offline ? 'Offline' : 'Normal',
        dynamictype: 'Inverter',
        esnCode: `ESN${2023000 + i}`,
        isdirectcurrent: i % 2 === 0 ? 'false' : 'true',
        isVirtually: i === 15,
        modeluuid: inverterModels[(i - 1) % inverterModels.length]!.uuid,
        name: isMainStation ? `${i - 2}#NB` : `${pad(i)}号逆变器`,
        offlinetime: offline ? `2024-05-${pad(i)} 18:30:00` : undefined,
        photovoltaicdevicetype: i % 2 === 0 ? 'ThreePhase' : 'SinglePhase',
        sn: `INV2024030${pad(i)}`,
      },
      isMainStation ? 5 : i - 1,
    );
  }

  // 8 块计量表
  const gaugeModels = HARDWARE_MODELS.GaugeTable!.hardwareModelVO;
  for (let i = 1; i <= 8; i++) {
    push({
      changeddate: i <= 3 ? `2024-04-${pad(i * 2)} 10:00:00` : undefined,
      dynamictype: 'GaugeTable',
      gaugetablecategory: i % 2 === 0 ? 'OnGrid' : 'GenerateElectricity',
      modeluuid: gaugeModels[(i - 1) % gaugeModels.length]!.uuid,
      name: `${pad(i)}号计量表`,
      sn: `GT2024030${pad(i)}`,
    });
  }

  // 4 座气象站
  const wsModels = HARDWARE_MODELS.WeatherStation!.hardwareModelVO;
  for (let i = 1; i <= 4; i++) {
    push({
      dynamictype: 'WeatherStation',
      modeluuid: wsModels[(i - 1) % wsModels.length]!.uuid,
      name: `${pad(i)}号气象站`,
      sn: `WS2024030${pad(i)}`,
    });
  }

  // 3 台采集器
  const colModels = HARDWARE_MODELS.Collector!.hardwareModelVO;
  for (let i = 1; i <= 3; i++) {
    push({
      dynamictype: 'Collector',
      modeluuid: colModels[(i - 1) % colModels.length]!.uuid,
      name: `${pad(i)}号采集器`,
      sn: `COL2024030${pad(i)}`,
    });
  }

  return devices;
}

export const aofeiDevices: AofeiDevice[] = seedDevices();

// ---------------------------------------------------------------- 动态参数值

/** key: `${objectId}:${fieldId}` */
const dynamicValueMap = new Map<string, AofeiDynamicValue>();

export function ensureDynamicValues(device: AofeiDevice): AofeiDynamicValue[] {
  const model = HARDWARE_MODELS[device.dynamictype];
  const fields = model?.dynamicFieldVO ?? [];
  const result: AofeiDynamicValue[] = [];
  fields.forEach((field, idx) => {
    const key = `${device.id}:${field.fieldId}`;
    let entry = dynamicValueMap.get(key);
    if (!entry) {
      entry = {
        fieldId: field.fieldId,
        id: `dv-${device.id}-${field.fieldId}`,
        objectId: device.id,
        value: FIELD_DEFAULT_VALUES[field.fieldId] ?? `${idx + 1}`,
      };
      dynamicValueMap.set(key, entry);
    }
    result.push(entry);
  });
  return result;
}

export function upsertDynamicValues(values: AofeiDynamicValue[]) {
  for (const v of values) {
    dynamicValueMap.set(`${v.dynamicobjectid}:${v.fieldId}`, v);
  }
}

// ---------------------------------------------------------------- 组串配置

export interface AofeiStringConfig {
  attachmentIdList?: string[];
  coefficient?: number;
  id: string;
  maxModulePower?: number;
  moduleQuantity?: number;
  pvIndex: string;
  pvType?: string;
  remark?: string;
  sn?: string;
  stringCapacity?: number;
}

/** key: sn */
const stringConfigMap = new Map<string, AofeiStringConfig[]>();

// 为前 10 台逆变器生成组串配置
for (let i = 1; i <= 10; i++) {
  const sn = `INV2024030${pad(i)}`;
  const count = 8 + (i % 4);
  const list: AofeiStringConfig[] = [];
  for (let p = 1; p <= count; p++) {
    const quantity = p % 2 === 0 ? 26 : 18;
    const power = 550;
    list.push({
      attachmentIdList: [],
      coefficient: 1,
      id: `sc-${sn}-${p}`,
      maxModulePower: power,
      moduleQuantity: quantity,
      pvIndex: `PV${p}`,
      pvType: p % 3 === 0 ? 'GiveUp' : p % 2 === 0 ? 'Waiting' : 'Feasible',
      remark: p === 1 ? '靠近围栏，巡检不便' : '',
      sn,
      stringCapacity: quantity * power,
    });
  }
  stringConfigMap.set(sn, list);
}

export function getStringConfigs(sn: string) {
  return stringConfigMap.get(sn) ?? [];
}

export function saveStringConfigs(sn: string, list: AofeiStringConfig[]) {
  stringConfigMap.set(
    sn,
    list.map((item, idx) => ({
      ...item,
      id: item.id || `sc-${sn}-${idx + 1}`,
      sn,
    })),
  );
}

// ---------------------------------------------------------------- 字典

export const DICTS: Record<string, any> = {
  pv_type: {
    valueList: [
      { code: 'Feasible', desc: '正常运维型', id: 'dict-pv-1' },
      { code: 'Waiting', desc: '等待恢复型', id: 'dict-pv-2' },
      { code: 'GiveUp', desc: '伤重弃疗型', id: 'dict-pv-3' },
    ],
  },
};

// ---------------------------------------------------------------- 附件

/** key: attachmentId */
export const aofeiAttachments = new Map<string, {
  base64: string;
  contentType: string;
  filename: string;
}>();

export function addAttachment(filename: string, contentType: string, base64: string) {
  const id = `att-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
  aofeiAttachments.set(id, { base64, contentType, filename });
  return id;
}
