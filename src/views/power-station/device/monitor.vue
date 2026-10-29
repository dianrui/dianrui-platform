<script lang="ts" setup>
import type { DeviceItem, MonitorDeviceType, StationItem } from './monitor-mock';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { ArrowRightLeft, Search } from '@vben/icons';

import {
  Button,
  Card,
  Descriptions,
  Empty,
  Input,
  Spin,
  Tabs,
  Tag,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import MonitorCamera from './monitor-camera.vue';
import MonitorHistory from './monitor-history.vue';
import MonitorInverterRealtime from './monitor-inverter-realtime.vue';
import MonitorMeterRealtime from './monitor-meter-realtime.vue';
import MonitorMunicipal from './monitor-municipal.vue';
import MonitorRobot from './monitor-robot.vue';
import { fetchMonitorDevices, fetchMonitorStations } from './monitor-api';
import { deviceTypes, statusTagColor } from './monitor-mock';

defineOptions({ name: 'PowerStationDeviceMonitor' });

/** 真实页面电站列表每次加载 15 条（无限滚动分页） */
const STATION_PAGE_SIZE = 15;

const stationKeyword = ref('');
const stationPickerOpen = ref(false);
const stationLimit = ref(STATION_PAGE_SIZE);
const stations = ref<StationItem[]>([]);
const devicesByStation = ref(new Map<string, DeviceItem[]>());
const stationLoading = ref(false);
const deviceLoading = ref(false);
const selectedStationUuid = ref('');
const deviceType = ref<MonitorDeviceType>('计量表');
const selectedDeviceSn = ref('');
const activeTab = ref('real');

const currentStation = computed(() =>
  stations.value.find((station) => station.uuid === selectedStationUuid.value),
);

const currentDevices = computed(() =>
  (devicesByStation.value.get(selectedStationUuid.value) ?? []).filter(
    (device) => device.type === deviceType.value,
  ),
);

const currentDevice = computed(() =>
  currentDevices.value.find((device) => device.sn === selectedDeviceSn.value),
);

const filteredStations = computed(() => {
  const keyword = stationKeyword.value.trim().toLowerCase();
  if (!keyword) return stations.value;
  return stations.value.filter(
    (station) =>
      station.name.toLowerCase().includes(keyword) ||
      station.address.toLowerCase().includes(keyword),
  );
});

const visibleStations = computed(() =>
  filteredStations.value.slice(0, stationLimit.value),
);

const hasMoreStations = computed(
  () => visibleStations.value.length < filteredStations.value.length,
);

const supportsHistory = computed(
  () => deviceType.value === '计量表' || deviceType.value === '逆变器',
);

const readTime = computed(() => dayjs().format('YYYY-MM-DD HH:00:00'));

/** 加载真实电站列表 */
async function loadStations() {
  stationLoading.value = true;
  try {
    const list = await fetchMonitorStations();
    stations.value = list;
    const exists = list.some(
      (station) => station.uuid === selectedStationUuid.value,
    );
    if (!exists) {
      selectedStationUuid.value = list[0]?.uuid ?? '';
    }
  } finally {
    stationLoading.value = false;
  }
}

/** 加载某电站下的真实设备（按电站缓存） */
async function loadDevices(uuid: string) {
  if (!uuid || devicesByStation.value.has(uuid)) return;
  deviceLoading.value = true;
  try {
    const list = await fetchMonitorDevices(uuid);
    const items: DeviceItem[] = list.map((device) => ({
      id: device.id,
      model: device.model,
      name: device.name,
      sn: device.sn,
      stationUuid: uuid,
      status: device.status,
      // 当前账号下只有计量表/逆变器；其它类型按计量表兜底
      type: device.type === '逆变器' ? '逆变器' : '计量表',
    }));
    devicesByStation.value = new Map(devicesByStation.value).set(uuid, items);
    if (!items.some((item) => item.type === deviceType.value)) {
      const first = items[0]?.type;
      if (first) deviceType.value = first;
    }
  } finally {
    deviceLoading.value = false;
  }
}

onMounted(async () => {
  await loadStations();
  await loadDevices(selectedStationUuid.value);
});

watch(selectedStationUuid, (uuid) => {
  if (uuid) {
    loadDevices(uuid);
  }
});

watch(currentDevices, (list) => {
  if (!list.some((device) => device.sn === selectedDeviceSn.value)) {
    selectedDeviceSn.value = list[0]?.sn ?? '';
  }
});

watch(
  [selectedStationUuid, deviceType],
  () => {
    selectedDeviceSn.value = currentDevices.value[0]?.sn ?? '';
    if (!supportsHistory.value) {
      activeTab.value = 'real';
    }
  },
  { immediate: true },
);

watch(stationKeyword, () => {
  stationLimit.value = STATION_PAGE_SIZE;
});

function selectStation(uuid: string) {
  selectedStationUuid.value = uuid;
  stationPickerOpen.value = false;
}

function selectDevice(sn: string) {
  selectedDeviceSn.value = sn;
}

function handleTypeChange(key: number | string) {
  deviceType.value = String(key) as MonitorDeviceType;
}

function openStationPicker() {
  stationPickerOpen.value = true;
  stationLimit.value = STATION_PAGE_SIZE;
}

function loadMoreStations() {
  stationLimit.value += STATION_PAGE_SIZE;
}

/** 与真实页面的滚动加载一致：滚动到底部附近继续追加电站 */
function handleStationScroll(event: Event) {
  if (!hasMoreStations.value) return;
  const target = event.target as HTMLElement;
  if (target.scrollTop + target.clientHeight >= target.scrollHeight - 24) {
    loadMoreStations();
  }
}

function stationStatusClass(status: string) {
  if (status === '正常') return 'text-green-600';
  if (status === '告警') return 'text-orange-500';
  return 'text-muted-foreground';
}
</script>

<template>
  <Page content-class="!p-4 xl:!p-5" title="设备监测">
    <div class="monitor-layout">
      <Card
        :bordered="false"
        :body-style="{ padding: '16px' }"
        class="device-panel rounded-xl shadow-sm"
      >
        <template v-if="!stationPickerOpen">
          <div
            class="flex items-center justify-between gap-2 border-b border-border pb-3"
          >
            <span
              :title="currentStation?.name"
              class="min-w-0 truncate text-sm font-medium"
            >
              {{ currentStation?.name ?? '请选择电站' }}
            </span>
            <Button
              size="small"
              title="切换电站"
              type="text"
              @click="openStationPicker"
            >
              <ArrowRightLeft class="size-4" />
            </Button>
          </div>

          <Tabs
            :active-key="deviceType"
            class="device-type-tabs mt-1"
            size="small"
            @change="handleTypeChange"
          >
            <Tabs.TabPane
              v-for="type in deviceTypes"
              :key="type"
              :tab="type"
            />
          </Tabs>

          <Spin :spinning="deviceLoading">
          <div class="device-list">
            <button
              v-for="device in currentDevices"
              :key="device.id"
              class="device-card"
              :class="{ 'device-card-active': device.sn === selectedDeviceSn }"
              type="button"
              @click="selectDevice(device.sn)"
            >
              <span class="device-title">{{ device.name }}</span>
              <span class="device-meta">
                <span :class="stationStatusClass(device.status)">
                  {{ device.status }}
                </span>
                <span class="mx-1 text-muted-foreground">|</span>
                {{ device.sn }}
              </span>
            </button>

            <Empty v-if="currentDevices.length === 0" description="暂无数据" />
          </div>
          </Spin>
        </template>

        <template v-else>
          <div
            class="flex items-center justify-between gap-2 border-b border-border pb-3"
          >
            <span class="text-sm font-medium">选择电站</span>
            <Button
              size="small"
              title="返回设备列表"
              type="text"
              @click="stationPickerOpen = false"
            >
              <ArrowRightLeft class="size-4" />
            </Button>
          </div>

          <Input
            v-model:value="stationKeyword"
            allow-clear
            class="mt-2"
            placeholder="搜索电站"
          >
            <template #suffix>
              <Search class="text-muted-foreground size-4" />
            </template>
          </Input>

          <Spin :spinning="stationLoading">
          <div class="station-list" @scroll="handleStationScroll">
            <button
              v-for="station in visibleStations"
              :key="station.uuid"
              class="station-card"
              :class="{
                'station-card-active': station.uuid === selectedStationUuid,
              }"
              type="button"
              @click="selectStation(station.uuid)"
            >
              <span class="station-name" :title="station.name">
                {{ station.name }}
              </span>
              <span class="station-meta">
                <span :class="stationStatusClass(station.status)">
                  {{ station.status }}
                </span>
                <span class="mx-1 text-muted-foreground">|</span>
                {{ station.address }}
              </span>
            </button>

            <Empty v-if="visibleStations.length === 0" description="暂无数据" />
          </div>
          </Spin>

          <div class="flex justify-center pt-2">
            <Button
              v-if="hasMoreStations"
              size="small"
              type="link"
              @click="loadMoreStations"
            >
              加载更多
            </Button>
            <span v-else class="text-muted-foreground text-xs">没有更多了</span>
          </div>
        </template>
      </Card>

      <section class="monitor-main">
        <Card :bordered="false" class="rounded-xl shadow-sm">
          <template v-if="currentDevice">
            <div class="mb-3 flex flex-wrap items-center gap-2">
              <span class="text-lg font-semibold">{{ currentDevice.name }}</span>
              <Tag :color="statusTagColor(currentDevice.status)">
                {{ currentDevice.status }}
              </Tag>
              <span class="text-muted-foreground text-sm">
                {{ currentStation?.name }}
              </span>
            </div>

            <Descriptions
              :column="{ lg: 2, sm: 2, xl: 4, xs: 1 }"
              :colon="false"
              size="small"
            >
              <Descriptions.Item label="设备SN">
                {{ currentDevice.sn }}
              </Descriptions.Item>
              <Descriptions.Item label="设备型号">
                {{ currentDevice.model }}
              </Descriptions.Item>
              <Descriptions.Item
                v-if="deviceType === '逆变器'"
                label="额定输出功率"
              >
                {{ currentDevice.ratedPower ?? '-' }} W
              </Descriptions.Item>
              <Descriptions.Item
                v-if="deviceType === '逆变器'"
                label="当日有效利用时长"
              >
                {{ currentDevice.effective ?? '-' }} h
              </Descriptions.Item>
              <Descriptions.Item
                v-if="deviceType === '干刷机器人'"
                label="实时状态"
              >
                {{ currentDevice.realtimeState ?? '-' }}
              </Descriptions.Item>
            </Descriptions>
          </template>

          <Empty v-else description="请选择设备" />
        </Card>

        <Card
          v-if="currentDevice"
          :bordered="false"
          :body-style="{ padding: '0 16px 16px' }"
          class="monitor-data-card rounded-xl shadow-sm"
        >
          <Tabs v-model:active-key="activeTab" class="monitor-tabs">
            <Tabs.TabPane key="real" tab="实时数据">
              <MonitorMeterRealtime
                v-if="deviceType === '计量表'"
                :read-time="readTime"
                :sn="currentDevice.sn"
              />
              <MonitorInverterRealtime
                v-else-if="deviceType === '逆变器'"
                :sn="currentDevice.sn"
              />
              <MonitorCamera
                v-else-if="deviceType === '摄像头'"
                :device-name="currentDevice.name"
                :sn="currentDevice.sn"
              />
              <MonitorMunicipal
                v-else-if="deviceType === '市电监测'"
                :sn="currentDevice.sn"
              />
              <MonitorRobot
                v-else
                :device-name="currentDevice.name"
                :sn="currentDevice.sn"
              />
            </Tabs.TabPane>

            <Tabs.TabPane v-if="supportsHistory" key="history" tab="历史监控">
              <MonitorHistory
                :key="`${currentDevice.sn}-${deviceType}`"
                :device-name="currentDevice.name"
                :sn="currentDevice.sn"
                :type="deviceType"
              />
            </Tabs.TabPane>
          </Tabs>
        </Card>
      </section>
    </div>
  </Page>
</template>

<style scoped>
.monitor-layout {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  min-width: 0;
}

.device-panel {
  flex: 0 0 336px;
  width: 336px;
  max-width: 100%;
}

.monitor-main {
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
}

/* 设备概览与下方实时数据卡之间保留间距，避免两张卡贴在一起 */
.monitor-data-card {
  margin-top: 16px;
}

.device-type-tabs :deep(.ant-tabs-tab) {
  margin: 0;
  padding: 8px 6px;
  font-size: 12px;
}

.device-type-tabs :deep(.ant-tabs-tab + .ant-tabs-tab) {
  margin-left: 8px;
}

.device-type-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 12px;
}

.device-list {
  display: flex;
  flex-direction: column;
  max-height: 480px;
  overflow-y: auto;
  overflow-x: hidden;
}

.device-card,
.station-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  margin-bottom: 8px;
  padding: 12px 14px;
  overflow: hidden;
  text-align: left;
  cursor: pointer;
  background: hsl(var(--card));
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
  transition:
    border-color 0.2s,
    background-color 0.2s;
}

.device-card:hover,
.station-card:hover {
  border-color: hsl(var(--primary) / 60%);
}

.device-card-active,
.station-card-active {
  background: hsl(var(--primary) / 6%);
  border-color: hsl(var(--primary));
}

.device-card-active::after,
.station-card-active::after {
  position: absolute;
  top: 0;
  right: 0;
  width: 0;
  height: 0;
  content: '';
  border-top: 14px solid hsl(var(--primary));
  border-left: 14px solid transparent;
}

.device-title,
.station-name {
  overflow: hidden;
  font-size: 13px;
  color: hsl(var(--foreground));
  text-overflow: ellipsis;
  white-space: nowrap;
}

.device-meta,
.station-meta {
  overflow: hidden;
  font-size: 12px;
  color: hsl(var(--foreground) / 80%);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.station-list {
  max-height: 420px;
  margin-top: 8px;
  overflow-x: hidden;
  overflow-y: auto;
}

@media (max-width: 1023px) {
  .monitor-layout {
    flex-direction: column;
  }

  .device-panel {
    flex: none;
    width: 100%;
  }

  .monitor-main {
    width: 100%;
  }

  .station-list {
    max-height: 260px;
  }

  .device-list {
    max-height: 300px;
  }
}
</style>



