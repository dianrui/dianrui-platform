<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { getDryBrushRobotDetails } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

defineOptions({ name: 'DeviceMonitorRobotReport' });

const DM = 'monitor.deviceMonitor';

const report = ref<MonitorApi.RobotReport | null>(null);

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen) {
    if (!isOpen) {
      report.value = null;
      return;
    }
    const { id } = modalApi.getData<{ id: string }>();
    const data = await getDryBrushRobotDetails(id);
    report.value = data;
    modalApi.setState({
      title: `${$t(`${DM}.robot.time`)}：${data.cleanStartTime} — ${data.cleanEndTime}`,
    });
    renderEcharts({
      grid: { bottom: 40, left: 50, right: 30, top: 40 },
      series: [
        {
          barWidth: 60,
          data: [data.agoPowerGeneration, data.afterPowerGeneration],
          itemStyle: { color: '#1677ff' },
          label: { position: 'top', show: true },
          type: 'bar',
        },
      ],
      tooltip: { trigger: 'axis' },
      xAxis: {
        data: [$t(`${DM}.robot.before`), $t(`${DM}.robot.after`)],
        type: 'category',
      },
      yAxis: { name: 'kWh', type: 'value' },
    });
  },
});
</script>

<template>
  <Modal class="w-[560px]" title="">
    <div class="py-2">
      <EchartsUI ref="chartRef" height="320px" />
      <div
        v-if="report"
        class="mt-3 text-center text-sm font-medium text-red-500"
      >
        {{ $t(`${DM}.robot.efficiency`) }}：{{
          (report.efficiency * 100).toFixed(1)
        }}%
      </div>
    </div>
  </Modal>
</template>
