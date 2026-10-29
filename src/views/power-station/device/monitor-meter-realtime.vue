<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';

import { Card, Spin } from 'ant-design-vue';

import { fetchGaugeRealtime } from './monitor-api';
import { formatNumber, round } from './monitor-mock';

defineOptions({ name: 'MonitorMeterRealtime' });

const props = defineProps<{
  readTime: string;
  sn: string;
}>();

/** 真实页面计量表实时数据：上月正向 / 上月反向 / 当前正向 / 当前反向 */
const groupDefs = [
  { key: 'lastForward', label: '上月正向' },
  { key: 'lastReverse', label: '上月反向' },
  { key: 'currentForward', label: '当前正向' },
  { key: 'currentReverse', label: '当前反向' },
] as const;

const periodLabels = ['尖', '峰', '平', '谷'];

const loading = ref(false);
const realtime = ref<null | {
  currentForward: number[];
  currentReverse: number[];
  lastForward: number[];
  lastReverse: number[];
  time: string;
}>(null);

async function load(sn: string) {
  if (!sn) {
    realtime.value = null;
    return;
  }
  loading.value = true;
  try {
    realtime.value = await fetchGaugeRealtime(sn);
  } catch {
    realtime.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(() => load(props.sn));
watch(
  () => props.sn,
  (sn) => load(sn),
);

const groups = computed(() =>
  groupDefs.map((def) => {
    const values = realtime.value?.[def.key] ?? [0, 0, 0, 0];
    const items = periodLabels.map((label, index) => ({
      label,
      value: round(Number(values[index] ?? 0), 4),
    }));
    const total = items.reduce((sum, item) => sum + item.value, 0);
    return {
      items,
      label: def.label,
      total: round(total, 4),
    };
  }),
);
</script>

<template>
  <div class="meter-realtime">
    <div class="flex justify-end pb-3">
      <span class="text-muted-foreground text-sm">
        抄表时间：{{ realtime?.time || readTime }}
      </span>
    </div>

    <Spin :spinning="loading">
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
    </Spin>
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
