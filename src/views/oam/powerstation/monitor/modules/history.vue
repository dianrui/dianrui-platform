<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { DensityKey, MetricDef } from './constants';

import { computed, onMounted, ref, watch } from 'vue';

import { Download, RotateCw, Settings } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Checkbox,
  DatePicker,
  Dropdown,
  Menu,
  MenuItem,
  Popover,
  Table,
  TabPane,
  Tabs,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  getHistoryDev,
  getHistoryGaugeTable,
} from '#/api/oam/powerstation/monitor';

import { DENSITY_LIST, GAUGE_METRICS, INVERTER_METRICS } from './constants';

defineOptions({ name: 'MonitorHistoryPanel' });

const props = defineProps<{
  deviceType: 'gauge' | 'inverter';
  sn: string;
}>();

const RangePicker = DatePicker.RangePicker;

const metrics = computed<MetricDef[]>(() =>
  props.deviceType === 'gauge' ? GAUGE_METRICS : INVERTER_METRICS,
);

const activeMetric = ref<string>(metrics.value[0]?.key ?? '');
const activeMetricDef = computed(
  () => metrics.value.find((m) => m.key === activeMetric.value) ?? metrics.value[0],
);

const isGeneration = computed(
  () => props.deviceType === 'inverter' && activeMetric.value === 'GENERATION',
);

const range = ref<[any, any]>([dayjs().subtract(1, 'day'), dayjs()]);
const loading = ref(false);
const points = ref<MonitorApi.HistoryPoint[]>([]);
const page = ref(1);
const pageSize = ref(10);
const density = ref<DensityKey>('middle');
const showTimeColumn = ref(true);
const showValueColumn = ref(true);

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const valueColumns = computed(() => {
  if (isGeneration.value) {
    return [
      { key: 'total', title: '累计发电量' },
      { key: 'daily', title: '当日发电量' },
    ];
  }
  return [{ key: 'value', title: activeMetricDef.value?.label ?? '' }];
});

const columns = computed(() => {
  const list: Array<Record<string, any>> = [];
  const valueTotal = valueColumns.value.length;
  if (showTimeColumn.value) {
    const visibleValues = showValueColumn.value ? valueTotal : 0;
    const timePercent = visibleValues === 0 ? 100 : visibleValues === 1 ? 45 : 32;
    list.push({
      dataIndex: 'time',
      key: 'time',
      title: '时间',
      width: `${timePercent}%`,
    });
  }
  const valuePercent =
    valueColumns.value.length === 1
      ? showTimeColumn.value
        ? 55
        : 100
      : (showTimeColumn.value ? 68 : 100) / valueColumns.value.length;
  for (const column of valueColumns.value) {
    if (!showValueColumn.value) {
      continue;
    }
    list.push({
      align: 'center',
      dataIndex: column.key,
      key: column.key,
      title: column.title,
      width: `${valuePercent}%`,
    });
  }
  return list;
});

const rows = computed(() =>
  points.value.map((point, index) => ({
    daily: point.daily ?? '-',
    key: `${point.time}-${index}`,
    time: point.time,
    total: point.total ?? point.value,
    value: point.value,
  })),
);

const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return rows.value.slice(start, start + pageSize.value);
});const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (total: number, [from, to]: [number, number]) =>
    `第 ${from}-${to} 条/总共 ${total} 条`,
  total: rows.value.length,
  onChange: (nextPage: number, nextSize: number) => {
    page.value = nextPage;
    pageSize.value = nextSize;
  },
}));

function requestRange() {
  const [start, end] = range.value ?? [];
  const isDefaultWindow = !start || !end;
  if (isDefaultWindow) {
    return {
      endTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      startTime: dayjs().subtract(1, 'day').format('YYYY-MM-DD HH:mm:ss'),
    };
  }
  return {
    endTime: dayjs(end).format('YYYY-MM-DD 23:59:59'),
    startTime: dayjs(start).format('YYYY-MM-DD 00:00:00'),
  };
}

function renderChart() {
  const times = points.value.map((point) => point.time);
  const series: any[] = isGeneration.value
    ? [
        {
          data: points.value.map((p) => p.total ?? p.value),
          name: '累计发电量',
          showSymbol: false,
          smooth: false,
          type: 'line',
        },
        {
          data: points.value.map((p) => p.daily ?? 0),
          name: '当日发电量',
          showSymbol: false,
          smooth: false,
          type: 'line',
        },
      ]
    : [
        {
          data: points.value.map((p) => p.value),
          name: activeMetricDef.value?.label ?? '',
          showSymbol: false,
          smooth: false,
          type: 'line',
        },
      ];

  renderEcharts({
    color: ['#1890ff', '#52c41a'],
    dataZoom: [
      { type: 'inside' },
      {
        backgroundColor: '#f5f5f5',
        borderColor: 'transparent',
        bottom: 8,
        dataBackground: {
          areaStyle: { color: '#ededed' },
          lineStyle: { opacity: 0 },
        },
        fillerColor: 'rgba(24, 144, 255, 0.12)',
        handleStyle: { borderColor: '#d9d9d9', color: '#fff' },
        height: 12,
        moveHandleSize: 3,
        moveHandleStyle: { color: '#d9d9d9' },
        selectedDataBackground: {
          areaStyle: { color: 'rgba(24, 144, 255, 0.12)' },
          lineStyle: { opacity: 0 },
        },
        showDetail: false,
        type: 'slider',
      },
    ],
    grid: { bottom: 48, containLabel: true, left: 16, right: 24, top: 46 },
    legend: {
      data: series.map((s) => s.name),
      icon: 'rect',
      itemHeight: 2,
      itemWidth: 14,
      left: 6,
      top: 6,
    },
    series,
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: { hideOverlap: true },
      axisTick: { show: false },
      data: times,
      type: 'category',
    },
    yAxis: {
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      type: 'value',
    },
  });
}

async function load() {
  if (!props.sn) {
    return;
  }
  loading.value = true;
  try {
    const body = {
      deviceParameterEnum: activeMetric.value,
      sn: props.sn,
      ...requestRange(),
    };
    const data =
      props.deviceType === 'gauge'
        ? await getHistoryGaugeTable(body)
        : await getHistoryDev(body);
    points.value = data ?? [];
    page.value = 1;
    renderChart();
  } finally {
    loading.value = false;
  }
}

function resetRange() {
  range.value = [dayjs().subtract(1, 'day'), dayjs()];
}

function handleSearch() {
  load();
}

function handleMetricChange(key: any) {
  activeMetric.value = String(key);
  load();
}

function handleResetColumns() {
  showTimeColumn.value = true;
  showValueColumn.value = true;
  density.value = 'middle';
}

function buildExportHtml() {
  const head = columns.value.map((c) => `<th>${c.title}</th>`).join('');
  const body = rows.value
    .map(
      (row) =>
        `<tr>${columns.value
          .map((c) => `<td>${row[c.dataIndex as keyof typeof row] ?? ''}</td>`)
          .join('')}</tr>`,
    )
    .join('');
  return `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8" /></head><body><table border="1"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
}

function handleExport() {
  const blob = new Blob([`\ufeff${buildExportHtml()}`], {
    type: 'application/vnd.ms-excel;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `导出${dayjs().format('YYYY-MM-DD')}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}

watch(
  () => props.sn,
  () => {
    load();
  },
);

watch(
  () => props.deviceType,
  () => {
    activeMetric.value = metrics.value[0]?.key ?? '';
    resetRange();
    load();
  },
);

onMounted(() => {
  activeMetric.value = metrics.value[0]?.key ?? '';
  load();
});
</script>

<template>
  <div class="history-panel">
    <Tabs
      :active-key="activeMetric"
      class="history-tabs"
      @change="handleMetricChange"
    >
      <TabPane v-for="metric in metrics" :key="metric.key" :tab="metric.label" />
    </Tabs>

    <div class="history-toolbar">
      <div class="history-toolbar__left">
        <RangePicker
          v-model:value="range"
          :allow-clear="false"
          class="history-range"
          format="YYYY-MM-DD"
          :placeholder="['开始日期', '结束日期']"
        />
        <Button class="history-query" @click="handleSearch">查 询</Button>
      </div>

      <div class="history-toolbar__right">
        <Button class="history-icon-btn" type="text" @click="handleExport">
          <Download class="size-4" />
        </Button>
        <Button class="history-icon-btn" type="text" @click="load">
          <RotateCw class="size-4" />
        </Button>

        <Dropdown :trigger="['click']" placement="bottomRight">
          <Button class="history-icon-btn" type="text">
            <svg
              aria-hidden="true"
              class="size-4"
              fill="currentColor"
              viewBox="64 64 896 896"
            >
              <path
                d="M840 836H184c-4.4 0-8 3.6-8 8v60c0 4.4 3.6 8 8 8h656c4.4 0 8-3.6 8-8v-60c0-4.4-3.6-8-8-8zm0-236H184c-4.4 0-8 3.6-8 8v60c0 4.4 3.6 8 8 8h656c4.4 0 8-3.6 8-8v-60c0-4.4-3.6-8-8-8zm0-236H184c-4.4 0-8 3.6-8 8v60c0 4.4 3.6 8 8 8h656c4.4 0 8-3.6 8-8v-60c0-4.4-3.6-8-8-8z"
              />
            </svg>
          </Button>
          <template #overlay>
            <Menu :selected-keys="[density]">
              <MenuItem
                v-for="item in DENSITY_LIST"
                :key="item.key"
                @click="density = item.key"
              >
                {{ item.label }}
              </MenuItem>
            </Menu>
          </template>
        </Dropdown>

        <Popover :trigger="['click']" placement="bottomRight">
          <Button class="history-icon-btn" type="text">
            <Settings class="size-4" />
          </Button>
          <template #content>
            <div class="column-setting">
              <div class="column-setting__head">
                <span>列展示</span>
                <a class="column-setting__reset" @click="handleResetColumns">重置</a>
              </div>
              <div class="column-setting__list">
                <Checkbox v-model:checked="showTimeColumn">时间</Checkbox>
                <Checkbox v-model:checked="showValueColumn">
                  {{ valueColumns.map((c) => c.title).join(' / ') }}
                </Checkbox>
              </div>
            </div>
          </template>
        </Popover>
      </div>
    </div>

    <div :class="`history-density history-density--${density}`">
      <Table
        class="history-table"
        :columns="columns"
        :data-source="pagedRows"
        :loading="loading"
        :pagination="pagination"
        row-key="key"
        size="middle"
      />
    </div>

    <div class="history-chart">
      <EchartsUI ref="chartRef" height="440px" />
    </div>
  </div>
</template>

<style scoped>
.history-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-tabs :deep(.ant-tabs-nav) {
  margin: 0 0 4px;
}

.history-tabs :deep(.ant-tabs-tab) {
  padding: 12px 16px;
  font-size: 14px;
}

.history-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.history-toolbar__left {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.history-range {
  width: 258px;
}

.history-query {
  height: 32px;
}

.history-toolbar__right {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-left: auto;
}

.history-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: rgb(0 0 0 / 65%);
}

.history-icon-btn :deep(svg) {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
}

.history-table :deep(.ant-table-thead > tr > th) {
  padding: 14px 12px;
  font-size: 14px;
  font-weight: 600;
  color: rgb(0 0 0 / 88%);
  text-align: center;
  background: #d7e8ff;
  border-bottom: none;
}

.history-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.history-table :deep(.ant-table-tbody > tr > td) {
  padding: 12px !important;
  font-size: 14px;
  color: rgb(0 0 0 / 65%);
  text-align: center;
  border-bottom: 1px solid #f0f0f0;
}

.history-density--loose :deep(.ant-table-tbody > tr > td) {
  padding-top: 18px !important;
  padding-bottom: 18px !important;
}

.history-density--small :deep(.ant-table-tbody > tr > td) {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
}

.history-table :deep(.ant-table-pagination.ant-pagination) {
  margin: 16px 0 4px;
}

.history-chart {
  padding: 12px 12px 4px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.column-setting {
  width: 190px;
}

.column-setting__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  font-weight: 600;
  border-bottom: 1px solid #f0f0f0;
}

.column-setting__reset {
  font-weight: 400;
  color: #1677ff;
  cursor: pointer;
}

.column-setting__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 10px;
}

@media (max-width: 767px) {
  .history-range {
    width: 100%;
  }

  .history-toolbar__left {
    width: 100%;
  }

  .history-toolbar__right {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
