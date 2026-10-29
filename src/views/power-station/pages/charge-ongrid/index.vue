<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type { OngridQuery, OngridRow } from './api';

import { computed, h, nextTick, onMounted, reactive, ref } from 'vue';

import { Info } from '@vben/icons';

import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Tooltip,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ServerListPage from '../charge-aging/server-list-page.vue';
import {
  batchConfirmOngridStatement,
  calculateElectricityCharge,
  computeDiffRatio,
  confirmOngridStatement,
  generateOngridStatement,
  queryOngridPage,
  querySettlementOrganizations,
  querySiteOptions,
  saveOngridStatement,
  updateOngridStatement,
} from './api';

defineOptions({ name: 'PowerStationChargeOngrid' });

type OngridStatus = '已确认' | '未确认';

const PROVINCE_OPTIONS = ['山西省', '江苏省'] as const;

const ENERGY_FORMATTER = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
});
const MONEY_FORMATTER = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});
const PERCENT_FORMATTER = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
});

function formatEnergy(value: number) {
  const num = Number(value) || 0;
  // 与源站一致：整数不带小数（0 显示为 0），非整数保留两位
  if (Number.isInteger(num)) return ENERGY_FORMATTER.format(num);
  return num.toLocaleString('zh-CN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

function formatMoney(value: number) {
  return `¥${MONEY_FORMATTER.format(Number(value) || 0)}`;
}

function formatPercent(value: number) {
  return `${PERCENT_FORMATTER.format(Number(value) || 0)}%`;
}

function formatPlain(value: number) {
  return `${Number(value) || 0}`;
}

/** 空文本在表格中统一显示为 「-」，与源站一致 */
function dashText(value: null | number | string | undefined) {
  if (value === undefined || value === null) return '-';
  const text = String(value).trim();
  return text === '' ? '-' : text;
}

const loading = ref(false);
const rows = ref<OngridRow[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const filterModel = ref<Record<string, any>>({});

const organizationOptions = ref<Array<{ label: string; value: string }>>([]);
const siteOptions = ref<Array<{ label: string; value: string }>>([]);

const STATUS_STYLES: Record<OngridStatus, { dot: string; text: string }> = {
  未确认: { dot: '#ff4d4f', text: '#cf1322' },
  已确认: { dot: '#52c41a', text: '#389e0d' },
};

const statusRender = ({ text }: { text: OngridStatus }) => {
  const style = STATUS_STYLES[text] ?? STATUS_STYLES.未确认;
  return h(
    'span',
    { class: 'inline-flex items-center gap-1.5 whitespace-nowrap' },
    [
      h('span', {
        style: {
          backgroundColor: style.dot,
          borderRadius: '9999px',
          display: 'inline-block',
          flex: '0 0 auto',
          height: '6px',
          width: '6px',
        },
      }),
      h('span', { style: { color: style.text } }, text),
    ],
  );
};

function headerWithTip(label: string, tip: string) {
  return h('span', { class: 'inline-flex items-center gap-1' }, [
    label,
    h(Tooltip, { title: tip }, () =>
      h(Info, { class: 'size-3.5 text-muted-foreground' }),
    ),
  ]);
}

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'station',
    ellipsis: true,
    key: 'station',
    title: '电站名称',
    width: 240,
  },
  { dataIndex: 'month', key: 'month', title: '统计月份', width: 100 },
  {
    align: 'right',
    customRender: ({ text }: any) => formatEnergy(text),
    dataIndex: 'totalEnergy',
    key: 'totalEnergy',
    title: headerWithTip('合计电量', '本期统计的合计上网电量（kWh）'),
    width: 110,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatEnergy(text),
    dataIndex: 'supplyEnergy',
    key: 'supplyEnergy',
    title: headerWithTip('供电电量', '电网侧实际抄见的供电电量（kWh）'),
    width: 110,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatPercent(text),
    dataIndex: 'diffRatio',
    key: 'diffRatio',
    title: headerWithTip('差异比例', '（合计电量 - 供电电量）/ 合计电量'),
    width: 100,
  },
  {
    customRender: statusRender,
    dataIndex: 'status',
    key: 'status',
    title: '状态',
    width: 90,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatMoney(text),
    dataIndex: 'totalFee',
    key: 'totalFee',
    title: '合计电费',
    width: 110,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatMoney(text),
    dataIndex: 'netFee',
    key: 'netFee',
    title: '不含税电费',
    width: 120,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatPlain(text),
    dataIndex: 'ratio',
    key: 'ratio',
    title: '综合倍率',
    width: 100,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatPlain(text),
    dataIndex: 'currentReading',
    key: 'currentReading',
    title: '本期示数',
    width: 100,
  },
  {
    align: 'right',
    customRender: ({ text }: any) => formatPlain(text),
    dataIndex: 'previousReading',
    key: 'previousReading',
    title: '上期示数',
    width: 100,
  },
  {
    customRender: ({ text }: any) => dashText(text),
    dataIndex: 'plantCode',
    key: 'plantCode',
    title: '电厂编号',
    width: 110,
  },
  {
    customRender: ({ text }: any) => dashText(text),
    dataIndex: 'buyerName',
    key: 'buyerName',
    title: '购电方名称',
    width: 200,
  },
  {
    customRender: ({ text }: any) => dashText(text),
    dataIndex: 'sellerName',
    key: 'sellerName',
    title: '售电方名称',
    width: 200,
  },
  {
    customRender: ({ text }: any) => dashText(text),
    dataIndex: 'remark',
    ellipsis: true,
    key: 'remark',
    title: '备注',
    width: 160,
  },
];

const COLUMN_OPTIONS = [
  { key: 'station', label: '电站名称' },
  { key: 'month', label: '统计月份' },
  { key: 'totalEnergy', label: '合计电量' },
  { key: 'supplyEnergy', label: '供电电量' },
  { key: 'diffRatio', label: '差异比例' },
  { key: 'status', label: '状态' },
  { key: 'totalFee', label: '合计电费' },
  { key: 'netFee', label: '不含税电费' },
  { key: 'ratio', label: '综合倍率' },
  { key: 'currentReading', label: '本期示数' },
  { key: 'previousReading', label: '上期示数' },
  { key: 'plantCode', label: '电厂编号' },
  { key: 'buyerName', label: '购电方名称' },
  { key: 'sellerName', label: '售电方名称' },
  { key: 'remark', label: '备注' },
] as const;

const DEFAULT_VISIBLE_KEYS = COLUMN_OPTIONS.map((column) => column.key);

const filters = computed<FilterField[]>(() => [
  {
    fieldName: 'settlementuuid',
    key: 'settlementOrg',
    label: '结算组织',
    options: organizationOptions.value,
    placeholder: '请选择结算组织',
    type: 'select',
  },
  {
    fieldName: 'siteuuid',
    key: 'station',
    label: '电站',
    options: siteOptions.value,
    placeholder: '请选择电站',
    type: 'select',
  },
  {
    fieldName: 'month',
    key: 'month',
    label: '月份',
    placeholder: '请选择月份',
    type: 'month',
  },
  {
    fieldName: 'province',
    key: 'province',
    label: '省份',
    options: PROVINCE_OPTIONS.map((item) => ({ label: item, value: item })),
    placeholder: '请选择',
    type: 'select',
  },
  {
    fieldName: 'status',
    key: 'status',
    label: '状态',
    options: [
      { label: '未确认', value: 'unconfirmed' },
      { label: '已确认', value: 'confirmed' },
    ],
    placeholder: '请选择',
    type: 'select',
  },
]);

/** 筛选条件 -> 接口查询参数 */
function buildQuery(): OngridQuery {
  const query: OngridQuery = {
    current: page.value,
    pageSize: pageSize.value,
  };
  const { settlementOrg, station, month, province, status } = filterModel.value;
  if (settlementOrg) query.settlementuuid = String(settlementOrg);
  if (station) query.siteuuid = String(station);
  if (month) query.month = dayjs(month).format('YYYY-MM');
  if (province) query.province = String(province);
  if (status) query.status = String(status);
  return query;
}

async function fetchRows(tips = false) {
  loading.value = true;
  try {
    const result = await queryOngridPage(buildQuery());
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

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { key: 'confirm', label: '确认' },
];

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter((column) =>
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

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters: filters.value,
  pageSize: pageSize.value,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  selectable: true,
  title: '上网电量结算统计',
  toolbarActions: [
    { key: 'create', label: '新建', type: 'primary' },
    { key: 'batch-confirm', label: '批量确认' },
  ],
}));

function handleRowAction(key: string, row: OngridRow) {
  if (key === 'edit') {
    openEditor(row);
    return;
  }

  if (key === 'confirm') {
    if (row.status === '已确认') {
      message.info('该记录已确认，无需重复确认');
      return;
    }

    Modal.confirm({
      cancelText: '取消',
      content: `确定确认「${row.station}」${row.month} 的上网电量结算记录吗？`,
      okText: '确认',
      onOk: async () => {
        try {
          await confirmOngridStatement(row);
          message.success('确认成功');
          await fetchRows();
        } catch {
          // 错误提示已由请求拦截器统一处理
        }
      },
      title: '确认结算记录',
    });
  }
}

function handleToolbarAction(key: string, selected: OngridRow[]) {
  if (key === 'create') {
    openEditor();
    return;
  }

  if (key !== 'batch-confirm') return;

  if (selected.length === 0) {
    message.warning('请先勾选需要确认的记录');
    return;
  }

  const pending = selected.filter((row) => row.status === '未确认');
  if (pending.length === 0) {
    message.info('选中的记录均为已确认状态');
    return;
  }

  Modal.confirm({
    cancelText: '取消',
    content: `已选择 ${selected.length} 条记录，其中 ${pending.length} 条可确认，是否继续？`,
    okText: '批量确认',
    onOk: async () => {
      try {
        await batchConfirmOngridStatement(pending.map((row) => row.id));
        message.success(`已确认 ${pending.length} 条记录`);
        await fetchRows();
      } catch {
        // 错误提示已由请求拦截器统一处理
      }
    },
    title: '批量确认',
  });
}

/* ------------------------------ 新建 / 编辑弹窗 ----------------------------- */

const editorOpen = ref(false);
const editorMode = ref<'create' | 'edit'>('create');
const editingRow = ref<null | OngridRow>(null);
const generatedRaw = ref<Record<string, any> | null>(null);
const saving = ref(false);
const formRef = ref<any>(null);

const formState = reactive({
  buyerName: '',
  currentReading: 0 as any,
  month: undefined as Dayjs | undefined,
  netFee: 0 as any,
  plantCode: '',
  previousReading: 0 as any,
  ratio: 1 as any,
  remark: '',
  sellerName: '',
  station: undefined as string | undefined,
  supplyEnergy: 0 as any,
  totalEnergy: 0 as any,
  totalFee: 0 as any,
});

const editorTitle = computed(() =>
  editorMode.value === 'create' ? '新建上网电量结算' : '编辑上网电量结算',
);

const formDiffRatio = computed(() =>
  formatPercent(
    computeDiffRatio(
      Number(formState.totalEnergy) || 0,
      Number(formState.supplyEnergy) || 0,
    ),
  ),
);

const rules: Record<string, any[]> = {
  month: [{ message: '请选择统计月份', required: true, trigger: 'change' }],
  station: [{ message: '请选择电站名称', required: true, trigger: 'change' }],
  totalEnergy: [
    { message: '请输入合计电量', required: true, trigger: 'change' },
  ],
};

function resetFormState() {
  Object.assign(formState, {
    buyerName: '',
    currentReading: 0,
    month: undefined,
    netFee: 0,
    plantCode: '',
    previousReading: 0,
    ratio: 1,
    remark: '',
    sellerName: '',
    station: undefined,
    supplyEnergy: 0,
    totalEnergy: 0,
    totalFee: 0,
  });
}

function openEditor(row?: OngridRow) {
  if (!row) {
    editorMode.value = 'create';
    editingRow.value = null;
    generatedRaw.value = null;
    resetFormState();
  } else {
    editorMode.value = 'edit';
    editingRow.value = row;
    generatedRaw.value = row.raw ?? null;
    Object.assign(formState, {
      buyerName: row.buyerName,
      currentReading: row.currentReading,
      month: row.month ? dayjs(`${row.month}-01`) : undefined,
      netFee: row.netFee,
      plantCode: row.plantCode,
      previousReading: row.previousReading,
      ratio: row.ratio,
      remark: row.remark,
      sellerName: row.sellerName,
      station: row.siteUuid || undefined,
      supplyEnergy: row.supplyEnergy,
      totalEnergy: row.totalEnergy,
      totalFee: row.totalFee,
    });
  }
  editorOpen.value = true;
  nextTick(() => formRef.value?.clearValidate?.());
}

/**
 * 新建时按「电站 + 月份」调用生成接口，自动带出合计电量、倍率、示数与电费；
 * 后端返回 -1 表示该月份不可生成（如早于建站时间），用 msg 提示。
 */
async function applyGenerate() {
  if (editorMode.value !== 'create') return;
  const siteUuid = formState.station;
  const month = formState.month;
  if (!siteUuid || !month) return;

  try {
    const result = await generateOngridStatement({
      siteuuid: siteUuid,
      statisticstime: month.format('YYYY-MM'),
    });
    if (!result) return;
    if (!result.ok) {
      generatedRaw.value = null;
      message.warning(result.message);
      return;
    }
    const row = result.row;
    generatedRaw.value = row.raw;
    Object.assign(formState, {
      buyerName: row.buyerName,
      currentReading: row.currentReading,
      month: row.month ? dayjs(`${row.month}-01`) : month,
      netFee: row.netFee,
      plantCode: row.plantCode,
      previousReading: row.previousReading,
      ratio: row.ratio,
      remark: row.remark,
      sellerName: row.sellerName,
      station: siteUuid,
      supplyEnergy: row.supplyEnergy,
      totalEnergy: row.totalEnergy,
      totalFee: row.totalFee,
    });
    nextTick(() => formRef.value?.clearValidate?.(['totalEnergy']));
  } catch {
    generatedRaw.value = null;
  }
}

/** 合计电量变化后按电站电价重算电费 */
async function handleTotalEnergyChange() {
  const siteUuid = formState.station;
  if (!siteUuid) return;
  try {
    const result = await calculateElectricityCharge({
      electricitysum: Number(formState.totalEnergy) || 0,
      siteuuid: siteUuid,
    });
    formState.totalFee = result.totalFee;
    formState.netFee = result.netFee;
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function stationNameOf(siteUuid?: string) {
  if (!siteUuid) return '';
  return (
    siteOptions.value.find((item) => item.value === siteUuid)?.label ?? ''
  );
}

async function handleEditorSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const month = formState.month ? formState.month.format('YYYY-MM') : '';
  if (!month) {
    message.warning('请选择统计月份');
    return;
  }

  const totalEnergy = Number(formState.totalEnergy) || 0;
  const supplyEnergy = Number(formState.supplyEnergy) || 0;

  const payload: Record<string, any> = {
    aftertaxelectricitycharge: Number(formState.netFee) || 0,
    currentperiodenergy: Number(formState.currentReading) || 0,
    electricitybuyer: formState.buyerName.trim(),
    electricitycharge: Number(formState.totalFee) || 0,
    electricitysales: formState.sellerName.trim(),
    electricitysum: totalEnergy,
    multiplyingpower: Number(formState.ratio) || 0,
    note: formState.remark.trim(),
    powerplantsn: formState.plantCode.trim(),
    priorperiodenergy: Number(formState.previousReading) || 0,
    sitename: stationNameOf(formState.station),
    siteuuid: formState.station,
    statisticstime: month,
    supplyelectricitysum: supplyEnergy,
  };

  saving.value = true;
  try {
    if (editorMode.value === 'create') {
      await saveOngridStatement({
        ...(generatedRaw.value ?? {}),
        ...payload,
        status: 'unconfirmed',
      });
      message.success('新建成功');
      page.value = 1;
    } else if (editingRow.value) {
      await updateOngridStatement(editingRow.value, payload);
      message.success('保存成功');
    }
    editorOpen.value = false;
    await fetchRows();
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    saving.value = false;
  }
}

/* -------------------------------- 列设置 / 导出 ------------------------------- */

const columnSettingOpen = ref(false);
const draftKeys = ref<string[]>([]);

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

function applyColumnSetting() {
  if (draftKeys.value.length === 0) {
    message.warning('请至少保留一列');
    return;
  }
  visibleKeys.value = [...draftKeys.value];
  columnSettingOpen.value = false;
  message.success('列设置已更新');
}

function resetColumnSetting() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
}

/** 无导出接口：按当前筛选条件拉全量数据后导出 CSV */
async function exportCsv() {
  let exportRows: OngridRow[] = [];
  try {
    const result = await queryOngridPage({
      ...buildQuery(),
      current: 1,
      pageSize: 500,
    });
    exportRows = result.items;
  } catch {
    return;
  }

  const header = [
    '电站名称',
    '统计月份',
    '合计电量',
    '供电电量',
    '差异比例',
    '状态',
    '合计电费',
    '不含税电费',
    '综合倍率',
    '本期示数',
    '上期示数',
    '电厂编号',
    '购电方名称',
    '售电方名称',
    '备注',
  ];

  const body = exportRows.map((row) => [
    row.station,
    row.month,
    formatEnergy(row.totalEnergy),
    formatEnergy(row.supplyEnergy),
    formatPercent(row.diffRatio),
    row.status,
    formatMoney(row.totalFee),
    formatMoney(row.netFee),
    formatPlain(row.ratio),
    formatPlain(row.currentReading),
    formatPlain(row.previousReading),
    dashText(row.plantCode),
    dashText(row.buyerName),
    dashText(row.sellerName),
    dashText(row.remark),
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
  link.download = `上网电量结算统计-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${exportRows.length} 条数据`);
}

function handleRefresh() {
  fetchRows(true);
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
  <div class="ongrid-page">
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
      v-model:open="editorOpen"
      :confirm-loading="saving"
      :title="editorTitle"
      :width="'min(760px, 94vw)'"
      destroy-on-close
      ok-text="保存"
      cancel-text="取消"
      wrap-class-name="ongrid-editor-modal"
      @ok="handleEditorSubmit"
    >
      <Form
        ref="formRef"
        :model="formState"
        :rules="rules"
        class="pt-2"
        layout="vertical"
      >
        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Form.Item label="电站名称" name="station">
            <Select
              v-model:value="formState.station"
              :options="siteOptions"
              placeholder="请选择电站名称"
              show-search
              :filter-option="
                (input: string, option: any) =>
                  String(option?.label ?? '').includes(input)
              "
              @change="applyGenerate"
            />
          </Form.Item>

          <Form.Item label="统计月份" name="month">
            <DatePicker
              v-model:value="formState.month"
              class="w-full"
              picker="month"
              placeholder="请选择月份"
              @change="applyGenerate"
            />
          </Form.Item>

          <Form.Item label="合计电量" name="totalEnergy">
            <InputNumber
              v-model:value="formState.totalEnergy"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入合计电量"
              @change="handleTotalEnergyChange"
            />
          </Form.Item>

          <Form.Item label="供电电量" name="supplyEnergy">
            <InputNumber
              v-model:value="formState.supplyEnergy"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入供电电量"
            />
          </Form.Item>

          <Form.Item label="合计电费" name="totalFee">
            <InputNumber
              v-model:value="formState.totalFee"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入合计电费"
            />
          </Form.Item>

          <Form.Item label="不含税电费" name="netFee">
            <InputNumber
              v-model:value="formState.netFee"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入不含税电费"
            />
          </Form.Item>

          <Form.Item label="综合倍率" name="ratio">
            <InputNumber
              v-model:value="formState.ratio"
              :min="0"
              :precision="0"
              class="w-full"
              placeholder="请输入综合倍率"
            />
          </Form.Item>

          <Form.Item label="本期示数" name="currentReading">
            <InputNumber
              v-model:value="formState.currentReading"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入本期示数"
            />
          </Form.Item>

          <Form.Item label="上期示数" name="previousReading">
            <InputNumber
              v-model:value="formState.previousReading"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入上期示数"
            />
          </Form.Item>

          <Form.Item class="sm:col-span-2" label="备注" name="remark">
            <Input.TextArea
              v-model:value="formState.remark"
              :rows="2"
              placeholder="请输入备注"
            />
          </Form.Item>
        </div>

        <p class="text-muted-foreground mb-0 text-sm">
          差异比例（自动计算）：{{ formDiffRatio }}
        </p>
      </Form>
    </Modal>

    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，「操作」列为固定列。
      </p>
      <Checkbox.Group v-model:value="draftKeys">
        <div class="flex flex-col gap-3">
          <Checkbox
            v-for="item in COLUMN_OPTIONS"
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
.ongrid-page {
  min-width: 0;
}

.ongrid-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.ongrid-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

.ongrid-page :deep(.ant-form-item-label > label) {
  color: hsl(var(--foreground));
}

.ongrid-page :deep(.ant-form-item-control) {
  min-width: 0;
}

@media (max-width: 640px) {
  /* 源站移动端为「标签在左、控件在右」，此处保证控件可收缩、不撑破视口 */
  .ongrid-page :deep(.ant-form-item-label) {
    flex: 0 0 auto;
  }

  .ongrid-page :deep(.ant-form-item-label > label) {
    white-space: nowrap;
  }
}
</style>

<style>
/* 弹窗会被 teleport 到 body，样式需挂在 wrapClassName 上 */
.ongrid-editor-modal .ant-input-number {
  width: 100%;
}

@media (max-width: 640px) {
  .ongrid-editor-modal .ant-modal-body {
    max-height: 62vh;
    overflow-y: auto;
  }
}
</style>
