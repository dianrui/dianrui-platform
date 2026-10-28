<script lang="ts" setup>
import type { Dayjs } from 'dayjs';
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { FilterField, ListPageConfig, RowAction } from '../../components/types';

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
  Table,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationChargeSetting' });

/* ------------------------------- 源站枚举字典 ------------------------------- */

/** 电费计价方式：原站 enum.charge.electricityPriceChargeMode */
type ChargeModeKey = 'TouPrice' | 'UnifiedPrice' | 'UNIQUE_TIME_DIVISION';
/** 结算优惠方式：原站 enum.charge.disCountMethod */
type DiscountKey = 'Age' | 'Absorption';
/** 结算方式：原站 enum.charge.settlementType */
type SettlementTypeKey =
  | 'Normal'
  | 'Type1'
  | 'Type2'
  | 'Type3'
  | 'TypePh1'
  | 'TypePh2';

type YesNoValue = '是' | '否';
/** 表格中未配置的占位 */
type TriState = YesNoValue | '-';

const CHARGE_MODE_LABELS: Record<ChargeModeKey, string> = {
  TouPrice: '分时计价',
  UnifiedPrice: '统一计价',
  UNIQUE_TIME_DIVISION: '独立计价',
};

const DISCOUNT_LABELS: Record<DiscountKey, string> = {
  Age: '年限折扣',
  Absorption: '消纳折扣',
};

const SETTLEMENT_TYPE_LABELS: Record<SettlementTypeKey, string> = {
  Normal: '发电正向-上网反向',
  Type1: '发电反向-上网反向',
  Type2: '发电正向-发电反向-上网反向',
  Type3: '发电反向-发电正向-上网反向',
  TypePh1: '发电正向有功总-上网反向有功总',
  TypePh2: '发电反向有功总-上网反向有功总',
};

const YES_NO_OPTIONS: Array<{ label: YesNoValue; value: YesNoValue }> = [
  { label: '是', value: '是' },
  { label: '否', value: '否' },
];

const CHARGE_MODE_OPTIONS = (
  Object.keys(CHARGE_MODE_LABELS) as ChargeModeKey[]
).map((value) => ({ label: CHARGE_MODE_LABELS[value], value }));

const DISCOUNT_OPTIONS = (Object.keys(DISCOUNT_LABELS) as DiscountKey[]).map(
  (value) => ({ label: DISCOUNT_LABELS[value], value }),
);

const SETTLEMENT_TYPE_OPTIONS = (
  Object.keys(SETTLEMENT_TYPE_LABELS) as SettlementTypeKey[]
).map((value) => ({ label: SETTLEMENT_TYPE_LABELS[value], value }));

/* --------------------------------- 基础数据 -------------------------------- */

const TOTAL_ROWS = 182;

interface Organization {
  name: string;
  uuid: string;
}

const ORGANIZATIONS: Organization[] = [
  { name: '山西广粤新能源有限公司', uuid: 'ORG-1001' },
  { name: '山西广粤新能源有限公司太原分公司', uuid: 'ORG-1002' },
  { name: '山西广粤新能源有限公司晋中分公司', uuid: 'ORG-1003' },
];

/** 源站「开发渠道」取 PowerStationChannel 接口，克隆环境用固定选项 */
const CHANNELS = ['自主开发', '合作开发', '渠道代理'] as const;

/** 源站「电价类型」取电价配置，克隆环境沿用本地电价配置页的两部制/单一制 */
const ELECTRICITY_TYPES = ['两部制', '单一制'] as const;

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

const PROJECTS = [
  '同至人屋顶分布式光伏项目',
  '新丽都三期分布式光伏项目',
  '晋源物流园屋顶光伏项目',
  '钢城建材厂区光伏项目',
] as const;

/** 源站首屏 10 条电站名称，逐条取自证据 */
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

interface AgeDiscount {
  /** 执行时间段（弹窗内用月份区间选择器） */
  date?: [Dayjs, Dayjs];
  disCount?: number;
  endMonth?: string;
  id: string;
  startMonth?: string;
}

interface AbsorptionDiscount {
  disCount?: number;
  id: string;
  maxValue?: number;
  minValue?: number;
}

interface ElectricityPriceConfig {
  additionalFees?: number;
  flatConfig?: number;
  month?: string;
  peakConfig?: number;
  tipConfig?: number;
  valleyConfig?: number;
  whetherToExecute?: YesNoValue;
}

interface ChargeSettingRow {
  absorptionDiscounts?: AbsorptionDiscount[];
  ageDiscounts?: AgeDiscount[];
  /** 是否包含银行转账手续费 */
  billServiceCharge: TriState;
  /** 开发渠道 */
  channel: string;
  /** 客户编码 */
  concatno: string;
  /** 开票客户名称 */
  contact: string;
  /** 合同编号 */
  contractNo: string;
  /** 结算优惠方式（表格「计价方式」列） */
  disCountMethod: DiscountKey | '-';
  /** 电费计价方式（表格「优惠方式」列） */
  electricityPriceChargeMode: ChargeModeKey | '-';
  /** 电价类型（分时计价时使用） */
  electricityType?: string;
  /** 是否去除政府性基金及附加费用 */
  hasAdditionalSubsidies: TriState;
  /** 账单推送超时自动确认 */
  hasStipulation7DayConfirmation: TriState;
  id: number;
  /** 补贴电价（元/kWh） */
  localSubsidies?: number;
  /** 结算组织 */
  organization: string;
  /** 结算组织标识 */
  organUuid?: string;
  /** 电费缴付说明 */
  paymentStatement: string;
  /** 电站 ID */
  powerStationId: string;
  /** 独立分时电价配置 */
  priceConfig?: ElectricityPriceConfig;
  /** 项目编码 */
  projectcode: string;
  /** 项目名称 */
  projectname: string;
  /** 结算方式 */
  settlementType?: SettlementTypeKey;
  /** 电站名称（源站为计量点/逆变器名称） */
  station: string;
  /** 纳税人识别号 */
  taxpayerNum: string;
  /** 统一电价（元/kWh） */
  unifiedPrice?: number;
}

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

function createPriceConfig(serial: number): ElectricityPriceConfig {
  return {
    additionalFees: 0.0235,
    flatConfig: 0.68 + (serial % 3) * 0.02,
    month: '2025-10',
    peakConfig: 1.02 + (serial % 4) * 0.03,
    tipConfig: 1.18 + (serial % 2) * 0.04,
    valleyConfig: 0.33 + (serial % 3) * 0.02,
    whetherToExecute: serial % 4 === 0 ? '否' : '是',
  };
}

/**
 * 构造 182 条计费设置数据：
 * 前 10 条按源站首屏还原（除电站名称外均为未配置的 “-”），
 * 其余 172 条补齐原站计费设置页的全部字段，便于筛选、设置与保存演示。
 */
function createRows(): ChargeSettingRow[] {
  const rows: ChargeSettingRow[] = EVIDENCE_STATIONS.map((station, index) => ({
    billServiceCharge: '-',
    channel: '-',
    concatno: '-',
    contact: '-',
    contractNo: '-',
    disCountMethod: '-',
    electricityPriceChargeMode: '-',
    hasAdditionalSubsidies: '-',
    hasStipulation7DayConfirmation: '-',
    id: index + 1,
    organization: '-',
    paymentStatement: '-',
    powerStationId: `PS-${String(1001 + index)}`,
    projectcode: '-',
    projectname: '-',
    station,
    taxpayerNum: '-',
  }));

  const generatedCount = TOTAL_ROWS - rows.length;

  for (let index = 0; index < generatedCount; index += 1) {
    const serial = index + EVIDENCE_STATIONS.length + 1;
    const organization = pick(ORGANIZATIONS, serial);
    const mode = pick(
      Object.keys(CHARGE_MODE_LABELS) as ChargeModeKey[],
      serial,
    );
    const discount: DiscountKey = serial % 3 === 0 ? 'Absorption' : 'Age';
    const configured = serial % 11 !== 6;

    rows.push({
      absorptionDiscounts:
        discount === 'Absorption'
          ? [
              { disCount: 100, id: `${serial}-b1`, maxValue: 30, minValue: 0 },
              { disCount: 95, id: `${serial}-b2`, maxValue: 60, minValue: 30 },
              { disCount: 90, id: `${serial}-b3`, maxValue: 100, minValue: 60 },
            ]
          : undefined,
      ageDiscounts:
        discount === 'Age'
          ? [
              {
                disCount: 100,
                endMonth: '2024-12',
                id: `${serial}-a1`,
                startMonth: '2024-01',
              },
              {
                disCount: 95,
                endMonth: '2025-12',
                id: `${serial}-a2`,
                startMonth: '2025-01',
              },
            ]
          : undefined,
      billServiceCharge: triState(serial % 13 === 7, serial % 7 === 4),
      channel: pick(CHANNELS, serial),
      concatno: configured ? `KH${String(100_000 + serial * 7)}` : '-',
      contact: configured ? pick(CUSTOMERS, serial) : '-',
      contractNo: configured
        ? `HT-${2023 + (serial % 3)}-${String(1000 + serial)}`
        : '-',
      disCountMethod: discount,
      electricityPriceChargeMode: mode,
      electricityType:
        mode === 'TouPrice' ? pick(ELECTRICITY_TYPES, serial) : undefined,
      hasAdditionalSubsidies: triState(serial % 9 === 5, serial % 5 === 3),
      hasStipulation7DayConfirmation: serial % 4 === 0 ? '否' : '是',
      id: serial,
      localSubsidies: 0.03 + (serial % 5) * 0.01,
      organization: organization.name,
      organUuid: organization.uuid,
      paymentStatement:
        serial % 6 === 0
          ? '-'
          : '电费按月结算，收到账单后 10 个工作日内付款。',
      powerStationId: `PS-${String(1000 + serial)}`,
      priceConfig:
        mode === 'UNIQUE_TIME_DIVISION' ? createPriceConfig(serial) : undefined,
      projectcode: configured ? `PRJ-${String(2000 + serial)}` : '-',
      projectname: configured ? pick(PROJECTS, serial) : '-',
      settlementType: pick(
        Object.keys(SETTLEMENT_TYPE_LABELS) as SettlementTypeKey[],
        serial,
      ),
      station: stationName(serial),
      taxpayerNum: configured ? `91140100MA${String(100_000 + serial)}X` : '-',
      unifiedPrice:
        mode === 'UnifiedPrice' ? 0.58 + (serial % 4) * 0.05 : undefined,
    });
  }

  return rows;
}

const INITIAL_ROWS = createRows();

const rows = ref<ChargeSettingRow[]>(INITIAL_ROWS.map((row) => ({ ...row })));

const organizationOptions = ORGANIZATIONS.map((item) => ({
  label: item.name,
  value: item.uuid,
}));

const channelOptions = CHANNELS.map((value) => ({ label: value, value }));

const electricityTypeOptions = ELECTRICITY_TYPES.map((value) => ({
  label: value,
  value,
}));

const stationFilterOptions = INITIAL_ROWS.map((row) => ({
  label: row.station,
  value: row.station,
}));

const filters: FilterField[] = [
  {
    key: 'organization',
    label: '结算组织',
    options: ORGANIZATIONS.map((item) => ({
      label: item.name,
      value: item.name,
    })),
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
    key: 'disCountMethod',
    label: '计价方式',
    options: DISCOUNT_OPTIONS,
    placeholder: '请选择',
    type: 'select',
  },
  {
    key: 'electricityPriceChargeMode',
    label: '优惠方式',
    options: CHARGE_MODE_OPTIONS,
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
    customRender: ({ text }: any) =>
      DISCOUNT_LABELS[text as DiscountKey] ?? text,
    dataIndex: 'disCountMethod',
    ellipsis: true,
    key: 'disCountMethod',
    title: '计价方式',
    width: 100,
  },
  {
    customRender: ({ text }: any) =>
      CHARGE_MODE_LABELS[text as ChargeModeKey] ?? text,
    dataIndex: 'electricityPriceChargeMode',
    ellipsis: true,
    key: 'electricityPriceChargeMode',
    title: '优惠方式',
    width: 110,
  },
  {
    dataIndex: 'contact',
    ellipsis: true,
    key: 'contact',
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
    dataIndex: 'billServiceCharge',
    ellipsis: true,
    key: 'billServiceCharge',
    title: '是否包含银行转账手续费',
    width: 110,
  },
  {
    dataIndex: 'hasAdditionalSubsidies',
    ellipsis: true,
    key: 'hasAdditionalSubsidies',
    title: '是否去除政府性基金及附加费用',
    width: 110,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'organization', label: '结算组织' },
  { key: 'station', label: '电站名称' },
  { key: 'disCountMethod', label: '计价方式' },
  { key: 'electricityPriceChargeMode', label: '优惠方式' },
  { key: 'contact', label: '开票客户名称' },
  { key: 'contractNo', label: '合同编号' },
  { key: 'billServiceCharge', label: '是否包含银行转账手续费' },
  { key: 'hasAdditionalSubsidies', label: '是否去除政府性基金及附加费用' },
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

interface ChargeSettingForm {
  billServiceCharge?: YesNoValue;
  channel?: string;
  concatno: string;
  contact: string;
  contractNo: string;
  disCountMethod?: DiscountKey;
  electricityPriceChargeMode?: ChargeModeKey;
  electricityType?: string;
  hasAdditionalSubsidies?: YesNoValue;
  hasStipulation7DayConfirmation?: YesNoValue;
  localSubsidies?: number;
  organUuid?: string;
  paymentStatement: string;
  projectcode: string;
  projectname: string;
  settlementType?: SettlementTypeKey;
  taxpayerNum: string;
  unifiedPrice?: number;
}

const editOpen = ref(false);
const editingRow = ref<ChargeSettingRow | null>(null);
const formRef = ref<FormInstance>();

const form = reactive<ChargeSettingForm>({
  billServiceCharge: undefined,
  channel: undefined,
  concatno: '',
  contact: '',
  contractNo: '',
  disCountMethod: undefined,
  electricityPriceChargeMode: undefined,
  electricityType: undefined,
  hasAdditionalSubsidies: undefined,
  hasStipulation7DayConfirmation: undefined,
  localSubsidies: undefined,
  organUuid: undefined,
  paymentStatement: '',
  projectcode: '',
  projectname: '',
  settlementType: undefined,
  taxpayerNum: '',
  unifiedPrice: undefined,
});

const rules: Record<string, Rule[]> = {
  organUuid: [{ message: '请选择结算组织', required: true, trigger: 'change' }],
  contractNo: [{ message: '请输入合同编号', required: true, trigger: 'blur' }],
  contact: [{ message: '请输入开票客户名称', required: true, trigger: 'blur' }],
  electricityPriceChargeMode: [
    { message: '请选择电费计价方式', required: true, trigger: 'change' },
  ],
  localSubsidies: [
    { message: '请输入补贴电价', required: true, trigger: 'change' },
  ],
  billServiceCharge: [
    { message: '请选择是否包含银行转账手续费', required: true, trigger: 'change' },
  ],
  hasAdditionalSubsidies: [
    {
      message: '请选择是否去除政府性基金及附加费用',
      required: true,
      trigger: 'change',
    },
  ],
  settlementType: [{ message: '请选择结算方式', required: true, trigger: 'change' }],
  disCountMethod: [
    { message: '请选择结算优惠方式', required: true, trigger: 'change' },
  ],
};

const unifiedPriceRules: Rule[] = [
  { message: '请输入统一电价', required: true, trigger: 'change' },
];

/** 年限折扣可编辑行 */
const ageRows = ref<AgeDiscount[]>([]);
/** 消纳折扣可编辑行 */
const absorptionRows = ref<AbsorptionDiscount[]>([]);

const AGE_COLUMNS: TableColumnsType = [
  { dataIndex: 'date', key: 'date', title: '执行时间段', width: 260 },
  { dataIndex: 'disCount', key: 'disCount', title: '优惠折扣', width: 150 },
  { key: 'action', title: '操作', width: 80 },
];

const ABSORPTION_COLUMNS: TableColumnsType = [
  { dataIndex: 'minValue', key: 'minValue', title: '消纳率（%）', width: 130 },
  { key: 'tilde', title: '', width: 40 },
  { dataIndex: 'maxValue', key: 'maxValue', title: '', width: 130 },
  { dataIndex: 'disCount', key: 'disCount', title: '优惠折扣', width: 150 },
  { key: 'action', title: '操作', width: 80 },
];

function clean(value: string | undefined): string {
  return !value || value === '-' ? '' : value;
}

function yesNoOf(value: TriState): YesNoValue | undefined {
  return value === '是' || value === '否' ? value : undefined;
}

async function openSetting(row: ChargeSettingRow) {
  editingRow.value = row;
  const organization = ORGANIZATIONS.find(
    (item) => item.name === row.organization,
  );

  Object.assign(form, {
    billServiceCharge: yesNoOf(row.billServiceCharge),
    channel: clean(row.channel) || undefined,
    concatno: clean(row.concatno),
    contact: clean(row.contact),
    contractNo: clean(row.contractNo),
    disCountMethod:
      row.disCountMethod === '-' ? undefined : row.disCountMethod,
    electricityPriceChargeMode:
      row.electricityPriceChargeMode === '-'
        ? undefined
        : row.electricityPriceChargeMode,
    electricityType: row.electricityType,
    hasAdditionalSubsidies: yesNoOf(row.hasAdditionalSubsidies),
    hasStipulation7DayConfirmation: yesNoOf(row.hasStipulation7DayConfirmation),
    localSubsidies: row.localSubsidies,
    organUuid: organization?.uuid,
    paymentStatement: clean(row.paymentStatement),
    projectcode: clean(row.projectcode),
    projectname: clean(row.projectname),
    settlementType: row.settlementType,
    taxpayerNum: clean(row.taxpayerNum),
    unifiedPrice: row.unifiedPrice,
  });

  ageRows.value = (row.ageDiscounts ?? []).map((item) => ({
    disCount: item.disCount,
    date:
      item.startMonth && item.endMonth
        ? [
            dayjs(`${item.startMonth}-01`, 'YYYY-MM-DD'),
            dayjs(`${item.endMonth}-01`, 'YYYY-MM-DD'),
          ]
        : undefined,
    id: item.id,
  }));

  absorptionRows.value = (row.absorptionDiscounts ?? []).map((item) => ({
    ...item,
  }));

  editOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

function addAgeRow() {
  ageRows.value.push({ id: `age-${Date.now()}` });
}

function removeAgeRow(id: string) {
  ageRows.value = ageRows.value.filter((item) => item.id !== id);
}

function addAbsorptionRow() {
  absorptionRows.value.push({ id: `absorption-${Date.now()}` });
}

function removeAbsorptionRow(id: string) {
  absorptionRows.value = absorptionRows.value.filter((item) => item.id !== id);
}

/** 可编辑折扣表沿用原站的必填校验：执行时间段/消纳率与优惠折扣 */
function validateDiscountTables(): boolean {
  if (form.disCountMethod === 'Age') {
    if (ageRows.value.length === 0) {
      message.warning('请至少添加一条年限折扣');
      return false;
    }
    for (const row of ageRows.value) {
      if (!row.date?.[0] || !row.date?.[1]) {
        message.warning('请选择年限折扣的执行时间段');
        return false;
      }
      if (row.disCount === undefined || row.disCount === null) {
        message.warning('请输入年限折扣的优惠折扣');
        return false;
      }
    }
  }

  if (form.disCountMethod === 'Absorption') {
    if (absorptionRows.value.length === 0) {
      message.warning('请至少添加一条消纳折扣');
      return false;
    }
    for (const row of absorptionRows.value) {
      if (row.minValue === undefined || row.minValue === null) {
        message.warning('请输入消纳折扣的消纳率');
        return false;
      }
      if (row.disCount === undefined || row.disCount === null) {
        message.warning('请输入消纳折扣的优惠折扣');
        return false;
      }
    }
  }

  return true;
}

async function submitSetting() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  if (!validateDiscountTables()) {
    return;
  }

  const row = editingRow.value;
  if (!row) {
    return;
  }

  const organization = ORGANIZATIONS.find(
    (item) => item.uuid === form.organUuid,
  );

  row.organization = organization?.name ?? '-';
  row.organUuid = organization?.uuid;
  row.channel = form.channel || '-';
  row.contractNo = form.contractNo.trim() || '-';
  row.concatno = form.concatno.trim() || '-';
  row.contact = form.contact.trim() || '-';
  row.projectcode = form.projectcode.trim() || '-';
  row.projectname = form.projectname.trim() || '-';
  row.taxpayerNum = form.taxpayerNum.trim() || '-';
  row.electricityPriceChargeMode = form.electricityPriceChargeMode ?? '-';
  row.electricityType =
    form.electricityPriceChargeMode === 'TouPrice'
      ? form.electricityType
      : undefined;
  row.unifiedPrice =
    form.electricityPriceChargeMode === 'UnifiedPrice'
      ? form.unifiedPrice
      : undefined;
  row.disCountMethod = form.disCountMethod ?? '-';
  row.localSubsidies = form.localSubsidies;
  row.billServiceCharge = form.billServiceCharge ?? '-';
  row.hasAdditionalSubsidies = form.hasAdditionalSubsidies ?? '-';
  row.settlementType = form.settlementType;
  row.hasStipulation7DayConfirmation =
    form.hasStipulation7DayConfirmation ?? '-';
  row.paymentStatement = form.paymentStatement.trim() || '-';

  row.ageDiscounts =
    form.disCountMethod === 'Age'
      ? ageRows.value.map((item) => ({
          disCount: item.disCount,
          endMonth: item.date?.[1]?.format('YYYY-MM'),
          id: item.id,
          startMonth: item.date?.[0]?.format('YYYY-MM'),
        }))
      : undefined;

  row.absorptionDiscounts =
    form.disCountMethod === 'Absorption'
      ? absorptionRows.value.map((item) => ({
          disCount: item.disCount,
          id: item.id,
          maxValue: item.maxValue,
          minValue: item.minValue,
        }))
      : undefined;

  editOpen.value = false;
  message.success(`「${row.station}」计费设置已保存`);
}

/* --------------------------- 独立分时电价配置弹窗 --------------------------- */

interface PriceConfigForm {
  additionalFees?: number;
  flatConfig?: number;
  month?: Dayjs;
  peakConfig?: number;
  tipConfig?: number;
  valleyConfig?: number;
  whetherToExecute?: YesNoValue;
}

const priceConfigOpen = ref(false);
const priceConfigRef = ref<FormInstance>();
const priceConfigDraft = reactive<PriceConfigForm>({
  additionalFees: undefined,
  flatConfig: undefined,
  month: undefined,
  peakConfig: undefined,
  tipConfig: undefined,
  valleyConfig: undefined,
  whetherToExecute: '是',
});

const priceConfigTitle = computed(
  () => `${editingRow.value?.station ?? ''} 电价配置`,
);

function openPriceConfig() {
  const config = editingRow.value?.priceConfig;
  priceConfigDraft.month = config?.month
    ? dayjs(`${config.month}-01`, 'YYYY-MM-DD')
    : dayjs().startOf('month');
  priceConfigDraft.whetherToExecute = config?.whetherToExecute ?? '是';
  priceConfigDraft.additionalFees = config?.additionalFees;
  priceConfigDraft.tipConfig = config?.tipConfig;
  priceConfigDraft.peakConfig = config?.peakConfig;
  priceConfigDraft.flatConfig = config?.flatConfig;
  priceConfigDraft.valleyConfig = config?.valleyConfig;
  priceConfigOpen.value = true;
}

async function savePriceConfig() {
  try {
    await priceConfigRef.value?.validate();
  } catch {
    return;
  }

  const row = editingRow.value;
  if (!row) {
    return;
  }

  row.priceConfig = {
    additionalFees: priceConfigDraft.additionalFees,
    flatConfig: priceConfigDraft.flatConfig,
    month: priceConfigDraft.month?.format('YYYY-MM'),
    peakConfig: priceConfigDraft.peakConfig,
    tipConfig: priceConfigDraft.tipConfig,
    valleyConfig: priceConfigDraft.valleyConfig,
    whetherToExecute: priceConfigDraft.whetherToExecute,
  };
  priceConfigOpen.value = false;
  message.success('保存成功！');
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
    DISCOUNT_LABELS[row.disCountMethod as DiscountKey] ?? row.disCountMethod,
    CHARGE_MODE_LABELS[row.electricityPriceChargeMode as ChargeModeKey] ??
      row.electricityPriceChargeMode,
    row.contact,
    row.contractNo,
    row.billServiceCharge,
    row.hasAdditionalSubsidies,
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
      :body-style="{ maxHeight: '70vh', overflowY: 'auto', paddingRight: '12px' }"
      :mask-closable="false"
      :width="'min(1040px, 96vw)'"
      cancel-text="取消"
      ok-text="保存"
      title="计费设置"
      @ok="submitSetting"
    >
      <div class="setting-hero">
        <div class="flex gap-2">
          <span class="text-muted-foreground shrink-0">电站名称：</span>
          <span class="break-all">{{ editingRow?.station }}</span>
        </div>
        <div class="flex gap-2">
          <span class="text-muted-foreground shrink-0">电站 ID：</span>
          <span class="break-all">{{ editingRow?.powerStationId }}</span>
        </div>
      </div>

      <Form
        ref="formRef"
        :model="form"
        :rules="rules"
        layout="vertical"
        @submit.prevent
      >
        <section class="setting-section">
          <div class="setting-section__title">基本信息</div>
          <div class="setting-grid">
            <Form.Item label="结算组织" name="organUuid">
              <Select
                v-model:value="form.organUuid"
                :options="organizationOptions"
                allow-clear
                placeholder="请选择结算组织"
                show-search
              />
            </Form.Item>

            <Form.Item label="开发渠道" name="channel">
              <Select
                v-model:value="form.channel"
                :options="channelOptions"
                allow-clear
                placeholder="请选择开发渠道"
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

            <Form.Item label="客户编码" name="concatno">
              <Input
                v-model:value="form.concatno"
                :maxlength="40"
                allow-clear
                placeholder="请输入客户编码"
              />
            </Form.Item>

            <Form.Item label="开票客户名称" name="contact">
              <Input
                v-model:value="form.contact"
                :maxlength="50"
                allow-clear
                placeholder="请输入开票客户名称"
              />
            </Form.Item>

            <Form.Item label="项目编码" name="projectcode">
              <Input
                v-model:value="form.projectcode"
                :maxlength="40"
                allow-clear
                placeholder="请输入项目编码"
              />
            </Form.Item>

            <Form.Item label="项目名称" name="projectname">
              <Input
                v-model:value="form.projectname"
                :maxlength="60"
                allow-clear
                placeholder="请输入项目名称"
              />
            </Form.Item>

            <Form.Item label="纳税人识别号" name="taxpayerNum">
              <Input
                v-model:value="form.taxpayerNum"
                :maxlength="30"
                allow-clear
                placeholder="请输入纳税人识别号"
              />
            </Form.Item>
          </div>
        </section>

        <section class="setting-section">
          <div class="setting-section__title">详细信息</div>
          <div class="setting-grid">
            <Form.Item label="电费计价方式" name="electricityPriceChargeMode">
              <Radio.Group
                v-model:value="form.electricityPriceChargeMode"
                :options="CHARGE_MODE_OPTIONS"
              />
            </Form.Item>

            <Form.Item
              v-if="form.electricityPriceChargeMode === 'UnifiedPrice'"
              label="统一电价"
              name="unifiedPrice"
              :rules="unifiedPriceRules"
            >
              <InputNumber
                v-model:value="form.unifiedPrice"
                :min="0"
                :precision="4"
                addon-after="元/kWh"
                class="w-full"
                placeholder="请输入统一电价"
              />
            </Form.Item>

            <Form.Item
              v-if="form.electricityPriceChargeMode === 'TouPrice'"
              label="电价类型"
              name="electricityType"
            >
              <Select
                v-model:value="form.electricityType"
                :options="electricityTypeOptions"
                allow-clear
                placeholder="请选择电价类型"
              />
            </Form.Item>

            <Form.Item
              v-if="form.electricityPriceChargeMode === 'UNIQUE_TIME_DIVISION'"
              label="电价配置"
            >
              <Button @click="openPriceConfig">独立分时电价配置</Button>
            </Form.Item>

            <Form.Item label="补贴电价" name="localSubsidies">
              <InputNumber
                v-model:value="form.localSubsidies"
                :min="0"
                :precision="4"
                addon-after="元/kWh"
                class="w-full"
                placeholder="请输入补贴电价"
              />
            </Form.Item>

            <Form.Item
              label="是否包含银行转账手续费"
              name="billServiceCharge"
            >
              <Radio.Group
                v-model:value="form.billServiceCharge"
                :options="YES_NO_OPTIONS"
              />
            </Form.Item>

            <Form.Item
              label="是否去除政府性基金及附加费用"
              name="hasAdditionalSubsidies"
            >
              <Radio.Group
                v-model:value="form.hasAdditionalSubsidies"
                :options="YES_NO_OPTIONS"
              />
            </Form.Item>

            <Form.Item label="结算方式" name="settlementType">
              <Select
                v-model:value="form.settlementType"
                :options="SETTLEMENT_TYPE_OPTIONS"
                allow-clear
                placeholder="请选择结算方式"
              />
            </Form.Item>

            <Form.Item
              label="账单推送超时自动确认"
              name="hasStipulation7DayConfirmation"
            >
              <Radio.Group
                v-model:value="form.hasStipulation7DayConfirmation"
                :options="YES_NO_OPTIONS"
              />
            </Form.Item>
          </div>

          <Form.Item label="电费缴付说明" name="paymentStatement">
            <Input.TextArea
              v-model:value="form.paymentStatement"
              :maxlength="200"
              :rows="2"
              placeholder="请输入电费缴付说明"
            />
          </Form.Item>

          <Form.Item label="结算优惠方式" name="disCountMethod">
            <Radio.Group
              v-model:value="form.disCountMethod"
              :options="DISCOUNT_OPTIONS"
            />
          </Form.Item>

          <div v-if="form.disCountMethod === 'Age'" class="discount-editor">
            <Table
              :columns="AGE_COLUMNS"
              :data-source="ageRows"
              :pagination="false"
              :scroll="{ x: 520 }"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'date'">
                  <DatePicker.RangePicker
                    v-model:value="record.date"
                    :allow-clear="false"
                    class="w-full"
                    picker="month"
                  />
                </template>
                <template v-else-if="column.key === 'disCount'">
                  <InputNumber
                    v-model:value="record.disCount"
                    :max="100"
                    :min="0"
                    addon-after="%"
                    class="w-full"
                    placeholder="请输入优惠折扣"
                  />
                </template>
                <template v-else-if="column.key === 'action'">
                  <Button
                    danger
                    size="small"
                    type="link"
                    @click="removeAgeRow(record.id)"
                  >
                    删除
                  </Button>
                </template>
              </template>
            </Table>
            <Button block class="mt-2" type="dashed" @click="addAgeRow">
              添加一行数据
            </Button>
          </div>

          <div
            v-else-if="form.disCountMethod === 'Absorption'"
            class="discount-editor"
          >
            <Table
              :columns="ABSORPTION_COLUMNS"
              :data-source="absorptionRows"
              :pagination="false"
              :scroll="{ x: 560 }"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'minValue'">
                  <InputNumber
                    v-model:value="record.minValue"
                    :max="100"
                    :min="0"
                    class="w-full"
                    placeholder="最小值"
                  />
                </template>
                <template v-else-if="column.key === 'tilde'">
                  <span class="text-muted-foreground">~</span>
                </template>
                <template v-else-if="column.key === 'maxValue'">
                  <InputNumber
                    v-model:value="record.maxValue"
                    :max="100"
                    :min="0"
                    class="w-full"
                    placeholder="最大值"
                  />
                </template>
                <template v-else-if="column.key === 'disCount'">
                  <InputNumber
                    v-model:value="record.disCount"
                    :max="100"
                    :min="0"
                    addon-after="%"
                    class="w-full"
                    placeholder="请输入优惠折扣"
                  />
                </template>
                <template v-else-if="column.key === 'action'">
                  <Button
                    danger
                    size="small"
                    type="link"
                    @click="removeAbsorptionRow(record.id)"
                  >
                    删除
                  </Button>
                </template>
              </template>
            </Table>
            <Button block class="mt-2" type="dashed" @click="addAbsorptionRow">
              添加一行数据
            </Button>
          </div>
        </section>

        <div class="setting-notice">
          <div class="setting-notice__title">注意</div>
          <p>
            1、对电站进行计费设置是平台进行电量和电费统计的前提，请及时完成相关计费设置；
          </p>
          <p>
            2、当电站计费设置修改后，仅会作用于未来下一周期的数据，对历史数据无影响，
          </p>
          <p>
            比如当月修改的计费设置，如果当月已经产生了账单，那么当月的账单不受影响，次月开始使用新设置的计费参数，如当月账单需要使用新的计费方式，则需要将账单删除，重新生成即可
          </p>
        </div>
      </Form>
    </Modal>

    <Modal
      v-model:open="priceConfigOpen"
      :mask-closable="false"
      :title="priceConfigTitle"
      :width="'min(560px, 94vw)'"
      cancel-text="取消"
      ok-text="保存"
      @ok="savePriceConfig"
    >
      <Form
        ref="priceConfigRef"
        :model="priceConfigDraft"
        layout="vertical"
        @submit.prevent
      >
        <Form.Item
          label="月份"
          name="month"
          :rules="[{ message: '请选择月份', required: true, trigger: 'change' }]"
        >
          <DatePicker
            v-model:value="priceConfigDraft.month"
            class="w-full"
            picker="month"
            placeholder="请选择月份"
          />
        </Form.Item>

        <Form.Item label="尖峰电价" name="whetherToExecute">
          <Radio.Group
            v-model:value="priceConfigDraft.whetherToExecute"
            :options="YES_NO_OPTIONS"
          />
        </Form.Item>

        <Form.Item
          label="政府性基金及附加费用"
          name="additionalFees"
          :rules="[
            {
              message: '请输入政府性基金及附加费用',
              required: true,
              trigger: 'change',
            },
          ]"
        >
          <InputNumber
            v-model:value="priceConfigDraft.additionalFees"
            :min="0"
            :precision="4"
            addon-after="元/kWh"
            class="w-full"
            placeholder="请输入政府性基金及附加费用"
          />
        </Form.Item>

        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Form.Item label="尖值电价" name="tipConfig">
            <InputNumber
              v-model:value="priceConfigDraft.tipConfig"
              :min="0"
              :precision="4"
              addon-after="元/kWh"
              class="w-full"
              placeholder="请输入尖值电价"
            />
          </Form.Item>
          <Form.Item label="峰值电价" name="peakConfig">
            <InputNumber
              v-model:value="priceConfigDraft.peakConfig"
              :min="0"
              :precision="4"
              addon-after="元/kWh"
              class="w-full"
              placeholder="请输入峰值电价"
            />
          </Form.Item>
          <Form.Item label="平值电价" name="flatConfig">
            <InputNumber
              v-model:value="priceConfigDraft.flatConfig"
              :min="0"
              :precision="4"
              addon-after="元/kWh"
              class="w-full"
              placeholder="请输入平值电价"
            />
          </Form.Item>
          <Form.Item label="谷值电价" name="valleyConfig">
            <InputNumber
              v-model:value="priceConfigDraft.valleyConfig"
              :min="0"
              :precision="4"
              addon-after="元/kWh"
              class="w-full"
              placeholder="请输入谷值电价"
            />
          </Form.Item>
        </div>
      </Form>
    </Modal>

    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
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

/* ------------------------------ 计费设置弹窗 ------------------------------ */

.setting-hero {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  margin-bottom: 20px;
  font-size: 13px;
  line-height: 1.7;
  border-radius: 8px;
  background: hsl(var(--muted));
}

.setting-section + .setting-section {
  margin-top: 8px;
}

.setting-section__title {
  padding-left: 8px;
  margin-bottom: 16px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  border-left: 3px solid hsl(var(--primary));
}

.setting-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0 16px;
}

@media (min-width: 640px) {
  .setting-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* 弹窗内表单纵向留白略紧，避免内容过长 */
.setting-grid :deep(.ant-form-item) {
  margin-bottom: 18px;
}

.setting-grid :deep(.ant-form-item-label) {
  padding-bottom: 4px;
}

.discount-editor {
  padding: 12px;
  margin-bottom: 20px;
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
  background: hsl(var(--muted) / 40%);
}

.discount-editor :deep(.ant-table) {
  background: transparent;
}

.discount-editor :deep(.ant-table-thead > tr > th) {
  background: transparent;
}

.setting-notice {
  padding: 12px 16px;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.9;
  color: hsl(var(--muted-foreground));
  border-radius: 8px;
  background: hsl(var(--muted));
}

.setting-notice__title {
  margin-bottom: 4px;
  font-size: 13px;
  font-weight: 600;
  color: hsl(var(--foreground));
}

.setting-notice p {
  margin-bottom: 0;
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
