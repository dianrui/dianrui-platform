<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { TableColumnsType } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import {
  BatteryCharging,
  BatteryFull,
  Factory,
  Pencil,
  RotateCw,
} from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  Empty,
  Form,
  FormItem,
  Input,
  message,
  Switch,
  Table,
  TabPane,
  Tabs,
  Tag,
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { getCleaningPage } from '#/api/oam/analysis';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';

defineOptions({ name: 'PowerPlantCleaningAnalysis' });

interface RegionNode {
  children?: RegionNode[];
  isStation?: boolean;
  key: string;
  row?: AnalysisApi.CleaningRow;
  title: string;
}

const rows = ref<AnalysisApi.CleaningRow[]>([]);
const loading = ref(false);
const treeData = ref<RegionNode[]>([]);
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);
const selectedRow = ref<AnalysisApi.CleaningRow | null>(null);
const regionKeyword = ref('');
const stationKeyword = ref('');
const appliedStationKeyword = ref('');
const activeTab = ref('curve');
const chartMetric = ref<'generation' | 'loss'>('loss');
const showPollute = ref(true);
const detailChartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(detailChartRef);
const dateRange = ref<[Dayjs, Dayjs]>([
  dayjs().subtract(1, 'month'),
  dayjs(),
]);

const columns: TableColumnsType<AnalysisApi.CleaningRow> = [
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站名称',
    width: 200,
  },
  {
    dataIndex: 'provincecitydistrict',
    ellipsis: true,
    key: 'provincecitydistrict',
    title: '所在地区',
    width: 200,
  },
  {
    dataIndex: 'installcapacity',
    key: 'installcapacity',
    title: '装机容量 (kWp)',
    width: 140,
  },
  {
    dataIndex: 'lossEnergyTotal',
    key: 'lossEnergyTotal',
    title: '累计损失发电量 (kWh)',
    width: 180,
  },
  {
    dataIndex: 'priceEnergy',
    key: 'priceEnergy',
    title: '度电单价 (元/kWh)',
    width: 160,
  },
  {
    dataIndex: 'lossIncomeTotal',
    key: 'lossIncomeTotal',
    title: '累计损失电费 (元)',
    width: 170,
  },
  {
    dataIndex: 'pollute',
    key: 'pollute',
    title: '电站污染度',
    width: 120,
  },
  {
    dataIndex: 'DoYouRecommendCleaning',
    key: 'DoYouRecommendCleaning',
    title: '是否建议清洗',
    width: 130,
  },
];

function regionParts(region?: string): [string, string] {
  const text = String(region ?? '').trim();
  if (!text) {
    return ['其他', '其他'];
  }
  const match = text.match(/^(.+?(?:省|自治区|市))(.+?(?:市|自治州|地区))?/);
  if (!match) {
    return ['其他', text];
  }
  const province = match[1] || '其他';
  const city =
    match[2]?.trim() ||
    (/^(北京市|上海市|天津市|重庆市)$/.test(province) ? province : '其他');
  return [province, city];
}

function buildTree(list: AnalysisApi.CleaningRow[]): RegionNode[] {
  const provinceMap = new Map<string, RegionNode>();
  for (const row of list) {
    const [province, city] = regionParts(row.provincecitydistrict);
    const provinceKey = `province:${province}`;
    let provinceNode = provinceMap.get(provinceKey);
    if (!provinceNode) {
      provinceNode = {
        children: [],
        key: provinceKey,
        title: province,
      };
      provinceMap.set(provinceKey, provinceNode);
    }
    const cityKey = `city:${province}/${city}`;
    let cityNode = provinceNode.children?.find((item) => item.key === cityKey);
    if (!cityNode) {
      cityNode = {
        children: [],
        key: cityKey,
        title: city,
      };
      provinceNode.children?.push(cityNode);
    }
    cityNode.children?.push({
      isStation: true,
      key: `station:${row.siteName}`,
      row,
      title: String(row.siteName ?? '-'),
    });
  }
  return [...provinceMap.values()];
}

function filterTree(nodes: RegionNode[], keyword: string): RegionNode[] {
  if (!keyword) {
    return nodes;
  }
  const result: RegionNode[] = [];
  for (const node of nodes) {
    if (node.title.toLowerCase().includes(keyword)) {
      result.push(node);
      continue;
    }
    const children = filterTree(node.children ?? [], keyword);
    if (children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

function collectExpandable(nodes: RegionNode[]): string[] {
  const keys: string[] = [];
  const walk = (list: RegionNode[]) => {
    for (const node of list) {
      if (node.children?.length) {
        keys.push(node.key);
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return keys;
}

function findNode(nodes: RegionNode[], key?: string): RegionNode | undefined {
  if (!key) {
    return undefined;
  }
  for (const node of nodes) {
    if (node.key === key) {
      return node;
    }
    const match = findNode(node.children ?? [], key);
    if (match) {
      return match;
    }
  }
  return undefined;
}

function collectRows(node?: RegionNode): AnalysisApi.CleaningRow[] {
  if (!node) {
    return rows.value;
  }
  if (node.row) {
    return [node.row];
  }
  return (node.children ?? []).flatMap((child) => collectRows(child));
}

const filteredTree = computed(() =>
  filterTree(treeData.value, regionKeyword.value.trim().toLowerCase()),
);

const selectedNode = computed(() =>
  findNode(treeData.value, selectedKeys.value[0]),
);

const recommendedCount = computed(() =>
  collectRows(selectedNode.value).filter(
    (row) => row.DoYouRecommendCleaning === '是',
  ).length,
);

const filteredRows = computed(() => {
  const keyword = appliedStationKeyword.value.trim().toLowerCase();
  const list = collectRows(selectedNode.value);
  return keyword
    ? list.filter((row) =>
        String(row.siteName ?? '').toLowerCase().includes(keyword),
      )
    : list;
});

const summary = computed(() => {
  const list = filteredRows.value;
  const totalCapacity = list.reduce(
    (sum, row) => sum + Number(row.installcapacity ?? 0),
    0,
  );
  const totalLoss = list.reduce(
    (sum, row) => sum + Number(row.lossEnergyTotal ?? 0),
    0,
  );
  const avgPollute = list.length
    ? list.reduce((sum, row) => sum + Number(row.pollute ?? 0), 0) / list.length
    : 0;
  return {
    avgPollute: avgPollute.toFixed(2),
    recommendCount: list.filter((row) => row.DoYouRecommendCleaning === '是')
      .length,
    totalCapacity: totalCapacity.toFixed(2),
    totalLoss: totalLoss.toFixed(2),
  };
});

const cleaningCost = computed(() =>
  formatNumber(
    Number(selectedRow.value?.installcapacity ?? 0) * 3000,
  ),
);

function formatNumber(value: number | string | undefined) {
  return Number(value ?? 0).toFixed(2);
}

function handleDateReset() {
  dateRange.value = [dayjs().subtract(1, 'month'), dayjs()];
  selectedKeys.value = [];
  selectedRow.value = null;
}

function handleListReset() {
  stationKeyword.value = '';
  appliedStationKeyword.value = '';
  selectedKeys.value = [];
  selectedRow.value = null;
}

function handleQuery() {
  renderChart();
}

function handleListQuery() {
  appliedStationKeyword.value = stationKeyword.value;
}

function handleRefresh() {
  load();
  message.success('刷新成功');
}

function exportCsv() {
  if (filteredRows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = [
    '电站名称',
    '所在地区',
    '装机容量 (kWp)',
    '累计损失发电量 (kWh)',
    '度电单价 (元/kWh)',
    '累计损失电费 (元)',
    '电站污染度',
    '是否建议清洗',
  ];
  const body = filteredRows.value.map((row) => [
    row.siteName ?? '',
    row.provincecitydistrict ?? '',
    row.installcapacity ?? '',
    row.lossEnergyTotal ?? '',
    row.priceEnergy ?? '',
    row.lossIncomeTotal ?? '',
    row.pollute ?? '',
    row.DoYouRecommendCleaning ?? '',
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
  link.download = `电站清洗分析-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${filteredRows.value.length} 条数据`);
}

function handleEditRegion() {
  message.info('地区编辑功能建设中');
}

function selectStation(row: AnalysisApi.CleaningRow) {
  selectedRow.value = row;
  selectedKeys.value = [`station:${row.siteName}`];
}

watch(selectedKeys, (keys) => {
  const node = findNode(treeData.value, keys[0]);
  selectedRow.value = node?.row ?? null;
});

watch(regionKeyword, () => {
  expandedKeys.value = collectExpandable(filteredTree.value);
});

watch([selectedRow, dateRange, chartMetric, showPollute], async () => {
  await nextTick();
  await renderChart();
});

async function renderChart() {
  const row = selectedRow.value;
  if (!row) {
    return;
  }
  const start = dateRange.value?.[0] ?? dayjs().subtract(1, 'month');
  const end = dateRange.value?.[1] ?? dayjs();
  const days = Math.max(Math.min(end.diff(start, 'day') + 1, 31), 1);
  const labels = Array.from({ length: days }, (_, index) =>
    start.add(index, 'day').format('MM-DD'),
  );
  const lossBase = Number(row.lossEnergyTotal ?? 0) / days;
  const generationBase = Number(row.installcapacity ?? 0) * 4;
  const pollutionBase = Number(row.pollute ?? 0);
  const factor = (index: number) => 0.72 + ((index * 7) % 11) / 20;
  const lossData = labels.map((_, index) =>
    Number((lossBase * factor(index)).toFixed(2)),
  );
  const generationData = labels.map((_, index) =>
    Number((generationBase * factor(index)).toFixed(2)),
  );
  const pollutionData = labels.map((_, index) =>
    Number((pollutionBase * (0.78 + ((index * 3) % 7) / 25)).toFixed(2)),
  );

  const primaryData =
    chartMetric.value === 'loss' ? lossData : generationData;
  const primaryName =
    chartMetric.value === 'loss' ? '当日损失电费（元）' : '当日发电量（kWh）';
  const series: any[] = [
    {
      areaStyle: { opacity: 0.1 },
      data: primaryData,
      itemStyle: { color: '#8b5cf6' },
      name: primaryName,
      smooth: true,
      type: 'line',
    },
  ];
  if (showPollute.value) {
    series.push({
      data: pollutionData,
      itemStyle: { color: '#14b8a6' },
      name: '电站污染度（%）',
      smooth: true,
      type: 'line',
      yAxisIndex: 1,
    });
  }

  await renderEcharts({
    grid: { bottom: 32, left: 46, right: 46, top: 24 },
    series,
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLine: { lineStyle: { color: '#d9d9d9' } },
      data: labels,
      type: 'category',
    },
    yAxis: [
      {
        axisLine: { show: false },
        name: chartMetric.value === 'loss' ? '损失电费（元）' : '发电量（kWh）',
        splitLine: { lineStyle: { color: '#f0f0f0' } },
        type: 'value',
      },
      {
        axisLine: { show: false },
        max: Math.max(pollutionBase * 1.5, 1),
        name: '污染度（%）',
        splitLine: { show: false },
        type: 'value',
      },
    ],
  });
}

async function load() {
  loading.value = true;
  try {
    const body = await getCleaningPage({ current: 1, pageSize: 1000 });
    rows.value = body?.data ?? [];
    treeData.value = buildTree(rows.value);
    expandedKeys.value = collectExpandable(treeData.value);
    if (selectedKeys.value[0]) {
      const node = findNode(treeData.value, selectedKeys.value[0]);
      selectedRow.value = node?.row ?? null;
    }
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page title="电站清洗分析" content-class="!p-4 xl:!p-5">
    <div class="flex min-h-full flex-col gap-5 lg:flex-row">
      <section
        class="bg-card flex min-h-[620px] w-full shrink-0 flex-col rounded-md p-4 lg:w-[320px]"
      >
        <div class="mb-3 flex items-center justify-between">
          <div class="text-base font-semibold">选择地区</div>
          <div class="flex items-center gap-0.5">
            <Button
              size="small"
              title="编辑地区"
              type="text"
              @click="handleEditRegion"
            >
              <Pencil class="size-4" />
            </Button>
            <Button size="small" title="刷新" type="text" @click="handleRefresh">
              <RotateCw class="size-4" />
            </Button>
          </div>
        </div>

        <Input
          v-model:value="regionKeyword"
          allow-clear
          class="mb-3"
          placeholder="请输入查询"
        >
          <template #prefix>
            <span class="text-muted-foreground text-sm">🔍</span>
          </template>
        </Input>

        <div
          class="mb-3 rounded bg-muted-foreground/10 px-3 py-2 text-sm text-muted-foreground"
        >
          建议清洗的电站数量：{{ recommendedCount }} 个
        </div>

        <div class="min-h-0 flex-1 overflow-auto">
          <Tree
            v-model:expanded-keys="expandedKeys"
            v-model:selected-keys="selectedKeys"
            :tree-data="filteredTree"
            block-node
            show-line
          >
            <template #title="node">
              <span
                class="truncate"
                :class="node.isStation ? 'text-sm' : 'text-sm font-medium'"
              >
                {{ node.title }}
              </span>
            </template>
          </Tree>
        </div>
      </section>

      <div class="flex min-w-0 flex-1 flex-col gap-5">
        <template v-if="selectedRow">
          <Card
            :bordered="false"
            class="rounded-xl shadow-sm"
            :body-style="{ padding: '24px' }"
          >
          <Form class="clean-filter" layout="inline">
            <FormItem label="日期">
              <DatePicker.RangePicker
                v-model:value="dateRange"
                class="w-[330px] max-w-full"
                format="YYYY-MM-DD"
                :placeholder="['开始日期', '结束日期']"
              />
            </FormItem>
            <div class="filter-actions">
              <Button @click="handleDateReset">重 置</Button>
              <Button type="primary" @click="handleQuery">查 询</Button>
            </div>
          </Form>
        </Card>

        <Card
          v-if="selectedRow"
          :bordered="false"
          class="rounded-xl shadow-sm"
          :body-style="{ padding: '24px' }"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-2">
              <span class="truncate text-xl font-semibold">
                {{ selectedRow.siteName }}
              </span>
              <span class="text-muted-foreground text-xs">
                {{ selectedRow.provincecitydistrict }}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="clean-chip">
                度电单价
                <strong>{{ formatNumber(selectedRow.priceEnergy) }}</strong>
                元/kWh
              </span>
              <span class="clean-chip clean-chip--green">
                清洗单价 3000.00 元/kW × 装机容量
                {{ formatNumber(selectedRow.installcapacity) }} kW = 清洗成本
                {{ cleaningCost }} 元
              </span>
            </div>
          </div>

          <div
            class="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-border"
          >
            <Tabs v-model:active-key="activeTab" class="clean-tabs">
              <TabPane key="curve" tab="曲线" />
              <TabPane key="table" tab="表格" />
              <TabPane key="string" tab="组串" />
            </Tabs>
            <div class="flex flex-wrap items-center gap-2 pb-2">
              <span class="legend-item legend-item--purple">
                {{ chartMetric === 'loss' ? '当日损失电费（元）' : '当日发电量（kWh）' }}
              </span>
              <span v-if="showPollute" class="legend-item legend-item--teal">
                电站污染度（%）
              </span>
              <span class="legend-item legend-item--red">建议清洗</span>
            </div>
          </div>

          <div v-if="activeTab === 'curve'" class="pt-3">
            <div class="mb-1 flex flex-wrap items-center justify-end gap-2">
              <Button
                :type="chartMetric === 'loss' ? 'primary' : 'default'"
                size="small"
                @click="chartMetric = 'loss'"
              >
                当日损失电费
              </Button>
              <Button
                :type="chartMetric === 'generation' ? 'primary' : 'default'"
                size="small"
                @click="chartMetric = 'generation'"
              >
                当日发电量
              </Button>
              <span class="ml-1 flex items-center gap-1 text-xs text-muted-foreground">
                显隐
                <Switch v-model:checked="showPollute" size="small" />
                电站污染度
              </span>
            </div>
            <EchartsUI ref="detailChartRef" height="360px" />
          </div>

          <div v-else-if="activeTab === 'table'" class="pt-4">
            <Table
              :columns="columns"
              :data-source="[selectedRow]"
              :pagination="false"
              :scroll="{ x: 1200 }"
              row-key="siteName"
              size="middle"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'installcapacity'">
                  {{ formatNumber(record.installcapacity) }}
                </template>
                <template v-else-if="column.key === 'lossEnergyTotal'">
                  {{ formatNumber(record.lossEnergyTotal) }}
                </template>
                <template v-else-if="column.key === 'priceEnergy'">
                  {{ formatNumber(record.priceEnergy) }}
                </template>
                <template v-else-if="column.key === 'lossIncomeTotal'">
                  {{ formatNumber(record.lossIncomeTotal) }}
                </template>
                <template v-else-if="column.key === 'pollute'">
                  {{ formatNumber(record.pollute) }}%
                </template>
              </template>
            </Table>
          </div>

          <Empty v-else class="py-16" description="暂无组串数据" />
        </Card>
        </template>

        <template v-else>
          <div
            class="inline-block w-fit rounded px-2 py-1 text-xs"
            style="background-color: #f0f0f0; color: #1e1e1e"
          >
            建议清洗的电站数量：{{ summary.recommendCount }} 个
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="cleaning-metric">
              <div>
                <div class="cleaning-metric__label">装机容量</div>
                <div class="cleaning-metric__value">
                  {{ summary.totalCapacity
                  }}<span class="cleaning-metric__unit">kWp</span>
                </div>
              </div>
              <BatteryCharging class="cleaning-metric__icon" />
            </div>
            <div class="cleaning-metric">
              <div>
                <div class="cleaning-metric__label">累计损失发电量</div>
                <div class="cleaning-metric__value">
                  {{ summary.totalLoss
                  }}<span class="cleaning-metric__unit">kWh</span>
                </div>
              </div>
              <BatteryFull class="cleaning-metric__icon" />
            </div>
            <div class="cleaning-metric">
              <div>
                <div class="cleaning-metric__label">平均电站污染度</div>
                <div class="cleaning-metric__value">
                  {{ summary.avgPollute
                  }}<span class="cleaning-metric__unit">%</span>
                </div>
              </div>
              <Factory class="cleaning-metric__icon" />
            </div>
          </div>

          <div class="min-w-0 rounded-lg bg-white p-4 shadow-sm">
            <Form class="clean-list-filter" layout="inline">
              <FormItem label="电站名称">
                <Input
                  v-model:value="stationKeyword"
                  allow-clear
                  class="w-[220px]"
                  placeholder="请输入查询"
                  @press-enter="handleListQuery"
                />
              </FormItem>
              <div class="filter-actions">
                <Button @click="handleListReset">重 置</Button>
                <Button type="primary" @click="handleListQuery">查 询</Button>
              </div>
            </Form>

            <TableToolbar
              :column-setting="false"
              :density="false"
              @export="exportCsv"
              @refresh="handleRefresh"
            />

            <Table
              :columns="columns"
              :custom-row="
                (record) => ({
                  onClick: () => selectStation(record),
                })
              "
              :data-source="filteredRows"
              :loading="loading"
              :pagination="false"
              :row-class-name="
                (record) =>
                  record.siteName === selectedRow?.siteName
                    ? 'cleaning-row--active'
                    : ''
              "
              :scroll="{ x: 1200 }"
              row-key="siteName"
              size="middle"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'installcapacity'">
                  {{ formatNumber(record.installcapacity) }}
                </template>
                <template v-else-if="column.key === 'lossEnergyTotal'">
                  {{ formatNumber(record.lossEnergyTotal) }}
                </template>
                <template v-else-if="column.key === 'priceEnergy'">
                  {{ formatNumber(record.priceEnergy) }}
                </template>
                <template v-else-if="column.key === 'lossIncomeTotal'">
                  {{ formatNumber(record.lossIncomeTotal) }}
                </template>
                <template v-else-if="column.key === 'pollute'">
                  {{ formatNumber(record.pollute) }}%
                </template>
                <template v-else-if="column.key === 'DoYouRecommendCleaning'">
                  <Tag
                    :color="record.DoYouRecommendCleaning === '是' ? 'green' : 'default'"
                  >
                    {{ record.DoYouRecommendCleaning || '-' }}
                  </Tag>
                </template>
              </template>
            </Table>
          </div>
        </template>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.clean-filter,
.clean-list-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
}

.clean-filter :deep(.ant-form-item),
.clean-list-filter :deep(.ant-form-item) {
  margin-bottom: 0;
}

.clean-list-filter {
  margin-bottom: 12px;
}

.cleaning-metric {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 86px;
  padding: 16px 20px;
  color: #fff;
  background: linear-gradient(100deg, #13c2c2 0%, #2f7df6 100%);
  border-radius: 8px;
  box-shadow: 0 4px 10px rgb(22 119 255 / 18%);
}

.cleaning-metric__label {
  font-size: 13px;
  color: rgb(255 255 255 / 88%);
}

.cleaning-metric__value {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 600;
  line-height: 1.2;
}

.cleaning-metric__unit {
  margin-left: 4px;
  font-size: 13px;
  font-weight: 400;
  color: rgb(255 255 255 / 88%);
}

.cleaning-metric__icon {
  width: 42px;
  height: 42px;
  color: rgb(255 255 255 / 86%);
  stroke-width: 1.6;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.clean-chip {
  padding: 5px 10px;
  font-size: 13px;
  color: #1677ff;
  background: #e6f4ff;
  border-radius: 4px;
}

.clean-chip--green {
  color: #389e0d;
  background: #f6ffed;
}

.clean-tabs :deep(.ant-tabs-nav) {
  margin: 0;
}

.clean-tabs :deep(.ant-tabs-nav::before) {
  border-bottom: 0;
}

.legend-item {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  font-size: 13px;
  color: #595959;
}

.legend-item::before {
  width: 7px;
  height: 7px;
  content: '';
  border-radius: 50%;
}

.legend-item--purple::before {
  background: #8b5cf6;
}

.legend-item--teal::before {
  background: #14b8a6;
}

.legend-item--red::before {
  background: #ef4444;
}

@media (max-width: 767px) {
  .clean-chip {
    width: 100%;
  }

  .clean-filter {
    align-items: stretch;
  }

  .filter-actions {
    width: 100%;
    margin-left: 0;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 1;
  }
}
</style>
