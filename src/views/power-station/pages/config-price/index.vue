<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, nextTick, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Radio,
  Select,
  Switch,
  Tag,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationConfigPrice' });

type PriceType = '两部制' | '单一制';
type Voltage = '1-10千伏' | '110千伏' | '35千伏' | '220千伏';

interface PriceRow {
  /** 应用区域，形如 山西省太原市 */
  area: string;
  /** 基本电价（元/kVA·月），单一制为空 */
  basicPrice: any;
  /** 电度电价（元/kWh） */
  energyPrice: number;
  id: number;
  /** 执行月份 YYYY-MM */
  month: string;
  /** 月份中间日，仅用于共享筛选栏的月份范围比较 */
  monthDate: string;
  name: string;
  priceType: PriceType;
  remark: string;
  updateTime: string;
  voltage: Voltage;
}

interface PriceTypeConfig {
  enabled: boolean;
  name: PriceType;
  remark: string;
  voltages: Voltage[];
}

const VOLTAGE_TABS: Array<{
  field: string;
  label: string;
  value: Voltage;
}> = [
  { field: 'voltage', label: '1-10千伏', value: '1-10千伏' },
  { field: 'voltage', label: '110千伏', value: '110千伏' },
  { field: 'voltage', label: '35千伏', value: '35千伏' },
  { field: 'voltage', label: '220千伏', value: '220千伏' },
];

/** 与平台电站所在区域保持一致（山西 + 江苏） */
const AREA_SEEDS = [
  { city: '太原市', value: '山西省太原市' },
  { city: '晋中市', value: '山西省晋中市' },
  { city: '南通市', value: '江苏省南通市' },
  { city: '苏州市', value: '江苏省苏州市' },
  { city: '常州市', value: '江苏省常州市' },
  { city: '盐城市', value: '江苏省盐城市' },
  { city: '无锡市', value: '江苏省无锡市' },
  { city: '徐州市', value: '江苏省徐州市' },
] as const;

const MONTHS = [
  '2026-10',
  '2026-09',
  '2026-08',
  '2026-07',
  '2026-06',
  '2026-05',
  '2026-04',
  '2026-03',
  '2026-02',
  '2026-01',
] as const;

const VOLTAGE_PLAN: Array<{ count: number; voltage: Voltage }> = [
  { count: 18, voltage: '1-10千伏' },
  { count: 6, voltage: '110千伏' },
  { count: 9, voltage: '35千伏' },
  { count: 5, voltage: '220千伏' },
];

const BASE_ENERGY_PRICE: Record<Voltage, number> = {
  '1-10千伏': 0.6412,
  '110千伏': 0.6128,
  '220千伏': 0.5963,
  '35千伏': 0.6295,
};

const BASE_BASIC_PRICE: Record<Voltage, number> = {
  '1-10千伏': 30.5,
  '110千伏': 24,
  '220千伏': 21.5,
  '35千伏': 28,
};

const TWO_PART_SUFFIX = [
  '',
  '（代理购电）',
  '（含输配电价）',
  '',
  '（峰谷分时）',
] as const;

const SINGLE_SUFFIX = ['', '', '（峰谷分时）'] as const;

const REMARKS = [
  '按省发改委目录电价执行',
  '含政府性基金及附加',
  '每月 1 日起执行',
  '-',
  '代理购电价格，随电网月度公告调整',
] as const;

/** 构造本地演示数据：四个电压等级共 38 条，按月份由近到远排列 */
function createRows(): PriceRow[] {
  const rows: PriceRow[] = [];
  let id = 0;

  for (const plan of VOLTAGE_PLAN) {
    for (let index = 0; index < plan.count; index += 1) {
      const area = AREA_SEEDS[index % AREA_SEEDS.length]!;
      const month = MONTHS[Math.floor(index / 2) % MONTHS.length]!;
      const priceType: PriceType = index % 4 === 3 ? '单一制' : '两部制';
      const twoPart = priceType === '两部制';
      const suffix = twoPart
        ? TWO_PART_SUFFIX[
            (index + Math.floor(index / 2)) % TWO_PART_SUFFIX.length
          ]!
        : SINGLE_SUFFIX[index % SINGLE_SUFFIX.length]!;

      id += 1;
      rows.push({
        area: area.value,
        basicPrice: twoPart
          ? Number(
              (BASE_BASIC_PRICE[plan.voltage] + (index % 3) * 1.2).toFixed(2),
            )
          : null,
        energyPrice: Number(
          (BASE_ENERGY_PRICE[plan.voltage] + (index % 5) * 0.0027).toFixed(4),
        ),
        id,
        month,
        monthDate: `${month}-15`,
        name: `${area.city}${twoPart ? '两部制大工业电价' : '一般工商业电价'}${suffix}`,
        priceType,
        remark: REMARKS[index % REMARKS.length]!,
        updateTime: `${month}-${String((index % 5) + 2).padStart(2, '0')} 09:${String(
          (index * 7) % 60,
        ).padStart(2, '0')}:00`,
        voltage: plan.voltage,
      });
    }
  }

  return rows;
}

const rows = ref<PriceRow[]>(createRows());

/** 当前电价类型（对应源站工具栏「两部制」下拉的选中值） */
const activeType = ref<PriceType>('两部制');

/** 共享列表组件没有清空勾选的 API，批量删除后重挂载以同步选择状态 */
const viewKey = ref(0);

const priceTypes = ref<PriceTypeConfig[]>([
  {
    enabled: true,
    name: '两部制',
    remark: '基本电价 + 电度电价',
    voltages: ['1-10千伏', '110千伏', '35千伏', '220千伏'],
  },
  {
    enabled: true,
    name: '单一制',
    remark: '仅按电度电价计费',
    voltages: ['1-10千伏', '35千伏'],
  },
]);

const defaultType = ref<PriceType>('两部制');

const enabledTypeOptions = computed(() =>
  priceTypes.value
    .filter((item) => item.enabled)
    .map((item) => ({ label: item.name, value: item.name })),
);

const areaOptions = AREA_SEEDS.map((item) => ({
  label: item.value,
  value: item.value,
}));

const voltageOptions = VOLTAGE_TABS.map((item) => ({
  label: item.label,
  value: item.value,
}));

const typeRows = computed(() =>
  rows.value.filter((row) => row.priceType === activeType.value),
);

const filters: FilterField[] = [
  {
    fieldName: 'monthDate',
    key: 'month',
    label: '执行月份',
    type: 'monthRange',
  },
  {
    fieldName: 'area',
    key: 'area',
    label: '应用区域',
    placeholder: '请输入',
  },
];

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { danger: true, key: 'delete', label: '删除' },
];

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'name',
    ellipsis: true,
    key: 'name',
    title: '电价名称',
    width: 340,
  },
  { dataIndex: 'month', key: 'month', title: '执行月份', width: 150 },
  {
    dataIndex: 'area',
    ellipsis: true,
    key: 'area',
    title: '应用区域',
    width: 280,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'month', label: '执行月份' },
  { key: 'area', label: '应用区域' },
] as const;

const OPTIONAL_KEYS = new Set<string>(
  OPTIONAL_COLUMNS.map((column) => column.key),
);

const DEFAULT_VISIBLE_KEYS = OPTIONAL_COLUMNS.map((column) => column.key);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([
  ...DEFAULT_VISIBLE_KEYS,
]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter(
    (column) =>
      !OPTIONAL_KEYS.has(String(column.key)) ||
      visibleKeys.value.includes(String(column.key)),
  ),
);

/** 选择列（约 48px）与右侧固定的操作列（120px）由共享组件固定 */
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
  headerActions: [
    { key: 'type-manage', label: '电价类型管理' },
    { key: 'create', label: '新建电价', type: 'primary' },
  ],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: typeRows.value,
  scrollX: scrollX.value,
  selectable: true,
  tabs: VOLTAGE_TABS,
  title: '电价维护',
  toolbarActions: [
    { key: 'two-part', label: activeType.value },
    { key: 'batch-delete', label: '批量删除' },
  ],
}));

/* -------------------------------- 新建 / 编辑 -------------------------------- */

const formOpen = ref(false);
const editingId = ref<null | number>(null);
const formRef = ref<FormInstance>();

const form = reactive({
  area: undefined as string | undefined,
  basicPrice: null as any,
  energyPrice: null as any,
  month: undefined as Dayjs | undefined,
  name: '',
  priceType: '两部制' as PriceType,
  remark: '',
  voltage: '1-10千伏' as Voltage,
});

const rules = computed<Record<string, Rule[]>>(() => ({
  area: [{ message: '请选择应用区域', required: true, trigger: 'change' }],
  basicPrice:
    form.priceType === '两部制'
      ? [{ message: '请输入基本电价', required: true, trigger: 'change' }]
      : [],
  energyPrice: [
    { message: '请输入电度电价', required: true, trigger: 'change' },
  ],
  month: [{ message: '请选择执行月份', required: true, trigger: 'change' }],
  name: [
    { message: '请输入电价名称', required: true, trigger: 'blur' },
    { max: 40, message: '最多 40 个字符', trigger: 'blur' },
  ],
  priceType: [{ message: '请选择电价类型', required: true, trigger: 'change' }],
  voltage: [{ message: '请选择电压等级', required: true, trigger: 'change' }],
}));

const dialogTitle = computed(() => (editingId.value ? '编辑电价' : '新建电价'));

function resetForm() {
  form.name = '';
  form.month = undefined;
  form.area = undefined;
  form.voltage = '1-10千伏';
  form.priceType = activeType.value;
  form.energyPrice = null;
  form.basicPrice = null;
  form.remark = '';
}

async function openCreate() {
  editingId.value = null;
  resetForm();
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function openEdit(row: PriceRow) {
  editingId.value = row.id;
  form.name = row.name;
  form.month = dayjs(`${row.month}-01`);
  form.area = row.area;
  form.voltage = row.voltage;
  form.priceType = row.priceType;
  form.energyPrice = row.energyPrice;
  form.basicPrice = row.basicPrice;
  form.remark = row.remark === '-' ? '' : row.remark;
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

function handlePriceTypeChange() {
  if (form.priceType === '单一制') {
    form.basicPrice = null;
  }
}

async function submitForm() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const month = dayjs(form.month).format('YYYY-MM');
  const twoPart = form.priceType === '两部制';
  const payload = {
    area: form.area ?? '',
    basicPrice: twoPart ? (form.basicPrice ?? null) : null,
    energyPrice: form.energyPrice ?? 0,
    month,
    monthDate: `${month}-15`,
    name: form.name.trim(),
    priceType: form.priceType,
    remark: form.remark.trim() || '-',
    updateTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    voltage: form.voltage,
  };

  const id = editingId.value;
  if (id) {
    rows.value = rows.value.map((row) =>
      row.id === id ? { ...row, ...payload } : row,
    );
    message.success('电价已更新');
  } else {
    const nextId = rows.value.reduce((max, row) => Math.max(max, row.id), 0) + 1;
    rows.value = [{ ...payload, id: nextId }, ...rows.value];
    message.success('电价已创建');
  }

  formOpen.value = false;

  /* 保存的电价类型与当前列表不一致时自动切过去，避免“保存成功却看不到” */
  if (payload.priceType !== activeType.value) {
    activeType.value = payload.priceType;
    viewKey.value += 1;
  }
}

/* ------------------------------ 删除 / 批量删除 ------------------------------ */

function confirmDelete(row: PriceRow) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定删除电价「${row.name}」（${row.month} · ${row.area}）吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    onOk: () => {
      rows.value = rows.value.filter((item) => item.id !== row.id);
      message.success('删除成功');
    },
    title: '删除确认',
  });
}

function confirmBatchDelete(selectedRows: PriceRow[]) {
  if (selectedRows.length === 0) {
    message.warning('请先选择需要删除的电价');
    return;
  }

  Modal.confirm({
    cancelText: '取消',
    content: `已选择 ${selectedRows.length} 条电价，删除后不可恢复，确定继续吗？`,
    okText: '删除',
    okType: 'danger',
    onOk: () => {
      const ids = new Set(selectedRows.map((row) => row.id));
      rows.value = rows.value.filter((row) => !ids.has(row.id));
      viewKey.value += 1;
      message.success(`已删除 ${ids.size} 条电价`);
    },
    title: '批量删除',
  });
}

/* ------------------------------- 电价类型切换 -------------------------------- */

const typePickerOpen = ref(false);
const typeDraft = ref<PriceType>('两部制');

function openTypePicker() {
  typeDraft.value = activeType.value;
  typePickerOpen.value = true;
}

function applyPriceType() {
  if (typeDraft.value === activeType.value) {
    typePickerOpen.value = false;
    return;
  }

  activeType.value = typeDraft.value;
  viewKey.value += 1;
  typePickerOpen.value = false;
  message.success(`已切换为「${typeDraft.value}」电价`);
}

function typeRemark(name: PriceType) {
  return priceTypes.value.find((item) => item.name === name)?.remark ?? '';
}

/* ------------------------------- 电价类型管理 -------------------------------- */

const typeManageOpen = ref(false);

function setDefaultType(name: PriceType) {
  defaultType.value = name;
  message.success(`「${name}」已设为默认电价类型`);
}

function toggleType(name: PriceType) {
  const target = priceTypes.value.find((item) => item.name === name);
  if (!target) return;

  if (target.enabled && priceTypes.value.filter((item) => item.enabled).length === 1) {
    message.warning('至少保留一种启用的电价类型');
    return;
  }

  target.enabled = !target.enabled;

  if (!target.enabled) {
    if (defaultType.value === name) {
      const fallback = priceTypes.value.find((item) => item.enabled);
      if (fallback) defaultType.value = fallback.name;
    }
    if (activeType.value === name) {
      const fallback = priceTypes.value.find((item) => item.enabled);
      if (fallback) {
        activeType.value = fallback.name;
        viewKey.value += 1;
      }
    }
  }
}

/* ------------------------------ 工具栏 / 表头事件 ----------------------------- */

function handleHeaderAction(key: string) {
  if (key === 'create') {
    openCreate();
    return;
  }

  if (key === 'type-manage') {
    typeManageOpen.value = true;
  }
}

function handleToolbarAction(key: string, selectedRows: PriceRow[]) {
  if (key === 'two-part') {
    openTypePicker();
    return;
  }

  if (key === 'batch-delete') {
    confirmBatchDelete(selectedRows);
  }
}

function handleRowAction(key: string, row: PriceRow) {
  if (key === 'edit') {
    openEdit(row);
    return;
  }

  if (key === 'delete') {
    confirmDelete(row);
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
    '电价名称',
    '执行月份',
    '应用区域',
    '电压等级',
    '电价类型',
    '电度电价(元/kWh)',
    '基本电价(元/kVA·月)',
    '备注',
  ];

  const body = typeRows.value.map((row) => [
    row.name,
    row.month,
    row.area,
    row.voltage,
    row.priceType,
    row.energyPrice.toFixed(4),
    row.basicPrice === null ? '-' : row.basicPrice.toFixed(2),
    row.remark,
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
  link.download = `电价维护-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${typeRows.value.length} 条电价数据`);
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
  <div class="config-price-page">
    <ListPageView
      :key="viewKey"
      :config="config"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
      @toolbar-action="handleToolbarAction"
    />

    <!-- 新建 / 编辑电价 -->
    <Modal
      v-model:open="formOpen"
      :mask-closable="false"
      :ok-text="'保存'"
      :title="dialogTitle"
      :width="640"
      cancel-text="取消"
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
        <Form.Item
          label="电价名称"
          name="name"
          :rules="rules.name"
        >
          <Input
            v-model:value="form.name"
            :maxlength="40"
            allow-clear
            placeholder="请输入电价名称"
          />
        </Form.Item>

        <div class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
          <Form.Item label="执行月份" name="month" :rules="rules.month">
            <DatePicker
              v-model:value="form.month"
              class="w-full"
              picker="month"
              placeholder="请选择执行月份"
            />
          </Form.Item>
          <Form.Item label="应用区域" name="area" :rules="rules.area">
            <Select
              v-model:value="form.area"
              :options="areaOptions"
              allow-clear
              placeholder="请选择应用区域"
              show-search
            />
          </Form.Item>
          <Form.Item label="电压等级" name="voltage" :rules="rules.voltage">
            <Select
              v-model:value="form.voltage"
              :options="voltageOptions"
              placeholder="请选择电压等级"
            />
          </Form.Item>
          <Form.Item
            label="电价类型"
            name="priceType"
            :rules="rules.priceType"
          >
            <Select
              v-model:value="form.priceType"
              :options="enabledTypeOptions"
              placeholder="请选择电价类型"
              @change="handlePriceTypeChange"
            />
          </Form.Item>
          <Form.Item
            label="电度电价（元/kWh）"
            name="energyPrice"
            :rules="rules.energyPrice"
          >
            <InputNumber
              v-model:value="form.energyPrice"
              :min="0"
              :precision="4"
              :step="0.0001"
              class="!w-full"
              placeholder="请输入电度电价"
            />
          </Form.Item>
          <Form.Item
            v-if="form.priceType === '两部制'"
            label="基本电价（元/kVA·月）"
            name="basicPrice"
            :rules="rules.basicPrice"
          >
            <InputNumber
              v-model:value="form.basicPrice"
              :min="0"
              :precision="2"
              :step="0.5"
              class="!w-full"
              placeholder="请输入基本电价"
            />
          </Form.Item>
        </div>

        <Form.Item label="备注" name="remark">
          <Input.TextArea
            v-model:value="form.remark"
            :maxlength="60"
            :rows="2"
            placeholder="选填，例如电价执行依据"
            show-count
          />
        </Form.Item>
      </Form>
    </Modal>

    <!-- 电价类型（工具栏「两部制」按钮） -->
    <Modal
      v-model:open="typePickerOpen"
      :width="440"
      cancel-text="取消"
      ok-text="应用"
      title="电价类型"
      @ok="applyPriceType"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        切换后列表仅展示所选电价类型的电价方案，页签电压等级保持不变。
      </p>
      <Radio.Group v-model:value="typeDraft" class="!block">
        <div class="flex flex-col gap-3">
          <Radio
            v-for="option in enabledTypeOptions"
            :key="option.value"
            :value="option.value"
          >
            <span class="font-medium">{{ option.label }}</span>
            <span class="text-muted-foreground ml-2 text-xs">
              {{ typeRemark(option.value) }}
            </span>
          </Radio>
        </div>
      </Radio.Group>
    </Modal>

    <!-- 电价类型管理 -->
    <Modal
      v-model:open="typeManageOpen"
      :footer="null"
      :width="600"
      title="电价类型管理"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        维护平台可用的电价类型；「两部制」按基本电价 + 电度电价计费，「单一制」仅按电度电价计费。停用后该类型不再出现在新建电价与切换列表中。
      </p>

      <div class="type-list">
        <div
          v-for="item in priceTypes"
          :key="item.name"
          class="type-row"
        >
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium">{{ item.name }}</span>
              <Tag v-if="defaultType === item.name" color="blue">默认</Tag>
              <span class="text-muted-foreground text-xs">{{ item.remark }}</span>
            </div>
            <div class="text-muted-foreground mt-1 text-xs">
              适用电压等级：{{ item.voltages.join(' / ') }}
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-3">
            <Button
              v-if="defaultType !== item.name"
              size="small"
              type="link"
              @click="setDefaultType(item.name)"
            >
              设为默认
            </Button>
            <Switch
              :checked="item.enabled"
              checked-children="启用"
              size="small"
              un-checked-children="停用"
              @change="toggleType(item.name)"
            />
          </div>
        </div>
      </div>

      <div class="mt-4 flex justify-end">
        <Button type="primary" @click="typeManageOpen = false">完成</Button>
      </div>
    </Modal>

    <!-- 列设置 -->
    <Modal
      v-model:open="columnSettingOpen"
      :width="420"
      title="列设置"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，电价名称与操作为固定列。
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
.config-price-page {
  min-width: 0;
}

/* 表头浅蓝渐变、单元格 1px 浅灰分隔线，贴近源站 */
.config-price-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th) {
  background: linear-gradient(180deg, #d7e9ff 0%, #e6f1ff 100%);
  border-inline-end: 1px solid #f0f0f0;
  color: #1f1f1f;
  font-weight: 500;
  padding: 12px 16px;
}

.config-price-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:first-child) {
  border-start-start-radius: 6px;
  border-inline-start: 1px solid #f0f0f0;
}

.config-price-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th::before) {
  display: none;
}

.config-price-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
  border-inline-end: 1px solid #f0f0f0;
  padding: 12px 16px;
}

.config-price-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td:first-child) {
  border-inline-start: 1px solid #f0f0f0;
}

/* 固定操作列需要不透明背景，避免横向滚动时透出内容 */
.config-price-page :deep(.ant-table-cell-fix-right) {
  background: hsl(var(--card));
}

.config-price-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.config-price-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

/* 电价类型管理弹窗中的类型行 */
.type-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.type-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  background: hsl(var(--muted) / 60%);
  border-radius: 8px;
}

@media (max-width: 640px) {
  /* 源站移动端保留每页条数选择，覆盖 Ant Design 的窄屏隐藏规则 */
  .config-price-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .config-price-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }

  .config-price-page :deep(.ant-table .ant-table-container) {
    overflow-x: auto;
  }
}
</style>
