<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type {
  LiquidatedQuery,
  LiquidatedRow,
  StationBillOption,
  StationRule,
} from './api';

import { computed, h, onMounted, reactive, ref } from 'vue';

import { Grip, RotateCw, Settings } from '@vben/icons';

import {
  Button,
  Checkbox,
  DatePicker,
  Descriptions,
  Drawer,
  Form,
  InputNumber,
  message,
  Modal,
  Pagination,
  Popover,
  Select,
  Table,
  Tag,
  Tooltip,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ServerListPage from '../charge-aging/server-list-page.vue';
import {
  insertLiquidated,
  queryAllLiquidatedSettings,
  queryLiquidatedPage,
  queryLiquidatedSettings,
  querySettlementOrganizations,
  querySiteOptions,
  queryStationBills,
  saveLiquidatedSetting,
  updateLiquidated,
} from './api';

defineOptions({ name: 'ChargeLiquidated' });

type PaymentStatus = '已缴清' | '未缴清' | '未缴费';
type YesNo = '是' | '否';

const DEFAULT_PAYMENT_PERIOD = 100;
const DEFAULT_DAY_RATE = 0.05;

const loading = ref(false);
const rows = ref<LiquidatedRow[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const filterModel = ref<Record<string, any>>({});

const organizationOptions = ref<Array<{ label: string; value: string }>>([]);
const siteOptions = ref<Array<{ label: string; value: string }>>([]);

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

function paymentColor(status: string) {
  return PAYMENT_COLOR[status as PaymentStatus] ?? 'default';
}

function tag(text: string, color?: string) {
  return h(Tag, { color }, () => text);
}

const PAYMENT_COLOR: Record<PaymentStatus, string> = {
  已缴清: 'green',
  未缴清: 'orange',
  未缴费: 'red',
};

const filters = computed<FilterField[]>(() => [
  {
    key: 'organization',
    label: '结算组织',
    options: organizationOptions.value,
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
]);

/** 筛选条件 -> 接口查询参数 */
function buildQuery(): LiquidatedQuery {
  const query: LiquidatedQuery = {
    current: page.value,
    pageSize: pageSize.value,
  };
  const { organization, billName, isLiquidated } = filterModel.value;
  if (organization) query.settlementOrganizationUuid = String(organization);
  if (billName) query.electricityBillName = String(billName).trim();
  if (isLiquidated) {
    query.isLiquidated = isLiquidated === '是' ? 'Liquidated' : 'normal';
  }
  return query;
}

async function fetchRows(tips = false) {
  loading.value = true;
  try {
    const result = await queryLiquidatedPage(buildQuery());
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
    customRender: ({ text }: any) => tag(text, paymentColor(text)),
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
      (sum, column) => sum + (Number((column as any).width) || 100),
      0,
    ) + 128,
);

const rowActions: RowAction[] = [
  { key: 'view', label: '查看' },
  { key: 'edit', label: '编辑' },
];

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters: filters.value,
  pageSize: pageSize.value,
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

/* ------------------------------ 违约金设置 ------------------------------ */

const settingsOpen = ref(false);
const settingsLoading = ref(false);
const settingCurrent = ref(1);
const settingPageSize = ref(10);
const settingTotal = ref(0);
const settingTableSize = ref<'middle' | 'small'>('small');
const editingId = ref<null | string>(null);
const editDraft = reactive<{ dayRate: any; paymentPeriod: any }>({
  dayRate: DEFAULT_DAY_RATE,
  paymentPeriod: DEFAULT_PAYMENT_PERIOD,
});

const settingRows = ref<StationRule[]>([]);
/** 全量设置缓存：生成违约金时按电站带出默认日利率 */
const allSettings = ref<StationRule[]>([]);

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

async function fetchSettings(tips = false) {
  settingsLoading.value = true;
  try {
    const result = await queryLiquidatedSettings({
      current: settingCurrent.value,
      pageSize: settingPageSize.value,
    });
    settingRows.value = result.items;
    settingTotal.value = result.total;
    if (tips) message.success('刷新成功');
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    settingsLoading.value = false;
  }
}

function openSettings() {
  settingsOpen.value = true;
  settingCurrent.value = 1;
  editingId.value = null;
  fetchSettings();
}

function startEdit(rule: any) {
  editingId.value = rule.id;
  editDraft.paymentPeriod = rule.paymentPeriod;
  editDraft.dayRate = rule.dayRate;
}

function cancelEdit() {
  editingId.value = null;
}

async function saveRule(rule: any) {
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
  try {
    await saveLiquidatedSetting(rule, { dayRate, paymentPeriod });
    editingId.value = null;
    message.success('保存成功！');
    allSettings.value = [];
    await fetchSettings();
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function refreshSettings() {
  editingId.value = null;
  allSettings.value = [];
  fetchSettings(true);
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

function handleSettingPageChange(nextPage: number, nextSize: number) {
  if (nextSize !== settingPageSize.value) {
    settingPageSize.value = nextSize;
    settingCurrent.value = 1;
  } else {
    settingCurrent.value = nextPage;
  }
  editingId.value = null;
  fetchSettings();
}

async function ruleForStation(station?: string) {
  if (!station) return undefined;
  if (allSettings.value.length === 0) {
    try {
      allSettings.value = await queryAllLiquidatedSettings();
    } catch {
      allSettings.value = [];
    }
  }
  return allSettings.value.find((rule) => rule.station === station);
}

/* ------------------------------- 生成违约金 ------------------------------ */

const generateOpen = ref(false);
const generateFormRef = ref<FormInstance>();
const generateSaving = ref(false);
const billsLoading = ref(false);
const stationBills = ref<StationBillOption[]>([]);
const generateForm = reactive<{
  /** 账单 aginingId（Select 的 value） */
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

const billOptions = computed(() =>
  stationBills.value.map((bill) => ({
    label: bill.label,
    value: bill.agingId,
  })),
);

const selectedBill = computed(() =>
  stationBills.value.find((bill) => bill.agingId === generateForm.billName),
);

const pendingText = computed(() =>
  selectedBill.value
    ? `${Number(selectedBill.value.pending).toFixed(2)}元`
    : '-',
);

const generateRules: Record<string, Rule[]> = {
  billName: [{ message: '请选择账单名称', required: true, trigger: 'change' }],
  dayRate: [{ message: '请输入违约日利率', required: true, trigger: 'blur' }],
  startDate: [
    { message: '请选择违约开始日期', required: true, trigger: 'change' },
  ],
};

function filterStation(input: string, option: any) {
  return String(option?.label ?? '').includes(input);
}

function openGenerate() {
  generateForm.station = undefined;
  generateForm.billName = undefined;
  generateForm.startDate = null;
  generateForm.dayRate = DEFAULT_DAY_RATE;
  stationBills.value = [];
  generateOpen.value = true;
  generateFormRef.value?.clearValidate();
}

/** 选择电站后拉取可生成违约金的账单，并按电站设置带出默认日利率 */
async function handleStationChange(value: any) {
  const station = typeof value === 'string' ? value : undefined;
  generateForm.billName = undefined;
  generateForm.startDate = null;
  stationBills.value = [];
  if (!station) return;

  const rule = await ruleForStation(
    siteOptions.value.find((item) => item.value === station)?.label,
  );
  generateForm.dayRate = rule?.dayRate ?? DEFAULT_DAY_RATE;

  billsLoading.value = true;
  try {
    stationBills.value = await queryStationBills(station);
  } catch {
    stationBills.value = [];
  } finally {
    billsLoading.value = false;
  }
}

async function submitGenerate() {
  try {
    await generateFormRef.value?.validate();
  } catch {
    return;
  }

  const bill = selectedBill.value;
  if (!bill) {
    message.warning('请选择账单名称');
    return;
  }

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

  generateSaving.value = true;
  try {
    await insertLiquidated({
      agingId: bill.agingId,
      dayRate,
      electricityBillUuid: bill.billUuid,
      liquidatedTime: startDate,
    });
    generateOpen.value = false;
    message.success('保存成功！');
    page.value = 1;
    await fetchRows();
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    generateSaving.value = false;
  }
}

/* --------------------------------- 查看 --------------------------------- */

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

/* --------------------------------- 编辑 --------------------------------- */

const editOpen = ref(false);
const editSaving = ref(false);
const editingRow = ref<LiquidatedRow | null>(null);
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
  editingRow.value = row;
  editForm.dailyRate = row.dailyRate;
  editForm.isLiquidated = row.isLiquidated;
  editForm.paymentStatus = row.paymentStatus as PaymentStatus;
  editForm.startDate = row.startDate ? dayjs(row.startDate) : null;
  editOpen.value = true;
}

async function submitEdit() {
  const row = editingRow.value;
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

  editSaving.value = true;
  try {
    await updateLiquidated(row, {
      dailyRate: Number(editForm.dailyRate),
      isLiquidated: editForm.isLiquidated,
      paymentStatus: editForm.paymentStatus,
      startDate,
    });
    editOpen.value = false;
    message.success('违约金信息已更新');
    await fetchRows();
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    editSaving.value = false;
  }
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

/* --------------------------- 导出 / 刷新 / 列设置 -------------------------- */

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

/** 无导出接口：按当前筛选条件拉全量数据后导出 CSV */
async function exportCsv() {
  let exportRows: LiquidatedRow[] = [];
  try {
    const result = await queryLiquidatedPage({
      ...buildQuery(),
      current: 1,
      pageSize: 500,
    });
    exportRows = result.items;
  } catch {
    return;
  }
  if (exportRows.length === 0) {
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
  const body = exportRows.map((row) => [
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
  message.success(`已导出 ${exportRows.length} 条违约金数据`);
}

function handleRefresh() {
  fetchRows(true);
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
</script>

<template>
  <div class="liquidated-page">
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
        :data-source="settingRows"
        :loading="settingsLoading"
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
            (count: number, range: number[]) =>
              `第 ${range[0]}-${range[1]} 条/总共 ${count} 条`
          "
          :total="settingTotal"
          @change="handleSettingPageChange"
        />
      </div>
    </Drawer>

    <!-- 生成违约金：选择电站与账单，填写违约开始日期与日利率 -->
    <Modal
      v-model:open="generateOpen"
      :confirm-loading="generateSaving"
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
            :options="siteOptions"
            allow-clear
            placeholder="请选择电站"
            show-search
            @change="handleStationChange"
          />
        </Form.Item>
        <Form.Item label="账单名称" name="billName">
          <Select
            v-model:value="generateForm.billName"
            :loading="billsLoading"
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
          <Tag :color="paymentColor(viewing.paymentStatus)">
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
      :confirm-loading="editSaving"
      :mask-closable="false"
      :width="'min(600px, 94vw)'"
      cancel-text="取消"
      ok-text="保存"
      title="编辑违约金"
      @ok="submitEdit"
    >
      <Form
        :label-col="{ span: 7 }"
        layout="horizontal"
        :wrapper-col="{ span: 16 }"
      >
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
