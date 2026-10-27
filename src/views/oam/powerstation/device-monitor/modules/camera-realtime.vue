<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { computed, onMounted, ref } from 'vue';

import { Tag } from 'ant-design-vue';

import { getDeviceByIot } from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

defineOptions({ name: 'DeviceMonitorCamera' });

const props = defineProps<{ device: MonitorApi.MonitorDevice }>();

const stream = ref('');
const loaded = ref(false);

const DM = 'monitor.deviceMonitor';

// 原站：getDeviceByIot → dynamicValueVOs[0].value → flv 播放地址
// clone 环境无真实 flv 流媒体服务，以占位画面展示流信息
const streamUrl = computed(() =>
  stream.value
    ? `https://hemurtmp.lanqie.cn:8083/live.flv?rtmpport=1935&app=live&stream=${stream.value}`
    : '',
);

onMounted(async () => {
  const data: any = await getDeviceByIot(props.device.id);
  stream.value = data?.dynamicValueVOs?.[0]?.value ?? '';
  loaded.value = true;
});
</script>

<template>
  <div class="py-2">
    <div
      class="relative flex h-[520px] items-center justify-center overflow-hidden rounded-md bg-gradient-to-b from-zinc-900 to-zinc-800"
    >
      <template v-if="streamUrl">
        <div class="absolute left-3 top-3 flex items-center gap-2">
          <span class="inline-block size-2 animate-pulse rounded-full bg-red-500" />
          <Tag color="error">LIVE</Tag>
        </div>
        <div class="text-zinc-500 flex flex-col items-center gap-3">
          <svg height="72" viewBox="0 0 24 24" width="72">
            <path
              d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"
              fill="currentColor"
            />
          </svg>
          <div class="text-sm">{{ $t(`${DM}.camera.live`) }}</div>
          <div class="text-xs">{{ device.name }}（{{ device.sn }}）</div>
        </div>
        <div
          class="absolute bottom-0 left-0 right-0 truncate bg-black/40 px-3 py-2 text-xs text-zinc-400"
        >
          {{ $t(`${DM}.camera.stream`) }}：{{ streamUrl }}
        </div>
      </template>
      <div
        v-else-if="loaded"
        class="text-zinc-500 flex flex-col items-center gap-3"
      >
        <svg height="72" viewBox="0 0 24 24" width="72">
          <path
            d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"
            fill="currentColor"
          />
        </svg>
        <div class="text-sm">{{ $t(`${DM}.camera.offline`) }}</div>
      </div>
    </div>
  </div>
</template>
