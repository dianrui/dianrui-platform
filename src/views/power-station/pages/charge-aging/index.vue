<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type { AgingQuery, AgingRow } from './api';

import { computed, onMounted, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Radio,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ServerListPage from './server-list-page.vue';
import {
  batchUpdateAging,
  exportAgingExcel,
  queryAgingPage,
  querySettlementOrganizations,
  querySiteOptions,
  toInvoiceState,
  toNumber,
  updateAging,
} from './api';

defineOptions({ name: 'ChargeAging' });

type InvoiceStatus = '已开票' | '未开票';

const loading = ref(false);
const rows = ref<AgingRow[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
/** 筛选条件（FilterBar 的 v-model），查询时转成接口参数 */
const filterModel = ref<Record<string, any>>({});

const organizationOptions = ref<Array<{ label: string; value: string }>>([]);
const siteOptions = ref<Array<{ label: string; value: string }>>([]);

/** 缴费状态：值为原站枚举，直接作为 status 查询条件 */
const statusOptions = [
  { label: '全部', value: '' },
  { label: '已缴清', value: 'PaidUp' },
  { label: '未缴费', value: 'UnpaidFee' },
  { label: '未缴清', value: 'PartialPayment' },
];

const filters = computed<FilterField[]>(() => [
  {
    fieldName: 'organization',
    key: 'organization',
    label: '结算组织',
    options: organizationOptions.value,
    placeholder: '请选择结算组织',
    type: 'select',
  },
  {
    fieldName: 'station',
    key: 'station',
    label: '电站',
    options: siteOptions.value,
    placeholder: '请选择电站',
    type: 'select',
  },
  {
    fieldName: 'monthDate',
    key: 'month',
    label: '月份',
    type: 'monthRange',
  },
  {
    fieldName: 'paymentStatus',
    key: 'status',
    label: '状态',
    options: statusOptions,
    placeholder: '全部',
    type: 'select',
  },
]);

/** 筛选条件 -> 接口查询参数（月份范围转 beginTime/endTime） */
function buildQuery(): AgingQuery {
  const query: AgingQuery = {
    current: page.value,
    pageSize: pageSize.value,
  };
  const { organization, station, status, monthDate } = filterModel.value;
  if (organization) query.settlementOrganizationUuid = String(organization);
  if (station) query.powerStationUuid = String(station);
  if (status) query.status = String(status);

  const [start, end] =
    Array.isArray(monthDate) && monthDate.length === 2 ? monthDate : [];
  if (start) query.beginTime = dayjs(start).startOf('month').format('YYYY-MM-DD');
  if (end) query.endTime = dayjs(end).endOf('month').format('YYYY-MM-DD');
  return query;
}

async function fetchRows(tips = false) {
  loading.value = true;
  try {
    const result = await queryAgingPage(buildQuery());
    rows.value = result.items;
    total.value = result.total;
    if (tips) message.success('刷新成功');
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  page.value = 1;
  fetchRows();
}

function handleReset() {
  page.value = 1;
  fetchRows();
}

function handlePageChange(nextPage: number, nextSize: number) {
  if (nextSize !== pageSize.value) {
    pageSize.value = nextSize;
    page.value = 1;
  } else {
    page.value = nextPage;
  }
  fetchRows();
}

onMounted(() => {
  fetchRows();
  querySettlementOrganizations()
    .then((options) => {
      organizationOptions.value = options;
    })
    .catch(() => {});
  querySiteOptions()
    .then((options) => {
      siteOptions.value = options;
    })
    .catch(() => {});
});

const rowActions: RowAction[] = [{ key: 'update', label: '更新' }];

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'organization',
    ellipsis: true,
    key: 'organization',
    title: '结算组织',
    width: 112,
  },
  {
    dataIndex: 'station',
    ellipsis: true,
    key: 'station',
    title: '电站名称',
    width: 146,
  },
  {
    dataIndex: 'month',
    key: 'month',
    title: '统计月份',
    width: 94,
  },
  {
    dataIndex: 'paymentStatus',
    key: 'paymentStatus',
    title: '缴费状态',
    width: 94,
  },
  {
    dataIndex: 'invoiceStatus',
    key: 'invoiceStatus',
    title: '开票状态',
    width: 94,
  },
  {
    dataIndex: 'receivable',
    ellipsis: true,
    key: 'receivable',
    title: '应收账款（元）',
    width: 96,
  },
  {
    dataIndex: 'paid',
    ellipsis: true,
    key: 'paid',
    title: '已缴账款（元）',
    width: 96,
  },
  {
    dataIndex: 'pending',
    ellipsis: true,
    key: 'pending',
    title: '待缴金额（元）',
    width: 96,
  },
  {
    customRender: ({ text }: any) => `${text}天`,
    dataIndex: 'agingDays',
    key: 'aging',
    title: '账龄',
    width: 82,
  },
  {
    dataIndex: 'lastUpdate',
    ellipsis: true,
    key: 'lastUpdate',
    title: '最后一次更新时间',
    width: 108,
  },
  {
    dataIndex: 'invoiceTime',
    ellipsis: true,
    key: 'invoiceTime',
    title: '开票时间',
    width: 106,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'paymentStatus', label: '缴费状态' },
  { key: 'invoiceStatus', label: '开票状态' },
  { key: 'receivable', label: '应收账款（元）' },
  { key: 'paid', label: '已缴账款（元）' },
  { key: 'pending', label: '待缴金额（元）' },
  { key: 'aging', label: '账龄' },
  { key: 'lastUpdate', label: '最后一次更新时间' },
  { key: 'invoiceTime', label: '开票时间' },
] as const;

const DEFAULT_VISIBLE_KEYS = OPTIONAL_COLUMNS.map((column) => column.key);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnsOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([]);

const columns = computed<TableColumnsType>(() => {
  const optionalKeys = new Set<string>(DEFAULT_VISIBLE_KEYS);
  return BASE_COLUMNS.filter(
    (column) =>
      !optionalKeys.has(String(column.key)) ||
      visibleKeys.value.includes(String(column.key)),
  );
});

/** 选择列（约 48px）与右侧固定的操作列（120px）为共享组件固定宽度 */
const scrollX = computed(
  () =>
    columns.value.reduce(
      (sum, column) => sum + (Number((column as any).width) || 100),
      0,
    ) + 168,
);

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters: filters.value,
  pageSize: pageSize.value,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  selectable: true,
  title: '账龄统计',
  toolbarActions: [{ key: 'batch-update', label: '批量更新' }],
}));

const updateOpen = ref(false);
const updateRows = ref<AgingRow[]>([]);
const updateFormRef = ref();
const updateForm = reactive({
  invoiceStatus: '未开票' as InvoiceStatus,
  invoiceTime: undefined as string | undefined,
  paid: '0',
  receivable: '-',
  station: '',
});

const updateRules: Record<string, any> = {
  paid: [{ message: '请输入已缴账款', required: true, trigger: 'blur' }],
};

function openUpdateModal(targetRows: AgingRow[], batch: boolean) {
  updateRows.value = targetRows;
  Object.assign(updateForm, {
    invoiceStatus: batch
      ? '已开票'
      : ((targetRows[0]?.invoiceStatus as InvoiceStatus) ?? '未开票'),
    invoiceTime:
      batch || !targetRows[0]?.invoiceTime || targetRows[0].invoiceTime === '-'
        ? undefined
        : targetRows[0].invoiceTime,
    paid: batch ? '0' : (targetRows[0]?.paid ?? '0'),
    receivable: batch ? '-' : (targetRows[0]?.receivable ?? '-'),
    station: batch
      ? targetRows.map((row) => row.station).join(',')
      : (targetRows[0]?.station ?? ''),
  });
  updateOpen.value = true;
  updateFormRef.value?.clearValidate?.();
}

function handleToolbarAction(key: string, selectedRows: AgingRow[]) {
  if (key !== 'batch-update') return;

  if (selectedRows.length === 0) {
    message.warning('请先选择需要更新的账龄记录');
    return;
  }

  openUpdateModal(selectedRows, true);
}

async function submitUpdate() {
  try {
    await updateFormRef.value?.validate();
  } catch {
    return;
  }

  const accountsPaid = toNumber(updateForm.paid);
  const invoiceState = toInvoiceState(updateForm.invoiceStatus);
  // 后端时间为 “yyyy-MM-dd HH:mm:ss”，只选到日时补 00:00:00
  const invoiceTime = updateForm.invoiceTime
    ? `${updateForm.invoiceTime} 00:00:00`
    : null;
  const batch = updateRows.value.length > 1;

  try {
    if (batch) {
      await batchUpdateAging(
        updateRows.value.map((row) => row.id),
        { accountsPaid, invoiceState, invoiceTime },
      );
    } else {
      const row = updateRows.value[0];
      if (!row) return;
      await updateAging(row, { accountsPaid, invoiceState, invoiceTime });
    }
    updateOpen.value = false;
    message.success(
      batch
        ? `已更新 ${updateRows.value.length} 条账龄记录`
        : '账龄记录更新成功',
    );
    // 更新成功后重新拉取，保持与后端一致
    await fetchRows();
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function handleRowAction(key: string, row: AgingRow) {
  if (key !== 'update') return;
  openUpdateModal([row], false);
}

function handleRefresh() {
  fetchRows(true);
}

async function exportExcel() {
  try {
    const filename = await exportAgingExcel(buildQuery());
    message.success(`已导出 ${filename}`);
  } catch (error: any) {
    message.error(error?.message ?? '导出失败');
  }
}

function handleIconAction(key: string) {
  if (key === 'export') {
    exportExcel();
    return;
  }

  if (key === 'settings') {
    draftKeys.value = [...visibleKeys.value];
    columnsOpen.value = true;
  }
}

function applyColumns() {
  if (draftKeys.value.length === 0) {
    message.warning('请至少保留一列账龄数据');
    return;
  }

  visibleKeys.value = draftKeys.value.map((key) => String(key));
  columnsOpen.value = false;
  message.success('列设置已更新');
}

function resetColumns() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
}
</script>

<template>
  <div class="aging-page">
    <ServerListPage
      v-model:filters="filterModel"
      v-model:page="page"
      v-model:size="pageSize"
      :config="config"
      :loading="loading"
      :total="total"
      @icon-action="handleIconAction"
      @page-change="handlePageChange"
      @refresh="handleRefresh"
      @reset="handleReset"
      @row-action="handleRowAction"
      @search="handleSearch"
      @toolbar-action="handleToolbarAction"
    />

    <Modal
      v-model:open="updateOpen"
      cancel-text="取消"
      ok-text="确认更新"
      :width="560"
      title="更新账龄"
      @ok="submitUpdate"
    >
      <Form
        ref="updateFormRef"
        :label-col="{ style: { width: '130px' } }"
        :model="updateForm"
        :rules="updateRules"
        layout="horizontal"
      >
        <FormItem label="电站">
          <Input :value="updateForm.station" disabled />
        </FormItem>
        <FormItem label="应收账款（元）">
          <Input :value="updateForm.receivable" disabled />
        </FormItem>
        <FormItem label="已缴账款（元）" name="paid">
          <Input v-model:value="updateForm.paid" placeholder="请输入">
            <template #suffix>元</template>
          </Input>
        </FormItem>
        <FormItem label="开票状态">
          <Radio.Group v-model:value="updateForm.invoiceStatus">
            <Radio value="未开票">未开票</Radio>
            <Radio value="已开票">已开票</Radio>
          </Radio.Group>
        </FormItem>
        <FormItem label="开票时间">
          <DatePicker
            v-model:value="updateForm.invoiceTime"
            class="w-full"
            value-format="YYYY-MM-DD"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="columnsOpen"
      cancel-text="取消"
      ok-text="确定"
      :width="420"
      title="列设置"
      @ok="applyColumns"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，结算组织、电站名称、统计月份与操作为固定列。
      </p>
      <Checkbox.Group v-model:value="draftKeys">
        <div class="flex flex-col gap-3">
          <Checkbox
            v-for="item in OPTIONAL_COLUMNS"
            :key="item.key"
            :value="item.key"
          >
            {{ item.label }}
          </Checkbox>
        </div>
      </Checkbox.Group>

      <template #footer>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <Button class="!px-0" type="link" @click="resetColumns">
            恢复默认
          </Button>
          <div class="flex items-center gap-2">
            <Button @click="columnsOpen = false">取消</Button>
            <Button type="primary" @click="applyColumns">确定</Button>
          </div>
        </div>
      </template>
    </Modal>
  </div>
</template>

<style scoped>
.aging-page {
  min-width: 0;
}

/* 筛选区：宽屏按源站排成一行（结算组织 / 电站 / 月份 / 状态） */
@media (min-width: 1280px) {
  .aging-page :deep(.ant-form .filter-grid) {
    grid-template-columns: 1.4fr 1.1fr 1.4fr 1.2fr;
  }
}

/* 表头浅蓝底、单元格细边框，与源站一致（用 .ant-table 前缀提高权重，覆盖 small 尺寸的 8px 内边距） */
.aging-page :deep(.ant-table .ant-table-thead > tr > th) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  background: #d7e8ff;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.aging-page :deep(.ant-table .ant-table-thead > tr > th:last-child) {
  border-right: 0;
}

.aging-page :deep(.ant-table .ant-table-thead > tr > th::before) {
  display: none;
}

.aging-page :deep(.ant-table .ant-table-tbody > tr > td) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
  border-right: 1px solid #f0f0f0;
}

.aging-page :deep(.ant-table .ant-table-tbody > tr > td:last-child) {
  border-right: 0;
}

.aging-page :deep(.ant-table) {
  font-size: 14px;
}

.aging-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.aging-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

/* 批量更新弹窗中的已选记录列表 */
.batch-list {
  display: flex;
  flex-direction: column;
  max-height: 168px;
  padding: 8px 12px;
  overflow-y: auto;
  font-size: 13px;
  border-radius: 8px;
}

.batch-item {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 4px 0;
}

@media (max-width: 640px) {
  /* 源站移动端为「标签在左、控件在右」：放开被样式覆盖成整行的标签列 */
  .aging-page :deep(.ant-form-item-label) {
    flex: 0 0 auto;
  }

  .aging-page :deep(.ant-form-item-control) {
    min-width: 0;
  }

  .aging-page :deep(.ant-form .ant-form-item) {
    margin-bottom: 0;
  }

  /* 源站移动端保留每页条数选择，覆盖 Ant Design 的窄屏隐藏规则 */
  .aging-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .aging-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>
