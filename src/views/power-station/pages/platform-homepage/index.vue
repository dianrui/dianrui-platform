<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import { computed, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Carousel,
  DatePicker,
  message,
  Progress,
  Segmented,
  Table,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import data from './data.json';
import FunnelChart from './funnel-chart.vue';

defineOptions({ name: 'PowerStationPlatformHomepage' });

const dashboard: any = data;
const monthValue = ref(dayjs('2026-10-01'));
const accuracy = ref<'MONTH' | 'YEAR'>('MONTH');
const metricMode = ref<'energyKwh' | 'serviceHours'>('serviceHours');
const selectedProvince = ref<string>();

function toUnit(
  raw: number | string,
  start = 0,
  units = ['kWh', 'MWh', 'GWh', 'TWh'],
) {
  let value = Number(raw) || 0;
  let index = start;
  while (value >= 10_000 && index < units.length - 1) {
    value /= 1000;
    index += 1;
  }
  return {
    unit: units[index],
    value: value.toFixed(2),
  };
}

function energyText(raw: number | string) {
  const item = toUnit(raw);
  return `${item.value} ${item.unit}`;
}

function capacityText(raw: number | string) {
  const item = toUnit(raw, 0, ['kWp', 'MWp', 'GWp', 'TWp']);
  return `${item.value} ${item.unit}`;
}

function progressPercent(raw: number | string) {
  return Math.max(0, Math.min(100, Math.round(Number(raw || 0) * 10_000) / 100));
}

const statistics = computed(() => dashboard.statistics?.data ?? {});
const provinceRows = computed<any[]>(() =>
  accuracy.value === 'MONTH'
    ? (dashboard.month?.data ?? [])
    : (dashboard.year?.data ?? []),
);
const managerRows = computed<any[]>(() =>
  accuracy.value === 'MONTH'
    ? (dashboard.managersMonth?.data ?? [])
    : (dashboard.managersYear?.data ?? []),
);

const stationMetric = computed(() => ({
  img: '/platform-homepage/stations.png',
  label: '电站数量',
  unit: '个',
  value: statistics.value.stationNum ?? 0,
}));

const capacityMetric = computed(() => {
  const item = toUnit(statistics.value.installcapacity, 0, [
    'kWp',
    'MWp',
    'GWp',
    'TWp',
  ]);
  return {
    img: '/platform-homepage/install.png',
    label: '装机容量',
    unit: item.unit,
    value: item.value,
  };
});

const productionMetrics = computed(() => {
  const yearGoal = toUnit(statistics.value.energyKwh);
  const yearCurrent = toUnit(statistics.value.energyKwhCurrentAsOfToday);
  const monthGoal = toUnit(statistics.value.energyKwhMonth);
  const monthCurrent = toUnit(
    statistics.value.energyKwhMonthCurrentAsOfToday,
  );
  return [
    {
      bg: '#E4E8FC',
      img: '/platform-homepage/year-goal.png',
      progress: null,
      title: '全年目标电量',
      unit: yearGoal.unit,
      value: yearGoal.value,
    },
    {
      bg: '#FFE6EC',
      color: '#F379BA',
      img: '/platform-homepage/year.png',
      progress: progressPercent(statistics.value.progressAsOfToday),
      title: '当年发电量',
      unit: yearCurrent.unit,
      value: yearCurrent.value,
    },
    {
      bg: '#DCFCE7',
      img: '/platform-homepage/month-goal.png',
      progress: null,
      title: '当月目标电量',
      unit: monthGoal.unit,
      value: monthGoal.value,
    },
    {
      bg: '#FDF4EB',
      color: '#FEA047',
      img: '/platform-homepage/month.png',
      progress: progressPercent(statistics.value.progressMonthAsOfToday),
      title: '当月发电量',
      unit: monthCurrent.unit,
      value: monthCurrent.value,
    },
  ];
});

const provincePages = computed(() => {
  const size = 9;
  const pages: any[][] = [];
  for (let index = 0; index < provinceRows.value.length; index += size) {
    pages.push(provinceRows.value.slice(index, index + size));
  }
  return pages;
});

const periodText = computed(() =>
  accuracy.value === 'YEAR'
    ? `${monthValue.value.format('YYYY')}年`
    : monthValue.value.format('YYYY年MM月'),
);

function modeLabel() {
  return metricMode.value === 'serviceHours' ? '满发' : '电量';
}

function provinceTargetValue(row: any) {
  return metricMode.value === 'serviceHours'
    ? Number(row.energyKwhAsOfTodayServiceHours || 0).toFixed(2)
    : (Number(row.energyKwhAsOfToday || 0) / 1000).toFixed(2);
}

function provinceCurrentValue(row: any) {
  return metricMode.value === 'serviceHours'
    ? Number(row.energyKwhCurrentAsOfTodayServiceHours || 0).toFixed(2)
    : (Number(row.energyKwhCurrentAsOfToday || 0) / 1000).toFixed(2);
}

function provinceUnit() {
  return metricMode.value === 'serviceHours' ? 'h' : 'MWh';
}

function selectProvince(province: string) {
  selectedProvince.value = province;
}

const siteRows = computed<any[]>(() => {
  if (!selectedProvince.value) {
    return [];
  }
  const source =
    accuracy.value === 'MONTH'
      ? dashboard.sites?.[selectedProvince.value]?.data
      : dashboard.sitesYear?.[selectedProvince.value]?.data;
  return source ?? [];
});

const siteColumns = computed<TableColumnsType>(() => {
  const targetColumns =
    metricMode.value === 'serviceHours'
      ? [
          {
            dataIndex: 'energyKwhAsOfTodayServiceHours',
            key: 'targetHours',
            title: `${accuracy.value === 'YEAR' ? '全年' : '当月'}目标满发(h)`,
            width: 110,
          },
          {
            dataIndex: 'energyKwhCurrentAsOfTodayServiceHours',
            key: 'currentHours',
            title: '当前达成满发(h)',
            width: 110,
          },
        ]
      : [
          {
            dataIndex: 'energyKwhAsOfToday',
            key: 'targetEnergy',
            title: `${accuracy.value === 'YEAR' ? '全年' : '当月'}目标电量(MWh)`,
            width: 130,
          },
          {
            dataIndex: 'energyKwhCurrentAsOfToday',
            key: 'currentEnergy',
            title: '当前达成电量(MWh)',
            width: 130,
          },
        ];
  return [
    {
      dataIndex: 'siteName',
      ellipsis: true,
      fixed: 'left',
      key: 'siteName',
      title: '电站名称',
      width: 190,
    },
    {
      dataIndex: 'installcapacity',
      key: 'installcapacity',
      title: '装机容量(kWp)',
      width: 110,
    },
    ...targetColumns,
    {
      dataIndex: 'progressAsOfToday',
      key: 'progressAsOfToday',
      title: '当前达成率',
      width: 100,
    },
  ] as TableColumnsType;
});

function exportCsv() {
  const source = selectedProvince.value ? siteRows.value : provinceRows.value;
  if (source.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const headers = selectedProvince.value
    ? ['电站名称', '装机容量(kWp)', '目标满发(h)', '当前达成满发(h)', '达成率']
    : ['省份', '电站数量', '装机容量(kWp)', '目标满发(h)', '当前达成率'];
  const rows = selectedProvince.value
    ? source.map((row) => [
        row.siteName,
        Number(row.installcapacity).toFixed(2),
        row.energyKwhAsOfTodayServiceHours,
        row.energyKwhCurrentAsOfTodayServiceHours,
        progressPercent(row.progressAsOfToday),
      ])
    : source.map((row) => [
        row.province,
        row.stationNum,
        Number(row.installcapacity).toFixed(2),
        row.energyKwhAsOfTodayServiceHours,
        progressPercent(row.progressAsOfToday),
      ]);
  const content = [headers, ...rows]
    .map((line) => line.map((cell) => `"${cell ?? ''}"`).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${content}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${selectedProvince.value || '全国省市'}发电数据-${periodText.value}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success('已导出');
}

function funnelItems(manager: any) {
  const total = Number(manager.normalTotal || 1);
  const item = (name: string, value: number, color: string) => ({
    color,
    name,
    proportion: Math.round((Number(value || 0) / total) * 1000) / 10,
    value: Number(value || 0),
  });
  return [
    item('优', manager.niceTotal, '#60D8AA'),
    item('良', manager.goodTotal, '#37B4D1'),
    item('中', manager.generalTotal, '#FFC371'),
    item('可', manager.differenceTotal, '#FFA176'),
    item('差', manager.noPowerGenerationTotal, '#FD716D'),
  ];
}

function siteValue(record: any, key: any) {
  const fieldMap: Record<string, string> = {
    currentEnergy: 'energyKwhCurrentAsOfToday',
    currentHours: 'energyKwhCurrentAsOfTodayServiceHours',
    targetEnergy: 'energyKwhAsOfToday',
    targetHours: 'energyKwhAsOfTodayServiceHours',
  };
  const raw = Number(record[fieldMap[String(key)] ?? ''] ?? 0);
  return String(key).includes('Energy')
    ? (raw / 1000).toFixed(2)
    : raw.toFixed(2);
}

function initials(name: string) {
  return String(name || '').slice(-2);
}
</script>

<template>
  <Page content-class="!p-4">
    <div class="platform-home">
      <div class="metrics-row">
        <div
          v-for="metric in [stationMetric, capacityMetric]"
          :key="metric.label"
          class="metric-card"
        >
          <div class="metric-info">
            <div class="metric-label">{{ metric.label }}</div>
            <div class="metric-value">
              {{ metric.value }}
              <span class="metric-unit">{{ metric.unit }}</span>
            </div>
          </div>
          <img :src="metric.img" :alt="metric.label" class="metric-image" />
        </div>

        <div class="metric-statistics-card">
          <div class="metric-stats">
            <div
              v-for="metric in productionMetrics"
              :key="metric.title"
              class="stat-item"
            >
              <div
                class="stat-icon"
                :style="{ backgroundColor: metric.bg }"
              >
                <img :src="metric.img" :alt="metric.title" />
              </div>
              <div class="stat-info">
                <div class="stat-title">{{ metric.title }}</div>
                <div class="stat-value">
                  {{ metric.value }}
                  <span class="stat-unit">{{ metric.unit }}</span>
                </div>
                <div v-if="metric.progress !== null" class="stat-progress">
                  <span>达成率：</span>
                  <Progress
                    :percent="metric.progress"
                    :show-info="false"
                    :stroke-color="metric.color"
                    size="small"
                  />
                  <span class="stat-percent">{{ metric.progress }}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="dashboard-content">
        <section class="dashboard-panel dashboard-panel--left">
          <div class="panel-header">
            <div class="panel-title">
              <IconifyIcon icon="lucide:map" class="panel-title-icon" />
              全国省市发电看板
            </div>
            <div class="panel-actions">
              <Segmented
                v-model:value="metricMode"
                :options="[
                  { label: '满发小时数', value: 'serviceHours' },
                  { label: '发电量', value: 'energyKwh' },
                ]"
                size="small"
              />
              <DatePicker
                v-if="accuracy === 'MONTH'"
                v-model:value="monthValue"
                :allow-clear="false"
                picker="month"
                size="small"
              />
              <Segmented
                v-model:value="accuracy"
                :options="[
                  { label: '年', value: 'YEAR' },
                  { label: '月', value: 'MONTH' },
                ]"
                size="small"
              />
              <Button size="small" type="primary" @click="exportCsv">
                <IconifyIcon icon="lucide:download" class="mr-1 size-3.5" />
                导出
              </Button>
            </div>
          </div>

          <template v-if="!selectedProvince">
            <div class="province-carousel">
              <Carousel
                arrows
                :autoplay="provincePages.length > 1"
                :autoplay-speed="5000"
                :dots="provincePages.length > 1"
              >
                <div
                  v-for="(page, pageIndex) in provincePages"
                  :key="pageIndex"
                  class="province-slide"
                >
                  <div class="province-grid">
                    <div
                      v-for="province in page"
                      :key="province.province"
                      class="province-card"
                      @click="selectProvince(province.province)"
                    >
                      <div class="province-title">
                        <IconifyIcon
                          icon="lucide:map-pin"
                          class="province-title-icon"
                        />
                        {{ province.province }}
                        <span class="province-badge">
                          {{ province.stationNum }}个
                        </span>
                      </div>
                      <div class="province-content">
                        <div class="province-row">
                          <span>装机容量：</span>
                          <span>
                            {{ capacityText(province.installcapacity) }}
                          </span>
                        </div>
                        <div class="province-row">
                          <span>
                            {{ accuracy === 'YEAR' ? '全年' : '当月' }}目标{{
                              modeLabel()
                            }}：
                          </span>
                          <span>
                            {{ provinceTargetValue(province) }}
                            <span class="unit">{{ provinceUnit() }}</span>
                          </span>
                        </div>
                        <div class="province-row">
                          <span>当前达成{{ modeLabel() }}：</span>
                          <span>
                            {{ provinceCurrentValue(province) }}
                            <span class="unit">{{ provinceUnit() }}</span>
                          </span>
                        </div>
                        <div class="province-row">
                          <span>当前达成率：</span>
                          <span
                            :class="
                              Number(province.progressAsOfToday) >= 1
                                ? 'is-reached'
                                : 'is-unreached'
                            "
                          >
                            {{ progressPercent(province.progressAsOfToday) }}%
                          </span>
                        </div>
                        <Progress
                          :percent="progressPercent(province.progressAsOfToday)"
                          :show-info="false"
                          :stroke-color="
                            Number(province.progressAsOfToday) >= 1
                              ? '#14A0E1'
                              : '#FE4F4F'
                          "
                          size="small"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Carousel>
            </div>
          </template>

          <template v-else>
            <div class="province-drilldown">
              <div class="drilldown-header">
                <div class="drilldown-crumb">
                  <a @click="selectedProvince = undefined">全国</a>
                  <span>/</span>
                  <span>{{ selectedProvince }}</span>
                  <span class="drilldown-period">{{ periodText }}</span>
                </div>
                <Button size="small" @click="selectedProvince = undefined">
                  返回全国
                </Button>
              </div>
              <Table
                :columns="siteColumns"
                :data-source="siteRows"
                :pagination="false"
                :scroll="{ x: 820, y: 520 }"
                row-key="siteUuid"
                size="small"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'installcapacity'">
                    {{ Number(record.installcapacity).toFixed(2) }}
                  </template>
                  <template
                    v-else-if="
                      [
                        'targetEnergy',
                        'currentEnergy',
                        'targetHours',
                        'currentHours',
                      ].includes(String(column.key))
                    "
                  >
                    {{ siteValue(record, column.key) }}
                  </template>
                  <template v-else-if="column.key === 'progressAsOfToday'">
                    <span
                      :style="{
                        color:
                          Number(record.progressAsOfToday) >= 1
                            ? '#52c41a'
                            : '#ff4d4f',
                      }"
                    >
                      {{ progressPercent(record.progressAsOfToday) }}%
                    </span>
                  </template>
                </template>
              </Table>
            </div>
          </template>
        </section>

        <section class="dashboard-panel dashboard-panel--right">
          <div class="panel-header">
            <div class="panel-title">
              <IconifyIcon icon="lucide:users" class="panel-title-icon" />
              运维经理看板
            </div>
            <div class="panel-actions">
              <DatePicker
                v-if="accuracy === 'MONTH'"
                v-model:value="monthValue"
                :allow-clear="false"
                picker="month"
                size="small"
              />
              <Segmented
                v-model:value="accuracy"
                :options="[
                  { label: '年', value: 'YEAR' },
                  { label: '月', value: 'MONTH' },
                ]"
                size="small"
              />
            </div>
          </div>

          <div class="manager-list">
            <div
              v-for="manager in managerRows"
              :key="manager.uuid || manager.id"
              class="manager-card"
            >
              <div class="manager-left">
                <div class="manager-header">
                  <div class="manager-avatar">
                    {{ initials(manager.fullName) }}
                  </div>
                  <div>
                    <div class="manager-name">{{ manager.fullName }}</div>
                    <div class="manager-desc">
                      <span class="manager-badge manager-badge--station">
                        电站数量：{{ manager.stationNum }}个
                      </span>
                      <span class="manager-badge manager-badge--capacity">
                        装机容量：{{
                          (Number(manager.installcapacity) / 1000).toFixed(2)
                        }}
                        MWp
                      </span>
                    </div>
                  </div>
                </div>
                <div class="manager-row">
                  <span>
                    {{ accuracy === 'YEAR' ? '全年' : '当月' }}目标电量：
                  </span>
                  <span>{{ energyText(manager.energyKwh) }}</span>
                </div>
                <div class="manager-row">
                  <span>当前目标电量：</span>
                  <span>{{ energyText(manager.energyKwhAsOfToday) }}</span>
                </div>
                <div class="manager-row">
                  <span>当前达成：</span>
                  <span>{{ energyText(manager.energyKwhCurrentAsOfToday) }}</span>
                </div>
                <div class="manager-row manager-progress-row">
                  <span>当前达成率：</span>
                  <Progress
                    :percent="progressPercent(manager.progressAsOfToday)"
                    :show-info="false"
                    :stroke-color="
                      Number(manager.progressAsOfToday) >= 1
                        ? '#0BBCAA'
                        : '#FE4F4F'
                    "
                    size="small"
                  />
                  <span
                    :class="
                      Number(manager.progressAsOfToday) >= 1
                        ? 'is-reached'
                        : 'is-unreached'
                    "
                  >
                    {{ progressPercent(manager.progressAsOfToday) }}%
                  </span>
                </div>
              </div>
              <div class="manager-funnel">
                <FunnelChart :items="funnelItems(manager)" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.platform-home {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: calc(100vh - 158px);
  min-height: 720px;
}

.metrics-row {
  display: flex;
  flex-shrink: 0;
  gap: 16px;
  height: 118px;
}

.metric-card {
  display: flex;
  flex: 0 0 18%;
  align-items: center;
  justify-content: space-between;
  padding: 14px 10px 14px 18px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #edf0f5;
  border-radius: 12px;
  box-shadow: 0 6px 12px rgb(15 23 42 / 5%);
}

.metric-info {
  min-width: 0;
}

.metric-label {
  margin-bottom: 6px;
  overflow: hidden;
  font-size: 15px;
  color: #8e8e93;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.metric-value {
  overflow: hidden;
  font-size: 24px;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.metric-unit {
  margin-left: 4px;
  font-size: 15px;
  font-weight: 400;
  color: #8e8e93;
}

.metric-image {
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  object-fit: contain;
}

.metric-statistics-card {
  flex: 1;
  min-width: 0;
  padding: 12px 16px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 6px 12px rgb(15 23 42 / 5%);
}

.metric-stats {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  height: 100%;
}

.stat-item {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  min-width: 0;
}

.stat-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 9px;
  border-radius: 14px;
}

.stat-icon img {
  width: 42px;
  height: 42px;
  object-fit: contain;
}

.stat-info {
  min-width: 0;
}

.stat-title {
  overflow: hidden;
  font-size: 14px;
  color: #8e8e93;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stat-value {
  overflow: hidden;
  font-size: 22px;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stat-unit {
  margin-left: 3px;
  font-size: 13px;
  font-weight: 400;
  color: #8e8e93;
}

.stat-progress {
  display: flex;
  gap: 5px;
  align-items: center;
  margin-top: 3px;
  font-size: 12px;
  color: #575757;
  white-space: nowrap;
}

.stat-progress :deep(.ant-progress) {
  flex: 1;
  min-width: 40px;
  margin: 0;
}

.stat-percent {
  flex-shrink: 0;
}

.dashboard-content {
  display: flex;
  flex: 1;
  gap: 16px;
  min-height: 0;
}

.dashboard-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 12px 16px;
  overflow: hidden;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgb(15 23 42 / 4%);
}

.dashboard-panel--left {
  flex: 0 0 58%;
  min-width: 820px;
}

.dashboard-panel--right {
  flex: 1;
}

.panel-header {
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
}

.panel-title {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #111827;
  white-space: nowrap;
}

.panel-title-icon {
  width: 18px;
  height: 18px;
  color: #14a0e1;
}

.panel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
}

.province-carousel {
  flex: 1;
  min-height: 0;
  padding: 10px 12px 28px;
  margin-top: 8px;
  overflow: hidden;
  background: #f5f5f5;
  border-radius: 12px;
}

.province-carousel :deep(.slick-slider),
.province-carousel :deep(.slick-list),
.province-carousel :deep(.slick-track) {
  height: 100%;
}

.province-carousel :deep(.slick-slide > div) {
  height: 100%;
}

.province-carousel :deep(.slick-dots) {
  bottom: 2px;
}

.province-carousel :deep(.slick-dots li button) {
  background: #94a3b8;
  opacity: 0.65;
}

.province-carousel :deep(.slick-dots li.slick-active button) {
  background: #14a0e1;
  opacity: 1;
}

.province-carousel :deep(.slick-arrow) {
  z-index: 3;
  color: #14a0e1;
}

.province-slide {
  height: 100%;
  padding-bottom: 18px;
}

.province-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 14px;
  height: 100%;
}

.province-card {
  min-height: 0;
  padding: 8px 16px;
  cursor: pointer;
  background: #fff;
  border-left: 4px solid #14a0e1;
  border-radius: 14px;
  box-shadow: 0 2px 10px rgb(15 23 42 / 7%);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.province-card:hover {
  box-shadow: 0 6px 18px rgb(20 160 225 / 18%);
  transform: translateY(-2px);
}

.province-title {
  display: flex;
  gap: 5px;
  align-items: center;
  font-size: 17px;
  font-weight: 600;
  color: #111827;
}

.province-title-icon {
  width: 16px;
  height: 16px;
  color: #14a0e1;
}

.province-badge {
  padding: 3px 8px;
  margin-left: auto;
  font-size: 12px;
  font-weight: 500;
  color: #14a0e1;
  background: rgb(20 160 225 / 10%);
  border-radius: 14px;
}

.province-content {
  margin-top: 6px;
}

.province-row {
  display: flex;
  justify-content: space-between;
  height: 23px;
  font-size: 13px;
  color: #4b5563;
}

.province-row span:first-child {
  flex-shrink: 0;
  color: #6b7280;
}

.province-row span:last-child {
  font-weight: 500;
  color: #111827;
}

.unit {
  margin-left: 2px;
  font-size: 11px;
  color: #8e8e93;
}

.is-reached {
  color: #0bbcba !important;
}

.is-unreached {
  color: #fe4f4f !important;
}

.province-content :deep(.ant-progress) {
  margin: 2px 0 0;
}

.province-drilldown {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  margin-top: 8px;
}

.drilldown-header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.drilldown-crumb {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 13px;
  color: #8c8c8c;
}

.drilldown-crumb a {
  color: #1677ff;
  cursor: pointer;
}

.drilldown-period {
  margin-left: 8px;
  color: #595959;
}

.manager-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: 8px;
  margin-top: 8px;
  overflow-y: auto;
  background: #f5f5f5;
  border-radius: 12px;
}

.manager-card {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #fff;
  border: 1px solid #0bbcaa;
  border-radius: 16px;
}

.manager-left {
  flex: 1;
  min-width: 0;
  max-width: calc(100% - 210px);
}

.manager-header {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 4px;
}

.manager-avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  font-size: 20px;
  font-weight: 600;
  color: #0b7285;
  background: linear-gradient(135deg, #d9fbf5, #b2f2e5);
  border-radius: 50%;
  box-shadow: 0 0 10px rgb(0 0 0 / 10%);
}

.manager-name {
  font-size: 17px;
  font-weight: 600;
  color: #111827;
}

.manager-desc {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 3px;
  font-size: 11px;
}

.manager-badge {
  padding: 2px 7px;
  border-radius: 10px;
}

.manager-badge--station {
  color: #1e40af;
  background: #dbeafe;
}

.manager-badge--capacity {
  color: #166534;
  background: #dcfce7;
}

.manager-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  line-height: 20px;
  color: #6b7280;
}

.manager-row span:last-child {
  font-weight: 500;
  color: #111827;
}

.manager-progress-row {
  display: flex;
  gap: 6px;
  align-items: center;
}

.manager-progress-row :deep(.ant-progress) {
  flex: 1;
  min-width: 40px;
  margin: 0;
}

.manager-progress-row span:last-child {
  flex-shrink: 0;
  font-size: 18px;
  font-weight: 700;
}

.manager-funnel {
  flex-shrink: 0;
  width: 200px;
  height: 138px;
  transform: scale(0.82);
  transform-origin: right center;
}

@media (max-width: 1440px) {
  .dashboard-panel--left {
    min-width: 0;
  }

  .metric-image {
    width: 70px;
    height: 70px;
  }

  .stat-icon img {
    width: 34px;
    height: 34px;
  }
}
</style>
