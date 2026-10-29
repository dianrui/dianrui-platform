<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import { computed, onMounted, ref, watch } from 'vue';

import { Descriptions, Spin, Table, Tag } from 'ant-design-vue';

import { fetchInverterRealtime } from './monitor-api';
import { formatNumber, round } from './monitor-mock';

defineOptions({ name: 'MonitorInverterRealtime' });

const props = defineProps<{
  sn: string;
}>();

const loading = ref(false);
const realtime = ref<any>(null);

async function load(sn: string) {
  if (!sn) {
    realtime.value = null;
    return;
  }
  loading.value = true;
  try {
    realtime.value = await fetchInverterRealtime(sn);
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

const inverterStatus = computed(() => realtime.value?.status || '-');

const dcRows = computed(() => {
  const voltages: number[] = realtime.value?.dcVoltages ?? [];
  const currents: number[] = realtime.value?.dcCurrents ?? [];
  const total = Math.max(20, voltages.length, currents.length);
  return Array.from({ length: total }, (_, index) => {
    const u = Number(voltages[index] ?? 0);
    const i = Number(currents[index] ?? 0);
    return {
      dc: `PV${index + 1}`,
      i: u > 0 || i > 0 ? round(i, 1) : 0,
      key: `pv-${index + 1}`,
      u: u > 0 || i > 0 ? round(u, 1) : 0,
    };
  });
});

const acRows = computed(() => {
  const [ua = 0, ub = 0, uc = 0] = realtime.value?.acVoltages ?? [];
  const [ia = 0, ib = 0, ic = 0] = realtime.value?.acCurrents ?? [];
  const line = round(((ua + ub + uc) / 3) * 1.732, 1);
  return [
    { ac: 'AB', key: 'ab', u: line },
    { ac: 'BC', key: 'bc', u: line },
    { ac: 'CA', key: 'ca', u: line },
    { ac: 'A', i: round(ia, 1), key: 'a', u: round(ua, 1) },
    { ac: 'B', i: round(ib, 1), key: 'b', u: round(ub, 1) },
    { ac: 'C', i: round(ic, 1), key: 'c', u: round(uc, 1) },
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

const stats = computed(() => {
  const data = realtime.value;
  return [
    { label: '直流总功率', unit: 'W', value: formatNumber(data?.dcPower ?? 0, 0) },
    { label: '总有功功率', unit: 'W', value: formatNumber(data?.power ?? 0, 0) },
    { label: '总无功功率', unit: 'kvar', value: formatNumber(data?.reactivePower ?? 0, 1) },
    {
      label: '输出功率因数',
      unit: '',
      value: formatNumber(data?.powerFactor ?? 0, 3),
    },
    { label: '电网频率', unit: 'Hz', value: formatNumber(data?.frequency ?? 0, 2) },
    {
      label: '累计发电量',
      unit: 'kWh',
      value: formatNumber(data?.totalEnergy ?? 0, 0),
    },
    {
      label: '当日发电量',
      unit: 'kWh',
      value: formatNumber(data?.dailyEnergy ?? 0, 1),
    },
  ];
});
</script>

<template>
  <Spin :spinning="loading">
    <div>
      <Descriptions
        :column="{ lg: 3, sm: 2, xl: 3, xs: 1 }"
        :colon="false"
        size="small"
      >
        <Descriptions.Item label="转换效率">
          {{ formatNumber(realtime?.efficiency ?? 0, 2) }} %
        </Descriptions.Item>
        <Descriptions.Item label="机身温度">
          {{ formatNumber(realtime?.temp ?? 0, 1) }} ℃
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
  </Spin>
</template>
