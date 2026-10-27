<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { onMounted, ref } from 'vue';

import {
  Descriptions,
  DescriptionsItem,
  Tag,
} from 'ant-design-vue';

import {
  getMonitorDeviceBySn,
  getRealTimeStatus,
} from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

const props = defineProps<{ device: MonitorApi.MonitorDevice }>();

const info = ref<MonitorApi.MonitorDevice | null>(null);
const realTimeState = ref('');

onMounted(async () => {
  info.value = await getMonitorDeviceBySn(props.device.sn);
  if (props.device.deviceType === 'robot') {
    const res = await getRealTimeStatus(props.device.sn);
    realTimeState.value = res?.realTimeState ?? 'standby';
  }
});
</script>

<template>
  <div>
    <div class="mb-3 flex items-center gap-2">
      <span class="text-base font-medium">{{ info?.name ?? device.name }}</span>
      <Tag :color="info?.alarmstate === 'Offline' ? 'error' : 'success'">
        {{
          info?.alarmstate === 'Offline'
            ? $t('monitor.deviceMonitor.header.offline')
            : $t('monitor.deviceMonitor.header.normal')
        }}
      </Tag>
    </div>
    <Descriptions
      v-if="info"
      bordered
      :column="4"
      :label-style="{ width: '150px' }"
      responsive
      size="small"
    >
      <DescriptionsItem :label="$t('monitor.deviceMonitor.header.sn')">
        {{ info.sn }}
      </DescriptionsItem>
      <DescriptionsItem :label="$t('monitor.deviceMonitor.header.model')">
        {{ info.model }}
      </DescriptionsItem>
      <DescriptionsItem
        v-if="device.deviceType === 'inverter'"
        :label="$t('monitor.deviceMonitor.header.value')"
      >
        {{ info.value }}
      </DescriptionsItem>
      <DescriptionsItem
        v-if="device.deviceType === 'inverter'"
        :label="$t('monitor.deviceMonitor.header.effective')"
      >
        {{ info.effective }}
      </DescriptionsItem>
      <DescriptionsItem
        v-if="device.deviceType === 'robot'"
        :label="$t('monitor.deviceMonitor.header.realTimeState')"
      >
        {{ $t(`monitor.deviceMonitor.enum.realTimeState.${realTimeState}`) }}
      </DescriptionsItem>
    </Descriptions>
  </div>
</template>
