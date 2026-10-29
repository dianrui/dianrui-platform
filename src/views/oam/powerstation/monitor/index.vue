<script lang="ts" setup>
import type {
  MonitorApi,
  StationDeviceLeaf,
  StationTreeNode,
} from '#/api/oam/powerstation/monitor';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { RotateCw, Search } from '@vben/icons';

import { useMediaQuery } from '@vueuse/core';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Empty,
  Input,
  TabPane,
  Tabs,
  Tag,
  Tree,
} from 'ant-design-vue';

import {
  getMonitorDeviceBySn,
  getPowerStationDeviceTree,
  getSiteTreeDeviceList,
} from '#/api/oam/powerstation/monitor';

import GaugeRealtime from './modules/gauge-realtime.vue';
import InverterRealtime from './modules/inverter-realtime.vue';
import HistoryPanel from './modules/history.vue';
import { deviceHeaderStatus } from './modules/constants';

defineOptions({ name: 'PowerStationRealTimeMonitoring' });

interface TreeItem {
  children?: TreeItem[];
  device?: StationDeviceLeaf;
  isLeaf?: boolean;
  key: string;
  selectable?: boolean;
  sn?: string;
  stationUuid?: string;
  title: string;
  typeName?: string;
  uuid?: string;
}

const treeData = ref<TreeItem[]>([]);
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);
const keyword = ref('');
const treeLoading = ref(false);
const currentLeaf = ref<null | StationDeviceLeaf>(null);
/** 设备头部信息（原站单独请求 getDeviceBySn，设备树里没有型号/额定功率） */
const deviceInfo = ref<MonitorApi.MonitorDevice | null>(null);
const activeTab = ref('real');
const isMobile = useMediaQuery('(max-width: 767px)');
const isCompact = useMediaQuery('(max-width: 1399px)');

const descColumns = computed(() => {
  if (isMobile.value) {
    return 1;
  }
  return isCompact.value ? 2 : 4;
});

const groupCache = new Map<string, TreeItem[]>();

const deviceType = computed<'gauge' | 'inverter'>(() =>
  currentLeaf.value?.typeName === '逆变器' ? 'inverter' : 'gauge',
);

const supportsHistory = computed(() =>
  ['计量表', '逆变器'].includes(currentLeaf.value?.typeName ?? ''),
);

const status = computed(() =>
  deviceHeaderStatus(
    deviceInfo.value?.alarmstate ?? currentLeaf.value?.alarmState,
  ),
);

const deviceName = computed(
  () => deviceInfo.value?.name || currentLeaf.value?.regionname || '',
);

const deviceModel = computed(() => {
  const model = deviceInfo.value?.model;
  return model === null || model === undefined || model === ''
    ? '-'
    : String(model);
});

/** 额定输出功率：后端返回 value（数字或字符串），原站直接拼 W */
const ratedPower = computed(() => {
  const value = deviceInfo.value?.value;
  return value === null || value === undefined || value === ''
    ? '-'
    : `${value}W`;
});

/** 当日有效利用时长 */
const effectiveHours = computed(() => {
  const value = deviceInfo.value?.effective;
  return value === null || value === undefined ? '-' : String(value);
});

function mapTree(nodes: StationTreeNode[], level = 0): TreeItem[] {
  return nodes.map((node) => {
    const isStation = level === 2;
    return {
      children: node.children ? mapTree(node.children, level + 1) : undefined,
      isLeaf: false,
      key: isStation ? `st:${node.uuid}` : `${level}:${node.uuid}`,
      stationUuid: isStation ? node.uuid : undefined,
      title: node.regionname,
      uuid: node.uuid,
    };
  });
}

async function loadStationDevices(uuid: string) {
  const cached = groupCache.get(uuid);
  if (cached) {
    return cached;
  }
  const groups = (await getSiteTreeDeviceList(uuid)) ?? [];
  const items = groups.map<TreeItem>((group) => ({
    children: group.children.map<TreeItem>((leaf) => ({
      device: leaf,
      isLeaf: true,
      key: `d:${leaf.sn}`,
      sn: leaf.sn,
      title: leaf.regionname,
      typeName: leaf.typeName,
    })),
    isLeaf: false,
    key: `g:${group.uuid}`,
    title: group.regionname,
  }));
  groupCache.set(uuid, items);
  return items;
}

function findNode(nodes: TreeItem[], key: string): null | TreeItem {
  for (const node of nodes) {
    if (node.key === key) {
      return node;
    }
    const hit = node.children ? findNode(node.children, key) : null;
    if (hit) {
      return hit;
    }
  }
  return null;
}

/** 返回从根到目标节点的 key 路径，用于展开选中设备所在分支 */
function findPath(nodes: TreeItem[], key: string, trail: string[] = []): string[] {
  for (const node of nodes) {
    const next = [...trail, node.key];
    if (node.key === key) {
      return next;
    }
    if (node.children) {
      const hit = findPath(node.children, key, next);
      if (hit.length > 0) {
        return hit;
      }
    }
  }
  return [];
}

function collectExpandable(nodes: TreeItem[], depth = 2): string[] {
  const keys: string[] = [];
  for (const node of nodes) {
    if (depth > 0 && node.children?.length) {
      keys.push(node.key, ...collectExpandable(node.children, depth - 1));
    }
  }
  return keys;
}

let infoSeq = 0;

/** 拉取设备头部信息：型号、额定输出功率、当日有效利用时长都在这里 */
async function loadDeviceInfo(sn: string) {
  const seq = ++infoSeq;
  deviceInfo.value = null;
  try {
    const info = await getMonitorDeviceBySn(sn);
    if (seq === infoSeq) {
      deviceInfo.value = info ?? null;
    }
  } catch {
    // 头部信息失败不影响实时数据展示，字段回落为 '-'
    if (seq === infoSeq) {
      deviceInfo.value = null;
    }
  }
}

function selectLeaf(leaf: StationDeviceLeaf) {
  const changed = currentLeaf.value?.sn !== leaf.sn;
  currentLeaf.value = leaf;
  selectedKeys.value = [`d:${leaf.sn}`];
  if (changed) {
    loadDeviceInfo(leaf.sn);
  }
  if (changed || !['计量表', '逆变器'].includes(leaf.typeName)) {
    activeTab.value = 'real';
  }
}

async function onLoadData(treeNode: any) {
  const dataRef: TreeItem | undefined = treeNode?.dataRef ?? treeNode;
  const uuid = dataRef?.stationUuid;
  if (!uuid || dataRef?.children?.length) {
    return;
  }
  const children = await loadStationDevices(uuid);
  dataRef.children = children;
  treeData.value = [...treeData.value];
}

async function loadTree(query: string) {
  treeLoading.value = true;
  try {
    const tree = (await getPowerStationDeviceTree({ areaLevel: 2, query })) ?? [];
    treeData.value = mapTree(tree);
    return treeData.value;
  } finally {
    treeLoading.value = false;
  }
}

async function selectFirstDevice() {
  const province = treeData.value[0];
  const city = province?.children?.[0];
  const station = city?.children?.[0];
  if (!province || !city || !station?.stationUuid) {
    return;
  }
  const groups = await loadStationDevices(station.stationUuid);
  station.children = groups;
  treeData.value = [...treeData.value];
  expandedKeys.value = [province.key, city.key, station.key, groups[0]?.key ?? '']
    .filter(Boolean);
  const leaf = groups[0]?.children?.[0]?.device;
  if (leaf) {
    selectLeaf(leaf);
  }
}

async function restoreSelection(leaf: StationDeviceLeaf) {
  const stationUuid = leaf.path?.split('/')[0] ?? '';
  const groups = stationUuid ? await loadStationDevices(stationUuid) : [];
  const node = findNode(treeData.value, `st:${stationUuid}`);
  if (node) {
    node.children = groups;
    treeData.value = [...treeData.value];
  }
  const path = findPath(treeData.value, `d:${leaf.sn}`);
  if (path.length > 0) {
    expandedKeys.value = [...new Set([...expandedKeys.value, ...path])];
    selectLeaf(leaf);
  }
}

async function bootstrap() {
  await loadTree('');
  await selectFirstDevice();
}

async function handleRefresh() {
  groupCache.clear();
  const previous = currentLeaf.value;
  await loadTree(keyword.value);
  if (keyword.value) {
    expandedKeys.value = collectExpandable(treeData.value);
    return;
  }
  if (previous) {
    await restoreSelection(previous);
    return;
  }
  await selectFirstDevice();
}

function handleSelect(_keys: any[], info: any) {
  const node = info?.node;
  const leaf = node?.device as StationDeviceLeaf | undefined;
  if (leaf) {
    selectLeaf(leaf);
    return;
  }
  // 原站点击电站 / 设备类型节点即展开或收起
  const key = node?.key as string | undefined;
  if (key) {
    expandedKeys.value = expandedKeys.value.includes(key)
      ? expandedKeys.value.filter((item) => item !== key)
      : [...expandedKeys.value, key];
  }
}

let searchTimer: ReturnType<typeof setTimeout> | undefined;

watch(keyword, (value) => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(async () => {
    await loadTree(value.trim());
    expandedKeys.value = collectExpandable(treeData.value);
  }, 300);
});

onMounted(bootstrap);
</script>

<template>
  <Page auto-content-height content-class="!p-0">
    <div class="realtime-page">
      <aside class="realtime-tree">
        <div class="realtime-tree__head">
          <span class="realtime-tree__title">选择设备</span>
          <Button class="realtime-tree__refresh" type="text" @click="handleRefresh">
            <RotateCw class="size-4" />
          </Button>
        </div>

        <Input
          v-model:value="keyword"
          allow-clear
          class="realtime-tree__search"
          placeholder="请输入电站名称或设备SN"
        >
          <template #suffix>
            <Search class="text-muted-foreground size-4" />
          </template>
        </Input>

        <div class="realtime-tree__body">
          <Tree
            v-model:expanded-keys="expandedKeys"
            :load-data="onLoadData"
            :selected-keys="selectedKeys"
            :tree-data="treeData"
            block-node
            show-line
            @select="handleSelect"
          />
          <div v-if="treeLoading" class="realtime-tree__loading">加载中...</div>
        </div>
      </aside>

      <main class="realtime-main">
        <section class="realtime-card realtime-device">
          <template v-if="currentLeaf">
            <Descriptions :column="descColumns" size="middle">
              <template #title>
                <span class="realtime-device__name">{{ deviceName }}</span>
                <Tag :color="status.color">{{ status.label }}</Tag>
              </template>
              <DescriptionsItem label="设备SN">{{ currentLeaf.sn }}</DescriptionsItem>
              <DescriptionsItem label="设备型号">{{ deviceModel }}</DescriptionsItem>
              <template v-if="deviceType === 'inverter'">
                <DescriptionsItem label="额定输出功率">
                  {{ ratedPower }}
                </DescriptionsItem>
                <DescriptionsItem label="当日有效利用时长">
                  {{ effectiveHours }}
                </DescriptionsItem>
              </template>
            </Descriptions>
          </template>
          <Empty v-else description="请选择设备" />
        </section>

        <section v-if="currentLeaf" class="realtime-card realtime-monitor">
          <Tabs v-model:active-key="activeTab" class="realtime-tabs">
            <TabPane key="real" tab="实时数据">
              <GaugeRealtime
                v-if="deviceType === 'gauge'"
                :key="currentLeaf.sn"
                :sn="currentLeaf.sn"
              />
              <InverterRealtime v-else :key="currentLeaf.sn" :sn="currentLeaf.sn" />
            </TabPane>
            <TabPane v-if="supportsHistory" key="history" tab="历史监控">
              <HistoryPanel
                :key="`${currentLeaf.sn}-${deviceType}`"
                :device-type="deviceType"
                :sn="currentLeaf.sn"
              />
            </TabPane>
          </Tabs>
        </section>
      </main>
    </div>
  </Page>
</template>

<style scoped>
.realtime-page {
  display: flex;
  gap: 16px;
  height: 100%;
  padding: 16px 8px 16px 16px;
}

.realtime-tree {
  display: flex;
  flex: 0 0 330px;
  flex-direction: column;
  width: 330px;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgb(0 0 0 / 10%);
}

.realtime-tree__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.realtime-tree__title {
  font-size: 18px;
  font-weight: 600;
  color: #000;
}

.realtime-tree__refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: #1677ff;
}

.realtime-tree__search {
  margin-bottom: 8px;
}

.realtime-tree__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.realtime-tree__loading {
  padding: 8px 0;
  font-size: 12px;
  color: rgb(0 0 0 / 45%);
}

.realtime-tree :deep(.ant-tree) {
  background: transparent;
  font-size: 14px;
}

.realtime-tree :deep(.ant-tree-treenode) {
  width: 100%;
  margin-bottom: 4px;
}

.realtime-tree :deep(.ant-tree-node-content-wrapper) {
  line-height: 24px;
}

.realtime-tree :deep(.ant-tree-node-content-wrapper.ant-tree-node-selected) {
  background: #e6f4ff;
}

.realtime-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  overflow: auto;
}

.realtime-card {
  background: #fff;
  border-radius: 6px;
}

.realtime-device {
  box-sizing: border-box;
  min-height: 104px;
  padding: 16px;
}

.realtime-device__name {
  margin-right: 10px;
  font-size: 18px;
  font-weight: 600;
  color: rgb(0 0 0 / 88%);
}

.realtime-monitor {
  min-height: calc(100vh - 312px);
  padding: 0 16px 16px;
  margin-top: 16px;
  box-shadow: 0 4px 8px rgb(0 0 0 / 10%);
}

.realtime-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 12px;
}

.realtime-tabs :deep(.ant-tabs-tab) {
  padding: 12px 0;
  font-size: 14px;
}

@media (max-width: 1200px) {
  .realtime-tree {
    flex-basis: 280px;
    width: 280px;
    padding: 16px;
  }
}

@media (max-width: 767px) {
  .realtime-page {
    flex-direction: column;
    height: auto;
    padding: 12px;
  }

  .realtime-tree {
    flex: none;
    width: 100%;
    height: 320px;
    padding: 16px;
  }

  .realtime-main {
    overflow: visible;
  }

  .realtime-monitor {
    min-height: 0;
  }
}
</style>
