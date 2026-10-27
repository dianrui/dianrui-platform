<script lang="ts" setup>
import { ref } from 'vue';

import { Eye, Maximize2, RefreshCw } from '@vben/icons';

import { Button, Modal, message } from 'ant-design-vue';

defineOptions({ name: 'MonitorCamera' });

const props = defineProps<{
  deviceName: string;
  sn: string;
}>();

const fullscreenOpen = ref(false);
const refreshing = ref(false);

function handleRefresh() {
  refreshing.value = true;
  message.info('正在重新获取视频流');
  window.setTimeout(() => {
    refreshing.value = false;
  }, 600);
}
</script>

<template>
  <div>
    <div class="relative overflow-hidden rounded-lg bg-black/85">
      <div
        class="flex aspect-video w-full min-h-[200px] flex-col items-center justify-center gap-3 px-6 text-center"
      >
        <Eye class="size-10 text-white/50" />
        <div class="text-sm text-white/75">实时视频</div>
        <div class="text-xs leading-5 text-white/45">
          {{ deviceName }}（{{ props.sn }}）
          <br />
          演示环境未接入设备直播流，画面暂不可用
        </div>
      </div>

      <div class="absolute top-2 right-2 flex items-center gap-1">
        <Button ghost :loading="refreshing" size="small" @click="handleRefresh">
          <RefreshCw class="size-4" />
        </Button>
        <Button ghost size="small" @click="fullscreenOpen = true">
          <Maximize2 class="size-4" />
        </Button>
      </div>
    </div>

    <Modal
      v-model:open="fullscreenOpen"
      :footer="null"
      :title="`实时视频 · ${deviceName}`"
      :width="880"
    >
      <div class="overflow-hidden rounded-lg bg-black/85">
        <div
          class="flex aspect-video w-full flex-col items-center justify-center gap-3 text-white/60"
        >
          <Eye class="size-12" />
          <span class="text-sm">演示环境未接入设备直播流</span>
        </div>
      </div>
    </Modal>
  </div>
</template>
