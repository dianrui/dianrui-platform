<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { FilterField, ListPageConfig, RowAction } from '../../components/types';

import { computed, nextTick, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  Form,
  Input,
  message,
  Modal,
  Select,
  Switch,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationChargeSetting' });

type TriState = '否' | '是' | '-';

interface ChargeSettingRow {
  /** 是否包含银行转账手续费 */
  bankFee: TriState;
  /** 合同编号 */
  contractNo: string;
  /** 优惠方式 */
  discountMode: string;
  id: number;
  /** 开票客户名称 */
  invoiceCustomer: string;
  /** 结算组织 */
  organization: string;
  /** 计价方式 */
  pricingMode: string;
  /** 是否去除政府性基金及附加费用 */
  removeFund: TriState;
  /** 电站名称（源站为计量点/逆变器名称） */
  station: string;
}

const TOTAL_ROWS = 182;

const ORGANIZATIONS = [
  '山西广粤新能源有限公司',
  '山西广粤新能源有限公司太原分公司',
  '山西广粤新能源有限公司晋中分公司',
] as const;

const PRICING_MODES = ['峰谷电价', '固定电价', '分时电价', '阶梯电价'] as const;

const DISCOUNT_MODES = ['无优惠', '电价折扣', '固定减免', '阶梯优惠'] as const;

const CUSTOMERS = [
  '同至人实业集团有限公司',
  '新丽都教育科技（太原）有限公司',
  '山西晋源物流园有限公司',
  '太原钢城建材有限公司',
  '晋中清众数据科技有限公司',
  '山西和利科技印务有限责任公司',
  '太原智造产业园运营管理有限公司',
  '山西中科美锦氢能科技有限公司',
] as const;

/** 源站首屏 10 条电站名称，逐条取自截图 */
const EVIDENCE_STATIONS = [
  '同至人光伏电站3#逆变器',
  '同至人项目6#变2号逆变器',
  '同至人项目6#变3号逆变器',
  '同至人光伏电站1#逆变器',
  '同至人光伏电站2#逆变器',
  '同至人项目6#变1号逆变器',
  '新丽都学校110KW',
  '新丽都三期项目B6屋顶110KW',
  '新丽都三期项目B5屋顶110KW',
  '新丽都三期项目B4屋顶110KW',
] as const;

function pick<T>(list: readonly T[], index: number): T {
  return list[index % list.length] as T;
}

/** 开关列取值：未配置为 “-”，其余为 “是/否” */
function triState(dash: boolean, negative: boolean): TriState {
  if (dash) {
    return '-';
  }
  return negative ? '否' : '是';
}

function stationName(serial: number): string {
  const power = 80 + ((serial * 3) % 6) * 10;
  switch (serial % 5) {
    case 0: {
      return `同至人光伏电站${serial}#逆变器`;
    }
    case 1: {
      return `同至人项目6#变${serial}号逆变器`;
    }
    case 2: {
      return `新丽都三期项目B${serial}屋顶${power}KW`;
    }
    case 3: {
      return `新丽都二期项目A${serial}屋顶${power}KW`;
    }
    default: {
      return `同至人项目7#变${serial}号逆变器`;
    }
  }
}

/**
 * 构造 182 条计费设置数据：
 * 前 10 条按源站首屏还原（除电站名称外均为未配置的 “-”），
 * 其余 172 条补齐计价/优惠/开票/合同与两个开关，便于筛选与设置演示。
 */
function createRows(): ChargeSettingRow[] {
  const rows: ChargeSettingRow[] = EVIDENCE_STATIONS.map((station, index) => ({
    bankFee: '-',
    contractNo: '-',
    discountMode: '-',
    id: index + 1,
    invoiceCustomer: '-',
    organization: '-',
    pricingMode: '-',
    removeFund: '-',
    station,
  }));

  const generatedCount = TOTAL_ROWS - rows.length;

  for (let index = 0; index < generatedCount; index += 1) {
    const serial = index + EVIDENCE_STATIONS.length + 1;
    const configured = serial % 11 !== 6;
    rows.push({
      bankFee: triState(serial % 13 === 7, serial % 7 === 4),
      contractNo: configured
        ? `HT-${2023 + (serial % 3)}-${String(1000 + serial)}`
        : '-',
      discountMode: pick(DISCOUNT_MODES, serial),
      id: serial,
      invoiceCustomer: configured ? pick(CUSTOMERS, serial) : '-',
      organization: pick(ORGANIZATIONS, serial),
      pricingMode: pick(PRICING_MODES, serial),
      removeFund: triState(serial % 9 === 5, serial % 5 === 3),
      station: stationName(serial),
    });
  }

  return rows;
}

const INITIAL_ROWS = createRows();

const rows = ref<ChargeSettingRow[]>(INITIAL_ROWS.map((row) => ({ ...row })));

const organizationOptions = ORGANIZATIONS.map((value) => ({ label: value, value }));

const pricingModeOptions = PRICING_MODES.map((value) => ({ label: value, value }));

const discountModeOptions = DISCOUNT_MODES.map((value) => ({ label: value, value }));

const stationFilterOptions = INITIAL_ROWS.map((row) => ({
  label: row.station,
  value: row.station,
}));

const filters: FilterField[] = [
  {
    key: 'organization',
    label: '结算组织',
    options: organizationOptions,
    placeholder: '请选择',
    type: 'select',
  },
  {
    key: 'station',
    label: '电站',
    options: stationFilterOptions,
    placeholder: '请选择电站',
    type: 'select',
  },
  {
    key: 'pricingMode',
    label: '计价方式',
    options: pricingModeOptions,
    placeholder: '请选择',
    type: 'select',
  },
  {
    key: 'discountMode',
    label: '优惠方式',
    options: discountModeOptions,
    placeholder: '请选择',
    type: 'select',
  },
];

const rowActions: RowAction[] = [{ key: 'setting', label: '设置' }];

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'organization',
    ellipsis: true,
    key: 'organization',
    title: '结算组织',
    width: 180,
  },
  {
    dataIndex: 'station',
    ellipsis: true,
    key: 'station',
    title: '电站名称',
    width: 220,
  },
  {
    dataIndex: 'pricingMode',
    ellipsis: true,
    key: 'pricingMode',
    title: '计价方式',
    width: 100,
  },
  {
    dataIndex: 'discountMode',
    ellipsis: true,
    key: 'discountMode',
    title: '优惠方式',
    width: 100,
  },
  {
    dataIndex: 'invoiceCustomer',
    ellipsis: true,
    key: 'invoiceCustomer',
    title: '开票客户名称',
    width: 180,
  },
  {
    dataIndex: 'contractNo',
    ellipsis: true,
    key: 'contractNo',
    title: '合同编号',
    width: 160,
  },
  {
    dataIndex: 'bankFee',
    ellipsis: true,
    key: 'bankFee',
    title: '是否包含银行转账手续费',
    width: 110,
  },
  {
    dataIndex: 'removeFund',
    ellipsis: true,
    key: 'removeFund',
    title: '是否去除政府性基金及附加费用',
    width: 110,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'organization', label: '结算组织' },
  { key: 'station', label: '电站名称' },
  { key: 'pricingMode', label: '计价方式' },
  { key: 'discountMode', label: '优惠方式' },
  { key: 'invoiceCustomer', label: '开票客户名称' },
  { key: 'contractNo', label: '合同编号' },
  { key: 'bankFee', label: '是否包含银行转账手续费' },
  { key: 'removeFund', label: '是否去除政府性基金及附加费用' },
] as const;

const DEFAULT_VISIBLE_KEYS = OPTIONAL_COLUMNS.map((column) => column.key);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter((column) => visibleKeys.value.includes(String(column.key))),
);

const scrollX = computed(
  () =>
    BASE_COLUMNS.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 120,
);

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  title: '计费管理',
}));

/* ------------------------------- 计费设置弹窗 ------------------------------ */

const editOpen = ref(false);
const editingRow = ref<ChargeSettingRow | null>(null);
const formRef = ref<FormInstance>();

const form = reactive({
  bankFee: false,
  contractNo: '',
  discountMode: undefined as string | undefined,
  invoiceCustomer: '',
  pricingMode: undefined as string | undefined,
  removeFund: false,
});

const rules: Record<string, Rule[]> = {
  pricingMode: [{ message: '请选择计价方式', required: true, trigger: 'change' }],
  discountMode: [{ message: '请选择优惠方式', required: true, trigger: 'change' }],
};

async function openSetting(row: ChargeSettingRow) {
  editingRow.value = row;
  form.pricingMode = row.pricingMode === '-' ? undefined : row.pricingMode;
  form.discountMode = row.discountMode === '-' ? undefined : row.discountMode;
  form.invoiceCustomer = row.invoiceCustomer === '-' ? '' : row.invoiceCustomer;
  form.contractNo = row.contractNo === '-' ? '' : row.contractNo;
  form.bankFee = row.bankFee === '是';
  form.removeFund = row.removeFund === '是';
  editOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function submitSetting() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const row = editingRow.value;
  if (!row) {
    return;
  }

  row.pricingMode = form.pricingMode ?? '-';
  row.discountMode = form.discountMode ?? '-';
  row.invoiceCustomer = form.invoiceCustomer.trim() || '-';
  row.contractNo = form.contractNo.trim() || '-';
  row.bankFee = form.bankFee ? '是' : '否';
  row.removeFund = form.removeFund ? '是' : '否';

  editOpen.value = false;
  message.success(`「${row.station}」计费设置已保存`);
}

/* -------------------------------- 列设置/导出 ------------------------------- */

function resetColumnSetting() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
}

function applyColumnSetting() {
  if (draftKeys.value.length === 0) {
    message.warning('请至少保留一列表格数据');
    return;
  }
  visibleKeys.value = draftKeys.value.map((key) => String(key));
  columnSettingOpen.value = false;
  message.success('列设置已更新');
}

function exportCsv() {
  const header = [
    '结算组织',
    '电站名称',
    '计价方式',
    '优惠方式',
    '开票客户名称',
    '合同编号',
    '是否包含银行转账手续费',
    '是否去除政府性基金及附加费用',
  ];

  const body = rows.value.map((row) => [
    row.organization,
    row.station,
    row.pricingMode,
    row.discountMode,
    row.invoiceCustomer,
    row.contractNo,
    row.bankFee,
    row.removeFund,
  ]);

  const csv = [header, ...body]
    .map((cells) =>
      cells
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `计费管理-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条计费设置`);
}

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

function handleRefresh() {
  message.success('刷新成功');
}

function handleRowAction(key: string, row: ChargeSettingRow) {
  if (key === 'setting') {
    openSetting(row);
  }
}
</script>

<template>
  <div class="charge-setting-page">
    <ListPageView
      :config="config"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
    />

    <Modal
      v-model:open="editOpen"
      :mask-closable="false"
      :width="560"
      cancel-text="取消"
      ok-text="保存"
      title="计费设置"
      @ok="submitSetting"
    >
      <div class="bg-muted mb-4 rounded-lg px-4 py-3 text-sm leading-6">
        <div class="flex gap-2">
          <span class="text-muted-foreground shrink-0">电站名称：</span>
          <span class="break-all">{{ editingRow?.station }}</span>
        </div>
        <div class="flex gap-2">
          <span class="text-muted-foreground shrink-0">结算组织：</span>
          <span class="break-all">{{ editingRow?.organization }}</span>
        </div>
      </div>

      <Form
        ref="formRef"
        :model="form"
        :rules="rules"
        layout="vertical"
        @submit.prevent
      >
        <div class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
          <Form.Item label="计价方式" name="pricingMode">
            <Select
              v-model:value="form.pricingMode"
              :options="pricingModeOptions"
              allow-clear
              placeholder="请选择计价方式"
            />
          </Form.Item>
          <Form.Item label="优惠方式" name="discountMode">
            <Select
              v-model:value="form.discountMode"
              :options="discountModeOptions"
              allow-clear
              placeholder="请选择优惠方式"
            />
          </Form.Item>
          <Form.Item label="开票客户名称" name="invoiceCustomer">
            <Input
              v-model:value="form.invoiceCustomer"
              :maxlength="50"
              allow-clear
              placeholder="请输入开票客户名称"
            />
          </Form.Item>
          <Form.Item label="合同编号" name="contractNo">
            <Input
              v-model:value="form.contractNo"
              :maxlength="40"
              allow-clear
              placeholder="请输入合同编号"
            />
          </Form.Item>
        </div>

        <div class="border-border mt-1 flex flex-col gap-3 border-t pt-4 pb-2">
          <div class="flex items-center justify-between gap-3">
            <span class="text-sm">是否包含银行转账手续费</span>
            <Switch
              v-model:checked="form.bankFee"
              checked-children="是"
              un-checked-children="否"
            />
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="text-sm">是否去除政府性基金及附加费用</span>
            <Switch
              v-model:checked="form.removeFund"
              checked-children="是"
              un-checked-children="否"
            />
          </div>
        </div>
      </Form>
    </Modal>

    <Modal
      v-model:open="columnSettingOpen"
      :width="420"
      title="列设置"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，操作为固定列。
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
.charge-setting-page {
  min-width: 0;
}

/* 源站表头浅蓝渐变、单元格四周有 1px 浅灰分隔线 */
.charge-setting-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th) {
  background: linear-gradient(180deg, #d7e9ff 0%, #e0eeff 100%);
  border-inline-end: 1px solid #f0f0f0;
  color: #1f1f1f;
  font-weight: 500;
}

.charge-setting-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:first-child) {
  border-inline-start: 1px solid #f0f0f0;
}

.charge-setting-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
  border-inline-end: 1px solid #f0f0f0;
}

/* 默认小密度：行高贴近源站的 47/49px；切到中密度时回落到 antd 默认值 */
.charge-setting-page
  :deep(.ant-table-wrapper .ant-table.ant-table-small .ant-table-thead > tr > th) {
  padding: 13px 16px;
}

.charge-setting-page
  :deep(.ant-table-wrapper .ant-table.ant-table-small .ant-table-tbody > tr > td) {
  padding: 12px 16px;
}

.charge-setting-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td:first-child) {
  border-inline-start: 1px solid #f0f0f0;
}

.charge-setting-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr:last-child > td) {
  border-bottom: 1px solid #f0f0f0;
}

/* 固定操作列需要不透明背景，避免横向滚动时透出内容 */
.charge-setting-page :deep(.ant-table-cell-fix-right) {
  background: hsl(var(--card));
}

.charge-setting-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.charge-setting-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

@media (min-width: 1280px) {
  /* 四个筛选项在宽屏保持一行，避免「优惠方式」单独落到第二行 */
  .charge-setting-page :deep(.ant-form .filter-grid) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .charge-setting-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .charge-setting-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>
