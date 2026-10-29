/**
 * 实时监测页常量：指标、状态、表格密度
 * 指标中英文与数值格式对齐原站 /PowerStation/RealTimeMonitoring
 */

export interface MetricDef {
  key: string;
  label: string;
  unit: string;
}

/** 逆变器历史指标（13 项，顺序与原站一致） */
export const INVERTER_METRICS: MetricDef[] = [
  { key: 'GENERATION', label: '发电量', unit: 'kWh' },
  { key: 'VOLTAGE_DC', label: '直流电压', unit: 'V' },
  { key: 'CURRENT_DC', label: '直流电流', unit: 'A' },
  { key: 'POWER_DC', label: '直流总功率', unit: 'W' },
  { key: 'VOLTAGE_AC', label: '交流电压', unit: 'V' },
  { key: 'CURRENT_AC', label: '交流电流', unit: 'A' },
  { key: 'POWER_ACTIVE', label: '输出有功功率', unit: 'W' },
  { key: 'POWER_REACTIVE', label: '交流侧无功功率', unit: 'kvar' },
  { key: 'POWER_FACTOR', label: '功率因数', unit: '' },
  { key: 'FREQUENCY', label: '频率', unit: 'Hz' },
  { key: 'EFFICIENCY', label: '转换效率', unit: '%' },
  { key: 'TEMPERATURE', label: '温度', unit: '℃' },
  { key: 'STATUS', label: '设备状态', unit: '' },
];

/** 计量表历史指标（18 项，顺序与原站一致） */
export const GAUGE_METRICS: MetricDef[] = [
  { key: 'REVERSE_PEAK', label: '上1月反向有功尖电量', unit: 'kWh' },
  { key: 'REVERSE_OFF_PEAK', label: '上1月反向有功谷电量', unit: 'kWh' },
  { key: 'REVERSE_SHOULDER', label: '上1月反向有功平电量', unit: 'kWh' },
  { key: 'REVERSE_VALLEY', label: '上1月反向有功峰电量', unit: 'kWh' },
  { key: 'FORWARD_PEAK', label: '上1月正向有功尖电量', unit: 'kWh' },
  { key: 'FORWARD_OFF_PEAK', label: '上1月正向有功谷电量', unit: 'kWh' },
  { key: 'FORWARD_SHOULDER', label: '上1月正向有功平电量', unit: 'kWh' },
  { key: 'FORWARD_VALLEY', label: '上1月正向有功峰电量', unit: 'kWh' },
  { key: 'REVERSE_TOTAL', label: '反向总有功电能', unit: 'kWh' },
  { key: 'FORWARD_TOTAL', label: '正向总有功电能', unit: 'kWh' },
  { key: 'CURRENT_FORWARD_PEAK', label: '当前正向有功峰电量', unit: 'kWh' },
  { key: 'CURRENT_REVERSE_PEAK', label: '当前反向有功峰电量', unit: 'kWh' },
  { key: 'CURRENT_FORWARD_SHOULDER', label: '当前正向有功平电量', unit: 'kWh' },
  { key: 'CURRENT_REVERSE_SHOULDER', label: '当前反向有功平电量', unit: 'kWh' },
  { key: 'CURRENT_FORWARD_VALLEY', label: '当前正向有功谷电量', unit: 'kWh' },
  { key: 'CURRENT_REVERSE_VALLEY', label: '当前反向有功谷电量', unit: 'kWh' },
  { key: 'CURRENT_FORWARD_PEAK_SHOULDER', label: '当前正向有功尖峰电量', unit: 'kWh' },
  { key: 'CURRENT_REVERSE_PEAK_SHOULDER', label: '当前反向有功尖峰电量', unit: 'kWh' },
];

/** 表格密度（原站列设置里的「宽松 / 中等 / 紧凑」） */
export const DENSITY_LIST = [
  { key: 'loose', label: '宽松', padding: 16 },
  { key: 'middle', label: '中等', padding: 12 },
  { key: 'small', label: '紧凑', padding: 8 },
] as const;

export type DensityKey = (typeof DENSITY_LIST)[number]['key'];

export function alarmStateMeta(state?: string) {
  switch (state) {
    case 'Alarm': {
      return { color: 'warning' as const, label: '告警' };
    }
    case 'Offline': {
      return { color: 'default' as const, label: '离线' };
    }
    default: {
      return { color: 'success' as const, label: '正常' };
    }
  }
}
