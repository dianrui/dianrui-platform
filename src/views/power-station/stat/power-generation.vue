<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { ECOption, EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { ChevronDown, Maximize2 } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  message,
  Modal,
  Pagination,
  Radio,
  Select,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { stationOptions } from '../mock/common';
import PowerTable from './power-table.vue';

defineOptions({ name: 'StatisticalPowerGeneration' });

type Unit = 'day' | 'month' | 'year';

interface GenerationRow {
  id: number;
  /** 统计周期：2026-10-26 / 2026-10 / 2026 */
  period: string;
  station: string;
  total: number;
  values: number[];
}

/** 线上证据：2026-10-26 山西和利科技印务有限责任公司 24 小时发电量，合计 1160 kWh */
const DEFAULT_STATION = '山西和利科技印务有限责任公司';
const EVIDENCE_DATE = '2026-10-26';
const EVIDENCE_HOURLY = [
  0, 0, 0, 0, 0, 0, 0, 7.6, 28.5, 77.4, 173.1, 219.7, 220, 188.2, 148.3, 67.4,
  25.7, 3.8, 0.3, 0, 0, 0, 0, 0,
];

/** 月视图：2026-10 每日发电量，26 日与日视图一致（1160） */
const OCTOBER_DAILY = [
  1042.6, 1185.4, 962.3, 1210.8, 1108.2, 736.5, 1284.1, 1196.7, 1023.9, 1105.6,
  856.2, 1247.3, 1173.8, 998.4, 1130.7, 1215.2, 1088.9, 932.6, 1266.4, 1172.5,
  1054.3, 1097.8, 1181.6, 902.4, 1145.2, 1160, 1228.7, 1076.1, 1148.3, 986.5,
  1094.2,
];

/** 年视图：2026 年 1—9 月发电量，10 月取月视图合计，11、12 月尚未产生数据 */
const YEAR_MONTHLY_BASE = [
  18_640.5, 20_118.3, 24_682.7, 27_150.4, 29_864.2, 28_316.9, 31_205.6, 30_648.1,
  26_974.8,
];

const UNIT_OPTIONS: { label: string; value: Unit }[] = [
  { label: '日', value: 'day' },
  { label: '月', value: 'month' },
  { label: '年', value: 'year' },
];

/** 线上证据中的电站不在共享 mock 电站列表里，这里补齐并去重 */
const STATION_OPTIONS = [
  { label: DEFAULT_STATION, value: DEFAULT_STATION },
  ...stationOptions.filter((item) => item.value !== DEFAULT_STATION),
];

const station = ref<string | undefined>(DEFAULT_STATION);
const unit = ref<Unit>('day');
const range = ref<any>();

const appliedStation = ref<string | undefined>(DEFAULT_STATION);
const appliedUnit = ref<Unit>('day');
const appliedRange = ref<any>();

const collapsed = ref(false);
const loading = ref(false);
const expanded = ref(false);

const currentPage = ref(1);
const pageSize = ref(10);

function toKwh(value: number) {
  return Number(value.toFixed(1));
}

function formatKwh(value: number) {
  return String(toKwh(value));
}

function sumKwh(values: number[]) {
  return toKwh(values.reduce((total, item) => total + item, 0));
}

const OCTOBER_TOTAL = sumKwh(OCTOBER_DAILY);

function categoryLabels(target: Unit): string[] {
  if (target === 'month') {
    return Array.from({ length: 31 }, (_, index) => `${index + 1}日`);
  }
  if (target === 'year') {
    return Array.from({ length: 12 }, (_, index) => `${index + 1}月`);
  }
  return Array.from({ length: 24 }, (_, index) => `${index}时`);
}

function buildValues(target: Unit): number[] {
  if (target === 'month') {
    return [...OCTOBER_DAILY];
  }
  if (target === 'year') {
    // 11、12 月没有发电数据，按 0 展示（表格中会显示为浅灰）
    return [...YEAR_MONTHLY_BASE, OCTOBER_TOTAL, 0, 0];
  }
  return [...EVIDENCE_HOURLY];
}

/** 当前单位对应的统计周期，用于判断日期范围是否命中 */
function periodOf(target: Unit) {
  if (target === 'month') {
    return {
      end: dayjs('2026-10-31'),
      label: '2026-10',
      start: dayjs('2026-10-01'),
    };
  }
  if (target === 'year') {
    return {
      end: dayjs('2026-12-31'),
      label: '2026',
      start: dayjs('2026-01-01'),
    };
  }
  return {
    end: dayjs(EVIDENCE_DATE),
    label: EVIDENCE_DATE,
    start: dayjs(EVIDENCE_DATE),
  };
}

const rows = computed<GenerationRow[]>(() => {
  const period = periodOf(appliedUnit.value);
  const selected = appliedRange.value;

  if (Array.isArray(selected) && selected[0] && selected[1]) {
    const start = dayjs(selected[0]).startOf('day');
    const end = dayjs(selected[1]).endOf('day');
    const outside =
      end.isBefore(period.start, 'day') || start.isAfter(period.end, 'day');
    if (outside) {
      return [];
    }
  }

  const values = buildValues(appliedUnit.value);
  return [
    {
      id: 1,
      period: period.label,
      station: appliedStation.value || DEFAULT_STATION,
      total: sumKwh(values),
      values,
    },
  ];
});

const row = computed<GenerationRow | undefined>(() => rows.value[0]);

const hasData = computed(() => Boolean(row.value));

const totalText = computed(() => formatKwh(row.value?.total ?? 0));

const labels = computed(() => categoryLabels(appliedUnit.value));

const columns = computed<TableColumnsType>(() => {
  const valueColumns = labels.value.map((label, index) => ({
    align: 'center' as const,
    customCell: (record: GenerationRow) =>
      record.values[index] === 0
        ? { style: { color: '#d9d9d9' } }
        : {},
    dataIndex: ['values', index],
    key: `value-${index}`,
    title: label,
    width: 80,
  }));

  return [
    {
      dataIndex: 'station',
      ellipsis: true,
      key: 'station',
      title: '电站名称',
      width: 200,
    },
    { dataIndex: 'period', key: 'period', title: '日期', width: 100 },
    ...valueColumns,
    {
      dataIndex: 'total',
      fixed: 'right' as const,
      key: 'total',
      title: '总发电量(kWh)',
      width: 120,
    },
  ];
});

const tableScrollX = computed(() => 200 + 100 + labels.value.length * 80 + 120);

const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return rows.value.slice(start, start + pageSize.value);
});

function paginationTotal(total: number, rangeValue: [number, number]) {
  return `第 ${rangeValue[0]}-${rangeValue[1]} 条/总共 ${total} 条`;
}

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
/** 源站图表卡片高度固定（桌面 432、移动 431），图例与坐标轴都画在画布内 */
const CHART_HEIGHT = 430;

function niceStep(raw: number) {
  const safe = Math.max(raw, 1);
  const exponent = Math.floor(Math.log10(safe));
  const base = 10 ** exponent;
  const normalized = safe / base;
  const multiplier =
    normalized <= 1
      ? 1
      : normalized <= 2
        ? 2
        : normalized <= 3
          ? 2.5
          : normalized <= 7
            ? 5
            : 10;
  return multiplier * base;
}

const chartOption = computed<ECOption>(() => {
  const values = row.value?.values ?? [];
  const categories = labels.value;
  const maxValue = values.length > 0 ? Math.max(...values) : 0;
  // 源站默认视图：纵轴上限贴住峰值（220），刻度 0/50/100/150/200，顶端不显示刻度文字
  const axisMax = maxValue > 0 ? Math.ceil(maxValue / 10) * 10 : 10;
  const axisInterval = niceStep(axisMax / 5);
  const seriesName = `总发电量: ${totalText.value}`;
  // 双系列图例文案相同，用零宽字符区分系列名，再由 formatter 去掉
  const lineName = `${seriesName}\u200B`;
  const axisLine = { lineStyle: { color: '#d9d9d9' }, show: true };
  const axisLabel = {
    color: '#8c8c8c',
    fontSize: 11,
    showMaxLabel: false,
  };

  return {
    grid: {
      bottom: 10,
      containLabel: true,
      left: 24,
      right: 16,
      top: 46,
    },
    legend: {
      data: [
        { icon: 'rect', name: seriesName },
        { icon: 'path://M0,6L24,6L24,8L0,8Z', name: lineName },
      ],
      formatter: (name: string) => name.replaceAll('\u200B', ''),
      itemGap: 12,
      itemHeight: 10,
      itemWidth: 12,
      left: 24,
      textStyle: { color: '#595959', fontSize: 13 },
      top: 4,
    },
    series: [
      {
        barMaxWidth: 40,
        barWidth: '72%',
        data: values,
        itemStyle: { color: '#6395fa' },
        label: {
          color: '#595959',
          fontSize: 11,
          position: 'top',
          show: values.length > 0,
        },
        name: seriesName,
        type: 'bar',
      },
      {
        data: values,
        itemStyle: { color: '#5ad8a6' },
        lineStyle: { color: '#5ad8a6', width: 1 },
        name: lineName,
        smooth: true,
        symbol: 'none',
        type: 'line',
        yAxisIndex: 1,
      },
    ],
    tooltip: { axisPointer: { type: 'shadow' }, trigger: 'axis' },
    xAxis: {
      axisLabel: { color: '#8c8c8c', fontSize: 11, interval: 'auto' },
      axisLine,
      axisTick: { show: false },
      boundaryGap: true,
      data: categories,
      type: 'category',
    },
    yAxis: [
      {
        axisLabel,
        axisLine,
        axisTick: { show: false },
        interval: axisInterval,
        max: axisMax,
        min: 0,
        splitLine: {
          lineStyle: { color: '#e6e6e6' },
          show: true,
          showMaxLine: false,
        },
        type: 'value',
      },
      {
        axisLabel,
        axisLine,
        axisTick: { show: false },
        interval: axisInterval,
        max: axisMax,
        min: 0,
        splitLine: { show: false },
        type: 'value',
      },
    ],
  };
});

watch(unit, (next, previous) => {
  if (next === previous) {
    return;
  }
  // 单位切换立即生效：日期范围属于上一个粒度，一并清空
  range.value = undefined;
  appliedRange.value = undefined;
  appliedUnit.value = next;
  currentPage.value = 1;
});

watch(chartOption, (option) => renderEcharts(option));

onMounted(() => renderEcharts(chartOption.value));

function handleQuery() {
  loading.value = true;
  appliedStation.value = station.value;
  appliedRange.value = range.value;
  appliedUnit.value = unit.value;
  currentPage.value = 1;

  window.setTimeout(() => {
    loading.value = false;
    message.success(
      rows.value.length > 0
        ? `查询完成，共 ${rows.value.length} 条`
        : '查询完成，暂无数据',
    );
  }, 320);
}

function handleReset() {
  station.value = DEFAULT_STATION;
  unit.value = 'day';
  range.value = undefined;
  appliedStation.value = DEFAULT_STATION;
  appliedUnit.value = 'day';
  appliedRange.value = undefined;
  currentPage.value = 1;
  message.success('已重置查询条件');
}
</script>

<template>
  <Page content-class="!p-0">
    <div class="power-generation-page">
      <h2 class="page-title">发电量统计</h2>

      <Card :bordered="false" class="filter-card">
        <div v-show="!collapsed" class="filter-row">
          <div class="filter-item">
            <span class="filter-label">
              电站<span class="colon">：</span>
            </span>
            <Select
              v-model:value="station"
              :options="STATION_OPTIONS"
              allow-clear
              class="station-select"
              placeholder="请选择电站"
              show-search
            />
          </div>

          <div class="filter-item">
            <span class="filter-label">
              单位<span class="colon">：</span>
            </span>
            <Radio.Group
              v-model:value="unit"
              class="unit-radio"
              :options="UNIT_OPTIONS"
            />
          </div>

          <div class="filter-item date-item">
            <span class="filter-label">
              日期<span class="colon">：</span>
            </span>
            <DatePicker.RangePicker
              v-if="unit === 'day'"
              v-model:value="range"
              class="date-range"
              format="YYYY-MM-DD"
              :placeholder="['请选择', '请选择']"
            />
            <DatePicker.RangePicker
              v-else-if="unit === 'month'"
              v-model:value="range"
              class="date-range"
              format="YYYY-MM"
              picker="month"
              :placeholder="['请选择', '请选择']"
            />
            <DatePicker.RangePicker
              v-else
              v-model:value="range"
              class="date-range"
              format="YYYY"
              picker="year"
              :placeholder="['请选择', '请选择']"
            />
          </div>
        </div>

        <div class="filter-actions" :class="{ 'is-collapsed': collapsed }">
          <Button @click="handleReset">重 置</Button>
          <Button :loading="loading" type="primary" @click="handleQuery">
            查 询
          </Button>
          <Button
            class="collapse-button"
            type="link"
            @click="collapsed = !collapsed"
          >
            {{ collapsed ? '展开' : '收起' }}
            <ChevronDown
              class="size-3.5 transition-transform"
              :class="{ 'rotate-180': !collapsed }"
            />
          </Button>
        </div>
      </Card>

      <Card :bordered="false" class="table-card" :body-style="{ padding: '0' }">
        <div class="table-card-body">
          <div class="table-card-toolbar">
            <Button
              aria-label="全屏"
              class="icon-button"
              title="全屏"
              type="text"
              @click="expanded = true"
            >
              <Maximize2 class="size-4" />
            </Button>
          </div>

          <PowerTable
            :columns="columns"
            :loading="loading"
            :rows="pagedRows"
            :scroll-x="tableScrollX"
          />

          <div class="table-card-footer">
            <Pagination
              v-model:current="currentPage"
              :page-size="pageSize"
              :show-size-changer="false"
              :show-total="paginationTotal"
              :total="rows.length"
              size="small"
            />
          </div>
        </div>
      </Card>

      <Card :bordered="false" class="chart-card" :body-style="{ padding: '0' }">
        <div class="chart-wrap">
          <EchartsUI ref="chartRef" :height="`${CHART_HEIGHT}px`" />
          <div v-if="!hasData" class="chart-empty">暂无数据</div>
        </div>
      </Card>
    </div>

    <Modal
      v-model:open="expanded"
      :footer="null"
      :width="'min(1440px, calc(100vw - 32px))'"
      title="发电量明细"
    >
      <PowerTable :columns="columns" :rows="rows" :scroll-x="tableScrollX" />
    </Modal>
  </Page>
</template>

<style scoped>
.power-generation-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 100%;
  padding: 24px;
  background: #f0f2f5;
}

.page-title {
  margin: 0 0 8px;
  font-size: 20px;
  font-weight: 600;
  line-height: 24px;
  color: #1d1d1e;
}

.filter-card,
.table-card,
.chart-card {
  border-radius: 4px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 60px;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.filter-label {
  color: #333;
  font-size: 14px;
  white-space: nowrap;
}

.station-select {
  width: 336px;
}

/* 源站电站选择器把选中值渲染成灰底浅字，看起来像提示值 */
.station-select :deep(.ant-select-selection-item) {
  padding: 0 4px;
  color: #cacaca;
  background: #f0f0f0;
  border-radius: 2px;
}

.unit-radio :deep(.ant-radio-inner) {
  width: 20px;
  height: 20px;
}

.unit-radio :deep(.ant-radio-wrapper) {
  font-size: 14px;
  align-items: center;
}

.date-range {
  width: 334px;
}

.date-item {
  margin-left: auto;
}

.filter-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 12px;
}

.filter-actions.is-collapsed {
  margin-top: 0;
}

.collapse-button {
  padding-right: 0;
}

.table-card-body {
  padding: 0 24px 16px;
}

.table-card-toolbar {
  display: flex;
  justify-content: flex-end;
  padding: 10px 0 8px;
}

.icon-button {
  height: 28px;
  padding: 0 4px;
  color: #595959;
}

.icon-button:hover {
  color: #1677ff;
}

.table-card-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.chart-card {
  overflow: hidden;
}

.chart-wrap {
  position: relative;
}

.chart-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #999;
  background: rgb(255 255 255 / 70%);
}

@media (max-width: 767px) {
  .power-generation-page {
    padding: 16px;
  }

  .filter-card :deep(.ant-card-body) {
    padding: 16px;
  }

  .filter-row {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
  }

  .filter-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
  }

  .filter-item .colon {
    display: none;
  }

  .station-select,
  .date-range {
    width: 100%;
  }

  .date-item {
    margin-left: 0;
  }

  .filter-actions {
    gap: 12px;
    margin-top: 20px;
  }

  .table-card-body {
    padding: 0 16px 12px;
  }

  .table-card-footer {
    margin-top: 10px;
  }
}
</style>
