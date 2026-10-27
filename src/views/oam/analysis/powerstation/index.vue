<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { TableColumnsType } from 'ant-design-vue';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  Form,
  FormItem,
  message,
  RadioButton,
  RadioGroup,
  Select,
  Table,
  TabPane,
  Tabs,
} from 'ant-design-vue';

import { getAreaPage, getInverterChart } from '#/api/oam/analysis';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';

defineOptions({ name: 'AnalysisPowerStation' });

type TimeUnit = 'day' | 'month' | 'year';

const unit = ref<TimeUnit>('day');
const selectedStation = ref<string>();
const selectedDate = ref<any>();
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const rows = ref<AnalysisApi.AreaRow[]>([]);
const loading = ref(false);
const activeTab = ref<'inverter' | 'station'>('station');
const chartData = ref<AnalysisApi.InverterChart>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

function handleRefresh() {
  loadRows();
  message.success('刷新成功');
}

function exportCsv() {
  if (rows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = [
    '电站名称',
    '装机容量（kWp）',
    '统计日期',
    '发电量（kWh）',
    '有效利用小时数（h）',
  ];
  const body = rows.value.map((row) => [
    row.siteName ?? '',
    row.installcapacity ?? '',
    row.month ?? '',
    row.powerGeneration ?? '',
    row.fullLoadHour ?? '',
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
  link.download = `电站分析-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

const columns: TableColumnsType<AnalysisApi.AreaRow> = [
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站名称',
    width: 300,
  },
  {
    dataIndex: 'installcapacity',
    key: 'installcapacity',
    title: '装机容量（kWp）',
    width: 180,
  },
  {
    dataIndex: 'month',
    key: 'month',
    title: '统计日期',
    width: 180,
  },
  {
    dataIndex: 'powerGeneration',
    key: 'powerGeneration',
    title: '发电量（kWh）',
    width: 180,
  },
  {
    dataIndex: 'fullLoadHour',
    key: 'fullLoadHour',
    title: '有效利用小时数（h）',
    width: 200,
  },
];

const pickerType = computed<'date' | 'month' | 'year'>(() =>
  unit.value === 'day' ? 'date' : unit.value,
);

const valueFormat = computed(() => {
  if (unit.value === 'year') {
    return 'YYYY';
  }
  if (unit.value === 'month') {
    return 'YYYY-MM';
  }
  return 'YYYY-MM-DD';
});

const monthParam = computed(() => {
  const value = selectedDate.value;
  if (!value) {
    return undefined;
  }
  const text =
    typeof value === 'string' ? value : value.format?.('YYYY-MM-DD') ?? '';
  if (!text) {
    return undefined;
  }
  return unit.value === 'year' ? text.slice(0, 4) : text.slice(0, 7);
});

const pagination = computed(() => ({
  pageSize: 10,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
}));

async function loadRows() {
  loading.value = true;
  try {
    const body = await getAreaPage({
      current: 1,
      month: monthParam.value,
      pageSize: 100,
      siteName: selectedStation.value,
    });
    rows.value = body?.data ?? [];
  } finally {
    loading.value = false;
  }
}

function handleReset() {
  unit.value = 'day';
  selectedStation.value = undefined;
  selectedDate.value = undefined;
  loadRows();
}

function handleUnitChange() {
  selectedDate.value = undefined;
  loadRows();
}

function handleTabChange(key: number | string) {
  activeTab.value = String(key) === 'inverter' ? 'inverter' : 'station';
}

function renderChart() {
  const data = chartData.value;
  if (!data) {
    return;
  }
  renderEcharts({
    grid: {
      bottom: '8%',
      containLabel: true,
      left: '3%',
      right: '4%',
      top: '16%',
    },
    legend: {},
    series: [
      {
        data: data.theoreticalPower ?? [],
        name: '理论功率(kW)',
        smooth: true,
        type: 'line',
      },
      {
        data: data.actualPower ?? [],
        name: '实际功率(kW)',
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: { data: data.time ?? [], type: 'category' },
    yAxis: { type: 'value' },
  });
}

async function loadChart() {
  if (!chartData.value) {
    chartData.value = await getInverterChart();
  }
  await nextTick();
  renderChart();
}

watch(activeTab, async (value) => {
  if (value === 'inverter') {
    await nextTick();
    await loadChart();
  }
});

onMounted(async () => {
  const list = (await getPowerstationList()) ?? [];
  stationOptions.value = list.map((station) => ({
    label: station.name,
    value: station.name,
  }));
  if (!selectedStation.value) {
    selectedStation.value = stationOptions.value[0]?.value;
  }
  await loadRows();
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-3 overflow-auto pb-2">
      <h1 class="px-1 text-xl font-semibold">电站分析</h1>

      <Form class="filter-bar" layout="inline">
        <FormItem label="电站">
          <Select
            v-model:value="selectedStation"
            allow-clear
            :options="stationOptions"
            class="filter-station"
            placeholder="请选择"
            show-search
            @change="loadRows"
          />
        </FormItem>
        <FormItem label="单位">
          <RadioGroup
            v-model:value="unit"
            button-style="solid"
            @change="handleUnitChange"
          >
            <RadioButton value="day">日</RadioButton>
            <RadioButton value="month">月</RadioButton>
            <RadioButton value="year">年</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label="日期">
          <DatePicker
            v-model:value="selectedDate"
            :picker="pickerType"
            :value-format="valueFormat"
            class="filter-date"
            @change="loadRows"
          />
        </FormItem>
        <div class="filter-actions">
          <Button @click="handleReset">重 置</Button>
          <Button type="primary" @click="loadRows">查 询</Button>
        </div>
      </Form>

      <Card
        :bordered="false"
        class="flex min-h-0 flex-1 flex-col"
        :body-style="{ display: 'flex', flexDirection: 'column', minHeight: 0 }"
      >
        <Tabs
          :active-key="activeTab"
          size="small"
          @change="handleTabChange"
        >
          <TabPane key="station" tab="电站整体发电分析" />
          <TabPane key="inverter" tab="逆变器发电分析" />
        </Tabs>

        <div v-if="activeTab === 'station'" class="min-h-0 flex-1">
          <TableToolbar
            :column-setting="false"
            :density="false"
            @export="exportCsv"
            @refresh="handleRefresh"
          />
          <Table
            :columns="columns"
            :data-source="rows"
            :loading="loading"
            :pagination="pagination"
            :scroll="{ x: 1040 }"
            row-key="siteName"
            size="middle"
          />
        </div>
        <div v-else class="min-h-0 flex-1">
          <EchartsUI ref="chartRef" height="420px" />
        </div>
      </Card>
    </div>
  </Page>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
  padding: 12px 16px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 6%);
}

.filter-bar :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-station {
  width: 360px;
}

.filter-date {
  width: 180px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

@media (max-width: 768px) {
  .filter-station,
  .filter-date {
    width: 100%;
  }

  .filter-bar :deep(.ant-form-item) {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    margin-left: 0;
  }
}
</style>
