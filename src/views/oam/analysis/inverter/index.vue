<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { AnalysisApi } from '#/api/oam/analysis';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { TabPane, Tabs } from 'ant-design-vue';

import { getInverterChart } from '#/api/oam/analysis';
import { $t } from '#/locales';

defineOptions({ name: 'AnalysisInverter' });

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const chartData = ref<AnalysisApi.InverterChart>();
const activeTab = ref('power');

function renderChart() {
  const data = chartData.value;
  if (!data) {
    return;
  }
  const time = data.time ?? [];

  if (activeTab.value === 'efficiency') {
    // 转换效率
    renderEcharts({
      grid: {
        bottom: '3%',
        containLabel: true,
        left: '3%',
        right: '4%',
        top: '12%',
      },
      series: [
        {
          data: data.transferEfficiency ?? [],
          name: $t('analysis.inverter.transferEfficiency'),
          smooth: true,
          type: 'line',
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: { data: time, type: 'category' },
      yAxis: { type: 'value' },
    });
  } else if (activeTab.value === 'dispersion') {
    // 组串电流离散度
    renderEcharts({
      grid: {
        bottom: '3%',
        containLabel: true,
        left: '3%',
        right: '4%',
        top: '12%',
      },
      series: [
        {
          data: data.stringCurrentDispersion ?? [],
          name: $t('analysis.inverter.stringCurrentDispersion'),
          smooth: true,
          type: 'line',
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: { data: time, type: 'category' },
      yAxis: { type: 'value' },
    });
  } else {
    // 电量：理论功率 / 实际功率
    renderEcharts({
      grid: {
        bottom: '3%',
        containLabel: true,
        left: '3%',
        right: '4%',
        top: '12%',
      },
      legend: {},
      series: [
        {
          data: data.theoreticalPower ?? [],
          name: $t('analysis.inverter.theoreticalPower'),
          smooth: true,
          type: 'line',
        },
        {
          data: data.actualPower ?? [],
          name: $t('analysis.inverter.actualPower'),
          smooth: true,
          type: 'line',
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: { data: time, type: 'category' },
      yAxis: { type: 'value' },
    });
  }
}

function handleTabChange(name: string | number) {
  activeTab.value = String(name);
  renderChart();
}

onMounted(async () => {
  const data = await getInverterChart();
  chartData.value = data;
  renderChart();
});
</script>

<template>
  <Page>
    <div class="bg-card rounded-md p-4">
      <Tabs :active-key="activeTab" size="small" @change="handleTabChange">
        <TabPane key="power" :tab="$t('analysis.inverter.powerTab')" />
        <TabPane
          key="efficiency"
          :tab="$t('analysis.inverter.efficiencyTab')"
        />
      </Tabs>
      <EchartsUI ref="chartRef" height="460px" />
    </div>
  </Page>
</template>
