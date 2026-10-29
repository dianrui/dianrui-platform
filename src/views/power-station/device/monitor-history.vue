<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { ECOption, EchartsUIType } from '@vben/plugins/echarts';
import type { Dayjs } from 'dayjs';

import type { MonitorDeviceType } from './monitor-mock';

import { computed, onMounted, ref, watch } from 'vue';

import { Download } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  DatePicker,
  Pagination,
  Select,
  Table,
  Tabs,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { formatNumber, pageSizeOptions } from './monitor-mock';
import { fetchGaugeHistory, fetchInverterHistory } from './monitor-api';

defineOptions({ name: 'MonitorHistory' });

const props = defineProps<{
  deviceName: string;
  sn: string;
  type: MonitorDeviceType;
}>();

interface MetricDef {
  base: number;
  curve?: 'daylight';
  digits: number;
  key: string;
  label: string;
  span: number;
  unit: string;
}

/** 逆变器历史指标，取自真实页面指标列表 */
const inverterMetrics: MetricDef[] = [
  { base: 0, curve: 'daylight', digits: 1, key: 'generation', label: '发电量', span: 18, unit: 'kWh' },
  { base: 645, digits: 1, key: 'voltageDc', label: '直流电压', span: 16, unit: 'V' },
  { base: 42, digits: 1, key: 'currentDc', label: '直流电流', span: 6, unit: 'A' },
  { base: 0, curve: 'daylight', digits: 2, key: 'powerDc', label: '直流总功率', span: 42, unit: 'kW' },
  { base: 398, digits: 1, key: 'voltageAc', label: '交流电压', span: 4, unit: 'V' },
  { base: 96, digits: 1, key: 'currentAc', label: '交流电流', span: 9, unit: 'A' },
  { base: 0, curve: 'daylight', digits: 2, key: 'powerActive', label: '输出有功功率', span: 40, unit: 'kW' },
  { base: 1.2, digits: 2, key: 'powerReactive', label: '交流侧无功功率', span: 0.8, unit: 'kvar' },
  { base: 0.998, digits: 3, key: 'powerFactor', label: '功率因数', span: 0.004, unit: '' },
  { base: 50, digits: 2, key: 'frequency', label: '频率', span: 0.06, unit: 'Hz' },
  { base: 98.2, digits: 2, key: 'efficiency', label: '转换效率', span: 0.6, unit: '%' },
  { base: 41, digits: 1, key: 'temperature', label: '温度', span: 5, unit: '℃' },
  { base: 1, digits: 0, key: 'status', label: '设备状态', span: 0, unit: '' },
];

/** 计量表历史指标，取自真实页面指标列表 */
const meterMetrics: MetricDef[] = [
  { base: 96, digits: 1, key: 'reversePeak', label: '上月反向有功尖电量', span: 8, unit: 'kWh' },
  { base: 58, digits: 1, key: 'reverseOffPeak', label: '上月反向有功谷电量', span: 6, unit: 'kWh' },
  { base: 84, digits: 1, key: 'reverseShoulder', label: '上月反向有功平电量', span: 7, unit: 'kWh' },
  { base: 72, digits: 1, key: 'reverseValley', label: '上月反向有功峰电量', span: 6, unit: 'kWh' },
  { base: 1840, digits: 1, key: 'forwardPeak', label: '上月正向有功尖电量', span: 90, unit: 'kWh' },
  { base: 1260, digits: 1, key: 'forwardOffPeak', label: '上月正向有功谷电量', span: 70, unit: 'kWh' },
  { base: 1980, digits: 1, key: 'forwardShoulder', label: '上月正向有功平电量', span: 95, unit: 'kWh' },
  { base: 1720, digits: 1, key: 'forwardValley', label: '上月正向有功峰电量', span: 85, unit: 'kWh' },
  { base: 310, digits: 1, key: 'reverseTotal', label: '反向总有功电能', span: 12, unit: 'kWh' },
  { base: 8600, digits: 1, key: 'forwardTotal', label: '正向总有功电能', span: 260, unit: 'kWh' },
  { base: 1480, digits: 1, key: 'currentForwardPeak', label: '当前正向有功峰电量', span: 80, unit: 'kWh' },
  { base: 62, digits: 1, key: 'currentReversePeak', label: '当前反向有功峰电量', span: 6, unit: 'kWh' },
  { base: 1680, digits: 1, key: 'currentForwardShoulder', label: '当前正向有功平电量', span: 90, unit: 'kWh' },
  { base: 54, digits: 1, key: 'currentReverseShoulder', label: '当前反向有功平电量', span: 5, unit: 'kWh' },
  { base: 1120, digits: 1, key: 'currentForwardValley', label: '当前正向有功谷电量', span: 70, unit: 'kWh' },
  { base: 46, digits: 1, key: 'currentReverseValley', label: '当前反向有功谷电量', span: 4, unit: 'kWh' },
  { base: 1620, digits: 1, key: 'currentForwardTop', label: '当前正向有功尖峰电量', span: 85, unit: 'kWh' },
  { base: 58, digits: 1, key: 'currentReverseTop', label: '当前反向有功尖峰电量', span: 5, unit: 'kWh' },
];

function createRange(): [Dayjs, Dayjs] {
  // 真实页面计量表支持较长区间，逆变器默认查询最近一天；
  // 本地 mock 以最近 12 小时为默认区间，便于展示日间发电数据
  return props.type === '计量表'
    ? [dayjs().subtract(29, 'day').startOf('day'), dayjs().endOf('day')]
    : [dayjs().subtract(12, 'hour'), dayjs()];
}

const metricList = computed(() =>
  props.type === '计量表' ? meterMetrics : inverterMetrics,
);

const activeMetricKey = ref(metricList.value[0]?.key ?? '');
const activeMetric = computed<MetricDef>(
  () =>
    metricList.value.find((item) => item.key === activeMetricKey.value) ??
    metricList.value[0] ?? {
      base: 0,
      digits: 1,
      key: '',
      label: '',
      span: 0,
      unit: '',
    },
);

const pendingRange = ref<[Dayjs, Dayjs]>(createRange());
const appliedRange = ref<[Dayjs, Dayjs]>(createRange());
const current = ref(1);
const pageSize = ref(10);

function handleRangeChange(value: unknown) {
  if (Array.isArray(value) && value[0] && value[1]) {
    pendingRange.value = [value[0] as Dayjs, value[1] as Dayjs];
  }
}


/** 页面指标 key -> 接口 deviceParameterEnum */
const METRIC_ENUM: Record<string, string> = {
  currentAc: 'CURRENT_AC',
  currentDc: 'CURRENT_DC',
  currentForwardPeak: 'CURRENT_FORWARD_PEAK',
  currentForwardShoulder: 'CURRENT_FORWARD_SHOULDER',
  currentForwardTop: 'CURRENT_FORWARD_PEAK_SHOULDER',
  currentForwardValley: 'CURRENT_FORWARD_VALLEY',
  currentReversePeak: 'CURRENT_REVERSE_PEAK',
  currentReverseShoulder: 'CURRENT_REVERSE_SHOULDER',
  currentReverseTop: 'CURRENT_REVERSE_PEAK_SHOULDER',
  currentReverseValley: 'CURRENT_REVERSE_VALLEY',
  efficiency: 'EFFICIENCY',
  forwardOffPeak: 'FORWARD_OFF_PEAK',
  forwardPeak: 'FORWARD_PEAK',
  forwardShoulder: 'FORWARD_SHOULDER',
  forwardTotal: 'FORWARD_TOTAL',
  forwardValley: 'FORWARD_VALLEY',
  frequency: 'FREQUENCY',
  generation: 'GENERATION',
  powerActive: 'POWER_ACTIVE',
  powerDc: 'POWER_DC',
  powerFactor: 'POWER_FACTOR',
  powerReactive: 'POWER_REACTIVE',
  reverseOffPeak: 'REVERSE_OFF_PEAK',
  reversePeak: 'REVERSE_PEAK',
  reverseShoulder: 'REVERSE_SHOULDER',
  reverseTotal: 'REVERSE_TOTAL',
  reverseValley: 'REVERSE_VALLEY',
  status: 'STATUS',
  temperature: 'TEMPERATURE',
  voltageAc: 'VOLTAGE_AC',
  voltageDc: 'VOLTAGE_DC',
};

const apiRows = ref<Array<{ key: string; time: string; value: number }>>([]);
const loading = ref(false);

/** 拉取当前指标的实时历史曲线 */
async function loadHistory() {
  const metric = activeMetric.value;
  const enumKey = METRIC_ENUM[metric.key];
  const [start, end] = appliedRange.value;
  if (!props.sn || !enumKey || !start || !end) {
    apiRows.value = [];
    return;
  }

  loading.value = true;
  try {
    const params = {
      deviceParameterEnum: enumKey,
      endTime: end.add(1, 'day').format('YYYY-MM-DD 00:00:00'),
      sn: props.sn,
      startTime: start.format('YYYY-MM-DD 00:00:00'),
    };
    const points =
      props.type === '逆变器'
        ? await fetchInverterHistory(params)
        : await fetchGaugeHistory(params);
    apiRows.value = points.map((point, index) => ({
      key: String(index),
      time: point.time,
      value: point.value,
    }));
  } catch {
    apiRows.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(loadHistory);

watch([activeMetricKey, appliedRange, () => props.sn], () => {
  loadHistory();
});

const rows = computed(() => apiRows.value);

const pagedRows = computed(() =>
  rows.value.slice(
    (current.value - 1) * pageSize.value,
    current.value * pageSize.value,
  ),
);

const rangeStart = computed(() =>
  rows.value.length === 0 ? 0 : (current.value - 1) * pageSize.value + 1,
);

const rangeEnd = computed(() =>
  Math.min(current.value * pageSize.value, rows.value.length),
);

const metricDisplay = computed(() =>
  activeMetric.value.unit
    ? `${activeMetric.value.label}（${activeMetric.value.unit}）`
    : activeMetric.value.label,
);

watch(rows, () => {
  current.value = 1;
});

const columns = computed<TableColumnsType>(() => [
  { dataIndex: 'time', title: '时间', width: 180 },
  {
    align: 'right',
    customRender: ({ text }: { text?: number }) =>
      text === undefined
        ? ''
        : formatNumber(text, activeMetric.value.digits),
    dataIndex: 'value',
    title: activeMetric.value.label,
  },
]);

const chartOption = computed<ECOption>(() => ({
  color: ['#1677ff'],
  grid: { bottom: 48, left: 56, right: 24, top: 32 },
  series: [
    {
      areaStyle: { opacity: 0.12 },
      data: rows.value.map((row) => row.value),
      name: activeMetric.value.label,
      smooth: true,
      type: 'line',
    },
  ],
  tooltip: { trigger: 'axis' },
  xAxis: {
    axisLabel: { hideOverlap: true },
    boundaryGap: false,
    data: rows.value.map((row) => row.time),
    type: 'category',
  },
  yAxis: {
    name: activeMetric.value.unit,
    splitLine: { lineStyle: { type: 'dashed' } },
    type: 'value',
  },
}));

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

onMounted(() => {
  renderEcharts(chartOption.value);
});

watch(chartOption, (option) => {
  renderEcharts(option);
});

function handleQuery() {
  const [start, end] = pendingRange.value;
  if (!start || !end) {
    message.warning('请选择日期范围');
    return;
  }
  const maxDays = props.type === '计量表' ? 100 : 7;
  if (end.diff(start, 'day') > maxDays) {
    message.warning(`查询范围不能超过 ${maxDays} 天`);
    return;
  }
  appliedRange.value = [start, end];
  current.value = 1;
}

function handleReset() {
  pendingRange.value = createRange();
  appliedRange.value = createRange();
  activeMetricKey.value = metricList.value[0]?.key ?? '';
  current.value = 1;
}

function handleSizeChange() {
  current.value = 1;
}

function handleExport() {
  const metric = activeMetric.value;
  const header = [
    '时间',
    `${metric.label}${metric.unit ? `（${metric.unit}）` : ''}`,
  ];
  const body = rows.value.map((row) => [
    row.time,
    formatNumber(row.value, metric.digits),
  ]);
  const csv = `\uFEFF${[header, ...body]
    .map((cols) => cols.map((cell) => `"${cell}"`).join(','))
    .join('\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `历史监控-${props.deviceName.replaceAll(
    /[/\\:*?"<>|]/g,
    '-',
  )}-${metric.label}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('导出成功');
}
</script>

<template>
  <div>
    <Tabs v-model:active-key="activeMetricKey" size="small">
      <Tabs.TabPane
        v-for="metric in metricList"
        :key="metric.key"
        :tab="metric.label"
      />
    </Tabs>

    <div class="flex flex-wrap items-center gap-2 pt-1">
      <span class="text-muted-foreground text-sm">日期：</span>
      <DatePicker.RangePicker
        :allow-clear="false"
        :value="pendingRange"
        class="history-range"
        @change="handleRangeChange"
      />
      <Button type="primary" @click="handleQuery">查询</Button>
      <Button @click="handleReset">重置</Button>
      <div class="ml-auto">
        <Button @click="handleExport">
          <Download class="mr-1 size-4" />
          导出
        </Button>
      </div>
    </div>

    <Table
      class="mt-3"
      :columns="columns"
      :loading="loading"
      :data-source="pagedRows"
      :locale="{ emptyText: '暂无数据' }"
      :pagination="false"
      :row-key="'key'"
      :scroll="{ x: 240 }"
      size="small"
    />

    <div
      class="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <span class="text-muted-foreground text-sm">
        共 {{ rows.length }} 条记录 · 第 {{ rangeStart }}-{{ rangeEnd }} 条 ·
        当前展示 {{ metricDisplay }}
      </span>
      <div class="pagination-wrap flex items-center gap-2 sm:justify-end">
        <Pagination
          v-model:current="current"
          :page-size="pageSize"
          :show-size-changer="false"
          :total="rows.length"
          show-less-items
          size="small"
        />
        <Select
          v-model:value="pageSize"
          :options="pageSizeOptions"
          class="w-[104px]"
          size="small"
          @change="handleSizeChange"
        />
      </div>
    </div>

    <div class="mt-4 rounded-lg border border-border p-2">
      <EchartsUI ref="chartRef" height="320px" />
    </div>
  </div>
</template>

<style scoped>
.history-range {
  max-width: 100%;
}

.pagination-wrap {
  max-width: 100%;
  overflow-x: auto;
}
</style>





