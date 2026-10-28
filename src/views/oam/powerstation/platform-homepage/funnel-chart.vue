<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

const props = defineProps<{
  items: Array<{
    color: string;
    name: string;
    proportion: number;
    value: number;
  }>;
}>();

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

function render() {
  const data = (props.items ?? []).map((item) => ({
    ...item,
    actualValue: item.value,
    itemStyle: { color: item.color },
    value: 500,
  }));
  renderEcharts({
    series: [
      {
        data,
        gap: 0,
        height: '100%',
        itemStyle: {
          borderColor: 'transparent',
          borderWidth: 0,
          shadowBlur: 8,
          shadowColor: 'rgba(15, 23, 42, 0.12)',
          shadowOffsetX: 1,
          shadowOffsetY: 2,
        },
        label: {
          color: '#fff',
          fontSize: 10,
          formatter: (params: any) =>
            `${params.name} ${params.data.proportion}%`,
          position: 'inside',
        },
        labelLine: { show: false },
        left: '0%',
        maxSize: '100%',
        minSize: '25%',
        sort: 'none',
        top: 0,
        type: 'funnel',
        width: '100%',
      },
    ],
    tooltip: {
      backgroundColor: 'rgba(255, 255, 255, 0.96)',
      borderColor: '#e5e7eb',
      formatter: (params: any) =>
        `${params.name}<br/>组串数量：${params.data.value} 串<br/>比例：${params.data.proportion}%`,
      trigger: 'item',
    },
  });
}

onMounted(render);

watch(
  () => props.items,
  () => render(),
  { deep: true },
);
</script>

<template>
  <EchartsUI ref="chartRef" height="138px" width="260px" />
</template>
