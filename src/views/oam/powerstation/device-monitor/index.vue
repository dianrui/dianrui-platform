<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { computed, onMounted, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import { Card, Select, TabPane, Tabs } from 'ant-design-vue';

import { getPowerstationList } from '#/api/oam/powerstation/device';
import { getMonitorDevicesByStation } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

import CameraRealtime from './modules/camera-realtime.vue';
import GaugeRealtime from './modules/gauge-realtime.vue';
import HistoryChart from './modules/history.vue';
import DeviceHeader from './modules/header.vue';
import InverterRealtime from './modules/inverter-realtime.vue';
import MunicipalTable from './modules/municipal.vue';
import RobotTable from './modules/robot.vue';

defineOptions({ name: 'DeviceMonitor' });

const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const stationUuid = ref<string>();
const deviceList = ref<MonitorApi.MonitorDevice[]>([]);
const device = ref<MonitorApi.MonitorDevice | null>(null);
const activeTab = ref('real');

const deviceOptions = computed(() =>
  deviceList.value.map((d) => ({
    label: `${d.name}（${d.sn}）`,
    value: d.sn,
  })),
);

const hasHistory = computed(() =>
  ['gauge', 'inverter'].includes(device.value?.deviceType ?? ''),
);

async function loadStations() {
  const list = (await getPowerstationList()) ?? [];
  stationOptions.value = list.map((s) => ({ label: s.name, value: s.uuid }));
  stationUuid.value = stationOptions.value[0]?.value;
}

async function loadDevices() {
  const list = (await getMonitorDevicesByStation(stationUuid.value)) ?? [];
  deviceList.value = list;
  device.value = list[0] ?? null;
  activeTab.value = 'real';
}

function handleDeviceChange(sn: any) {
  device.value = deviceList.value.find((d) => d.sn === sn) ?? null;
  activeTab.value = 'real';
}

watch(stationUuid, () => {
  device.value = null;
  deviceList.value = [];
  loadDevices();
});

onMounted(loadStations);
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card flex h-full flex-col rounded-md p-4">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <span class="text-sm">{{ $t('monitor.deviceMonitor.selector.station') }}</span>
        <Select
          v-model:value="stationUuid"
          :options="stationOptions"
          style="width: 260px"
        />
        <span class="text-sm">{{ $t('monitor.deviceMonitor.selector.device') }}</span>
        <Select
          :options="deviceOptions"
          :value="device?.sn"
          style="width: 320px"
          @change="handleDeviceChange"
        />
      </div>

      <template v-if="device">
        <DeviceHeader :key="device.sn" class="mb-4" :device="device" />
        <Card class="flex min-h-0 flex-1 flex-col" size="small">
          <Tabs v-model:active-key="activeTab">
            <TabPane key="real" :tab="$t('monitor.deviceMonitor.tabs.real')">
              <InverterRealtime
                v-if="device.deviceType === 'inverter'"
                :key="device.sn"
                :sn="device.sn"
              />
              <GaugeRealtime
                v-else-if="device.deviceType === 'gauge'"
                :key="device.sn"
                :sn="device.sn"
              />
              <CameraRealtime
                v-else-if="device.deviceType === 'camera'"
                :key="device.sn"
                :device="device"
              />
              <MunicipalTable
                v-else-if="device.deviceType === 'municipal'"
                :key="device.sn"
                :sn="device.sn"
              />
              <RobotTable
                v-else-if="device.deviceType === 'robot'"
                :key="device.sn"
                :sn="device.sn"
              />
            </TabPane>
            <TabPane
              v-if="hasHistory"
              key="history"
              :tab="$t('monitor.deviceMonitor.tabs.history')"
            >
              <HistoryChart
                :key="`${device.sn}-${device.deviceType}`"
                :device-type="device.deviceType as 'gauge' | 'inverter'"
                :sn="device.sn"
              />
            </TabPane>
          </Tabs>
        </Card>
      </template>
    </div>
  </Page>
</template>

<style scoped>
/* Card 内 Tabs 纵向撑满，保证各设备类型表格铺满剩余空间 */
:deep(.ant-card-body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

:deep(.ant-tabs) {
  height: 100%;
}

:deep(.ant-tabs-content) {
  height: 100%;
}
</style>
