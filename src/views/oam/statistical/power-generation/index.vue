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

import { getPowerGeneration } from '#/api/oam/statistic';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'StatisticalPowerGeneration' });

type Unit = 'day' | 'month' | 'year';

/**
 * 一次最多统计的电站数。
 * 后端按电站逐个算，20 站月视图约 4s、50 站约 13s，且电站 uuid 走查询串，
 * 数量太多会直接 414（URI Too Long），所以限制为 10（与发电曲线一致）。
 */
const MAX_STATIONS = 10;

/** 表格一行 = 一个电站的一个统计周期（日 / 月 / 年） */
interface GenerationRow {
  /** 时段发电量，key 为后端 time（日：0-23 时，月：1-31 日，年：1-12 月） */
  cells: Record<string, number>;
  /** 周期标签，用于展示与去重 */
  date: string;
  key: string;
  powerstationname: string;
  totalGeneration: number;
}

const loading = ref(false);
const unit = ref<Unit>('day');
const rows = ref<GenerationRow[]>([]);
/** 表格「时刻」列，取自后端返回的 time 集合 */
const bucketKeys = ref<string[]>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const filters = reactive<{
  date?: [string, string];
  powerstationuuid: string[];
}>({
  // 默认按「日 + 今天」查询，并回填到日期框，避免用户点了查询却不知道查的是哪天
  date: defaultRange('day'),
  powerstationuuid: [],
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

/** 时刻列标题后缀：日视图按小时、月视图按天、年视图按月 */
const unitLabel = computed(() => {
  if (unit.value === 'day') return '时';
  if (unit.value === 'month') return '日';
  return '月';
});

const dateRangeProps = computed(() => {
  if (unit.value === 'year') {
    return { picker: 'year' as const, valueFormat: 'YYYY' };
  }
  if (unit.value === 'month') {
    return { picker: 'month' as const, valueFormat: 'YYYY-MM' };
  }
  return { picker: 'date' as const, valueFormat: 'YYYY-MM-DD' };
});

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** 各粒度的「默认区间」：日=今天、月=本月、年=今年（用于回填日期框） */
function defaultRange(current: Unit): [string, string] {
  const now = new Date();
  if (current === 'month') {
    const text = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    return [text, text];
  }
  if (current === 'year') {
    const text = `${now.getFullYear()}`;
    return [text, text];
  }
  const text = toDateText(now);
  return [text, text];
}

function toDateText(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 某年某月（month 从 1 开始）的最后一天 */
function lastDayOfMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

/** yyyy-MM -> [当月 1 日, 当月最后一天]；不传则取当月 */
function expandMonth(value?: string): [string, string] {
  const now = new Date();
  const fallback = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const [year = now.getFullYear(), month = now.getMonth() + 1] = (
    value || fallback
  )
    .split('-')
    .map(Number);
  return [
    `${year}-${pad(month)}-01`,
    `${year}-${pad(month)}-${pad(lastDayOfMonth(year, month))}`,
  ];
}

/** yyyy -> [1 月 1 日, 12 月 31 日]；不传则取当年 */
function expandYear(value?: string): [string, string] {
  const year = Number(value || new Date().getFullYear());
  return [`${year}-01-01`, `${year}-12-31`];
}

/**
 * 把界面上的日期选择换算成后端需要的 yyyy-MM-dd 区间。
 * 原站直接透传选择器的值，月份选择器给出的是 yyyy-MM，后端会报
 * “No format fit for date String [2026-10]”，所以这里统一展开成完整日期。
 */
function resolveRange(): [string, string] {
  const [start, end] = filters.date ?? [];
  if (unit.value === 'month') {
    const startRange = expandMonth(start);
    const endRange = start ? expandMonth(end) : expandMonth();
    return [startRange[0], endRange[1]];
  }
  if (unit.value === 'year') {
    const startRange = expandYear(start);
    const endRange = start ? expandYear(end) : expandYear();
    return [startRange[0], endRange[1]];
  }
  const today = toDateText(new Date());
  const from = start || end || today;
  return [from, end || from];
}

/** 后端月视图 date 为 yyyy-M，补齐成 yyyy-MM 展示 */
function formatPeriod(raw: string) {
  const matched = raw.match(/^(\d{4})-(\d{1,2})$/);
  return matched ? `${matched[1]}-${pad(Number(matched[2]))}` : raw;
}

function applyRows(list: StatisticApi.PowerGenerationGroup[]) {
  const keys = new Set<string>();
  const mapped = list.map((group, index) => {
    const buckets = group.dphVo ?? [];
    const cells: Record<string, number> = {};
    for (const bucket of buckets) {
      const time = String(bucket.time);
      cells[time] = Number(bucket.dph ?? 0);
      keys.add(time);
    }
    const station = String(buckets[0]?.powerstationname ?? '');
    const period = formatPeriod(String(buckets[0]?.date ?? ''));
    return {
      cells,
      date: period,
      key: `${station}-${period}-${index}`,
      powerstationname: station,
      totalGeneration: Number(group.dph ?? 0),
    } as GenerationRow;
  });
  bucketKeys.value = [...keys].sort((a, b) => Number(a) - Number(b));
  rows.value = mapped;
  pagination.current = 1;
  pagination.total = mapped.length;
}

function clearRows() {
  rows.value = [];
  bucketKeys.value = [];
  pagination.current = 1;
  pagination.total = 0;
}

/** 时刻列宽：年视图的月度电量位数多，列要更宽才不会折行 */
const timeColumnWidth = computed(() => (unit.value === 'year' ? 96 : 70));

const columns = computed(() => {
  const timeColumns = bucketKeys.value.map((time) => ({
    align: 'right' as const,
    dataIndex: `t${time}`,
    key: `t${time}`,
    title: `${time}${unitLabel.value}`,
    width: timeColumnWidth.value,
  }));
  return [
    {
      dataIndex: 'powerstationname',
      ellipsis: true,
      fixed: 'left' as const,
      key: 'powerstationname',
      title: '电站名称',
      width: unit.value === 'year' ? 200 : 240,
    },
    {
      dataIndex: 'date',
      fixed: 'left' as const,
      key: 'date',
      title: '日期',
      width: 116,
    },
    ...timeColumns,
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

/** 表格用的扁平行：cells 展开成 t0/t1/... 供 Table 直接取列 */
const tableRows = computed(() =>
  rows.value.map((row) => {
    const item: Record<string, any> = {
      _key: row.key,
      date: row.date,
      powerstationname: row.powerstationname,
      totalGeneration: row.totalGeneration,
    };
    for (const time of bucketKeys.value) {
      item[`t${time}`] = row.cells[time] ?? 0;
    }
    return item;
  }),
);

const pagedRows = computed(() => {
  const start = (pagination.current - 1) * pagination.pageSize;
  return tableRows.value.slice(start, start + pagination.pageSize);
});

const tableScrollWidth = computed(
  () => 240 + 116 + bucketKeys.value.length * timeColumnWidth.value + 140,
);

const paginationConfig = computed(() => ({
  current: pagination.current,
  pageSize: pagination.pageSize,
  showQuickJumper: false,
  showSizeChanger: false,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
  total: rows.value.length,
  onChange: (page: number, pageSize: number) => {
    pagination.current = page;
    pagination.pageSize = pageSize;
  },
}));

const tableLocale = computed(() => ({
  emptyText:
    filters.powerstationuuid.length === 0
      ? '请先选择电站，再点击查询'
      : '暂无数据',
}));

const chartEmptyText = computed(() =>
  filters.powerstationuuid.length === 0
    ? '请选择电站后查询发电量'
    : '暂无发电量数据',
);

const hasStations = computed(() => filters.powerstationuuid.length > 0);

/** 查询结果概览：条数 + 合计，避免"全是 0"被误判成查询失败 */
const totalGeneration = computed(() =>
  rows.value.reduce((sum, row) => sum + row.totalGeneration, 0),
);

const summaryText = computed(() => {
  if (rows.value.length === 0) return '';
  return `共 ${rows.value.length} 条 · 合计 ${Number(totalGeneration.value.toFixed(2))} kWh`;
});

/** 查询到了行但合计为 0：多为「查的是今天/凌晨还没发电」 */
const allZero = computed(
  () => rows.value.length > 0 && Math.abs(totalGeneration.value) < 1e-6,
);

async function fetchRows() {
  if (!hasStations.value) {
    clearRows();
    return;
  }
  loading.value = true;
  try {
    const [startTime, endTime] = resolveRange();
    const list = await getPowerGeneration({
      endTime,
      granularity: unit.value,
      powerstationuuidlist: filters.powerstationuuid.join(','),
      startTime,
    });
    applyRows(list ?? []);
    if ((list ?? []).length === 0) {
      // 后端对「无逆变器」的电站只回 msg、不回数据，页面必须显式提示，否则看起来像查询失败
      message.info('所选电站在该时段暂无发电量数据');
    }
    await nextTick();
    await renderChart();
  } catch {
    // 错误提示由请求拦截器统一弹出，这里只清空表格，避免残留上一次的数据
    clearRows();
  } finally {
    loading.value = false;
  }
}

async function renderChart() {
  const list = rows.value;
  if (list.length === 0 || bucketKeys.value.length === 0) {
    return;
  }
  const labels = bucketKeys.value.map((time) => `${time}${unitLabel.value}`);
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

  // 同一电站出现多行（跨多个月/多天查询）时，图例补上周期以便区分
  const duplicatedStation =
    new Set(list.map((row) => row.powerstationname)).size < list.length;
  const samePeriod = new Set(list.map((row) => row.date)).size === 1;

  const series: any[] = list.map((row, index) => ({
    data: bucketKeys.value.map((time) =>
      Number(Number(row.cells[time] ?? 0).toFixed(2)),
    ),
    itemStyle: { color: palette[index % palette.length] },
    lineStyle: { width: 1.6 },
    name: duplicatedStation
      ? `${row.powerstationname}·${row.date}`
      : row.powerstationname,
    showSymbol: false,
    smooth: true,
    type: 'line',
  }));

  if (samePeriod && list.length > 1) {
    series.push({
      data: bucketKeys.value.map((time) =>
        Number(
          list
            .reduce((sum, row) => sum + Number(row.cells[time] ?? 0), 0)
            .toFixed(2),
        ),
      ),
      itemStyle: { color: '#ff4d4f' },
      lineStyle: { width: 2.5 },
      name: '合计趋势',
      showSymbol: true,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      type: 'line',
    });
  }

  try {
    await renderEcharts({
      grid: { bottom: 48, left: 56, right: 24, top: 56 },
      legend: {
        data: series.map((item) => item.name),
        top: 8,
        type: 'scroll',
      },
      series,
      tooltip: { axisPointer: { type: 'line' }, trigger: 'axis' },
      xAxis: {
        axisLine: { lineStyle: { color: '#d9d9d9' } },
        boundaryGap: false,
        data: labels,
        type: 'category',
      },
      yAxis: {
        axisLine: { show: false },
        name: '发电量(kWh)',
        splitLine: { lineStyle: { color: '#f0f0f0' } },
        type: 'value',
      },
    });
  } catch {
    // 图表容器尚未挂载（例如首次查询时 v-if 刚变 true），忽略本次渲染
  }
}

function handleQuery() {
  if (!hasStations.value) {
    message.warning('请选择电站');
    return;
  }
  fetchRows();
}

/** 勾选电站后限制数量，避免把 uuid 拼太长（后端会 414）或查询过慢 */
function handleStationChange(value: any) {
  const list: string[] = Array.isArray(value) ? value : [];
  if (list.length > MAX_STATIONS) {
    filters.powerstationuuid = list.slice(0, MAX_STATIONS);
    message.warning(`最多同时统计 ${MAX_STATIONS} 个电站`);
  }
}

function handleReset() {
  filters.powerstationuuid = [];
  unit.value = 'day';
  // 重置后日期框回填「今天」，否则用户会以为没查询条件
  filters.date = defaultRange('day');
  clearRows();
}

function handleUnitChange() {
  // 切换单位后日期框按新粒度回填（本月 / 今年），保证查询条件始终可见
  filters.date = defaultRange(unit.value);
  clearRows();
  if (hasStations.value) {
    fetchRows();
  }
}

async function loadStations() {
  try {
    const list = await getPowerstationList();
    stationOptions.value = (list ?? []).map((item: any) => ({
      label: item.name,
      value: item.uuid,
    }));
    if (stationOptions.value.length === 0) {
      message.warning('当前账号没有可用电站，发电量统计需要先有电站权限');
    }
  } catch {
    stationOptions.value = [];
    message.error('电站列表加载失败，请刷新页面重试');
  }
}

function handleRefresh() {
  if (!hasStations.value) {
    message.warning('请选择电站');
    return;
  }
  fetchRows();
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
    ...bucketKeys.value.map((time) => `${time}${unitLabel.value}`),
    '总发电量(kWh)',
  ];
  const body = rows.value.map((row) => [
    row.powerstationname,
    row.date,
    ...bucketKeys.value.map((time) => row.cells[time] ?? 0),
    row.totalGeneration,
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
  // 原站页面进入时不会自动查询（后端要求必须传电站），这里只加载电站下拉
  await loadStations();
});
</script>

<template>
  <OamTablePageLayout title="发电量统计">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <div class="filter-row">
          <FormItem class="filter-item filter-item--station" label="电站">
            <Select
              v-model:value="filters.powerstationuuid"
              allow-clear
              :max-tag-count="2"
              mode="multiple"
              :options="stationOptions"
              option-filter-prop="label"
              placeholder="请选择电站（最多 10 个）"
              show-search
              @change="handleStationChange"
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
            <Button :loading="loading" type="primary" @click="handleQuery">
              查 询
            </Button>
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

    <div v-if="summaryText" class="result-summary">
      <span>{{ summaryText }}</span>
      <span v-if="allZero" class="result-summary__hint">
        所选时段发电量均为 0：日视图默认查今天，凌晨/阴天或未并网时本来就是 0，换成历史日期再查即可
      </span>
    </div>

    <Table
      :columns="columns"
      :data-source="pagedRows"
      :loading="loading"
      :locale="tableLocale"
      :pagination="paginationConfig"
      :scroll="{ x: tableScrollWidth }"
      row-key="_key"
      size="middle"
    />

    <div class="generation-chart">
      <div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div class="text-sm font-semibold">所选电站发电量</div>
        <div class="text-xs text-muted-foreground">
          曲线：各电站发电量；红线：所选电站合计趋势
        </div>
      </div>
      <EchartsUI v-if="rows.length > 0" ref="chartRef" height="340px" />
      <Empty v-else :description="chartEmptyText" />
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

.result-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  align-items: baseline;
  margin-bottom: 8px;
  font-size: 13px;
  color: hsl(var(--foreground));
}

.result-summary__hint {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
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
