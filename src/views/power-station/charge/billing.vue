<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';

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

import type { Bill, Option } from './api';

import {
  buildBillQuery,
  deleteBill,
  generateBillForSite,
  getBillPdfBlob,
  loadOrganizations,
  loadSites,
  pushBill,
  queryAllBills,
  queryBillPage,
  reSignBill,
  saveBillPdf,
  systemConfirmBill,
} from './api';
import BillDocument from './bill-document.vue';
import {
  downloadElementAsPdf,
  downloadPdfBlobsAsZip,
  elementToPdfBlob,
  safeFilename,
} from './energy-pdf';

defineOptions({ name: 'ChargeBilling' });

const router = useRouter();

interface Filters {
  months: any;
  organization?: string;
  station?: string;
  status: string;
  timeout: string;
}

const PAGE_SIZE = 9;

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

const organizations = ref<Option[]>([]);
const sites = ref<Option[]>([]);
const bills = ref<Bill[]>([]);
const total = ref(0);
const loading = ref(false);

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

const organizationOptions = computed(() => organizations.value);
const stationFilterOptions = computed(() => sites.value);
const generateStationOptions = computed(() => sites.value);
const defaultOrganization = computed(
  () => organizations.value[0]?.label ?? '',
);

const totalText = computed(() => {
  if (total.value === 0) {
    return '共 0 条';
  }
  const start = (currentPage.value - 1) * pageSize.value + 1;
  const end = Math.min(currentPage.value * pageSize.value, total.value);
  return `第 ${start}-${end} 条/总共 ${total.value} 条`;
});

const detailTitle = computed(() =>
  currentBill.value
    ? `${currentBill.value.station} - 电费账单`
    : '电费账单详情',
);

function currentOrganizationLabel() {
  return (
    organizations.value.find((item) => item.value === filters.organization)
      ?.label ?? defaultOrganization.value
  );
}

function billQuery(current = currentPage.value, size = pageSize.value) {
  return buildBillQuery(
    {
      months: filters.months,
      organization: filters.organization,
      site: filters.station,
      status: filters.status,
      timeout: filters.timeout,
    },
    current,
    size,
  );
}

async function loadBills() {
  loading.value = true;
  try {
    const result = await queryBillPage(billQuery(), currentOrganizationLabel());
    bills.value = result.items;
    total.value = result.total;
  } finally {
    loading.value = false;
  }
}

function resetAndLoad() {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    loadBills();
  }
}

watch(
  () => [
    filters.organization,
    filters.station,
    filters.months,
    filters.status,
    filters.timeout,
  ],
  resetAndLoad,
  { deep: true },
);

watch(currentPage, () => {
  loadBills();
});

watch(pageSize, () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    loadBills();
  }
});

onMounted(async () => {
  const [organizationList, siteList] = await Promise.all([
    loadOrganizations().catch(() => []),
    loadSites().catch(() => []),
  ]);
  organizations.value = organizationList;
  sites.value = siteList;
  generateForm.organization = organizationList[0]?.value;
  await loadBills();
});

function formatMonth(month: string) {
  if (!month) return '-';
  const [year, monthPart] = month.split('-');
  return `${year}年${monthPart}月`;
}

function money(value: number) {
  return Number(value || 0).toFixed(2);
}

function ribbonClass(status: string) {
  if (status === '已确认') return 'is-confirmed';
  if (status === '已驳回') return 'is-rejected';
  return 'is-pending';
}

function statusColor(status: string) {
  if (status === '已确认') return 'green';
  if (status === '已驳回') return 'red';
  return 'orange';
}

async function handleRefresh() {
  await loadBills();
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
    onOk: async () => {
      await pushBill(bill.id);
      message.success(`已向【${bill.station}】发送账单确认提醒`);
      await loadBills();
    },
    title: '提醒客户确认',
  });
}

function openDetail(bill: Bill) {
  currentBill.value = bill;
  sessionStorage.setItem('bill-detail-record', JSON.stringify(bill));
  detailOpen.value = true;
}

function openDetailPage(bill: Bill) {
  sessionStorage.setItem('bill-detail-record', JSON.stringify(bill));
  router.push({ name: 'ChargeBillingDetail', params: { id: bill.id } });
}

function handleDelete(bill: Bill) {
  Modal.confirm({
    cancelText: '取消',
    content: `确认删除【${bill.station}】${formatMonth(bill.month)} 的电费账单吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    onOk: async () => {
      await deleteBill(bill.id);
      message.success('删除成功');
      await loadBills();
    },
    title: '删除确认',
  });
}

function handleReSign(bill: Bill | null) {
  if (!bill) return;
  Modal.confirm({
    cancelText: '取消',
    content: `确定对【${bill.station}】${formatMonth(bill.month)} 的电费账单重新发起客户签字吗？`,
    okText: '重新签',
    onOk: async () => {
      await reSignBill(bill);
      message.success('已重新发起签字');
      await loadBills();
    },
    title: '账单重签',
  });
}

function handleSystemConfirm(bill: Bill | null) {
  if (!bill) return;
  Modal.confirm({
    cancelText: '取消',
    content: `合同约定 7 日确认已超时，确定由系统确认【${bill.station}】${formatMonth(bill.month)} 的电费账单吗？`,
    okText: '系统确认',
    onOk: async () => {
      await systemConfirmBill(bill);
      message.success('系统确认成功');
      detailOpen.value = false;
      await loadBills();
    },
    title: '系统确认账单',
  });
}

async function downloadBill(bill: Bill) {
  if (pdfGenerating.value) {
    return;
  }
  pdfGenerating.value = true;
  const filename = safeFilename(`${bill.station}-${bill.month}-节能电费账单.pdf`);
  try {
    await saveBillPdf(bill.id, filename);
    message.success('PDF 已开始下载');
  } catch {
    // 接口不可用时退回本地文档渲染
    pdfBill.value = bill;
    try {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 30));
      if (!pdfDocRef.value) {
        throw new Error('document not ready');
      }
      await downloadElementAsPdf(pdfDocRef.value, filename);
      message.success('PDF 已开始下载');
    } catch {
      message.error('PDF 下载失败');
    }
  } finally {
    pdfBill.value = null;
    pdfGenerating.value = false;
  }
}

async function handleDownloadAll() {
  if (pdfGenerating.value) {
    return;
  }
  pdfGenerating.value = true;
  try {
    message.loading({
      content: '正在获取电费账单...',
      duration: 0,
      key: 'billing-zip',
    });
    const result = await queryAllBills(
      billQuery(1, 9999),
      currentOrganizationLabel(),
    );
    const items: Array<{ blob: Blob; filename: string }> = [];
    for (const [index, bill] of result.items.entries()) {
      try {
        const blob = await getBillPdfBlob(bill.id);
        items.push({
          blob,
          filename: safeFilename(
            `${bill.station}-${bill.month}-节能电费账单-${index + 1}.pdf`,
          ),
        });
      } catch {
        // 单条失败不阻断其它账单
      }
    }
    if (items.length > 0) {
      await downloadPdfBlobsAsZip(
        items,
        `节能电费账单-${dayjs().format('YYYYMMDDHHmm')}.zip`,
      );
      message.success({
        content: `已下载 ${items.length} 份电费账单`,
        key: 'billing-zip',
      });
      return;
    }
    await downloadAllFromDocument();
  } catch {
    message.error({ content: '一键下载失败', key: 'billing-zip' });
  } finally {
    pdfBill.value = null;
    pdfGenerating.value = false;
  }
}

/** 接口不可用时按当前页文档渲染兜底 */
async function downloadAllFromDocument() {
  const items: Array<{ blob: Blob; filename: string }> = [];
  for (const [index, bill] of bills.value.entries()) {
    pdfBill.value = bill;
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 30));
    if (!pdfDocRef.value) continue;
    items.push({
      blob: await elementToPdfBlob(pdfDocRef.value),
      filename: safeFilename(
        `${bill.station}-${bill.month}-节能电费账单-${index + 1}.pdf`,
      ),
    });
  }
  if (items.length === 0) {
    throw new Error('no bill to download');
  }
  await downloadPdfBlobsAsZip(
    items,
    `节能电费账单-${dayjs().format('YYYYMMDDHHmm')}.zip`,
  );
  message.success({
    content: `已下载 ${items.length} 份电费账单`,
    key: 'billing-zip',
  });
}

function openGenerate() {
  generateForm.organization = filters.organization ?? organizations.value[0]?.value;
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

  const station = generateForm.station;
  const month = generateForm.month as Dayjs | null;
  if (!station || !month) return;

  const monthValue = month.format('YYYY-MM');
  generating.value = true;
  try {
    const { ok, energy } = await generateBillForSite(station, monthValue);
    if (!ok) {
      message.warning(
        energy?.energyId
          ? '该电站该月份的用电量确认单尚未核对，无法生成账单'
          : '该电站该月份尚未生成用电量确认单，无法生成账单',
      );
      return;
    }
    generateOpen.value = false;
    filters.status = '全部';
    filters.organization = undefined;
    filters.station = undefined;
    filters.months = null;
    filters.timeout = '全部';
    currentPage.value = 1;
    await loadBills();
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
            show-search
            option-filter-prop="label"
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
        v-if="bills.length > 0"
        class="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3"
      >
        <div
          v-for="bill in bills"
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
                <span>{{ bill.confirmer || '-' }}</span>
              </div>
              <div class="whitespace-nowrap">
                <span class="text-muted-foreground">确认时间：</span>
                <span>{{ bill.confirmTime || '-' }}</span>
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
            <Button
              v-else-if="bill.status === '已驳回'"
              class="remind-btn rounded-full px-4"
              type="primary"
              @click="handleReSign(bill)"
            >
              重新签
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
            :total="total"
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
            {{ currentBill.organization || '-' }}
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
          <Descriptions.Item
            v-if="currentBill.rejectReason"
            label="驳回理由"
            :span="2"
          >
            {{ currentBill.rejectReason }}
          </Descriptions.Item>
        </Descriptions>
      </template>

      <div class="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button @click="detailOpen = false">关闭</Button>
        <Button v-if="currentBill" @click="openDetailPage(currentBill)">
          查看详情
        </Button>
        <Button
          v-if="
            currentBill?.status === '待确认' && currentBill?.timeout === '是'
          "
          @click="handleSystemConfirm(currentBill)"
        >
          系统确认
        </Button>
        <Button
          v-if="currentBill?.status === '已驳回'"
          @click="handleReSign(currentBill)"
        >
          重新签
        </Button>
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
            show-search
            option-filter-prop="label"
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
}
</style>
