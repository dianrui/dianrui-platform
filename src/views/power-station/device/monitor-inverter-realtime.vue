<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import { computed } from 'vue';

import { Descriptions, Table, Tag } from 'ant-design-vue';

import { formatNumber, hashSeed, round } from './monitor-mock';

defineOptions({ name: 'MonitorInverterRealtime' });

const props = defineProps<{
  sn: string;
}>();

const seed = computed(() => hashSeed(props.sn));

const inverterStatus = computed(() =>
  seed.value % 11 === 0 ? '待机' : '运行中',
);

const dcRows = computed(() => {
  // 华为 SUN2000 机型最多 20 路 PV 组串，未接入的组串电压电流为 0
  const connected = 12 + (seed.value % 5);
  return Array.from({ length: 20 }, (_, index) => {
    const online = index < connected;
    return {
      dc: `PV${index + 1}`,
      i: online ? round(6.4 + ((seed.value >> index) % 9) * 0.32, 1) : 0,
      key: `pv-${index + 1}`,
      u: online ? round(628 + ((seed.value >> (index + 2)) % 23), 1) : 0,
    };
  });
});

const acRows = computed(() => {
  const phase = 228 + (seed.value % 7);
  const current = round(78 + (seed.value % 19) * 1.6, 1);
  return [
    { ac: 'AB', key: 'ab', u: round(phase * 1.732, 1) },
    { ac: 'BC', key: 'bc', u: round(phase * 1.732 - 1.2, 1) },
    { ac: 'CA', key: 'ca', u: round(phase * 1.732 - 0.6, 1) },
    { ac: 'A', i: current, key: 'a', u: round(phase, 1) },
    { ac: 'B', i: round(current - 1.4, 1), key: 'b', u: round(phase - 0.8, 1) },
    { ac: 'C', i: round(current - 2.1, 1), key: 'c', u: round(phase - 1.3, 1) },
  ];
});

const dcColumns: TableColumnsType = [
  { align: 'center', dataIndex: 'dc', title: '直流' },
  {
    align: 'center',
    customRender: ({ text }: { text?: number }) => (text ? `${text} V` : ''),
    dataIndex: 'u',
    title: '电压',
  },
  {
    align: 'center',
    customRender: ({ text }: { text?: number }) => (text ? `${text} A` : ''),
    dataIndex: 'i',
    title: '电流',
  },
];

const acColumns: TableColumnsType = [
  { align: 'center', dataIndex: 'ac', title: '交流' },
  {
    align: 'center',
    customRender: ({ text }: { text?: number }) => (text ? `${text} V` : ''),
    dataIndex: 'u',
    title: '电压',
  },
  {
    align: 'center',
    customRender: ({ text }: { text?: number }) => (text ? `${text} A` : ''),
    dataIndex: 'i',
    title: '电流',
  },
];

const stats = computed(() => [
  {
    label: '直流总功率',
    unit: 'W',
    value: formatNumber(38_600 + (seed.value % 8_600), 0),
  },
  {
    label: '总有功功率',
    unit: 'W',
    value: formatNumber(36_400 + (seed.value % 7_900), 0),
  },
  {
    label: '总无功功率',
    unit: 'kvar',
    value: formatNumber(0.8 + (seed.value % 21) / 10, 1),
  },
  {
    label: '输出功率因数',
    unit: '',
    value: formatNumber(0.99 + (seed.value % 9) / 1000, 3),
  },
  {
    label: '电网频率',
    unit: 'Hz',
    value: formatNumber(50 + (seed.value % 5) / 100, 2),
  },
  {
    label: '累计发电量',
    unit: 'kWh',
    value: formatNumber(1_284_560 + (seed.value % 90_000), 0),
  },
  {
    label: '当日发电量',
    unit: 'kWh',
    value: formatNumber(286 + (seed.value % 120), 1),
  },
]);
</script>

<template>
  <div>
    <Descriptions
      :column="{ lg: 3, sm: 2, xl: 3, xs: 1 }"
      :colon="false"
      size="small"
    >
      <Descriptions.Item label="转换效率">
        {{ formatNumber(97.6 + (seed % 24) / 10, 2) }} %
      </Descriptions.Item>
      <Descriptions.Item label="机身温度">
        {{ formatNumber(38.4 + (seed % 96) / 10, 1) }} ℃
      </Descriptions.Item>
      <Descriptions.Item label="设备状态">
        <Tag :color="inverterStatus === '运行中' ? 'green' : 'default'">
          {{ inverterStatus }}
        </Tag>
      </Descriptions.Item>
    </Descriptions>

    <div
      class="flex flex-col gap-6 pt-5 xl:flex-row xl:items-start xl:justify-around"
    >
      <div class="w-full min-w-0 xl:w-[300px] xl:shrink-0">
        <Table
          :columns="dcColumns"
          :data-source="dcRows"
          :pagination="false"
          :row-key="'key'"
          :scroll="{ x: 260, y: 260 }"
          size="small"
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col items-center gap-4">
        <img
          alt="DC/AC 转换示意"
          height="64"
          src="/sites/aofeine/assets/device-monitor/DC_AC.gif"
          width="240"
          class="h-16 w-[180px] max-w-full object-contain"
        />

        <div class="w-full max-w-[320px] space-y-2">
          <div
            v-for="item in stats"
            :key="item.label"
            class="flex items-baseline justify-between gap-4"
          >
            <span class="text-muted-foreground text-sm">{{ item.label }}：</span>
            <span class="tabular-nums">
              {{ item.value }}
              <span class="text-muted-foreground text-xs">{{ item.unit }}</span>
            </span>
          </div>
        </div>
      </div>

      <div class="w-full min-w-0 xl:w-[300px] xl:shrink-0">
        <Table
          :columns="acColumns"
          :data-source="acRows"
          :pagination="false"
          :row-key="'key'"
          :scroll="{ x: 260 }"
          size="small"
        />
      </div>
    </div>
  </div>
</template>
