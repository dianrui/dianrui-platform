<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { ECOption, EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { Maximize2 } from '@vben/icons';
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

import { powerGenerationGetPowerGenerationHistory, powerStationPage } from '#/api/charging';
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


const UNIT_OPTIONS: { label: string; value: Unit }[] = [
  { label: '日', value: 'day' },
  { label: '月', value: 'month' },
  { label: '年', value: 'year' },
];

/** 真实电站下拉（接口加载后填充） */
const stations = ref<Array<{ label: string; value: string }>>([]);
const STATION_OPTIONS = computed(() => stations.value);

/** 真实接口返回的统计行 */
const apiRow = ref<GenerationRow | null>(null);

const station = ref<string | undefined>();
const unit = ref<Unit>('month');
const range = ref<any>();

const appliedStation = ref<string | undefined>();
const appliedUnit = ref<Unit>('month');
const appliedRange = ref<any>();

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


function categoryLabels(target: Unit): string[] {
  if (target === 'month') {
    return Array.from({ length: 31 }, (_, index) => `${index + 1}日`);
  }
  if (target === 'year') {
    return Array.from({ length: 12 }, (_, index) => `${index + 1}月`);
  }
  return Array.from({ length: 24 }, (_, index) => `${index}时`);
}


const rows = computed<GenerationRow[]>(() =>
  apiRow.value ? [apiRow.value] : [],
);

/** 将已选日期范围格式化为接口需要的粒度 */
function dateTimeOf(target: Unit) {
  const selected = appliedRange.value;
  const base = Array.isArray(selected) && selected[0] ? dayjs(selected[0]) : dayjs();
  if (target === 'year') return base.format('YYYY');
  if (target === 'month') return base.format('YYYY-MM');
  return base.format('YYYY-MM-DD');
}

function stationNameOf(uuid: string | undefined) {
  return stations.value.find((item) => item.value === uuid)?.label ?? '';
}

/** 拉取真实发电量统计 */
async function fetchGeneration() {
  const uuid = appliedStation.value;
  if (!uuid) {
    apiRow.value = null;
    return;
  }
  loading.value = true;
  try {
    const dateTime = dateTimeOf(appliedUnit.value);
    const data: any = await powerGenerationGetPowerGenerationHistory({
      dateTime,
      granularity: appliedUnit.value,
      powerstationuuid: uuid,
    });
    const items: any[] = Array.isArray(data?.itemList) ? data.itemList : [];
    if (items.length === 0) {
      apiRow.value = null;
      return;
    }
    const values = items.map((item) => Number(item?.powerGeneration ?? 0));
    apiRow.value = {
      id: 1,
      period: dateTime,
      station: stationNameOf(uuid),
      total: sumKwh(values),
      values,
    };
  } catch {
    apiRow.value = null;
  } finally {
    loading.value = false;
  }
}

/** 加载真实电站下拉 */
async function loadStations() {
  try {
    const envelope: any = await powerStationPage(
      { current: 1, pageSize: 1000 },
      { responseReturn: 'body' },
    );
    const list: any[] = Array.isArray(envelope?.data) ? envelope.data : [];
    stations.value = list
      .map((item) => ({ label: item?.name ?? '', value: item?.uuid ?? '' }))
      .filter((item) => item.label && item.value);
  } catch {
    stations.value = [];
  }
  const first = stations.value[0]?.value;
  if (!station.value) station.value = first;
  if (!appliedStation.value) appliedStation.value = first;
}

const row = computed<GenerationRow | undefined>(() => rows.value[0]);

const hasData = computed(() => Boolean(row.value));

const totalText = computed(() => formatKwh(row.value?.total ?? 0));

const labels = computed(() => {
  const values = row.value?.values ?? [];
  if (values.length === 0) {
    return categoryLabels(appliedUnit.value);
  }
  if (appliedUnit.value === 'year') {
    return values.map((_, index) => `${index + 1}月`);
  }
  if (appliedUnit.value === 'month') {
    return values.map((_, index) => `${index + 1}日`);
  }
  return values.map((_, index) => `${index}时`);
});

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
      data: [seriesName],
      itemGap: 12,
      itemHeight: 10,
      itemWidth: 12,
      left: 24,
      textStyle: { color: '#595959', fontSize: 13 },
      top: 4,
    },
    series: [
      {
        data: values,
        itemStyle: { color: '#6395fa' },
        lineStyle: { color: '#6395fa', width: 2 },
        name: seriesName,
        showSymbol: true,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        type: 'line',
      },
    ],
    tooltip: { axisPointer: { type: 'line' }, trigger: 'axis' },
    xAxis: {
      axisLabel: { color: '#8c8c8c', fontSize: 11, interval: 'auto' },
      axisLine,
      axisTick: { show: false },
      boundaryGap: false,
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
  fetchGeneration();
});

watch(chartOption, (option) => renderEcharts(option));

onMounted(async () => {
  renderEcharts(chartOption.value);
  await loadStations();
  await fetchGeneration();
  renderEcharts(chartOption.value);
});

async function handleQuery() {
  appliedStation.value = station.value;
  appliedRange.value = range.value;
  appliedUnit.value = unit.value;
  currentPage.value = 1;
  await fetchGeneration();
  message.success(
    rows.value.length > 0
      ? `查询完成，共 ${rows.value.length} 条`
      : '查询完成，暂无数据',
  );
}

async function handleReset() {
  station.value = stations.value[0]?.value;
  unit.value = 'month';
  range.value = undefined;
  appliedStation.value = stations.value[0]?.value;
  appliedUnit.value = 'month';
  appliedRange.value = undefined;
  currentPage.value = 1;
  await fetchGeneration();
  message.success('已重置查询条件');
}
</script>

<template>
  <Page title="发电量统计" content-class="!p-4">
    <div class="power-generation-page">
      <Card :bordered="false" class="filter-card">
        <div class="filter-row">
          <div class="filter-item filter-item--station">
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

          <div class="filter-item filter-item--unit">
            <span class="filter-label">
              单位<span class="colon">：</span>
            </span>
            <Radio.Group
              v-model:value="unit"
              class="unit-radio"
              :options="UNIT_OPTIONS"
            />
          </div>

          <div class="filter-item filter-item--date">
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

          <div class="filter-actions">
            <Button @click="handleReset">重 置</Button>
            <Button :loading="loading" type="primary" @click="handleQuery">
              查 询
            </Button>
          </div>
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
}

.filter-card,
.table-card,
.chart-card {
  border-radius: 4px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
}

.filter-card :deep(.ant-card-body) {
  padding: 16px 24px;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.filter-label {
  flex: none;
  color: #333;
  font-size: 14px;
  white-space: nowrap;
}

.filter-item--station {
  flex: 1 1 260px;
  max-width: 380px;
}

.filter-item--unit {
  flex: none;
}

.filter-item--date {
  flex: 0 1 280px;
  min-width: 240px;
}

.station-select {
  flex: 1 1 auto;
  min-width: 0;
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
  flex: 1 1 auto;
  min-width: 0;
}

.filter-actions {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-left: auto;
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

  .filter-item,
  .filter-item--station,
  .filter-item--date {
    flex: none;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
    max-width: none;
  }

  .filter-item .colon {
    display: none;
  }

  .station-select,
  .date-range {
    width: 100%;
  }

  .filter-actions {
    justify-content: flex-end;
    gap: 12px;
  }

  .table-card-body {
    padding: 0 16px 12px;
  }

  .table-card-footer {
    margin-top: 10px;
  }
}
</style>


