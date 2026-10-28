<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, h, reactive, ref } from 'vue';

import { Grip, RotateCw, Settings } from '@vben/icons';

import {
  Button,
  Checkbox,
  DatePicker,
  Descriptions,
  Drawer,
  Form,
  InputNumber,
  Modal,
  Pagination,
  Popover,
  Select,
  Table,
  Tag,
  Tooltip,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';
import { BILLS_BY_STATION, STATION_NAMES } from './stations';

defineOptions({ name: 'ChargeLiquidated' });

type PaymentStatus = '已缴清' | '未缴清' | '未缴费';
type YesNo = '是' | '否';

interface LiquidatedRow {
  /** 违约金（元） */
  amount: number;
  billName: string;
  /** 违约日利率，百分数（0.05 表示 0.05%/天） */
  dailyRate: number;
  days: number;
  id: number;
  isLiquidated: YesNo;
  organization: string;
  paymentStatus: PaymentStatus;
  /** 待缴金额（元） */
  pending: number;
  startDate: string;
  station: string;
}

interface SeedRow {
  billName: string;
  dailyRate: number;
  isLiquidated: YesNo;
  organization: string;
  paymentStatus: PaymentStatus;
  pending: number;
  startDate: string;
  station: string;
}

/** 违约金设置：按电站维护缴费期限与违约日利率 */
interface StationRule {
  dayRate: number;
  id: string;
  /** 缴费期限（天） */
  paymentPeriod: number;
  station: string;
}

const ORGANIZATION_MAIN = '山西广粤新能源有限公司';
const ORGANIZATION_TAIYUAN = '山西广粤新能源有限公司太原分公司';

const ORGANIZATIONS = [ORGANIZATION_MAIN, ORGANIZATION_TAIYUAN];

const organizationOptions = ORGANIZATIONS.map((value) => ({
  label: value,
  value,
}));

const STATION_HELI = '山西和利科技印务有限责任公司';
const STATION_QINGZHONG = '清众数谷';
const STATION_TAIYUAN = '太原智造产业园';
const STATION_JINYUAN = '晋源物流园';

const DEFAULT_PAYMENT_PERIOD = 100;
const DEFAULT_DAY_RATE = 0.05;

const AS_OF = dayjs();

function daysBetween(startDate: string, endDate = AS_OF) {
  if (!startDate) return 0;
  const diff = endDate
    .startOf('day')
    .diff(dayjs(startDate).startOf('day'), 'day');
  return diff > 0 ? diff : 0;
}

/** 违约金 = 待缴金额 × 违约日利率 ÷ 100 × 违约天数 */
function penalty(pending: number, dailyRate: number, days: number) {
  return Number(((pending * dailyRate * days) / 100).toFixed(2));
}

function formatMoney(value: number) {
  return Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatRate(value: number) {
  return `${Number(value).toFixed(2)}%`;
}

function moneyCell({ text }: any) {
  return formatMoney(Number(text));
}

function tag(text: string, color?: string) {
  return h(Tag, { color }, () => text);
}

const PAYMENT_COLOR: Record<PaymentStatus, string> = {
  已缴清: 'green',
  未缴清: 'orange',
  未缴费: 'red',
};

/**
 * 线上首屏为空表（暂无数据）。这里保留与源站字段一致的演示数据，
 * 便于验证筛选、查看/编辑、违约金设置与生成违约金等交互。
 */
const SEED_ROWS: SeedRow[] = [
  {
    billName: '2026年09月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 9411.57,
    startDate: '2026-10-16',
    station: STATION_HELI,
  },
  {
    billName: '2026年09月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 4860.65,
    startDate: '2026-10-16',
    station: STATION_QINGZHONG,
  },
  {
    billName: '2026年08月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 20814.82,
    startDate: '2026-09-16',
    station: STATION_HELI,
  },
  {
    billName: '2026年08月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 5917.64,
    startDate: '2026-09-16',
    station: STATION_QINGZHONG,
  },
  {
    billName: '2026年08月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_TAIYUAN,
    paymentStatus: '未缴清',
    pending: 12086.3,
    startDate: '2026-09-16',
    station: STATION_TAIYUAN,
  },
  {
    billName: '2026年06月电费账单',
    dailyRate: 0.03,
    isLiquidated: '是',
    organization: ORGANIZATION_TAIYUAN,
    paymentStatus: '已缴清',
    pending: 4860.65,
    startDate: '2026-07-16',
    station: STATION_JINYUAN,
  },
  {
    billName: '2026年05月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 6974.63,
    startDate: '2026-06-16',
    station: STATION_QINGZHONG,
  },
  {
    billName: '2026年10月电费账单',
    dailyRate: 0.05,
    isLiquidated: '否',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 5102.88,
    startDate: '',
    station: STATION_QINGZHONG,
  },
  {
    billName: '2026年10月电费账单',
    dailyRate: 0.05,
    isLiquidated: '否',
    organization: ORGANIZATION_TAIYUAN,
    paymentStatus: '未缴费',
    pending: 7930.15,
    startDate: '',
    station: STATION_JINYUAN,
  },
];

function createRows(): LiquidatedRow[] {
  return SEED_ROWS.map((item, index) => {
    const days = item.isLiquidated === '是' ? daysBetween(item.startDate) : 0;
    return {
      ...item,
      amount:
        item.isLiquidated === '是'
          ? penalty(item.pending, item.dailyRate, days)
          : 0,
      days,
      id: index + 1,
    };
  });
}

const rows = ref<LiquidatedRow[]>(createRows());

const filters: FilterField[] = [
  {
    key: 'organization',
    label: '结算组织',
    options: organizationOptions,
    placeholder: '请选择',
    type: 'select',
  },
  { key: 'billName', label: '账单名称', placeholder: '请输入' },
  {
    key: 'isLiquidated',
    label: '是否违约',
    options: [
      { label: '是', value: '是' },
      { label: '否', value: '否' },
    ],
    placeholder: '请选择',
    type: 'select',
  },
];

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'organization',
    ellipsis: true,
    key: 'organization',
    title: '结算组织',
    width: 190,
  },
  {
    dataIndex: 'station',
    ellipsis: true,
    key: 'station',
    title: '电站名称',
    width: 175,
  },
  {
    dataIndex: 'billName',
    ellipsis: true,
    key: 'billName',
    title: '账单名称',
    width: 150,
  },
  {
    customRender: moneyCell,
    dataIndex: 'pending',
    key: 'pending',
    title: '待缴金额(元)',
    width: 110,
  },
  {
    customRender: ({ text }: any) => text || '-',
    dataIndex: 'startDate',
    key: 'startDate',
    title: '违约开始日期',
    width: 110,
  },
  {
    dataIndex: 'days',
    key: 'days',
    title: '违约天数',
    width: 75,
  },
  {
    customRender: ({ text }: any) => formatRate(Number(text)),
    dataIndex: 'dailyRate',
    key: 'dailyRate',
    title: '违约日利率',
    width: 95,
  },
  {
    customRender: ({ text }: any) => tag(text, text === '是' ? 'red' : 'green'),
    dataIndex: 'isLiquidated',
    key: 'isLiquidated',
    title: '是否违约',
    width: 75,
  },
  {
    customRender: ({ text }: any) =>
      tag(text, PAYMENT_COLOR[text as PaymentStatus]),
    dataIndex: 'paymentStatus',
    key: 'paymentStatus',
    title: '缴费状态',
    width: 85,
  },
  {
    customRender: moneyCell,
    dataIndex: 'amount',
    key: 'amount',
    title: '违约金（元）',
    width: 110,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'pending', label: '待缴金额(元)' },
  { key: 'startDate', label: '违约开始日期' },
  { key: 'days', label: '违约天数' },
  { key: 'dailyRate', label: '违约日利率' },
  { key: 'isLiquidated', label: '是否违约' },
  { key: 'paymentStatus', label: '缴费状态' },
  { key: 'amount', label: '违约金（元）' },
] as const;

const DEFAULT_VISIBLE_KEYS = OPTIONAL_COLUMNS.map((column) => column.key);
const FIXED_COLUMN_KEYS = new Set(['organization', 'station', 'billName']);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed(() =>
  BASE_COLUMNS.filter(
    (column) =>
      FIXED_COLUMN_KEYS.has(String(column.key)) ||
      visibleKeys.value.includes(String(column.key)),
  ),
);

const scrollX = computed(
  () =>
    columns.value.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 128,
);

const rowActions: RowAction[] = [
  { key: 'view', label: '查看' },
  { key: 'edit', label: '编辑' },
];

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  title: '违约金管理',
  toolbarActions: [
    { key: 'setting', label: '违约金设置' },
    { key: 'generate', label: '生成违约金', type: 'primary' },
  ],
}));

/** 违约金设置：按电站维护缴费期限与违约日利率 */
const settingsOpen = ref(false);
const settingCurrent = ref(1);
const settingPageSize = ref(10);
const settingTableSize = ref<'middle' | 'small'>('small');
const editingId = ref<null | string>(null);
const editDraft = reactive<{ dayRate: any; paymentPeriod: any }>({
  dayRate: DEFAULT_DAY_RATE,
  paymentPeriod: DEFAULT_PAYMENT_PERIOD,
});

function createStationRules(): StationRule[] {
  return STATION_NAMES.map((station, index) => ({
    dayRate: DEFAULT_DAY_RATE,
    id: `rule-${index + 1}`,
    paymentPeriod: DEFAULT_PAYMENT_PERIOD,
    station,
  }));
}

const stationRules = ref<StationRule[]>(createStationRules());

const pagedRules = computed(() => {
  const start = (settingCurrent.value - 1) * settingPageSize.value;
  return stationRules.value.slice(start, start + settingPageSize.value);
});

const SETTING_COLUMNS: TableColumnsType = [
  { dataIndex: 'station', ellipsis: true, key: 'station', title: '电站' },
  {
    dataIndex: 'paymentPeriod',
    key: 'paymentPeriod',
    title: '缴费期限（天）',
    width: 130,
  },
  {
    dataIndex: 'dayRate',
    key: 'dayRate',
    title: '违约日利率（%）',
    width: 130,
  },
  { key: 'operation', title: '操作', width: 100 },
];

const visibleSettingKeys = ref<string[]>([
  'station',
  'paymentPeriod',
  'dayRate',
  'operation',
]);

const settingColumns = computed(() =>
  SETTING_COLUMNS.filter((column) =>
    visibleSettingKeys.value.includes(String(column.key)),
  ),
);

function openSettings() {
  settingsOpen.value = true;
  settingCurrent.value = 1;
  editingId.value = null;
}

function startEdit(rule: any) {
  editingId.value = rule.id;
  editDraft.paymentPeriod = rule.paymentPeriod;
  editDraft.dayRate = rule.dayRate;
}

function cancelEdit() {
  editingId.value = null;
}

function saveRule(rule: any) {
  const paymentPeriod = Number(editDraft.paymentPeriod);
  const dayRate = Number(editDraft.dayRate);
  if (!Number.isInteger(paymentPeriod) || paymentPeriod < 0) {
    message.warning('缴费期限需为不小于 0 的整数');
    return;
  }
  if (!(dayRate >= 0)) {
    message.warning('违约日利率不能小于 0');
    return;
  }
  stationRules.value = stationRules.value.map((item) =>
    item.id === rule.id ? { ...item, dayRate, paymentPeriod } : item,
  );
  editingId.value = null;
  message.success('保存成功！');
}

function refreshSettings() {
  stationRules.value = createStationRules();
  editingId.value = null;
}

function toggleSettingDensity() {
  settingTableSize.value =
    settingTableSize.value === 'small' ? 'middle' : 'small';
}

function resetSettingColumns() {
  visibleSettingKeys.value = [
    'station',
    'paymentPeriod',
    'dayRate',
    'operation',
  ];
}

function handleSettingPageChange(page: number) {
  settingCurrent.value = page;
  editingId.value = null;
}

function handleSettingSizeChange(_page: number, size: number) {
  settingPageSize.value = size;
  settingCurrent.value = 1;
  editingId.value = null;
}

function ruleForStation(station?: string) {
  return stationRules.value.find((rule) => rule.station === station);
}

/** 生成违约金 */
const generateOpen = ref(false);
const generateFormRef = ref<FormInstance>();
const generateForm = reactive<{
  billName: string | undefined;
  dayRate: any;
  startDate: any;
  station: string | undefined;
}>({
  billName: undefined,
  dayRate: DEFAULT_DAY_RATE,
  startDate: null,
  station: undefined,
});

const stationOptions = STATION_NAMES.map((name) => ({
  label: name,
  value: name,
}));

const stationBills = computed(() =>
  generateForm.station ? BILLS_BY_STATION[generateForm.station] ?? [] : [],
);

const billOptions = computed(() =>
  stationBills.value.map((bill) => ({
    label: bill.billName,
    value: bill.billName,
  })),
);

const selectedBill = computed(() =>
  stationBills.value.find((bill) => bill.billName === generateForm.billName),
);

const pendingText = computed(() =>
  selectedBill.value
    ? `${Number(selectedBill.value.pending).toFixed(2)}元`
    : '-',
);

const generateRules: Record<string, Rule[]> = {
  billName: [{ message: '请选择账单名称', required: true, trigger: 'change' }],
  dayRate: [{ message: '请输入违约日利率', required: true, trigger: 'blur' }],
  startDate: [{ message: '请选择违约开始日期', required: true, trigger: 'change' }],
};

function filterStation(input: string, option: any) {
  return String(option?.label ?? '').includes(input);
}

function openGenerate() {
  generateForm.station = undefined;
  generateForm.billName = undefined;
  generateForm.startDate = null;
  generateForm.dayRate = DEFAULT_DAY_RATE;
  generateOpen.value = true;
  generateFormRef.value?.clearValidate();
}

function handleStationChange(value: any) {
  const station = typeof value === 'string' ? value : undefined;
  generateForm.billName = undefined;
  generateForm.dayRate = ruleForStation(station)?.dayRate ?? DEFAULT_DAY_RATE;
}

async function submitGenerate() {
  try {
    await generateFormRef.value?.validate();
  } catch {
    return;
  }

  const station = generateForm.station;
  const bill = selectedBill.value;
  if (!station || !bill) return;

  const dayRate = Number(generateForm.dayRate);
  if (!(dayRate >= 0)) {
    message.warning('违约日利率不能小于 0');
    return;
  }

  const startDate = generateForm.startDate.format('YYYY-MM-DD');
  if (dayjs(startDate).startOf('day').isAfter(dayjs().startOf('day'))) {
    message.warning('违约开始日期不能晚于今天');
    return;
  }

  if (
    rows.value.some(
      (row) => row.station === station && row.billName === bill.billName,
    )
  ) {
    message.warning('该账单已生成违约金，请勿重复生成');
    return;
  }

  const days = daysBetween(startDate);
  const nextId = Math.max(0, ...rows.value.map((row) => row.id)) + 1;
  rows.value = [
    {
      amount: penalty(bill.pending, dayRate, days),
      billName: bill.billName,
      dailyRate: dayRate,
      days,
      id: nextId,
      isLiquidated: '是',
      organization: ORGANIZATION_MAIN,
      paymentStatus: '未缴费',
      pending: bill.pending,
      startDate,
      station,
    },
    ...rows.value,
  ];
  generateOpen.value = false;
  message.success('保存成功！');
}

/** 查看 */
const viewOpen = ref(false);
const viewing = ref<LiquidatedRow | null>(null);

function openView(row: LiquidatedRow) {
  viewing.value = row;
  viewOpen.value = true;
}

function editFromView() {
  if (!viewing.value) return;
  const target = viewing.value;
  viewOpen.value = false;
  openEdit(target);
}

/** 编辑 */
const editOpen = ref(false);
const editingRowId = ref<null | number>(null);
const editForm = reactive<{
  dailyRate: any;
  isLiquidated: YesNo;
  paymentStatus: PaymentStatus;
  startDate: any;
}>({
  dailyRate: DEFAULT_DAY_RATE,
  isLiquidated: '否',
  paymentStatus: '未缴费',
  startDate: null,
});

function openEdit(row: LiquidatedRow) {
  editingRowId.value = row.id;
  editForm.dailyRate = row.dailyRate;
  editForm.isLiquidated = row.isLiquidated;
  editForm.paymentStatus = row.paymentStatus;
  editForm.startDate = row.startDate ? dayjs(row.startDate) : null;
  editOpen.value = true;
}

function submitEdit() {
  const row = rows.value.find((item) => item.id === editingRowId.value);
  if (!row) return;

  if (editForm.isLiquidated === '是' && !editForm.startDate) {
    message.warning('请选择违约开始日期');
    return;
  }
  if (!(Number(editForm.dailyRate) > 0)) {
    message.warning('违约日利率必须大于 0');
    return;
  }

  const startDate =
    editForm.isLiquidated === '是' && editForm.startDate
      ? editForm.startDate.format('YYYY-MM-DD')
      : '';
  const days = editForm.isLiquidated === '是' ? daysBetween(startDate) : 0;
  const dailyRate = Number(editForm.dailyRate);
  const updated: LiquidatedRow = {
    ...row,
    amount:
      editForm.isLiquidated === '是'
        ? penalty(row.pending, dailyRate, days)
        : 0,
    dailyRate,
    days,
    isLiquidated: editForm.isLiquidated,
    paymentStatus: editForm.paymentStatus,
    startDate,
  };

  rows.value = rows.value.map((item) => (item.id === row.id ? updated : item));
  editOpen.value = false;
  message.success('违约金信息已更新');
}

function handleRowAction(key: string, row: LiquidatedRow) {
  if (key === 'view') {
    openView(row);
    return;
  }
  if (key === 'edit') {
    openEdit(row);
  }
}

function handleToolbarAction(key: string) {
  if (key === 'setting') {
    openSettings();
    return;
  }
  if (key === 'generate') {
    openGenerate();
  }
}

/** 导出 / 刷新 / 列设置 */
function handleIconAction(key: string) {
  if (key === 'export') {
    exportCsv();
    return;
  }
  if (key === 'settings') {
    draftKeys.value = [...visibleKeys.value];
    columnSettingOpen.value = true;
  }
}

function exportCsv() {
  if (rows.value.length === 0) {
    message.warning('暂无可导出的违约金数据');
    return;
  }
  const header = [
    '结算组织',
    '电站名称',
    '账单名称',
    '待缴金额(元)',
    '违约开始日期',
    '违约天数',
    '违约日利率',
    '是否违约',
    '缴费状态',
    '违约金（元）',
  ];
  const body = rows.value.map((row) => [
    row.organization,
    row.station,
    row.billName,
    formatMoney(row.pending),
    row.startDate || '-',
    row.days,
    formatRate(row.dailyRate),
    row.isLiquidated,
    row.paymentStatus,
    formatMoney(row.amount),
  ]);
  const csv = [header, ...body]
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `违约金管理-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条违约金数据`);
}

function handleRefresh() {
  rows.value = createRows();
  message.success('刷新成功');
}

const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([]);

function applyColumnSetting() {
  if (draftKeys.value.length === 0) {
    message.warning('请至少保留一列表格数据');
    return;
  }
  visibleKeys.value = draftKeys.value.map((key) => String(key));
  columnSettingOpen.value = false;
  message.success('列设置已更新');
}

function resetColumnSetting() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
}
</script>

<template>
  <div class="liquidated-page">
    <ListPageView
      :config="config"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
      @toolbar-action="handleToolbarAction"
    />

    <!-- 违约金设置：按电站维护缴费期限与违约日利率 -->
    <Drawer
      v-model:open="settingsOpen"
      :body-style="{ padding: '24px' }"
      :width="'min(800px, 100vw)'"
      placement="right"
      title="违约金设置"
    >
      <div class="mb-2 flex items-center justify-end gap-1">
        <Tooltip title="刷新">
          <Button type="text" @click="refreshSettings">
            <RotateCw class="size-4" />
          </Button>
        </Tooltip>
        <Tooltip title="密度">
          <Button type="text" @click="toggleSettingDensity">
            <Grip class="size-4" />
          </Button>
        </Tooltip>
        <Popover placement="bottomRight" trigger="click">
          <template #content>
            <div class="w-44">
              <div class="mb-2 flex items-center justify-between">
                <span class="text-sm font-medium">列展示</span>
                <Button
                  class="!px-0"
                  size="small"
                  type="link"
                  @click="resetSettingColumns"
                >
                  重置
                </Button>
              </div>
              <Checkbox.Group
                v-model:value="visibleSettingKeys"
                class="flex flex-col gap-2"
              >
                <Checkbox value="station">电站</Checkbox>
                <Checkbox value="paymentPeriod">缴费期限（天）</Checkbox>
                <Checkbox value="dayRate">违约日利率（%）</Checkbox>
                <Checkbox value="operation">操作</Checkbox>
              </Checkbox.Group>
            </div>
          </template>
          <Button title="列设置" type="text">
            <Settings class="size-4" />
          </Button>
        </Popover>
      </div>

      <Table
        :columns="settingColumns"
        :data-source="pagedRules"
        :locale="{ emptyText: '暂无数据' }"
        :pagination="false"
        :row-key="'id'"
        :scroll="{ x: 520 }"
        :size="settingTableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'paymentPeriod'">
            <InputNumber
              v-if="editingId === record.id"
              v-model:value="editDraft.paymentPeriod"
              :min="0"
              :precision="0"
              class="w-full"
              size="small"
            />
            <span v-else>{{ record.paymentPeriod }}</span>
          </template>
          <template v-else-if="column.key === 'dayRate'">
            <InputNumber
              v-if="editingId === record.id"
              v-model:value="editDraft.dayRate"
              :min="0"
              :precision="2"
              :step="0.01"
              class="w-full"
              size="small"
            />
            <span v-else>{{ Number(record.dayRate).toFixed(2) }}</span>
          </template>
          <template v-else-if="column.key === 'operation'">
            <template v-if="editingId === record.id">
              <Button size="small" type="link" @click="saveRule(record)">
                保存
              </Button>
              <Button size="small" type="link" @click="cancelEdit">
                取消
              </Button>
            </template>
            <Button v-else size="small" type="link" @click="startEdit(record)">
              编辑
            </Button>
          </template>
        </template>
      </Table>

      <div class="mt-4 flex justify-end">
        <Pagination
          :current="settingCurrent"
          :page-size="settingPageSize"
          :page-size-options="['10', '20', '50']"
          :show-size-changer="true"
          :show-total="
            (total: number, range: number[]) =>
              `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`
          "
          :total="stationRules.length"
          @change="handleSettingPageChange"
          @show-size-change="handleSettingSizeChange"
        />
      </div>
    </Drawer>

    <!-- 生成违约金：选择电站与账单，填写违约开始日期与日利率 -->
    <Modal
      v-model:open="generateOpen"
      :mask-closable="false"
      :width="'min(800px, 94vw)'"
      cancel-text="取消"
      ok-text="确定"
      title="生成违约金"
      @ok="submitGenerate"
    >
      <Form
        ref="generateFormRef"
        :label-col="{ span: 6 }"
        :model="generateForm"
        :rules="generateRules"
        :wrapper-col="{ span: 18 }"
        class="pt-2"
        label-align="left"
        layout="horizontal"
        @submit.prevent
      >
        <Form.Item label="电站名称" name="station">
          <Select
            v-model:value="generateForm.station"
            :filter-option="filterStation"
            :options="stationOptions"
            allow-clear
            placeholder="请选择电站"
            show-search
            @change="handleStationChange"
          />
        </Form.Item>
        <Form.Item label="账单名称" name="billName">
          <Select
            v-model:value="generateForm.billName"
            :options="billOptions"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="待缴金额">
          <span>{{ pendingText }}</span>
        </Form.Item>
        <Form.Item label="违约开始日期" name="startDate">
          <DatePicker
            v-model:value="generateForm.startDate"
            class="w-full"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="违约日利率" name="dayRate">
          <InputNumber
            v-model:value="generateForm.dayRate"
            :min="0"
            :precision="2"
            :step="0.01"
            addon-after="%"
            class="w-full"
          />
        </Form.Item>
      </Form>
    </Modal>

    <Modal
      v-model:open="viewOpen"
      :footer="null"
      :width="'min(760px, 94vw)'"
      title="违约金详情"
    >
      <Descriptions v-if="viewing" :column="2" bordered size="small">
        <Descriptions.Item label="结算组织" :span="2">
          {{ viewing.organization }}
        </Descriptions.Item>
        <Descriptions.Item label="电站名称" :span="2">
          {{ viewing.station }}
        </Descriptions.Item>
        <Descriptions.Item label="账单名称" :span="2">
          {{ viewing.billName }}
        </Descriptions.Item>
        <Descriptions.Item label="待缴金额(元)">
          {{ formatMoney(viewing.pending) }}
        </Descriptions.Item>
        <Descriptions.Item label="违约金（元）">
          {{ formatMoney(viewing.amount) }}
        </Descriptions.Item>
        <Descriptions.Item label="违约开始日期">
          {{ viewing.startDate || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="违约天数">
          {{ viewing.days }}
        </Descriptions.Item>
        <Descriptions.Item label="违约日利率">
          {{ formatRate(viewing.dailyRate) }}
        </Descriptions.Item>
        <Descriptions.Item label="是否违约">
          <Tag :color="viewing.isLiquidated === '是' ? 'red' : 'green'">
            {{ viewing.isLiquidated }}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="缴费状态">
          <Tag :color="PAYMENT_COLOR[viewing.paymentStatus]">
            {{ viewing.paymentStatus }}
          </Tag>
        </Descriptions.Item>
      </Descriptions>

      <div class="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button @click="viewOpen = false">关闭</Button>
        <Button type="primary" @click="editFromView">编辑</Button>
      </div>
    </Modal>

    <Modal
      v-model:open="editOpen"
      :mask-closable="false"
      :width="'min(600px, 94vw)'"
      cancel-text="取消"
      ok-text="保存"
      title="编辑违约金"
      @ok="submitEdit"
    >
      <Form :label-col="{ span: 7 }" layout="horizontal" :wrapper-col="{ span: 16 }">
        <Form.Item label="违约开始日期">
          <DatePicker
            v-model:value="editForm.startDate"
            class="w-full"
            :disabled="editForm.isLiquidated === '否'"
            placeholder="请选择日期"
          />
        </Form.Item>
        <Form.Item label="违约日利率">
          <InputNumber
            v-model:value="editForm.dailyRate"
            :min="0"
            :precision="2"
            :step="0.01"
            addon-after="%"
            class="w-full"
          />
        </Form.Item>
        <Form.Item label="是否违约">
          <Select
            v-model:value="editForm.isLiquidated"
            :options="[
              { label: '是', value: '是' },
              { label: '否', value: '否' },
            ]"
          />
        </Form.Item>
        <Form.Item label="缴费状态">
          <Select
            v-model:value="editForm.paymentStatus"
            :options="[
              { label: '已缴清', value: '已缴清' },
              { label: '未缴清', value: '未缴清' },
              { label: '未缴费', value: '未缴费' },
            ]"
          />
        </Form.Item>
      </Form>
    </Modal>

    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，结算组织、电站名称、账单名称与操作为固定列。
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
          <Button class="!px-0" type="link" @click="resetColumnSetting">
            恢复默认
          </Button>
          <div class="flex items-center gap-2">
            <Button @click="columnSettingOpen = false">取消</Button>
            <Button type="primary" @click="applyColumnSetting">确定</Button>
          </div>
        </div>
      </template>
    </Modal>
  </div>
</template>

<style scoped>
.liquidated-page {
  min-width: 0;
}

.liquidated-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.liquidated-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

@media (max-width: 640px) {
  /* 线上移动端保留每页条数选择，覆盖 Ant Design 的窄屏隐藏规则 */
  .liquidated-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .liquidated-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>

