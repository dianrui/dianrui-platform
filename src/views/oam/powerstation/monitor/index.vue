<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Empty,
  Input,
  Select,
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

const treeCount = computed(() => {
  let count = 0;
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.isLeaf) {
        count++;
      } else if (node.children) {
        walk(node.children);
      }
    }
  };
  walk(treeData.value);
  return count;
});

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
    label: $t(`${DM}.inverter.pdc`),
    value: `${dev.value?.dcPower?.pdc ?? 0}W`,
  },
  {
    label: $t(`${DM}.inverter.p`),
    value: `${((dev.value?.power?.p ?? 0) * 1000).toFixed(0)}W`,
  },
  {
    label: $t(`${DM}.inverter.q`),
    value: `${dev.value?.power?.q ?? 0}kvar`,
  },
  {
    label: $t(`${DM}.inverter.pf`),
    value: `${dev.value?.powerFactor?.pf ?? 0}`,
  },
  {
    label: $t(`${DM}.inverter.pgf`),
    value: `${dev.value?.frequency?.pgf ?? 0}Hz`,
  },
  {
    label: $t(`${DM}.inverter.tph`),
    value: `${dev.value?.energy?.tph ?? 0}kWh`,
  },
  {
    label: $t(`${DM}.inverter.dph`),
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

async function loadHistory() {
  if (!currentSn.value) {
    return;
  }
  historyLoading.value = true;
  try {
    const points =
      (await getHistoryDev({
        deviceParameterEnum: historyParam.value,
        endTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        sn: currentSn.value,
        startTime: dayjs()
          .subtract(1, 'day')
          .format('YYYY-MM-DD HH:mm:ss'),
      })) ?? [];
    renderHistoryChart({
      grid: { bottom: 40, containLabel: true, left: 10, right: 20, top: 30 },
      series: [
        {
          areaStyle: { opacity: 0.1 },
          data: points.map((p) => p.value),
          name:
            historyParamOptions.find((o) => o.value === historyParam.value)
              ?.label ?? '',
          smooth: true,
          type: 'line',
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: {
        axisLabel: { rotate: 35 },
        data: points.map((p) => p.time.slice(5, 16)),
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
    province.children!.push({
      children: inverters.map((d) => {
        leaves.push({ sn: d.sn, stationUuid: station.uuid });
        return {
          isLeaf: true,
          key: d.sn,
          sn: d.sn,
          title: d.name,
        };
      }),
      key: `st-${station.uuid}`,
      selectable: false,
      title: station.name,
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
  <Page :title="$t('menu.PowerStation.RealTimeMonitoring')">
    <div
      class="grid gap-3 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]"
    >
      <!-- 设备选择 -->
      <section
        class="bg-card flex min-h-[560px] flex-col rounded-md p-4"
      >
        <div class="mb-2 flex items-center justify-between">
          <div class="text-base font-semibold">
            {{ $t('monitor.list.selectDevice') }}
          </div>
          <span class="text-muted-foreground text-xs">
            {{ treeCount }} 台设备
          </span>
        </div>
        <Input
          v-model:value="keyword"
          :placeholder="$t('monitor.list.searchPlaceholder')"
          allow-clear
          class="mb-3"
        >
          <template #prefix>
            <IconifyIcon class="text-muted-foreground" icon="lucide:search" />
          </template>
        </Input>
        <div class="min-h-0 flex-1 overflow-auto rounded border border-border/60 p-2">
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
                class="inline-flex items-center gap-1.5"
                :class="
                  dataRef?.isLeaf
                    ? dataRef.key === currentSn
                      ? 'font-medium text-emerald-600'
                      : ''
                    : 'font-medium'
                "
              >
                <IconifyIcon
                  v-if="dataRef?.isLeaf"
                  class="text-emerald-500"
                  icon="lucide:map-pin"
                />
                {{ title }}
              </span>
            </template>
          </Tree>
        </div>
        <div class="mt-2 flex justify-between text-[11px] text-muted-foreground">
          <span>按省份 / 电站 / 逆变器分组</span>
          <span>共 {{ treeCount }} 台逆变器</span>
        </div>
      </section>

      <!-- 设备详情 -->
      <section class="bg-card flex flex-col rounded-md p-4">
        <template v-if="info">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xl font-semibold">{{ info.name }}</span>
              <Tag :color="deviceStatus.color">{{ deviceStatus.label }}</Tag>
              <span class="text-muted-foreground text-xs">
                {{ info.powerStationName }}
              </span>
            </div>
            <Button :loading="loading" size="small" @click="handleRefresh">
              <IconifyIcon class="mr-1" icon="lucide:refresh-cw" />
              {{ $t('monitor.list.refresh') }}
            </Button>
          </div>

          <div
            class="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 border-b border-border pb-3 text-sm sm:grid-cols-2"
          >
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.header.sn`) }}
              </span>
              <span class="truncate">{{ info.sn }}</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.header.model`) }}
              </span>
              <span class="truncate">{{ info.model }}</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.header.value`) }}
              </span>
              <span>{{ info.value ?? 0 }}W</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.header.effective`) }}
              </span>
              <span>{{ info.effective ?? 0 }}</span>
            </div>
          </div>

          <Tabs v-model:active-key="activeTab" class="mt-2">
            <TabPane key="real" :tab="$t(`${DM}.tabs.real`)">
              <div class="grid grid-cols-3 gap-2">
                <div class="rounded bg-slate-50 px-3 py-2 text-center">
                  <div class="text-muted-foreground text-[11px]">
                    {{ $t(`${DM}.inverter.tf`) }}
                  </div>
                  <div class="mt-1 text-base font-semibold text-blue-600">
                    {{ dev?.tf ?? 0 }}%
                  </div>
                </div>
                <div class="rounded bg-slate-50 px-3 py-2 text-center">
                  <div class="text-muted-foreground text-[11px]">
                    {{ $t(`${DM}.inverter.tcin`) }}
                  </div>
                  <div class="mt-1 text-base font-semibold text-blue-600">
                    {{ dev?.temp?.tcin ?? '-' }}°C
                  </div>
                </div>
                <div class="rounded bg-slate-50 px-3 py-2 text-center">
                  <div class="text-muted-foreground text-[11px]">
                    {{ $t(`${DM}.inverter.inverterStatus`) }}
                  </div>
                  <div class="mt-1 text-base font-semibold text-blue-600">
                    {{
                      $t(
                        `${DM}.enum.inverterStatus.${dev?.status?.inverterStatus ?? 'standby'}`,
                      )
                    }}
                  </div>
                </div>
              </div>

              <div
                class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start"
              >
                <div class="min-w-0 xl:col-span-4">
                  <div class="mb-1 text-sm font-medium">
                    {{ $t(`${DM}.inverter.dc`) }}
                  </div>
                  <Table
                    :columns="dcColumns"
                    :data-source="dcRows"
                    :loading="loading"
                    :pagination="false"
                    :scroll="{ y: 388 }"
                    row-key="key"
                    size="small"
                  />
                </div>

                <div class="min-w-0 xl:col-span-4">
                  <div class="mb-1 text-sm font-medium">
                    {{ $t(`${DM}.tabs.real`) }}
                  </div>
                  <div class="space-y-1.5 rounded border border-border/60 p-2">
                    <div
                      v-for="item in statsList"
                      :key="item.label"
                      class="flex items-center justify-between gap-2 border-b border-dashed border-border/60 pb-1 text-[11px] last:border-none last:pb-0"
                    >
                      <span class="text-muted-foreground">{{ item.label }}</span>
                      <span class="whitespace-nowrap font-medium">
                        {{ item.value }}
                      </span>
                    </div>
                  </div>
                </div>

                <div class="min-w-0 xl:col-span-4">
                  <div class="mb-1 text-sm font-medium">
                    {{ $t(`${DM}.inverter.ac`) }}
                  </div>
                  <Table
                    :columns="acColumns"
                    :data-source="acRows"
                    :loading="loading"
                    :pagination="false"
                    row-key="key"
                    size="small"
                  />
                </div>
              </div>
            </TabPane>

            <TabPane key="history" :tab="$t(`${DM}.tabs.history`)">
              <div class="mb-2 flex flex-wrap items-center gap-2">
                <Select
                  v-model:value="historyParam"
                  :options="historyParamOptions"
                  class="w-48"
                  size="small"
                />
                <Button
                  :loading="historyLoading"
                  size="small"
                  type="primary"
                  @click="loadHistory"
                >
                  查询
                </Button>
                <span class="text-muted-foreground text-xs">
                  近 24 小时
                </span>
              </div>
              <EchartsUI ref="historyChartRef" height="300px" />
            </TabPane>
          </Tabs>
        </template>
        <Empty v-else :description="$t('monitor.list.noDevice')" />
      </section>
    </div>
  </Page>
</template>
