<script lang="ts" setup>
import type { EchartsUIType, ECOption } from '@vben/plugins/echarts';

import { onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Card } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    height?: number;
    option: ECOption;
    title?: string;
  }>(),
  {
    height: 300,
    title: '',
  },
);

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

onMounted(() => {
  renderEcharts(props.option);
});

watch(
  () => props.option,
  (option) => renderEcharts(option),
  { deep: true },
);
</script>

<template>
  <Card :bordered="false" class="h-full rounded-xl shadow-sm" :title="title">
    <EchartsUI ref="chartRef" :height="`${height}px`" />
  </Card>
</template>
