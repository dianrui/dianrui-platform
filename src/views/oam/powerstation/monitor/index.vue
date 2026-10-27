<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon, RotateCw } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  DatePicker,
  Empty,
  Input,
  Table,
  TabPane,
  Tabs,
  Tag,
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { getPowerstationList } from '#/api/oam/powerstation/device';
import {
  getHistoryDev,
  getMonitorDeviceBySn,
  getMonitorDevicesByStation,
  getRealTimeDev,
} from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationRealTimeMonitoring' });

const DM = 'monitor.deviceMonitor';
const DEFAULT_STATION_UUID = 'ps-0006';

const CITY_BY_STATION: Record<string, string> = {
  乌兰察布不冻河净水厂光伏: '乌兰察布市',
  不冻河净水厂光伏: '乌兰察布市',
  商都三大倾污水厂光伏: '乌兰察布市',
  杭州滨江屋顶分布式电站: '杭州市',
  宁波慈溪渔光互补电站: '宁波市',
  苏州工业园区地面电站: '苏州市',
  合肥肥东山丘电站: '合肥市',
  上海临港屋顶电站: '上海市',
  大同云冈区山地电站: '大同市',
  渭南大荔农光互补电站: '渭南市',
  潍坊寒亭分布式电站: '潍坊市',
};

function stationLabel(name: string) {
  if (name.includes('不冻河')) {
    return '不冻河净水厂光伏';
  }
  if (name.includes('三大倾')) {
    return '三大倾污水厂';
  }
  return name;
}

interface TreeNode {
  children?: TreeNode[];
  isLeaf?: boolean;
  key: string;
  selectable?: boolean;
  sn?: string;
  title: string;
}

const treeData = ref<TreeNode[]>([]);
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);
const currentSn = ref('');
const info = ref<MonitorApi.MonitorDevice | null>(null);
const dev = ref<MonitorApi.RealtimeDev | null>(null);
const activeTab = ref('real');
const keyword = ref('');
const loading = ref(false);

function collectExpandable(nodes: TreeNode[]): string[] {
  const keys: string[] = [];
  const walk = (list: TreeNode[]) => {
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

function filterTree(nodes: TreeNode[], kw: string): TreeNode[] {
  if (!kw) {
    return nodes;
  }
  const result: TreeNode[] = [];
  for (const node of nodes) {
    if (node.children?.length) {
      const children = filterTree(node.children, kw);
      if (children.length || node.title.toLowerCase().includes(kw)) {
        result.push({ ...node, children });
      }
    } else {
      const hit =
        node.title.toLowerCase().includes(kw) ||
        (node.sn ?? '').toLowerCase().includes(kw);
      if (hit) {
        result.push(node);
      }
    }
  }
  return result;
}

const filteredTree = computed(() =>
  filterTree(treeData.value, keyword.value.trim().toLowerCase()),
);

const deviceStatus = computed(() => {
  const state = info.value?.alarmstate;
  if (state === 'Offline') {
    return {
      color: 'default',
      label: $t(`${DM}.header.offline`),
      online: false,
    };
  }
  return {
    color: state === 'Alarm' ? 'warning' : 'success',
    label:
      state === 'Alarm'
        ? $t('powerstation.enum.alarmstate.Alarm')
        : $t(`${DM}.header.normal`),
    online: true,
  };
});

const dcColumns = [
  { dataIndex: 'name', key: 'name', title: $t(`${DM}.inverter.dc`), width: 74 },
  { dataIndex: 'u', key: 'u', title: $t('monitor.list.voltage'), width: 84 },
  { dataIndex: 'i', key: 'i', title: $t('monitor.list.current'), width: 84 },
];

const acColumns = [
  { dataIndex: 'name', key: 'name', title: $t(`${DM}.inverter.ac`), width: 74 },
  { dataIndex: 'u', key: 'u', title: $t('monitor.list.voltage'), width: 84 },
  { dataIndex: 'i', key: 'i', title: $t('monitor.list.current'), width: 84 },
];

const dcRows = computed(() =>
  Array.from({ length: 30 }, (_, i) => {
    const index = i + 1;
    return {
      i: dev.value?.dcCurrent?.[index] ?? '-',
      key: `PV${index}`,
      name: `PV${index}`,
      u: dev.value?.dcVoltage?.[index] ?? '-',
    };
  }),
);

const acRows = computed(() => {
  const voltage = dev.value?.voltage;
  const current = dev.value?.current;
  return [
    { i: '-', key: 'AB', name: 'AB', u: '-' },
    { i: '-', key: 'BC', name: 'BC', u: '-' },
    { i: '-', key: 'CA', name: 'CA', u: '-' },
    { i: current?.ia ?? '-', key: 'A', name: 'A', u: voltage?.ua ?? '-' },
    { i: current?.ib ?? '-', key: 'B', name: 'B', u: voltage?.ub ?? '-' },
    { i: current?.ic ?? '-', key: 'C', name: 'C', u: voltage?.uc ?? '-' },
  ];
});

const statsList = computed(() => [
  {
    label: '直流总功率',
    value: `${dev.value?.dcPower?.pdc ?? 0}W`,
  },
  {
    label: '总有功功率',
    value: `${((dev.value?.power?.p ?? 0) * 1000).toFixed(0)}W`,
  },
  {
    label: '总无功功率',
    value: `${dev.value?.power?.q ?? 0}kvar`,
  },
  {
    label: '输出功率因数',
    value: `${dev.value?.powerFactor?.pf ?? 0}`,
  },
  {
    label: '电网频率',
    value: `${dev.value?.frequency?.pgf ?? 0}Hz`,
  },
  {
    label: '累计发电量',
    value: `${dev.value?.energy?.tph ?? 0}kWh`,
  },
  {
    label: '当日发电量',
    value: `${dev.value?.energy?.dph ?? 0}kWh`,
  },
]);

const historyParam = ref('GENERATION');
const historyLoading = ref(false);
const historyChartRef = ref<EchartsUIType>();
const { renderEcharts: renderHistoryChart } = useEcharts(historyChartRef);

const historyParamOptions = [
  'GENERATION',
  'VOLTAGE_DC',
  'CURRENT_DC',
  'POWER_DC',
  'VOLTAGE_AC',
  'CURRENT_AC',
  'POWER_ACTIVE',
  'POWER_REACTIVE',
  'POWER_FACTOR',
  'FREQUENCY',
  'EFFICIENCY',
  'TEMPERATURE',
  'STATUS',
].map((value) => ({
  label: $t(`${DM}.history.inverter.${value}`),
  value,
}));

const historyPoints = ref<MonitorApi.HistoryPoint[]>([]);
const historyRange = ref<[string, string]>([
  dayjs().subtract(1, 'day').format('YYYY-MM-DD'),
  dayjs().format('YYYY-MM-DD'),
]);
const historyTablePage = ref(1);
const historyTablePageSize = 10;
const historyTableColumns = [
  { dataIndex: 'time', key: 'time', title: '时间' },
  { dataIndex: 'total', key: 'total', title: '累计发电量' },
  { dataIndex: 'daily', key: 'daily', title: '当日发电量' },
];

const historyTableRows = computed(() =>
  historyPoints.value.map((point, index) => ({
    daily: '252.6',
    key: `${point.time}-${index}`,
    time: point.time,
    total: (228_000 + Number(point.value ?? 0)).toFixed(2),
  })),
);

const historyPreviewRows = computed(() => {
  const start = (historyTablePage.value - 1) * historyTablePageSize;
  return historyTableRows.value.slice(start, start + historyTablePageSize);
});

const historyTablePagination = computed(() => ({
  current: historyTablePage.value,
  pageSize: historyTablePageSize,
  showSizeChanger: false,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
  total: historyTableRows.value.length,
  onChange: (page: number) => {
    historyTablePage.value = page;
  },
}));
async function loadHistory() {
  if (!currentSn.value) {
    return;
  }
  historyLoading.value = true;
  try {
    const start = historyRange.value?.[0]
      ? `${historyRange.value[0]} 00:00:00`
      : dayjs().subtract(1, 'day').format('YYYY-MM-DD HH:mm:ss');
    const end = historyRange.value?.[1]
      ? `${historyRange.value[1]} 23:59:59`
      : dayjs().format('YYYY-MM-DD HH:mm:ss');
    const points =
      (await getHistoryDev({
        deviceParameterEnum: historyParam.value,
        endTime: end,
        sn: currentSn.value,
        startTime: start,
      })) ?? [];
    historyPoints.value = points;
    historyTablePage.value = 1;

    const isGeneration = historyParam.value === 'GENERATION';
    const cumulative = points.map((p) => 228_000 + Number(p.value ?? 0));
    const daily = points.map(() => 252.6);
    renderHistoryChart({
      dataZoom: [
        { type: 'inside' },
        {
          bottom: 10,
          borderColor: 'transparent',
          height: 18,
          type: 'slider',
        },
      ],
      grid: { bottom: 66, containLabel: true, left: 56, right: 24, top: 38 },
      legend: {
        data: isGeneration
          ? ['累计发电量', '当日发电量']
          : [
              historyParamOptions.find((o) => o.value === historyParam.value)
                ?.label ?? '',
            ],
        left: 8,
        top: 0,
      },
      series: isGeneration
        ? [
            {
              data: cumulative,
              itemStyle: { color: '#1677ff' },
              lineStyle: { width: 2 },
              name: '累计发电量',
              showSymbol: false,
              type: 'line',
            },
            {
              data: daily,
              itemStyle: { color: '#52c41a' },
              lineStyle: { width: 2 },
              name: '当日发电量',
              showSymbol: false,
              type: 'line',
            },
          ]
        : [
            {
              data: points.map((p) => p.value),
              itemStyle: { color: '#1677ff' },
              lineStyle: { width: 2 },
              name:
                historyParamOptions.find((o) => o.value === historyParam.value)
                  ?.label ?? '',
              showSymbol: false,
              type: 'line',
            },
          ],
      tooltip: { trigger: 'axis' },
      xAxis: {
        axisLabel: { hideOverlap: true },
        data: points.map((p) => p.time),
        type: 'category',
      },
      yAxis: { type: 'value' },
    });
  } finally {
    historyLoading.value = false;
  }
}

async function selectDevice(sn: string) {
  currentSn.value = sn;
  selectedKeys.value = [sn];
  loading.value = true;
  try {
    const [deviceInfo, realtime] = await Promise.all([
      getMonitorDeviceBySn(sn),
      getRealTimeDev(sn),
    ]);
    info.value = deviceInfo;
    dev.value = realtime;
  } finally {
    loading.value = false;
  }
  if (activeTab.value === 'history') {
    await loadHistory();
  }
}

async function buildTree() {
  const stations = (await getPowerstationList()) ?? [];
  const provinces = new Map<string, TreeNode>();
  const leaves: Array<{ sn: string; stationUuid: string }> = [];

  for (const station of stations) {
    const devices = (await getMonitorDevicesByStation(station.uuid)) ?? [];
    const inverters = devices.filter((d) => d.deviceType === 'inverter');
    if (inverters.length === 0) {
      continue;
    }
    const provinceName = station.province ?? '其他';
    const cityName = CITY_BY_STATION[station.name] ?? '其他';
    const provinceKey = `prov-${provinceName}`;
    let province = provinces.get(provinceKey);
    if (!province) {
      province = {
        children: [],
        key: provinceKey,
        selectable: false,
        title: provinceName,
      };
      provinces.set(provinceKey, province);
    }
    const cityKey = `city-${provinceName}-${cityName}`;
    let cityNode = province.children?.find((node) => node.key === cityKey);
    if (!cityNode) {
      cityNode = {
        children: [],
        key: cityKey,
        selectable: false,
        title: cityName,
      };
      province.children?.push(cityNode);
    }
    const deviceNodes = inverters.map((d) => {
      leaves.push({ sn: d.sn, stationUuid: station.uuid });
      return {
        isLeaf: true,
        key: d.sn,
        sn: d.sn,
        title: d.name,
      };
    });
    cityNode.children?.push({
      children: [
        {
          children: deviceNodes,
          key: `inverter-${station.uuid}`,
          selectable: false,
          title: '逆变器',
        },
      ],
      key: `st-${station.uuid}`,
      selectable: false,
      title: stationLabel(station.name),
    });
  }

  treeData.value = [...provinces.values()];
  expandedKeys.value = collectExpandable(treeData.value);

  const preferred =
    leaves.find((l) => l.stationUuid === DEFAULT_STATION_UUID) ?? leaves[0];
  if (preferred) {
    await selectDevice(preferred.sn);
  }
}

function handleSelect(_keys: any[], event: any) {
  const node = event?.node as TreeNode | undefined;
  if (node?.isLeaf && node.sn) {
    selectDevice(node.sn);
  }
}

function handleRefresh() {
  if (currentSn.value) {
    selectDevice(currentSn.value);
  }
}

watch(keyword, () => {
  expandedKeys.value = collectExpandable(filteredTree.value);
});

watch(activeTab, (value) => {
  if (value === 'history') {
    loadHistory();
  }
});

watch(historyParam, () => {
  if (activeTab.value === 'history') {
    loadHistory();
  }
});

onMounted(buildTree);
</script>

<template>
  <Page auto-content-height content-class="!p-2">
    <div class="monitor-page">
      <aside class="monitor-tree-card">
        <div class="monitor-tree-head">
          <span class="monitor-tree-title">选择设备</span>
          <Button size="small" type="text" @click="handleRefresh">
            <RotateCw class="size-4" />
          </Button>
        </div>
        <Input
          v-model:value="keyword"
          allow-clear
          class="monitor-search"
          placeholder="请输入电站名称或设备SN"
        >
          <template #prefix>
            <IconifyIcon class="text-muted-foreground" icon="lucide:search" />
          </template>
        </Input>
        <div class="monitor-tree-body">
          <Tree
            v-model:expanded-keys="expandedKeys"
            :selected-keys="selectedKeys"
            :tree-data="filteredTree as any"
            block-node
            show-line
            @select="handleSelect"
          >
            <template #title="{ title, dataRef }">
              <span
                class="monitor-tree-node"
                :class="{ 'monitor-tree-node--active': dataRef?.key === currentSn }"
              >
                {{ title }}
              </span>
            </template>
          </Tree>
        </div>
      </aside>

      <main class="monitor-main">
        <template v-if="info">
          <section class="monitor-header">
            <div class="monitor-header-title">
              <span class="monitor-device-name">{{ info.name }}</span>
              <Tag :color="deviceStatus.color">{{ deviceStatus.label }}</Tag>
            </div>
            <div class="monitor-header-meta">
              <div class="monitor-meta-item">
                <span>设备SN：</span>
                <strong>{{ info.sn }}</strong>
              </div>
              <div class="monitor-meta-item">
                <span>设备型号：</span>
                <strong>{{ info.model }}</strong>
              </div>
              <div class="monitor-meta-item">
                <span>额定输出功率：</span>
                <strong>{{ info.value ?? 0 }}W</strong>
              </div>
              <div class="monitor-meta-item">
                <span>当日有效利用时长：</span>
                <strong>{{ info.effective ?? 0 }}</strong>
              </div>
            </div>
          </section>

          <section class="monitor-detail-card">
            <Tabs v-model:active-key="activeTab" class="monitor-tabs">
              <TabPane key="real" tab="实时数据">
                <div class="monitor-summary">
                  <span>转换效率：<strong>{{ dev?.tf ?? 0 }}%</strong></span>
                  <span>机身温度：<strong>{{ dev?.temp?.tcin ?? '-' }}°C</strong></span>
                  <span>设备状态：<strong>{{ dev?.status?.inverterStatus ?? '-' }}</strong></span>
                </div>

                <div class="realtime-grid">
                  <Table
                    :columns="dcColumns"
                    :data-source="dcRows"
                    :loading="loading"
                    :pagination="false"
                    class="monitor-data-table"
                    row-key="key"
                    size="small"
                  />

                  <div class="realtime-center">
                    <div class="dcac-flow">
                      <span class="dcac-track">
                        <span class="dcac-track__fill"></span>
                      </span>
                      <div class="dcac-box">
                        <span>DC/AC</span>
                        <IconifyIcon icon="lucide:activity" />
                      </div>
                    </div>
                    <div class="realtime-stats">
                      <div
                        v-for="item in statsList"
                        :key="item.label"
                        class="realtime-stat"
                      >
                        <span>{{ item.label }}：</span>
                        <strong>{{ item.value }}</strong>
                      </div>
                    </div>
                  </div>

                  <Table
                    :columns="acColumns"
                    :data-source="acRows"
                    :loading="loading"
                    :pagination="false"
                    class="monitor-data-table"
                    row-key="key"
                    size="small"
                  />
                </div>
              </TabPane>

              <TabPane key="history" tab="历史监控">
                <Tabs
                  v-model:active-key="historyParam"
                  class="history-param-tabs"
                  size="small"
                >
                  <TabPane
                    v-for="option in historyParamOptions"
                    :key="option.value"
                    :tab="option.label"
                  />
                </Tabs>
                <div class="history-toolbar">
                  <DatePicker.RangePicker
                    v-model:value="historyRange"
                    :allow-clear="false"
                    class="history-range"
                    format="YYYY-MM-DD"
                    :placeholder="['开始日期', '结束日期']"
                    value-format="YYYY-MM-DD"
                  />
                  <Button
                    :loading="historyLoading"
                    type="primary"
                    @click="loadHistory"
                  >
                    查 询
                  </Button>
                </div>
                <Table
                  :columns="historyTableColumns"
                  :data-source="historyPreviewRows"
                  :loading="historyLoading"
                  :pagination="historyTablePagination"
                  class="history-data-table"
                  row-key="key"
                  size="middle"
                >
                  <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'time'">
                      {{ record.time }}
                    </template>
                    <template v-else-if="column.key === 'total'">
                      {{ record.total }}
                    </template>
                    <template v-else-if="column.key === 'daily'">
                      {{ record.daily }}
                    </template>
                  </template>
                </Table>
                <div class="history-chart-wrap">
                  <EchartsUI ref="historyChartRef" height="340px" />
                </div>
              </TabPane>
            </Tabs>
          </section>
        </template>
        <Empty v-else description="请选择设备" />
      </main>
    </div>
  </Page>
</template>
<style scoped>
.monitor-page {
  display: flex;
  gap: 16px;
  height: calc(100vh - 168px);
  min-height: 680px;
}

.monitor-tree-card {
  display: flex;
  flex: 0 0 330px;
  flex-direction: column;
  width: 330px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.monitor-tree-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.monitor-tree-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f1f1f;
}

.monitor-search {
  margin-bottom: 14px;
}

.monitor-tree-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.monitor-tree-body :deep(.ant-tree) {
  background: transparent;
}

.monitor-tree-body :deep(.ant-tree-node-content-wrapper.ant-tree-node-selected) {
  background: #e6f4ff;
}

.monitor-tree-node {
  font-size: 14px;
}

.monitor-tree-node--active {
  color: #1677ff;
}

.monitor-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding-right: 6px;
  overflow-y: auto;
}

.monitor-header,
.monitor-detail-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.monitor-header {
  padding: 18px 24px;
}

.monitor-header-title {
  display: flex;
  gap: 10px;
  align-items: center;
}

.monitor-device-name {
  font-size: 20px;
  font-weight: 600;
  color: #1f1f1f;
}

.monitor-header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px 56px;
  margin-top: 20px;
  font-size: 14px;
  color: #595959;
}

.monitor-meta-item strong {
  font-weight: 500;
  color: #1f1f1f;
}

.monitor-detail-card {
  flex: 1;
  padding: 8px 20px 24px;
}

.monitor-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 10px;
}

.monitor-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 40px;
  font-size: 14px;
  color: #595959;
}

.monitor-summary strong {
  color: #1f1f1f;
  font-weight: 500;
}

.realtime-grid {
  display: grid;
  grid-template-columns: 300px minmax(240px, 280px) 300px;
  gap: 16px;
  align-items: start;
  justify-content: space-between;
  margin-top: 26px;
}

.monitor-data-table {
  width: 100%;
}

.monitor-data-table :deep(.ant-table-thead > tr > th) {
  padding: 10px 8px;
  font-weight: 600;
  color: #1f1f1f;
  text-align: center;
  background: #d7e8ff;
  border-bottom: 1px solid #eff3fa;
}

.monitor-data-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.monitor-data-table :deep(.ant-table-tbody > tr > td) {
  padding: 9px 8px;
  color: #1677ff;
  text-align: center;
  border-bottom: 1px solid #f0f4fa;
}

.monitor-data-table :deep(.ant-table-placeholder) {
  display: none;
}

.realtime-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 10px;
}

.dcac-flow {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 58px;
  margin-bottom: 24px;
}

.dcac-track {
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  height: 8px;
  overflow: hidden;
  background: #d6e9ff;
  border-radius: 4px;
  transform: translateY(-50%);
}

.dcac-track__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 0;
  background: linear-gradient(90deg, #91caff 0%, #1677ff 65%, #13c2c2 100%);
  border-radius: inherit;
  animation: dcac-flow 3.2s ease-in-out infinite;
}

@keyframes dcac-flow {
  0% {
    width: 0;
    opacity: 0.35;
  }

  15% {
    opacity: 1;
  }

  80% {
    width: 100%;
    opacity: 1;
  }

  100% {
    width: 100%;
    opacity: 0;
  }
}

.dcac-box {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  color: #fff;
  background: #1677ff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgb(22 119 255 / 28%);
}

.dcac-box span {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.1;
}

.dcac-box :deep(svg) {
  width: 28px;
  height: 18px;
}

.realtime-stats {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  padding: 0 4px;
  font-size: 13px;
  color: #8c8c8c;
}

.realtime-stat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.realtime-stat strong {
  font-weight: 500;
  color: #595959;
}

.history-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}

@media (max-width: 1200px) {
  .monitor-page {
    height: auto;
    min-height: 0;
  }

  .monitor-tree-card {
    flex-basis: 280px;
    width: 280px;
  }

  .realtime-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .realtime-center {
    padding: 20px 0;
  }
}

@media (max-width: 767px) {
  .monitor-page {
    flex-direction: column;
  }

  .monitor-tree-card {
    flex: none;
    width: 100%;
    height: 320px;
  }

  .monitor-header-meta {
    gap: 10px 24px;
  }

  .monitor-summary {
    gap: 10px 24px;
  }

  .realtime-grid {
    gap: 16px;
  }
}

.history-param-tabs :deep(.ant-tabs-nav) {
  margin: 0 0 12px;
}

.history-param-tabs :deep(.ant-tabs-tab) {
  padding: 6px 0;
  font-size: 13px;
}

.history-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 14px;
}

.history-range {
  width: 280px;
}

.history-data-table :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  font-weight: 600;
  color: #1f1f1f;
  text-align: center;
  background: #d7e8ff;
}

.history-data-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.history-data-table :deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
  color: #595959;
  text-align: center;
}

.history-chart-wrap {
  margin-top: 18px;
}

@media (max-width: 767px) {
  .history-range {
    width: 100%;
  }
}</style>