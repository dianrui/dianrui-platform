<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { FilterField, ListPageConfig } from '../../components/types';

import { computed, h, nextTick, reactive, ref } from 'vue';

import { Plus } from '@vben/icons';

import {
  Button,
  Checkbox,
  Form,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Table,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationSystemOrgan' });

/** 银行信息（源站抽屉内嵌子表：银行名称 / 银行账户 / 操作） */
interface OrganBank {
  bankAccount: string;
  /** 银行名称，源站默认未选择（占位「请选择」） */
  bankType: string;
  id: number;
}

interface OrganRow {
  banks: OrganBank[];
  /** 组织编码，源站示例 `01` */
  code: string;
  /** 创建时间，源站只到日期，如 `2025-08-27` */
  createTime: string;
  /** 创建人，源站为能源公司名称 */
  creator: string;
  /** 能源公司名称 */
  energyCompany: string;
  id: number;
  /** 组织名称 */
  name: string;
  /** 编号，源站示例 `01` */
  number: string;
  /** 提交人，未提交显示 `-` */
  submitter: string;
  /** 纳税人识别号 */
  taxpayerNum: string;
}

/** 当前账套的能源公司（源站「能源公司名称」「创建人」列的真实取值） */
const ENERGY_COMPANY = '山西广粤新能源有限公司';

/** 银行名称下拉选项，取自源站新建/编辑抽屉的真实选项 */
const BANK_NAMES = [
  '兴业银行',
  '建设银行',
  '交通银行',
  '平安银行',
  '浦发银行',
  '招商银行',
  '广东农村信用社',
] as const;

const BANK_OPTIONS = BANK_NAMES.map((value) => ({ label: value, value }));

/**
 * 源站该账套仅 1 条真实记录：
 * 编号 01 / 组织编码 01 / 山西广粤新能源有限公司 / 提交人 - /
 * 纳税人识别号 91149900MAE5XYK230 / 能源公司名称与创建人均为该能源公司 / 创建时间 2025-08-27。
 * 第 1 条逐字段还原证据；其余 11 条按「同一能源公司下辖分公司」的业务规则补齐，
 * 便于演示筛选、分页与编辑/删除。银行账户 68040078801400001208 取自源站编辑抽屉的真实数据。
 */
const SEED_ORGS: Array<{
  banks?: OrganBank[];
  code: string;
  createTime: string;
  name: string;
  number: string;
  taxpayerNum: string;
}> = [
  {
    banks: [{ bankAccount: '68040078801400001208', bankType: '', id: 1 }],
    code: '01',
    createTime: '2025-08-27',
    name: ENERGY_COMPANY,
    number: '01',
    taxpayerNum: '91149900MAE5XYK230',
  },
  {
    code: '02',
    createTime: '2025-09-03',
    name: '山西广粤新能源有限公司太原分公司',
    number: '02',
    taxpayerNum: '91140100MA0L8K2X3D',
  },
  {
    code: '03',
    createTime: '2025-09-18',
    name: '山西广粤新能源有限公司晋中分公司',
    number: '03',
    taxpayerNum: '91140700MA0L9T7Y6B',
  },
  {
    code: '04',
    createTime: '2025-10-09',
    name: '山西广粤新能源有限公司运城分公司',
    number: '04',
    taxpayerNum: '91140800MA0LA2F41K',
  },
  {
    code: '05',
    createTime: '2025-11-21',
    name: '山西广粤新能源有限公司临汾分公司',
    number: '05',
    taxpayerNum: '91141000MA0LB6R58M',
  },
  {
    code: '06',
    createTime: '2025-12-05',
    name: '山西广粤新能源有限公司长治分公司',
    number: '06',
    taxpayerNum: '91140400MA0LC3G72N',
  },
  {
    code: '07',
    createTime: '2026-01-16',
    name: '山西广粤新能源有限公司大同分公司',
    number: '07',
    taxpayerNum: '91140200MA0LD9H86P',
  },
  {
    code: '08',
    createTime: '2026-02-11',
    name: '山西广粤新能源有限公司阳泉分公司',
    number: '08',
    taxpayerNum: '91140300MA0LE4J93Q',
  },
  {
    code: '09',
    createTime: '2026-03-06',
    name: '山西广粤新能源有限公司晋城分公司',
    number: '09',
    taxpayerNum: '91140500MA0LF7K24R',
  },
  {
    code: '10',
    createTime: '2026-04-17',
    name: '山西广粤新能源有限公司朔州分公司',
    number: '10',
    taxpayerNum: '91140600MA0LG1M56S',
  },
  {
    code: '11',
    createTime: '2026-05-22',
    name: '山西广粤新能源有限公司忻州分公司',
    number: '11',
    taxpayerNum: '91140900MA0LH5N78T',
  },
  {
    code: '12',
    createTime: '2026-06-30',
    name: '山西广粤新能源有限公司吕梁分公司',
    number: '12',
    taxpayerNum: '91141100MA0LJ8P12V',
  },
];

function createRows(): OrganRow[] {
  return SEED_ORGS.map((item, index) => ({
    banks: (item.banks ?? []).map((bank, bankIndex) => ({
      ...bank,
      id: index * 100 + bankIndex + 1,
    })),
    code: item.code,
    createTime: item.createTime,
    creator: ENERGY_COMPANY,
    energyCompany: ENERGY_COMPANY,
    id: index + 1,
    name: item.name,
    number: item.number,
    submitter: '-',
    taxpayerNum: item.taxpayerNum,
  }));
}

const rows = ref<OrganRow[]>(createRows());

/* --------------------------------- 筛选 / 列 -------------------------------- */

const filters: FilterField[] = [
  { key: 'name', label: '组织名称', placeholder: '请输入' },
];

const BASE_COLUMNS: TableColumnsType = [
  { dataIndex: 'number', key: 'number', title: '编号', width: 55 },
  { dataIndex: 'code', key: 'code', title: '组织编码', width: 90 },
  {
    dataIndex: 'name',
    ellipsis: true,
    key: 'name',
    title: '组织名称',
    width: 212,
  },
  { dataIndex: 'submitter', key: 'submitter', title: '提交人', width: 72 },
  {
    dataIndex: 'taxpayerNum',
    key: 'taxpayerNum',
    title: '纳税人识别号',
    width: 215,
  },
  {
    dataIndex: 'energyCompany',
    ellipsis: true,
    key: 'energyCompany',
    title: '能源公司名称',
    width: 212,
  },
  {
    dataIndex: 'creator',
    ellipsis: true,
    key: 'creator',
    title: '创建人',
    width: 212,
  },
  { dataIndex: 'createTime', key: 'createTime', title: '创建时间', width: 117 },
];

const OPTIONAL_COLUMNS = [
  { key: 'submitter', label: '提交人' },
  { key: 'taxpayerNum', label: '纳税人识别号' },
  { key: 'energyCompany', label: '能源公司名称' },
  { key: 'creator', label: '创建人' },
  { key: 'createTime', label: '创建时间' },
] as const;

const DEFAULT_VISIBLE_KEYS = OPTIONAL_COLUMNS.map((column) => column.key);

/** 编号 / 组织编码 / 组织名称为固定列，其余 5 列可通过「列设置」显隐 */
const OPTIONAL_KEYS: string[] = OPTIONAL_COLUMNS.map((column) => column.key);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([
  ...DEFAULT_VISIBLE_KEYS,
]);

const dataColumns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter(
    (column) =>
      !OPTIONAL_KEYS.includes(String(column.key)) ||
      visibleKeys.value.includes(String(column.key)),
  ),
);

/** 行操作：源站为两个文字链接，删除用 Popconfirm（提示 / 请确认是否删除！/ No / Yes） */
function renderOperation(record: OrganRow) {
  return h('div', { class: 'flex items-center gap-2' }, [
    h(
      Button,
      {
        class: '!px-0',
        size: 'small',
        type: 'link',
        onClick: () => openEdit(record),
      },
      () => '编辑',
    ),
    h(
      Popconfirm,
      {
        cancelText: 'No',
        description: '请确认是否删除！',
        okText: 'Yes',
        onConfirm: () => removeRow(record),
        title: '提示',
      },
      {
        default: () =>
          h(
            Button,
            { class: '!px-0', danger: true, size: 'small', type: 'link' },
            () => '删除',
          ),
      },
    ),
  ]);
}

const columns = computed<TableColumnsType>(() => [
  ...dataColumns.value,
  {
    key: '__operation',
    title: '操作',
    width: 110,
    customRender: ({ record }: any) => renderOperation(record as OrganRow),
  },
]);

/** 源站列宽合计 1295（8 个数据列 1185 + 操作列 110），窄屏时表格内部横向滚动 */
const scrollX = computed(
  () =>
    dataColumns.value.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 110,
);

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  pageSize: 10,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  title: '结算组织',
  toolbarActions: [
    { key: 'create', label: '新建结算组织', type: 'primary' as const },
  ],
}));

/* ------------------------------- 新建 / 编辑 -------------------------------- */

const formOpen = ref(false);
const editingId = ref<null | number>(null);
const formRef = ref<FormInstance>();
const saving = ref(false);

const form = reactive({
  banks: [] as OrganBank[],
  code: '',
  name: '',
  number: '',
  submitter: '',
  taxpayerNum: '',
});

const rules = computed<Record<string, Rule[]>>(() => ({
  code: [
    { message: '请输入组织编码', required: true, trigger: 'blur' },
    { max: 20, message: '最多 20 个字符', trigger: 'blur' },
    {
      trigger: 'blur',
      validator: async (_rule: Rule, value: string) => {
        if (!value) return;
        const duplicated = rows.value.some(
          (row) => row.code === value.trim() && row.id !== editingId.value,
        );
        if (duplicated) {
          throw new Error('组织编码已存在');
        }
      },
    },
  ],
  name: [
    { message: '请输入组织名称', required: true, trigger: 'blur' },
    { max: 50, message: '最多 50 个字符', trigger: 'blur' },
  ],
  number: [{ message: '请输入编号', required: true, trigger: 'blur' }],
  taxpayerNum: [
    {
      message: '请输入 15-20 位大写字母或数字',
      pattern: /^[0-9A-Z]{15,20}$/,
      trigger: 'blur',
    },
  ],
}));

const dialogTitle = computed(() =>
  editingId.value ? '编辑结算组织' : '新建结算组织',
);

const bankColumns: TableColumnsType = [
  {
    key: 'bankType',
    title: '银行名称',
    width: '42%',
    customRender: ({ record }: any) =>
      h(Select as any, {
        class: 'w-full',
        options: BANK_OPTIONS,
        placeholder: '请选择',
        value: (record as OrganBank).bankType || undefined,
        'onUpdate:value': (value: string) => {
          record.bankType = value ?? '';
        },
      }),
  },
  {
    key: 'bankAccount',
    title: '银行账户',
    customRender: ({ record }: any) => {
      const target = form.banks.find(
        (item) => item.id === (record as OrganBank).id,
      );
      return h(Input, {
        placeholder: '请输入',
        value: (record as OrganBank).bankAccount,
        'onUpdate:value': (value: string) => {
          if (target) target.bankAccount = value;
        },
      });
    },
  },
  {
    key: 'operation',
    title: '操作',
    width: 64,
    customRender: ({ record }: any) =>
      h(
        Button,
        {
          class: '!px-0',
          danger: true,
          size: 'small',
          type: 'link',
          onClick: () => removeBank((record as OrganBank).id),
        },
        () => '删除',
      ),
  },
];

let bankSeed = 0;

function nextBankId() {
  bankSeed += 1;
  return Date.now() + bankSeed;
}

function addBank() {
  form.banks.push({ bankAccount: '', bankType: '', id: nextBankId() });
}

function removeBank(id: number) {
  form.banks = form.banks.filter((item) => item.id !== id);
}

function nextNumber() {
  const max = rows.value.reduce(
    (value, row) => Math.max(value, Number.parseInt(row.number, 10) || 0),
    0,
  );
  return String(max + 1).padStart(2, '0');
}

async function openCreate() {
  editingId.value = null;
  form.number = nextNumber();
  form.code = '';
  form.name = '';
  form.taxpayerNum = '';
  form.submitter = '';
  form.banks = [];
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function openEdit(row: OrganRow) {
  editingId.value = row.id;
  form.number = row.number;
  form.code = row.code;
  form.name = row.name;
  form.taxpayerNum = row.taxpayerNum === '-' ? '' : row.taxpayerNum;
  form.submitter = row.submitter === '-' ? '' : row.submitter;
  form.banks = row.banks.map((bank) => ({ ...bank }));
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function submitForm() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  saving.value = true;

  const payload = {
    banks: form.banks.map((bank) => ({ ...bank })),
    code: form.code.trim(),
    name: form.name.trim(),
    number: form.number.trim(),
    submitter: form.submitter.trim() || '-',
    taxpayerNum: form.taxpayerNum.trim().toUpperCase() || '-',
  };

  const id = editingId.value;
  if (id) {
    rows.value = rows.value.map((row) =>
      row.id === id ? { ...row, ...payload } : row,
    );
    message.success('结算组织已更新');
  } else {
    const nextId =
      rows.value.reduce((max, row) => Math.max(max, row.id), 0) + 1;
    rows.value = [
      {
        ...payload,
        createTime: dayjs().format('YYYY-MM-DD'),
        creator: ENERGY_COMPANY,
        energyCompany: ENERGY_COMPANY,
        id: nextId,
      },
      ...rows.value,
    ];
    message.success('结算组织已创建');
  }

  saving.value = false;
  formOpen.value = false;
}

function removeRow(row: OrganRow) {
  rows.value = rows.value.filter((item) => item.id !== row.id);
  message.success('删除成功');
}

/* ------------------------------ 工具栏 / 表头事件 ----------------------------- */

function handleToolbarAction(key: string) {
  if (key === 'create') {
    openCreate();
  }
}

function handleRefresh() {
  rows.value = createRows();
  message.success('刷新成功');
}

/* -------------------------------- 列设置 / 导出 ------------------------------- */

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
    '编号',
    '组织编码',
    '组织名称',
    '提交人',
    '纳税人识别号',
    '能源公司名称',
    '创建人',
    '创建时间',
  ];

  const body = rows.value.map((row) => [
    row.number,
    row.code,
    row.name,
    row.submitter,
    row.taxpayerNum,
    row.energyCompany,
    row.creator,
    row.createTime,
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
  link.download = `结算组织-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条结算组织`);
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
</script>

<template>
  <div class="system-organ-page">
    <ListPageView
      :config="config"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @toolbar-action="handleToolbarAction"
    />

    <!-- 新建 / 编辑结算组织（源站为全屏抽屉，字段与子表保持一致） -->
    <Modal
      v-model:open="formOpen"
      :confirm-loading="saving"
      :mask-closable="false"
      :title="dialogTitle"
      :width="720"
      cancel-text="取消"
      ok-text="保存"
      @ok="submitForm"
    >
      <Form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="pt-2"
        layout="vertical"
        @submit.prevent
      >
        <Form.Item label="编号" name="number">
          <Input
            v-model:value="form.number"
            :maxlength="10"
            allow-clear
            placeholder="请输入编号"
          />
        </Form.Item>

        <Form.Item label="组织编码" name="code">
          <Input
            v-model:value="form.code"
            :maxlength="20"
            allow-clear
            placeholder="请输入组织编码"
          />
        </Form.Item>

        <Form.Item label="组织名称" name="name">
          <Input
            v-model:value="form.name"
            :maxlength="50"
            allow-clear
            placeholder="请输入组织名称"
          />
        </Form.Item>

        <Form.Item label="纳税人识别号" name="taxpayerNum">
          <Input
            v-model:value="form.taxpayerNum"
            :maxlength="20"
            allow-clear
            placeholder="请输入纳税人识别号"
          />
        </Form.Item>

        <Form.Item label="提交人" name="submitter">
          <Input
            v-model:value="form.submitter"
            :maxlength="30"
            allow-clear
            placeholder="请输入提交人"
          />
        </Form.Item>

        <div class="text-sm font-medium">银行信息</div>
        <Table
          :columns="bankColumns"
          :data-source="form.banks"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="false"
          :row-key="'id'"
          class="mt-2"
          size="small"
        />
        <Button block class="mt-3" type="dashed" @click="addBank">
          <template #icon>
            <Plus class="size-4" />
          </template>
          添加一行数据
        </Button>
      </Form>
    </Modal>

    <!-- 列设置 -->
    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，编号 / 组织编码 / 组织名称 与操作为固定列。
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
.system-organ-page {
  min-width: 0;
}

/* 源站表头为浅蓝底贴图（searchBg.png），此处用同色系渐变近似，并保留 1px 浅灰分隔线 */
.system-organ-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th) {
  background: linear-gradient(180deg, #d7e9ff 0%, #e6f1ff 100%);
  border-inline-end: 1px solid #f0f0f0;
  color: #1f1f1f;
  font-weight: 600;
  padding: 12px 8px;
}

.system-organ-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:first-child) {
  border-start-start-radius: 6px;
  border-inline-start: 1px solid #f0f0f0;
}

.system-organ-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th::before) {
  display: none;
}

.system-organ-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
  border-inline-end: 1px solid #f0f0f0;
  padding: 12px 8px;
}

.system-organ-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td:first-child) {
  border-inline-start: 1px solid #f0f0f0;
}

.system-organ-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr:last-child > td) {
  border-bottom: 1px solid #f0f0f0;
}

/* 固定操作列需要不透明背景，避免横向滚动时透出内容 */
.system-organ-page :deep(.ant-table-cell-fix-right) {
  background: hsl(var(--card));
}

.system-organ-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.system-organ-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

@media (max-width: 640px) {
  /* 源站移动端把总条数单独一行右对齐，页码保持一行 */
  .system-organ-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }

  .system-organ-page :deep(.ant-table .ant-table-container) {
    overflow-x: auto;
  }
}
</style>
