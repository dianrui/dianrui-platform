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

/** 多曲线配色：AntV / G2Plot 默认色板，与原站图表一致 */
const SERIES_COLORS = [
  '#5B8FF9',
  '#5AD8A6',
  '#5D7092',
  '#F6BD16',
  '#E8684A',
  '#6DC8EC',
  '#9270CA',
  '#FF9D4D',
  '#269A99',
  '#FF99C3',
];

/** 多曲线表格的列宽（时间列 + 每条曲线一列） */
const TIME_COLUMN_WIDTH = 190;
const SERIES_COLUMN_WIDTH = 120;

const metrics = computed<MetricDef[]>(() =>
  props.deviceType === 'gauge' ? GAUGE_METRICS : INVERTER_METRICS,
);

const activeMetric = ref<string>(metrics.value[0]?.key ?? '');

const range = ref<[any, any]>([dayjs().subtract(1, 'day'), dayjs()]);
const loading = ref(false);
/** 接口按 category 返回，可能是多条曲线（如直流电压 1~30） */
const series = ref<MonitorApi.HistorySeries[]>([]);
const page = ref(1);
const pageSize = ref(10);
const density = ref<DensityKey>('middle');
/** 列设置里被隐藏的列：time 或某个 category */
const hiddenColumns = ref<string[]>([]);

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const categories = computed(() =>
  series.value.map((item) => item.category).filter(Boolean),
);

/** 曲线过多时表格改为横向滚动，避免把表头挤成竖排文字 */
const wideTable = computed(() => categories.value.length > 2);

const visibleCategories = computed(() =>
  categories.value.filter((item) => !hiddenColumns.value.includes(item)),
);

const valueColumns = computed(() =>
  visibleCategories.value.map((category) => ({
    dataIndex: category,
    key: category,
    title: category,
    width: wideTable.value ? SERIES_COLUMN_WIDTH : undefined,
  })),
);

const columns = computed(() => {
  const list: Array<Record<string, any>> = [];
  const showTime = !hiddenColumns.value.includes('time');
  const visibleValues = valueColumns.value.length;
  if (showTime) {
    list.push({
      align: 'center',
      dataIndex: 'time',
      key: 'time',
      title: '时间',
      width: wideTable.value
        ? TIME_COLUMN_WIDTH
        : visibleValues === 0
          ? '100%'
          : visibleValues === 1
            ? '45%'
            : '47%',
    });
  }
  const valuePercent =
    visibleValues === 0
      ? 0
      : visibleValues === 1
        ? showTime
          ? 55
          : 100
        : (showTime ? 53 : 100) / visibleValues;
  for (const column of valueColumns.value) {
    list.push({
      ...column,
      width: wideTable.value ? SERIES_COLUMN_WIDTH : `${valuePercent}%`,
    });
  }
  return list;
});

const scrollWidth = computed(() => {
  if (!wideTable.value) {
    return;
  }
  return columns.value.reduce(
    (total, column) =>
      total + (typeof column.width === 'number' ? column.width : 0),
    0,
  );
});

/** 表格行：时间 + 每条曲线一个字段 */
interface HistoryRow {
  key: string;
  time: string;
  [key: string]: any;
}

/** 按时间把多条曲线合并成表格行 */
const rows = computed<HistoryRow[]>(() => {
  const map = new Map<string, HistoryRow>();
  for (const item of series.value) {
    for (const point of item?.echartVOList ?? []) {
      if (!point?.time) {
        continue;
      }
      let row = map.get(point.time);
      if (!row) {
        row = { key: point.time, time: point.time };
        map.set(point.time, row);
      }
      row[item.category] = point.data;
    }
  }
  return [...map.values()].sort((a, b) =>
    a.time < b.time ? -1 : a.time > b.time ? 1 : 0,
  );
});

const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return rows.value.slice(start, start + pageSize.value);
});

const pagination = computed(() => ({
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
  if (!start || !end) {
    // 与原站一致：未选日期时取「昨天此刻往前 1 小时」开始的 24 小时
    const from = dayjs().subtract(1, 'day').add(1, 'hour').startOf('hour');
    return {
      endTime: from.add(1, 'day').format('YYYY-MM-DD HH:00:00'),
      startTime: from.format('YYYY-MM-DD HH:00:00'),
    };
  }
  return {
    endTime: dayjs(end).format('YYYY-MM-DD 23:59:59'),
    startTime: dayjs(start).format('YYYY-MM-DD 00:00:00'),
  };
}

function renderChart() {
  const names = visibleCategories.value;
  const times = rows.value.map((row) => row.time);

  const chartSeries: any[] = names.map((name) => ({
    connectNulls: false,
    data: rows.value.map((row) =>
      row[name] === undefined ? null : Number(row[name]),
    ),
    name,
    showSymbol: false,
    smooth: false,
    type: 'line',
  }));

  renderEcharts({
    color: SERIES_COLORS,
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
        fillerColor: 'rgba(91, 143, 249, 0.12)',
        handleStyle: { borderColor: '#d9d9d9', color: '#fff' },
        height: 12,
        moveHandleSize: 3,
        moveHandleStyle: { color: '#d9d9d9' },
        selectedDataBackground: {
          areaStyle: { color: 'rgba(91, 143, 249, 0.12)' },
          lineStyle: { opacity: 0 },
        },
        showDetail: false,
        type: 'slider',
      },
    ],
    grid: { bottom: 48, containLabel: true, left: 48, right: 40, top: 46 },
    legend: {
      data: names,
      icon: 'roundRect',
      itemHeight: 2,
      itemGap: 12,
      itemWidth: 14,
      left: 6,
      top: 6,
      type: 'scroll',
    },
    series: chartSeries,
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

let requestSeq = 0;

async function load() {
  if (!props.sn || !activeMetric.value) {
    return;
  }
  const seq = ++requestSeq;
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
    if (seq !== requestSeq) {
      return;
    }
    series.value = Array.isArray(data) ? data : [];
    page.value = 1;
    // 切换指标后曲线名会变，清掉不存在的隐藏列
    hiddenColumns.value = hiddenColumns.value.filter(
      (item) => item === 'time' || categories.value.includes(item),
    );
    renderChart();
  } catch {
    if (seq === requestSeq) {
      series.value = [];
      renderChart();
    }
  } finally {
    if (seq === requestSeq) {
      loading.value = false;
    }
  }
}

function resetRange() {
  range.value = [dayjs().subtract(1, 'day'), dayjs()];
}

/** 原站不允许选择未来日期 */
function disabledDate(current: any) {
  return current ? current > dayjs().endOf('day') : false;
}

function handleSearch() {
  load();
}

function handleMetricChange(key: any) {
  activeMetric.value = String(key);
  load();
}

function toggleColumn(key: string, checked: boolean) {
  const next = new Set(hiddenColumns.value);
  if (checked) {
    next.delete(key);
  } else {
    next.add(key);
  }
  hiddenColumns.value = [...next];
  renderChart();
}

function handleResetColumns() {
  hiddenColumns.value = [];
  density.value = 'middle';
  renderChart();
}

function buildExportHtml() {
  const cols = columns.value;
  const head = cols.map((column) => `<th>${column.title}</th>`).join('');
  const body = rows.value
    .map(
      (row) =>
        `<tr>${cols
          .map((column) => `<td>${row[column.dataIndex as keyof typeof row] ?? ''}</td>`)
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
    hiddenColumns.value = [];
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
          :disabled-date="disabledDate"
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
                <Checkbox
                  :checked="!hiddenColumns.includes('time')"
                  @change="(event) => toggleColumn('time', Boolean(event.target.checked))"
                >
                  时间
                </Checkbox>
                <Checkbox
                  v-for="category in categories"
                  :key="category"
                  :checked="!hiddenColumns.includes(category)"
                  @change="
                    (event) => toggleColumn(category, Boolean(event.target.checked))
                  "
                >
                  {{ category }}
                </Checkbox>
              </div>
            </div>
          </template>
        </Popover>
      </div>
    </div>

    <div class="history-bg">
      <div :class="`history-density history-density--${density}`">
        <Table
          class="history-table"
          :columns="columns"
          :data-source="pagedRows"
          :loading="loading"
          :pagination="pagination"
          :scroll="scrollWidth ? { x: scrollWidth } : undefined"
          row-key="key"
          size="middle"
        />
      </div>

      <div class="history-chart">
        <EchartsUI ref="chartRef" height="400px" />
      </div>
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
  padding: 12px 0;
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
  padding: 12px 8px;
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
  padding: 12px 8px !important;
  font-size: 14px;
  color: rgb(0 0 0 / 88%);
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

/* 表格与图表共用同一张背景卡片（与实时数据页的计量表卡片一致） */
.history-bg {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 15px;
  background: #f5f5f5;
  border-radius: 10px;
}

.history-density {
  overflow: hidden;
  background: #fff;
  border: 1px solid rgb(5 5 5 / 6%);
  border-radius: 6px;
}

.history-table :deep(.ant-table-pagination.ant-pagination) {
  margin: 16px 12px 4px;
}

.history-chart {
  padding: 16px;
  background: #fff;
  border: 1px solid rgb(5 5 5 / 6%);
  border-radius: 6px;
}

.column-setting {
  width: 200px;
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
  max-height: 220px;
  padding-top: 10px;
  overflow-y: auto;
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
