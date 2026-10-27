import type { TableColumnsType } from 'ant-design-vue';

import type { StatPageConfig } from '../components/types';

import { h } from 'vue';

import { Tag } from 'ant-design-vue';

import {
  pick,
  provinceOptions,
  stationNames,
  stationOptions,
} from '../mock/common';

const tag = (text: string, color?: string) =>
  h(Tag, { color }, () => text || '-');

const monthLabels = [
  '1月',
  '2月',
  '3月',
  '4月',
  '5月',
  '6月',
  '7月',
  '8月',
  '9月',
  '10月',
  '11月',
  '12月',
];

const lineOption = (
  data: number[],
  name: string,
  unit = 'kWh',
  color = '#1890ff',
) => ({
  color: [color],
  grid: { bottom: 36, left: 56, right: 24, top: 36 },
  series: [
    {
      areaStyle: { opacity: 0.12 },
      data,
      name,
      smooth: true,
      type: 'line',
    },
  ],
  tooltip: { trigger: 'axis' },
  xAxis: { boundaryGap: false, data: monthLabels, type: 'category' },
  yAxis: { name: unit, splitLine: { lineStyle: { type: 'dashed' } }, type: 'value' },
});

const barOption = (
  categories: string[],
  data: number[],
  name: string,
  color = '#1890ff',
) => ({
  color: [color],
  grid: { bottom: 40, left: 56, right: 24, top: 36 },
  series: [{ barMaxWidth: 28, data, name, type: 'bar' }],
  tooltip: { trigger: 'axis' },
  xAxis: { data: categories, type: 'category' },
  yAxis: { splitLine: { lineStyle: { type: 'dashed' } }, type: 'value' },
});

const pieOption = (data: Array<{ name: string; value: number }>) => ({
  color: ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1'],
  legend: { bottom: 0, type: 'scroll' },
  series: [
    {
      data,
      label: { formatter: '{b}: {d}%' },
      radius: ['42%', '66%'],
      type: 'pie',
    },
  ],
  tooltip: { trigger: 'item' },
});

const powerRows = monthLabels.map((_, index) => {
  const generation = 62_800 + index * 4_260 + (index % 3) * 1_800;
  return {
    id: index + 1,
    month: `2026-${String(index + 1).padStart(2, '0')}`,
    generation: generation.toLocaleString('zh-CN'),
    hours: (980 + index * 32).toLocaleString('zh-CN'),
    pr: (78.6 + (index % 5) * 1.8).toFixed(1),
    mom: `${index === 0 ? '-' : (2.4 + (index % 4) * 0.8).toFixed(1)}%`,
  };
});

const alarmRows = Array.from({ length: 7 }, (_, index) => ({
  id: index + 1,
  station: pick(stationNames, index),
  time: `2026-10-${String(20 + index).padStart(2, '0')}`,
  ac: 2 + (index % 3),
  optimizer: index % 2,
  storage: index % 4,
  warning: 3 + (index % 4),
  environment: index % 3,
  electrical: 1 + (index % 2),
  dc: index % 5,
  inverter: 2 + (index % 3),
  offline: index % 2,
  total: 12 + index * 3,
}));

const workOrderRows = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  station: pick(stationNames, index),
  month: `2026-${String((index % 9) + 1).padStart(2, '0')}`,
  inspection: 8 + index,
  alarmOrder: 12 + index * 2,
  temporary: 3 + index,
  total: 23 + index * 4,
  notStarted: index % 3,
  processing: 2 + (index % 4),
  pending: index % 2,
  completed: 16 + index,
  overdue: index % 3,
  rate: (88 + (index % 6) * 1.6).toFixed(1),
}));

const earningRows = Array.from({ length: 8 }, (_, index) => {
  const generation = 168_000 + index * 12_600;
  const selfUse = generation * 0.62;
  const onGrid = generation * 0.34;
  return {
    id: index + 1,
    station: pick(stationNames, index),
    month: `2026-${String((index % 9) + 1).padStart(2, '0')}`,
    generation: generation.toLocaleString('zh-CN'),
    days: 26 + (index % 5),
    consumption: (generation * 0.78).toLocaleString('zh-CN', {
      maximumFractionDigits: 0,
    }),
    selfUse: selfUse.toLocaleString('zh-CN', { maximumFractionDigits: 0 }),
    onGrid: onGrid.toLocaleString('zh-CN', { maximumFractionDigits: 0 }),
    loss: (2.1 + (index % 4) * 0.3).toFixed(1),
    selfRatio: (58 + (index % 8)).toFixed(1),
    greenRatio: (32 + (index % 9)).toFixed(1),
    selfIncome: (selfUse * 0.62).toLocaleString('zh-CN', {
      maximumFractionDigits: 0,
    }),
    gridIncome: (onGrid * 0.38).toLocaleString('zh-CN', {
      maximumFractionDigits: 0,
    }),
    subsidy: (index % 3 === 0 ? 12_000 : 0).toLocaleString('zh-CN'),
    total: (selfUse * 0.62 + onGrid * 0.38 + (index % 3 === 0 ? 12_000 : 0))
      .toLocaleString('zh-CN', { maximumFractionDigits: 0 }),
  };
});

const emissionRows = Array.from({ length: 8 }, (_, index) => {
  const generation = 268_000 + index * 21_500;
  return {
    id: index + 1,
    station: pick(stationNames, index),
    region: pick(provinceOptions, index).label,
    generation: generation.toLocaleString('zh-CN'),
    co2: (generation * 0.00096).toFixed(1),
    coal: (generation * 0.00039).toFixed(1),
    trees: Math.round(generation * 0.054).toLocaleString('zh-CN'),
    time: `2026-${String((index % 9) + 1).padStart(2, '0')}`,
  };
});

const powerColumns: TableColumnsType = [
  { dataIndex: 'month', key: 'month', title: '时间', width: 120 },
  { align: 'right', dataIndex: 'generation', key: 'generation', title: '发电量(kWh)', width: 160 },
  { align: 'right', dataIndex: 'hours', key: 'hours', title: '等效利用小时(h)', width: 160 },
  { align: 'right', dataIndex: 'pr', key: 'pr', title: 'PR值(%)', width: 120 },
  { align: 'right', dataIndex: 'mom', key: 'mom', title: '环比', width: 100 },
];

const alarmColumns: TableColumnsType = [
  { dataIndex: 'station', key: 'station', title: '电站', width: 240, ellipsis: true },
  { dataIndex: 'time', key: 'time', title: '时间', width: 120 },
  { align: 'right', dataIndex: 'ac', key: 'ac', title: '交流故障', width: 100 },
  { align: 'right', dataIndex: 'optimizer', key: 'optimizer', title: '优化器故障', width: 110 },
  { align: 'right', dataIndex: 'storage', key: 'storage', title: '储能故障', width: 100 },
  { align: 'right', dataIndex: 'warning', key: 'warning', title: '故障预警', width: 100 },
  { align: 'right', dataIndex: 'environment', key: 'environment', title: '环境异常', width: 100 },
  { align: 'right', dataIndex: 'electrical', key: 'electrical', title: '电器故障', width: 100 },
  { align: 'right', dataIndex: 'dc', key: 'dc', title: '直流故障', width: 100 },
  { align: 'right', dataIndex: 'inverter', key: 'inverter', title: '逆变器故障', width: 110 },
  { align: 'right', dataIndex: 'offline', key: 'offline', title: '设备离线', width: 100 },
  {
    align: 'right',
    dataIndex: 'total',
    key: 'total',
    title: '告警合计',
    width: 100,
    customRender: ({ text }: any) => h('span', { class: 'font-medium' }, text),
  },
];

const workOrderColumns: TableColumnsType = [
  { dataIndex: 'station', key: 'station', title: '电站', width: 240, ellipsis: true },
  { dataIndex: 'month', key: 'month', title: '时间', width: 110 },
  { align: 'right', dataIndex: 'inspection', key: 'inspection', title: '巡检单', width: 90 },
  { align: 'right', dataIndex: 'alarmOrder', key: 'alarmOrder', title: '告警消缺单', width: 110 },
  { align: 'right', dataIndex: 'temporary', key: 'temporary', title: '临时消缺单', width: 110 },
  { align: 'right', dataIndex: 'total', key: 'total', title: '合计', width: 90 },
  { align: 'right', dataIndex: 'notStarted', key: 'notStarted', title: '未开始', width: 90 },
  { align: 'right', dataIndex: 'processing', key: 'processing', title: '处理中', width: 90 },
  { align: 'right', dataIndex: 'pending', key: 'pending', title: '待验收', width: 90 },
  { align: 'right', dataIndex: 'completed', key: 'completed', title: '已完成', width: 90 },
  { align: 'right', dataIndex: 'overdue', key: 'overdue', title: '已逾期', width: 90 },
  {
    align: 'right',
    dataIndex: 'rate',
    key: 'rate',
    title: '完成率',
    width: 100,
    customRender: ({ text }: any) => tag(`${text}%`, Number(text) > 92 ? 'green' : 'blue'),
  },
];

const earningColumns: TableColumnsType = [
  { dataIndex: 'station', key: 'station', title: '电站', width: 240, ellipsis: true },
  { dataIndex: 'month', key: 'month', title: '时间', width: 100 },
  { align: 'right', dataIndex: 'generation', key: 'generation', title: '总发电量(kWh)', width: 140 },
  { align: 'right', dataIndex: 'days', key: 'days', title: '发电天数', width: 100 },
  { align: 'right', dataIndex: 'consumption', key: 'consumption', title: '总用电量(kWh)', width: 140 },
  { align: 'right', dataIndex: 'selfUse', key: 'selfUse', title: '客户消纳电量(kWh)', width: 160 },
  { align: 'right', dataIndex: 'onGrid', key: 'onGrid', title: '上网电量(kWh)', width: 140 },
  { align: 'right', dataIndex: 'loss', key: 'loss', title: '系统损耗(%)', width: 110 },
  { align: 'right', dataIndex: 'selfRatio', key: 'selfRatio', title: '自消纳比例(%)', width: 120 },
  { align: 'right', dataIndex: 'greenRatio', key: 'greenRatio', title: '绿电比例(%)', width: 110 },
  { align: 'right', dataIndex: 'selfIncome', key: 'selfIncome', title: '消纳收益(元)', width: 120 },
  { align: 'right', dataIndex: 'gridIncome', key: 'gridIncome', title: '上网电费(元)', width: 120 },
  { align: 'right', dataIndex: 'subsidy', key: 'subsidy', title: '补贴电费(元)', width: 120 },
  { align: 'right', dataIndex: 'total', key: 'total', title: '合计收益(元)', width: 130 },
];

const emissionColumns: TableColumnsType = [
  { dataIndex: 'station', key: 'station', title: '电站名称', width: 260, ellipsis: true },
  { dataIndex: 'region', key: 'region', title: '所属地区', width: 120 },
  { align: 'right', dataIndex: 'generation', key: 'generation', title: '总发电量（kWh）', width: 160 },
  { align: 'right', dataIndex: 'co2', key: 'co2', title: '二氧化碳减排量（t）', width: 170 },
  { align: 'right', dataIndex: 'coal', key: 'coal', title: '节约标准煤（t）', width: 150 },
  { align: 'right', dataIndex: 'trees', key: 'trees', title: '等效种植树（棵）', width: 150 },
  { dataIndex: 'time', key: 'time', title: '时间', width: 110 },
];

export const statPageConfigs: Record<string, StatPageConfig> = {
  StatisticalPowerGeneration: {
    title: '发电量统计',
    filters: [
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      {
        key: 'unit',
        label: '单位',
        options: [
          { label: '日', value: 'day' },
          { label: '月', value: 'month' },
          { label: '年', value: 'year' },
        ],
        type: 'select',
      },
      { key: 'date', label: '日期', type: 'range' },
    ],
    metrics: [
      { label: '总发电量', sub: '较去年同期 +12.6%', unit: 'kWh', value: '1,286,500' },
      { label: '等效利用小时', sub: '较目标值 +4.2%', unit: 'h', value: '1,286' },
      { label: '最大日发电量', sub: '2026-08-12', unit: 'kWh', value: '8,620' },
      { label: '平均日发电量', sub: '近 30 天', unit: 'kWh', value: '6,840' },
    ],
    charts: [
      {
        title: '发电量趋势',
        option: lineOption(
          [62_800, 68_500, 82_600, 96_400, 108_600, 118_900, 126_800, 132_400, 119_600, 101_200, 86_500, 78_900],
          '发电量',
        ),
      },
    ],
    columns: powerColumns,
    rows: powerRows,
  },
  StatisticalAlarm: {
    title: '告警统计',
    filters: [
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      { key: 'date', label: '日期', type: 'range' },
    ],
    metrics: [
      { label: '告警总数', sub: '近 30 天', value: '1,286' },
      { label: '未处理', sub: '需重点关注', value: '32' },
      { label: '已处理', sub: '处理率 97.5%', value: '1,254' },
      { label: '离线设备', sub: '涉及 3 个电站', value: '6' },
    ],
    charts: [
      {
        title: '告警类型分布',
        span: 12,
        option: barOption(
          ['交流故障', '优化器故障', '储能故障', '故障预警', '环境异常', '电器故障', '直流故障', '逆变器故障'],
          [186, 92, 48, 236, 128, 76, 164, 356],
          '告警数量',
        ),
      },
      {
        title: '告警等级占比',
        span: 12,
        option: pieOption([
          { name: '严重', value: 126 },
          { name: '重要', value: 288 },
          { name: '次要', value: 412 },
          { name: '提示', value: 460 },
        ]),
      },
    ],
    columns: alarmColumns,
    rows: alarmRows,
  },
  StatisticalWorkOrder: {
    title: '工单统计',
    filters: [
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      {
        key: 'unit',
        label: '单位',
        options: [
          { label: '月', value: 'month' },
          { label: '年', value: 'year' },
        ],
        type: 'select',
      },
      { key: 'date', label: '日期', type: 'range' },
    ],
    metrics: [
      { label: '工单总数', sub: '本月新增 86', value: '486' },
      { label: '已完成', sub: '完成率 82.7%', value: '402' },
      { label: '处理中', sub: '平均处理 2.4 天', value: '58' },
      { label: '已逾期', sub: '需重点跟进', value: '12' },
    ],
    charts: [
      {
        title: '工单类型分布',
        span: 12,
        option: barOption(
          ['巡检单', '告警消缺单', '临时消缺单'],
          [186, 218, 82],
          '工单数量',
        ),
      },
      {
        title: '工单状态分布',
        span: 12,
        option: pieOption([
          { name: '已完成', value: 402 },
          { name: '处理中', value: 58 },
          { name: '待验收', value: 14 },
          { name: '未开始', value: 8 },
          { name: '已逾期', value: 4 },
        ]),
      },
    ],
    columns: workOrderColumns,
    rows: workOrderRows,
  },
  StatisticalEarning: {
    title: '收益统计',
    filters: [
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      {
        key: 'unit',
        label: '单位',
        options: [
          { label: '日', value: 'day' },
          { label: '月', value: 'month' },
          { label: '年', value: 'year' },
        ],
        type: 'select',
      },
      { key: 'date', label: '日期', type: 'range' },
    ],
    metrics: [
      { label: '总发电量', unit: 'kWh', value: '1,568,400' },
      { label: '合计收益', sub: '较去年同期 +9.8%', unit: '元', value: '864,200' },
      { label: '消纳收益', sub: '占总收益 60.5%', unit: '元', value: '523,100' },
      { label: '上网电费', sub: '占总收益 39.5%', unit: '元', value: '341,100' },
    ],
    charts: [
      {
        title: '收益趋势',
        span: 12,
        option: lineOption(
          [42_100, 48_600, 56_200, 65_800, 72_400, 78_900, 84_600, 88_200, 79_600, 68_400, 58_200, 52_100],
          '收益',
          '元',
          '#52c41a',
        ),
      },
      {
        title: '收益构成',
        span: 12,
        option: pieOption([
          { name: '消纳收益', value: 523_100 },
          { name: '上网电费', value: 341_100 },
          { name: '补贴电费', value: 68_400 },
        ]),
      },
    ],
    columns: earningColumns,
    rows: earningRows,
  },
  StatisticalEmissionReduction: {
    title: '减排统计',
    filters: [
      { key: 'region', label: '地区', options: provinceOptions, type: 'select' },
      {
        key: 'unit',
        label: '单位',
        options: [
          { label: '日', value: 'day' },
          { label: '月', value: 'month' },
          { label: '年', value: 'year' },
        ],
        type: 'select',
      },
      { key: 'date', label: '日期', type: 'range' },
    ],
    metrics: [
      { label: '总发电量', unit: 'kWh', value: '2,568,000' },
      { label: '二氧化碳减排量', unit: 't', value: '2,465.3' },
      { label: '节约标准煤', unit: 't', value: '1,001.5' },
      { label: '等效种植树', unit: '棵', value: '138,672' },
    ],
    charts: [
      {
        title: '减排趋势',
        span: 14,
        option: barOption(
          monthLabels,
          [128, 156, 186, 212, 246, 268, 286, 302, 276, 238, 196, 168],
          '二氧化碳减排量(t)',
          '#52c41a',
        ),
      },
      {
        title: '地区分布',
        span: 10,
        option: pieOption([
          { name: '江苏省', value: 1260 },
          { name: '浙江省', value: 680 },
          { name: '安徽省', value: 420 },
          { name: '山东省', value: 206 },
        ]),
      },
    ],
    columns: emissionColumns,
    rows: emissionRows,
  },
  StatisticalCurve: {
    title: '发电曲线',
    filters: [
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      { key: 'date', label: '时间', type: 'range' },
    ],
    charts: [
      {
        title: '365 天发电曲线',
        height: 420,
        option: (() => {
          const data = Array.from({ length: 365 }, (_, index) =>
            Math.max(
              0,
              Math.round(
                5600 +
                  Math.sin((index / 365) * Math.PI * 2 - 1.4) * 2100 +
                  ((index * 37) % 460) -
                  230,
              ),
            ),
          );
          return {
            color: ['#722ed1'],
            grid: { bottom: 40, left: 60, right: 24, top: 36 },
            series: [
              {
                areaStyle: { opacity: 0.12 },
                data,
                name: '日均发电量',
                smooth: true,
                type: 'line',
              },
            ],
            tooltip: { trigger: 'axis' },
            xAxis: {
              axisLabel: { interval: 30 },
              data: data.map((_, index) => `第 ${index + 1} 天`),
              type: 'category',
            },
            yAxis: {
              name: 'kWh',
              splitLine: { lineStyle: { type: 'dashed' } },
              type: 'value',
            },
          };
        })(),
      },
    ],
    tips: [
      '图表共展示 365 天（或并网天数）数据，图表中可以显示每天的数据，每天的数据通过计算得出。',
      '数据计算方式：以某一天为基准，倒推 365 天，将 365 天的发电量累加后再除以 365 得出；如若并网天数少于 365，则取并网天数。',
    ],
  },
};

