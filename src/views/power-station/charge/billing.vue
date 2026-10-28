<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import { computed, nextTick, reactive, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { Download, Eye, RefreshCw, Trash2 } from '@vben/icons';

import {
  Button,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  Modal,
  Pagination,
  Segmented,
  Select,
  Tag,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';
import { useRouter } from 'vue-router';

import BillDocument from './bill-document.vue';
import {
  downloadElementAsPdf,
  downloadPdfBlobsAsZip,
  elementToPdfBlob,
  safeFilename,
} from './energy-pdf';

defineOptions({ name: 'ChargeBilling' });

const router = useRouter();

type BillStatus = '已确认' | '已驳回' | '待确认';

interface Bill {
  confirmer: string;
  confirmTime: string;
  flat: number;
  id: number;
  month: string;
  organization: string;
  peak: number;
  station: string;
  status: BillStatus;
  timeout: '否' | '是';
  tip: number;
  total: number;
  valley: number;
}

interface Filters {
  months: any;
  organization?: string;
  station?: string;
  status: string;
  timeout: string;
}

const PAGE_SIZE = 9;
const ORGANIZATION_MAIN = '山西广粤新能源有限公司';
const ORGANIZATION_TAIYUAN = '山西广粤新能源有限公司太原分公司';

const organizationOptions = [
  { label: ORGANIZATION_MAIN, value: ORGANIZATION_MAIN },
  { label: ORGANIZATION_TAIYUAN, value: ORGANIZATION_TAIYUAN },
];

const stationOrgMap: Record<string, string> = {
  清众数谷: ORGANIZATION_MAIN,
  山西和利科技印务有限责任公司: ORGANIZATION_MAIN,
  太原智造产业园: ORGANIZATION_TAIYUAN,
  晋源物流园: ORGANIZATION_TAIYUAN,
};

const stationOptions = Object.keys(stationOrgMap).map((name) => ({
  label: name,
  value: name,
}));

const statusOptions = ['全部', '待确认', '已确认', '已驳回'];
const timeoutOptions = ['全部', '是', '否'];
const pageSizeOptions = [9, 18, 27].map((value) => ({
  label: `${value} 条/页`,
  value,
}));

const filters = reactive<Filters>({
  months: null,
  organization: undefined,
  station: undefined,
  status: '全部',
  timeout: '全部',
});

const currentPage = ref(1);
const pageSize = ref(PAGE_SIZE);
const detailOpen = ref(false);
const currentBill = ref<Bill | null>(null);
const pdfBill = ref<Bill | null>(null);
const pdfDocRef = ref<HTMLElement>();
const pdfGenerating = ref(false);

const generateOpen = ref(false);
const generating = ref(false);
const generateFormRef = ref<FormInstance>();
const generateForm = reactive<{
  month: any;
  organization?: string;
  station?: string;
}>({
  month: dayjs().startOf('month'),
  organization: undefined,
  station: undefined,
});

const generateRules: Record<string, Rule[]> = {
  month: [{ message: '请选择月份', required: true, trigger: 'change' }],
  organization: [
    { message: '请选择结算组织', required: true, trigger: 'change' },
  ],
  station: [{ message: '请选择电站', required: true, trigger: 'change' }],
};

function createBill(
  station: string,
  month: string,
  status: BillStatus,
  fees: [number, number, number, number],
  extra: {
    confirmer?: string;
    confirmTime?: string;
    timeout?: '否' | '是';
    total?: number;
  } = {},
): Bill {
  const [tip, peak, flat, valley] = fees;
  return {
    confirmer: extra.confirmer ?? '',
    confirmTime: extra.confirmTime ?? '',
    flat,
    id: 0,
    month,
    organization: stationOrgMap[station] ?? ORGANIZATION_MAIN,
    peak,
    station,
    status,
    timeout: extra.timeout ?? '否',
    tip,
    total:
      extra.total ?? Number((tip + peak + flat + valley).toFixed(2)),
    valley,
  };
}

// 前 9 条与源站第一页一致（2026 年 05-09 月，均为待确认）。
const sourceBills: Bill[] = [
  createBill('清众数谷', '2026-09', '待确认', [0, 1407.63, 2051.07, 1401.95], {
    total: 4860.65,
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-09',
    '待确认',
    [0, 5595.37, 4830.84, -1014.65],
    { total: 9411.57 },
  ),
  createBill('清众数谷', '2026-08', '待确认', [68.29, 1745.35, 2523.78, 1580.22], {
    total: 5917.64,
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-08',
    '待确认',
    [273.02, 6926.09, 9606.17, 4009.54],
    { total: 20814.82 },
  ),
  createBill('清众数谷', '2026-07', '待确认', [129.94, 2154.82, 2739.87, 1848.92], {
    total: 6873.54,
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-07',
    '待确认',
    [509.94, 8487.4, 10332.34, 5579.69],
    { total: 24909.37 },
  ),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-06',
    '待确认',
    [-22.27, 9275.74, 8343.61, 801.99],
    { total: 18399.07 },
  ),
  createBill('清众数谷', '2026-06', '待确认', [0, 2420.77, 2710.43, 1843.43], {
    total: 6974.63,
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-05',
    '待确认',
    [0, 7263, 7263.75, -2109.33],
    { timeout: '是', total: 12417.43 },
  ),

  // 历史月份：已确认 / 已驳回，用于展示状态、筛选与分页。
  createBill('清众数谷', '2026-04', '已确认', [83.16, 1887.42, 2450.66, 1665.18], {
    confirmer: '王海峰',
    confirmTime: '2026-05-12 09:36',
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-04',
    '已确认',
    [146.58, 6120.35, 8705.42, 3920.11],
    { confirmer: '李建国', confirmTime: '2026-05-14 15:08' },
  ),
  createBill('太原智造产业园', '2026-04', '待确认', [55.2, 1320.8, 1855.4, 1210.6], {
    timeout: '是',
  }),
  createBill('清众数谷', '2026-03', '已确认', [102.35, 2010.44, 2605.18, 1752.36], {
    confirmer: '王海峰',
    confirmTime: '2026-04-10 10:22',
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-03',
    '已驳回',
    [310.62, 7412.55, 9210.07, 4788.24],
    { confirmer: '张丽娜', confirmTime: '2026-04-11 16:40', timeout: '是' },
  ),
  createBill('晋源物流园', '2026-03', '已确认', [26.8, 948.6, 1412.25, 905.3], {
    confirmer: '赵志远',
    confirmTime: '2026-04-09 14:05',
  }),
  createBill('清众数谷', '2026-02', '已确认', [74.52, 1935.1, 2388.74, 1604.68], {
    confirmer: '王海峰',
    confirmTime: '2026-03-13 11:18',
  }),
  createBill('太原智造产业园', '2026-02', '已确认', [41.35, 1105.2, 1580.6, 1015.4], {
    confirmer: '刘志强',
    confirmTime: '2026-03-12 09:47',
  }),
  createBill('清众数谷', '2026-01', '已确认', [90.28, 2105.66, 2720.35, 1890.12], {
    confirmer: '王海峰',
    confirmTime: '2026-02-10 14:26',
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2026-01',
    '已确认',
    [188.4, 8055.18, 10020.32, 5301.75],
    { confirmer: '李建国', confirmTime: '2026-02-12 10:03' },
  ),
  createBill('晋源物流园', '2026-01', '已驳回', [30.15, 1012.6, 1505.4, 968.25], {
    confirmer: '陈美玲',
    confirmTime: '2026-02-09 15:31',
    timeout: '是',
  }),
  createBill('清众数谷', '2025-12', '已确认', [60.44, 1720.55, 2150.8, 1420.35], {
    confirmer: '王海峰',
    confirmTime: '2026-01-14 10:15',
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2025-12',
    '已确认',
    [120.36, 6905.24, 8800.16, 4205.33],
    { confirmer: '李建国', confirmTime: '2026-01-16 09:52' },
  ),
  createBill('太原智造产业园', '2025-12', '已确认', [38.9, 1205.55, 1640.8, 1102.25], {
    confirmer: '刘志强',
    confirmTime: '2026-01-13 16:04',
  }),
  createBill('清众数谷', '2025-11', '已确认', [52.7, 1590.25, 1985.6, 1305.9], {
    confirmer: '王海峰',
    confirmTime: '2025-12-11 10:38',
  }),
  createBill(
    '山西和利科技印务有限责任公司',
    '2025-11',
    '已确认',
    [95.8, 6500.4, 8250.75, 3980.6],
    { confirmer: '李建国', confirmTime: '2025-12-12 14:19' },
  ),
];

function sortBills(list: Bill[]) {
  return [...list].sort((left, right) => {
    if (left.month !== right.month) {
      return left.month < right.month ? 1 : -1;
    }
    return left.station.localeCompare(right.station, 'zh-CN');
  });
}

const bills = ref<Bill[]>(
  sortBills(sourceBills).map((bill, index) => ({ ...bill, id: index + 1 })),
);

watch(
  bills,
  (value) => {
    sessionStorage.setItem('charge-billing-records', JSON.stringify(value));
  },
  { deep: true, immediate: true },
);

const feePreset: Record<string, [number, number, number, number]> = {
  清众数谷: [0, 1407.63, 2051.07, 1401.95],
  山西和利科技印务有限责任公司: [0, 5595.37, 4830.84, -1014.65],
  太原智造产业园: [55.2, 1320.8, 1855.4, 1210.6],
  晋源物流园: [26.8, 948.6, 1412.25, 905.3],
};

const stationFilterOptions = computed(() =>
  stationOptions.filter(
    (item) =>
      !filters.organization ||
      stationOrgMap[item.value] === filters.organization,
  ),
);

const generateStationOptions = computed(() =>
  stationOptions.filter(
    (item) =>
      !generateForm.organization ||
      stationOrgMap[item.value] === generateForm.organization,
  ),
);

const filteredBills = computed(() => {
  return bills.value.filter((bill) => {
    if (filters.organization && bill.organization !== filters.organization) {
      return false;
    }
    if (filters.station && bill.station !== filters.station) {
      return false;
    }
    if (filters.status !== '全部' && bill.status !== filters.status) {
      return false;
    }
    if (filters.timeout !== '全部' && bill.timeout !== filters.timeout) {
      return false;
    }
    if (filters.months && filters.months.length === 2) {
      const [start, end] = filters.months as [Dayjs, Dayjs];
      const target = dayjs(`${bill.month}-01`);
      if (
        target.isBefore(dayjs(start).startOf('month')) ||
        target.isAfter(dayjs(end).endOf('month'))
      ) {
        return false;
      }
    }
    return true;
  });
});

const pagedBills = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredBills.value.slice(start, start + pageSize.value);
});

const totalText = computed(() => {
  const total = filteredBills.value.length;
  if (total === 0) {
    return '共 0 条';
  }
  const start = (currentPage.value - 1) * pageSize.value + 1;
  const end = Math.min(currentPage.value * pageSize.value, total);
  return `第 ${start}-${end} 条/总共 ${total} 条`;
});

const detailTitle = computed(() =>
  currentBill.value
    ? `${currentBill.value.station} - 电费账单`
    : '电费账单详情',
);

watch(
  filters,
  () => {
    currentPage.value = 1;
  },
  { deep: true },
);

watch(
  () => filters.organization,
  (organization) => {
    if (
      organization &&
      filters.station &&
      stationOrgMap[filters.station] !== organization
    ) {
      filters.station = undefined;
    }
  },
);

watch(
  () => generateForm.organization,
  (organization) => {
    if (
      organization &&
      generateForm.station &&
      stationOrgMap[generateForm.station] !== organization
    ) {
      generateForm.station = undefined;
    }
  },
);

watch(pageSize, () => {
  currentPage.value = 1;
});

watch(
  () => filteredBills.value.length,
  (total) => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize.value));
    if (currentPage.value > maxPage) {
      currentPage.value = maxPage;
    }
  },
);

function formatMonth(month: string) {
  const [year, monthPart] = month.split('-');
  return `${year}年${monthPart}月`;
}

function money(value: number) {
  return Number(value).toFixed(2);
}

function ribbonClass(status: BillStatus) {
  if (status === '已确认') return 'is-confirmed';
  if (status === '已驳回') return 'is-rejected';
  return 'is-pending';
}

function statusColor(status: BillStatus) {
  if (status === '已确认') return 'green';
  if (status === '已驳回') return 'red';
  return 'orange';
}

function handleRefresh() {
  message.success('刷新成功');
}

function handleResetFilters() {
  filters.organization = undefined;
  filters.station = undefined;
  filters.months = null;
  filters.status = '全部';
  filters.timeout = '全部';
  currentPage.value = 1;
}

function handleRemind(bill: Bill | null) {
  if (!bill) return;
  Modal.confirm({
    cancelText: '取消',
    content: `确定提醒【${bill.station}】确认 ${formatMonth(bill.month)} 的电费账单吗？`,
    okText: '发送提醒',
    onOk: () => {
      message.success(`已向【${bill.station}】发送账单确认提醒`);
    },
    title: '提醒客户确认',
  });
}

function openDetail(bill: Bill) {
  sessionStorage.setItem('bill-detail-record', JSON.stringify(bill));
  router.push({ name: 'ChargeBillingDetail', params: { id: bill.id } });
}

function handleDelete(bill: Bill) {
  Modal.confirm({
    cancelText: '取消',
    content: `确认删除【${bill.station}】${formatMonth(bill.month)} 的电费账单吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    onOk: () => {
      bills.value = bills.value.filter((item) => item.id !== bill.id);
      message.success('删除成功');
    },
    title: '删除确认',
  });
}

async function downloadBill(bill: Bill) {
  if (pdfGenerating.value) {
    return;
  }
  pdfGenerating.value = true;
  pdfBill.value = bill;
  try {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 30));
    if (!pdfDocRef.value) {
      throw new Error('document not ready');
    }
    await downloadElementAsPdf(
      pdfDocRef.value,
      safeFilename(`${bill.station}-${bill.month}-节能电费账单.pdf`),
    );
    message.success('PDF 已开始下载');
  } catch {
    message.error('PDF 下载失败');
  } finally {
    pdfBill.value = null;
    pdfGenerating.value = false;
  }
}

async function handleDownloadAll() {
  if (pdfGenerating.value || filteredBills.value.length === 0) {
    return;
  }
  pdfGenerating.value = true;
  const total = filteredBills.value.length;
  const items: Array<{ blob: Blob; filename: string }> = [];
  try {
    message.loading({
      content: `正在生成 0/${total} 份电费账单...`,
      duration: 0,
      key: 'billing-zip',
    });
    for (let index = 0; index < total; index += 1) {
      const bill = filteredBills.value[index];
      if (!bill) {
        continue;
      }
      pdfBill.value = bill;
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 30));
      if (pdfDocRef.value) {
        items.push({
          blob: await elementToPdfBlob(pdfDocRef.value),
          filename: safeFilename(
            `${bill.station}-${bill.month}-节能电费账单-${index + 1}.pdf`,
          ),
        });
      }
      if (index % 5 === 0 || index === total - 1) {
        message.loading({
          content: `正在生成 ${index + 1}/${total} 份电费账单...`,
          duration: 0,
          key: 'billing-zip',
        });
      }
    }
    await downloadPdfBlobsAsZip(
      items,
      `节能电费账单-${dayjs().format('YYYYMMDDHHmm')}.zip`,
    );
    message.success({
      content: `已下载 ${items.length} 份电费账单`,
      key: 'billing-zip',
    });
  } catch {
    message.error({ content: '一键下载失败', key: 'billing-zip' });
  } finally {
    pdfBill.value = null;
    pdfGenerating.value = false;
  }
}
function openGenerate() {
  generateForm.organization = filters.organization;
  generateForm.station = filters.station;
  generateForm.month = dayjs().startOf('month');
  generateOpen.value = true;
}

async function handleGenerateSubmit() {
  try {
    await generateFormRef.value?.validate();
  } catch {
    return;
  }

  const organization = generateForm.organization;
  const station = generateForm.station;
  const month = generateForm.month as Dayjs | null;
  if (!organization || !station || !month) return;

  const monthValue = month.format('YYYY-MM');
  const duplicated = bills.value.some(
    (bill) => bill.station === station && bill.month === monthValue,
  );
  if (duplicated) {
    message.warning('该电站在该月份已存在电费账单，请勿重复生成');
    return;
  }

  generating.value = true;
  try {
    const fees: [number, number, number, number] = feePreset[station] ?? [
      0, 0, 0, 0,
    ];
    const newBill: Bill = {
      ...createBill(station, monthValue, '待确认', fees),
      id: Date.now(),
    };
    bills.value = sortBills([newBill, ...bills.value]);
    generateOpen.value = false;
    filters.status = '全部';
    filters.organization = undefined;
    filters.station = undefined;
    filters.months = null;
    filters.timeout = '全部';
    currentPage.value = 1;
    message.success('电费账单生成成功');
  } finally {
    generating.value = false;
  }
}
</script>

<template>
  <Page content-class="!p-4" title="电费账单">
    <template #extra>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <Button type="primary" @click="openGenerate">生成电费账单</Button>
        <Button :loading="pdfGenerating" @click="handleDownloadAll">一键下载</Button>
      </div>
    </template>

    <div class="billing-page">
      <div class="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div class="filter-item">
          <span class="filter-label">结算组织：</span>
          <Select
            v-model:value="filters.organization"
            allow-clear
            class="filter-select"
            :options="organizationOptions"
            placeholder="请选择结算组织"
          />
        </div>

        <div class="filter-item">
          <span class="filter-label">电站：</span>
          <Select
            v-model:value="filters.station"
            allow-clear
            class="filter-select"
            :options="stationFilterOptions"
            placeholder="请选择电站"
          />
        </div>

        <div class="filter-item">
          <span class="filter-label">月份：</span>
          <DatePicker.RangePicker
            v-model:value="filters.months"
            class="filter-range"
            :placeholder="['开始月份', '结束月份']"
            picker="month"
          />
        </div>

        <div class="filter-item">
          <span class="filter-label">状态：</span>
          <Segmented v-model:value="filters.status" :options="statusOptions" />
        </div>

        <div class="filter-item">
          <span class="filter-label">合同约定超时：</span>
          <Segmented
            v-model:value="filters.timeout"
            :options="timeoutOptions"
          />
          <Button
            class="refresh-btn"
            shape="circle"
            title="刷新"
            @click="handleRefresh"
          >
            <RefreshCw class="size-4" />
          </Button>
        </div>
      </div>

      <div
        v-if="pagedBills.length > 0"
        class="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3"
      >
        <div
          v-for="bill in pagedBills"
          :key="bill.id"
          class="billing-card relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card"
        >
          <div class="status-ribbon" :class="ribbonClass(bill.status)">
            <span>{{ bill.status }}</span>
          </div>

          <div
            class="flex items-center justify-between gap-3 border-b border-border px-4 py-3"
          >
            <span
              class="min-w-0 truncate text-base font-semibold text-foreground"
              :title="bill.station"
            >
              {{ bill.station }}
            </span>
            <span class="shrink-0 pr-[52px] text-sm text-foreground">
              {{ formatMonth(bill.month) }}
            </span>
          </div>

          <div class="flex-1 px-4 pt-3 pb-1">
            <div class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div class="whitespace-nowrap">
                <span class="text-muted-foreground">尖值电费：</span>
                <span>{{ money(bill.tip) }}元</span>
              </div>
              <div class="whitespace-nowrap">
                <span class="text-muted-foreground">峰值电费：</span>
                <span>{{ money(bill.peak) }}元</span>
              </div>
              <div class="whitespace-nowrap">
                <span class="text-muted-foreground">平值电费：</span>
                <span>{{ money(bill.flat) }}元</span>
              </div>
              <div class="whitespace-nowrap">
                <span class="text-muted-foreground">谷值电费：</span>
                <span>{{ money(bill.valley) }}元</span>
              </div>
              <div class="min-w-0 truncate">
                <span class="text-muted-foreground">客户确认人：</span>
                <span>{{ bill.confirmer }}</span>
              </div>
              <div class="whitespace-nowrap">
                <span class="text-muted-foreground">确认时间：</span>
                <span>{{ bill.confirmTime }}</span>
              </div>
            </div>

            <div class="mt-1 flex flex-wrap items-baseline justify-end gap-x-1.5">
              <span class="text-muted-foreground text-sm">实缴电费：</span>
              <span class="text-xl font-semibold text-foreground">
                {{ money(bill.total) }}
              </span>
              <span class="text-muted-foreground text-xs">元</span>
            </div>
          </div>

          <div class="mx-4 mt-2 border-t border-border"></div>

          <div
            class="mt-3 flex min-h-10 items-center justify-end gap-2 px-4 pb-3"
          >
            <Button
              class="icon-btn"
              shape="circle"
              title="查看账单"
              @click="openDetail(bill)"
            >
              <Eye class="size-4" />
            </Button>
            <Button
              class="icon-btn"
              shape="circle"
              title="下载账单"
              @click="downloadBill(bill)"
            >
              <Download class="size-4" />
            </Button>
            <Button
              class="icon-btn icon-btn-danger"
              shape="circle"
              title="删除账单"
              @click="handleDelete(bill)"
            >
              <Trash2 class="size-4" />
            </Button>
            <Button
              v-if="bill.status === '待确认'"
              class="remind-btn rounded-full px-4"
              type="primary"
              @click="handleRemind(bill)"
            >
              提醒客户确认
            </Button>
          </div>
        </div>
      </div>

      <div
        v-else
        class="flex min-h-[280px] items-center justify-center rounded-lg border border-dashed border-border bg-card"
      >
        <Empty description="暂无电费账单">
          <Button type="primary" @click="handleResetFilters">重置筛选</Button>
        </Empty>
      </div>

      <div
        class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <span class="text-sm text-foreground">{{ totalText }}</span>
        <div class="flex items-center justify-between gap-2 sm:justify-end">
          <Pagination
            v-model:current="currentPage"
            :page-size="pageSize"
            :show-size-changer="false"
            :total="filteredBills.length"
          />
          <Select
            v-model:value="pageSize"
            class="w-[104px]"
            :options="pageSizeOptions"
          />
        </div>
      </div>
    </div>

    <Modal
      v-model:open="detailOpen"
      :footer="null"
      :title="detailTitle"
      :width="720"
    >
      <template v-if="currentBill">
        <Descriptions :column="2" bordered size="small">
          <Descriptions.Item label="电站" :span="2">
            {{ currentBill.station }}
          </Descriptions.Item>
          <Descriptions.Item label="结算组织" :span="2">
            {{ currentBill.organization }}
          </Descriptions.Item>
          <Descriptions.Item label="月份">
            {{ formatMonth(currentBill.month) }}
          </Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag :color="statusColor(currentBill.status)">
              {{ currentBill.status }}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="尖值电费">
            {{ money(currentBill.tip) }} 元
          </Descriptions.Item>
          <Descriptions.Item label="峰值电费">
            {{ money(currentBill.peak) }} 元
          </Descriptions.Item>
          <Descriptions.Item label="平值电费">
            {{ money(currentBill.flat) }} 元
          </Descriptions.Item>
          <Descriptions.Item label="谷值电费">
            {{ money(currentBill.valley) }} 元
          </Descriptions.Item>
          <Descriptions.Item label="客户确认人">
            {{ currentBill.confirmer || '-' }}
          </Descriptions.Item>
          <Descriptions.Item label="确认时间">
            {{ currentBill.confirmTime || '-' }}
          </Descriptions.Item>
          <Descriptions.Item label="合同约定超时">
            {{ currentBill.timeout }}
          </Descriptions.Item>
          <Descriptions.Item label="实缴电费">
            <span class="font-semibold">{{ money(currentBill.total) }} 元</span>
          </Descriptions.Item>
        </Descriptions>
      </template>

      <div class="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button @click="detailOpen = false">关闭</Button>
        <Button
          v-if="currentBill?.status === '待确认'"
          type="primary"
          @click="handleRemind(currentBill)"
        >
          提醒客户确认
        </Button>
      </div>
    </Modal>

    <Modal
      v-model:open="generateOpen"
      :confirm-loading="generating"
      :width="560"
      cancel-text="取消"
      ok-text="生成"
      title="生成电费账单"
      @ok="handleGenerateSubmit"
    >
      <Form
        ref="generateFormRef"
        :label-col="{ span: 5 }"
        :model="generateForm"
        :rules="generateRules"
        :wrapper-col="{ span: 18 }"
        class="pt-3"
      >
        <Form.Item label="结算组织" name="organization">
          <Select
            v-model:value="generateForm.organization"
            :options="organizationOptions"
            placeholder="请选择结算组织"
          />
        </Form.Item>
        <Form.Item label="电站" name="station">
          <Select
            v-model:value="generateForm.station"
            :options="generateStationOptions"
            placeholder="请选择电站"
          />
        </Form.Item>
        <Form.Item label="月份" name="month">
          <DatePicker
            v-model:value="generateForm.month"
            class="w-full"
            picker="month"
            placeholder="请选择月份"
          />
        </Form.Item>
      </Form>
    </Modal>
    <div ref="pdfDocRef" class="billing-pdf-host">
      <BillDocument v-if="pdfBill" :bill="pdfBill" />
    </div>
  </Page>
</template>

<style scoped>
.filter-item {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.filter-label {
  flex: none;
  font-size: 14px;
  color: hsl(var(--foreground));
  white-space: nowrap;
}

.filter-select {
  width: 184px;
}

.filter-range {
  width: 320px;
}

.refresh-btn {
  color: hsl(var(--muted-foreground));
}

.billing-card {
  min-height: 252px;
  transition: box-shadow 0.2s ease;
}

.billing-card:hover {
  box-shadow: 0 4px 16px rgb(0 0 0 / 6%);
}

.status-ribbon {
  position: absolute;
  top: 18px;
  right: -38px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 150px;
  height: 24px;
  font-size: 13px;
  font-weight: 500;
  color: #fff;
  letter-spacing: 1px;
  pointer-events: none;
  transform: rotate(45deg);
}

.status-ribbon.is-pending {
  background: #ffc53d;
}

.status-ribbon.is-confirmed {
  background: #52c41a;
}

.status-ribbon.is-rejected {
  background: #ff4d4f;
}

.icon-btn {
  width: 32px;
  height: 32px;
  color: hsl(var(--muted-foreground));
  border-color: hsl(var(--border));
  border-style: dashed;
  box-shadow: none;
}

.icon-btn:hover {
  color: hsl(var(--primary)) !important;
  border-color: hsl(var(--primary)) !important;
}

.icon-btn-danger:hover {
  color: hsl(0 84% 60%) !important;
  border-color: hsl(0 84% 60%) !important;
}

.remind-btn {
  height: 32px;
  font-size: 14px;
}

@media (max-width: 639px) {
  .filter-item {
    width: 100%;
  }

  .filter-select,
  .filter-range {
    flex: 1 1 auto;
    width: auto;
    min-width: 0;
  }
}

.billing-pdf-host {
  position: fixed;
  top: 0;
  left: -10000px;
  z-index: -1;
  width: 794px;
  pointer-events: none;
  background: #fff;
}</style>
