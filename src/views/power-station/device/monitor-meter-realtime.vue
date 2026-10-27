<script lang="ts" setup>
import { computed } from 'vue';

import { Card } from 'ant-design-vue';

import { formatNumber, hashSeed, round } from './monitor-mock';

defineOptions({ name: 'MonitorMeterRealtime' });

const props = defineProps<{
  readTime: string;
  sn: string;
}>();

/** 真实页面计量表实时数据：上月正向 / 上月反向 / 当前正向 / 当前反向 */
const groupDefs = [
  { base: 11_800, key: 'lastForward', label: '上月正向' },
  { base: 640, key: 'lastReverse', label: '上月反向' },
  { base: 12_960, key: 'currentForward', label: '当前正向' },
  { base: 720, key: 'currentReverse', label: '当前反向' },
];

const periodLabels = ['尖', '峰', '平', '谷'];
const periodRatios = [0.18, 0.31, 0.29, 0.22];

const groups = computed(() => {
  const seed = hashSeed(props.sn);
  return groupDefs.map((def, groupIndex) => {
    const total =
      def.base +
      ((seed >> (groupIndex + 1)) % 720) +
      (seed % 13) * 3.6;
    let used = 0;
    const items = periodLabels.map((label, index) => {
      const isLast = index === periodLabels.length - 1;
      const value = isLast
        ? total - used
        : total *
          ((periodRatios[index] ?? 0.25) +
            (((seed >> (index + groupIndex)) % 7) - 3) / 100);
      used += value;
      return { label, value: round(Math.max(value, 0), 1) };
    });

    return {
      items,
      label: def.label,
      total: round(used, 1),
    };
  });
});
</script>

<template>
  <div class="meter-realtime">
    <div class="flex justify-end pb-3">
      <span class="text-muted-foreground text-sm">
        抄表时间：{{ readTime }}
      </span>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        v-for="group in groups"
        :key="group.label"
        :bordered="false"
        class="meter-card rounded-xl border border-border shadow-sm"
        size="small"
        :title="group.label"
      >
        <div
          v-for="item in group.items"
          :key="item.label"
          class="flex items-baseline justify-between gap-3 py-1"
        >
          <span class="text-muted-foreground text-sm">{{ item.label }}</span>
          <span class="tabular-nums">{{ formatNumber(item.value) }}</span>
        </div>

        <div
          class="mt-2 flex items-baseline justify-between gap-3 border-t border-border pt-2"
        >
          <span class="text-sm font-medium">有功总电量</span>
          <span class="flex items-baseline gap-1">
            <span class="text-lg font-semibold tabular-nums">
              {{ formatNumber(group.total) }}
            </span>
            <span class="text-muted-foreground text-xs">kWh</span>
          </span>
        </div>
      </Card>
    </div>
  </div>
</template>

<style scoped>
.meter-card :deep(.ant-card-head) {
  border-bottom: 1px solid hsl(var(--border));
  padding: 0 12px;
}

.meter-card :deep(.ant-card-head-title) {
  font-weight: 500;
}

.meter-card :deep(.ant-card-body) {
  padding: 10px 12px 12px;
}
</style>
