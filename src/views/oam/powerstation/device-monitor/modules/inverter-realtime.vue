<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import {
  Descriptions,
  DescriptionsItem,
  Table,
} from 'ant-design-vue';

import { getRealTimeDev } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

defineOptions({ name: 'DeviceMonitorInverter' });

const props = defineProps<{ sn: string }>();

const dev = ref<MonitorApi.RealtimeDev | null>(null);
let timer: ReturnType<typeof setInterval> | undefined;

async function load() {
  dev.value = await getRealTimeDev(props.sn);
}

const DM = 'monitor.deviceMonitor';

const stats = computed(() => {
  const e = dev.value;
  return [
    { label: $t(`${DM}.inverter.pdc`), value: e?.dcPower?.pdc },
    { label: $t(`${DM}.inverter.p`), value: e?.power?.p },
    { label: $t(`${DM}.inverter.q`), value: e?.power?.q },
    { label: $t(`${DM}.inverter.pf`), value: e?.powerFactor?.pf },
    { label: $t(`${DM}.inverter.pgf`), value: e?.frequency?.pgf },
    { label: $t(`${DM}.inverter.tph`), value: e?.energy?.tph },
    { label: $t(`${DM}.inverter.dph`), value: e?.energy?.dph },
  ];
});

const dcColumns = [
  { dataIndex: 'dc', title: $t(`${DM}.inverter.dc`), width: 70 },
  { dataIndex: 'u', title: $t(`${DM}.inverter.u`) },
  { dataIndex: 'i', title: $t(`${DM}.inverter.i`) },
];

const acColumns = [
  { dataIndex: 'ac', title: $t(`${DM}.inverter.ac`), width: 70 },
  { dataIndex: 'u', title: $t(`${DM}.inverter.u`) },
  { dataIndex: 'i', title: $t(`${DM}.inverter.i`) },
];

const dcRows = computed(() => {
  const e = dev.value;
  if (!e) return [];
  return Array.from({ length: 20 }, (_, idx) => {
    const l = String(idx + 1);
    return { ac: l, dc: l, i: e.dcCurrent?.[l] ?? '-', u: e.dcVoltage?.[l] ?? '-' };
  });
});

const acRows = computed(() => {
  const e = dev.value;
  if (!e) return [];
  const current = e.current as Record<string, number>;
  const voltage = e.voltage as Record<string, number>;
  const pairs: Array<[string, string, string]> = [
    ['AB', 'ua', 'ia'],
    ['BC', 'ub', 'ib'],
    ['CA', 'uc', 'ic'],
  ];
  return pairs.map(([ac, uk, ik]) => ({
    ac,
    i: current?.[ik] ?? '-',
    u: voltage?.[uk] ?? '-',
  }));
});

onMounted(() => {
  load();
  // 原站每 3e5 ms 轮询一次
  timer = setInterval(load, 300_000);
});

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer);
  }
});
</script>

<template>
  <div class="flex h-full flex-col py-2">
    <!-- 逆变器示意图 + 运行指标 -->
    <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div class="bg-muted/40 flex items-center justify-center rounded-md p-4">
        <svg height="150" viewBox="0 0 220 150" width="220">
          <rect
            fill="none"
            height="90"
            rx="6"
            stroke="currentColor"
            stroke-width="2"
            width="90"
            x="65"
            y="30"
          />
          <text
            dominant-baseline="middle"
            fill="currentColor"
            font-size="16"
            text-anchor="middle"
            x="110"
            y="65"
          >
            DC → AC
          </text>
          <line stroke="currentColor" stroke-width="2" x1="20" x2="65" y1="55" y2="55" />
          <line stroke="currentColor" stroke-width="2" x1="20" x2="65" y1="95" y2="95" />
          <line stroke="currentColor" stroke-width="2" x1="155" x2="200" y1="55" y2="55" />
          <line stroke="currentColor" stroke-width="2" x1="155" x2="200" y1="95" y2="95" />
          <polygon fill="currentColor" points="200,50 200,60 210,55" />
          <polygon fill="currentColor" points="200,90 200,100 210,95" />
          <text fill="currentColor" font-size="11" text-anchor="middle" x="40" y="45">
            PV
          </text>
          <text fill="currentColor" font-size="11" text-anchor="middle" x="180" y="45">
            Grid
          </text>
          <text fill="currentColor" font-size="11" text-anchor="middle" x="110" y="140">
            {{ sn }}
          </text>
        </svg>
      </div>
      <div class="grid grid-cols-2 gap-3 lg:col-span-2 lg:grid-cols-4">
        <div
          v-for="s in stats"
          :key="s.label"
          class="bg-muted/40 rounded-md p-3 text-center"
        >
          <div class="text-muted-foreground mb-1 text-xs">{{ s.label }}</div>
          <div class="text-primary text-lg font-semibold">
            {{ s.value ?? '-' }}
          </div>
        </div>
      </div>
    </div>

    <!-- 直流 / 交流明细 -->
    <div class="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="flex min-h-0 flex-col">
        <div class="mb-2 text-sm font-medium">{{ $t(`${DM}.inverter.dc`) }}</div>
        <Table
          class="fill-table min-h-0 flex-1"
          :columns="dcColumns"
          :data-source="dcRows"
          :pagination="false"
          :scroll="{ y: 320 }"
          row-key="dc"
          size="small"
        />
      </div>
      <div class="flex min-h-0 flex-col">
        <div class="mb-2 text-sm font-medium">{{ $t(`${DM}.inverter.ac`) }}</div>
        <Table
          class="fill-table min-h-0 flex-1"
          :columns="acColumns"
          :data-source="acRows"
          :pagination="false"
          row-key="ac"
          size="small"
        />
      </div>
    </div>

    <Descriptions bordered :column="3" size="small">
      <DescriptionsItem :label="$t(`${DM}.inverter.tf`)">
        {{ dev?.tf ?? '-' }} %
      </DescriptionsItem>
      <DescriptionsItem :label="$t(`${DM}.inverter.tcin`)">
        {{ dev?.temp?.tcin ?? '-' }} ℃
      </DescriptionsItem>
      <DescriptionsItem :label="$t(`${DM}.inverter.inverterStatus`)">
        {{
          $t(
            `monitor.deviceMonitor.enum.inverterStatus.${dev?.status?.inverterStatus ?? 'standby'}`,
          )
        }}
      </DescriptionsItem>
    </Descriptions>
  </div>
</template>

<style scoped>
/* antd Table 在 flex 容器内铺满剩余高度（覆盖 scroll.y 的固定 max-height） */
.fill-table :deep(.ant-spin-nested-loading),
.fill-table :deep(.ant-spin-container),
.fill-table :deep(.ant-table),
.fill-table :deep(.ant-table-container) {
  height: 100%;
}

.fill-table :deep(.ant-table-container) {
  display: flex;
  flex-direction: column;
}

.fill-table :deep(.ant-table-body) {
  flex: 1;
  max-height: none !important;
  min-height: 0;
}
</style>
