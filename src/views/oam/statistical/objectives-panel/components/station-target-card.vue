<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { ObjectiveApi } from '#/api/oam/statistic/objectives';

import { computed, onMounted, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Progress, Tag, Tooltip } from 'ant-design-vue';

import { Pencil } from '@vben/icons';

import { $t } from '#/locales';

defineOptions({ name: 'ObjectiveStationCard' });

const props = defineProps<{
  station: ObjectiveApi.StatisticStation;
}>();

const emit = defineEmits<{ edit: [station: ObjectiveApi.StatisticStation] }>();

const TP = 'statistical.objectivesPanel';

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const COLOR = {
  actual: '#4EC4F3',
  progressDown: '#FE4F4F',
  progressUp: '#36CFC9',
  target: '#6968FD',
};

const months = computed(() => props.station.items ?? []);

const percent = computed(() => Number(props.station.progress ?? 0) * 100);

const trendUp = computed(() => Number(props.station.samePeriodLastYear ?? 0) >= 0);

const tickets = computed(() =>
  (props.station.workStatisticList ?? []).map((item) => ({
    desc: item.workOrderTypeDesc,
    value: Number(item.processing || 0) + Number(item.unstarted || 0),
  })),
);

const exceptions = computed(() => props.station.factorList ?? []);

function formatTooltip(raw: any) {
  const params = Array.isArray(raw) ? raw : [raw];
  const first = params[0];
  if (!first) {
    return '';
  }
  const index = first.dataIndex;
  const target = Number(months.value[index]?.energyKwhTarget ?? 0);
  const actual = Number(months.value[index]?.energyKwh ?? 0);
  const rate = Number(months.value[index]?.progress ?? 0);
  const rateColor = rate >= 1 ? COLOR.progressUp : COLOR.progressDown;
  const dot = (color: string) =>
    `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:8px;"></span>`;
  return `
    <div style="margin-bottom:8px;font-weight:bold;font-size:14px;">${first.name}</div>
    <div style="display:flex;align-items:center;margin-bottom:4px;">${dot(COLOR.target)}<div>当月发电目标：<span style="color:${COLOR.target};font-weight:bold;">${(target / 1000).toFixed(2)} MWh</span></div></div>
    <div style="display:flex;align-items:center;margin-bottom:8px;">${dot(COLOR.actual)}<div>当月发电完成：<span style="color:${COLOR.actual};font-weight:bold;">${(actual / 1000).toFixed(2)} MWh</span></div></div>
    <div style="display:flex;align-items:center;margin-bottom:8px;">${dot(rateColor)}<div>当月达成率：<span style="color:${rateColor};font-weight:bold;">${(rate * 100).toFixed(2)}%</span></div></div>
  `;
}

async function renderChart() {
  const list = months.value;
  if (list.length === 0) {
    return;
  }
  await renderEcharts({
    backgroundColor: 'transparent',
    grid: { bottom: 0, containLabel: true, left: 0, right: 2, top: 8 },
    legend: { show: false },
    series: [
      {
        barWidth: '13',
        data: list.map((item) => ({
          itemStyle: { color: COLOR.actual },
          value: Number(item.energyKwh ?? 0),
        })),
        itemStyle: { borderRadius: [10, 10, 0, 0] },
        label: {
          fontSize: 10,
          formatter: (item: any) => Number(item.value).toFixed(1),
          position: 'top',
        },
        showBackground: true,
        type: 'bar',
      },
      {
        color: COLOR.target,
        data: list.map((item) => ({ value: Number(item.energyKwhTarget ?? 0) })),
        itemStyle: { borderWidth: 2 },
        label: {
          fontSize: 10,
          formatter: (item: any) => Number(item.value).toFixed(1),
          position: 'top',
        },
        lineStyle: { type: 'dashed', width: 1 },
        smooth: false,
        symbol: 'circle',
        symbolSize: 5,
        type: 'line',
      },
    ],
    tooltip: {
      confine: true,
      formatter: (params: any) => formatTooltip(params),
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: { color: '#8c8c8c' },
      axisTick: { alignWithLabel: false },
      data: list.map((_, index) => `${index + 1}月`),
      type: 'category',
    },
    yAxis: [
      {
        alignTicks: true,
        axisLabel: {
          formatter: (value: number) => `${Number(value) / 1000}`,
          color: '#8c8c8c',
        },
        splitLine: { lineStyle: { color: '#f0f0f0' }, show: true },
        type: 'value',
      },
    ],
  });
}

onMounted(renderChart);
watch(() => props.station, renderChart, { deep: true });
</script>

<template>
  <div class="station-card">
    <div class="station-card__top">
      <div class="station-card__top-left">
        <div class="station-card__icon">🏭</div>
        <div>
          <div class="station-card__name">
            {{ station.siteName || '未命名电站' }}
          </div>
          <div class="station-card__meta">
            <Tag>{{ $t(`${TP}.monthTag`, { months: station.numOfMonthsOnline || 0 }) }}</Tag>
          </div>
        </div>
      </div>
      <div class="station-card__goal">
        <span>
          {{ $t(`${TP}.capacity`) }}
          <strong class="station-card__number">
            {{ Number(station.installcapacity).toFixed(2) }}
          </strong>
          kWp
        </span>
        <span>
          {{ $t(`${TP}.yearTarget`) }}
          <strong class="station-card__number">
            {{ (Number(station.energyKwhTarget) / 1000).toFixed(2) }}
          </strong>
          MWh
        </span>
        <span>
          {{ $t(`${TP}.hoursTarget`) }}
          <strong class="station-card__number">
            {{ station.serviceHoursTarget || 0 }}
          </strong>
          h
        </span>
      </div>
    </div>

    <div class="station-card__body">
      <div class="station-card__chart">
        <EchartsUI ref="chartRef" height="200px" />
      </div>

      <div class="station-card__stats">
        <div class="station-card__ring">
          <Progress
            :format="() => ''"
            :percent="percent"
            :size="160"
            :stroke-color="percent >= 100 ? COLOR.progressUp : COLOR.progressDown"
            type="circle"
          />
          <div class="station-card__ring-info">
            <div
              class="station-card__num"
              :style="{
                color: percent >= 100 ? COLOR.progressUp : COLOR.progressDown,
              }"
            >
              {{ percent.toFixed(2) }}%
            </div>
            <div class="station-card__lbl">{{ $t(`${TP}.progress`) }}</div>
          </div>
        </div>

        <div class="station-card__figures">
          <div class="station-card__figure">
            <span class="station-card__lbl">{{ $t(`${TP}.yearActual`) }}</span>
            <span class="station-card__num">
              {{ (Number(station.energyKwh || 0) / 1000).toFixed(2) }}
              <span class="station-card__unit">MWh</span>
            </span>
          </div>
          <div class="station-card__figure">
            <span class="station-card__lbl">{{ $t(`${TP}.hoursActual`) }}</span>
            <span class="station-card__num">
              {{ station.serviceHours || 0 }}
              <span class="station-card__unit">h</span>
            </span>
          </div>
          <div class="station-card__figure">
            <span class="station-card__lbl">{{ $t(`${TP}.samePeriod`) }}</span>
            <span
              :class="[
                'station-card__num',
                trendUp ? 'is-trend-up' : 'is-trend-down',
              ]"
            >
              {{ trendUp ? '↑' : '↓' }}
              {{
                Math.abs(Number(station.samePeriodLastYear || 0) * 100).toFixed(2)
              }}%
            </span>
          </div>
        </div>
      </div>

      <div class="station-card__exception">
        <div>
          <div class="station-card__exception-title">
            ⚠️ {{ $t(`${TP}.exceptionTitle`) }}
            <a class="station-card__edit" @click="emit('edit', station)">
              <Tooltip title="编辑情况说明">
                <Pencil class="size-3.5" />
              </Tooltip>
            </a>
          </div>
          <ul class="station-card__exception-list">
            <li
              v-for="(item, index) in exceptions"
              :key="index"
              class="station-card__exception-item"
            >
              <span class="station-card__exception-factor">
                {{ item.exceptionFactorDesc || '异常' }} ：
              </span>
              <Tooltip :title="item.remark || '待处理'">
                <span class="station-card__exception-remark">
                  {{ item.remark || '待处理' }}
                </span>
              </Tooltip>
            </li>
            <li v-if="exceptions.length === 0" style="color: #aaa">
              {{ $t(`${TP}.noException`) }}
            </li>
          </ul>
        </div>
        <div class="station-card__tickets">
          <div v-for="item in tickets" :key="item.desc">
            <span>{{ item.desc }}</span
            >：<strong>{{ item.value }}</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.station-card {
  padding: 0 24px;
  background: #fff;
  border: 1px solid #eef2f8;
  border-radius: 14px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 2%);
  transition:
    transform 0.1s,
    box-shadow 0.2s;
}

.station-card:hover {
  box-shadow: 0 8px 24px rgb(0 20 40 / 8%);
  transform: translateY(-2px);
}

.station-card__top {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0 12px;
  border-bottom: 1px dashed #e4eaf2;
}

.station-card__top-left {
  display: flex;
  gap: 16px;
  align-items: center;
}

.station-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  font-size: 20px;
  color: #3b7cff;
  background: #eef4fe;
  border-radius: 10px;
}

.station-card__name {
  font-size: 17px;
  font-weight: 700;
  color: #0a1a2f;
}

.station-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
  font-size: 12px;
  color: #5a6d7e;
}

.station-card__meta :deep(.ant-tag) {
  margin: 0;
  padding: 2px 12px;
  font-size: 12px;
  color: #2c4a7c;
  background: #f0f4fc;
  border: none;
  border-radius: 12px;
}

.station-card__goal {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  font-size: 14px;
  color: #5a6d7e;
}

.station-card__goal strong {
  font-weight: 600;
  color: #1a2332;
}

.station-card__number {
  font-size: 18px;
}

.station-card__body {
  display: flex;
  gap: 60px;
  align-items: stretch;
  min-width: 0;
  padding: 16px 0;
}

.station-card__chart {
  flex-grow: 1;
  width: calc(55% - 216px);
}

.station-card__stats {
  display: flex;
  flex-direction: row;
  gap: 36px;
  align-items: center;
  justify-content: center;
  width: max-content;
}

.station-card__ring {
  position: relative;
}

.station-card__ring-info {
  position: absolute;
  top: 50%;
  left: 50%;
  text-align: center;
  transform: translate(-50%, -50%);
}

.station-card__ring-info .station-card__num {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.3;
}

.station-card__lbl {
  display: block;
  margin-top: 2px;
  font-size: 14px;
  color: #7a8b9f;
}

.station-card__figures {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px 16px;
  align-content: center;
  border-radius: 10px;
}

.station-card__figure {
  flex-shrink: 0;
  padding: 4px 0;
  text-align: center;
}

.station-card__figure .station-card__lbl {
  margin-top: 0;
}

.station-card__figure .station-card__num {
  display: block;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  color: #0a1a2f;
}

.station-card__unit {
  margin-left: 2px;
  font-size: 12px;
  font-weight: 400;
  color: #7a8b9f;
}

.is-trend-up {
  color: #fe4f4f !important;
}

.is-trend-down {
  color: #00bf8f !important;
}

.station-card__exception {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: calc(45% - 216px);
  padding: 12px 16px 14px;
  overflow: hidden;
  font-size: 14px;
  background: #fdf8f4;
  border: 1px solid #f0e8e0;
  border-left: 3px solid #f5a623;
  border-radius: 10px;
}

.station-card__exception-title {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #b07d3a;
}

.station-card__edit {
  color: #858a8a;
  cursor: pointer;
}

.station-card__exception-list {
  flex: 0 0 auto;
  padding: 0;
  margin: 0 0 8px;
  list-style: none;
}

.station-card__exception-list li {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 5px 2px;
  font-size: 14px;
  color: #4a3f33;
}

.station-card__exception-factor {
  flex-shrink: 0;
}

.station-card__exception-remark {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.station-card__tickets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  justify-content: space-around;
  padding-top: 12px;
  margin-top: 4px;
  font-size: 13px;
  color: #4a3f33;
  border-top: 1px solid #eee3d8;
}

.station-card__tickets strong {
  font-weight: 700;
  color: #1a2332;
}

@media (max-width: 1400px) {
  .station-card__body {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .station-card__chart {
    width: auto;
  }

  .station-card__exception {
    grid-column: span 2;
    width: auto;
  }
}

@media (max-width: 768px) {
  .station-card {
    padding: 16px;
  }

  .station-card__body {
    grid-template-columns: 1fr;
  }

  .station-card__exception {
    grid-column: span 1;
  }

  .station-card__top {
    flex-direction: column;
    align-items: flex-start;
  }

  .station-card__goal {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 480px) {
  .station-card__figures {
    grid-template-columns: 1fr 1fr;
    gap: 4px 8px;
    padding: 8px 10px;
  }

  .station-card__figure .station-card__num {
    font-size: 16px;
  }

  .station-card__stats {
    gap: 12px;
  }
}
</style>
