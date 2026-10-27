<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, h, reactive, ref } from 'vue';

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

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationChargeOngrid' });

type OngridStatus = '已确认' | '未确认';

interface OngridRow {
  buyerName: string;
  currentReading: number;
  diffRatio: number;
  id: number;
  /** 统计月份，格式 YYYY-MM */
  month: string;
  netFee: number;
  plantCode: string;
  previousReading: number;
  province: string;
  /** 综合倍率 */
  ratio: number;
  remark: string;
  sellerName: string;
  settlementOrg: string;
  station: string;
  status: OngridStatus;
  supplyEnergy: number;
  totalEnergy: number;
  totalFee: number;
}

const SETTLEMENT_ORGS = ['山西广粤新能源有限公司'] as const;
const STATION_OPTIONS = [
  { label: '山西和利科技印务有限责任公司', province: '山西省' },
  { label: '清众数谷', province: '山西省' },
  { label: '中天钢铁集团（南通）有限公司', province: '江苏省' },
  { label: '江苏永钢集团有限公司', province: '江苏省' },
  { label: '苏州协鑫光伏科技有限公司', province: '江苏省' },
] as const;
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

/** 差异比例 =（合计电量 - 供电电量）/ 合计电量 */
function computeDiffRatio(totalEnergy: number, supplyEnergy: number) {
  const total = Number(totalEnergy) || 0;
  const supply = Number(supplyEnergy) || 0;
  if (total <= 0) return 0;
  return Number((((total - supply) / total) * 100).toFixed(2));
}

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

function emptyToEmpty(value: string) {
  return value === '-' ? '' : value;
}

/** 源站首屏两条记录，字段逐条对齐截图 */
const SEED_ROWS: OngridRow[] = [
  {
    buyerName: '',
    currentReading: 3.71,
    diffRatio: 0,
    id: 1,
    month: '2025-08',
    netFee: 0,
    plantCode: '',
    previousReading: 0,
    province: '山西省',
    ratio: 800,
    remark: '',
    sellerName: '',
    settlementOrg: '山西广粤新能源有限公司',
    station: '山西和利科技印务有限责任公司',
    status: '未确认',
    supplyEnergy: 2968.08,
    totalEnergy: 2968.08,
    totalFee: 0,
  },
  {
    buyerName: '',
    currentReading: 0,
    diffRatio: 0,
    id: 2,
    month: '2025-07',
    netFee: 0,
    plantCode: '',
    previousReading: 0,
    province: '山西省',
    ratio: 1,
    remark: '',
    sellerName: '',
    settlementOrg: '山西广粤新能源有限公司',
    station: '山西和利科技印务有限责任公司',
    status: '未确认',
    supplyEnergy: 0,
    totalEnergy: 0,
    totalFee: 0,
  },
];

interface HistorySeed {
  buyerName?: string;
  currentReading: number;
  month: string;
  netFee: number;
  plantCode?: string;
  previousReading: number;
  province: string;
  ratio: number;
  remark?: string;
  sellerName?: string;
  station: string;
  status: OngridStatus;
  supplyEnergy: number;
  totalEnergy: number;
  totalFee: number;
}

/** 历史记录：用于演示「已确认」状态、状态筛选、分页与批量确认 */
const HISTORY_SEEDS: HistorySeed[] = [
  {
    buyerName: '国网山西省电力公司',
    currentReading: 12.48,
    month: '2025-06',
    netFee: 1892.35,
    plantCode: 'AF02030287',
    previousReading: 3.71,
    province: '山西省',
    ratio: 800,
    sellerName: '山西和利科技印务有限责任公司',
    remark: '',
    station: '山西和利科技印务有限责任公司',
    status: '未确认',
    supplyEnergy: 2921.4,
    totalEnergy: 2968.05,
    totalFee: 2101.5,
  },
  {
    buyerName: '国网山西省电力公司',
    currentReading: 6.92,
    month: '2025-05',
    netFee: 2013.68,
    plantCode: 'AF02030287',
    previousReading: 0,
    province: '山西省',
    ratio: 800,
    sellerName: '山西和利科技印务有限责任公司',
    station: '山西和利科技印务有限责任公司',
    status: '已确认',
    supplyEnergy: 3104.22,
    totalEnergy: 3152.9,
    totalFee: 2236.31,
  },
  {
    currentReading: 48.35,
    month: '2025-04',
    netFee: 1786.02,
    previousReading: 12.4,
    province: '山西省',
    ratio: 400,
    station: '清众数谷',
    status: '已确认',
    supplyEnergy: 2684.16,
    totalEnergy: 2701.05,
    totalFee: 1984.47,
  },
  {
    currentReading: 33.71,
    month: '2025-03',
    netFee: 1902.44,
    previousReading: 9.82,
    province: '山西省',
    ratio: 400,
    station: '清众数谷',
    status: '已确认',
    supplyEnergy: 2871.53,
    totalEnergy: 2871.53,
    totalFee: 2113.82,
  },
  {
    currentReading: 21.06,
    month: '2025-02',
    netFee: 1544.9,
    previousReading: 6.14,
    province: '江苏省',
    ratio: 2000,
    station: '中天钢铁集团（南通）有限公司',
    status: '已确认',
    supplyEnergy: 2380.75,
    totalEnergy: 2396.42,
    totalFee: 1716.55,
  },
  {
    currentReading: 15.38,
    month: '2025-01',
    netFee: 1612.71,
    previousReading: 4.97,
    province: '江苏省',
    ratio: 2000,
    station: '中天钢铁集团（南通）有限公司',
    status: '未确认',
    supplyEnergy: 2503.18,
    totalEnergy: 2503.18,
    totalFee: 1791.9,
  },
  {
    currentReading: 9.44,
    month: '2024-12',
    netFee: 1220.36,
    previousReading: 2.05,
    province: '江苏省',
    ratio: 1500,
    station: '江苏永钢集团有限公司',
    status: '已确认',
    supplyEnergy: 1882.64,
    totalEnergy: 1901.07,
    totalFee: 1355.96,
  },
  {
    currentReading: 7.12,
    month: '2024-11',
    netFee: 1104.58,
    previousReading: 1.68,
    province: '江苏省',
    ratio: 1500,
    station: '江苏永钢集团有限公司',
    status: '已确认',
    supplyEnergy: 1703.29,
    totalEnergy: 1703.29,
    totalFee: 1227.31,
  },
  {
    currentReading: 4.86,
    month: '2024-10',
    netFee: 1348.72,
    previousReading: 0,
    province: '江苏省',
    ratio: 1200,
    station: '苏州协鑫光伏科技有限公司',
    status: '未确认',
    supplyEnergy: 2094.83,
    totalEnergy: 2126.4,
    totalFee: 1498.58,
  },
  {
    currentReading: 2.37,
    month: '2024-09',
    netFee: 1264.19,
    previousReading: 0,
    province: '江苏省',
    ratio: 1200,
    station: '苏州协鑫光伏科技有限公司',
    status: '未确认',
    supplyEnergy: 1963.55,
    totalEnergy: 1988.02,
    totalFee: 1404.66,
  },
];

function createRows(): OngridRow[] {
  const rows: OngridRow[] = SEED_ROWS.map((row) => ({ ...row }));

  HISTORY_SEEDS.forEach((seed) => {
    rows.push({
      buyerName: emptyToEmpty(seed.buyerName ?? ''),
      currentReading: seed.currentReading,
      diffRatio: computeDiffRatio(seed.totalEnergy, seed.supplyEnergy),
      id: rows.length + 1,
      month: seed.month,
      netFee: seed.netFee,
      plantCode: emptyToEmpty(seed.plantCode ?? ''),
      previousReading: seed.previousReading,
      province: seed.province,
      ratio: seed.ratio,
      remark: emptyToEmpty(seed.remark ?? ''),
      sellerName: emptyToEmpty(seed.sellerName ?? ''),
      settlementOrg: SETTLEMENT_ORGS[0],
      station: seed.station,
      status: seed.status,
      supplyEnergy: seed.supplyEnergy,
      totalEnergy: seed.totalEnergy,
      totalFee: seed.totalFee,
    });
  });

  return rows;
}

function sortRows(list: OngridRow[]) {
  return [...list].sort((a, b) => b.month.localeCompare(a.month) || b.id - a.id);
}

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

const filters: FilterField[] = [
  {
    fieldName: 'settlementOrg',
    key: 'settlementOrg',
    label: '结算组织',
    options: SETTLEMENT_ORGS.map((item) => ({ label: item, value: item })),
    placeholder: '请选择结算组织',
    type: 'select',
  },
  {
    fieldName: 'station',
    key: 'station',
    label: '电站',
    options: STATION_OPTIONS.map((item) => ({
      label: item.label,
      value: item.label,
    })),
    placeholder: '请选择电站',
    type: 'select',
  },
  { fieldName: 'month', key: 'month', label: '月份', placeholder: '请选择月份', type: 'month' },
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
      { label: '未确认', value: '未确认' },
      { label: '已确认', value: '已确认' },
    ],
    placeholder: '请选择',
    type: 'select',
  },
];

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { key: 'confirm', label: '确认' },
];

const rows = ref<OngridRow[]>(createRows());
const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter((column) =>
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

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  headerActions: [{ key: 'create', label: '新建', type: 'primary' }],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  selectable: true,
  title: '上网电量结算统计',
  toolbarActions: [{ key: 'batch-confirm', label: '批量确认' }],
}));

function nextId() {
  return rows.value.reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

function updateStatus(ids: number[]) {
  const target = new Set(ids);
  rows.value = rows.value.map((row) =>
    target.has(row.id) ? { ...row, status: '已确认' as OngridStatus } : row,
  );
}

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
      onOk: () => {
        updateStatus([row.id]);
        message.success('确认成功');
      },
      title: '确认结算记录',
    });
  }
}

function handleToolbarAction(key: string, selected: OngridRow[]) {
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
    onOk: () => {
      updateStatus(pending.map((row) => row.id));
      message.success(`已确认 ${pending.length} 条记录`);
    },
    title: '批量确认',
  });
}

function handleHeaderAction(key: string) {
  if (key === 'create') {
    openEditor();
  }
}

/* ------------------------------ 新建 / 编辑弹窗 ----------------------------- */

const editorOpen = ref(false);
const editorMode = ref<'create' | 'edit'>('create');
const editorId = ref<null | number>(null);
const formRef = ref<any>(null);

const formState = reactive({
  buyerName: '',
  currentReading: 0 as any,
  month: undefined as Dayjs | undefined,
  netFee: 0 as any,
  plantCode: '',
  previousReading: 0 as any,
  province: undefined as string | undefined,
  ratio: 1 as any,
  remark: '',
  sellerName: '',
  settlementOrg: SETTLEMENT_ORGS[0] as string | undefined,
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
  settlementOrg: [
    { message: '请选择结算组织', required: true, trigger: 'change' },
  ],
  station: [{ message: '请选择电站', required: true, trigger: 'change' }],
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
    province: undefined,
    ratio: 1,
    remark: '',
    sellerName: '',
    settlementOrg: SETTLEMENT_ORGS[0],
    station: undefined,
    supplyEnergy: 0,
    totalEnergy: 0,
    totalFee: 0,
  });
}

function openEditor(row?: OngridRow) {
  if (!row) {
    editorMode.value = 'create';
    editorId.value = null;
    resetFormState();
  } else {
    editorMode.value = 'edit';
    editorId.value = row.id;
    Object.assign(formState, {
      buyerName: row.buyerName,
      currentReading: row.currentReading,
      month: row.month ? dayjs(`${row.month}-01`) : undefined,
      netFee: row.netFee,
      plantCode: row.plantCode,
      previousReading: row.previousReading,
      province: row.province || undefined,
      ratio: row.ratio,
      remark: row.remark,
      sellerName: row.sellerName,
      settlementOrg: row.settlementOrg || SETTLEMENT_ORGS[0],
      station: row.station,
      supplyEnergy: row.supplyEnergy,
      totalEnergy: row.totalEnergy,
      totalFee: row.totalFee,
    });
  }
  editorOpen.value = true;
}

/** 电站带出默认省份，减少手工录入 */
function handleStationChange(value: any) {
  const matched = STATION_OPTIONS.find((item) => item.label === value);
  if (matched) {
    formState.province = matched.province;
  }
}

async function handleEditorSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const totalEnergy = Number(formState.totalEnergy) || 0;
  const supplyEnergy = Number(formState.supplyEnergy) || 0;
  const month = formState.month ? formState.month.format('YYYY-MM') : '';

  if (!month) {
    message.warning('请选择统计月份');
    return;
  }

  const duplicate = rows.value.some(
    (row) =>
      row.id !== editorId.value &&
      row.station === formState.station &&
      row.month === month,
  );
  if (duplicate) {
    message.warning('该电站该月份的结算记录已存在');
    return;
  }

  const payload: Omit<OngridRow, 'id' | 'status'> = {
    buyerName: formState.buyerName.trim(),
    currentReading: Number(formState.currentReading) || 0,
    diffRatio: computeDiffRatio(totalEnergy, supplyEnergy),
    month,
    netFee: Number(formState.netFee) || 0,
    plantCode: formState.plantCode.trim(),
    previousReading: Number(formState.previousReading) || 0,
    province: formState.province ?? '',
    ratio: Number(formState.ratio) || 0,
    remark: formState.remark.trim(),
    sellerName: formState.sellerName.trim(),
    settlementOrg: formState.settlementOrg ?? SETTLEMENT_ORGS[0],
    station: formState.station ?? '',
    supplyEnergy,
    totalEnergy,
    totalFee: Number(formState.totalFee) || 0,
  };

  if (editorMode.value === 'create') {
    rows.value = sortRows([
      ...rows.value,
      { ...payload, id: nextId(), status: '未确认' },
    ]);
    message.success('新建成功');
  } else {
    rows.value = sortRows(
      rows.value.map((row) =>
        row.id === editorId.value
          ? { ...row, ...payload, status: row.status }
          : row,
      ),
    );
    message.success('保存成功');
  }

  editorOpen.value = false;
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

function exportCsv() {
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

  const body = rows.value.map((row) => [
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
  message.success(`已导出 ${rows.value.length} 条数据`);
}

function handleRefresh() {
  rows.value = createRows();
  message.success('刷新成功');
}
</script>

<template>
  <div class="ongrid-page">
    <ListPageView
      :config="config"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
      @toolbar-action="handleToolbarAction"
    />

    <Modal
      v-model:open="editorOpen"
      :title="editorTitle"
      :width="'min(760px, 94vw)'"
      destroy-on-close
      ok-text="保存"
      cancel-text="取消"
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
          <Form.Item label="结算组织" name="settlementOrg">
            <Select
              v-model:value="formState.settlementOrg"
              :options="SETTLEMENT_ORGS.map((item) => ({ label: item, value: item }))"
              placeholder="请选择结算组织"
            />
          </Form.Item>

          <Form.Item label="电站" name="station">
            <Select
              v-model:value="formState.station"
              :options="STATION_OPTIONS.map((item) => ({ label: item.label, value: item.label }))"
              placeholder="请选择电站"
              show-search
              @change="handleStationChange"
            />
          </Form.Item>

          <Form.Item label="统计月份" name="month">
            <DatePicker
              v-model:value="formState.month"
              class="w-full"
              picker="month"
              placeholder="请选择月份"
            />
          </Form.Item>

          <Form.Item label="省份" name="province">
            <Select
              v-model:value="formState.province"
              :options="PROVINCE_OPTIONS.map((item) => ({ label: item, value: item }))"
              allow-clear
              placeholder="请选择"
            />
          </Form.Item>

          <Form.Item label="合计电量（kWh）" name="totalEnergy">
            <InputNumber
              v-model:value="formState.totalEnergy"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入合计电量"
            />
          </Form.Item>

          <Form.Item label="供电电量（kWh）" name="supplyEnergy">
            <InputNumber
              v-model:value="formState.supplyEnergy"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入供电电量"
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

          <Form.Item label="电厂编号" name="plantCode">
            <Input
              v-model:value="formState.plantCode"
              allow-clear
              placeholder="请输入电厂编号"
            />
          </Form.Item>

          <Form.Item label="合计电费（元）" name="totalFee">
            <InputNumber
              v-model:value="formState.totalFee"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入合计电费"
            />
          </Form.Item>

          <Form.Item label="不含税电费（元）" name="netFee">
            <InputNumber
              v-model:value="formState.netFee"
              :min="0"
              :precision="2"
              class="w-full"
              placeholder="请输入不含税电费"
            />
          </Form.Item>

          <Form.Item label="购电方名称" name="buyerName">
            <Input
              v-model:value="formState.buyerName"
              allow-clear
              placeholder="请输入购电方名称"
            />
          </Form.Item>

          <Form.Item label="售电方名称" name="sellerName">
            <Input
              v-model:value="formState.sellerName"
              allow-clear
              placeholder="请输入售电方名称"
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

    <Modal
      v-model:open="columnSettingOpen"
      :width="420"
      title="列设置"
    >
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
