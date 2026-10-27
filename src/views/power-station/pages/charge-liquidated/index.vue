<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, h, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  DatePicker,
  Descriptions,
  Form,
  InputNumber,
  Modal,
  Select,
  Switch,
  Tag,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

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

interface LiquidatedSettings {
  dailyRate: number;
  enabled: boolean;
  graceDays: number;
  mode: '按日单利' | '按日复利';
}

const ORGANIZATION_MAIN = '山西广粤新能源有限公司';
const ORGANIZATION_TAIYUAN = '山西广粤新能源有限公司太原分公司';

const organizationOptions = [
  { label: ORGANIZATION_MAIN, value: ORGANIZATION_MAIN },
  { label: ORGANIZATION_TAIYUAN, value: ORGANIZATION_TAIYUAN },
];

/** 电站与结算组织的归属关系，同时用于生成违约金时按组织筛选电站 */
const stationsByOrg: Record<string, string[]> = {
  [ORGANIZATION_MAIN]: ['山西和利科技印务有限责任公司', '清众数谷'],
  [ORGANIZATION_TAIYUAN]: ['太原智造产业园', '晋源物流园'],
};

/** 源站电费账单页出现过的电站待缴金额，用于生成违约金时给出合理的演示金额 */
const PENDING_PRESET: Record<string, number> = {
  山西和利科技印务有限责任公司: 20814.82,
  清众数谷: 5917.64,
  太原智造产业园: 12086.3,
  晋源物流园: 4860.65,
};

const AS_OF = dayjs();

function daysBetween(startDate: string) {
  if (!startDate) return 0;
  const diff = AS_OF.startOf('day').diff(dayjs(startDate).startOf('day'), 'day');
  return diff > 0 ? diff : 0;
}

/** 违约金 = 待缴金额 × 违约日利率 × 违约天数 */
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
 * 线上首屏为空表（暂无数据）。这里保留少量与源站字段一致的演示数据，
 * 便于验证筛选、查看/编辑、生成违约金等交互；清空筛选或数据后仍显示真实的“暂无数据”。
 */
const SEED_ROWS: SeedRow[] = [
  {
    billName: '2026年09月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 20814.82,
    startDate: '2026-07-16',
    station: '山西和利科技印务有限责任公司',
  },
  {
    billName: '2026年08月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 5917.64,
    startDate: '2026-08-16',
    station: '清众数谷',
  },
  {
    billName: '2026年08月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴清',
    pending: 9411.57,
    startDate: '2026-08-16',
    station: '山西和利科技印务有限责任公司',
  },
  {
    billName: '2026年08月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_TAIYUAN,
    paymentStatus: '未缴清',
    pending: 12086.3,
    startDate: '2026-08-20',
    station: '太原智造产业园',
  },
  {
    billName: '2026年06月电费账单',
    dailyRate: 0.03,
    isLiquidated: '是',
    organization: ORGANIZATION_TAIYUAN,
    paymentStatus: '已缴清',
    pending: 4860.65,
    startDate: '2026-06-16',
    station: '晋源物流园',
  },
  {
    billName: '2026年05月电费账单',
    dailyRate: 0.05,
    isLiquidated: '是',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '已缴清',
    pending: 6974.63,
    startDate: '2026-05-16',
    station: '清众数谷',
  },
  {
    billName: '2026年09月电费账单',
    dailyRate: 0.05,
    isLiquidated: '否',
    organization: ORGANIZATION_MAIN,
    paymentStatus: '未缴费',
    pending: 4860.65,
    startDate: '',
    station: '清众数谷',
  },
  {
    billName: '2026年09月电费账单',
    dailyRate: 0.05,
    isLiquidated: '否',
    organization: ORGANIZATION_TAIYUAN,
    paymentStatus: '未缴费',
    pending: 8842.1,
    startDate: '',
    station: '晋源物流园',
  },
];

function createRows(): LiquidatedRow[] {
  return SEED_ROWS.map((item, index) => {
    const days = item.isLiquidated === '是' ? daysBetween(item.startDate) : 0;
    return {
      ...item,
      amount: penalty(item.pending, item.dailyRate, days),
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

/** 违约金设置 */
const settings = reactive<LiquidatedSettings>({
  dailyRate: 0.05,
  enabled: true,
  graceDays: 15,
  mode: '按日单利',
});
const settingsOpen = ref(false);
/** 弹窗草稿：InputNumber 清空时为 null，保存时再收敛为数值 */
const settingsForm = reactive<{
  dailyRate: any;
  enabled: boolean;
  graceDays: any;
  mode: '按日单利' | '按日复利';
}>({ ...settings });

function openSettings() {
  Object.assign(settingsForm, settings);
  settingsOpen.value = true;
}

function submitSettings() {
  if (!(Number(settingsForm.dailyRate) > 0)) {
    message.warning('违约日利率必须大于 0');
    return;
  }
  if (Number(settingsForm.graceDays) < 0) {
    message.warning('宽限期不能小于 0 天');
    return;
  }
  settings.dailyRate = Number(settingsForm.dailyRate);
  settings.graceDays = Number(settingsForm.graceDays);
  settings.enabled = settingsForm.enabled;
  settings.mode = settingsForm.mode;
  settingsOpen.value = false;
  message.success('违约金设置已保存');
}

/** 生成违约金 */
const generateOpen = ref(false);
const generateForm = reactive<{
  dailyRate: any;
  month: any;
  organization: string | undefined;
}>({
  dailyRate: settings.dailyRate,
  month: dayjs().subtract(1, 'month'),
  organization: undefined,
});

function openGenerate() {
  generateForm.organization = undefined;
  generateForm.month = dayjs().subtract(1, 'month');
  generateForm.dailyRate = settings.dailyRate;
  generateOpen.value = true;
}

function handleGenerate() {
  const organization = generateForm.organization;
  const month = generateForm.month;
  if (!organization) {
    message.warning('请选择结算组织');
    return;
  }
  if (!month) {
    message.warning('请选择账单期间');
    return;
  }
  if (!(Number(generateForm.dailyRate) > 0)) {
    message.warning('违约日利率必须大于 0');
    return;
  }
  const rate = Number(generateForm.dailyRate);

  if (!settings.enabled) {
    message.warning('违约金计算已关闭，请先在违约金设置中启用');
    return;
  }

  const billName = `${month.format('YYYY年MM月')}电费账单`;
  const startDate = month
    .add(1, 'month')
    .startOf('month')
    .add(Number(settings.graceDays), 'day')
    .format('YYYY-MM-DD');
  const days = daysBetween(startDate);
  const stations = stationsByOrg[organization] ?? [];
  let nextId = Math.max(0, ...rows.value.map((row) => row.id)) + 1;

  const created: LiquidatedRow[] = [];
  stations.forEach((station) => {
    const duplicated = rows.value.some(
      (row) => row.station === station && row.billName === billName,
    );
    if (duplicated) return;
    const pending = PENDING_PRESET[station] ?? 0;
    const isLiquidated: YesNo = days > 0 ? '是' : '否';
    created.push({
      amount: isLiquidated === '是' ? penalty(pending, rate, days) : 0,
      billName,
      dailyRate: rate,
      days: isLiquidated === '是' ? days : 0,
      id: nextId,
      isLiquidated,
      organization,
      paymentStatus: '未缴费',
      pending,
      startDate: isLiquidated === '是' ? startDate : '',
      station,
    });
    nextId += 1;
  });

  if (created.length === 0) {
    message.warning(`${billName} 已生成过违约金，请勿重复生成`);
    return;
  }

  rows.value = [...created, ...rows.value];
  generateOpen.value = false;
  message.success(`已生成 ${created.length} 条违约金记录`);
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
  viewOpen.value = false;
  openEdit(viewing.value);
}

/** 编辑 */
const editOpen = ref(false);
const editingId = ref<number | null>(null);
const editForm = reactive<{
  dailyRate: any;
  isLiquidated: YesNo;
  paymentStatus: PaymentStatus;
  startDate: any;
}>({
  dailyRate: settings.dailyRate,
  isLiquidated: '否',
  paymentStatus: '未缴费',
  startDate: null,
});

function openEdit(row: LiquidatedRow) {
  editingId.value = row.id;
  editForm.dailyRate = row.dailyRate;
  editForm.isLiquidated = row.isLiquidated;
  editForm.paymentStatus = row.paymentStatus;
  editForm.startDate = row.startDate ? dayjs(row.startDate) : null;
  editOpen.value = true;
}

function submitEdit() {
  const row = rows.value.find((item) => item.id === editingId.value);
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
  const rate = Number(editForm.dailyRate);
  const updated: LiquidatedRow = {
    ...row,
    amount:
      editForm.isLiquidated === '是'
        ? penalty(row.pending, rate, days)
        : 0,
    dailyRate: rate,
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

    <Modal
      v-model:open="settingsOpen"
      :width="520"
      cancel-text="取消"
      ok-text="保存"
      title="违约金设置"
      @ok="submitSettings"
    >
      <p class="text-muted-foreground mb-4 text-sm">
        设置逾期账单的违约金计算规则，设置后对生成违约金与手工调整生效。
      </p>
      <Form :label-col="{ span: 7 }" layout="horizontal" :wrapper-col="{ span: 16 }">
        <Form.Item label="计算方式">
          <Select
            v-model:value="settingsForm.mode"
            :options="[
              { label: '按日单利', value: '按日单利' },
              { label: '按日复利', value: '按日复利' },
            ]"
          />
        </Form.Item>
        <Form.Item label="违约日利率">
          <InputNumber
            v-model:value="settingsForm.dailyRate"
            :min="0"
            :precision="2"
            :step="0.01"
            addon-after="%"
            class="w-full"
          />
        </Form.Item>
        <Form.Item label="宽限期">
          <InputNumber
            v-model:value="settingsForm.graceDays"
            :min="0"
            :precision="0"
            addon-after="天"
            class="w-full"
          />
        </Form.Item>
        <Form.Item label="启用违约金计算">
          <Switch v-model:checked="settingsForm.enabled" />
          <span class="text-muted-foreground ml-2 text-sm">
            {{ settingsForm.enabled ? '已启用' : '已关闭' }}
          </span>
        </Form.Item>
      </Form>
    </Modal>

    <Modal
      v-model:open="generateOpen"
      :width="560"
      cancel-text="取消"
      ok-text="生成"
      title="生成违约金"
      @ok="handleGenerate"
    >
      <p class="text-muted-foreground mb-4 text-sm">
        按结算组织与账单期间生成违约金记录；账单次月起超过宽限期仍未缴清的账单会计入违约。
      </p>
      <Form :label-col="{ span: 6 }" layout="horizontal" :wrapper-col="{ span: 17 }">
        <Form.Item label="结算组织" required>
          <Select
            v-model:value="generateForm.organization"
            :options="organizationOptions"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="账单期间" required>
          <DatePicker
            v-model:value="generateForm.month"
            class="w-full"
            picker="month"
            placeholder="请选择月份"
          />
        </Form.Item>
        <Form.Item label="违约日利率">
          <InputNumber
            v-model:value="generateForm.dailyRate"
            :min="0"
            :precision="2"
            :step="0.01"
            addon-after="%"
            class="w-full"
          />
        </Form.Item>
        <Form.Item label="宽限期">
          <span>{{ settings.graceDays }} 天（取自违约金设置）</span>
        </Form.Item>
      </Form>
    </Modal>

    <Modal
      v-model:open="viewOpen"
      :footer="null"
      :width="760"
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
      :width="560"
      cancel-text="取消"
      ok-text="保存"
      title="编辑违约金"
      @ok="submitEdit"
    >
      <Form :label-col="{ span: 6 }" layout="horizontal" :wrapper-col="{ span: 17 }">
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
