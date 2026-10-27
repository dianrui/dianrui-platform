<script lang="ts" setup>
import type { StatisticApi } from '#/api/oam/statistic';
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, nextTick, onMounted, reactive, ref } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Empty,
  Form,
  FormItem,
  message,
  Radio,
  RadioGroup,
  RangePicker,
  Select,
  Table,
} from 'ant-design-vue';

import { getPowerstationList } from '#/api/oam/powerstation/device';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';
import { getPowerGenerationPage } from '#/api/oam/statistic';

defineOptions({ name: 'StatisticalPowerGeneration' });

type Unit = 'day' | 'month' | 'year';

const loading = ref(false);
const unit = ref<Unit>('day');
const rows = ref<StatisticApi.PowerGenerationRow[]>([]);
const chartRows = ref<StatisticApi.PowerGenerationRow[]>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const filters = reactive<{
  date?: any;
  powerstationname?: string[];
}>({
  date: undefined,
  powerstationname: [],
});

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
});

const unitOptions = [
  { label: '日', value: 'day' },
  { label: '月', value: 'month' },
  { label: '年', value: 'year' },
];

const dateRangeProps = computed(() => {
  if (unit.value === 'year') {
    return { picker: 'year' as const, valueFormat: 'YYYY' };
  }
  if (unit.value === 'month') {
    return { picker: 'month' as const, valueFormat: 'YYYY-MM' };
  }
  return { picker: 'date' as const, valueFormat: 'YYYY-MM-DD' };
});

const columns = computed(() => {
  const hourColumns = Array.from({ length: 24 }, (_, hour) => ({
    align: 'right' as const,
    dataIndex: `hour${hour}`,
    key: `hour${hour}`,
    title: `${hour}时`,
    width: 62,
  }));
  return [
    {
      dataIndex: 'powerstationname',
      ellipsis: true,
      fixed: 'left' as const,
      key: 'powerstationname',
      title: '电站名称',
      width: 240,
    },
    {
      dataIndex: 'date',
      fixed: 'left' as const,
      key: 'date',
      title: '日期',
      width: 116,
    },
    ...hourColumns,
    {
      align: 'right' as const,
      dataIndex: 'totalGeneration',
      fixed: 'right' as const,
      key: 'totalGeneration',
      title: '总发电量(kWh)',
      width: 140,
    },
  ];
});

const paginationConfig = computed(() => ({
  current: pagination.current,
  pageSize: pagination.pageSize,
  showQuickJumper: false,
  showSizeChanger: false,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
  total: pagination.total,
  onChange: (page: number, pageSize: number) => {
    pagination.current = page;
    pagination.pageSize = pageSize;
    fetchRows();
  },
}));

const tableLocale = { emptyText: '暂无数据' };

function displayDate(raw?: string) {
  if (!raw) {
    return '-';
  }
  if (unit.value === 'year') {
    return raw.slice(0, 4);
  }
  if (unit.value === 'month') {
    return raw.slice(0, 7);
  }
  return raw.slice(0, 10);
}

function normalizeRow(
  row: StatisticApi.PowerGenerationRow,
): StatisticApi.PowerGenerationRow {
  const normalized = {
    ...row,
    _key: `${row.powerstationname}-${row.date}`,
    date: displayDate(row.date),
    hours: row.hours ?? [],
    totalGeneration: row.totalGeneration ?? 0,
  } as StatisticApi.PowerGenerationRow;
  const hours = normalized.hours;
  for (let hour = 0; hour < 24; hour++) {
    normalized[`hour${hour}`] = hours[hour] ?? 0;
  }
  return normalized;
}

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getPowerGenerationPage({
      current: pagination.current,
      pageSize: pagination.pageSize,
      date: filters.date,
      powerstationname:
        filters.powerstationname && filters.powerstationname.length > 0
          ? filters.powerstationname
          : undefined,
      unit: unit.value,
    });
    rows.value = (body?.data ?? []).map((row) => normalizeRow(row));
    pagination.total = body?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function fetchChartRows() {
  const body = await getPowerGenerationPage({
    current: 1,
    pageSize: 1000,
    date: filters.date,
    powerstationname:
      filters.powerstationname && filters.powerstationname.length > 0
        ? filters.powerstationname
        : undefined,
    unit: unit.value,
  });
  chartRows.value = body?.data ?? [];
  await nextTick();
  await renderChart();
}

async function renderChart() {
  if (chartRows.value.length === 0) {
    return;
  }
  const dates = [...new Set(chartRows.value.map((row) => row.date))].sort();
  const stations = [
    ...new Set(chartRows.value.map((row) => row.powerstationname)),
  ];
  const palette = [
    '#1677ff',
    '#13c2c2',
    '#52c41a',
    '#faad14',
    '#ff7a45',
    '#8b5cf6',
    '#eb2f96',
    '#2f54eb',
    '#a0d911',
    '#fa541c',
  ];
  const series: any[] = stations.map((name, index) => ({
    barMaxWidth: 24,
    data: dates.map((date) => {
      const scoped = chartRows.value.filter(
        (row) => row.date === date && row.powerstationname === name,
      );
      return Number(
        scoped
          .reduce((sum, row) => sum + Number(row.totalGeneration ?? 0), 0)
          .toFixed(2),
      );
    }),
    itemStyle: { color: palette[index % palette.length] },
    name,
    type: 'bar',
  }));
  series.push({
    data: dates.map((date) => {
      const scoped = chartRows.value.filter((row) => row.date === date);
      return Number(
        scoped
          .reduce((sum, row) => sum + Number(row.totalGeneration ?? 0), 0)
          .toFixed(2),
      );
    }),
    itemStyle: { color: '#ff4d4f' },
    lineStyle: { width: 2 },
    name: '合计趋势',
    smooth: true,
    symbol: 'circle',
    symbolSize: 5,
    type: 'line',
  });

  await renderEcharts({
    grid: { bottom: 48, left: 56, right: 24, top: 56 },
    legend: {
      data: [...stations, '合计趋势'],
      top: 8,
      type: 'scroll',
    },
    series,
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: {
        formatter: (value: string) =>
          unit.value === 'year'
            ? value.slice(0, 4)
            : unit.value === 'month'
              ? value.slice(0, 7)
              : value.slice(5),
      },
      axisLine: { lineStyle: { color: '#d9d9d9' } },
      data: dates,
      type: 'category',
    },
    yAxis: {
      axisLine: { show: false },
      name: '发电量(kWh)',
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      type: 'value',
    },
  });
}

async function loadAll() {
  await fetchRows();
  await fetchChartRows();
}

function handleQuery() {
  pagination.current = 1;
  loadAll();
}

function handleReset() {
  filters.powerstationname = [];
  filters.date = undefined;
  unit.value = 'day';
  pagination.current = 1;
  loadAll();
}

function handleUnitChange() {
  filters.date = undefined;
  pagination.current = 1;
  loadAll();
}

async function loadStations() {
  try {
    const list = await getPowerstationList();
    stationOptions.value = (list ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  } catch {
    stationOptions.value = [];
  }
}

function handleRefresh() {
  loadAll();
  message.success('刷新成功');
}

function exportCsv() {
  if (rows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = [
    '电站名称',
    '日期',
    ...Array.from({ length: 24 }, (_, i) => `${i}时`),
    '总发电量(kWh)',
  ];
  const body = rows.value.map((row: any) => [
    row.powerstationname ?? '',
    row.date ?? '',
    ...Array.from({ length: 24 }, (_, i) => row[`hour${i}`] ?? 0),
    row.totalGeneration ?? 0,
  ]);
  const csv = [header, ...body]
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `发电量统计-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

onMounted(async () => {
  await loadStations();
  await loadAll();
});
</script>

<template>
  <OamTablePageLayout title="发电量统计">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <div class="filter-row">
          <FormItem class="filter-item filter-item--station" label="电站">
            <Select
              v-model:value="filters.powerstationname"
              allow-clear
              :max-tag-count="2"
              mode="multiple"
              :options="stationOptions"
              placeholder="请选择电站"
              show-search
            />
          </FormItem>
          <FormItem class="filter-item filter-item--unit" label="单位">
            <RadioGroup v-model:value="unit" @change="handleUnitChange">
              <Radio v-for="item in unitOptions" :key="item.value" :value="item.value">
                {{ item.label }}
              </Radio>
            </RadioGroup>
          </FormItem>
          <FormItem class="filter-item filter-item--date" label="日期">
            <RangePicker
              v-model:value="filters.date"
              allow-clear
              class="w-full"
              :placeholder="['请选择', '请选择']"
              v-bind="dateRangeProps"
            />
          </FormItem>
          <div class="filter-actions">
            <Button type="primary" @click="handleReset">重 置</Button>
            <Button type="primary" @click="handleQuery">查 询</Button>
          </div>
        </div>
      </Form>
    </template>

    <template #toolbar>
      <TableToolbar
        :column-setting="false"
        :density="false"
        @export="exportCsv"
        @refresh="handleRefresh"
      />
    </template>

      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :locale="tableLocale"
        :pagination="paginationConfig"
        :scroll="{ x: 1800 }"
        row-key="_key"
        size="middle"
      />

      <div class="generation-chart">
        <div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <div class="text-sm font-semibold">所选电站发电量</div>
          <div class="text-xs text-muted-foreground">
            柱状图：各电站发电量；曲线：所选电站合计趋势
          </div>
        </div>
        <EchartsUI v-if="chartRows.length > 0" ref="chartRef" height="340px" />
        <Empty v-else description="暂无发电量数据" />
      </div>
  </OamTablePageLayout>
</template>

<style scoped>
.power-generation-page {
  min-height: 100%;
  overflow: hidden;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-item {
  width: 220px;
}

.filter-item--station {
  width: 380px;
}

.filter-item--unit {
  width: 240px;
}

.filter-item--date {
  width: 320px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 0;
  margin-left: auto;
}

.generation-chart {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid hsl(var(--border));
}

@media (max-width: 640px) {
  .filter-item,
  .filter-item--station,
  .filter-item--unit,
  .filter-item--date {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    gap: 8px;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 1;
  }
}
</style>
