<script lang="ts" setup>
import type { DashboardApi } from '#/api/oam/powerstation/dashboard';

import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { IconifyIcon, Pin, Plus, RotateCw } from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  Dropdown,
  Input,
  Menu,
  MenuItem,
  message,
  Modal,
  Spin,
  Table,
  TabPane,
  Tabs,
  Textarea,
  Tree,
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
import {
  deleteStation,
  getAbnormalTypes,
  getSiteExceptionFactors,
  saveSiteExceptionFactors,
  syncStationDeviceSn,
} from '#/api/oam/powerstation/station';
import { $t } from '#/locales';

import AofeiIcon from './components/aofei-icon.vue';

defineOptions({ name: 'PowerStationDashboard' });

const router = useRouter();

const DM = 'powerstation.dashboard';
const DEFAULT_STATION_UUID = 'ps-0006';


const stations = ref<DashboardApi.MapStation[]>([]);
const selectedUuid = ref('');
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
const cleanTab = ref('start');

const historyPeriod = ref<'all' | 'month' | 'year'>('month');
const historyMonth = ref(today().slice(0, 7));
const historyRows = ref<DashboardApi.HistoryRow[]>([]);
const powerDate = ref(today());
const powerMonth = ref(today().slice(0, 7));

const powerChartRef = ref<EchartsUIType>();
const historyChartRef = ref<EchartsUIType>();
const { renderEcharts: renderPowerChart } = useEcharts(powerChartRef);
const { renderEcharts: renderHistoryChart } = useEcharts(historyChartRef);

interface StationTreeNode {
  children?: StationTreeNode[];
  isStation?: boolean;
  key: string;
  stationUuid?: string;
  title: string;
}

const CITY_BY_STATION: Record<string, string> = {
  乌兰察布不冻河净水厂光伏: '乌兰察布市',
  不冻河净水厂光伏: '乌兰察布市',
  商都三大倾污水厂光伏: '乌兰察布市',
  杭州滨江屋顶分布式电站: '杭州市',
  宁波慈溪渔光互补电站: '宁波市',
  苏州工业园区地面电站: '苏州市',
  合肥肥东山丘电站: '合肥市',
  上海临港屋顶电站: '上海市',
  大同云冈区山地电站: '大同市',
  渭南大荔农光互补电站: '渭南市',
  潍坊寒亭分布式电站: '潍坊市',
};

const stationTree = computed<StationTreeNode[]>(() => {
  const provinces = new Map<string, StationTreeNode>();
  for (const item of stations.value) {
    const province = item.province || '其他';
    // 原站按「省-市」分组（provincecitydistrict），兼容旧数据的硬编码映射
    const city = item.city || CITY_BY_STATION[item.name] || '其他';
    if (!provinces.has(province)) {
      provinces.set(province, {
        children: [],
        key: `province:${province}`,
        title: province,
      });
    }
    const provinceNode = provinces.get(province)!;
    const cityKey = `city:${province}/${city}`;
    let cityNode = provinceNode.children?.find((node) => node.key === cityKey);
    if (!cityNode) {
      cityNode = { children: [], key: cityKey, title: city };
      provinceNode.children?.push(cityNode);
    }
    cityNode.children?.push({
      isStation: true,
      key: `station:${item.uuid}`,
      stationUuid: item.uuid,
      title: stationLabel(item.name),
    });
  }
  // 省、市按拼音排序，和原站一致
  const sorted = [...provinces.values()].sort((a, b) =>
    a.title.localeCompare(b.title, 'zh-CN'),
  );
  for (const province of sorted) {
    province.children?.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
  }
  return sorted;
});

function stationLabel(name: string) {
  if (name.includes('不冻河')) {
    return '不冻河净水厂光伏';
  }
  if (name.includes('三大倾')) {
    return '三大倾污水厂';
  }
  return name;
}

const treeExpandedKeys = ref<string[]>([]);
const treeSelectedKeys = ref<string[]>([]);

const filteredTree = computed(() => {
  const keyword = stationKeyword.value.trim().toLowerCase();
  if (!keyword) {
    return stationTree.value;
  }
  const filter = (nodes: StationTreeNode[]): StationTreeNode[] =>
    nodes.flatMap((node) => {
      if (node.title.toLowerCase().includes(keyword)) {
        return [node];
      }
      const children = filter(node.children ?? []);
      return children.length > 0 ? [{ ...node, children }] : [];
    });
  return filter(stationTree.value);
});

function collectTreeKeys(nodes: StationTreeNode[]): string[] {
  return nodes.flatMap((node) =>
    node.children?.length
      ? [node.key, ...collectTreeKeys(node.children)]
      : [],
  );
}

function handleTreeSelect(keys: Array<number | string>) {
  const key = String(keys[0] ?? '');
  if (key.startsWith('station:')) {
    selectStation(key.slice('station:'.length));
  }
}

function handleTreeKeyword() {
  treeExpandedKeys.value = collectTreeKeys(filteredTree.value);
}

function handleAddStation() {
  message.info('新增电站功能建设中');
}

function handlePinStation() {
  message.info('已固定当前电站');
}

function handleRefreshStations() {
  loadAll();
  message.success('刷新成功');
}

/** 电站写操作需要数字 id，详情未就绪时按 uuid 现取一次 */
async function resolveStationId() {
  if (station.value?.uuid === selectedUuid.value && station.value.id) {
    return station.value.id;
  }
  if (!selectedUuid.value) {
    return '';
  }
  const detail = await getStationByUuid(selectedUuid.value);
  if (detail) {
    station.value = detail;
    return detail.id;
  }
  return '';
}

/** 操作 · 详情（源站跳转编辑页并带 look 模式，只读） */
async function handleViewStation() {
  const id = await resolveStationId();
  if (!id) {
    message.warning('电站信息加载中，请稍后再试');
    return;
  }
  router.push({
    path: `/PowerStation/powerStation/edit/${id}`,
    query: { mode: 'look' },
  });
}

/** 操作 · 编辑 */
async function handleEditStation() {
  const id = await resolveStationId();
  if (!id) {
    message.warning('电站信息加载中，请稍后再试');
    return;
  }
  router.push(`/PowerStation/powerStation/edit/${id}`);
}

/** 操作 · 同步设备名称与SN号（源站 huawei_device/syncDeviceSn） */
async function handleSyncDeviceSn() {
  if (!selectedUuid.value) {
    return;
  }
  const name = selectedStationName.value;
  Modal.confirm({
    cancelText: '取消',
    content: `确定同步【${name}】的设备名称与SN号吗？`,
    okText: '确定',
    title: '提示',
    async onOk() {
      try {
        const res = await syncStationDeviceSn({ siteUuid: selectedUuid.value });
        if (res?.code === 200 && res?.msg === 'ok') {
          message.success('同步成功');
        } else {
          message.error(res?.msg || '同步失败');
        }
      } catch {
        message.error('同步失败');
      }
    },
  });
}

/** 操作 · 删除电站，成功后刷新左侧电站树并选中相邻电站 */
async function handleDeleteStation() {
  const id = await resolveStationId();
  if (!id) {
    message.warning('电站信息加载中，请稍后再试');
    return;
  }
  const name = selectedStationName.value;
  Modal.confirm({
    cancelText: '取消',
    content: `确定删除电站「${name}」吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    title: '提示',
    async onOk() {
      try {
        const res = await deleteStation(id);
        if (res?.code !== 200) {
          message.error(res?.msg || '删除失败');
          return;
        }
        message.success('删除成功');
        await reloadStations();
      } catch {
        message.error('删除失败');
      }
    },
  });
}

/* ------------------------------------------------------------ 情况说明 */

const exceptionOpen = ref(false);
const exceptionLoading = ref(false);
const exceptionSaving = ref(false);
const exceptionTypes = ref<Array<{ code: string; desc: string }>>([]);
const exceptionRemarks = reactive<Record<string, string>>({});

const exceptionRows = computed(() =>
  exceptionTypes.value.map((type) => ({
    ...type,
    remark: exceptionRemarks[type.code] ?? '',
  })),
);

function resetExceptionRemarks() {
  for (const key of Object.keys(exceptionRemarks)) {
    delete exceptionRemarks[key];
  }
}

/** 操作 · 情况说明：类型取自 abnormal_type 字典，内容取 siteExceptionFactor/list */
async function handleOpenException() {
  if (!selectedUuid.value) {
    return;
  }
  exceptionOpen.value = true;
  exceptionLoading.value = true;
  resetExceptionRemarks();
  try {
    const [types, factors] = await Promise.all([
      getAbnormalTypes(),
      getSiteExceptionFactors(selectedUuid.value),
    ]);
    exceptionTypes.value =
      types.length > 0
        ? types.map((item) => ({ code: item.code, desc: item.desc }))
        : [
            { code: 'POLLUTION', desc: '污染' },
            { code: 'FAULT', desc: '故障' },
            { code: 'CONFLICT', desc: '纠纷' },
          ];
    for (const item of factors ?? []) {
      exceptionRemarks[item.exceptionFactor] = item.remark ?? '';
    }
  } catch {
    message.error('加载情况说明失败');
  } finally {
    exceptionLoading.value = false;
  }
}

/** 一键清除：只清空输入框，保存后即为空说明 */
function handleClearExceptions() {
  for (const type of exceptionTypes.value) {
    exceptionRemarks[type.code] = '';
  }
}

async function handleSaveException() {
  if (!selectedUuid.value) {
    return;
  }
  // 与原站一致：只提交有内容的行
  const items = exceptionTypes.value
    .map((type) => ({
      exceptionFactor: type.code,
      exceptionFactorDesc: type.desc,
      remark: (exceptionRemarks[type.code] ?? '').trim(),
      siteUuid: selectedUuid.value,
    }))
    .filter((item) => item.remark);
  exceptionSaving.value = true;
  try {
    const res = await saveSiteExceptionFactors({
      items,
      siteUuid: selectedUuid.value,
    });
    if (res?.code !== 200) {
      message.error(res?.msg || '保存失败');
      return;
    }
    message.success('保存成功');
    exceptionOpen.value = false;
  } catch {
    message.error('保存失败');
  } finally {
    exceptionSaving.value = false;
  }
}

/** 重新拉取电站列表，保持当前选中项；选中项已删除时回退到第一座 */
async function reloadStations() {
  const list = (await getMonitorStationList()) ?? [];
  stations.value = list;
  if (list.length === 0) {
    selectedUuid.value = '';
    treeSelectedKeys.value = [];
    return;
  }
  const next =
    list.find((item) => item.uuid === selectedUuid.value) ?? list[0];
  if (!next) {
    return;
  }
  treeSelectedKeys.value = [`station:${next.uuid}`];
  if (next.uuid === selectedUuid.value) {
    await loadAll();
  } else {
    selectedUuid.value = next.uuid;
  }
}

const selectedMeta = computed(
  () => stations.value.find((s) => s.uuid === selectedUuid.value) ?? null,
);

const selectedStationName = computed(
  () => station.value?.name ?? selectedMeta.value?.name ?? '',
);

const installCapacity = computed(
  () => station.value?.installcapacity ?? selectedMeta.value?.installcapacity ?? 0,
);

const powerPercent = computed(() => {
  const p = energy.value?.p ?? 0;
  const cap = energy.value?.installCapacity ?? 0;
  return cap ? ((p / cap) * 100).toFixed(2) : '0.00';
});

const currentWeather = computed(() => forecast.value[0] ?? null);
const weatherDate = computed(() => today());
const stationDisplayName = computed(() => stationLabel(selectedStationName.value));
const weatherTemp = computed(() => {
  const day = currentWeather.value;
  return day ? `${day.low ?? 0}°C ~ ${day.high ?? 0}°C` : '-';
});

function forecastLabel(day: DashboardApi.ForecastDay, index: number) {
  if (index === 0) return '今天';
  if (index === 1) return '明天';
  return day.weekday || String(day.date ?? '').slice(5);
}

/** 天气文案去掉「（白天）」「(夜间)」等括号后缀 */
function weatherText(weather?: string) {
  return String(weather ?? '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .trim();
}

/** 当前天气文案（已去掉括号后缀） */
const currentWeatherText = computed(
  () => weatherText(currentWeather.value?.weather) || '多云',
);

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
  const latest = historyRows.value.reduce(
    (sum, row) => sum + Number(row.powerGeneration ?? 0),
    0,
  );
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
  { align: 'center' as const, dataIndex: 'operation', title: '', width: 40 },
]);

/** 本地时区的今天（yyyy-MM-dd）；toISOString 是 UTC，凌晨 0-8 点会算成前一天 */
function today() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function weatherIcon(weather?: string) {
  const text = String(weather ?? '');
  if (text.includes('雨')) {
    return 'lucide:cloud-rain';
  }
  if (text.includes('雪')) {
    return 'lucide:snowflake';
  }
  if (text.includes('阴')) {
    return 'lucide:cloud';
  }
  if (text.includes('云')) {
    return 'lucide:cloud-sun';
  }
  return 'lucide:sun';
}

function selectStation(uuid: string) {
  if (uuid === selectedUuid.value) {
    return;
  }
  selectedUuid.value = uuid;
  treeSelectedKeys.value = [`station:${uuid}`];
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
  // 原站预报接口按经纬度查询，坐标取自电站列表
  const target = stations.value.find((item) => item.uuid === selectedUuid.value);
  if (!target?.latitude || !target?.longitude) {
    forecast.value = [];
    return;
  }
  forecast.value =
    (await getForecast({
      day: 7,
      lat: target.latitude,
      lng: target.longitude,
    })) ?? [];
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

async function loadPowerChart() {
  if (!selectedUuid.value) {
    return;
  }
  const day = powerDate.value || today();
  const month = powerMonth.value || day.slice(0, 7);
  const startTime = powerRange.value === 'day' ? day : `${month}-01`;
  const endTime = powerRange.value === 'day' ? day : `${month}-31`;

  if (powerTab.value === 'station') {
    const list = await getGeneratedPowerOfStation({
      endTime,
      powerStationUuid: selectedUuid.value,
      startTime,
      timeType: powerRange.value,
    });
    renderPowerChart({
      grid: { bottom: 30, containLabel: true, left: 30, right: 30, top: 30 },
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
    return;
  }

  // 逆变器视图：接口一次返回该电站下全部逆变器的曲线，无需再按 SN 逐台查询
  const seriesList = await getGeneratedPowerOfInverter({
    powerStationUuid: selectedUuid.value,
    time: startTime,
  });
  if (seriesList.length === 0) {
    renderPowerChart({ series: [], xAxis: { data: [], type: 'category' } });
    return;
  }
  const palette = [
    '#1677ff',
    '#13c2c2',
    '#52c41a',
    '#faad14',
    '#ff7a45',
    '#8b5cf6',
    '#eb2f96',
    '#2f54eb',
    '#a0d911',
    '#fa541c',
    '#08979c',
    '#7cb305',
    '#d48806',
    '#c41d7f',
    '#531dab',
    '#096dd9',
    '#389e0d',
    '#d46b08',
    '#ad2102',
    '#237804',
  ];
  // 时间轴取第一条有数据的曲线，避免某台逆变器无数据时 x 轴为空
  const axisSeries =
    seriesList.find((item) => (item.plist ?? []).length > 0) ?? seriesList[0];
  renderPowerChart({
    grid: { bottom: 30, containLabel: true, left: 30, right: 30, top: 46 },
    legend: {
      data: seriesList.map((item) => item.inverterName),
      top: 4,
      type: 'scroll',
    },
    series: seriesList.map((item, index) => ({
      data: (item.plist ?? []).map((p) => p.actualPower),
      itemStyle: { color: palette[index % palette.length] },
      lineStyle: { width: 2 },
      name: item.inverterName,
      showSymbol: false,
      smooth: true,
      type: 'line',
    })),
    tooltip: { trigger: 'axis' },
    xAxis: {
      data: (axisSeries?.plist ?? []).map((p) => p.time),
      type: 'category',
    },
    yAxis: { name: 'kW', type: 'value' },
  });
}

async function loadHistoryChart() {
  if (!selectedUuid.value) {
    return;
  }
  // 原站契约：月视图 dateTime=YYYY-MM、年/全部视图 dateTime=YYYY，
  // granularity 与页签一致（month | year | all）
  const period = historyPeriod.value;
  const dateTime =
    period === 'month' ? historyMonth.value : historyMonth.value.slice(0, 4);

  const rows =
    (await getPowerGenerationHistory({
      dateTime,
      granularity: period,
      powerStationUuid: selectedUuid.value,
    })) ?? [];

  // month 视图的 date 只有「日」，补成 YYYY-MM-DD 便于展示
  const list = rows.map((row) => ({
    ...row,
    date: period === 'month' ? `${dateTime}-${row.date}` : row.date,
  }));
  historyRows.value = list;

  const labels = list.map((r) => r.date);
  const values = list.map((r) => r.powerGeneration);

  const average = values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
  renderHistoryChart({
    grid: { bottom: 30, containLabel: true, left: 10, right: 20, top: 30 },
    series: [
      {
        barMaxWidth: 16,
        data: values,
        itemStyle: { color: '#6c9ffc' },
        name: $t(`${DM}.generation`),
        type: 'bar',
      },
      {
        data: values.map(() => average),
        lineStyle: { type: 'dashed', color: '#ff7a7a', width: 1 },
        name: '平均值',
        symbol: 'none',
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisLabel: {
        formatter: (value: string) => {
          if (period === 'month') return String(value).slice(-2);
          if (period === 'year') return `${Number(value)}月`;
          return String(value);
        },
      },
      data: labels,
      type: 'category',
    },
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
  ]);
  await Promise.all([loadPowerChart(), loadHistoryChart()]);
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

function handleEditClean(row?: Record<string, any>) {
  cleanModalRow.value = (row ?? null) as DashboardApi.CleanLogRow | null;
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

watch(selectedUuid, (uuid) => {
  if (!uuid) {
    station.value = null;
    dayStat.value = null;
    energy.value = null;
    forecast.value = [];
    cleanRows.value = [];
    cleanTotal.value = 0;
    historyRows.value = [];
    return;
  }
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

watch(historyPeriod, () => {
  loadHistoryChart();
});

watch(historyMonth, () => {
  if (historyPeriod.value === 'month') {
    loadHistoryChart();
  }
});

onMounted(async () => {
  const list = (await getMonitorStationList()) ?? [];
  stations.value = list;
  const preferred =
    list.find((s) => s.uuid === DEFAULT_STATION_UUID) ?? list[0];
  if (preferred) {
    selectedUuid.value = preferred.uuid;
    treeSelectedKeys.value = [`station:${preferred.uuid}`];
  }
  treeExpandedKeys.value = collectTreeKeys(stationTree.value);
});
</script>

<template>
  <Page auto-content-height content-class="!p-2">
    <div class="station-dashboard">
      <aside class="station-tree-panel">
        <div class="station-tree-head">
          <span class="station-tree-title">选择电站</span>
          <div class="station-tree-actions">
            <Button size="small" title="新增电站" type="text" @click="handleAddStation">
              <Plus class="size-4" />
            </Button>
            <Button size="small" title="固定电站" type="text" @click="handlePinStation">
              <Pin class="size-4" />
            </Button>
            <Button size="small" title="刷新" type="text" @click="handleRefreshStations">
              <RotateCw class="size-4" />
            </Button>
          </div>
        </div>
        <Input
          v-model:value="stationKeyword"
          allow-clear
          class="station-search"
          placeholder="请输入查询"
          @input="handleTreeKeyword"
        >
          <template #prefix>
            <IconifyIcon class="text-muted-foreground" icon="lucide:search" />
          </template>
        </Input>
        <div class="station-tree-body">
          <Tree
            v-model:expanded-keys="treeExpandedKeys"
            v-model:selected-keys="treeSelectedKeys"
            :tree-data="filteredTree"
            block-node
            show-line
            @select="handleTreeSelect"
          >
            <template #title="node">
              <span
                class="truncate text-sm"
                :class="node.isStation ? '' : 'font-medium'"
              >
                {{ node.title }}
              </span>
            </template>
          </Tree>
        </div>
      </aside>

      <main class="station-content">
        <section class="station-header">
          <div class="station-header-info">
            <div class="station-name-row">
              <span class="station-name">{{ stationDisplayName }}</span>
              <Dropdown trigger="click">
                <Button class="operation-btn" size="small">操作</Button>
                <template #overlay>
                  <Menu>
                    <MenuItem key="detail" @click="handleViewStation">
                      详情
                    </MenuItem>
                    <MenuItem key="edit" @click="handleEditStation">
                      编辑
                    </MenuItem>
                    <MenuItem key="exception" @click="handleOpenException">
                      情况说明
                    </MenuItem>
                    <MenuItem key="sync-device" @click="handleSyncDeviceSn">
                      同步设备名称与SN号
                    </MenuItem>
                    <MenuItem key="sync-history" @click="handleSync">
                      同步逆变器历史数据
                    </MenuItem>
                    <MenuItem key="delete" danger @click="handleDeleteStation">
                      删除
                    </MenuItem>
                  </Menu>
                </template>
              </Dropdown>
            </div>
            <div class="station-meta">
              <span>装机容量（kWp）：{{ installCapacity }}</span>
              <span>负责人：{{ station?.chargeperson || '' }}</span>
              <span>电话：{{ station?.phone || '' }}</span>
            </div>
            <div class="station-address">
              电站地址：{{ station?.address || '-' }}
            </div>
          </div>
          <div class="weather-hero">
            <span class="weather-hero__date">{{ weatherDate }}</span>
            <IconifyIcon
              class="weather-hero__icon"
              :icon="weatherIcon(currentWeatherText)"
            />
            <span class="weather-hero__text">
              {{ currentWeatherText }}
            </span>
            <span class="weather-hero__temp">{{ weatherTemp }}</span>
          </div>
        </section>

        <div class="station-main-grid">
          <Card
            :bordered="false"
            class="station-card energy-card"
            :body-style="{ padding: '0' }"
          >
            <div class="flow-title">能量流动图</div>
            <div class="energy-flow">
              <div class="energy-wire energy-wire--pv"></div>
              <div class="energy-wire energy-wire--grid"></div>
              <div class="energy-wire energy-wire--branch"></div>
              <div class="energy-node energy-node--pv">
                <div class="energy-circle energy-circle--pv">
                  <AofeiIcon color="#1677ff" name="guangfu" :size="38" />
                </div>
                <div class="energy-percent">{{ powerPercent }}%</div>
                <div class="energy-name">光伏板组件</div>
                <div class="energy-desc">直流功率：{{ energy?.p ?? 0 }}kw</div>
                <div class="energy-desc">
                  装机容量：{{ energy?.installCapacity ?? 0 }}kWp
                </div>
              </div>
              <div class="energy-node energy-node--inverter">
                <div class="energy-circle energy-circle--inverter">
                  <AofeiIcon color="#52c41a" name="nibianqi" :size="38" />
                </div>
                <div class="energy-name">逆变器</div>
                <div class="energy-desc">直流功率：{{ energy?.pdc ?? 0 }}kw</div>
              </div>
              <div class="energy-node energy-node--load">
                <div class="energy-circle energy-circle--load">
                  <AofeiIcon color="#ff7875" name="lsyd" :size="34" />
                </div>
                <div class="energy-name energy-name--load">用电</div>
              </div>
              <div class="energy-node energy-node--grid">
                <div class="energy-circle energy-circle--grid">
                  <AofeiIcon color="#69b1ff" name="zu" :size="34" />
                </div>
                <div class="energy-name">电网</div>
              </div>
            </div>
            <div class="energy-kpis">
              <div v-for="k in kpiList" :key="k.title" class="energy-kpi">
                <div class="energy-kpi__label">{{ k.title }}</div>
                <div class="energy-kpi__value">
                  {{ (k.value ?? 0).toFixed(k.precision) }}
                </div>
                <div class="energy-kpi__unit">{{ k.suffix }}</div>
              </div>
            </div>
          </Card>

          <div class="station-side">
            <Card
              :bordered="false"
              class="station-card forecast-card"
              :body-style="{ padding: '16px 18px' }"
            >
              <div class="section-head section-head--compact">
                <span class="section-title">天气预报</span>
                <span class="section-extra">{{ forecast[0]?.city || '' }}</span>
              </div>
              <div class="forecast-grid">
                <div
                  v-for="(day, idx) in forecast.slice(0, 5)"
                  :key="day.date"
                  class="forecast-day"
                >
                  <span class="forecast-day__label">
                    {{ forecastLabel(day, idx) }}
                  </span>
                  <IconifyIcon
                    class="forecast-day__icon"
                    :icon="weatherIcon(weatherText(day.weather) || '多云')"
                  />
                  <span class="forecast-day__weather">
                    {{ weatherText(day.weather) }}
                  </span>
                </div>
              </div>
            </Card>

            <Card
              :bordered="false"
              class="station-card cleaning-card"
              :body-style="{ padding: '16px 18px' }"
            >
              <div class="section-head section-head--compact">
                <span class="section-title">清洗日志</span>
              </div>
              <div class="clean-tabs">
                <button
                  class="clean-tab"
                  :class="{ 'clean-tab--active': cleanTab === 'start' }"
                  type="button"
                  @click="cleanTab = 'start'"
                >
                  开始时间
                </button>
                <button
                  class="clean-tab"
                  :class="{ 'clean-tab--active': cleanTab === 'end' }"
                  type="button"
                  @click="cleanTab = 'end'"
                >
                  完成时间
                </button>
              </div>
              <Table
                :columns="cleanColumns"
                :data-source="cleanRows"
                :locale="{ emptyText: $t(`${DM}.noData`) }"
                :pagination="false"
                :show-header="false"
                :scroll="{ y: 96 }"
                row-key="id"
                size="small"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.dataIndex === 'operation'">
                    <Button
                      size="small"
                      title="清洗时间配置"
                      type="text"
                      @click="handleEditClean(record)"
                    >
                      <IconifyIcon icon="lucide:settings" />
                    </Button>
                  </template>
                </template>
              </Table>
            </Card>
          </div>
        </div>

        <Card
          :bordered="false"
          class="station-card history-card"
          :body-style="{ padding: '18px 20px' }"
        >
          <div class="section-head">
            <span class="section-title">发电历史</span>
            <div class="section-tools">
              <Tabs v-model:active-key="historyPeriod" class="inline-tabs">
                <TabPane key="month" tab="月" />
                <TabPane key="year" tab="年" />
                <TabPane key="all" tab="全部" />
              </Tabs>
              <DatePicker
                v-model:value="historyMonth"
                :allow-clear="false"
                class="history-date"
                picker="month"
                value-format="YYYY-MM"
              />
            </div>
          </div>
          <div class="history-stats">
            <div v-for="stat in historyStats" :key="stat.label" class="history-stat">
              <div class="history-stat__label">{{ stat.label }}</div>
              <div class="history-stat__value">
                {{ stat.value }}<span>{{ stat.unit }}</span>
              </div>
            </div>
          </div>
          <EchartsUI ref="historyChartRef" height="260px" />
        </Card>

        <Card
          :bordered="false"
          class="station-card power-card"
          :body-style="{ padding: '18px 20px' }"
        >
          <div class="section-head">
            <span class="section-title">发电功率</span>
            <DatePicker
              v-model:value="powerDate"
              :allow-clear="false"
              class="power-date"
              picker="date"
              value-format="YYYY-MM-DD"
            />
          </div>
          <div class="power-tools">
            <Tabs v-model:active-key="powerTab" class="inline-tabs">
              <TabPane key="station" tab="电站" />
              <TabPane key="inverter" tab="逆变器" />
            </Tabs>
          </div>
          <EchartsUI ref="powerChartRef" height="300px" />
        </Card>
      </main>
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

    <Modal
      v-model:open="exceptionOpen"
      :confirm-loading="exceptionSaving"
      :width="820"
      cancel-text="取消"
      ok-text="确定"
      title="情况说明"
      @ok="handleSaveException"
    >
      <Spin :spinning="exceptionLoading">
        <div class="exception-table">
          <div class="exception-head">
            <span class="exception-type">问题类型</span>
            <span class="exception-desc">
              说明
              <Button
                class="exception-clear"
                type="link"
                @click="handleClearExceptions"
              >
                一键清除
              </Button>
            </span>
          </div>
          <div
            v-for="row in exceptionRows"
            :key="row.code"
            class="exception-row"
          >
            <span class="exception-type">{{ row.desc }}</span>
            <span class="exception-desc">
              <Textarea
                v-model:value="exceptionRemarks[row.code]"
                :rows="3"
                placeholder="请输入"
              />
            </span>
          </div>
        </div>
      </Spin>
    </Modal>
  </Page>
</template>

<style scoped>
.station-dashboard {
  display: flex;
  gap: 16px;
  height: calc(100vh - 170px);
  min-height: 680px;
}

.station-tree-panel {
  display: flex;
  flex: 0 0 300px;
  flex-direction: column;
  width: 300px;
  padding: 20px 18px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.station-tree-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.station-tree-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f1f1f;
}

.station-tree-actions {
  display: flex;
  gap: 2px;
  align-items: center;
}

.station-tree-actions :deep(.ant-btn) {
  color: #1677ff;
}

.station-search {
  margin-bottom: 12px;
}

.station-tree-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.station-tree-body :deep(.ant-tree) {
  background: transparent;
}

.station-tree-body :deep(.ant-tree-node-content-wrapper.ant-tree-node-selected) {
  color: #1677ff;
  background: #e6f4ff;
}

.station-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding-right: 6px;
  overflow-y: auto;
}

.station-header {
  display: flex;
  flex-shrink: 0;
  min-height: 160px;
  overflow: hidden;
  background: #fff url('/duoyun_bg.png') no-repeat right center;
  background-size: auto 100%;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.station-header-info {
  flex: 1;
  min-width: 0;
  padding: 18px 24px;
}

.station-name-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.station-name {
  overflow: hidden;
  font-size: 20px;
  font-weight: 600;
  color: #1f1f1f;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.operation-btn {
  color: #1677ff;
  border-color: #91caff;
}

.operation-btn:hover {
  color: #0958d9;
  border-color: #1677ff;
}

.station-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 40px;
  margin-top: 22px;
  font-size: 14px;
  color: #595959;
}

.station-address {
  margin-top: 14px;
  overflow: hidden;
  font-size: 14px;
  color: #595959;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.weather-hero {
  position: relative;
  display: flex;
  flex: 0 0 230px;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  justify-content: center;
  width: 230px;
  padding: 14px 18px;
  overflow: hidden;
  color: #fff;
  background: transparent;
}

.weather-hero__date {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  font-size: 13px;
}

.weather-hero__icon {
  position: relative;
  z-index: 1;
  margin-top: 2px;
  font-size: 42px;
  color: rgb(255 255 255 / 92%);
}

.weather-hero__text {
  position: relative;
  z-index: 1;
  font-size: 22px;
  font-weight: 500;
}

.weather-hero__temp {
  position: relative;
  z-index: 1;
  font-size: 13px;
}

.station-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 16px;
  align-items: stretch;
}

.station-card {
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.station-card :deep(.ant-card-body) {
  height: 100%;
}

.energy-card {
  min-height: 497px;
}

.flow-title {
  position: relative;
  padding: 18px 20px 13px;
  font-size: 16px;
  font-weight: 600;
  color: #1677ff;
  border-bottom: 1px solid #f0f0f0;
}

.flow-title::after {
  position: absolute;
  bottom: -1px;
  left: 20px;
  width: 74px;
  height: 2px;
  content: '';
  background: #1677ff;
}

.energy-flow {
  position: relative;
  min-height: 330px;
}

.energy-node {
  position: absolute;
  top: 38px;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 160px;
  text-align: center;
  transform: translateX(-50%);
}

.energy-node--pv {
  left: 14%;
}

.energy-node--inverter {
  left: 44%;
}

.energy-node--grid {
  left: 88%;
}

.energy-node--load {
  top: 190px;
  left: 64%;
}

.energy-circle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
}

.energy-circle--pv {
  background: #e6f4ff;
}

.energy-circle--inverter {
  background: #f6ffed;
}

.energy-circle--grid {
  background: #eef4ff;
}

.energy-circle--load {
  background: #fff1f0;
}

.energy-percent {
  margin-top: 5px;
  font-size: 13px;
  color: #1677ff;
}

.energy-name {
  margin-top: 6px;
  font-size: 14px;
  color: #595959;
}

.energy-name--load {
  color: #ff7875;
}

.energy-desc {
  margin-top: 5px;
  font-size: 12px;
  color: #8c8c8c;
}

.energy-wire {
  position: absolute;
  top: 75px;
  height: 0;
  border-top: 2px dashed #52c41a;
}

.energy-wire--pv {
  left: 19%;
  width: 20%;
}

.energy-wire--grid {
  left: 49%;
  width: 34%;
}

.energy-wire--branch {
  top: 75px;
  left: 64%;
  width: 0;
  height: 115px;
  border-top: 0;
  border-left: 2px dashed #52c41a;
}

.energy-kpis {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  padding: 18px 20px 16px;
  border-top: 1px solid #f0f0f0;
}

.energy-kpi__label {
  font-size: 13px;
  color: #595959;
}

.energy-kpi__value {
  margin-top: 8px;
  font-size: 23px;
  font-weight: 600;
  line-height: 1.25;
  color: #1f1f1f;
}

.energy-kpi__unit {
  margin-top: 3px;
  font-size: 13px;
  color: #8c8c8c;
}

.station-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.forecast-card {
  flex: 0 0 auto;
  min-height: 0;
}

.cleaning-card {
  flex: 1 1 auto;
  min-height: 0;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.section-head--compact {
  margin-bottom: 12px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f1f1f;
}

.section-extra {
  font-size: 12px;
  color: #8c8c8c;
}

.section-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.forecast-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 2px;
  text-align: center;
}

.forecast-day {
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: center;
  font-size: 12px;
}

.forecast-day__label {
  font-weight: 500;
  color: #1f1f1f;
}

.forecast-day__icon {
  font-size: 24px;
  color: #faad14;
}

.forecast-day__weather {
  color: #8c8c8c;
}

.clean-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin-bottom: 10px;
  overflow: hidden;
  background: #f0f7ff;
  border-radius: 4px;
}

.clean-tab {
  padding: 7px 8px;
  font-size: 13px;
  color: #1677ff;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.clean-tab--active {
  color: #fff;
  background: #1677ff;
}

.cleaning-card :deep(.ant-table-thead) {
  display: none;
}

.cleaning-card :deep(.ant-table) {
  background: transparent;
}

.history-card,
.power-card {
  flex-shrink: 0;
}

.inline-tabs :deep(.ant-tabs-nav) {
  margin: 0;
}

.inline-tabs :deep(.ant-tabs-nav::before) {
  border-bottom: 0;
}

.inline-tabs :deep(.ant-tabs-tab) {
  padding: 4px 0;
}

.history-date {
  width: 120px;
}

.history-stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  padding: 6px 0 4px;
}

.history-stat__label {
  font-size: 13px;
  color: #595959;
}

.history-stat__value {
  margin-top: 10px;
  font-size: 23px;
  font-weight: 600;
  line-height: 1.2;
  color: #1f1f1f;
}

.history-stat__value span {
  margin-left: 4px;
  font-size: 13px;
  font-weight: 400;
  color: #8c8c8c;
}

.power-tools {
  display: flex;
  gap: 12px;
  align-items: center;
  margin: 2px 0 4px;
}

.power-date {
  width: 130px;
}

.exception-table {
  overflow: hidden;
  border: 1px solid hsl(var(--border));
  border-radius: 6px;
}

.exception-head,
.exception-row {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
}

.exception-head {
  align-items: center;
  color: hsl(var(--foreground));
  background: linear-gradient(90deg, #dbeafe 0%, #eff6ff 100%);
}

.exception-row + .exception-row {
  border-top: 1px solid hsl(var(--border));
}

.exception-head .exception-desc {
  display: flex;
  gap: 4px;
  align-items: center;
  font-weight: 500;
}

.exception-type {
  padding: 12px;
  font-size: 14px;
  text-align: center;
}

.exception-desc {
  min-width: 0;
  padding: 12px 16px;
}

.exception-clear {
  height: auto;
  padding: 0 4px;
}

.exception-table :deep(.ant-input) {
  resize: vertical;
}

@media (max-width: 1200px) {
  .station-dashboard {
    height: auto;
    min-height: 0;
  }

  .station-tree-panel {
    flex-basis: 280px;
    width: 280px;
  }

  .station-main-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .station-side {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 767px) {
  .station-dashboard {
    flex-direction: column;
  }

  .station-tree-panel {
    flex: none;
    width: 100%;
    height: 300px;
  }

  .station-header {
    flex-direction: column;
  }

  .weather-hero {
    flex: none;
    width: 100%;
    min-height: 130px;
  }

  .station-side {
    display: flex;
  }

  .energy-flow {
    min-height: 340px;
  }

  .energy-node {
    width: 110px;
  }

  .energy-circle {
    width: 60px;
    height: 60px;
  }

  .energy-wire {
    top: 68px;
  }

  .energy-node--load {
    top: 180px;
  }

  .energy-wire--branch {
    top: 68px;
    height: 112px;
  }

  .energy-kpis,
  .history-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }

  .station-meta {
    gap: 8px 20px;
  }
}
</style>