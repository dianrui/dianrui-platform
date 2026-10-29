<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Button, RangePicker, Select } from 'ant-design-vue';
import dayjs from 'dayjs';

import { getHistoryDev, getHistoryGaugeTable, flattenHistorySeries } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

defineOptions({ name: 'DeviceMonitorHistory' });

const props = defineProps<{
  deviceType: 'gauge' | 'inverter';
  sn: string;
}>();

const DM = 'monitor.deviceMonitor';

const INVERTER_PARAMS = [
  'GENERATION',
  'VOLTAGE_DC',
  'CURRENT_DC',
  'POWER_DC',
  'VOLTAGE_AC',
  'CURRENT_AC',
  'POWER_ACTIVE',
  'POWER_REACTIVE',
  'POWER_FACTOR',
  'FREQUENCY',
  'EFFICIENCY',
  'TEMPERATURE',
  'STATUS',
] as const;

const GAUGE_PARAMS = [
  'REVERSE_PEAK',
  'REVERSE_OFF_PEAK',
  'REVERSE_SHOULDER',
  'REVERSE_VALLEY',
  'FORWARD_PEAK',
  'FORWARD_OFF_PEAK',
  'FORWARD_SHOULDER',
  'FORWARD_VALLEY',
  'REVERSE_TOTAL',
  'FORWARD_TOTAL',
  'CURRENT_FORWARD_PEAK',
  'CURRENT_REVERSE_PEAK',
] as const;

const paramOptions = computed(() => {
  const params =
    props.deviceType === 'gauge' ? GAUGE_PARAMS : INVERTER_PARAMS;
  return params.map((p) => ({
    label: $t(`${DM}.history.${props.deviceType}.${p}`),
    value: p,
  }));
});

const selectedParam = ref<string>('');

const defaultRange = (): [any, any] => [
  dayjs().subtract(1, 'day').startOf('day'),
  dayjs(),
];

const range = ref<[any, any]>(defaultRange());

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

async function load() {
  if (!selectedParam.value) return;
  const [start, end] = range.value ?? [];
  const body = {
    deviceParameterEnum: selectedParam.value,
    endTime: end ? dayjs(end).format('YYYY-MM-DD HH:mm:ss') : '',
    sn: props.sn,
    startTime: start ? dayjs(start).format('YYYY-MM-DD HH:mm:ss') : '',
  };
  const data =
    props.deviceType === 'gauge'
      ? await getHistoryGaugeTable(body)
      : await getHistoryDev(body);
  const points = flattenHistorySeries(data);
  renderEcharts({
    dataZoom: [{ type: 'slider' }],
    grid: { bottom: 60, left: 60, right: 30, top: 30 },
    series: [
      {
        data: points.map((p) => p.value),
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: { rotate: 40 },
      data: points.map((p) => p.time),
      type: 'category',
    },
    yAxis: { type: 'value' },
  });
}

function reset() {
  selectedParam.value = paramOptions.value[0]?.value ?? '';
  range.value = defaultRange();
}

watch(
  () => props.deviceType,
  () => {
    reset();
    load();
  },
);

watch(
  () => props.sn,
  () => load(),
);

onMounted(() => {
  reset();
  load();
});
</script>

<template>
  <div class="py-2">
    <div class="mb-4 flex items-center">
      <Select
        v-model:value="selectedParam"
        :options="paramOptions"
        :placeholder="$t(`${DM}.history.parameter`)"
        style="width: 300px"
      />
      <RangePicker
        v-model:value="range"
        class="ml-3"
        show-time
        value-format="YYYY-MM-DD HH:mm:ss"
      />
      <Button class="ml-3" type="primary" @click="load">
        {{ $t(`${DM}.history.query`) }}
      </Button>
    </div>
    <EchartsUI ref="chartRef" height="460px" />
  </div>
</template>
