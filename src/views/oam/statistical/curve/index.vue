<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';
import type { TreeProps } from 'ant-design-vue';

import type { StatisticApi } from '#/api/oam/statistic';

import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  message,
  Select,
  Spin,
  Tree,
} from 'ant-design-vue';

import {
  getGenerationCurve,
  getSitesByProvince,
  getStationNumberByProvince,
} from '#/api/oam/statistic';
import { $t } from '#/locales';

defineOptions({ name: 'StatisticalCurve' });

const CV = 'statistical.curve';

interface TreeItem {
  checkable?: boolean;
  children?: TreeItem[];
  isLeaf?: boolean;
  key: string;
  title: string;
}

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const treeData = ref<TreeItem[]>([]);
const checkedKeys = ref<string[]>([]);
const selectedDate = ref<string>();
const treeLoading = ref(false);
const loading = ref(false);
const siteNameMap = ref<Record<string, string>>({});
const seriesData = ref<StatisticApi.CurvePoint[][]>([]);
/** 图表无曲线时的占位文案 */
const emptyText = ref('请选择电站后点击查询');

/** 单个电站一次请求；后端 10 个电站会超过 60s 网关超时，故按电站拆并发请求 */
const CURVE_CONCURRENCY = 3;

const PALETTE = [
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

const selectedOptions = computed(() =>
  checkedKeys.value.map((key) => ({
    label: siteNameMap.value[key] ?? key,
    value: key,
  })),
);

function updateTreeChildren(
  nodes: TreeItem[],
  key: string,
  children: TreeItem[],
): TreeItem[] {
  return nodes.map((node) =>
    node.key === key
      ? { ...node, children }
      : node.children
        ? {
            ...node,
            children: updateTreeChildren(node.children, key, children),
          }
        : node,
  );
}

const loadTreeData: TreeProps['loadData'] = async (node: any) => {
  const province = String(node.key);
  treeLoading.value = true;
  try {
    const sites = (await getSitesByProvince(province)) ?? [];
    const children: TreeItem[] = sites.map((site) => ({
      isLeaf: true,
      key: site.uuid,
      title: site.name,
    }));
    const map = { ...siteNameMap.value };
    for (const site of sites) {
      map[site.uuid] = site.name;
    }
    siteNameMap.value = map;
    treeData.value = updateTreeChildren(treeData.value, province, children);
  } finally {
    treeLoading.value = false;
  }
};

const handleCheck: TreeProps['onCheck'] = (keys) => {
  const list = (Array.isArray(keys) ? keys : keys.checked).map(String);
  if (list.length > 10) {
    message.warning('最多选择10个电站');
    return;
  }
  checkedKeys.value = list;
};

const handleSelect: TreeProps['onSelect'] = (keys, info) => {
  const node = info.node as unknown as TreeItem;
  if (!node.isLeaf) {
    return;
  }
  const list = (Array.isArray(keys) ? keys : []).map(String);
  const clicked = list[0] ?? node.key;
  if (checkedKeys.value.includes(clicked)) {
    checkedKeys.value = checkedKeys.value.filter((key) => key !== clicked);
    return;
  }
  if (checkedKeys.value.length >= 10) {
    message.warning('最多选择10个电站');
    return;
  }
  checkedKeys.value = [...checkedKeys.value, clicked];
};

const handleSelectChange = (value: any) => {
  const list = (Array.isArray(value) ? value : []).map(String);
  if (list.length > 10) {
    message.warning('最多选择10个电站');
    return;
  }
  checkedKeys.value = list;
};

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function buildChartOption(series: any[], labels: string[]) {
  const isEmpty = series.length === 0;
  const option: any = {
    color: PALETTE,
    grid: { bottom: 40, containLabel: true, left: 8, right: 28, top: 64 },
    legend: {
      icon: 'roundRect',
      itemHeight: 4,
      itemWidth: 16,
      left: 0,
      show: !isEmpty,
      top: 8,
      type: 'scroll',
    },
    series,
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: { color: '#999', fontSize: 11, hideOverlap: true },
      axisLine: { lineStyle: { color: '#d1d1d1' } },
      boundaryGap: false,
      data: labels,
      type: 'category',
    },
    yAxis: {
      axisLabel: { color: '#999' },
      axisLine: { lineStyle: { color: '#d1d1d1', width: 2 }, show: true },
      name: 'kWh',
      nameGap: 14,
      nameTextStyle: { align: 'left', color: '#666' },
      splitLine: { lineStyle: { color: '#f0f0f0' } },
      type: 'value',
    },
  };
  // 无曲线时保留坐标轴，并在图表中央给出明确提示，避免整块空白
  if (isEmpty) {
    option.title = {
      left: 'center',
      text: emptyText.value,
      textStyle: { color: '#999', fontSize: 14, fontWeight: 'normal' },
      top: 'middle',
    };
  }
  return option;
}

async function renderChart() {
  const list = seriesData.value;
  if (list.length === 0) {
    await renderEcharts(buildChartOption([], []));
    return;
  }
  const times = [
    ...new Set(list.flatMap((points) => points.map((point) => point.time))),
  ].sort((a, b) => a - b);
  const labels = times.map((time) => String(time));

  const series = list.map((points, index) => {
    const map = new Map(points.map((point) => [point.time, point.value]));
    return {
      color: PALETTE[index % PALETTE.length],
      data: times.map((time) => map.get(time) ?? null),
      label: {
        color: '#595959',
        formatter: (item: any) =>
          item.dataIndex % 21 === 20 && item.value !== null
            ? Number(item.value).toFixed(2)
            : '',
        fontSize: 11,
        position: 'top' as const,
        show: true,
      },
      name: points[0]?.powerStationName ?? '',
      showSymbol: true,
      symbolSize: 0,
      smooth: false,
      type: 'line' as const,
    };
  });

  await renderEcharts(buildChartOption(series, labels));
}

/**
 * 按电站逐个请求（并发 3），避免一次提交 10 个电站触发网关 60s 超时。
 * 返回按勾选顺序排列的非空曲线，并统计请求失败的电站数。
 */
async function fetchCurveByStation(uuids: string[], date: string) {
  const slots: StatisticApi.CurvePoint[][] = Array.from({
    length: uuids.length,
  });
  const queue = uuids.map((uuid, index) => ({ index, uuid }));
  let failed = 0;

  const worker = async () => {
    for (;;) {
      const task = queue.shift();
      if (!task) {
        return;
      }
      try {
        const groups =
          (await getGenerationCurve({
            date,
            powerStationUuids: [task.uuid],
          })) ?? [];
        const points = groups.find(
          (group) => Array.isArray(group) && group.length > 0,
        );
        if (points) {
          slots[task.index] = [...points].sort((a, b) => a.time - b.time);
        }
      } catch {
        failed += 1;
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CURVE_CONCURRENCY, uuids.length) }, worker),
  );

  return {
    failed,
    groups: slots.filter(
      (group): group is StatisticApi.CurvePoint[] =>
        Array.isArray(group) && group.length > 0,
    ),
  };
}

async function handleQuery() {
  if (checkedKeys.value.length === 0) {
    message.warning('请选择电站');
    return;
  }
  loading.value = true;
  try {
    const uuids = [...new Set(checkedKeys.value)];
    const { failed, groups } = await fetchCurveByStation(
      uuids,
      selectedDate.value || today(),
    );
    // 后端对无发电记录的电站会返回 365 个 0，直接画出来是一条 0 线，按无数据处理
    const withValue = groups.filter((points) =>
      points.some((point) => Number(point.value) !== 0),
    );
    const emptyCount = groups.length - withValue.length;

    if (withValue.length === 0) {
      seriesData.value = [];
      emptyText.value =
        groups.length === 0 && failed > 0
          ? '查询失败，请稍后重试'
          : '未查询到发电数据';
      await renderChart();
      if (groups.length > 0) {
        message.warning('未查询到发电数据');
      }
      return;
    }

    seriesData.value = withValue;
    emptyText.value = '';
    await renderChart();

    const notes: string[] = [];
    if (emptyCount > 0) {
      notes.push(`${emptyCount} 个电站无发电数据`);
    }
    if (failed > 0) {
      notes.push(`${failed} 个电站查询失败`);
    }
    if (notes.length > 0) {
      message.warning(`${notes.join('，')}，其余已展示`);
    }
  } finally {
    loading.value = false;
  }
}

async function handleReset() {
  checkedKeys.value = [];
  selectedDate.value = undefined;
  seriesData.value = [];
  emptyText.value = '请选择电站后点击查询';
  await renderChart();
}

onMounted(async () => {
  try {
    const provinces = (await getStationNumberByProvince()) ?? [];
    treeData.value = provinces
      .filter((item) => item.stationNumber)
      .map((item) => ({
        checkable: false,
        key: item.province,
        title: `${item.province} ${item.stationNumber}`,
      }));
  } catch {
    treeData.value = [];
    emptyText.value = '省份数据加载失败，请刷新重试';
  }
  await renderChart();
});
</script>

<template>
  <Page :title="$t(`${CV}.title`)" content-class="!bg-[#f0f2f5]">
    <Card :bordered="false" :body-style="{ padding: '0' }" class="curve-card">
      <div class="curve-layout">
        <div class="curve-aside">
          <div class="curve-aside__title">{{ $t(`${CV}.station`) }}</div>
          <Select
            :options="selectedOptions"
            :placeholder="$t(`${CV}.stationPlaceholder`)"
            :value="checkedKeys"
            allow-clear
            class="curve-aside__select"
            mode="multiple"
            show-search
            @change="handleSelectChange"
          />
          <Spin :spinning="treeLoading">
            <Tree
              :checked-keys="checkedKeys"
              :height="600"
              :load-data="loadTreeData"
              :tree-data="treeData"
              checkable
              show-line
              @check="handleCheck"
              @select="handleSelect"
            />
          </Spin>
        </div>

        <div class="curve-main">
          <div class="curve-toolbar">
            <span class="curve-toolbar__label">{{ $t(`${CV}.timeLabel`) }}</span>
            <DatePicker
              v-model:value="selectedDate"
              :placeholder="$t(`${CV}.datePlaceholder`)"
              class="curve-toolbar__date"
              value-format="YYYY-MM-DD"
            />
            <Button @click="handleReset">{{ $t(`${CV}.reset`) }}</Button>
            <Button :loading="loading" type="primary" @click="handleQuery">
              {{ $t(`${CV}.query`) }}
            </Button>
          </div>

          <Spin :spinning="loading">
            <div class="curve-chart">
              <EchartsUI ref="chartRef" height="500px" />
            </div>
          </Spin>

          <div class="curve-tips">
            <p>1. {{ $t(`${CV}.tip1`) }}</p>
            <p>2. {{ $t(`${CV}.tip2`) }}</p>
          </div>
        </div>
      </div>
    </Card>
  </Page>
</template>

<style scoped>
.curve-card {
  border-radius: 8px;
}

.curve-layout {
  display: flex;
  align-items: stretch;
  min-height: 640px;
}

.curve-aside {
  flex: 0 0 336px;
  width: 336px;
  padding: 24px;
  border-right: 1px solid #f0f0f0;
}

.curve-aside__title {
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 500;
  color: rgb(0 0 0 / 88%);
}

.curve-aside__select {
  width: 100%;
  min-width: 220px;
  margin-bottom: 16px;
}

.curve-main {
  flex: 1 1 0;
  min-width: 0;
  padding: 24px;
}

.curve-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
}

.curve-toolbar__label {
  color: rgb(0 0 0 / 45%);
}

.curve-toolbar__date {
  width: 180px;
}

.curve-chart {
  margin-top: 20px;
}

.curve-tips {
  margin-top: 16px;
  font-size: 12px;
  color: #999;
}

.curve-tips p {
  margin-bottom: 5px;
}

@media (max-width: 768px) {
  .curve-layout {
    flex-direction: column;
  }

  .curve-aside {
    flex: 1 1 auto;
    width: 100%;
    padding: 16px;
    border-right: none;
    border-bottom: 1px solid #f0f0f0;
  }

  .curve-main {
    padding: 16px;
  }

  .curve-toolbar__date {
    width: 100%;
  }
}
</style>
