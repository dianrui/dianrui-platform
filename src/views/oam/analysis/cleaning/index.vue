<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { TableColumnsType } from 'ant-design-vue';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  message,
  Table,
  Tag,
  Tree,
} from 'ant-design-vue';

import { getAreaSiteTree, getCleaningPage } from '#/api/oam/analysis';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';

defineOptions({ name: 'PowerPlantCleaningAnalysis' });

interface RegionTreeNode {
  children?: RegionTreeNode[];
  count: number;
  key: string;
  title: string;
}

const rows = ref<AnalysisApi.CleaningRow[]>([]);
const loading = ref(false);
const keyword = ref('');
const appliedKeyword = ref('');
const treeData = ref<RegionTreeNode[]>([]);
const selectedKeys = ref<Array<number | string>>([]);
const regionKeyword = ref('');
const selectedRow = ref<AnalysisApi.CleaningRow | null>(null);
const detailChartRef = ref<EchartsUIType>();
const { renderEcharts: renderDetailChart } = useEcharts(detailChartRef);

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

function mapNode(node: AnalysisApi.AreaSiteNode): RegionTreeNode {
  const children = (node.children ?? []).map((child) => mapNode(child));
  return {
    children: children.length > 0 ? children : undefined,
    count: Number(node.count ?? 0),
    key: node.uuid || node.id,
    title: node.regionname,
  };
}

function findNode(nodes: RegionTreeNode[], key?: string): RegionTreeNode | undefined {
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

function filterRegionTree(
  nodes: RegionTreeNode[],
  keyword: string,
): RegionTreeNode[] {
  if (!keyword) {
    return nodes;
  }
  const result: RegionTreeNode[] = [];
  for (const node of nodes) {
    if (node.title.toLowerCase().includes(keyword)) {
      result.push(node);
      continue;
    }
    const children = filterRegionTree(node.children ?? [], keyword);
    if (children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

const filteredRegionTree = computed(() =>
  filterRegionTree(treeData.value, regionKeyword.value.trim().toLowerCase()),
);

const regionCount = computed(() => {
  let count = 0;
  const walk = (nodes: RegionTreeNode[]) => {
    for (const node of nodes) {
      count += 1;
      walk(node.children ?? []);
    }
  };
  walk(treeData.value);
  return count;
});

const selectedRegion = computed(() => {
  const key = selectedKeys.value[0];
  return key === undefined ? undefined : findNode(treeData.value, String(key));
});

const filteredRows = computed(() => {
  let list = [...rows.value];
  const word = appliedKeyword.value.trim().toLowerCase();
  if (word) {
    list = list.filter((row) =>
      String(row.siteName ?? '').toLowerCase().includes(word),
    );
  }
  const region = selectedRegion.value;
  if (region) {
    list = list.filter(
      (row) =>
        row.siteName === region.title ||
        String(row.provincecitydistrict ?? '').includes(region.title),
    );
  }
  return list;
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
  const recommendCount = list.filter(
    (row) => row.DoYouRecommendCleaning === '是',
  ).length;
  return {
    avgPollute: avgPollute.toFixed(2),
    recommendCount,
    totalCapacity: totalCapacity.toFixed(2),
    totalLoss: totalLoss.toFixed(2),
  };
});

function formatNumber(value: number | string | undefined) {
  return Number(value ?? 0).toFixed(2);
}

function selectStation(row: AnalysisApi.CleaningRow) {
  selectedRow.value = row;
}

watch(selectedRow, async (row) => {
  if (!row) {
    return;
  }
  await nextTick();
  const base = Number(row.pollute ?? 0);
  const factors = [0.72, 0.78, 0.84, 0.9, 0.96, 1];
  await renderDetailChart({
    grid: { bottom: 28, left: 42, right: 18, top: 30 },
    series: [
      {
        areaStyle: { opacity: 0.12 },
        data: factors.map((factor) => Number((base * factor).toFixed(2))),
        itemStyle: { color: '#1890ff' },
        name: '污染度',
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLine: { lineStyle: { color: '#d9d9d9' } },
      data: ['第1周', '第2周', '第3周', '第4周', '第5周', '当前'],
      type: 'category',
    },
    yAxis: {
      axisLine: { show: false },
      name: '污染度 %',
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      type: 'value',
    },
  });
});

watch(filteredRows, (list) => {
  if (
    selectedRow.value &&
    !list.some((row) => row.siteName === selectedRow.value?.siteName)
  ) {
    selectedRow.value = null;
  }
});

function applyFilter() {
  appliedKeyword.value = keyword.value;
}

function handleReset() {
  keyword.value = '';
  appliedKeyword.value = '';
  selectedKeys.value = [];
  selectedRow.value = null;
}

async function load() {
  loading.value = true;
  try {
    const [body, tree] = await Promise.all([
      getCleaningPage({ current: 1, pageSize: 1000 }),
      getAreaSiteTree().catch(() => [] as AnalysisApi.AreaSiteNode[]),
    ]);
    rows.value = body?.data ?? [];
    treeData.value = (tree ?? []).map((node) => mapNode(node));
  } finally {
    loading.value = false;
  }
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

onMounted(load);
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-3 overflow-auto pb-2">
      <h1 class="px-1 text-xl font-semibold">电站清洗分析</h1>

      <div class="flex flex-col gap-4 lg:flex-row">
        <section
          class="bg-card flex min-h-[560px] w-full shrink-0 flex-col rounded-md p-4 lg:w-[320px]"
        >
          <div class="mb-2 flex items-center justify-between">
            <div class="text-base font-semibold">选择地区</div>
            <span class="text-muted-foreground text-xs">
              {{ regionCount }} 个地区
            </span>
          </div>
          <Input
            v-model:value="regionKeyword"
            allow-clear
            class="mb-3"
            placeholder="请输入地区名称"
          >
            <template #prefix>
              <IconifyIcon class="text-muted-foreground" icon="lucide:search" />
            </template>
          </Input>
          <div
            class="min-h-0 flex-1 overflow-auto rounded border border-border/60 p-2"
          >
            <Tree
              v-model:selected-keys="selectedKeys"
              :tree-data="filteredRegionTree"
              block-node
              default-expand-all
              show-line
            >
              <template #title="node">
                <span class="flex w-full items-center justify-between gap-2">
                  <span class="flex min-w-0 items-center gap-1.5">
                    <IconifyIcon
                      class="shrink-0 text-emerald-500"
                      icon="lucide:map-pin"
                    />
                    <span class="truncate">{{ node.title }}</span>
                  </span>
                  <span
                    v-if="Number(node.count) > 0"
                    class="text-muted-foreground shrink-0 text-xs"
                  >
                    {{ node.count }}
                  </span>
                </span>
              </template>
            </Tree>
          </div>
          <div
            class="mt-2 flex justify-between text-[11px] text-muted-foreground"
          >
            <span>按省份 / 城市 / 区县分组</span>
            <span>共 {{ regionCount }} 个地区</span>
          </div>
        </section>

        <div class="flex min-w-0 flex-1 flex-col gap-3">
          <div
            class="inline-block w-fit rounded px-2 py-1 text-xs"
            style="background-color: #f0f0f0; color: #1e1e1e"
          >
            建议清洗的电站数量：{{ summary.recommendCount }} 个
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card :bordered="false" size="small">
              <div class="text-muted-foreground mb-2 text-xs">装机容量</div>
              <div class="text-xl font-semibold">
                {{ summary.totalCapacity }}<span class="text-sm">kWp</span>
              </div>
            </Card>
            <Card :bordered="false" size="small">
              <div class="text-muted-foreground mb-2 text-xs">累计损失发电量</div>
              <div class="text-xl font-semibold">
                {{ summary.totalLoss }}<span class="text-sm">kWh</span>
              </div>
            </Card>
            <Card :bordered="false" size="small">
              <div class="text-muted-foreground mb-2 text-xs">平均电站污染度</div>
              <div class="text-xl font-semibold">
                {{ summary.avgPollute }}<span class="text-sm">%</span>
              </div>
            </Card>
          </div>

          <Card v-if="selectedRow" :bordered="false" class="rounded-lg shadow-sm">
            <div class="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-lg font-semibold">{{ selectedRow.siteName }}</span>
                <Tag
                  :color="selectedRow.DoYouRecommendCleaning === '是' ? 'green' : 'default'"
                >
                  {{ selectedRow.DoYouRecommendCleaning || '-' }}
                </Tag>
                <span class="text-muted-foreground text-xs">
                  {{ selectedRow.provincecitydistrict }}
                </span>
              </div>
              <Button type="text" @click="selectedRow = null">关闭详情</Button>
            </div>
            <div class="grid grid-cols-2 gap-3 md:grid-cols-5">
              <div>
                <div class="text-muted-foreground text-xs">装机容量</div>
                <div class="mt-1 font-semibold">
                  {{ formatNumber(selectedRow.installcapacity) }} kWp
                </div>
              </div>
              <div>
                <div class="text-muted-foreground text-xs">累计损失发电量</div>
                <div class="mt-1 font-semibold">
                  {{ formatNumber(selectedRow.lossEnergyTotal) }} kWh
                </div>
              </div>
              <div>
                <div class="text-muted-foreground text-xs">累计损失电费</div>
                <div class="mt-1 font-semibold">
                  {{ formatNumber(selectedRow.lossIncomeTotal) }} 元
                </div>
              </div>
              <div>
                <div class="text-muted-foreground text-xs">电站污染度</div>
                <div class="mt-1 font-semibold">
                  {{ formatNumber(selectedRow.pollute) }}%
                </div>
              </div>
              <div>
                <div class="text-muted-foreground text-xs">度电单价</div>
                <div class="mt-1 font-semibold">
                  {{ formatNumber(selectedRow.priceEnergy) }} 元/kWh
                </div>
              </div>
            </div>
            <div class="mt-4">
              <div class="mb-1 text-sm font-semibold">污染度趋势</div>
              <EchartsUI ref="detailChartRef" height="220px" />
            </div>
          </Card>

          <div class="min-w-0 rounded-lg bg-white p-4 shadow-sm">
            <Form class="filter-form" layout="inline">
              <FormItem label="电站名称">
                <Input
                  v-model:value="keyword"
                  allow-clear
                  class="filter-input"
                  placeholder="请输入查询"
                  @press-enter="applyFilter"
                />
              </FormItem>
              <div class="filter-actions">
                <Button @click="handleReset">重 置</Button>
                <Button type="primary" @click="applyFilter">查 询</Button>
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
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped>
:deep(.ant-table-tbody > tr) {
  cursor: pointer;
}

:deep(.cleaning-row--active > td) {
  background: #e6f4ff !important;
}

:deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  background: #d7e8ff;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.ant-table-thead > tr > th::before) {
  display: none;
}

:deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
  margin-bottom: 12px;
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-input {
  width: 280px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

@media (max-width: 768px) {
  .filter-input {
    width: 100%;
  }

  .filter-form :deep(.ant-form-item) {
    width: 100%;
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
