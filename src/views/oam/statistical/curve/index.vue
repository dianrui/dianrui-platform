<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Button, DatePicker, Select } from 'ant-design-vue';

import { getPowerstationList } from '#/api/oam/powerstation/device';
import { getCurve } from '#/api/oam/statistic';
import { $t } from '#/locales';

defineOptions({ name: 'StatisticalCurve' });

const CV = 'statistical.curve';

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const selectedNames = ref<string[]>([]);
const selectedDateRange = ref<any>();
const stations = ref<Array<{ name: string; province?: string }>>([]);

const stationOptions = computed(() => {
  const groups = new Map<string, Array<{ label: string; value: string }>>();
  for (const station of stations.value) {
    const province = station.province || '其他';
    if (!groups.has(province)) {
      groups.set(province, []);
    }
    groups.get(province)!.push({ label: station.name, value: station.name });
  }
  return [...groups.entries()].map(([province, options]) => ({
    label: `${province} ${options.length}`,
    options,
  }));
});

function renderEmpty() {
  renderEcharts({
    series: [],
    tooltip: { trigger: 'axis' },
    xAxis: { data: [], type: 'category' },
    yAxis: { type: 'value' },
  });
}

async function load() {
  const data = await getCurve(selectedNames.value);
  const days = data?.days ?? [];
  const series = data?.series ?? [];
  renderEcharts({
    legend: {},
    series: series.map((s) => ({
      data: s.data,
      name: s.name,
      smooth: true,
      type: 'line',
    })),
    tooltip: { trigger: 'axis' },
    xAxis: { data: days, type: 'category' },
    yAxis: { type: 'value' },
  });
}

function handleReset() {
  selectedNames.value = [];
  selectedDateRange.value = [];
  renderEmpty();
}

onMounted(async () => {
  stations.value = (await getPowerstationList()) ?? [];
  renderEmpty();
});
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card flex h-full flex-col rounded-md p-3">
      <div class="mb-3 flex flex-wrap items-center gap-3">
        <span class="text-sm">{{ $t(`${CV}.station`) }}</span>
        <Select
          v-model:value="selectedNames"
          allow-clear
          mode="multiple"
          :options="stationOptions"
          :placeholder="$t(`${CV}.stationPlaceholder`)"
          style="width: 280px"
        />
        <span class="text-sm">{{ $t(`${CV}.timeLabel`) }}</span>
        <DatePicker
          v-model:value="selectedDateRange"
          :placeholder="$t(`${CV}.datePlaceholder`)"
          style="width: 200px"
          value-format="YYYY-MM-DD"
        />
        <Button @click="handleReset">{{ $t(`${CV}.reset`) }}</Button>
        <Button type="primary" @click="load">{{ $t(`${CV}.query`) }}</Button>
      </div>
      <div class="min-h-0 flex-1">
        <EchartsUI ref="chartRef" height="100%" />
      </div>
      <div class="text-muted-foreground mt-2 text-xs">
        <p>1. {{ $t(`${CV}.tip1`) }}</p>
        <p>2. {{ $t(`${CV}.tip2`) }}</p>
      </div>
    </div>
  </Page>
</template>
