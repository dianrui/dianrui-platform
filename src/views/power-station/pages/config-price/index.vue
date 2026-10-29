<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type {
  PriceCategory,
  PriceRow,
  PriceTypeConfig,
  RegionOption,
  RegionTreeNode,
} from './api';

import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';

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
  Table,
  Tabs,
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  createPrice,
  createPriceType,
  deletePrices,
  fetchPriceDetail,
  fetchPriceTypes,
  fetchRegionTree,
  queryAllPrices,
  queryPrices,
  removePriceType,
  updatePrice,
  updatePriceType,
} from './api';
import ListView from '../../components/list-view.vue';

defineOptions({ name: 'PowerStationConfigPrice' });

const BINARY: PriceCategory = 'BINARY_SYSTEM_KILO_VOLT';
const UNITARY: PriceCategory = 'UNITARY_SYSTEM_KILO_VOLT';

const CATEGORY_OPTIONS: Array<{ label: string; value: PriceCategory }> = [
  { label: '两部制', value: BINARY },
  { label: '单一制', value: UNITARY },
];

/** 电价类型（页签）与区域树均由真实接口加载 */
const priceTypes = ref<PriceTypeConfig[]>([]);
const regionTree = ref<RegionTreeNode[]>([]);
const regionOptions = ref<RegionOption[]>([]);
const regionNameMap = ref<Map<string, string>>(new Map());

/** 列表状态：数据、总数、分页与筛选全部由接口驱动 */
const rows = ref<PriceRow[]>([]);
const total = ref(0);
const loading = ref(false);
const saving = ref(false);
const pager = reactive({ current: 1, pageSize: 10 });
const query = reactive<{ area: string; month?: Dayjs }>({
  area: '',
  month: undefined,
});

/** 当前两级分类（源站页签左侧的下拉） */
const activeCategory = ref<PriceCategory>(BINARY);
/** 当前电压等级页签（源站页签 key 为电价类型 uuid） */
const activeTypeId = ref<string>('');

function typesOf(category: PriceCategory) {
  return priceTypes.value
    .filter((item) => item.category === category)
    .slice()
    .sort(
      (left, right) =>
        left.sort - right.sort || left.name.localeCompare(right.name),
    );
}

const categoryTypes = computed(() => typesOf(activeCategory.value));

const typeTabs = computed(() =>
  categoryTypes.value.map((item) => ({ label: item.name, value: item.uuid })),
);

const typeRows = computed(() => rows.value);

/** 列表视图实例：批量删除后清空表格勾选 */
const listViewRef = ref<InstanceType<typeof ListView> | null>(null);

/** 切换两级分类时同步切换到该分类下的第一个电压页签 */
function selectCategory(category: PriceCategory, typeId?: string) {
  activeCategory.value = category;
  const list = typesOf(category);
  activeTypeId.value =
    typeId && list.some((item) => item.uuid === typeId)
      ? typeId
      : (list[0]?.uuid ?? '');
}

function handleCategoryChange(value: unknown) {
  if (value === BINARY || value === UNITARY) {
    selectCategory(value as PriceCategory);
  }
}

const filters: FilterField[] = [
  {
    fieldName: 'month',
    key: 'month',
    label: '执行月份',
    type: 'month',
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

const config = computed<Omit<ListPageConfig, 'rows'>>(() => ({
  columns: columns.value,
  filters,
  headerActions: [
    { key: 'type-manage', label: '电价类型管理' },
    { key: 'create', label: '新建电价', type: 'primary' },
  ],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  scrollX: scrollX.value,
  selectable: true,
  tabs: typeTabs.value,
  title: '电价维护',
  toolbarActions: [{ key: 'batch-delete', label: '批量删除' }],
}));

/* -------------------------------- 数据加载 -------------------------------- */

async function fetchRows() {
  if (!activeTypeId.value) {
    rows.value = [];
    total.value = 0;
    return;
  }

  loading.value = true;
  try {
    const result = await queryPrices(
      {
        area: query.area || undefined,
        current: pager.current,
        electricityType: activeTypeId.value,
        month: query.month ? dayjs(query.month).format('YYYY-MM') : undefined,
        pageSize: pager.pageSize,
      },
      priceTypes.value,
      regionNameMap.value,
    );
    rows.value = result.items;
    total.value = result.total;
  } catch {
    // 请求失败时清空列表，错误提示由请求拦截器统一处理
    rows.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

async function loadTypes() {
  try {
    const list = await fetchPriceTypes();
    priceTypes.value = list;
  } catch {
    priceTypes.value = [];
  }
  if (!priceTypes.value.some((item) => item.uuid === activeTypeId.value)) {
    selectCategory(activeCategory.value);
  }
}

async function loadRegions() {
  try {
    const result = await fetchRegionTree();
    regionTree.value = result.tree;
    regionOptions.value = result.options;
    regionNameMap.value = result.nameMap;
  } catch {
    // 区域接口失败（已内置重试）时保持空树，错误提示由请求拦截器统一处理
  }
}

function handleSearch(values: Record<string, any>) {
  query.month = values.month ? dayjs(values.month) : undefined;
  query.area = String(values.area ?? '').trim();
  pager.current = 1;
  fetchRows();
}

function handlePageChange(page: number, size: number) {
  pager.current = page;
  pager.pageSize = size;
  fetchRows();
}

async function handleRefresh() {
  await Promise.all([loadTypes(), fetchRows()]);
  message.success('刷新成功');
}

watch(activeTypeId, () => {
  pager.current = 1;
  fetchRows();
});

onMounted(async () => {
  await Promise.all([loadTypes(), loadRegions()]);
  if (!activeTypeId.value) {
    selectCategory(activeCategory.value);
  }
});

/* -------------------------------- 新建 / 编辑 -------------------------------- */

const REGION_OPTION_MAP = computed(
  () => new Map(regionOptions.value.map((option) => [option.key, option])),
);

const formOpen = ref(false);
const editingId = ref<null | string>(null);
const formRef = ref<FormInstance>();

const form = reactive({
  additionalFees: undefined as number | undefined,
  electricityType: '',
  flatConfig: undefined as number | undefined,
  month: undefined as Dayjs | undefined,
  name: '',
  peakConfig: undefined as number | undefined,
  tipConfig: undefined as number | undefined,
  valleyConfig: undefined as number | undefined,
  whetherToExecute: undefined as '否' | '是' | undefined,
});

const checkedRegionKeys = ref<string[]>([]);
const expandedRegionKeys = ref<string[]>([]);

/**
 * 已选区域：只展示勾选层级最高的节点。
 * 例如整市勾选时展示「山西省太原市」，单独勾选区县时展示「山西省太原市迎泽区」。
 */
const selectedRegions = computed(() => {
  const checked = new Set(checkedRegionKeys.value);
  return regionOptions.value.filter(
    (option) =>
      checked.has(option.key) &&
      !option.parentKeys.some((key) => checked.has(key)),
  );
});

const typeSelectOptions = computed(() =>
  CATEGORY_OPTIONS.map((category) => ({
    label: category.label,
    options: typesOf(category.value).map((item) => ({
      label: item.name,
      value: item.uuid,
    })),
  })).filter((group) => group.options.length > 0),
);

const rules = computed<Record<string, Rule[]>>(() => ({
  additionalFees: [
    { message: '请输入政府性基金及附加费用', required: true, trigger: 'change' },
  ],
  electricityType: [
    { message: '请选择电价类型', required: true, trigger: 'change' },
  ],
  month: [{ message: '请选择执行月份', required: true, trigger: 'change' }],
  name: [{ max: 40, message: '最多 40 个字符', trigger: 'blur' }],
  whetherToExecute: [
    { message: '请选择是否执行尖峰电价', required: true, trigger: 'change' },
  ],
}));

const dialogTitle = computed(() => (editingId.value ? '编辑电价' : '新建电价'));

const defaultExpandedRegions = computed(() =>
  regionTree.value.map((node) => node.key),
);

function expandForRegions(keys: string[]) {
  const expanded = new Set<string>(defaultExpandedRegions.value);
  for (const key of keys) {
    const option = REGION_OPTION_MAP.value.get(key);
    if (!option) continue;
    option.parentKeys.forEach((parentKey) => expanded.add(parentKey));
    if (option.hasChildren) expanded.add(key);
  }
  expandedRegionKeys.value = [...expanded];
}

function resetForm() {
  form.additionalFees = undefined;
  form.electricityType =
    activeTypeId.value || priceTypes.value[0]?.uuid || '';
  form.flatConfig = undefined;
  form.month = undefined;
  form.name = '';
  form.peakConfig = undefined;
  form.tipConfig = undefined;
  form.valleyConfig = undefined;
  form.whetherToExecute = undefined;
  checkedRegionKeys.value = [];
  expandedRegionKeys.value = [...defaultExpandedRegions.value];
}

async function openCreate() {
  editingId.value = null;
  resetForm();
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

function fillForm(row: PriceRow) {
  form.additionalFees = row.additionalFees ?? undefined;
  form.electricityType = row.electricityType || activeTypeId.value;
  form.flatConfig = row.flatConfig ?? undefined;
  form.month = row.month ? dayjs(`${row.month}-01`) : undefined;
  form.name = row.name;
  form.peakConfig = row.peakConfig ?? undefined;
  form.tipConfig = row.tipConfig ?? undefined;
  form.valleyConfig = row.valleyConfig ?? undefined;
  form.whetherToExecute = row.whetherToExecute;
  checkedRegionKeys.value = [...row.regionUuids];
  expandForRegions(checkedRegionKeys.value);
}

async function openEdit(row: PriceRow) {
  editingId.value = row.id;
  let detail = row;
  try {
    const remote = await fetchPriceDetail(
      row.id,
      priceTypes.value,
      regionNameMap.value,
    );
    if (remote) {
      detail = remote;
    }
  } catch {
    // 详情接口失败时退回列表行数据
  }
  fillForm(detail);
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

function handleRegionExpand(keys: Array<number | string>) {
  expandedRegionKeys.value = keys.map((key) => String(key));
}

function handleRegionCheck(
  keys: Array<number | string> | { checked: Array<number | string> },
) {
  checkedRegionKeys.value = (
    Array.isArray(keys) ? keys : (keys.checked ?? [])
  ).map((key) => String(key));
}

function typeName(uuid: string) {
  return priceTypes.value.find((item) => item.uuid === uuid)?.name ?? '';
}

async function submitForm() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const regions = selectedRegions.value;
  if (regions.length === 0) {
    message.warning('请选择电价区域');
    return;
  }

  const type = priceTypes.value.find(
    (item) => item.uuid === form.electricityType,
  );
  if (!type) {
    message.warning('请选择电价类型');
    return;
  }

  const month = dayjs(form.month).format('YYYY-MM');
  const firstRegion = regions[0]!;
  const location = `${firstRegion.cityTitle ?? firstRegion.title}${
    firstRegion.districtTitle ?? ''
  }`;
  const autoName = `${location}${type.name}电价`;

  const payload: Partial<PriceRow> = {
    additionalFees: Number(form.additionalFees ?? 0),
    electricityType: type.uuid,
    flatConfig: form.flatConfig ?? null,
    month,
    name: form.name.trim() || autoName,
    peakConfig: form.peakConfig ?? null,
    regionUuids: checkedRegionKeys.value.filter((key) =>
      REGION_OPTION_MAP.value.has(key),
    ),
    tipConfig: form.tipConfig ?? null,
    valleyConfig: form.valleyConfig ?? null,
    whetherToExecute: form.whetherToExecute ?? '否',
  };

  saving.value = true;
  try {
    if (editingId.value) {
      await updatePrice(editingId.value, payload);
      message.success('电价已更新');
    } else {
      await createPrice(payload);
      message.success('电价已创建');
    }
  } catch {
    return;
  } finally {
    saving.value = false;
  }

  formOpen.value = false;
  /* 保存的类型与当前页签不一致时自动切过去，避免“保存成功却看不到” */
  const tabChanged =
    activeCategory.value !== type.category || activeTypeId.value !== type.uuid;
  selectCategory(type.category, type.uuid);
  if (!tabChanged) {
    pager.current = 1;
    await fetchRows();
  }
}

/* ------------------------------ 删除 / 批量删除 ------------------------------ */

function confirmDelete(row: PriceRow) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定删除电价「${row.name}」（${row.month} · ${row.area}）吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    async onOk() {
      await deletePrices([row.id]);
      if (rows.value.length === 1 && pager.current > 1) {
        pager.current -= 1;
      }
      message.success('删除成功');
      await fetchRows();
    },
    title: '删除确认',
  });
}

async function confirmBatchDelete(selectedRows: PriceRow[]) {
  if (selectedRows.length === 0) {
    message.warning('请先选择需要删除的电价');
    return;
  }

  Modal.confirm({
    cancelText: '取消',
    content: `已选择 ${selectedRows.length} 条电价，删除后不可恢复，确定继续吗？`,
    okText: '删除',
    okType: 'danger',
    async onOk() {
      await deletePrices(selectedRows.map((row) => row.id));
      listViewRef.value?.resetSelection();
      pager.current = 1;
      message.success(`已删除 ${selectedRows.length} 条电价`);
      await fetchRows();
    },
    title: '批量删除',
  });
}

/* ------------------------------- 电价类型管理 -------------------------------- */

const typeManageOpen = ref(false);
const manageCategory = ref<PriceCategory>(BINARY);
const NEW_TYPE_UUID = '__new__';
const editingUuid = ref('');
const newDraft = ref(false);
const draftName = ref('');
const draftSort = ref(1);

const manageColumns: TableColumnsType = [
  { dataIndex: 'name', key: 'name', title: '名称' },
  { dataIndex: 'sort', key: 'sort', title: '排序', width: 80 },
  { key: 'operation', title: '操作', width: 150 },
];

function nextSort() {
  return (
    typesOf(manageCategory.value).reduce(
      (max, item) => Math.max(max, item.sort),
      0,
    ) + 1
  );
}

const manageRows = computed(() => {
  const list: PriceTypeConfig[] = typesOf(manageCategory.value).map((item) => ({
    ...item,
  }));
  if (newDraft.value) {
    list.push({
      category: manageCategory.value,
      id: '',
      name: '',
      sort: nextSort(),
      uuid: NEW_TYPE_UUID,
    });
  }
  return list;
});

function openTypeManage() {
  manageCategory.value = activeCategory.value;
  cancelEdit();
  typeManageOpen.value = true;
}

function handleManageCategoryChange() {
  cancelEdit();
}

function startEdit(record: Record<string, any>) {
  editingUuid.value = String(record.uuid);
  newDraft.value = false;
  draftName.value = String(record.name ?? '');
  draftSort.value = Number(record.sort) || 1;
}

function startCreate() {
  if (editingUuid.value) {
    cancelEdit();
  }
  newDraft.value = true;
  editingUuid.value = NEW_TYPE_UUID;
  draftName.value = '';
  draftSort.value = nextSort();
}

function cancelEdit() {
  editingUuid.value = '';
  newDraft.value = false;
  draftName.value = '';
  draftSort.value = 1;
}

async function saveEdit() {
  if (!editingUuid.value) return;

  const name = draftName.value.trim();
  if (!name) {
    message.warning('名称不能为空');
    return;
  }

  const duplicate = priceTypes.value.some(
    (item) =>
      item.uuid !== editingUuid.value &&
      item.category === manageCategory.value &&
      item.name === name,
  );
  if (duplicate) {
    message.warning('该电价类型已存在');
    return;
  }

  const sort = Math.max(1, Math.round(Number(draftSort.value) || 1));
  try {
    if (editingUuid.value === NEW_TYPE_UUID) {
      await createPriceType({ category: manageCategory.value, name, sort });
    } else {
      const target = priceTypes.value.find(
        (item) => item.uuid === editingUuid.value,
      );
      if (!target) return;
      await updatePriceType({ ...target, name, sort });
    }
  } catch {
    return;
  }

  cancelEdit();
  await loadTypes();
  message.success('保存成功！');
}

function deleteType(record: Record<string, any>) {
  if (record.uuid === NEW_TYPE_UUID) {
    cancelEdit();
    return;
  }

  if (typesOf(record.category).length <= 1) {
    message.warning('至少保留一种电价类型');
    return;
  }

  Modal.confirm({
    cancelText: '取消',
    content: `确定删除电价类型「${record.name}」吗？删除后不可恢复。`,
    okText: '删除',
    okType: 'danger',
    async onOk() {
      await removePriceType(String(record.id));
      if (activeTypeId.value === record.uuid) {
        selectCategory(activeCategory.value);
      }
      message.success('删除成功！');
      await loadTypes();
    },
    title: '删除确认',
  });
}

/* ------------------------------ 工具栏 / 表头事件 ----------------------------- */

function handleHeaderAction(key: string) {
  if (key === 'create') {
    openCreate();
    return;
  }

  if (key === 'type-manage') {
    openTypeManage();
  }
}

function handleToolbarAction(key: string, selectedRows: PriceRow[]) {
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

async function exportCsv() {
  const header = [
    '电价名称',
    '执行月份',
    '应用区域',
    '电价类型',
    '政府性基金及附加费用(元/kWh)',
    '尖峰电价',
    '尖值电价(元/kWh)',
    '峰值电价(元/kWh)',
    '平值电价(元/kWh)',
    '谷值电价(元/kWh)',
  ];

  let exported = rows.value;
  try {
    const result = await queryAllPrices(
      {
        area: query.area || undefined,
        electricityType: activeTypeId.value || undefined,
        month: query.month ? dayjs(query.month).format('YYYY-MM') : undefined,
      },
      priceTypes.value,
      regionNameMap.value,
    );
    exported = result.items;
  } catch {
    // 导出接口失败时退回当前页数据
  }

  const body = exported.map((row) => [
    row.name,
    row.month,
    row.area,
    typeName(row.electricityType),
    row.additionalFees.toFixed(4),
    row.whetherToExecute,
    row.tipConfig === null ? '-' : row.tipConfig.toFixed(4),
    row.peakConfig === null ? '-' : row.peakConfig.toFixed(4),
    row.flatConfig === null ? '-' : row.flatConfig.toFixed(4),
    row.valleyConfig === null ? '-' : row.valleyConfig.toFixed(4),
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
  message.success(`已导出 ${exported.length} 条电价数据`);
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
}</script>

<template>
  <div class="config-price-page">
    <ListView
      ref="listViewRef"
      v-model:active-tab="activeTypeId"
      :config="config"
      :loading="loading"
      :rows="typeRows"
      :total="total"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @page-change="handlePageChange"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
      @search="handleSearch"
      @toolbar-action="handleToolbarAction"
    >
      <template #tab-extra>
        <Select
          :options="CATEGORY_OPTIONS"
          :value="activeCategory"
          class="tab-category-select"
          @change="handleCategoryChange"
        />
      </template>
    </ListView>

    <!-- 新建 / 编辑电价：左电价区域 + 右电价信息，字段顺序与源站电价编辑页一致 -->
    <Modal
      v-model:open="formOpen"
      :body-style="{ maxHeight: '68vh', overflowY: 'auto' }"
      :confirm-loading="saving"
      :mask-closable="false"
      :ok-text="'保存'"
      :title="dialogTitle"
      :width="980"
      cancel-text="取消"
      @ok="submitForm"
    >
      <div class="price-form-layout">
        <div class="price-region-panel">
          <div class="price-region-title">电价区域</div>
          <div class="price-region-tree">
            <Tree
              :checked-keys="checkedRegionKeys"
              :expanded-keys="expandedRegionKeys"
              :selectable="false"
              :tree-data="regionTree"
              checkable
              @check="handleRegionCheck"
              @expand="handleRegionExpand"
            />
          </div>
          <div class="price-region-summary">
            已选 {{ selectedRegions.length }} 个区域
          </div>
        </div>

        <div class="price-form-main">
          <div class="price-form-section-title">电价信息</div>
          <Form
            ref="formRef"
            :model="form"
            :rules="rules"
            layout="vertical"
            @submit.prevent
          >
            <div class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
              <Form.Item
                label="电价类型"
                name="electricityType"
                :rules="rules.electricityType"
              >
                <Select
                  v-model:value="form.electricityType"
                  :options="typeSelectOptions"
                  placeholder="请选择电价类型"
                />
              </Form.Item>

              <Form.Item label="电价名称" name="name" :rules="rules.name">
                <Input
                  v-model:value="form.name"
                  :maxlength="40"
                  allow-clear
                  placeholder="自动生成"
                />
              </Form.Item>

              <Form.Item
                label="政府性基金及附加费用"
                name="additionalFees"
                :rules="rules.additionalFees"
              >
                <div class="price-money-field">
                  <InputNumber
                    v-model:value="form.additionalFees"
                    :min="0"
                    :precision="4"
                    :step="0.0001"
                    class="!w-full"
                    placeholder="请输入"
                  />
                  <span class="price-money-unit">元/kWh</span>
                </div>
              </Form.Item>

              <Form.Item
                label="执行月份"
                name="month"
                :rules="rules.month"
              >
                <DatePicker
                  v-model:value="form.month"
                  class="w-full"
                  picker="month"
                  placeholder="请选择执行月份"
                />
              </Form.Item>
            </div>

            <Form.Item
              label="尖峰电价"
              name="whetherToExecute"
              :rules="rules.whetherToExecute"
            >
              <Radio.Group v-model:value="form.whetherToExecute">
                <Radio value="是">是</Radio>
                <Radio value="否">否</Radio>
              </Radio.Group>
            </Form.Item>

            <div class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
              <Form.Item label="尖值电价" name="tipConfig">
                <div class="price-money-field">
                  <InputNumber
                    v-model:value="form.tipConfig"
                    :min="0"
                    :precision="4"
                    :step="0.0001"
                    class="!w-full"
                    placeholder="请输入"
                  />
                  <span class="price-money-unit">元/kWh</span>
                </div>
              </Form.Item>

              <Form.Item label="峰值电价" name="peakConfig">
                <div class="price-money-field">
                  <InputNumber
                    v-model:value="form.peakConfig"
                    :min="0"
                    :precision="4"
                    :step="0.0001"
                    class="!w-full"
                    placeholder="请输入"
                  />
                  <span class="price-money-unit">元/kWh</span>
                </div>
              </Form.Item>

              <Form.Item label="平值电价" name="flatConfig">
                <div class="price-money-field">
                  <InputNumber
                    v-model:value="form.flatConfig"
                    :min="0"
                    :precision="4"
                    :step="0.0001"
                    class="!w-full"
                    placeholder="请输入"
                  />
                  <span class="price-money-unit">元/kWh</span>
                </div>
              </Form.Item>

              <Form.Item label="谷值电价" name="valleyConfig">
                <div class="price-money-field">
                  <InputNumber
                    v-model:value="form.valleyConfig"
                    :min="0"
                    :precision="4"
                    :step="0.0001"
                    class="!w-full"
                    placeholder="请输入"
                  />
                  <span class="price-money-unit">元/kWh</span>
                </div>
              </Form.Item>
            </div>
          </Form>
        </div>
      </div>
    </Modal>

    <!-- 电价类型管理：与源站一致，按两部制/单一制分页签维护名称与排序 -->
    <Modal
      v-model:open="typeManageOpen"
      :footer="null"
      :width="640"
      title="电价类型管理"
    >
      <Tabs
        v-model:active-key="manageCategory"
        size="small"
        @change="handleManageCategoryChange"
      >
        <Tabs.TabPane key="BINARY_SYSTEM_KILO_VOLT" tab="两部制" />
        <Tabs.TabPane key="UNITARY_SYSTEM_KILO_VOLT" tab="单一制" />
      </Tabs>

      <Table
        :columns="manageColumns"
        :data-source="manageRows"
        :pagination="false"
        :row-key="'uuid'"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <Input
              v-if="editingUuid === record.uuid"
              v-model:value="draftName"
              :maxlength="20"
              placeholder="请输入名称"
              size="small"
            />
            <span v-else>{{ record.name }}</span>
          </template>

          <template v-else-if="column.key === 'sort'">
            <InputNumber
              v-if="editingUuid === record.uuid"
              v-model:value="draftSort"
              :min="1"
              :precision="0"
              class="!w-full"
              size="small"
            />
            <span v-else>{{ record.sort }}</span>
          </template>

          <template v-else-if="column.key === 'operation'">
            <div class="flex items-center gap-1">
              <template v-if="editingUuid === record.uuid">
                <Button size="small" type="link" @click="saveEdit">保存</Button>
                <Button size="small" type="link" @click="cancelEdit">取消</Button>
                <Button
                  danger
                  size="small"
                  type="link"
                  @click="deleteType(record)"
                >
                  删除
                </Button>
              </template>
              <Button
                v-else
                size="small"
                type="link"
                @click="startEdit(record)"
              >
                编辑
              </Button>
            </div>
          </template>
        </template>
      </Table>

      <Button
        :disabled="Boolean(editingUuid) && !newDraft"
        block
        class="mt-3"
        type="dashed"
        @click="startCreate"
      >
        新增电价类型
      </Button>

      <p class="text-muted-foreground mt-3 text-xs">
        电价类型即电价维护列表上方的电压等级页签，排序值越小越靠前。
      </p>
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

/* 源站表头左侧的「两部制 / 单一制」下拉 */
.tab-category-select {
  width: 120px;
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

/* 新建 / 编辑电价：左侧电价区域树 + 右侧电价信息表单 */
.price-form-layout {
  display: flex;
  gap: 20px;
  align-items: stretch;
}

.price-region-panel {
  display: flex;
  flex: 0 0 260px;
  flex-direction: column;
  width: 260px;
  padding: 12px;
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
}

.price-region-title,
.price-form-section-title {
  margin-bottom: 10px;
  font-weight: 600;
}

.price-region-tree {
  flex: 1;
  height: 360px;
  overflow: auto;
}

.price-region-summary {
  padding-top: 8px;
  color: hsl(var(--muted-foreground));
  font-size: 12px;
  border-top: 1px solid hsl(var(--border));
}

.price-form-main {
  flex: 1;
  min-width: 0;
}

.price-money-field {
  display: flex;
  gap: 6px;
  align-items: center;
}

.price-money-unit {
  flex: 0 0 auto;
  color: hsl(var(--muted-foreground));
  font-size: 12px;
}

@media (max-width: 768px) {
  .price-form-layout {
    flex-direction: column;
  }

  .price-region-panel {
    flex: 0 0 auto;
    width: 100%;
  }

  .price-region-tree {
    height: 180px;
  }
}

@media (max-width: 640px) {
  /* 移动端把「两部制 / 单一制」与图标放一行，页签独占下一行，避免页签被折叠 */
  .config-price-page :deep(.list-card-head) {
    flex-wrap: wrap;
  }

  .config-price-page :deep(.list-tab-extra) {
    order: 1;
  }

  .config-price-page :deep(.list-toolbar-icons) {
    order: 2;
    margin-left: auto;
  }

  .config-price-page :deep(.list-tabs) {
    order: 3;
    flex: 0 0 100%;
  }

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

  .tab-category-select {
    width: 96px;
  }
}
</style>






