<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { computed, onMounted, ref } from 'vue';

import { Empty, Table } from 'ant-design-vue';

import { getRealTimeGaugeTable } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

defineOptions({ name: 'DeviceMonitorGauge' });

const props = defineProps<{ sn: string }>();

const data = ref<MonitorApi.GaugeRealtime | null>(null);

const DM = 'monitor.deviceMonitor';

onMounted(async () => {
  data.value = await getRealTimeGaugeTable(props.sn);
});

const groups = ['lmPlus', 'lmMinus', 'Plus', 'Minus'] as const;

const fields = [
  { field: 'topPh', label: $t(`${DM}.gaugeTable.tip`) },
  { field: 'peakPh', label: $t(`${DM}.gaugeTable.peak`) },
  { field: 'flatPh', label: $t(`${DM}.gaugeTable.flat`) },
  { field: 'valleyPh', label: $t(`${DM}.gaugeTable.valley`) },
  { field: 'ph', label: $t(`${DM}.gaugeTable.ph`), bold: true },
] as const;

const columns = computed(() => [
  {
    dataIndex: 'group',
    title: '',
    width: 140,
  },
  ...fields.map((f) => ({
    dataIndex: f.field,
    title: f.label,
  })),
]);

const rows = computed(() => {
  const energy = data.value?.energy;
  if (!energy) return [];
  return groups.map((g) => {
    const prefix = g.startsWith('lm') ? 'lm' : '';
    const suffix = g.endsWith('Plus') ? 'Plus' : 'Minus';
    const row: Record<string, any> = {
      group: $t(`${DM}.gaugeTable.${g}`),
      key: g,
    };
    for (const f of fields) {
      row[f.field] = energy[`${prefix}${f.field}${suffix}`] ?? '-';
    }
    return row;
  });
});

const hasEnergy = computed(() => {
  const energy = data.value?.energy;
  return Boolean(energy && Object.keys(energy).length > 0);
});
</script>

<template>
  <div class="flex h-full flex-col py-2">
    <Empty v-if="!hasEnergy" />
    <template v-else>
      <Table
        class="fill-table min-h-0 flex-1"
        :columns="columns"
        :data-source="rows"
        :pagination="false"
        bordered
        row-key="key"
        size="small"
      >
        <template #bodyCell="{ column, text }">
          <span :class="{ 'font-semibold': column.dataIndex === 'ph' }">
            {{ text }}
            <span
              v-if="column.dataIndex !== 'group'"
              class="text-muted-foreground ml-1 text-xs"
            >
              {{ $t(`${DM}.gaugeTable.unit`) }}
            </span>
          </span>
        </template>
      </Table>
      <div class="text-muted-foreground mt-3 text-sm">
        {{ $t(`${DM}.gaugeTable.time`) }}：{{ data?.time }}
      </div>
    </template>
  </div>
</template>

<style scoped>
/* antd Table 在 flex 容器内铺满剩余高度 */
.fill-table :deep(.ant-spin-nested-loading),
.fill-table :deep(.ant-spin-container),
.fill-table :deep(.ant-table),
.fill-table :deep(.ant-table-container) {
  height: 100%;
}

.fill-table :deep(.ant-table-content) {
  height: 100%;
}
</style>
