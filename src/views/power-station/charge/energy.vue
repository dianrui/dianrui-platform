<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { Bell, Download, Eye, RefreshCw, Trash2 } from '@vben/icons';

import {
  Button,
  Card,
  DatePicker,
  Drawer,
  Empty,
  Input,
  InputNumber,
  message,
  Modal,
  Pagination,
  Popover,
  Segmented,
  Select,
  Table,
  Textarea,
} from 'ant-design-vue';
import dayjs from 'dayjs';
import { useRouter } from 'vue-router';

import {
  organizationOptions,
  stationNames,
  stationOptions,
} from '../mock/common';
import EnergyDocument from './energy-document.vue';
import {
  downloadElementAsPdf,
  downloadPdfBlobsAsZip,
  elementToPdfBlob,
  safeFilename,
} from './energy-pdf';

defineOptions({ name: 'ChargeEnergy' });

type EnergyStatus = '核对无误' | '等待核对';
type AlarmStatus = '正常' | '异常';

interface EnergyRecord {
  alarm: AlarmStatus;
  checkedAt: string;
  checker: string;
  generatedAt: string;
  id: string;
  inverterGeneration: number;
  monthValue: string;
  onGrid: number;
  organization: string;
  selfUse: number;
  station: string;
  status: EnergyStatus;
}

interface MeterRow {
  curr: string;
  direction: string;
  id: string;
  meterName: string;
  meterNo: string;
  period: string;
  prev: string;
  ratio: string;
}

interface RemarkRow {
  id: string;
  remark: string;
  time: string;
  user: string;
}

const router = useRouter();

const CURRENT_ORG = '山西广粤新能源有限公司';
const ORGANIZATION_OPTIONS = [
  { label: CURRENT_ORG, value: CURRENT_ORG },
  ...organizationOptions,
];
const STATIONS = stationNames.length > 0 ? stationNames : ['清众数谷'];
const TOTAL_RECORDS = 1084;
const PAGE_SIZE_OPTIONS = ['9', '18', '27', '36'];
const STATUS_OPTIONS = ['全部', '等待核对', '核对无误'];
const ALARM_OPTIONS = ['正常', '异常'];
const DIFF_OPTIONS = ['0%-3%', '小于0%', '大于3%'];
const DIFF_PRESETS = [-3.96, -3.73, -3.95, -3.82, -3.85, -3.92, -3.81, -3.89, -4.02, 1.24, 3.86, 0.62];

/** 源站第一页 9 条确认单，逐条按接口返回复刻 */
const TARGET_RECORDS = [
  {
    station: '清众数谷',
    monthValue: '2026-09',
    onGrid: 0.6,
    selfUse: 11_572.97,
    inverterGeneration: 12_051,
    generatedAt: '2026-10-08 10:44',
    checkedAt: '2026-10-12 15:36',
  },
  {
    station: '山西和利科技印务有限责任公司',
    monthValue: '2026-09',
    onGrid: 23_197.04,
    selfUse: 19_607.43,
    inverterGeneration: 44_464,
    generatedAt: '2026-10-08 10:05',
    checkedAt: '2026-10-08 10:24',
  },
  {
    station: '清众数谷',
    monthValue: '2026-08',
    onGrid: 0,
    selfUse: 14_089.63,
    inverterGeneration: 14_669,
    generatedAt: '2026-09-01 17:48',
    checkedAt: '2026-09-01 17:52',
  },
  {
    station: '山西和利科技印务有限责任公司',
    monthValue: '2026-08',
    onGrid: 6135.92,
    selfUse: 43_364.2,
    inverterGeneration: 51_465,
    generatedAt: '2026-09-01 17:41',
    checkedAt: '2026-09-01 17:45',
  },
  {
    station: '山西和利科技印务有限责任公司',
    monthValue: '2026-07',
    onGrid: 4663.2,
    selfUse: 51_894.52,
    inverterGeneration: 58_820,
    generatedAt: '2026-08-03 09:39',
    checkedAt: '2026-08-03 10:30',
  },
  {
    station: '清众数谷',
    monthValue: '2026-07',
    onGrid: 0,
    selfUse: 16_365.57,
    inverterGeneration: 17_033,
    generatedAt: '2026-08-03 09:39',
    checkedAt: '2026-08-04 11:35',
  },
  {
    station: '山西和利科技印务有限责任公司',
    monthValue: '2026-06',
    onGrid: 18_723.28,
    selfUse: 38_331.4,
    inverterGeneration: 59_317,
    generatedAt: '2026-07-01 17:27',
    checkedAt: '2026-07-02 10:14',
  },
  {
    station: '清众数谷',
    monthValue: '2026-06',
    onGrid: 50.1,
    selfUse: 16_606.26,
    inverterGeneration: 17_330,
    generatedAt: '2026-07-01 16:59',
    checkedAt: '2026-07-01 17:19',
  },
  {
    station: '清众数谷',
    monthValue: '2026-05',
    onGrid: 3.9,
    selfUse: 12_874.67,
    inverterGeneration: 13_418,
    generatedAt: '2026-06-02 15:10',
    checkedAt: '2026-06-02 15:19',
  },
];

function buildRecords(): EnergyRecord[] {
  const list: EnergyRecord[] = TARGET_RECORDS.map((item, index) => ({
    ...item,
    id: `energy-${index + 1}`,
    organization: CURRENT_ORG,
    checker: CURRENT_ORG,
    status: '核对无误',
    alarm: '正常',
  }));

  const stationCount = STATIONS.length;
  for (let index = TARGET_RECORDS.length; index < TOTAL_RECORDS; index += 1) {
    const sequence = index - TARGET_RECORDS.length;
    const monthIndex = Math.floor(sequence / stationCount);
    const stationIndex = sequence % stationCount;
    const month = dayjs('2026-04-01').subtract(monthIndex, 'month');
    const monthValue = month.format('YYYY-MM');
    const organization = CURRENT_ORG;
    const waiting = ((index + 5) * 7) % 23 < 5;
    const alarm: AlarmStatus = waiting && index % 6 === 2 ? '异常' : '正常';
    const diffPct = DIFF_PRESETS[index % DIFF_PRESETS.length] ?? -3.9;
    const generation = Number(
      (9600 + ((stationIndex * 977 + monthIndex * 431) % 12_000) + (index % 7) * 12.36).toFixed(2),
    );
    const inverterGeneration = Number((generation / (1 + diffPct / 100)).toFixed(0));
    const onGrid =
      stationIndex % 5 === 0
        ? 0
        : Number((generation * (0.04 + (index % 4) * 0.045)).toFixed(2));
    const selfUse = Number((generation - onGrid).toFixed(2));
    const generatedAt = month
      .endOf('month')
      .add(1, 'day')
      .add(index % 2, 'day')
      .hour(9 + (index % 8))
      .minute((index * 7) % 60)
      .format('YYYY-MM-DD HH:mm');
    const checkedAt = waiting
      ? ''
      : month
          .endOf('month')
          .add(2 + (index % 3), 'day')
          .hour(14 + (index % 4))
          .minute((index * 11) % 60)
          .format('YYYY-MM-DD HH:mm');

    list.push({
      alarm,
      checkedAt,
      checker: waiting ? '' : organization,
      generatedAt,
      id: `energy-${index + 1}`,
      inverterGeneration,
      monthValue,
      onGrid,
      organization,
      selfUse,
      station: STATIONS[stationIndex] ?? STATIONS[0]!,
      status: waiting ? '等待核对' : '核对无误',
    });
  }
  return list;
}

const records = ref<EnergyRecord[]>(buildRecords());

watch(
  records,
  (value) => {
    sessionStorage.setItem('charge-energy-records', JSON.stringify(value));
  },
  { deep: true, immediate: true },
);
const filterModel = reactive<Record<string, any>>({});
const activeStatus = ref<string>('全部');
const currentPage = ref(1);
const pageSize = ref(9);
const refreshing = ref(false);
const downloadAllLoading = ref(false);

const generateOpen = ref(false);
const generateStation = ref<string>(stationOptions[0]?.value ?? '');
const generateDate = ref<any>(null);

const detailOpen = ref(false);
const viewRecord = ref<EnergyRecord | null>(null);

const editOpen = ref(false);
const editRecord = ref<EnergyRecord | null>(null);
const isEditLocked = computed(
  () => editRecord.value?.status === '核对无误',
);
const pdfRecord = ref<EnergyRecord | null>(null);
const pdfDocRef = ref<HTMLElement>();
const pdfGenerating = ref(false);
const editForm = reactive<{ inverter: any; remark: string }>({
  inverter: null,
  remark: '',
});
const editMeters = ref<MeterRow[]>([]);
const editRemarks = ref<RemarkRow[]>([]);

const isMobile = ref(false);
let mediaQuery: MediaQueryList | null = null;

function syncMobile(event?: MediaQueryListEvent) {
  isMobile.value = event ? event.matches : window.innerWidth < 768;
}

onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 767px)');
  isMobile.value = mediaQuery.matches;
  mediaQuery.addEventListener('change', syncMobile);
});

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', syncMobile);
});

function filterByLabel(input: string, option: any) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

function formatMonth(monthValue: string) {
  return dayjs(monthValue).format('YYYY年MM月');
}

function formatPeriod(monthValue: string) {
  const month = dayjs(monthValue);
  return `${month.startOf('month').format('YYYY年MM月DD日')}-${month.endOf('month').format('YYYY年MM月DD日')}`;
}

function totalGeneration(item: EnergyRecord) {
  return item.onGrid + item.selfUse;
}

function diffRate(item: EnergyRecord) {
  if (!item.inverterGeneration) {
    return 0;
  }
  return ((totalGeneration(item) - item.inverterGeneration) / item.inverterGeneration) * 100;
}

function rateText(item: EnergyRecord) {
  return `${diffRate(item).toFixed(2)}%`;
}

function isRateAbnormal(item: EnergyRecord) {
  return Math.abs(diffRate(item)) > 0.005;
}

const filteredRecords = computed(() => {
  const organization = filterModel.organization;
  const station = filterModel.station;
  const monthRange = filterModel.month as [Dayjs, Dayjs] | undefined;
  const checkRange = filterModel.checkDate as [Dayjs, Dayjs] | undefined;
  const alarm = filterModel.alarm;
  const diff = filterModel.diff;

  return records.value.filter((item) => {
    if (activeStatus.value !== '全部' && item.status !== activeStatus.value) {
      return false;
    }
    if (organization && item.organization !== organization) {
      return false;
    }
    if (station && item.station !== station) {
      return false;
    }
    if (alarm && item.alarm !== alarm) {
      return false;
    }
    if (diff) {
      const rate = diffRate(item);
      if (diff === '0%-3%' && !(rate >= 0 && rate <= 3)) {
        return false;
      }
      if (diff === '小于0%' && !(rate < 0)) {
        return false;
      }
      if (diff === '大于3%' && !(rate > 3)) {
        return false;
      }
    }
    if (monthRange && monthRange.length === 2 && monthRange[0] && monthRange[1]) {
      const target = dayjs(item.monthValue);
      if (
        target.isBefore(dayjs(monthRange[0]).startOf('month')) ||
        target.isAfter(dayjs(monthRange[1]).endOf('month'))
      ) {
        return false;
      }
    }
    if (checkRange && checkRange.length === 2 && checkRange[0] && checkRange[1]) {
      if (!item.checkedAt) {
        return false;
      }
      const target = dayjs(item.checkedAt);
      if (
        target.isBefore(dayjs(checkRange[0]).startOf('day')) ||
        target.isAfter(dayjs(checkRange[1]).endOf('day'))
      ) {
        return false;
      }
    }
    return true;
  });
});

const pagedRecords = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredRecords.value.slice(start, start + pageSize.value);
});

const hasActiveFilter = computed(() => {
  if (activeStatus.value !== '全部') {
    return true;
  }
  return Object.values(filterModel).some((value) => {
    if (value === undefined || value === null || value === '') {
      return false;
    }
    if (Array.isArray(value)) {
      return value.some((item) => Boolean(item));
    }
    return true;
  });
});

const viewMeters = computed(() => (viewRecord.value ? buildMeters(viewRecord.value) : []));

watch(
  filterModel,
  () => {
    currentPage.value = 1;
  },
  { deep: true },
);

watch(activeStatus, () => {
  currentPage.value = 1;
});

watch(
  () => filteredRecords.value.length,
  (total) => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize.value));
    if (currentPage.value > maxPage) {
      currentPage.value = maxPage;
    }
  },
);

watch(pageSize, () => {
  currentPage.value = 1;
});

function showTotal(total: number, range: number[]) {
  return `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`;
}

function handleSizeChange(_page: number, size: number) {
  pageSize.value = size;
}

function handleReset() {
  Object.keys(filterModel).forEach((key) => delete filterModel[key]);
  activeStatus.value = '全部';
  currentPage.value = 1;
  message.success('已重置查询条件');
}

function handleRefresh() {
  if (refreshing.value) {
    return;
  }
  refreshing.value = true;
  window.setTimeout(() => {
    refreshing.value = false;
    message.success('刷新成功');
  }, 600);
}

async function handleDownloadAll() {
  if (downloadAllLoading.value || filteredRecords.value.length === 0) {
    return;
  }
  downloadAllLoading.value = true;
  pdfGenerating.value = true;
  const total = filteredRecords.value.length;
  const items: Array<{ blob: Blob; filename: string }> = [];
  try {
    message.loading({
      content: `正在生成 0/${total} 份确认单...`,
      duration: 0,
      key: 'energy-zip',
    });
    for (let index = 0; index < total; index += 1) {
      const item = filteredRecords.value[index];
      if (!item) {
        continue;
      }
      pdfRecord.value = item;
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 30));
      const element = pdfDocRef.value;
      if (element) {
        const blob = await elementToPdfBlob(element);
        items.push({
          blob,
          filename: safeFilename(
            `${item.station}-${item.monthValue}-用电量确认单-${index + 1}.pdf`,
          ),
        });
      }
      if (index % 5 === 0 || index === total - 1) {
        message.loading({
          content: `正在生成 ${index + 1}/${total} 份确认单...`,
          duration: 0,
          key: 'energy-zip',
        });
      }
    }
    await downloadPdfBlobsAsZip(
      items,
      `用电量确认单-${dayjs().format('YYYYMMDDHHmm')}.zip`,
    );
    message.success({
      content: `已下载 ${items.length} 份用电量确认单`,
      key: 'energy-zip',
    });
  } catch {
    message.error({ content: '一键下载失败', key: 'energy-zip' });
  } finally {
    pdfRecord.value = null;
    pdfGenerating.value = false;
    downloadAllLoading.value = false;
  }
}

async function handleDownload(item: EnergyRecord) {
  if (pdfGenerating.value) {
    return;
  }
  pdfGenerating.value = true;
  pdfRecord.value = item;
  try {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 30));
    if (!pdfDocRef.value) {
      throw new Error('document not ready');
    }
    await downloadElementAsPdf(
      pdfDocRef.value,
      safeFilename(`${item.station}-${item.monthValue}-用电量确认单.pdf`),
    );
    message.success('PDF 已开始下载');
  } catch {
    message.error('PDF 下载失败');
  } finally {
    pdfRecord.value = null;
    pdfGenerating.value = false;
  }
}

function handleRemind(item: EnergyRecord) {
  message.success(`已提醒【${item.station}】核对 ${formatMonth(item.monthValue)} 用电量确认单`);
}

function handleDelete(item: EnergyRecord) {
  Modal.confirm({
    cancelText: '取消',
    content: `确认删除【${item.station}】${formatMonth(item.monthValue)} 的用电量确认单吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    onOk: () => {
      records.value = records.value.filter((record) => record.id !== item.id);
      message.success('删除成功');
    },
    title: '删除确认',
  });
}

function handleVerify(item: EnergyRecord) {
  Modal.confirm({
    cancelText: '取消',
    content: `确认【${item.station}】${formatMonth(item.monthValue)} 的用电量数据核对无误吗？核对后将记录核对人与核对时间。`,
    okText: '确定',
    title: '核对确认',
    onOk: () => {
      item.status = '核对无误';
      item.checker = CURRENT_ORG;
      item.checkedAt = dayjs().format('YYYY-MM-DD HH:mm');
      item.alarm = '正常';
      message.success('核对成功');
    },
  });
}

function openDetail(item: EnergyRecord) {
  sessionStorage.setItem('energy-detail-record', JSON.stringify(item));
  router.push({
    name: 'ChargeEnergyDetail',
    params: { id: item.id },
  });
}

function openBill() {
  message.info('演示环境暂未接入电费账单详情页');
}

function buildMeters(item: EnergyRecord): MeterRow[] {
  const seed = Number(item.id.replace(/\D/g, '')) || 1;
  const groups = [
    {
      direction: '反向',
      meterName: '发电电表',
      meterNo: `24230408${String(2500 + (seed % 700)).padStart(4, '0')}`,
      ratio: '40',
      total: item.selfUse,
    },
    {
      direction: '反向',
      meterName: '上网电表',
      meterNo: `23230422${String(7200 + (seed % 700)).padStart(4, '0')}`,
      ratio: '3000',
      total: item.onGrid,
    },
  ];
  const rows: MeterRow[] = [];
  groups.forEach((group, groupIndex) => {
    ['尖', '峰', '平', '谷'].forEach((period, periodIndex) => {
      const share = [0.34, 0.28, 0.23, 0.15][periodIndex] ?? 0.25;
      const prevValue = group.total * share * (groupIndex === 0 ? 1 : 0.98);
      const currValue = prevValue * (1 + (periodIndex % 2 === 0 ? 0.006 : 0.004));
      rows.push({
        curr: currValue.toFixed(4),
        direction: periodIndex === 0 ? group.direction : '',
        id: `${item.id}-meter-${groupIndex}-${periodIndex}`,
        meterName: periodIndex === 0 ? group.meterName : '',
        meterNo: periodIndex === 0 ? group.meterNo : '',
        period,
        prev: prevValue.toFixed(4),
        ratio: periodIndex === 0 ? group.ratio : '',
      });
    });
  });
  return rows;
}

function openEdit(item: EnergyRecord) {
  editRecord.value = item;
  editForm.inverter = Number(item.inverterGeneration.toFixed(2));
  editForm.remark = '';
  editMeters.value = buildMeters(item);
  editRemarks.value = [
    {
      id: `remark-${item.id}`,
      remark: '-',
      time: item.checkedAt ? `${item.checkedAt}:00` : `${item.generatedAt}:00`,
      user: item.checker || CURRENT_ORG,
    },
  ];
  editOpen.value = true;
}

function submitEdit() {
  const record = editRecord.value;
  if (!record) {
    return;
  }
  if (editForm.inverter === null || Number.isNaN(editForm.inverter) || editForm.inverter < 0) {
    message.warning('请输入逆变器发电量');
    return;
  }
  record.inverterGeneration = Number(editForm.inverter);
  if (editForm.remark.trim()) {
    editRemarks.value = [
      {
        id: `remark-new-${Date.now()}`,
        remark: editForm.remark.trim(),
        time: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        user: CURRENT_ORG,
      },
      ...editRemarks.value,
    ];
  }
  editOpen.value = false;
  message.success('保存成功');
}

function submitGenerate() {
  if (!generateStation.value) {
    message.warning('请选择统计电站');
    return;
  }
  if (!generateDate.value) {
    message.warning('请选择统计日期');
    return;
  }
  const monthValue = dayjs(generateDate.value).format('YYYY-MM');
  const station = generateStation.value;
  records.value.unshift({
    alarm: '正常',
    checkedAt: '',
    checker: '',
    generatedAt: dayjs().format('YYYY-MM-DD HH:mm'),
    id: `energy-new-${Date.now()}`,
    inverterGeneration: 0,
    monthValue,
    onGrid: 0,
    organization: CURRENT_ORG,
    selfUse: 0,
    station,
    status: '等待核对',
  });
  Object.keys(filterModel).forEach((key) => delete filterModel[key]);
  activeStatus.value = '全部';
  currentPage.value = 1;
  generateOpen.value = false;
  generateDate.value = null;
  message.success(`已提交【${station}】${formatMonth(monthValue)} 用电量确认单生成任务`);
}

const meterColumns: any[] = [
  {
    dataIndex: 'meterName',
    key: 'meterName',
    title: '电表功能',
    width: 84,
    customCell: (_record: any, index: number) => ({ rowSpan: index % 4 === 0 ? 4 : 0 }),
  },
  {
    dataIndex: 'meterNo',
    key: 'meterNo',
    title: '电表编号',
    width: 118,
    customCell: (_record: any, index: number) => ({ rowSpan: index % 4 === 0 ? 4 : 0 }),
  },
  {
    dataIndex: 'ratio',
    key: 'ratio',
    title: '倍率',
    width: 60,
    customCell: (_record: any, index: number) => ({ rowSpan: index % 4 === 0 ? 4 : 0 }),
  },
  {
    dataIndex: 'direction',
    key: 'direction',
    title: '有功',
    width: 56,
    customCell: (_record: any, index: number) => ({ rowSpan: index % 4 === 0 ? 4 : 0 }),
  },
  { dataIndex: 'period', key: 'period', title: '时段', width: 54 },
  { dataIndex: 'prev', key: 'prev', title: '上月读数', width: 112 },
  { dataIndex: 'curr', key: 'curr', title: '本月读数', width: 112 },
];

const remarkColumns: any[] = [
  { dataIndex: 'time', key: 'time', title: '修改时间', width: 180 },
  { dataIndex: 'user', key: 'user', title: '修改人', width: 200 },
  { dataIndex: 'remark', key: 'remark', title: '备注' },
];
</script>

<template>
  <Page content-class="!p-4 xl:!p-5" title="用电量确认单">
    <template #extra>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <Popover v-model:open="generateOpen" placement="bottomRight" trigger="click">
          <Button type="primary">生成用电量确认单</Button>
          <template #content>
            <div class="w-[280px] py-1">
              <div class="mb-2 text-sm">统计电站</div>
              <Select
                v-model:value="generateStation"
                :options="stationOptions"
                class="w-full"
                placeholder="请选择电站"
                show-search
                :filter-option="filterByLabel"
              />
              <div class="mb-2 mt-4 text-sm">统计日期</div>
              <DatePicker
                v-model:value="generateDate"
                class="w-full"
                placeholder="请选择"
              />
              <div class="mt-4 flex justify-end gap-2">
                <Button @click="generateOpen = false">取消</Button>
                <Button type="primary" @click="submitGenerate">提交</Button>
              </div>
            </div>
          </template>
        </Popover>
        <Button :loading="downloadAllLoading" @click="handleDownloadAll">一键下载</Button>
      </div>
    </template>

    <Card
      :bordered="false"
      class="rounded-xl shadow-sm"
      :body-style="{ padding: '20px' }"
      style="margin-bottom: 24px"
    >
      <div class="energy-filters">
        <div class="energy-filter-item">
          <span class="energy-filter-label">结算组织：</span>
          <Select
            v-model:value="filterModel.organization"
            allow-clear
            class="min-w-0 flex-1"
            :options="ORGANIZATION_OPTIONS"
            placeholder="请选择结算组织"
            show-search
            :filter-option="filterByLabel"
          />
        </div>

        <div class="energy-filter-item">
          <span class="energy-filter-label">电站：</span>
          <Select
            v-model:value="filterModel.station"
            allow-clear
            class="min-w-0 flex-1"
            :options="stationOptions"
            placeholder="请选择电站"
            show-search
            :filter-option="filterByLabel"
          />
        </div>

        <div class="energy-filter-item">
          <span class="energy-filter-label">月份：</span>
          <DatePicker.RangePicker
            v-model:value="filterModel.month"
            class="min-w-0 flex-1"
            picker="month"
            :placeholder="['开始月份', '结束月份']"
          />
        </div>

        <div class="energy-filter-item">
          <span class="energy-filter-label">核对日期：</span>
          <DatePicker.RangePicker
            v-model:value="filterModel.checkDate"
            class="min-w-0 flex-1"
            :placeholder="['请选择', '请选择']"
          />
        </div>

        <div class="energy-filter-item">
          <span class="energy-filter-label">告警状态：</span>
          <Select
            v-model:value="filterModel.alarm"
            allow-clear
            class="min-w-0 flex-1"
            :options="ALARM_OPTIONS.map((item) => ({ label: item, value: item }))"
            placeholder="请选择"
          />
        </div>

        <div class="energy-filter-item">
          <span class="energy-filter-label">差异比例：</span>
          <Select
            v-model:value="filterModel.diff"
            allow-clear
            class="min-w-0 flex-1"
            :options="DIFF_OPTIONS.map((item) => ({ label: item, value: item }))"
            placeholder="请选择"
          />
        </div>

        <div class="energy-filter-item energy-filter-item--status flex-wrap">
          <span class="energy-filter-label">状态：</span>
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <Segmented v-model:value="activeStatus" :options="STATUS_OPTIONS" />
            <Button
              :loading="refreshing"
              shape="circle"
              size="small"
              title="刷新"
              type="dashed"
              @click="handleRefresh"
            >
              <template #icon>
                <RefreshCw class="size-3.5" />
              </template>
            </Button>
            <Button
              v-if="hasActiveFilter"
              class="!h-6 !px-1"
              size="small"
              type="link"
              @click="handleReset"
            >
              重置
            </Button>
          </div>
        </div>
      </div>
    </Card>

    <div class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      <Card
        v-for="item in pagedRecords"
        :key="item.id"
        :bordered="true"
        class="energy-card relative min-w-0 overflow-hidden rounded-lg shadow-sm transition-shadow hover:shadow-md"
      >
        <template #title>
          <span class="truncate" :title="item.station">{{ item.station }}</span>
        </template>
        <template #extra>
          <span class="text-muted-foreground pr-9 text-sm">{{ formatMonth(item.monthValue) }}</span>
        </template>

        <div
          class="card-ribbon"
          :class="item.status === '核对无误' ? 'card-ribbon--ok' : 'card-ribbon--waiting'"
        >
          {{ item.status }}
        </div>

        <div v-if="item.alarm === '异常'" class="alarm-stamp">异常告警</div>

        <div class="grid grid-cols-2 gap-x-5 gap-y-3 text-[13px] leading-5">
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">上网电量：</span>
            <span class="min-w-0 truncate font-medium">
              {{ item.onGrid.toFixed(2) }}<span class="text-muted-foreground ml-0.5 text-xs">kWh</span>
            </span>
          </div>
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">自发自用电量：</span>
            <span class="min-w-0 truncate font-medium">
              {{ item.selfUse.toFixed(2) }}<span class="text-muted-foreground ml-0.5 text-xs"> kWh</span>
            </span>
          </div>
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">生成时间：</span>
            <span class="min-w-0 truncate">{{ item.generatedAt }}</span>
          </div>
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">逆变器发电量：</span>
            <span class="min-w-0 truncate">
              {{ item.inverterGeneration.toFixed(0) }}<span class="text-muted-foreground ml-0.5 text-xs">kWh</span>
            </span>
          </div>
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">差异比例：</span>
            <span
              class="min-w-0 truncate font-medium"
              :class="isRateAbnormal(item) ? 'text-red-500' : ''"
            >
              {{ rateText(item) }}
            </span>
          </div>
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">核对人：</span>
            <span class="min-w-0 truncate" :title="item.checker">{{ item.checker }}</span>
          </div>
          <div class="flex min-w-0 items-baseline gap-1">
            <span class="text-muted-foreground shrink-0">核对时间：</span>
            <span class="min-w-0 truncate">{{ item.checkedAt }}</span>
          </div>
        </div>

        <div class="mt-auto flex items-baseline justify-end gap-1 pt-3 text-sm">
          <span class="text-muted-foreground">总发电量：</span>
          <span class="text-lg font-semibold">{{ totalGeneration(item).toFixed(2) }}</span>
          <span class="text-muted-foreground text-xs">kWh</span>
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-border pt-3">
          <Button
            v-if="item.status === '等待核对'"
            class="!text-destructive"
            shape="circle"
            size="small"
            title="提醒核对"
            type="dashed"
            @click="handleRemind(item)"
          >
            <template #icon>
              <Bell class="size-3.5" />
            </template>
          </Button>
          <Button shape="circle" size="small" title="查看" type="dashed" @click="openDetail(item)">
            <template #icon>
              <Eye class="size-3.5" />
            </template>
          </Button>
          <Button shape="circle" size="small" title="下载" type="dashed" @click="handleDownload(item)">
            <template #icon>
              <Download class="size-3.5" />
            </template>
          </Button>
          <Button shape="circle" size="small" title="删除" type="dashed" @click="handleDelete(item)">
            <template #icon>
              <Trash2 class="size-3.5" />
            </template>
          </Button>
          <Button shape="round" size="small" @click="openEdit(item)">编辑</Button>
          <Button
            v-if="item.status === '等待核对'"
            shape="round"
            size="small"
            type="primary"
            @click="handleVerify(item)"
          >
            核对
          </Button>
        </div>
      </Card>
    </div>

    <Card v-if="pagedRecords.length === 0" :bordered="false" class="rounded-xl">
      <Empty description="暂无数据" />
    </Card>

    <div v-if="filteredRecords.length > 0" class="pagination-row mt-4 flex items-center justify-end">
      <Pagination
        v-model:current="currentPage"
        :page-size="pageSize"
        :page-size-options="PAGE_SIZE_OPTIONS"
        :show-size-changer="true"
        :show-total="showTotal"
        :total="filteredRecords.length"
        @show-size-change="handleSizeChange"
      />
    </div>

    <Modal
      v-model:open="editOpen"
      :width="isMobile ? '94vw' : 880"
      title="编辑用电量确认单"
      :mask-closable="false"
    >
      <div v-if="editRecord" class="text-muted-foreground mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span class="text-foreground font-medium">{{ editRecord.station }}</span>
        <span>·</span>
        <span>{{ formatMonth(editRecord.monthValue) }}</span>
        <span class="ml-auto">电表读数（kWh）</span>
      </div>

      <Table
        :columns="meterColumns"
        :data-source="editMeters"
        :pagination="false"
        bordered
        size="small"
        :scroll="{ x: 660 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'prev' || column.key === 'curr'">
            <Input
              v-model:value="record[column.key as string]"
              :disabled="isEditLocked"
              placeholder="请输入"
              size="small"
            />
          </template>
          <template v-else>{{ record[column.key as string] }}</template>
        </template>
      </Table>

      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="flex items-center gap-2">
          <span class="text-muted-foreground w-[104px] shrink-0 whitespace-nowrap text-sm">逆变器发电量：</span>
          <InputNumber
            v-model:value="editForm.inverter"
            :disabled="isEditLocked"
            addon-after="kWh"
            class="min-w-0 flex-1"
            :min="0"
            :precision="2"
            placeholder="请输入"
          />
        </div>
        <div class="flex items-start gap-2">
          <span class="text-muted-foreground w-[84px] shrink-0 pt-1 text-sm">修改备注：</span>
          <Textarea
            v-model:value="editForm.remark"
            :disabled="isEditLocked"
            class="min-w-0 flex-1"
            placeholder="请输入"
            :rows="2"
          />
        </div>
      </div>

      <div class="mt-4">
        <Table
          :columns="remarkColumns"
          :data-source="editRemarks"
          :pagination="false"
          size="small"
          :scroll="{ x: 520 }"
        />
        <div class="text-muted-foreground mt-2 text-right text-xs">
          第 1-{{ editRemarks.length }} 条/总共 {{ editRemarks.length }} 条
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <Button @click="editOpen = false">取消</Button>
          <Button :disabled="isEditLocked" type="primary" @click="submitEdit">
            确定
          </Button>
        </div>
      </template>
    </Modal>

    <Drawer
      v-model:open="detailOpen"
      placement="right"
      title="用电量确认单详情"
      :width="isMobile ? '100%' : 760"
    >
      <template v-if="viewRecord">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <div class="truncate text-lg font-semibold" :title="viewRecord.station">
              {{ viewRecord.station }}
            </div>
            <div class="text-muted-foreground mt-1 text-sm">
              {{ formatMonth(viewRecord.monthValue) }} · {{ viewRecord.status }}
            </div>
          </div>
          <div
            class="doc-stamp"
            :class="viewRecord.status === '核对无误' ? 'doc-stamp--ok' : 'doc-stamp--waiting'"
          >
            {{ viewRecord.status }}
          </div>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div class="flex gap-1">
            <span class="text-muted-foreground shrink-0">生成时间：</span>
            <span>{{ viewRecord.generatedAt }}</span>
          </div>
          <div class="flex gap-1">
            <span class="text-muted-foreground shrink-0">统计时段：</span>
            <span>{{ formatPeriod(viewRecord.monthValue) }}</span>
          </div>
          <div class="flex gap-1">
            <span class="text-muted-foreground shrink-0">核对人：</span>
            <span>{{ viewRecord.checker || '-' }}</span>
          </div>
          <div class="flex gap-1">
            <span class="text-muted-foreground shrink-0">核对时间：</span>
            <span>{{ viewRecord.checkedAt || '-' }}</span>
          </div>
          <div class="flex gap-1 sm:col-span-2">
            <span class="text-muted-foreground shrink-0">电费账单：</span>
            <a class="vben-link" @click="openBill">{{ viewRecord.station }}电费账单</a>
          </div>
        </div>

        <div class="mt-4 overflow-hidden rounded-lg border border-border">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2">
            <span class="text-sm font-medium">用电量确认单（{{ formatMonth(viewRecord.monthValue) }}）</span>
            <span class="text-muted-foreground text-xs">
              差异比例 {{ rateText(viewRecord) }}
            </span>
          </div>
          <div class="p-4">
            <div class="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div class="flex gap-1">
                <span class="text-muted-foreground shrink-0">上网电量：</span>
                <span>{{ viewRecord.onGrid.toFixed(2) }} kWh</span>
              </div>
              <div class="flex gap-1">
                <span class="text-muted-foreground shrink-0">自发自用电量：</span>
                <span>{{ viewRecord.selfUse.toFixed(2) }} kWh</span>
              </div>
              <div class="flex gap-1">
                <span class="text-muted-foreground shrink-0">逆变器发电量：</span>
                <span>{{ viewRecord.inverterGeneration.toFixed(0) }} kWh</span>
              </div>
              <div class="flex gap-1">
                <span class="text-muted-foreground shrink-0">差异比例：</span>
                <span :class="isRateAbnormal(viewRecord) ? 'text-red-500' : ''">
                  {{ rateText(viewRecord) }}
                </span>
              </div>
              <div class="flex gap-1">
                <span class="text-muted-foreground shrink-0">总发电量：</span>
                <span class="font-semibold">{{ totalGeneration(viewRecord).toFixed(2) }} kWh</span>
              </div>
              <div class="flex gap-1">
                <span class="text-muted-foreground shrink-0">结算组织：</span>
                <span class="truncate">{{ viewRecord.organization }}</span>
              </div>
            </div>

            <div class="mt-4 mb-2 text-sm font-medium">电表读数</div>
            <Table
              :columns="meterColumns"
              :data-source="viewMeters"
              :pagination="false"
              bordered
              size="small"
              :scroll="{ x: 660 }"
            />
          </div>
        </div>
      </template>

      <template #footer>
        <div class="flex justify-end gap-2">
          <Button v-if="viewRecord" @click="handleDownload(viewRecord)">下载</Button>
          <Button type="primary" @click="detailOpen = false">关闭</Button>
        </div>
      </template>
    </Drawer>

    <div ref="pdfDocRef" class="energy-pdf-host">
      <EnergyDocument v-if="pdfRecord" :record="pdfRecord" />
    </div>
  </Page>
</template>

<style scoped>
.energy-filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px 24px;
}

.energy-filter-item {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.energy-filter-label {
  flex: none;
  width: 88px;
  font-size: 13px;
  color: hsl(var(--muted-foreground));
}

.energy-filter-item--status {
  grid-column: span 2;
}

.energy-card {
  display: flex;
  flex-direction: column;
}

.energy-card :deep(.ant-card-head) {
  min-height: 56px;
  padding: 0 16px;
}

.energy-card :deep(.ant-card-head-title) {
  padding: 14px 0;
  font-size: 16px;
  font-weight: 600;
}

.energy-card :deep(.ant-card-extra) {
  padding: 14px 0;
}

.energy-card :deep(.ant-card-body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 18px 16px 14px;
}

.card-ribbon {
  position: absolute;
  top: 10px;
  right: -30px;
  z-index: 2;
  width: 110px;
  height: 30px;
  overflow: hidden;
  font-size: 13px;
  line-height: 30px;
  color: #fff;
  text-align: center;
  pointer-events: none;
  transform: rotate(45deg);
}

.card-ribbon--ok {
  background: rgb(0 128 0 / 80%);
}

.card-ribbon--waiting {
  background: rgb(245 34 45 / 90%);
}

.alarm-stamp {
  position: absolute;
  bottom: 58px;
  left: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
  color: rgb(245 34 45 / 26%);
  pointer-events: none;
  border: 3px solid rgb(245 34 45 / 18%);
  border-radius: 9999px;
  transform: rotate(-18deg);
}

.doc-stamp {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 88px;
  height: 88px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  border: 3px solid currentcolor;
  border-radius: 9999px;
  opacity: 0.8;
  transform: rotate(-12deg);
}

.doc-stamp--ok {
  color: hsl(var(--success));
}

.doc-stamp--waiting {
  color: hsl(var(--destructive));
}

.pagination-row :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
  justify-content: flex-end;
}

@media (max-width: 1279px) {
  .energy-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .energy-filters {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .energy-filter-item--status {
    grid-column: span 1;
  }

  .energy-filter-label {
    width: 84px;
  }

  .pagination-row :deep(.ant-pagination-total-text) {
    width: 100%;
    text-align: right;
  }

  .pagination-row :deep(.ant-pagination-options) {
    display: inline-block;
    margin-inline-start: 8px;
  }
}

.energy-pdf-host {
  position: fixed;
  top: 0;
  left: -10000px;
  z-index: -1;
  width: 794px;
  pointer-events: none;
  background: #fff;
}</style>



