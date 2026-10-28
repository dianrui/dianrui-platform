<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, reactive, ref } from 'vue';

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

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'ChargeAging' });

type InvoiceStatus = '已开票' | '未开票';
type PaymentStatus = '已缴清' | '未缴清' | '未缴费';

interface AgingRow {
  /** 逾期天数，源站证据中尚未更新，均为 0 天 */
  agingDays: number;
  id: number;
  invoiceStatus: InvoiceStatus;
  invoiceTime: string;
  lastUpdate: string;
  month: string;
  /** 半月的日期值，仅用于月份范围筛选（共享筛选栏按日期比较） */
  monthDate: string;
  organization: string;
  paid: string;
  paymentStatus: PaymentStatus;
  pending: string;
  receivable: string;
  station: string;
}

interface AgingSeed {
  invoiceStatus: InvoiceStatus;
  invoiceTime?: string;
  lastUpdate: string;
  month: string;
  paid: number;
  paymentStatus: PaymentStatus;
  receivable: number;
  station: string;
}

const ORGANIZATION_MAIN = '山西广粤新能源有限公司';
const ORGANIZATION_BRANCH = '山西广粤新能源有限公司太原分公司';

const STATION_HELI = '山西和利科技印务有限责任公司';
const STATION_QINGZHONG = '清众数谷';
const STATION_TAIYUAN = '太原智造产业园';

const STATION_ORG: Record<string, string> = {
  [STATION_QINGZHONG]: ORGANIZATION_MAIN,
  [STATION_HELI]: ORGANIZATION_MAIN,
  [STATION_TAIYUAN]: ORGANIZATION_BRANCH,
};

/** 线上第一页 10 条，电站、月份、金额、更新时间逐条按证据复刻 */
const EVIDENCE_SEEDS: AgingSeed[] = [
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-10-12 15:37:25',
    month: '2026-09',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 4860.65,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-10-08 10:29:55',
    month: '2026-09',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 9411.57,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-09-01 17:52:21',
    month: '2026-08',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 5917.64,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-09-01 17:45:57',
    month: '2026-08',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 20814.82,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-08-04 11:35:34',
    month: '2026-07',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 6873.54,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-08-03 10:30:16',
    month: '2026-07',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 24909.37,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-07-02 10:14:19',
    month: '2026-06',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 18399.07,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-07-01 17:20:02',
    month: '2026-06',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 6974.63,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-06-02 17:16:41',
    month: '2026-05',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 12417.43,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-06-02 15:19:19',
    month: '2026-05',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 5407.36,
    station: STATION_QINGZHONG,
  },
];

/** 第 11-27 条：2026-04 至 2025-08 的历史账单，覆盖已缴清/未缴清/已开票等状态 */
const HISTORY_SEEDS: AgingSeed[] = [
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-05-06 09:41:22',
    month: '2026-04',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 5620.18,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-05-08 10:12:40',
    lastUpdate: '2026-05-20 16:08:33',
    month: '2026-04',
    paid: 16354.27,
    paymentStatus: '已缴清',
    receivable: 16354.27,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-04-07 09:33:12',
    lastUpdate: '2026-04-18 14:26:05',
    month: '2026-03',
    paid: 3000,
    paymentStatus: '未缴清',
    receivable: 6402.85,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-04-09 11:05:47',
    lastUpdate: '2026-04-22 10:15:38',
    month: '2026-03',
    paid: 19820.55,
    paymentStatus: '已缴清',
    receivable: 19820.55,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-03-06 15:22:19',
    lastUpdate: '2026-03-19 09:47:51',
    month: '2026-02',
    paid: 5128.44,
    paymentStatus: '已缴清',
    receivable: 5128.44,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-03-03 17:31:26',
    month: '2026-02',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 14763.29,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-02-05 10:48:03',
    lastUpdate: '2026-02-24 11:19:44',
    month: '2026-01',
    paid: 2000,
    paymentStatus: '未缴清',
    receivable: 4860.72,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-02-06 09:56:31',
    lastUpdate: '2026-02-27 15:04:09',
    month: '2026-01',
    paid: 21455.6,
    paymentStatus: '已缴清',
    receivable: 21455.6,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2026-01-07 16:12:58',
    lastUpdate: '2026-01-16 10:22:37',
    month: '2025-12',
    paid: 4021.37,
    paymentStatus: '已缴清',
    receivable: 4021.37,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2026-01-05 14:37:12',
    month: '2025-12',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 23189.74,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2025-12-05 11:41:29',
    lastUpdate: '2025-12-18 16:53:44',
    month: '2025-11',
    paid: 5986.02,
    paymentStatus: '已缴清',
    receivable: 5986.02,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2025-12-08 09:27:15',
    lastUpdate: '2025-12-22 10:39:58',
    month: '2025-11',
    paid: 17640.36,
    paymentStatus: '已缴清',
    receivable: 17640.36,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2025-11-06 14:18:37',
    lastUpdate: '2025-11-21 09:58:20',
    month: '2025-10',
    paid: 1500,
    paymentStatus: '未缴清',
    receivable: 5612.9,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2025-11-07 10:44:02',
    lastUpdate: '2025-11-25 15:12:36',
    month: '2025-10',
    paid: 20376.18,
    paymentStatus: '已缴清',
    receivable: 20376.18,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2025-10-08 09:36:51',
    lastUpdate: '2025-10-20 11:07:19',
    month: '2025-09',
    paid: 4788.65,
    paymentStatus: '已缴清',
    receivable: 4788.65,
    station: STATION_QINGZHONG,
  },
  {
    invoiceStatus: '未开票',
    lastUpdate: '2025-10-09 16:48:30',
    month: '2025-09',
    paid: 0,
    paymentStatus: '未缴费',
    receivable: 16025.41,
    station: STATION_HELI,
  },
  {
    invoiceStatus: '已开票',
    invoiceTime: '2025-09-05 10:26:44',
    lastUpdate: '2025-09-17 13:52:28',
    month: '2025-08',
    paid: 4000,
    paymentStatus: '未缴清',
    receivable: 8246.37,
    station: STATION_TAIYUAN,
  },
];

function formatAmount(value: number) {
  if (value === 0) return '0';
  return (Math.round(value * 100) / 100).toFixed(2);
}

/** 账龄按“未结清账单自统计月份月末起的天数”计算，已缴清为 0 天；证据中尚未更新，均为 0 天 */
function agingDaysFor(row: AgingRow) {
  if (row.paymentStatus === '已缴清') return 0;
  const billDate = dayjs(`${row.month}-01`).endOf('month').startOf('day');
  return Math.max(dayjs().startOf('day').diff(billDate, 'day'), 0);
}

/**
 * 共享筛选栏的月份范围是按日期比较的，且范围端点会保留「当天日号」。
 * 这里把统计月份映射成「当月同日 12:00」，让单月与跨月筛选都能稳定命中。
 */
function monthAnchor(month: string) {
  const monthStart = dayjs(`${month}-01`);
  const day = Math.min(dayjs().date(), monthStart.daysInMonth());
  return monthStart.date(day).hour(12).minute(0).second(0).format('YYYY-MM-DD HH:mm:ss');
}

function createRows(): AgingRow[] {
  return [...EVIDENCE_SEEDS, ...HISTORY_SEEDS].map((seed, index) => ({
    agingDays: 0,
    id: index + 1,
    invoiceStatus: seed.invoiceStatus,
    invoiceTime: seed.invoiceStatus === '已开票' ? (seed.invoiceTime ?? '-') : '-',
    lastUpdate: seed.lastUpdate,
    month: seed.month,
    monthDate: monthAnchor(seed.month),
    organization: STATION_ORG[seed.station] ?? ORGANIZATION_MAIN,
    paid: formatAmount(seed.paid),
    paymentStatus: seed.paymentStatus,
    pending: formatAmount(seed.receivable - seed.paid),
    receivable: formatAmount(seed.receivable),
    station: seed.station,
  }));
}

const rows = ref<AgingRow[]>(createRows());

const organizationOptions = Array.from(
  new Set(rows.value.map((row) => row.organization)),
).map((name) => ({ label: name, value: name }));

const stationOptions = Array.from(
  new Set(rows.value.map((row) => row.station)),
).map((name) => ({ label: name, value: name }));

const statusOptions = [
  { label: '全部', value: '' },
  { label: '已缴清', value: '已缴清' },
  { label: '未缴费', value: '未缴费' },
  { label: '未缴清', value: '未缴清' },
];

const filters: FilterField[] = [
  {
    fieldName: 'organization',
    key: 'organization',
    label: '结算组织',
    options: organizationOptions,
    placeholder: '请选择结算组织',
    type: 'select',
  },
  {
    fieldName: 'station',
    key: 'station',
    label: '电站',
    options: stationOptions,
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
];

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
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 168,
);

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  pageSize: 10,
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
    invoiceStatus: batch ? '已开票' : targetRows[0]?.invoiceStatus ?? '未开票',
    invoiceTime: batch ? undefined : targetRows[0]?.invoiceTime && targetRows[0].invoiceTime !== '-' ? targetRows[0].invoiceTime : undefined,
    paid: batch ? '0' : targetRows[0]?.paid ?? '0',
    receivable: batch ? '-' : targetRows[0]?.receivable ?? '-',
    station: batch
      ? targetRows.map((row) => row.station).join(',')
      : targetRows[0]?.station ?? '',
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

function submitUpdate() {
  updateFormRef.value
    ?.validate()
    .then(() => {
      const paid = Number(updateForm.paid || 0);
      const ids = new Set(updateRows.value.map((row) => row.id));
      const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
      rows.value = rows.value.map((row) => {
        if (!ids.has(row.id)) {
          return row;
        }
        const receivable = Number(row.receivable || 0);
        const pending = Math.max(receivable - paid, 0);
        const next: AgingRow = {
          ...row,
          agingDays: pending <= 0 ? 0 : row.agingDays,
          invoiceStatus: updateForm.invoiceStatus,
          invoiceTime: updateForm.invoiceTime ?? '',
          lastUpdate: now,
          paid: paid.toFixed(2),
          paymentStatus:
            pending <= 0
              ? '已缴清'
              : paid > 0
                ? '未缴清'
                : '未缴费',
          pending: pending.toFixed(2),
          receivable: row.receivable,
        };
        next.agingDays = agingDaysFor(next);
        return next;
      });
      updateOpen.value = false;
      message.success(
        updateRows.value.length > 1
          ? `已更新 ${updateRows.value.length} 条账龄记录`
          : '账龄记录更新成功',
      );
    })
    .catch(() => {});
}

function handleRowAction(key: string, row: AgingRow) {
  if (key !== 'update') return;
  openUpdateModal([row], false);
}

function handleRefresh() {
  rows.value = createRows();
  message.success('刷新成功');
}

function exportCsv() {
  const header = [
    '结算组织',
    '电站名称',
    '统计月份',
    '缴费状态',
    '开票状态',
    '应收账款（元）',
    '已缴账款（元）',
    '待缴金额（元）',
    '账龄',
    '最后一次更新时间',
    '开票时间',
  ];

  const body = rows.value.map((row) => [
    row.organization,
    row.station,
    row.month,
    row.paymentStatus,
    row.invoiceStatus,
    row.receivable,
    row.paid,
    row.pending,
    `${row.agingDays}天`,
    row.lastUpdate,
    row.invoiceTime,
  ]);

  const csv = [header, ...body]
    .map((cells) =>
      cells
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `账龄统计-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条账龄数据`);
}

function handleIconAction(key: string) {
  if (key === 'export') {
    exportCsv();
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
    <ListPageView
      :config="config"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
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
