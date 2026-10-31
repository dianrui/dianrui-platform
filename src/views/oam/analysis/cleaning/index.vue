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
  Tooltip,
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  downloadCleaningExcel,
  getAreaSiteTree,
  getCleaningDailyPage,
  getCleaningPvDetail,
  getCleaningRecommendations,
  getCleaningRegionReport,
  getCleaningSetting,
  getCleaningSiteReport,
  updateCleaningSetting,
} from '#/api/oam/analysis';

import ReportMetricIcon from './report-metric-icon.vue';
import { renderReportMarkdown } from './render-markdown';

defineOptions({ name: 'PowerPlantCleaningAnalysis' });

interface RegionNode {
  children?: RegionNode[];
  count: number;
  isStation: boolean;
  key: string;
  mustCount?: number;
  province: string;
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
const regionProvince = ref('');
const regionCity = ref('');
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
  parentProvince = '',
): RegionNode[] {
  return nodes.map((node) => {
    // 顶级节点即省份；市/区县沿用父级省份，供地区清洗报告传参
    const province = parentProvince || node.regionname;
    const children = node.children?.length
      ? toRegionNodes(node.children, suggested, province)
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
      province,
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

/* ---------------------------------------------------------------- 地区清洗报告 */
const regionReport = ref<AnalysisApi.CleaningRegionReport | null>(null);
const regionReportLoading = ref(false);
const regionReportDate = ref<Dayjs>(YESTERDAY);

const regionItems = computed(() => regionReport.value?.items ?? []);

const regionDisplayName = computed(() =>
  [regionProvince.value, regionCity.value].filter(Boolean).join(' '),
);

const regionRecommended = computed(() => regionItems.value.length > 0);

const regionSummaryText = computed(() =>
  regionRecommended.value
    ? `${regionName.value}共${regionItems.value.length}个电站纳入清洗建议`
    : '当前区域暂无建议清洗的电站',
);

const regionServiceHours = computed(() =>
  regionItems.value.reduce(
    (sum, item) => sum + Number(item.serviceHours ?? 0),
    0,
  ),
);

const regionCleanServiceHours = computed(() =>
  regionItems.value.reduce(
    (sum, item) => sum + Number(item.cleanServiceHours ?? 0),
    0,
  ),
);

function formatFixed(value: number | string | undefined, digits = 2) {
  return Number(value ?? 0).toLocaleString('zh-CN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

const regionReportMetrics = computed(() => [
  {
    icon: 'money',
    label: '预测清洗成本',
    value: `${formatFixed(regionReport.value?.cost)}元`,
  },
  {
    icon: 'zap',
    label: '清洗前预测满发小时数',
    value: `${formatFixed(regionServiceHours.value)}h`,
  },
  {
    icon: 'zap',
    label: '清洗后预测满发小时数',
    value: `${formatFixed(regionCleanServiceHours.value)}h`,
  },
  {
    icon: 'trend',
    label: '预测未来15天增益电量',
    value: `${formatFixed(regionReport.value?.profitEnergy)}kWh`,
  },
  {
    icon: 'trend',
    label: '预测未来15天增益收益',
    value: `${formatFixed(regionReport.value?.profitBill)}元`,
  },
  {
    icon: 'chart',
    label: '预测投产比',
    value: `1:${Number(regionReport.value?.roi ?? 0)}`,
  },
]);

const regionOutlineParagraphs = computed(() =>
  splitParagraphs(regionReport.value?.generalDiagnosticOutline),
);


const regionReportColumns: TableColumnsType<AnalysisApi.CleaningRegionItem> = [
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站名',
    width: 260,
  },
  {
    key: 'cost',
    title: '预测清洗成本',
    width: 120,
  },
  {
    key: 'serviceHours',
    title: '清洗前预测满发小时数',
    width: 130,
  },
  {
    key: 'cleanServiceHours',
    title: '清洗后预测满发小时数',
    width: 130,
  },
  {
    key: 'profitEnergy',
    title: '预测未来15天增益电量',
    width: 140,
  },
  {
    key: 'profitBill',
    title: '预测未来15天增益收益',
    width: 140,
  },
  {
    key: 'roi',
    title: '预测投产比',
    width: 100,
  },
];

const detailChartHeight = computed(() =>
  Math.max(windowHeight.value - 548, 300),
);
const detailTableHeight = computed(() => Math.max(windowHeight.value - 518, 240));

/* ---------------------------------------------------------------- 电站详情 */
const detailDateRange = ref<[Dayjs, Dayjs]>([
  dayjs().subtract(1, 'month').subtract(1, 'day'),
  YESTERDAY,
]);
const detailRows = ref<AnalysisApi.CleaningDailyRow[]>([]);
const siteReport = ref<AnalysisApi.CleaningSiteReport | null>(null);
const detailLoading = ref(false);
const detailTab = ref('suggestion');
const detailChartMetric = ref<'generation' | 'loss'>('loss');
const showLabels = ref(true);
const showChartLabels = computed(
  () => showLabels.value && windowWidth.value > 900,
);
const setting = ref<AnalysisApi.CleaningSetting>();
const stringGroups = ref<AnalysisApi.CleaningPvGroup[]>([]);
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

function splitParagraphs(text?: string) {
  return String(text ?? '')
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

const siteConclusion = computed(() => siteReport.value?.conclusion);

const siteRecommended = computed(
  () => siteConclusion.value?.cleanDesc === '建议清洗',
);

const siteCleanDateText = computed(() => {
  const start = siteConclusion.value?.cleanDateStart;
  const end = siteConclusion.value?.cleanDateEnd;
  return start && end ? `${start} 至 ${end}` : '--';
});

const siteReportMetrics = computed(() => {
  const conclusion = siteConclusion.value;
  return [
    {
      icon: 'money',
      label: '预测清洗成本',
      value: `${formatFixed(conclusion?.cost)}元`,
    },
    {
      icon: 'zap',
      label: '清洗前预测满发小时数',
      value: `${formatFixed(conclusion?.serviceHours)}h`,
    },
    {
      icon: 'zap',
      label: '清洗后预测满发小时数',
      value: `${formatFixed(conclusion?.cleanServiceHours)}h`,
    },
    {
      icon: 'trend',
      label: '预测未来15天增益电量',
      value: `${formatFixed(conclusion?.profitEnergy)}kWh`,
    },
    {
      icon: 'trend',
      label: '预测未来15天增益收益',
      value: `${formatFixed(conclusion?.profitBill)}元`,
    },
    {
      icon: 'chart',
      label: '预测投产比',
      value: `1:${Number(conclusion?.roi ?? 0)}`,
    },
  ];
});

const siteOutlineParagraphs = computed(() =>
  splitParagraphs(siteReport.value?.generalDiagnosticOutline),
);

const siteDiagnosisHtml = computed(() =>
  renderReportMarkdown(siteReport.value?.diagnosisDetails ?? ''),
);

const siteReview = computed(() => siteReport.value?.review ?? '');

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

/** dayMppt/pv/detail 不返回污染等级，按原站色阶用污染度折算 */
function stringPolluteLevelOf(pollute: number | string | undefined) {
  const percent = Math.round(Number(pollute ?? 0) * 100);
  if (percent >= 30) {
    return '0';
  }
  if (percent >= 20) {
    return '1';
  }
  if (percent >= 18) {
    return '2';
  }
  return '4';
}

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

async function loadRegionReport() {
  if (!regionProvince.value) {
    regionReport.value = null;
    return;
  }
  regionReportLoading.value = true;
  try {
    regionReport.value = await getCleaningRegionReport({
      city: regionCity.value || undefined,
      date: regionReportDate.value.format('YYYY-MM-DD'),
      province: regionProvince.value,
    });
  } catch {
    regionReport.value = null;
  } finally {
    regionReportLoading.value = false;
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
    const [dailyResult, settingResult, stringResult, reportResult] =
      await Promise.allSettled([
        getCleaningDailyPage({
          current: 1,
          endDate: endTime,
          pageSize: 9999,
          siteUuid: site.siteUuid,
          startDate: startTime,
        }),
        // month 不传，由后端返回当前月配置（传 yyyy-MM 会被判为参数有误）
        getCleaningSetting({ siteUuid: site.siteUuid }),
        getCleaningPvDetail({
          endDate: endTime,
          siteUuid: site.siteUuid,
          startDate: endTime,
        }),
        getCleaningSiteReport({
          date: YESTERDAY.format('YYYY-MM-DD'),
          siteUuid: site.siteUuid,
        }),
      ]);

    siteReport.value =
      reportResult.status === 'fulfilled' ? (reportResult.value ?? null) : null;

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
        ? (stringResult.value?.data ?? []).map((group) => ({
            ...group,
            itemList: [...(group.itemList ?? [])]
              .sort((a, b) => Number(b.pollute ?? 0) - Number(a.pollute ?? 0))
              .map((item) => ({
                ...item,
                stringPolluteLevel: stringPolluteLevelOf(item.pollute),
              })),
          }))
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
  regionProvince.value = node.province || node.title;
  // 顶级节点是省份；其余非电站节点为市/区县，需要同时传省份
  regionCity.value =
    node.province && node.province !== node.title ? node.title : '';
  loadRegionReport();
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

async function refreshAll() {
  treeKeyword.value = '';
  mode.value = 'region';
  selectedSite.value = undefined;
  selectedKeys.value = [];
  await Promise.all([loadTree(), loadRegionReport()]);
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
  } catch {
    message.error('提交失败，请重试！');
  } finally {
    cleanModal.saving = false;
  }
}

onMounted(async () => {
  await loadTree();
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
          <div class="region-date-bar">
            <span class="region-date-label">日期：</span>
            <DatePicker
              v-model:value="regionReportDate"
              :allow-clear="false"
              class="region-date-picker"
              format="YYYY-MM-DD"
              @change="loadRegionReport"
            />
          </div>

          <Card :bordered="false" class="detail-card region-detail-card">
            <Spin :spinning="regionReportLoading">
              <div class="detail-title-row region-title-row">
                <div class="detail-title-left">
                  <span class="detail-site-name">
                    {{ regionDisplayName || '地区清洗建议' }}
                  </span>
                  <Button
                    class="region-refresh"
                    size="small"
                    type="text"
                    @click="loadRegionReport"
                  >
                    <RotateCw class="size-4" />
                  </Button>
                </div>
              </div>

              <template v-if="regionName">
                <Tabs default-active-key="suggestion" class="detail-tabs">
                  <TabPane key="suggestion" tab="清洗建议">
                    <div class="report-ai-note">
                      该建议由 AI 生成，内容仅供参考
                    </div>

                    <div class="report-panel">
                      <div class="report-panel__label">
                        <span class="report-bar"></span>清洗结论
                      </div>
                      <div class="report-conclusion">
                        <span
                          class="report-conclusion__status"
                          :class="regionRecommended ? 'is-clean' : 'is-safe'"
                        >
                          {{ regionRecommended ? '建议清洗' : '无需清洗' }}
                        </span>
                        <span class="report-conclusion__text">
                          {{ regionSummaryText }}
                        </span>
                      </div>

                      <div class="report-metrics">
                        <div
                          v-for="item in regionReportMetrics"
                          :key="item.label"
                          class="report-metric"
                        >
                          <div class="report-metric__label">
                            {{ item.label }}
                          </div>
                          <div class="report-metric__value">
                            {{ item.value }}
                          </div>
                          <span class="report-metric__icon">
                            <svg
                              v-if="item.icon === 'money'"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.6"
                              viewBox="0 0 24 24"
                            >
                              <circle cx="12" cy="12" r="9" />
                              <path
                                d="M9 8l3 4 3-4M12 12v5M9.5 13.5h5M9.5 16h5"
                              />
                            </svg>
                            <svg
                              v-else-if="item.icon === 'zap'"
                              fill="none"
                              stroke="currentColor"
                              stroke-linejoin="round"
                              stroke-width="1.6"
                              viewBox="0 0 24 24"
                            >
                              <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
                            </svg>
                            <svg
                              v-else-if="item.icon === 'trend'"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.6"
                              viewBox="0 0 24 24"
                            >
                              <polyline points="3 17 9 11 13 15 21 7" />
                              <polyline points="15 7 21 7 21 13" />
                            </svg>
                            <svg
                              v-else
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.6"
                              viewBox="0 0 24 24"
                            >
                              <path d="M3 20h18M6 20v-9M12 20V5M18 20v-6" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div class="report-panel report-outline">
                      <div class="report-panel__title">
                        <span class="report-bar report-bar--blue"></span>
                        综合诊断概要
                      </div>
                      <div
                        v-if="regionOutlineParagraphs.length"
                        class="report-outline__body"
                      >
                        <p
                          v-for="(paragraph, index) in regionOutlineParagraphs"
                          :key="index"
                        >
                          {{ paragraph }}
                        </p>
                      </div>
                      <Empty
                        v-else
                        :image="Empty.PRESENTED_IMAGE_SIMPLE"
                        description="暂无诊断概要"
                      />
                    </div>

                    <div class="report-list">
                      <div class="report-list__title">
                        {{ regionName }}电站清洗建议列表
                      </div>
                      <Table
                        :columns="regionReportColumns"
                        :data-source="regionItems"
                        :pagination="false"
                        :scroll="{ x: 980 }"
                        class="cleaning-table report-list__table"
                        row-key="siteId"
                        size="middle"
                      >
                        <template #bodyCell="{ column, record }">
                          <template v-if="column.key === 'cost'">
                            {{ formatFixed(record.cost) }}元
                          </template>
                          <template v-else-if="column.key === 'serviceHours'">
                            {{ formatFixed(record.serviceHours) }}h
                          </template>
                          <template
                            v-else-if="column.key === 'cleanServiceHours'"
                          >
                            {{ formatFixed(record.cleanServiceHours) }}h
                          </template>
                          <template v-else-if="column.key === 'profitEnergy'">
                            {{ formatFixed(record.profitEnergy) }}kWh
                          </template>
                          <template v-else-if="column.key === 'profitBill'">
                            {{ formatFixed(record.profitBill) }}元
                          </template>
                          <template v-else-if="column.key === 'roi'">
                            1:{{ Number(record.roi ?? 0) }}
                          </template>
                        </template>
                      </Table>
                    </div>
                  </TabPane>
                </Tabs>
              </template>
              <Empty
                v-else
                :image="Empty.PRESENTED_IMAGE_SIMPLE"
                description="请选择左侧省份或城市查看清洗建议"
              />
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
                  <div class="report-ai-note">
                    该建议由 AI 生成，内容仅供参考
                  </div>

                  <template v-if="siteReport">
                    <div class="report-panel">
                      <div class="report-panel__label">
                        <span class="report-bar"></span>清洗结论
                      </div>
                      <div
                        class="report-conclusion report-conclusion--with-date"
                      >
                        <div class="report-conclusion__main">
                          <span
                            class="report-conclusion__status"
                            :class="siteRecommended ? 'is-clean' : 'is-safe'"
                          >
                            {{ siteConclusion?.cleanDesc || '无需清洗' }}
                          </span>
                          <span class="report-conclusion__text">
                            {{ siteConclusion?.remark }}
                          </span>
                        </div>
                        <div class="report-clean-date">
                          <div class="report-clean-date__label">
                            建议清洗日期
                          </div>
                          <div class="report-clean-date__value">
                            {{ siteCleanDateText }}
                          </div>
                        </div>
                      </div>

                      <div class="report-metrics">
                        <div
                          v-for="item in siteReportMetrics"
                          :key="item.label"
                          class="report-metric"
                        >
                          <div class="report-metric__label">
                            {{ item.label }}
                          </div>
                          <div class="report-metric__value">
                            {{ item.value }}
                          </div>
                          <span class="report-metric__icon">
                            <ReportMetricIcon :type="item.icon" />
                          </span>
                        </div>
                      </div>
                    </div>

                    <div class="report-panel report-outline">
                      <div class="report-panel__title">
                        <span class="report-bar report-bar--blue"></span>
                        综合诊断概要
                      </div>
                      <div
                        v-if="siteOutlineParagraphs.length"
                        class="report-outline__body"
                      >
                        <p
                          v-for="(paragraph, index) in siteOutlineParagraphs"
                          :key="index"
                        >
                          {{ paragraph }}
                        </p>
                      </div>
                      <Empty
                        v-else
                        :image="Empty.PRESENTED_IMAGE_SIMPLE"
                        description="暂无诊断概要"
                      />
                    </div>

                    <div class="report-panel report-diagnosis">
                      <div class="report-panel__title">
                        <span class="report-bar report-bar--blue"></span>
                        诊断详情
                      </div>
                      <div
                        v-if="siteDiagnosisHtml"
                        class="report-md"
                        v-html="siteDiagnosisHtml"
                      ></div>
                      <Empty
                        v-else
                        :image="Empty.PRESENTED_IMAGE_SIMPLE"
                        description="暂无诊断详情"
                      />
                    </div>

                    <div class="report-panel report-review">
                      <div class="report-panel__title">
                        <span class="report-bar report-bar--blue"></span>
                        综合评述
                      </div>
                      <p v-if="siteReview" class="report-review__text">
                        {{ siteReview }}
                      </p>
                      <Empty
                        v-else
                        :image="Empty.PRESENTED_IMAGE_SIMPLE"
                        description="暂无综合评述"
                      />
                    </div>
                  </template>
                  <Empty
                    v-else
                    :image="Empty.PRESENTED_IMAGE_SIMPLE"
                    description="暂无清洗报告"
                  />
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
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  align-content: flex-start;
  width: 100%;
  padding: 16px 8px 0;
}

.string-card {
  width: 100%;
  margin-bottom: 0;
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
  width: 25%;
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

  .string-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .string-item {
    width: 25%;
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

  .string-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .string-item {
    width: 25%;
  }
}

.region-date-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 14px 24px;
  background: #fff;
  border-radius: 8px;
}

.region-date-label {
  font-size: 14px;
  color: #333;
  white-space: nowrap;
}

.region-date-picker {
  width: 246px;
}

.region-detail-card {
  min-height: calc(100vh - 260px);
}

.region-detail-card :deep(.ant-card-body) {
  padding: 20px 24px 24px;
}

.region-title-row {
  margin: 0 0 4px;
}

.region-refresh {
  margin-left: 2px;
  color: #1677ff;
}

.report-ai-note {
  margin: 4px 0 10px;
  font-size: 12px;
  color: #999;
}

.report-panel {
  padding: 18px 20px;
  margin-bottom: 16px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.report-panel__label,
.report-panel__title {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 14px;
}

.report-panel__label {
  font-size: 13px;
  color: #666;
}

.report-panel__title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.report-bar {
  width: 3px;
  height: 14px;
  background: #d9d9d9;
  border-radius: 2px;
}

.report-bar--blue {
  height: 16px;
  background: #1677ff;
}

.report-conclusion {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  align-items: baseline;
  margin-bottom: 18px;
}

.report-conclusion__status {
  font-size: 20px;
  font-weight: 600;
}

.report-conclusion__status.is-clean {
  color: #1677ff;
}

.report-conclusion__status.is-safe {
  color: #10b981;
}

.report-conclusion__text {
  font-size: 14px;
  color: #666;
}

.report-conclusion--with-date {
  align-items: flex-start;
  justify-content: space-between;
}

.report-conclusion__main {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 8px 14px;
  align-items: baseline;
  min-width: 0;
}

.report-clean-date {
  flex-shrink: 0;
  min-width: 210px;
  padding: 10px 16px;
  text-align: center;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.report-clean-date__label {
  margin-bottom: 6px;
  font-size: 12px;
  color: #999;
}

.report-clean-date__value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.report-md {
  overflow-x: auto;
}

.report-md :deep(h4) {
  margin: 22px 0 10px;
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.report-md :deep(h4:first-child) {
  margin-top: 0;
}

.report-md :deep(p) {
  margin: 0 0 10px;
  font-size: 14px;
  line-height: 1.9;
  color: #555;
}

.report-md :deep(ul) {
  padding-left: 20px;
  margin: 0 0 14px;
}

.report-md :deep(li) {
  font-size: 14px;
  line-height: 1.9;
  color: #555;
}

.report-md :deep(code) {
  padding: 1px 4px;
  font-size: 13px;
  background: #f5f5f5;
  border-radius: 3px;
}

.report-md :deep(.report-md-table) {
  width: 100%;
  margin: 8px 0 18px;
  font-size: 13px;
  border-collapse: collapse;
}

.report-md :deep(.report-md-table th),
.report-md :deep(.report-md-table td) {
  padding: 8px 12px;
  text-align: left;
  border: 1px solid #eee;
  white-space: nowrap;
}

.report-md :deep(.report-md-table th) {
  font-weight: 600;
  color: #333;
  background: #fafafa;
}

.report-md :deep(.report-md-table td) {
  color: #555;
}

.report-review__text {
  margin: 0;
  font-size: 14px;
  line-height: 1.9;
  color: #555;
}

.report-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.report-metric {
  position: relative;
  padding: 14px 16px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.report-metric__label {
  padding-right: 30px;
  margin-bottom: 8px;
  font-size: 12px;
  color: #999;
}

.report-metric__value {
  padding-right: 30px;
  font-size: 20px;
  font-weight: 600;
  color: #333;
  word-break: break-all;
}

.report-metric__icon {
  position: absolute;
  right: 14px;
  bottom: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  color: #999;
  border: 1px solid #eee;
  border-radius: 50%;
}

.report-metric__icon svg {
  width: 14px;
  height: 14px;
}

.report-outline__body p {
  margin: 0 0 14px;
  font-size: 14px;
  line-height: 1.9;
  color: #555;
  white-space: pre-wrap;
}

.report-outline__body p:last-child {
  margin-bottom: 0;
}

.report-list {
  margin-top: 8px;
}

.report-list__title {
  margin: 20px 0 12px;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.report-list__table :deep(.ant-table-thead > tr > th) {
  background: #fafafa;
}

@media (max-width: 1200px) {
  .report-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .report-metrics {
    grid-template-columns: minmax(0, 1fr);
  }

  .region-date-picker {
    width: 100%;
  }
}</style>



