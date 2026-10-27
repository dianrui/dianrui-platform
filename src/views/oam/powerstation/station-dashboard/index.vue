<script lang="ts" setup>
import type { DashboardApi } from '#/api/oam/powerstation/dashboard';
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, ref, watch } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  Input,
  message,
  Select,
  Table,
  TabPane,
  Tabs,
  Tag,
} from 'ant-design-vue';

import {
  getAreaAnalysisData,
  getCleanLogPage,
  getEnergyFlowData,
  getForecast,
  getGeneratedPowerOfInverter,
  getGeneratedPowerOfStation,
  getMonitorStationList,
  getPowerGenerationHistory,
  getStationByUuid,
  syncStationHistoryData,
  updateCleanLog,
} from '#/api/oam/powerstation/dashboard';
import { getMonitorDevicesByStation } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

import AofeiIcon from './components/aofei-icon.vue';

defineOptions({ name: 'PowerStationDashboard' });

const DM = 'powerstation.dashboard';
const DEFAULT_STATION_UUID = 'ps-0006';


const stations = ref<DashboardApi.MapStation[]>([]);
const selectedUuid = ref('');
const activeProvince = ref('');
const stationKeyword = ref('');

const station = ref<DashboardApi.StationInfo | null>(null);
const dayStat = ref<DashboardApi.DayStat | null>(null);
const energy = ref<DashboardApi.EnergyFlow | null>(null);
const forecast = ref<DashboardApi.ForecastDay[]>([]);
const cleanRows = ref<DashboardApi.CleanLogRow[]>([]);
const cleanTotal = ref(0);
const cleanPage = ref(1);
const cleanPageSize = 5;

const powerTab = ref('station');
const powerRange = ref<'day' | 'month'>('day');
const inverterOptions = ref<Array<{ label: string; value: string }>>([]);
const inverterSn = ref('');

const historyPeriod = ref<'all' | 'month' | 'year'>('month');
const historyMonth = ref('2026-10');
const historyRows = ref<DashboardApi.HistoryRow[]>([]);
const powerDate = ref(today());
const powerMonth = ref('2026-10');

const powerChartRef = ref<EchartsUIType>();
const historyChartRef = ref<EchartsUIType>();
const { renderEcharts: renderPowerChart } = useEcharts(powerChartRef);
const { renderEcharts: renderHistoryChart } = useEcharts(historyChartRef);

const provinceOptions = computed(() => {
  const set = new Set<string>();
  for (const s of stations.value) {
    if (s.province) {
      set.add(s.province);
    }
  }
  return [...set];
});

const visibleStations = computed(() => {
  const keyword = stationKeyword.value.trim().toLowerCase();
  return stations.value.filter((s) => {
    const matchProvince =
      !activeProvince.value ||
      activeProvince.value === $t(`${DM}.allProvinces`) ||
      s.province === activeProvince.value;
    const matchKeyword =
      !keyword || s.name.toLowerCase().includes(keyword);
    return matchProvince && matchKeyword;
  });
});

const selectedMeta = computed(
  () => stations.value.find((s) => s.uuid === selectedUuid.value) ?? null,
);

const selectedStationName = computed(
  () => station.value?.name ?? selectedMeta.value?.name ?? '',
);

const installCapacity = computed(
  () => station.value?.installcapacity ?? selectedMeta.value?.installcapacity ?? 0,
);

const statusTag = computed(() => {
  const online = (selectedMeta.value?.status ?? 'Normal') !== 'Offline';
  return {
    color: online ? 'success' : 'default',
    label: online
      ? $t('powerstation.enum.alarmstate.Normal')
      : $t('powerstation.enum.alarmstate.Offline'),
  };
});

const powerPercent = computed(() => {
  const p = energy.value?.p ?? 0;
  const cap = energy.value?.installCapacity ?? 0;
  return cap ? ((p / cap) * 100).toFixed(2) : '0.00';
});

const kpiList = computed(() => [
  {
    precision: 2,
    suffix: 'kWh',
    title: $t(`${DM}.dayGeneration`),
    value: dayStat.value?.actualElectricityGeneration,
  },
  {
    precision: 2,
    suffix: 'h',
    title: $t(`${DM}.dayEffectiveHours`),
    value: dayStat.value?.effectiveHourUtilization,
  },
  {
    precision: 2,
    suffix: 'kWh',
    title: $t(`${DM}.dayTheoretical`),
    value: dayStat.value?.theoreticalPowerGeneration,
  },
  {
    precision: 2,
    suffix: 'h',
    title: $t(`${DM}.dayPeakSunHours`),
    value: dayStat.value?.solarIrradiance,
  },
  {
    precision: 2,
    suffix: '%',
    title: $t(`${DM}.dayPr`),
    value: dayStat.value?.pr,
  },
]);

const periodLabel = computed(() => {
  if (historyPeriod.value === 'year') {
    return $t(`${DM}.year`);
  }
  if (historyPeriod.value === 'all') {
    return $t(`${DM}.all`);
  }
  return $t(`${DM}.month`);
});

const historyStats = computed(() => {
  let latest = historyRows.value.at(-1)?.powerGeneration ?? 0;
  if (historyPeriod.value === 'month') {
    latest =
      historyRows.value.find((row) => row.date === historyMonth.value)
        ?.powerGeneration ?? latest;
  } else if (historyPeriod.value === 'year') {
    const latestYear = String(historyRows.value.at(-1)?.date ?? '').slice(0, 4);
    latest = historyRows.value
      .filter((row) => String(row.date).startsWith(latestYear))
      .reduce((sum, row) => sum + row.powerGeneration, 0);
  } else if (historyPeriod.value === 'all') {
    latest = historyRows.value.reduce(
      (sum, row) => sum + row.powerGeneration,
      0,
    );
  }
  const cap = installCapacity.value || 1;
  const coal = (latest * 0.4) / 1000;
  const co2 = (latest * 0.475) / 1000;
  return [
    {
      label: `${periodLabel.value}发电量`,
      unit: 'MWh',
      value: (latest / 1000).toFixed(2),
    },
    {
      label: `${periodLabel.value}有效利用时长`,
      unit: 'h',
      value: (latest / cap).toFixed(2),
    },
    {
      label: `${periodLabel.value}节约标准煤`,
      unit: 't',
      value: coal.toFixed(2),
    },
    {
      label: `${periodLabel.value}二氧化碳排量`,
      unit: 't',
      value: co2.toFixed(2),
    },
    {
      label: `${periodLabel.value}等效种植树`,
      unit: '棵',
      value: Math.round(co2 * 1.36).toString(),
    },
  ];
});

const cleanColumns = computed(() => [
  { dataIndex: 'startTime', title: $t(`${DM}.startTime`) },
  { dataIndex: 'endTime', title: $t(`${DM}.endTime`) },
  { dataIndex: 'operation', title: $t(`${DM}.operation`), width: 90 },
]);

const mapBounds = computed(() => {
  const lngs = stations.value.map((s) => Number(s.longitude));
  const lats = stations.value.map((s) => Number(s.latitude));
  return {
    maxLat: Math.max(...lats),
    maxLng: Math.max(...lngs),
    minLat: Math.min(...lats),
    minLng: Math.min(...lngs),
  };
});

function pinStyle(item: DashboardApi.MapStation) {
  const pad = 10;
  const { maxLat, maxLng, minLat, minLng } = mapBounds.value;
  const lng = Number(item.longitude);
  const lat = Number(item.latitude);
  const x =
    maxLng === minLng ? 50 : ((lng - minLng) / (maxLng - minLng)) * 100;
  const y =
    maxLat === minLat ? 50 : (1 - (lat - minLat) / (maxLat - minLat)) * 100;
  return {
    left: `${pad + (x / 100) * (100 - pad * 2)}%`,
    top: `${pad + (y / 100) * (100 - pad * 2)}%`,
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function weatherIcon(weather: string) {
  if (weather.includes('雨')) {
    return 'lucide:cloud-rain';
  }
  if (weather.includes('雪')) {
    return 'lucide:snowflake';
  }
  if (weather.includes('阴')) {
    return 'lucide:cloud';
  }
  if (weather.includes('云')) {
    return 'lucide:cloud-sun';
  }
  return 'lucide:sun';
}

function shortName(name: string) {
  return name.replace(/电站$/, '').replace(/分布式电站$/, '');
}

function selectStation(uuid: string) {
  if (uuid === selectedUuid.value) {
    return;
  }
  selectedUuid.value = uuid;
  const meta = stations.value.find((s) => s.uuid === uuid);
  if (meta?.province) {
    activeProvince.value = meta.province;
  }
}

function selectProvince(province: string) {
  activeProvince.value = province;
  const first = visibleStations.value[0];
  if (first && first.uuid !== selectedUuid.value) {
    selectStation(first.uuid);
  }
}

async function loadStation() {
  if (!selectedUuid.value) {
    return;
  }
  station.value = await getStationByUuid(selectedUuid.value);
}

async function loadDayStat() {
  if (!selectedUuid.value) {
    return;
  }
  const list = await getAreaAnalysisData({
    endTime: today(),
    powerStationUuid: selectedUuid.value,
    startTime: today(),
    type: 'day',
  });
  dayStat.value = list?.[0] ?? null;
}

async function loadEnergy() {
  if (!selectedUuid.value) {
    return;
  }
  energy.value = await getEnergyFlowData({ stationUUID: selectedUuid.value });
}

async function loadForecast() {
  if (!selectedUuid.value) {
    return;
  }
  forecast.value = (await getForecast({ siteUuid: selectedUuid.value })) ?? [];
}

async function loadCleanLogs() {
  if (!selectedUuid.value) {
    return;
  }
  const body = await getCleanLogPage({
    current: cleanPage.value,
    pageSize: cleanPageSize,
    siteUuid: selectedUuid.value,
  });
  cleanRows.value = body?.data ?? [];
  cleanTotal.value = body?.total ?? 0;
}

async function loadInverters() {
  if (!selectedUuid.value) {
    return;
  }
  const devices = (await getMonitorDevicesByStation(selectedUuid.value)) ?? [];
  inverterOptions.value = devices
    .filter((d: MonitorApi.MonitorDevice) => d.deviceType === 'inverter')
    .map((d: MonitorApi.MonitorDevice) => ({ label: d.name, value: d.sn }));
  inverterSn.value = inverterOptions.value[0]?.value ?? '';
}

async function loadPowerChart() {
  if (!selectedUuid.value) {
    return;
  }
  const day = powerDate.value || today();
  const month = powerMonth.value || day.slice(0, 7);
  const startTime = powerRange.value === 'day' ? day : `${month}-01`;
  const endTime = powerRange.value === 'day' ? day : `${month}-31`;
  const params = {
    endTime,
    powerStationUuid: selectedUuid.value,
    startTime,
    timeType: powerRange.value,
  };
  const list =
    powerTab.value === 'inverter' && inverterSn.value
      ? await getGeneratedPowerOfInverter({
          ...params,
          inverterSn: inverterSn.value,
        })
      : await getGeneratedPowerOfStation(params);

  renderPowerChart({
    grid: { bottom: 30, containLabel: true, left: 10, right: 20, top: 30 },
    series: [
      {
        areaStyle: { opacity: 0.12 },
        data: (list ?? []).map((p) => p.actualPower),
        name: $t(`${DM}.power`),
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: { data: (list ?? []).map((p) => p.time), type: 'category' },
    yAxis: { name: 'kW', type: 'value' },
  });
}

async function loadHistoryChart() {
  if (!selectedUuid.value) {
    return;
  }
  const type = historyPeriod.value === 'all' ? 'day' : 'month';
  const list =
    (await getPowerGenerationHistory({
      powerStationUuid: selectedUuid.value,
      type,
    })) ?? [];
  historyRows.value = list;

  let labels = list.map((r) => r.date);
  let values = list.map((r) => r.powerGeneration);

  if (historyPeriod.value === 'year') {
    const grouped = new Map<string, number>();
    for (const row of list) {
      const year = String(row.date).slice(0, 4);
      grouped.set(year, (grouped.get(year) ?? 0) + row.powerGeneration);
    }
    labels = [...grouped.keys()];
    values = [...grouped.values()];
  }

  renderHistoryChart({
    grid: { bottom: 30, containLabel: true, left: 10, right: 20, top: 30 },
    series: [
      {
        areaStyle: { opacity: 0.12 },
        data: values,
        name: $t(`${DM}.generation`),
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: { data: labels, type: 'category' },
    yAxis: { name: 'kWh', type: 'value' },
  });
}

async function loadAll() {
  cleanPage.value = 1;
  await Promise.all([
    loadStation(),
    loadDayStat(),
    loadEnergy(),
    loadForecast(),
    loadCleanLogs(),
    loadInverters(),
  ]);
  await Promise.all([loadPowerChart(), loadHistoryChart()]);
}

function handleCleanPageChange(next: number) {
  cleanPage.value = next;
  loadCleanLogs();
}


const cleanModalRow = ref<DashboardApi.CleanLogRow | null>(null);
const cleanModalValues = ref<{ endTime?: string; startTime?: string }>({});

const [CleanModal, cleanModalApi] = useVbenModal({
  async onConfirm() {
    const { startTime, endTime } = cleanModalValues.value;
    if (!startTime || !endTime) {
      return;
    }
    await updateCleanLog({
      endTime,
      id: cleanModalRow.value?.id,
      siteUuid: selectedUuid.value,
      startTime,
    });
    message.success($t('station.edit.saveSuccess'));
    await loadCleanLogs();
    cleanModalApi.close();
  },
  title: $t(`${DM}.cleaningSetting`),
});

function handleEditClean(row?: DashboardApi.CleanLogRow) {
  cleanModalRow.value = row ?? null;
  cleanModalValues.value = {
    endTime: row?.endTime ?? '',
    startTime: row?.startTime ?? '',
  };
  cleanModalApi.open();
}

const syncValues = ref<{ endDate?: string; startDate?: string }>({});

const [SyncModal, syncModalApi] = useVbenModal({
  async onConfirm() {
    const { startDate, endDate } = syncValues.value;
    if (!startDate || !endDate) {
      return;
    }
    await syncStationHistoryData({
      endDate,
      siteUuids: [selectedUuid.value],
      startDate,
    });
    message.success($t('station.edit.saveSuccess'));
    syncModalApi.close();
    await Promise.all([loadDayStat(), loadEnergy(), loadHistoryChart()]);
  },
  title: $t(`${DM}.syncHistory`),
});

function handleSync() {
  syncValues.value = {};
  syncModalApi.open();
}

watch(selectedUuid, () => {
  loadAll();
});

watch(powerTab, () => {
  loadPowerChart();
});

watch(powerRange, () => {
  loadPowerChart();
});

watch([powerDate, powerMonth], () => {
  loadPowerChart();
});

watch(inverterSn, () => {
  if (powerTab.value === 'inverter') {
    loadPowerChart();
  }
});

watch(historyPeriod, () => {
  loadHistoryChart();
});

onMounted(async () => {
  const list = (await getMonitorStationList()) ?? [];
  stations.value = list;
  const preferred =
    list.find((s) => s.uuid === DEFAULT_STATION_UUID) ?? list[0];
  if (preferred) {
    activeProvince.value = preferred.province ?? '';
    selectedUuid.value = preferred.uuid;
  }
});
</script>

<template>
  <Page auto-content-height>
    <div
      class="grid min-h-0 gap-3 lg:h-full lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
    >
      <!-- 地图 + 电站选择 -->
      <section
        class="relative min-h-[580px] overflow-hidden rounded-lg border border-border bg-[#e6f1e3] lg:min-h-0"
      >
        <svg
          class="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          viewBox="0 0 900 680"
        >
          <defs>
            <linearGradient id="mapBg" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stop-color="#f2f8ef" />
              <stop offset="1" stop-color="#d6e9d2" />
            </linearGradient>
            <pattern
              height="44"
              id="mapGrid"
              patternUnits="userSpaceOnUse"
              width="44"
            >
              <path
                d="M 44 0 L 0 0 0 44"
                fill="none"
                stroke="#b7d5b1"
                stroke-opacity=".35"
                stroke-width="1"
              />
            </pattern>
          </defs>
          <rect fill="url(#mapBg)" height="680" width="900" />
          <rect fill="url(#mapGrid)" height="680" width="900" />
          <path
            d="M0 160 C120 100 210 200 330 150 C440 105 520 175 640 140 C760 105 830 160 900 130 L900 400 C800 430 730 380 640 430 C540 485 450 420 350 470 C250 520 150 470 60 520 L0 500 Z"
            fill="#c3ddbd"
            opacity=".75"
          />
          <path
            d="M-20 380 C120 330 230 400 350 360 C470 320 560 390 700 340 C800 305 870 345 930 320 L930 680 L-20 680 Z"
            fill="#cfe5ca"
            opacity=".9"
          />
          <path
            d="M520 -20 C470 90 560 170 520 250 C490 310 560 380 520 460 C490 530 550 590 520 700"
            fill="none"
            stroke="#a8cfe6"
            stroke-linecap="round"
            stroke-width="10"
          />
          <path
            d="M120 40 C180 110 150 200 220 260 C280 315 260 400 320 450 C370 495 360 570 410 650"
            fill="none"
            stroke="#b6d7ee"
            stroke-linecap="round"
            stroke-width="5"
          />
          <ellipse cx="690" cy="520" fill="#bcdcb6" opacity=".8" rx="150" ry="90" />
          <ellipse cx="180" cy="580" fill="#bcdcb6" opacity=".6" rx="130" ry="70" />
        </svg>

        <!-- 电站标记 -->
        <button
          v-for="item in visibleStations"
          :key="`pin-${item.uuid}`"
          class="group absolute z-[5] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          :style="pinStyle(item)"
          type="button"
          @click="selectStation(item.uuid)"
        >
          <span
            class="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white shadow-md transition transform group-hover:scale-110"
            :class="
              item.uuid === selectedUuid
                ? 'bg-red-500'
                : item.status === 'Offline'
                  ? 'bg-slate-400'
                  : 'bg-emerald-500'
            "
          >
            <IconifyIcon class="text-sm text-white" icon="lucide:zap" />
          </span>
          <span
            class="mt-1 max-w-[150px] truncate rounded bg-white/90 px-1.5 py-0.5 text-[11px] shadow-sm"
            :class="
              item.uuid === selectedUuid
                ? 'font-medium text-red-500'
                : 'text-slate-600'
            "
          >
            {{ shortName(item.name) }}
          </span>
        </button>

        <!-- 选择面板 -->
        <div
          class="absolute inset-y-3 left-3 z-10 flex w-[min(540px,calc(100%-24px))] flex-col rounded-lg border border-white/60 bg-white/95 p-3 shadow-lg backdrop-blur"
        >
          <div class="mb-2 flex items-center justify-between">
            <div class="text-base font-semibold">
              {{ $t(`${DM}.selectStation`) }}
            </div>
            <div class="text-xs text-muted-foreground">
              {{ visibleStations.length }}
              {{ $t(`${DM}.stationCount`) }}
            </div>
          </div>
          <Input
            v-model:value="stationKeyword"
            :placeholder="$t(`${DM}.searchStation`)"
            allow-clear
            class="mb-2"
          >
            <template #prefix>
              <IconifyIcon class="text-muted-foreground" icon="lucide:search" />
            </template>
          </Input>
          <div class="mb-2 flex flex-wrap gap-1.5">
            <button
              v-for="p in [
                $t(`${DM}.allProvinces`),
                ...provinceOptions,
              ]"
              :key="p"
              class="rounded border px-2 py-1 text-xs transition"
              :class="
                activeProvince === p ||
                (p === $t(`${DM}.allProvinces`) && !activeProvince)
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
                  : 'border-border bg-white text-slate-600 hover:border-emerald-300'
              "
              type="button"
              @click="selectProvince(p)"
            >
              {{ p }}
            </button>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto pr-1">
            <div
              v-if="visibleStations.length === 0"
              class="py-8 text-center text-sm text-muted-foreground"
            >
              {{ $t(`${DM}.noStation`) }}
            </div>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                v-for="item in visibleStations"
                :key="item.uuid"
                class="flex items-center gap-2 rounded-md border bg-white/90 px-2.5 py-2 text-left shadow-sm transition hover:border-emerald-400"
                :class="
                  item.uuid === selectedUuid
                    ? 'border-red-400 ring-2 ring-red-100'
                    : 'border-border'
                "
                type="button"
                @click="selectStation(item.uuid)"
              >
                <span
                  class="h-2 w-2 shrink-0 rounded-full"
                  :class="
                    item.status === 'Offline'
                      ? 'bg-slate-400'
                      : 'bg-emerald-500'
                  "
                />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium">
                    {{ item.name }}
                  </span>
                  <span class="text-muted-foreground block text-[11px]">
                    {{ item.province }} · 装机 {{ item.installcapacity ?? 0 }}kWp
                  </span>
                </span>
                <span
                  v-if="item.uuid === selectedUuid"
                  class="text-[11px] text-red-500"
                >
                  当前
                </span>
              </button>
            </div>
          </div>
          <div
            class="mt-2 flex items-center justify-between border-t border-border pt-2 text-[11px] text-muted-foreground"
          >
            <span class="flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-emerald-500" /> 在线
            </span>
            <span class="flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-slate-400" /> 离线
            </span>
            <span class="flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-red-500" /> 当前电站
            </span>
          </div>
        </div>

        <div
          class="absolute right-3 bottom-3 z-[5] rounded bg-white/80 px-2 py-1 text-[11px] text-slate-500 shadow-sm"
        >
          光伏电站分布
        </div>
      </section>

      <!-- 右侧看板 -->
      <aside class="min-w-0 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
        <div
          v-if="selectedStationName"
          class="bg-card rounded-md p-3 shadow-sm"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex min-w-0 flex-wrap items-center gap-2">
              <span class="text-lg font-semibold">{{ selectedStationName }}</span>
              <Tag :color="statusTag.color">{{ statusTag.label }}</Tag>
              <span class="text-muted-foreground text-xs">
                {{ selectedMeta?.province || '' }}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <Button
                size="small"
                class="border-blue-400 text-blue-500"
                @click="handleSync"
              >
                {{ $t(`${DM}.syncHistory`) }}
              </Button>
              <Button
                size="small"
                class="border-emerald-400 text-emerald-600"
                @click="handleEditClean()"
              >
                {{ $t(`${DM}.cleaningSetting`) }}
              </Button>
            </div>
          </div>
          <div class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            <div class="flex items-center justify-between gap-2">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.chargeperson`) }}
              </span>
              <span class="truncate">{{ station?.chargeperson || '-' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.phone`) }}
              </span>
              <span class="truncate">{{ station?.phone || '-' }}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-muted-foreground">
                {{ $t(`${DM}.installCapacity`) }}
              </span>
              <span>{{ installCapacity }} kWp</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-muted-foreground">今日发电量</span>
              <span>{{ selectedMeta?.todayEnergy ?? 0 }} kWh</span>
            </div>
          </div>
          <div class="mt-1.5 flex items-center justify-between gap-2 text-sm">
            <span class="text-muted-foreground">
              {{ $t(`${DM}.address`) }}
            </span>
            <span class="truncate text-right">{{ station?.address || '-' }}</span>
          </div>
        </div>

        <Card
          :bordered="false"
          class="mt-3 shadow-sm"
          size="small"
          :title="$t(`${DM}.energyFlow`)"
        >
          <div
            class="flex flex-wrap items-center justify-between gap-2 py-1"
          >
            <div class="flex min-w-[92px] flex-col items-center">
              <div
                class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50"
              >
                <AofeiIcon color="#f59e0b" name="guangfu" :size="34" />
              </div>
              <div class="mt-1 text-xs font-medium">
                {{ $t(`${DM}.pvModule`) }}
              </div>
              <div class="text-muted-foreground text-[11px]">
                {{ $t(`${DM}.dcPower`) }}：{{ energy?.p ?? 0 }}kw
              </div>
              <div class="text-muted-foreground text-[11px]">
                {{ $t(`${DM}.installCapacity`) }}：{{
                  energy?.installCapacity ?? 0
                }}kWp
              </div>
            </div>

            <div class="relative hidden h-px flex-1 md:block">
              <div class="border-t border-dashed border-emerald-400" />
              <span
                class="absolute top-[-2px] left-0 h-1 w-1 rounded-full bg-emerald-500"
              />
              <span
                class="absolute top-[-2px] right-0 h-1 w-1 rounded-full bg-emerald-500"
              />
            </div>

            <div class="flex min-w-[90px] flex-col items-center">
              <div
                class="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50"
              >
                <AofeiIcon color="#3b82f6" name="nibianqi" :size="34" />
              </div>
              <div class="mt-1 text-xs font-medium">
                {{ $t(`${DM}.inverter`) }}
              </div>
              <div class="text-muted-foreground text-[11px]">
                {{ $t(`${DM}.dcPower`) }}：{{ energy?.pdc ?? 0 }}kw
              </div>
            </div>

            <div class="relative hidden h-px flex-1 md:block">
              <div class="border-t border-dashed border-emerald-400" />
              <span
                class="absolute top-[-2px] left-0 h-1 w-1 rounded-full bg-emerald-500"
              />
              <span
                class="absolute top-[-2px] right-0 h-1 w-1 rounded-full bg-emerald-500"
              />
            </div>

            <div class="flex items-center gap-3">
              <div class="flex min-w-[76px] flex-col items-center">
                <div
                  class="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100"
                >
                  <AofeiIcon color="#9ca3af" name="zu" :size="30" />
                </div>
                <div class="mt-1 text-xs font-medium">
                  {{ $t(`${DM}.grid`) }}
                </div>
              </div>
              <div class="flex min-w-[76px] flex-col items-center">
                <div
                  class="flex h-14 w-14 items-center justify-center rounded-full bg-yellow-50"
                >
                  <AofeiIcon color="#eab308" name="lsyd" :size="30" />
                </div>
                <div class="mt-1 text-xs font-medium">
                  {{ $t(`${DM}.load`) }}
                </div>
                <div class="text-primary text-[11px]">{{ powerPercent }}%</div>
              </div>
            </div>
          </div>

          <div
            class="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3 sm:grid-cols-3 xl:grid-cols-5"
          >
            <div v-for="k in kpiList" :key="k.title" class="text-center">
              <div class="text-muted-foreground text-[11px]">{{ k.title }}</div>
              <div class="mt-1 text-lg font-semibold text-blue-600">
                {{ (k.value ?? 0).toFixed(k.precision) }}
                <span class="text-[11px] font-normal">{{ k.suffix }}</span>
              </div>
            </div>
          </div>
        </Card>

        <div class="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-2">
          <Card
            :bordered="false"
            class="shadow-sm"
            size="small"
            :title="$t(`${DM}.forecast`)"
          >
            <template #extra>
              <span class="text-xs">{{ forecast[0]?.city || '' }}</span>
            </template>
            <div class="grid grid-cols-5 gap-1">
              <div
                v-for="(day, idx) in forecast.slice(0, 5)"
                :key="day.date"
                class="flex flex-col items-center rounded bg-slate-50/80 px-1 py-2 text-center"
              >
                <span class="text-[11px] font-medium">
                  {{
                    idx === 0
                      ? $t(`${DM}.today`)
                      : idx === 1
                        ? $t(`${DM}.tomorrow`)
                        : day.weekday
                  }}
                </span>
                <IconifyIcon
                  :icon="weatherIcon(day.weather)"
                  :title="day.weather"
                  class="my-1 text-xl text-amber-500"
                />
                <span class="text-muted-foreground text-[10px]">
                  {{ day.weather }}
                </span>
                <span class="text-[10px]">{{ day.low }}~{{ day.high }}℃</span>
              </div>
            </div>
          </Card>

          <Card
            :bordered="false"
            class="shadow-sm"
            size="small"
            :title="$t(`${DM}.cleaningLogs`)"
          >
            <Table
              :columns="cleanColumns"
              :data-source="cleanRows"
              :locale="{ emptyText: $t(`${DM}.noData`) }"
              :pagination="false"
              :scroll="{ y: 108 }"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.dataIndex === 'operation'">
                  <Button
                    size="small"
                    type="link"
                    @click="handleEditClean(record as DashboardApi.CleanLogRow)"
                  >
                    {{ $t(`${DM}.setting`) }}
                  </Button>
                </template>
              </template>
            </Table>
            <div
              v-if="cleanTotal > cleanPageSize"
              class="mt-1 flex justify-end"
            >
              <Button
                :disabled="cleanPage <= 1"
                size="small"
                type="link"
                @click="handleCleanPageChange(cleanPage - 1)"
              >
                上一页
              </Button>
              <Button
                :disabled="cleanPage * cleanPageSize >= cleanTotal"
                size="small"
                type="link"
                @click="handleCleanPageChange(cleanPage + 1)"
              >
                下一页
              </Button>
            </div>
          </Card>
        </div>

        <Card
          :bordered="false"
          class="mt-3 shadow-sm"
          size="small"
          :title="$t(`${DM}.powerHistory`)"
        >
          <template #extra>
            <div class="flex flex-wrap items-center gap-2">
              <DatePicker
                v-model:value="historyMonth"
                :allow-clear="false"
                picker="month"
                size="small"
                style="width: 110px"
                value-format="YYYY-MM"
              />
              <Tabs v-model:active-key="historyPeriod" size="small">
                <TabPane key="month" :tab="$t(`${DM}.month`)" />
                <TabPane key="year" :tab="$t(`${DM}.year`)" />
                <TabPane key="all" :tab="$t(`${DM}.all`)" />
              </Tabs>
            </div>
          </template>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            <div
              v-for="stat in historyStats"
              :key="stat.label"
              class="rounded bg-slate-50/80 px-2 py-2 text-center"
            >
              <div class="text-muted-foreground text-[11px]">
                {{ stat.label }}
              </div>
              <div class="mt-1 text-lg font-semibold text-blue-600">
                {{ stat.value }}
                <span class="text-muted-foreground text-[11px] font-normal">
                  {{ stat.unit }}
                </span>
              </div>
            </div>
          </div>
          <EchartsUI ref="historyChartRef" class="mt-2" height="220px" />
        </Card>

        <Card
          :bordered="false"
          class="mt-3 shadow-sm"
          size="small"
          :title="$t(`${DM}.power`)"
        >
          <template #extra>
            <div class="flex flex-wrap items-center gap-2">
              <Select
                v-model:value="powerRange"
                :options="[
                  { label: $t(`${DM}.byDay`), value: 'day' },
                  { label: $t(`${DM}.byMonth`), value: 'month' },
                ]"
                size="small"
                style="width: 90px"
              />
              <DatePicker
                v-if="powerRange === 'day'"
                v-model:value="powerDate"
                :allow-clear="false"
                picker="date"
                size="small"
                style="width: 120px"
                value-format="YYYY-MM-DD"
              />
              <DatePicker
                v-else
                v-model:value="powerMonth"
                :allow-clear="false"
                picker="month"
                size="small"
                style="width: 110px"
                value-format="YYYY-MM"
              />
              <Tabs v-model:active-key="powerTab" size="small">
                <TabPane key="station" :tab="$t(`${DM}.station`)" />
                <TabPane key="inverter" :tab="$t(`${DM}.inverter`)" />
              </Tabs>
              <Select
                v-if="powerTab === 'inverter'"
                v-model:value="inverterSn"
                :options="inverterOptions"
                :placeholder="$t(`${DM}.inverter`)"
                size="small"
                style="width: 150px"
              />
            </div>
          </template>
          <EchartsUI ref="powerChartRef" height="220px" />
        </Card>
      </aside>
    </div>

    <CleanModal class="w-[480px]">
      <div class="flex flex-col gap-3 py-2">
        <div class="flex items-center gap-3">
          <span class="w-20 text-right text-sm">
            {{ $t(`${DM}.startTime`) }}
          </span>
          <DatePicker
            v-model:value="cleanModalValues.startTime"
            class="flex-1"
            format="YYYY-MM-DD HH时"
            show-time
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </div>
        <div class="flex items-center gap-3">
          <span class="w-20 text-right text-sm">
            {{ $t(`${DM}.endTime`) }}
          </span>
          <DatePicker
            v-model:value="cleanModalValues.endTime"
            class="flex-1"
            format="YYYY-MM-DD HH时"
            show-time
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </div>
      </div>
    </CleanModal>

    <SyncModal class="w-[480px]">
      <div class="flex flex-col gap-3 py-2">
        <div class="flex items-center gap-3">
          <span class="w-20 text-right text-sm">
            {{ $t(`${DM}.startTime`) }}
          </span>
          <DatePicker
            v-model:value="syncValues.startDate"
            class="flex-1"
            format="YYYY-MM-DD HH时"
            show-time
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </div>
        <div class="flex items-center gap-3">
          <span class="w-20 text-right text-sm">
            {{ $t(`${DM}.endTime`) }}
          </span>
          <DatePicker
            v-model:value="syncValues.endDate"
            class="flex-1"
            format="YYYY-MM-DD HH时"
            show-time
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </div>
      </div>
    </SyncModal>
  </Page>
</template>
