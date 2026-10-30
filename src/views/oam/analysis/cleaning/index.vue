<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';
import type { Dayjs } from 'dayjs';

import type { TableColumnsType } from 'ant-design-vue';
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';

import { useWindowSize } from '@vueuse/core';
import { Page } from '@vben/common-ui';
import {
  CircleAlert,
  CircleCheckBig,
  Download as DownloadIcon,
  Pencil,
  RotateCw,
  Search,
} from '@vben/icons';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Card,
  DatePicker,
  Empty,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Segmented,
  Spin,
  Switch,
  Table,
  TabPane,
  Tabs,
  Tag,
  Tooltip,
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  downloadCleaningExcel,
  getAreaSiteTree,
  getCleaningAreaPage,
  getCleaningDailyPage,
  getCleaningRecommendations,
  getCleaningSetting,
  getCleaningStringPage,
  updateCleaningSetting,
} from '#/api/oam/analysis';

defineOptions({ name: 'PowerPlantCleaningAnalysis' });

interface RegionNode {
  children?: RegionNode[];
  count: number;
  isStation: boolean;
  key: string;
  mustCount?: number;
  suggestCleaned?: boolean;
  suggestCount?: number;
  title: string;
}

const { height: windowHeight, width: windowWidth } = useWindowSize();

const YESTERDAY = dayjs().subtract(1, 'day');

/* ---------------------------------------------------------------- 地区树 */
const rawTree = ref<AnalysisApi.AreaSiteNode[]>([]);
/** 建议清洗电站 uuid 集合（getRecommendationsGroup） */
const recommendedSites = ref<Set<string>>(new Set());
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);
const treeKeyword = ref('');
const treeLoading = ref(false);
const regionName = ref('');
const mode = ref<'region' | 'site'>('region');
const selectedSite = ref<{
  siteName: string;
  siteUuid: string;
  suggested?: boolean;
}>();

/**
 * 生成地区树节点。
 * 省/市级节点的 suggestCount 为下级电站中「建议清洗」的数量汇总，
 * 电站节点 suggestCount 为 1/0，决定是否显示清洗图标。
 */
function toRegionNodes(
  nodes: AnalysisApi.AreaSiteNode[],
  suggested: Set<string>,
): RegionNode[] {
  return nodes.map((node) => {
    const children = node.children?.length
      ? toRegionNodes(node.children, suggested)
      : [];
    const isStation = children.length === 0;
    const suggestCount = isStation
      ? suggested.has(node.uuid)
        ? 1
        : 0
      : children.reduce((sum, child) => sum + (child.suggestCount ?? 0), 0);
    return {
      children,
      count: suggestCount,
      isStation,
      key: node.uuid,
      mustCount: Number(node.mustCount ?? 0),
      suggestCleaned: suggestCount > 0,
      suggestCount,
      title: node.regionname,
    };
  });
}

const treeData = computed(() =>
  toRegionNodes(rawTree.value, recommendedSites.value),
);

function collectExpandable(nodes: RegionNode[]): string[] {
  const keys: string[] = [];
  const walk = (list: RegionNode[]) => {
    for (const node of list) {
      if (node.children?.length) {
        keys.push(node.key);
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return keys;
}

function filterNodes(nodes: RegionNode[], keyword: string): RegionNode[] {
  if (!keyword) {
    return nodes;
  }
  const result: RegionNode[] = [];
  for (const node of nodes) {
    if (node.title.toLowerCase().includes(keyword)) {
      result.push(node);
      continue;
    }
    const children = filterNodes(node.children ?? [], keyword);
    if (children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

const filteredTree = computed(() =>
  filterNodes(treeData.value, treeKeyword.value.trim().toLowerCase()),
);

const recommendedTotal = computed(() => {
  if (recommendedSites.value.size > 0) {
    return recommendedSites.value.size;
  }
  let total = 0;
  const walk = (nodes: RegionNode[]) => {
    for (const node of nodes) {
      if (node.isStation) {
        total += node.suggestCount ?? 0;
      } else {
        walk(node.children ?? []);
      }
    }
  };
  walk(treeData.value);
  return total;
});

watch(treeKeyword, () => {
  expandedKeys.value = collectExpandable(filteredTree.value);
});

/* ---------------------------------------------------------------- 汇总 */


/* ---------------------------------------------------------------- 地区电站表格 */
const regionRows = ref<AnalysisApi.CleaningRow[]>([]);
/** 当前地区全部「建议清洗」电站（用于清洗建议汇总，非当前分页） */
const regionAggRows = ref<AnalysisApi.CleaningRow[]>([]);
const regionTotal = ref(0);
const regionLoading = ref(false);
const tablePage = reactive({ current: 1, pageSize: 10 });
const regionTab = ref<'suggestion' | 'table'>('suggestion');
const stationKeyword = ref('');
const appliedStationKeyword = ref('');
const sortState = reactive<{ key: string; order: 'ascend' | 'descend' }>({
  key: 'pollute',
  order: 'descend',
});

const regionSuggestRows = computed(() =>
  regionAggRows.value.filter((row) => isSuggested(row)),
);

const regionSuggestTotal = computed(() => regionSuggestRows.value.length);

function recoverEnergyOf(row: {
  installcapacity?: number;
  pollute?: number;
}) {
  return Number(row.installcapacity ?? 0) * 4 * 30 * Number(row.pollute ?? 0) * 0.6;
}

function recoverIncomeOf(row: {
  installcapacity?: number;
  pollute?: number;
  priceEnergy?: number;
}) {
  return recoverEnergyOf(row) * Number(row.priceEnergy ?? 0);
}

function isSuggested(row: {
  siteUuid?: string;
  suggestCleaned?: string;
}) {
  return (
    recommendedSites.value.has(String(row.siteUuid)) ||
    String(row.suggestCleaned) === 'true'
  );
}

const regionPolluteValue = computed(() => {
  const rows = regionSuggestRows.value;
  return rows.length
    ? rows.reduce((sum, row) => sum + Number(row.pollute ?? 0), 0) / rows.length
    : 0;
});

const regionSuggestionDeadline = computed(() =>
  dayjs().add(7, 'day').format('YYYY-MM-DD'),
);

const regionSuggestionRecoverEnergy = computed(() =>
  regionSuggestRows.value.reduce((sum, row) => sum + recoverEnergyOf(row), 0),
);

const regionSuggestionRecoverIncome = computed(() =>
  regionSuggestRows.value.reduce((sum, row) => sum + recoverIncomeOf(row), 0),
);

const regionSuggestionCleanCost = computed(() =>
  regionSuggestRows.value.reduce(
    (sum, row) => sum + Number(row.priceTotalClean ?? 0),
    0,
  ),
);

const regionLastCleanTime = computed(() => {
  const values = regionSuggestRows.value
    .map((row) => String(row.lastCleanTime ?? ''))
    .filter(Boolean)
    .sort();
  return values.at(-1)?.slice(0, 10) ?? '-';
});

const regionSuggestionRecommended = computed(() => regionSuggestTotal.value > 0);

const regionSuggestionLevel = computed(() =>
  regionPolluteValue.value >= 0.1 ? '高' : '中',
);

const regionSuggestionText = computed(() => {
  const percent = (regionPolluteValue.value * 100).toFixed(0);
  if (!regionSuggestionRecommended.value) {
    return `当前区域平均污染度 ${percent}%，暂无建议清洗的电站。建议持续关注污染度变化，达到清洗条件后再安排。`;
  }
  return `当前区域平均污染度 ${percent}%，共 ${regionSuggestTotal.value} 个电站建议安排清洗。建议在 ${regionSuggestionDeadline.value} 前完成，预计未来 30 天可挽回约 ${formatInt(regionSuggestionRecoverEnergy.value)} kWh 发电量，折合电费 ${formatInt(regionSuggestionRecoverIncome.value)} 元。`;
});

const regionSuggestionMetrics = computed(() => [
  {
    label: '当前污染度',
    unit: '%',
    value: (regionPolluteValue.value * 100).toFixed(0),
  },
  {
    label: '建议清洗时间',
    unit: '',
    value: regionSuggestionRecommended.value
      ? `${regionSuggestionDeadline.value} 前`
      : '暂不需要',
  },
  {
    label: '上次清洗时间',
    unit: '',
    value: regionLastCleanTime.value,
  },
  {
    label: '清洗成本',
    unit: '元',
    value: formatInt(regionSuggestionCleanCost.value),
  },
  {
    label: '预计挽回发电量',
    unit: 'kWh',
    value: formatInt(regionSuggestionRecoverEnergy.value),
  },
  {
    label: '预计挽回损失电费',
    unit: '元',
    value: formatInt(regionSuggestionRecoverIncome.value),
  },
]);
const regionColumns: TableColumnsType<AnalysisApi.CleaningRow> = [
  {
    dataIndex: 'siteName',
    key: 'siteName',
    sorter: true,
    title: '电站名称',
    width: 155,
  },
  {
    dataIndex: 'provincecitydistrict',
    ellipsis: true,
    key: 'provincecitydistrict',
    title: '所在地区',
    width: 100,
  },
  {
    dataIndex: 'installcapacity',
    key: 'installcapacity',
    sorter: true,
    title: '装机容量 (kWp)',
    width: 85,
  },
  {
    align: 'center',
    dataIndex: 'pollute',
    key: 'pollute',
    sorter: true,
    title: '电站污染度',
    width: 105,
  },
  {
    dataIndex: 'lastCleanTime',
    key: 'lastCleanTime',
    sorter: true,
    title: '上次清洗时间',
    width: 120,
  },
  {
    dataIndex: 'priceTotalClean',
    key: 'priceTotalClean',
    title: '清洗成本 (元)',
    width: 90,
  },
  {
    align: 'right',
    key: 'recoverIncome',
    title: '预计挽回损失 (元)',
    width: 105,
  },
  {
    align: 'center',
    key: 'suggestStatus',
    title: '是否建议清洗',
    width: 118,
  },
  {
    align: 'center',
    fixed: 'right',
    key: 'action',
    title: '操作',
    width: 110,
  },
];

const detailChartHeight = computed(() =>
  Math.max(windowHeight.value - 548, 300),
);
const regionTableHeight = computed(() => Math.max(windowHeight.value - 470, 240));
const detailTableHeight = computed(() => Math.max(windowHeight.value - 518, 240));

/* ---------------------------------------------------------------- 电站详情 */
const detailDateRange = ref<[Dayjs, Dayjs]>([
  dayjs().subtract(1, 'month').subtract(1, 'day'),
  YESTERDAY,
]);
const detailRows = ref<AnalysisApi.CleaningDailyRow[]>([]);
const detailLoading = ref(false);
const detailTab = ref('suggestion');
const detailChartMetric = ref<'generation' | 'loss'>('loss');
const showLabels = ref(true);
const showChartLabels = computed(
  () => showLabels.value && windowWidth.value > 900,
);
const setting = ref<AnalysisApi.CleaningSetting>();
const stringGroups = ref<AnalysisApi.CleaningStringGroup[]>([]);
const stringLoading = ref(false);
const detailChartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(detailChartRef);

const latestDetailRow = computed(
  () => detailRows.value[detailRows.value.length - 1],
);

const cleanUnitPrice = computed(() => {
  const capacity = Number(setting.value?.installCapacity ?? 0);
  return capacity
    ? Number(setting.value?.priceTotalClean ?? 0) / capacity
    : 0;
});

const suggestionPollute = computed(() =>
  Number(latestDetailRow.value?.pollute ?? 0),
);
const suggestionRecommended = computed(() =>
  Boolean(selectedSite.value?.suggested),
);
const suggestionLevel = computed(() => {
  if (!suggestionRecommended.value) {
    return '低';
  }
  return suggestionPollute.value >= 0.1 ? '高' : '中';
});
const suggestionRecoverEnergy = computed(() => {
  const capacity = Number(
    setting.value?.installCapacity ??
      latestDetailRow.value?.installcapacity ??
      0,
  );
  return capacity * 4 * 30 * suggestionPollute.value * 0.6;
});
const suggestionRecoverIncome = computed(
  () =>
    suggestionRecoverEnergy.value * Number(setting.value?.priceEnergy ?? 0),
);
const suggestionDeadline = computed(() =>
  dayjs().add(7, 'day').format('YYYY-MM-DD'),
);
const suggestionText = computed(() => {
  const percent = (suggestionPollute.value * 100).toFixed(0);
  if (suggestionRecommended.value) {
    return `当前污染度 ${percent}%，系统评估建议安排清洗。建议在 ${suggestionDeadline.value} 前完成，预计未来 30 天可挽回约 ${formatInt(suggestionRecoverEnergy.value)} kWh 发电量，折合电费 ${formatInt(suggestionRecoverIncome.value)} 元。`;
  }
  return `当前污染度 ${percent}%，系统评估暂不建议清洗。建议持续关注污染度变化，达到清洗条件后再安排，避免过度清洗增加成本。`;
});
const suggestionMetrics = computed(() => [
  {
    label: '当前污染度',
    unit: '%',
    value: (suggestionPollute.value * 100).toFixed(0),
  },
  {
    label: '建议清洗时间',
    unit: '',
    value: suggestionRecommended.value ? `${suggestionDeadline.value} 前` : '暂不需要',
  },
  {
    label: '上次清洗时间',
    unit: '',
    value: latestDetailRow.value?.lastCleanTime?.slice(0, 10) ?? '-',
  },
  {
    label: '清洗成本',
    unit: '元',
    value: formatMoney(setting.value?.priceTotalClean),
  },
  {
    label: '预计挽回发电量',
    unit: 'kWh',
    value: formatInt(suggestionRecoverEnergy.value),
  },
  {
    label: '预计挽回损失电费',
    unit: '元',
    value: formatInt(suggestionRecoverIncome.value),
  },
]);

function formatInt(value: number | string | undefined) {
  return Math.round(Number(value ?? 0)).toLocaleString('zh-CN');
}

const detailColumns: TableColumnsType<AnalysisApi.CleaningDailyRow> = [
  {
    dataIndex: 'countEndTime',
    key: 'countEndTime',
    sorter: (a, b) => dayjs(a.countEndTime).valueOf() - dayjs(b.countEndTime).valueOf(),
    title: '日期',
    width: 100,
  },
  {
    dataIndex: 'installcapacity',
    key: 'installcapacity',
    title: '装机容量 (kWp)',
    width: 90,
  },
  {
    dataIndex: 'lossEnergy',
    key: 'lossEnergy',
    title: '当日损失发电量 (kWh)',
    width: 120,
  },
  {
    dataIndex: 'priceEnergy',
    key: 'priceEnergy',
    title: '度电单价 (元/kWh)',
    width: 105,
  },
  {
    dataIndex: 'lossIncome',
    key: 'lossIncome',
    sorter: (a, b) => a.lossIncome - b.lossIncome,
    title: '当日损失电费 (元)',
    width: 110,
  },
  {
    dataIndex: 'lossEnergyTotal',
    key: 'lossEnergyTotal',
    title: '累计损失发电量 (kWh)',
    width: 140,
  },
  {
    dataIndex: 'lossIncomeTotal',
    key: 'lossIncomeTotal',
    title: '累计损失电费 (元)',
    width: 120,
  },
  {
    align: 'center',
    dataIndex: 'pollute',
    fixed: 'right',
    key: 'pollute',
    title: '电站污染度',
    width: 110,
  },
  {
    align: 'center',
    dataIndex: 'achievementRate',
    fixed: 'right',
    key: 'achievementRate',
    title: '达成率 (PR)',
    width: 110,
  },
];

const stringLevelStyle: Record<
  string,
  { bgColor: string; color: string; pvColor: string }
> = {
  '-1': { bgColor: '#E8E8E7', color: 'rgb(166, 166, 166)', pvColor: '#000' },
  '0': { bgColor: '#FCB6B3', color: '#652216', pvColor: '#DC2626' },
  '1': { bgColor: '#FCDBB3', color: '#653516', pvColor: '#EA580C' },
  '2': { bgColor: '#FCF0B3', color: '#655516', pvColor: '#CA8A04' },
  '3': { bgColor: '#B3E5FC', color: '#164D65', pvColor: '#2563EB' },
  '4': { bgColor: '#B6FCB3', color: '#166534', pvColor: '#16A326' },
};

function formatMoney(value: number | string | undefined) {
  return Number(value ?? 0).toFixed(2);
}

/* ---------------------------------------------------------------- 数据加载 */
async function loadTree() {
  treeLoading.value = true;
  try {
    const endDate = YESTERDAY.format('YYYY-MM-DD');
    const [list, recommended] = await Promise.all([
      getAreaSiteTree({ endDate }),
      getCleaningRecommendations({ date: endDate }).catch(() => ({})),
    ]);
    rawTree.value = list ?? [];
    recommendedSites.value = new Set(Object.keys(recommended ?? {}));
    expandedKeys.value = collectExpandable(treeData.value);
  } finally {
    treeLoading.value = false;
  }
}

function sortParams() {
  return { [`${sortState.key}Asc`]: sortState.order === 'ascend' };
}

async function loadRegionRows() {
  regionLoading.value = true;
  try {
    const query = {
      current: tablePage.current,
      date: YESTERDAY.format('YYYY-MM-DD'),
      pageSize: tablePage.pageSize,
      regionName: regionName.value,
      siteName: appliedStationKeyword.value,
      suggestOnly: 'true',
      ...sortParams(),
    };
    const [body, aggBody] = await Promise.all([
      getCleaningAreaPage(query),
      // 建议清洗汇总需要地区全量数据，不受当前分页影响
      getCleaningAreaPage({
        current: 1,
        date: query.date,
        pageSize: 2000,
        regionName: regionName.value,
        siteName: appliedStationKeyword.value,
        suggestOnly: 'true',
      }).catch(() => null),
    ]);
    regionRows.value = body?.data ?? [];
    regionTotal.value = Number(body?.total ?? 0);
    regionAggRows.value = aggBody?.data ?? [];
  } finally {
    regionLoading.value = false;
  }
}

async function loadSiteDetail() {
  const site = selectedSite.value;
  if (!site) {
    return;
  }
  detailLoading.value = true;
  stringLoading.value = true;
  const [start, end] = detailDateRange.value ?? [];
  const startTime = (start ?? YESTERDAY).format('YYYY-MM-DD');
  const endTime = (end ?? YESTERDAY).format('YYYY-MM-DD');
  try {
    // 逐日趋势用 dayMppt/site/page（powerStationPollute/page/site 对该账号恒返回空）
    const [dailyResult, settingResult, stringResult] = await Promise.allSettled([
      getCleaningDailyPage({
        current: 1,
        endDate: endTime,
        pageSize: 9999,
        siteUuid: site.siteUuid,
        startDate: startTime,
      }),
      // month 不传，由后端返回当前月配置（传 yyyy-MM 会被判为参数有误）
      getCleaningSetting({ siteUuid: site.siteUuid }),
      getCleaningStringPage({
        current: 1,
        endTime,
        pageSize: 9999,
        siteUuid: site.siteUuid,
        startTime,
      }),
    ]);

    const dailyRows =
      dailyResult.status === 'fulfilled' ? (dailyResult.value?.data ?? []) : [];
    detailRows.value = dailyRows
      .map((row) => ({
        ...row,
        countEndTime: row.countEndTime ?? row.date ?? '',
        dateCleaned: row.dateCleaned ?? row.cleaned ?? false,
        suggestCleaned: row.suggestCleaned ?? '',
      }))
      .sort((a, b) => String(a.countEndTime).localeCompare(String(b.countEndTime)));

    const latest = detailRows.value[detailRows.value.length - 1];
    const settingBody =
      settingResult.status === 'fulfilled' ? settingResult.value : null;
    setting.value = settingBody ?? {
      installCapacity: Number(latest?.installcapacity ?? 0),
      lossEnergy: latest?.lossEnergy ?? 0,
      lossEnergyTotal: latest?.lossEnergyTotal ?? 0,
      month: dayjs().format('YYYY-MM'),
      priceEnergy: Number(latest?.priceEnergy ?? 0),
      priceTotalClean: Number(latest?.priceTotalClean ?? 0),
      siteUuid: site.siteUuid,
    };
    stringGroups.value =
      stringResult.status === 'fulfilled'
        ? (stringResult.value?.data ?? [])
        : [];
    await nextTick();
    renderChart();
  } finally {
    detailLoading.value = false;
    stringLoading.value = false;
  }
}

/* ---------------------------------------------------------------- 交互 */
function handleTreeSelect(_keys: any[], info: any) {
  const node = info?.selectedNodes?.[0] as RegionNode | undefined;
  if (!node) {
    return;
  }
  if (node.isStation) {
    openSite(node.key, node.title, (node.suggestCount ?? 0) > 0);
    return;
  }
  mode.value = 'region';
  selectedSite.value = undefined;
  regionName.value = node.title;
  regionTab.value = 'suggestion';
  tablePage.current = 1;
  loadRegionRows();
}

function openSite(siteUuid: string, siteName: string, suggested?: boolean) {
  selectedSite.value = {
    siteName,
    siteUuid,
    // 以「建议清洗电站清单」为准，列表行的 suggestCleaned 作为兜底
    suggested: recommendedSites.value.has(siteUuid) || suggested === true,
  };
  selectedKeys.value = [siteUuid];
  mode.value = 'site';
  detailTab.value = 'suggestion';
  loadSiteDetail();
}

function applyStationSearch() {
  appliedStationKeyword.value = stationKeyword.value.trim();
  tablePage.current = 1;
  loadRegionRows();
}

function resetStationSearch() {
  stationKeyword.value = '';
  appliedStationKeyword.value = '';
  tablePage.current = 1;
  loadRegionRows();
}

function handleTableChange(pagination: any, _filters: any, sorter: any) {
  const currentSorter = Array.isArray(sorter) ? sorter[0] : sorter;
  if (currentSorter?.order) {
    sortState.key = String(currentSorter.columnKey ?? 'pollute');
    sortState.order = currentSorter.order;
  } else {
    sortState.key = 'pollute';
    sortState.order = 'descend';
  }
  tablePage.current = Number(pagination?.current ?? 1);
  tablePage.pageSize = Number(pagination?.pageSize ?? 10);
  loadRegionRows();
}

async function refreshAll() {
  treeKeyword.value = '';
  regionName.value = '';
  mode.value = 'region';
  selectedSite.value = undefined;
  selectedKeys.value = [];
  tablePage.current = 1;
  await Promise.all([loadTree(), loadRegionRows()]);
  message.success('刷新成功');
}

function handleRegionRefresh() {
  refreshAll();
}

async function exportExcel() {
  try {
    excelLoading.value = true;
    const blob = await downloadCleaningExcel({
      regionName: regionName.value || undefined,
      suggestOnly: 'true',
    });
    const url = URL.createObjectURL(
      blob instanceof Blob ? blob : new Blob([blob as any]),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = '光伏电站清洗分析列表.xls';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.success('导出成功');
  } catch {
    message.error('导出失败，请重试');
  } finally {
    excelLoading.value = false;
  }
}

const excelLoading = ref(false);

function disabledDetailDate(current: Dayjs, info?: { from?: Dayjs }) {
  if (!current) {
    return false;
  }
  if (current.isAfter(YESTERDAY, 'day')) {
    return true;
  }
  const from = info?.from;
  return from ? Math.abs(current.diff(from, 'day')) >= 366 : false;
}

function applyDetailQuery() {
  loadSiteDetail();
}

function resetDetailQuery() {
  detailDateRange.value = [
    dayjs().subtract(1, 'month').subtract(1, 'day'),
    YESTERDAY,
  ];
  loadSiteDetail();
}

function applyHalfYear() {
  detailDateRange.value = [dayjs().subtract(6, 'month').subtract(1, 'day'), YESTERDAY];
  loadSiteDetail();
}

/* ---------------------------------------------------------------- 图表 */
function buildChartOption() {
  const rows = detailRows.value;
  const lossMode = detailChartMetric.value === 'loss';
  const metricName = lossMode ? '当日损失电费 (元)' : '当日发电量 (kWh)';
  const metricData = rows.map((row) =>
    Number(lossMode ? row.lossIncome : row.energyKwh ?? 0).toFixed(2),
  );
  const pollutionData = rows.map((row) =>
    (Number(row.pollute ?? 0) * 100).toFixed(0),
  );
  const cleanedIndexes = rows
    .map((row, index) => (row.dateCleaned ? index : -1))
    .filter((index) => index >= 0);
  const cleanedAreas = cleanedIndexes
    .map((index) => {
      const next = rows[index + 1];
      return next ? [{ xAxis: rows[index]!.countEndTime }, { xAxis: next.countEndTime }] : null;
    })
    .filter(Boolean) as Array<[{ xAxis: string }, { xAxis: string }]>;

  const series: any[] = [
    {
      barWidth: '40%',
      color: lossMode ? '#918DF3' : '#E5B0EF',
      data: metricData,
      itemStyle: {},
      label: { position: 'top', show: showChartLabels.value },
      labelLayout: { hideOverlap: true },
      markLine: {
        data: cleanedIndexes.map((index) => ({ xAxis: index })),
        label: {
          formatter: '清洗时间',
          padding: [0, 0, 0, 0],
          show: true,
        },
        lineStyle: { color: '#E67000', width: 1 },
        symbolSize: [12, 12],
      },
      name: metricName,
      type: 'bar',
      yAxisIndex: 0,
    },
    {
      color: '#1EB5E4',
      data: pollutionData,
      label: {
        formatter: (params: any) => `${params.value}%`,
        show: showChartLabels.value,
      },
      labelLayout: { hideOverlap: true },
      lineStyle: { color: '#1EB5E4', width: 1 },
      name: '电站污染度 (%)',
      smooth: true,
      symbol: 'circle',
      symbolSize: 2,
      type: 'line',
      yAxisIndex: 2,
    },
  ];
  if (cleanedAreas.length > 0) {
    series.push({
      data: rows.map(() => 0),
      itemStyle: { color: '#FCAB1C' },
      lineStyle: { width: 0 },
      markArea: {
        data: cleanedAreas,
        itemStyle: {
          borderColor: '#FCAB1C',
          borderType: 'dashed',
          borderWidth: 1,
          color: 'rgba(250, 84, 28, 0.05)',
          textStyle: { lineHeight: 26 },
        },
        label: { offset: [0, 40], position: 'top', show: false },
      },
      name: '神经网络训练期',
      smooth: false,
      symbolSize: 0,
      type: 'line',
      yAxisIndex: 1,
    });
  }

  return {
    backgroundColor: 'transparent',
    dataZoom: [
      {
        end: rows.length > 40 ? 35 : 100,
        show: true,
        start: 0,
        type: 'inside',
      },
    ],
    grid: {
      bottom: 0,
      containLabel: true,
      left: '24px',
      right: '0px',
      top: 60,
    },
    legend: {
      icon: 'circle',
      itemHeight: 14,
      itemWidth: 18,
      left: 'center',
      show: true,
      textStyle: { fontSize: 12, lineHeight: 12 },
      top: 0,
    },
    series,
    tooltip: {
      confine: true,
      formatter: (params: any[]) => {
        if (!params?.length) {
          return '';
        }
        let html = `${params[0]?.name ?? ''}<br/>`;
        params.forEach((item, index) => {
          if (index === 2 && String(item.seriesName).includes('建议清洗')) {
            html += `<div style="display:flex;justify-content:space-between"><span>${item.marker}${item.seriesName}</span><span style="margin-left:16px">是</span></div>`;
          } else if (index >= 2) {
            html += '';
          } else {
            const unit = index === 0 ? (lossMode ? '元' : 'kWh') : '%';
            html += `<div style="display:flex;justify-content:space-between"><span>${item.marker}${String(item.seriesName).split('(')[0]}</span><span style="margin-left:16px">${item.value} ${unit}</span></div>`;
          }
        });
        return html;
      },
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: { color: '#595959' },
      axisTick: { alignWithLabel: true },
      data: rows.map((row) => row.countEndTime),
      type: 'category',
    },
    yAxis: [
      {
        alignTicks: true,
        name: lossMode ? '当日损失电费（元）' : '当日发电量 (kWh)',
        type: 'value',
      },
      { name: '当日发电量 (kWh)', show: false, type: 'value' },
      {
        alignTicks: true,
        name: '电站污染度（%）',
        nameTextStyle: { padding: [0, 0, 0, -40] },
        type: 'value',
      },
    ],
  } as any;
}

function renderChart() {
  if (!detailChartRef.value || detailRows.value.length === 0) {
    return;
  }
  renderEcharts(buildChartOption());
}

watch([detailRows, detailChartMetric, showLabels], async () => {
  await nextTick();
  renderChart();
});

watch(detailTab, async (tab) => {
  if (tab === 'chart') {
    await nextTick();
    renderChart();
  }
});

/* ---------------------------------------------------------------- 配置弹窗 */
const priceModal = reactive({
  month: dayjs(),
  open: false,
  priceEnergy: 0,
  priceTotalClean: 0,
  saving: false,
  siteUuid: '',
});

const cleanModal = reactive({
  installCapacity: 0,
  open: false,
  priceTotalClean: 0,
  saving: false,
  unitPrice: 0,
});

function openPriceModal(record?: {
  priceEnergy?: number;
  priceTotalClean?: number;
  siteUuid?: string;
}) {
  const isDetail = mode.value === 'site' && selectedSite.value;
  priceModal.siteUuid =
    record?.siteUuid ?? selectedSite.value?.siteUuid ?? '';
  priceModal.month = dayjs(setting.value?.month ?? dayjs().format('YYYY-MM'));
  priceModal.priceEnergy = Number(
    record?.priceEnergy ?? setting.value?.priceEnergy ?? 0,
  );
  priceModal.priceTotalClean = Number(
    record?.priceTotalClean ??
      (isDetail ? setting.value?.priceTotalClean : 0) ??
      0,
  );
  priceModal.open = true;
}

function openCleanModal() {
  cleanModal.installCapacity = Number(setting.value?.installCapacity ?? 0);
  cleanModal.priceTotalClean = Number(setting.value?.priceTotalClean ?? 0);
  cleanModal.unitPrice = cleanModal.installCapacity
    ? cleanModal.priceTotalClean / cleanModal.installCapacity
    : 0;
  cleanModal.open = true;
}

function onCleanUnitChange(value: number | string | null) {
  const unit = Number(value ?? 0);
  cleanModal.unitPrice = unit;
  cleanModal.priceTotalClean = Number(
    (unit * cleanModal.installCapacity).toFixed(2),
  );
}

function onCleanTotalChange(value: number | string | null) {
  const total = Number(value ?? 0);
  cleanModal.priceTotalClean = total;
  cleanModal.unitPrice = cleanModal.installCapacity
    ? Number((total / cleanModal.installCapacity).toFixed(2))
    : 0;
}

async function onPriceMonthChange(value: any) {
  if (!priceModal.siteUuid || !value) {
    return;
  }
  const response = await getCleaningSetting({
    month: dayjs(value).format('YYYY-MM'),
    siteUuid: priceModal.siteUuid,
  });
  priceModal.priceEnergy = Number(response?.priceEnergy ?? 0);
  priceModal.priceTotalClean = Number(response?.priceTotalClean ?? 0);
}

async function savePriceSetting() {
  if (!priceModal.siteUuid) {
    return;
  }
  if (!priceModal.month) {
    message.warning('请选择目标时间');
    return;
  }
  priceModal.saving = true;
  try {
    await updateCleaningSetting({
      itemList: [
        {
          priceEnergy: Number(priceModal.priceEnergy ?? 0),
          priceTotalClean: Number(priceModal.priceTotalClean ?? 0),
          siteUuid: priceModal.siteUuid,
        },
      ],
      month: `${dayjs(priceModal.month).format('YYYY-MM')}-01`,
    });
    message.success('提交成功');
    priceModal.open = false;
    if (mode.value === 'site') {
      await loadSiteDetail();
    }
    await loadRegionRows();
  } catch {
    message.error('提交失败，请重试！');
  } finally {
    priceModal.saving = false;
  }
}

async function saveCleanSetting() {
  if (!selectedSite.value) {
    return;
  }
  cleanModal.saving = true;
  try {
    await updateCleaningSetting({
      itemList: [
        {
          priceEnergy: Number(setting.value?.priceEnergy ?? 0),
          priceTotalClean: Number(cleanModal.priceTotalClean ?? 0),
          siteUuid: selectedSite.value.siteUuid,
        },
      ],
      month: `${dayjs().format('YYYY-MM')}-01`,
    });
    message.success('提交成功');
    cleanModal.open = false;
    await loadSiteDetail();
    await loadRegionRows();
  } catch {
    message.error('提交失败，请重试！');
  } finally {
    cleanModal.saving = false;
  }
}

onMounted(async () => {
  await Promise.all([loadTree(), loadRegionRows()]);
});
</script>

<template>
  <Page content-class="!p-0">
    <div class="cleaning-page">
      <aside class="cleaning-tree">
        <div class="tree-header">
          <span class="tree-title">选择电站</span>
          <div class="tree-actions">
            <Tooltip title="导出光伏电站清洗分析列表">
              <Button
                :loading="excelLoading"
                size="small"
                type="text"
                @click="exportExcel"
              >
                <DownloadIcon class="size-4" />
              </Button>
            </Tooltip>
            <Tooltip title="刷新">
              <Button size="small" type="text" @click="handleRegionRefresh">
                <RotateCw class="size-4" />
              </Button>
            </Tooltip>
          </div>
        </div>

        <Input
          v-model:value="treeKeyword"
          allow-clear
          class="tree-search"
          placeholder="请输入查询"
        >
          <template #prefix>
            <Search class="text-muted-foreground size-4" />
          </template>
        </Input>

        <div class="tree-tip">
          建议清洗的电站数量：<b>{{ recommendedTotal }}</b> 个
        </div>

        <div class="tree-scroll">
          <Spin :spinning="treeLoading">
            <Tree
              v-model:expanded-keys="expandedKeys"
              v-model:selected-keys="selectedKeys"
              :tree-data="filteredTree"
              block-node
              show-line
              @select="handleTreeSelect"
            >
              <template #title="node">
                <div class="tree-node-title">
                  <span class="tree-node-name">{{ node.title }}</span>
                  <span
                    v-if="!node.isStation && (node.suggestCount ?? 0) > 0"
                    class="tree-count"
                  >
                    {{ node.suggestCount }}
                  </span>
                  <img
                    v-else-if="node.isStation && (node.suggestCount ?? 0) > 0"
                    alt="建议清洗"
                    class="tree-brush"
                    src="/oam/cleaning/clean-brush.png"
                  />
                </div>
              </template>
            </Tree>
          </Spin>
        </div>
      </aside>

      <section class="cleaning-content">
        <template v-if="mode === 'region'">
          <Card :bordered="false" class="detail-card region-detail-card">
            <Spin :spinning="regionLoading">
              <div class="detail-title-row">
                <div class="detail-title-left">
                  <span class="detail-site-name">{{ regionName || '全国' }}</span>
                  <span class="region-suggestion-count">
                    建议清洗电站 {{ regionSuggestTotal }} 个
                  </span>
                </div>
                <span class="detail-last-clean">
                  统计日期：{{ YESTERDAY.format('YYYY-MM-DD') }}
                </span>
              </div>

              <Tabs v-model:active-key="regionTab" class="detail-tabs">
                <TabPane key="suggestion" tab="清洗建议">
                  <div class="suggestion-detail">
                    <div
                      class="suggestion-banner"
                      :class="
                        regionSuggestionRecommended
                          ? 'suggestion-banner--warn'
                          : 'suggestion-banner--safe'
                      "
                    >
                      <div class="suggestion-banner__icon">
                        <img
                          v-if="regionSuggestionRecommended"
                          alt="建议清洗"
                          src="/oam/cleaning/clean-brush.png"
                        />
                        <CircleCheckBig v-else class="size-8" />
                      </div>
                      <div class="suggestion-banner__body">
                        <div class="suggestion-banner__title">
                          {{
                            regionSuggestionRecommended
                              ? '建议安排清洗'
                              : '暂不建议清洗'
                          }}
                        </div>
                        <div class="suggestion-banner__desc">
                          {{ regionSuggestionText }}
                        </div>
                      </div>
                      <div class="suggestion-banner__level">
                        优先级 {{ regionSuggestionLevel }}
                      </div>
                    </div>

                    <div class="suggestion-metrics">
                      <div
                        v-for="item in regionSuggestionMetrics"
                        :key="item.label"
                        class="suggestion-metric"
                      >
                        <div class="suggestion-metric__label">
                          {{ item.label }}
                        </div>
                        <div class="suggestion-metric__value">
                          {{ item.value
                          }}<span v-if="item.unit">{{
                            item.unit
                          }}</span>
                        </div>
                      </div>
                    </div>

                    <div class="suggestion-note">
                      <div class="suggestion-note__title">建议说明</div>
                      <ul>
                        <li>
                          污染度反映组件表面积灰程度，污染度越高，遮挡损失越大。
                        </li>
                        <li>
                          清洗成本按当前配置的清洗单价 × 装机容量计算，可在配置条中调整。
                        </li>
                        <li>
                          预计挽回收益按未来 30 天、日均 4 小时等效发电测算，仅供参考。
                        </li>
                      </ul>
                    </div>

                    <div class="suggestion-actions">
                      <Button type="primary" @click="regionTab = 'table'">
                        查看明细数据
                      </Button>
                      <Button @click="openCleanModal">调整清洗成本</Button>
                    </div>
                  </div>
                </TabPane>

                <TabPane key="table" tab="表格">
                  <div class="region-table-toolbar">
                    <Form class="table-filter" layout="inline" @submit.prevent>
                      <FormItem label="电站名称">
                        <Input
                          v-model:value="stationKeyword"
                          allow-clear
                          class="w-[220px]"
                          placeholder="请输入查询"
                          @press-enter="applyStationSearch"
                        />
                      </FormItem>
                      <div class="filter-actions">
                        <Button @click="resetStationSearch">重 置</Button>
                        <Button type="primary" @click="applyStationSearch">
                          查 询
                        </Button>
                      </div>
                    </Form>
                    <div class="table-toolbar">
                      <Tooltip title="导出清洗建议">
                        <Button
                          :loading="excelLoading"
                          size="small"
                          type="text"
                          @click="exportExcel"
                        >
                          <DownloadIcon class="size-4" />
                        </Button>
                      </Tooltip>
                      <Tooltip title="刷新">
                        <Button
                          size="small"
                          type="text"
                          @click="handleRegionRefresh"
                        >
                          <RotateCw class="size-4" />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>

                  <Table
                    :columns="regionColumns"
                    :data-source="regionRows"
                    :loading="regionLoading"
                    :pagination="{
                      current: tablePage.current,
                      pageSize: tablePage.pageSize,
                      pageSizeOptions: ['10', '20', '50', '100', '200', '500'],
                      showSizeChanger: true,
                      showTotal: (total: number) => `共 ${total} 条`,
                      total: regionTotal,
                    }"
                    :scroll="{ x: 988, y: regionTableHeight }"
                    class="cleaning-table"
                    row-key="id"
                    size="middle"
                    @change="handleTableChange"
                  >
                    <template #bodyCell="{ column, record }">
                      <template v-if="column.key === 'siteName'">
                        <a
                          class="site-link"
                          @click.prevent="
                            openSite(
                              record.siteUuid,
                              record.siteName,
                              isSuggested(record),
                            )
                          "
                        >
                          {{ record.siteName }}
                        </a>
                      </template>
                      <template v-else-if="column.key === 'installcapacity'">
                        {{ Number(record.installcapacity ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'pollute'">
                        <span class="pollute-cell">
                          {{ (Number(record.pollute ?? 0) * 100).toFixed(0) }}%
                        </span>
                      </template>
                      <template v-else-if="column.key === 'lastCleanTime'">
                        {{ String(record.lastCleanTime ?? '').slice(0, 10) }}
                      </template>
                      <template v-else-if="column.key === 'priceTotalClean'">
                        {{ Number(record.priceTotalClean ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'recoverIncome'">
                        <span class="recover-income">
                          {{ formatInt(recoverIncomeOf(record)) }}
                        </span>
                      </template>
                      <template v-else-if="column.key === 'suggestStatus'">
                        <Tag v-if="isSuggested(record)" color="error">
                          建议清洗
                        </Tag>
                        <span v-else class="suggest-none">—</span>
                      </template>
                      <template v-else-if="column.key === 'action'">
                        <a
                          class="suggestion-action"
                          @click.prevent="
                            openSite(
                              record.siteUuid,
                              record.siteName,
                              isSuggested(record),
                            )
                          "
                        >
                          查看清洗建议
                        </a>
                      </template>
                    </template>
                  </Table>
                </TabPane>
              </Tabs>
            </Spin>
          </Card>
        </template>
        <template v-else>
          <Card :bordered="false" class="detail-filter-card">
            <Form class="detail-filter" layout="inline" @submit.prevent>
              <FormItem label="日期">
                <DatePicker.RangePicker
                  v-model:value="detailDateRange"
                  :allow-clear="false"
                  :disabled-date="disabledDetailDate"
                  :placeholder="['开始日期', '结束日期']"
                  class="w-[290px]"
                  format="YYYY-MM-DD"
                >
                  <template #renderExtraFooter>
                    <Button type="link" @click="applyHalfYear">近半年</Button>
                  </template>
                </DatePicker.RangePicker>
              </FormItem>
              <div class="filter-actions">
                <Button @click="resetDetailQuery">重 置</Button>
                <Button type="primary" @click="applyDetailQuery">查 询</Button>
              </div>
            </Form>
          </Card>

          <Card :bordered="false" class="detail-card">
            <Spin :spinning="detailLoading">
              <div class="detail-title-row">
                <div class="detail-title-left">
                  <span class="detail-site-name">{{ selectedSite?.siteName }}</span>
                </div>
                <span class="detail-last-clean">
                  上次清洗时间：{{ latestDetailRow?.lastCleanTime ?? '-' }}
                </span>
              </div>

                <div class="config-bar">
                  <div class="config-item config-item--price">
                    <Button
                      size="small"
                      type="text"
                      @click="openPriceModal()"
                    >
                      <Pencil class="size-3.5" />
                    </Button>
                    <span>度电单价</span>
                    <span class="config-value" style="color: #856fff">
                      {{ formatMoney(setting?.priceEnergy) }}元/kWh
                    </span>
                  </div>
                  <div class="config-item config-item--clean">
                    <Button size="small" type="text" @click="openCleanModal">
                      <Pencil class="size-3.5" />
                    </Button>
                    <span>清洗单价</span>
                    <span class="config-value" style="color: #10b981">
                      {{ formatMoney(cleanUnitPrice) }}元/kW
                    </span>
                    <span class="config-symbol">×</span>
                    <span>装机容量</span>
                    <span class="config-value" style="color: #ea580c">
                      {{ formatMoney(setting?.installCapacity) }}kW
                    </span>
                    <span class="config-symbol">=</span>
                    <span>清洗成本</span>
                    <span class="config-value" style="color: #10b981">
                      {{ formatMoney(setting?.priceTotalClean) }}元
                    </span>
                  </div>
                  <div
                    v-if="latestDetailRow?.lossIncomeTotal"
                    class="config-item config-item--loss"
                  >
                    <CircleAlert class="size-4" />
                    <span>累计损失电费：</span>
                    <span class="config-value" style="color: #3b82f6">
                      {{ formatMoney(latestDetailRow?.lossIncomeTotal) }}元
                    </span>
                  </div>
                </div>

              <Tabs v-model:active-key="detailTab" class="detail-tabs">


                <TabPane key="suggestion" tab="清洗建议">
                  <div class="suggestion-detail">
                    <div
                      class="suggestion-banner"
                      :class="
                        suggestionRecommended
                          ? 'suggestion-banner--warn'
                          : 'suggestion-banner--safe'
                      "
                    >
                      <div class="suggestion-banner__icon">
                        <img
                          v-if="suggestionRecommended"
                          alt="建议清洗"
                          src="/oam/cleaning/clean-brush.png"
                        />
                        <CircleCheckBig v-else class="size-8" />
                      </div>
                      <div class="suggestion-banner__body">
                        <div class="suggestion-banner__title">
                          {{
                            suggestionRecommended
                              ? '建议安排清洗'
                              : '暂不建议清洗'
                          }}
                        </div>
                        <div class="suggestion-banner__desc">
                          {{ suggestionText }}
                        </div>
                      </div>
                      <div class="suggestion-banner__level">
                        优先级 {{ suggestionLevel }}
                      </div>
                    </div>

                    <div class="suggestion-metrics">
                      <div
                        v-for="item in suggestionMetrics"
                        :key="item.label"
                        class="suggestion-metric"
                      >
                        <div class="suggestion-metric__label">
                          {{ item.label }}
                        </div>
                        <div class="suggestion-metric__value">
                          {{ item.value
                          }}<span v-if="item.unit">{{
                            item.unit
                          }}</span>
                        </div>
                      </div>
                    </div>

                    <div class="suggestion-note">
                      <div class="suggestion-note__title">建议说明</div>
                      <ul>
                        <li>
                          污染度反映组件表面积灰程度，污染度越高，遮挡损失越大。
                        </li>
                        <li>
                          清洗成本按当前配置的清洗单价 × 装机容量计算，可在配置条中调整。
                        </li>
                        <li>
                          预计挽回收益按未来 30 天、日均 4 小时等效发电测算，仅供参考。
                        </li>
                      </ul>
                    </div>

                    <div class="suggestion-actions">
                      <Button type="primary" @click="detailTab = 'chart'">
                        查看污染度曲线
                      </Button>
                      <Button @click="openCleanModal">调整清洗成本</Button>
                      <Button @click="detailTab = 'table'">查看明细数据</Button>
                    </div>
                  </div>
                </TabPane>

                <TabPane key="chart" tab="曲线">
                  <div class="chart-panel">
                    <div class="chart-controls">
                      <Segmented
                        :options="[
                          { label: '当日损失电费', value: 'loss' },
                          { label: '当日发电量', value: 'generation' },
                        ]"
                        :value="detailChartMetric"
                        @change="(value: any) => (detailChartMetric = value)"
                      />
                      <span class="chart-label-switch">
                        <Switch
                          v-model:checked="showLabels"
                          checked-children="显值"
                          size="small"
                          un-checked-children="显值"
                        />
                      </span>
                    </div>
                    <EchartsUI
                      ref="detailChartRef"
                      :height="`${detailChartHeight}px`"
                    />
                  </div>
                </TabPane>

                <TabPane key="table" tab="表格">
                  <Table
                    :columns="detailColumns"
                    :data-source="detailRows"
                    :pagination="false"
                    :scroll="{ x: 1000, y: detailTableHeight }"
                    class="cleaning-table detail-table"
                    row-key="id"
                    size="middle"
                  >
                    <template #bodyCell="{ column, record }">
                      <template v-if="column.key === 'installcapacity'">
                        {{ Number(record.installcapacity ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'lossEnergy'">
                        {{ Number(record.lossEnergy ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'priceEnergy'">
                        <div class="price-cell">
                          <span>{{ Number(record.priceEnergy ?? 0).toFixed(2) }}</span>
                          <Button
                            class="price-edit"
                            size="small"
                            title="度电单价配置"
                            type="text"
                            @click.stop="openPriceModal(record)"
                          >
                            <Pencil class="size-3.5" />
                          </Button>
                        </div>
                      </template>
                      <template v-else-if="column.key === 'lossIncome'">
                        {{ Number(record.lossIncome ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'lossEnergyTotal'">
                        {{ Number(record.lossEnergyTotal ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'lossIncomeTotal'">
                        {{ Number(record.lossIncomeTotal ?? 0).toFixed(2) }}
                      </template>
                      <template v-else-if="column.key === 'pollute'">
                        <span class="pollute-cell">
                          {{ (Number(record.pollute ?? 0) * 100).toFixed(0) }}%
                        </span>
                      </template>
                      <template v-else-if="column.key === 'suggestCleaned'">
                        <span class="text-foreground">-</span>
                      </template>
                      <template v-else-if="column.key === 'achievementRate'">
                        {{ (Number(record.achievementRate ?? 0) * 100).toFixed(2) }}%
                      </template>
                    </template>
                  </Table>
                </TabPane>

                <TabPane key="string" tab="组串">
                  <div class="string-scroll">
                    <Spin :spinning="stringLoading">
                      <div v-if="stringGroups.length === 0" class="py-16">
                        <Empty description="暂无组串数据" />
                      </div>
                      <div v-else class="string-grid">
                        <Card
                          v-for="group in stringGroups"
                          :key="group.sn"
                          :bordered="true"
                          class="string-card"
                          size="small"
                        >
                          <template #title>
                            <div class="string-card-title">
                              {{ group.name }}
                            </div>
                          </template>
                          <div class="string-box">
                            <div
                              v-for="item in group.itemList"
                              :key="item.id"
                              class="string-item"
                              :style="{
                                backgroundColor:
                                  stringLevelStyle[String(item.stringPolluteLevel)]
                                    ?.bgColor,
                                color:
                                  stringLevelStyle[String(item.stringPolluteLevel)]
                                    ?.color,
                                outline: '1px solid #fff',
                              }"
                            >
                              <div
                                :style="{
                                  color:
                                    stringLevelStyle[String(item.stringPolluteLevel)]
                                      ?.pvColor,
                                }"
                              >
                                {{ item.pvIndex }}
                              </div>
                              <div style="color: #000">
                                {{ (Number(item.pollute) * 100).toFixed(0) }}%
                              </div>
                            </div>
                          </div>
                        </Card>
                      </div>
                    </Spin>
                  </div>
                </TabPane>
              </Tabs>
            </Spin>
          </Card>
        </template>
      </section>
    </div>

    <Modal
      v-model:open="priceModal.open"
      :confirm-loading="priceModal.saving"
      title="度电单价配置"
      width="480px"
      @ok="savePriceSetting"
    >
      <Form layout="vertical">
        <FormItem label="月份" required>
          <DatePicker
            v-model:value="priceModal.month"
            :allow-clear="false"
            class="w-full"
            format="YYYY-MM"
            picker="month"
            @change="onPriceMonthChange"
          />
        </FormItem>
        <FormItem label="度电单价" required>
          <InputNumber
            v-model:value="priceModal.priceEnergy"
            :min="0"
            :precision="2"
            addon-after="元/kWh"
            class="w-full"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="cleanModal.open"
      :confirm-loading="cleanModal.saving"
      title="清洗成本配置"
      width="480px"
      @ok="saveCleanSetting"
    >
      <Form layout="vertical">
        <FormItem label="清洗单价" required>
          <InputNumber
            v-model:value="cleanModal.unitPrice"
            :min="0"
            :precision="2"
            addon-after="元/kW"
            class="w-full"
            @change="onCleanUnitChange"
          />
        </FormItem>
        <FormItem label="装机容量">
          <InputNumber
            v-model:value="cleanModal.installCapacity"
            :min="0"
            addon-after="kW"
            class="w-full"
            disabled
          />
        </FormItem>
        <FormItem label="清洗成本" required>
          <InputNumber
            v-model:value="cleanModal.priceTotalClean"
            :min="0"
            :precision="2"
            addon-after="元"
            class="w-full"
            @change="onCleanTotalChange"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>

<style scoped>
.cleaning-page {
  position: relative;
  display: flex;
  gap: 16px;
  align-items: stretch;
  min-height: calc(100vh - 200px);
  padding: 16px;
}

/* ------------------------------------------------------------ 地区树 */
.cleaning-tree {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  width: 280px;
  min-height: calc(100vh - 250px);
  padding: 12px 12px 8px;
  background: #fff;
  border-radius: 6px;
}

.tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
}

.tree-title {
  font-size: 18px;
  font-weight: 600;
  color: #000;
}

.tree-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.tree-search {
  margin-bottom: 10px;
}

.tree-tip {
  padding: 5px 10px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #fa8c16;
  background: #fff7e6;
  border: 1px solid #ffd591;
  border-radius: 4px;
}

.tree-tip b {
  font-weight: 600;
  color: #f56c0b;
}

.tree-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.tree-scroll :deep(.ant-tree) {
  background: transparent;
}

.tree-scroll :deep(.ant-tree-node-content-wrapper) {
  min-width: 0;
}

.tree-node-title {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.tree-node-name {
  flex: 1;
  min-width: 0;
  line-height: 1.5;
  white-space: normal;
  word-break: break-all;
}

.tree-count {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 5px;
  font-size: 12px;
  line-height: 18px;
  color: #fa8c16;
  background: #fff7e6;
  border: 1px solid #ffd591;
  border-radius: 4px;
}

.tree-brush {
  flex-shrink: 0;
  height: 15px;
}

/* ------------------------------------------------------------ 右侧内容 */
.cleaning-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.summary-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 0;
  border-radius: 12px;
}

.summary-card {
  display: flex;
  flex: 1 1 0;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  min-width: 220px;
  min-height: 100px;
  padding: 16px 30px;
  background: linear-gradient(135deg, #0bccc9, #1979de);
  border-radius: 12px;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.summary-card:hover {
  box-shadow: 0 4px 8px rgb(0 0 0 / 10%);
  transform: scale(1.02);
}

.summary-card__label {
  font-size: 14px;
  color: #f0f0f0;
}

.summary-card__count {
  margin-top: 8px;
  font-size: 25px;
  font-weight: 600;
  color: #fff;
}

.summary-card__unit {
  margin-left: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #f0f0f0;
}

.summary-card__icon {
  width: 50px;
  height: 50px;
  object-fit: contain;
  opacity: 0.55;
}

.summary-icon--loss {
  width: 55px;
  height: 60px;
}

/* ------------------------------------------------------------ 清洗建议 */
.suggestion-panel {
  padding: 16px;
  background: #fff;
  border-radius: 8px;
}

.suggestion-panel__header {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  align-items: flex-end;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.suggestion-panel__heading {
  min-width: 0;
}

.suggestion-panel__title {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 18px;
  font-weight: 600;
  color: #000;
}

.suggestion-panel__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 22px;
  color: #fff;
  background: #ff4d4f;
  border-radius: 11px;
}

.suggestion-panel__sub {
  margin-top: 4px;
  font-size: 13px;
  color: #8c8c8c;
}

.suggestion-panel__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  font-size: 13px;
  color: #8c8c8c;
}

.suggestion-panel__meta b {
  margin-left: 4px;
  font-weight: 600;
  color: #1f2937;
}

.suggestion-tip {
  padding: 8px 12px;
  margin: 12px 0;
  font-size: 13px;
  color: #1e1e1e;
  background: #f0f7ff;
  border-left: 3px solid #1677ff;
  border-radius: 4px;
}

.suggestion-tip b {
  color: #1677ff;
}

.suggestion-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.suggestion-toolbar .table-toolbar {
  padding: 0;
}

.recover-income {
  font-weight: 600;
  color: #10b981;
}

.suggestion-action {
  color: #1677ff;
  white-space: nowrap;
}

.suggest-none {
  color: #bfbfbf;
}

.suggestion-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.suggestion-banner {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 16px 20px;
  border: 1px solid;
  border-radius: 10px;
}

.suggestion-banner--warn {
  background: #fff7f6;
  border-color: #ffccc7;
}

.suggestion-banner--safe {
  background: #f6ffed;
  border-color: #b7eb8f;
}

.suggestion-banner__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
}

.suggestion-banner__icon img {
  width: 40px;
  height: 40px;
}

.suggestion-banner--safe .suggestion-banner__icon {
  color: #52c41a;
}

.suggestion-banner__body {
  flex: 1;
  min-width: 0;
}

.suggestion-banner__title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.suggestion-banner__desc {
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.7;
  color: #595959;
}

.suggestion-banner__level {
  flex-shrink: 0;
  padding: 4px 10px;
  font-size: 13px;
  font-weight: 600;
  color: #d4380d;
  background: #fff2e8;
  border-radius: 12px;
}

.suggestion-banner--safe .suggestion-banner__level {
  color: #389e0d;
  background: #f6ffed;
}

.suggestion-metrics {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
}

.suggestion-metric {
  padding: 14px 16px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.suggestion-metric__label {
  font-size: 13px;
  color: #8c8c8c;
}

.suggestion-metric__value {
  margin-top: 6px;
  overflow: hidden;
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.suggestion-metric__value span {
  margin-left: 4px;
  font-size: 12px;
  font-weight: 400;
  color: #8c8c8c;
}

.suggestion-note {
  padding: 14px 18px;
  background: #fafafa;
  border-radius: 8px;
}

.suggestion-note__title {
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.suggestion-note ul {
  padding-left: 18px;
  margin: 0;
  font-size: 13px;
  line-height: 1.9;
  color: #595959;
  list-style: disc;
}

.suggestion-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* ------------------------------------------------------------ 表格 */
.table-panel {
  padding: 16px;
  background: #fff;
  border-radius: 8px;
}

.table-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
}

.table-filter :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.table-toolbar {
  display: flex;
  gap: 2px;
  justify-content: flex-end;
  padding: 8px 0 4px;
}

.cleaning-table :deep(.ant-table) {
  font-size: 14px;
}

.cleaning-table :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  font-weight: 500;
  color: #1f2937;
  background: url('/oam/cleaning/table-header.png') center / cover no-repeat;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.cleaning-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.cleaning-table :deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
}

.cleaning-table :deep(.ant-table-tbody > tr:hover > td) {
  background: #f5f9ff;
}

.cleaning-table :deep(.ant-table-pagination) {
  margin-bottom: 0;
}

.site-link {
  color: #1677ff;
}

.site-link:hover {
  color: #4096ff;
}

.price-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.price-edit {
  flex-shrink: 0;
  margin-top: 2px;
  color: #8c8c8c;
}

.pollute-cell {
  font-weight: 700;
}

/* ------------------------------------------------------------ 详情 */
.detail-filter-card {
  border-radius: 8px;
}

.detail-filter-card :deep(.ant-card-body) {
  padding: 16px;
}

.detail-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
}

.detail-filter :deep(.ant-form-item) {
  margin-bottom: 0;
}

.detail-card {
  min-height: calc(100vh - 360px);
  border-radius: 8px;
}

.detail-card :deep(.ant-card-body) {
  padding: 16px;
}

.detail-title-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 12px;
}

.detail-title-left {
  display: flex;
  align-items: center;
  min-width: 0;
}

.back-button {
  margin-right: 4px;
  color: #595959;
}

.detail-site-name {
  overflow: hidden;
  font-size: 18px;
  font-weight: 600;
  color: #000;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-last-clean {
  font-size: 14px;
  color: #595959;
}

.detail-tabs :deep(.ant-tabs-nav) {
  gap: 4px;
  margin-bottom: 12px;
}

.detail-tabs :deep(.ant-tabs-nav-wrap) {
  flex: 0 0 auto;
}

.detail-tabs :deep(.ant-tabs-nav::before) {
  border-bottom: none;
}

.config-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: flex-start;
  width: 100%;
  margin-top: 2px;
  margin-bottom: 12px;
  font-size: 13px;
}

.config-bar :deep(.ant-btn) {
  height: 22px;
  padding: 0 2px;
}

.config-item {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  align-items: center;
  padding: 5px 9px;
  color: #374151;
  white-space: normal;
  border-radius: 10px;
}

.config-item--price {
  background-color: #f0efff;
}

.config-item--clean {
  background-color: #f0fdf4;
}

.config-item--loss {
  background-color: #eff6ff;
}

.config-value {
  font-weight: 600;
}

.config-symbol {
  margin-right: 2px;
  margin-left: 4px;
}

.chart-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 320px;
}

.chart-controls {
  position: absolute;
  top: -4px;
  right: 0;
  z-index: 20;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  width: 400px;
}

.chart-label-switch {
  margin-left: 16px;
}

.chart-controls :deep(.ant-segmented-item-selected) {
  color: #fff;
  background: #14a0e1;
}

.detail-table :deep(.ant-table-thead > tr > th) {
  background: #eef4fd;
}

/* ------------------------------------------------------------ 组串 */
.string-scroll {
  height: calc(100vh - 470px);
  min-height: 320px;
  overflow-y: auto;
  border: 16px solid #f8f8fa;
}

.string-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 0;
  align-content: flex-start;
  width: 100%;
  padding: 16px 8px 0;
}

.string-card {
  width: calc(33.333% - 11px);
  margin-bottom: 16px;
}

.string-card :deep(.ant-card-head) {
  justify-content: center;
  padding: 4px 0;
}

.string-card :deep(.ant-card-head-title) {
  padding: 0;
}

.string-card :deep(.ant-card-body) {
  padding: 0;
}

.string-card-title {
  width: 100%;
  padding: 0 16px;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.string-box {
  display: flex;
  flex-wrap: wrap;
  width: 100%;
}

.string-item {
  width: calc(100% / 6);
  padding: 8px 0;
  line-height: 20px;
  text-align: center;
}

@media screen and (max-width: 1500px) {
  .summary-card {
    padding: 16px;
  }

  .chart-controls {
    position: static;
    width: 100%;
    margin-bottom: 8px;
  }
}

@media screen and (max-width: 1400px) {
  .string-item {
    width: 25%;
  }
}

@media screen and (max-width: 1200px) {
  .suggestion-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .cleaning-tree {
    width: 250px;
  }

  .summary-card {
    min-width: 200px;
  }

  .string-card {
    width: 100%;
  }
}

@media screen and (max-width: 1100px) {
  .suggestion-banner {
    align-items: flex-start;
  }

  .suggestion-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .cleaning-page {
    flex-direction: column;
    padding: 12px;
  }

  .cleaning-tree {
    width: 100%;
    height: 320px;
    min-height: 0;
  }

  .cleaning-content {
    width: 100%;
  }

  .summary-card {
    min-width: 220px;
  }

  .config-bar {
    gap: 8px;
  }

  .detail-filter {
    align-items: stretch;
  }

  .detail-filter :deep(.ant-form-item) {
    width: 100%;
  }

  .detail-filter :deep(.ant-picker) {
    width: 100% !important;
  }

  .string-item {
    width: 20%;
  }
}

@media screen and (max-width: 700px) {
  .suggestion-metrics {
    grid-template-columns: 1fr;
  }

  .suggestion-banner {
    display: grid;
    grid-template-areas:
      'icon title level'
      'desc desc desc';
    grid-template-columns: 48px minmax(0, 1fr) auto;
    gap: 6px 12px;
    align-items: center;
  }

  .suggestion-banner__icon {
    grid-area: icon;
  }

  .suggestion-banner__body {
    display: contents;
  }

  .suggestion-banner__title {
    grid-area: title;
  }

  .suggestion-banner__desc {
    grid-area: desc;
  }

  .suggestion-banner__level {
    grid-area: level;
    justify-self: end;
  }

  .summary-card {
    min-width: 100%;
  }

  .string-item {
    width: 20%;
  }
}

.region-detail-card {
  min-height: calc(100vh - 210px);
}

.region-suggestion-count {
  margin-left: 14px;
  font-size: 13px;
  font-weight: 400;
  color: #8c8c8c;
}

.region-table-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}</style>



