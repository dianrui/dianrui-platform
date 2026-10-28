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
  Table,
  Tabs,
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationConfigPrice' });

/** 源站表头的两级分类：两部制 / 单一制 */
type Category = 'BINARY_SYSTEM_KILO_VOLT' | 'UNITARY_SYSTEM_KILO_VOLT';

/** 源站「电价类型管理」维护的电压等级页签 */
interface PriceTypeConfig {
  category: Category;
  name: string;
  sort: number;
  uuid: string;
}

interface PriceRow {
  /** 政府性基金及附加费用（元/kWh） */
  additionalFees: number;
  /** 应用区域展示文案，多个区域用顿号分隔 */
  area: string;
  category: Category;
  /** 电价类型 uuid */
  electricityType: string;
  id: number;
  /** 执行月份 YYYY-MM */
  month: string;
  /** 月份中间日，仅用于共享筛选栏的日期比较 */
  monthDate: string;
  name: string;
  /** 平值电价（元/kWh） */
  flatConfig: number | null;
  /** 峰值电价（元/kWh） */
  peakConfig: number | null;
  /** 已选区域 key，形如 山西省太原市 */
  regionUuids: string[];
  /** 尖值电价（元/kWh） */
  tipConfig: number | null;
  updateTime: string;
  /** 谷值电价（元/kWh） */
  valleyConfig: number | null;
  /** 是否执行尖峰电价 */
  whetherToExecute: '否' | '是';
}

const BINARY: Category = 'BINARY_SYSTEM_KILO_VOLT';
const UNITARY: Category = 'UNITARY_SYSTEM_KILO_VOLT';

const CATEGORY_OPTIONS: Array<{ label: string; value: Category }> = [
  { label: '两部制', value: BINARY },
  { label: '单一制', value: UNITARY },
];

/** 与源站「电价类型管理」中的电压页签保持一致（默认两部制 4 个页签） */
const INITIAL_TYPES: PriceTypeConfig[] = [
  { category: BINARY, name: '1-10千伏', sort: 1, uuid: 'bt-1-10' },
  { category: BINARY, name: '110千伏', sort: 2, uuid: 'bt-110' },
  { category: BINARY, name: '35千伏', sort: 3, uuid: 'bt-35' },
  { category: BINARY, name: '220千伏', sort: 4, uuid: 'bt-220' },
  { category: UNITARY, name: '不到1千伏', sort: 1, uuid: 'st-lt-1' },
  { category: UNITARY, name: '1-10（20千伏）', sort: 2, uuid: 'st-1-10' },
  { category: UNITARY, name: '35千伏', sort: 3, uuid: 'st-35' },
];

/** 每个电压页签下的演示电价条数：合计 38 条，两部制 30 条、单一制 8 条 */
const TYPE_COUNTS: Record<string, number> = {
  'bt-1-10': 14,
  'bt-110': 5,
  'bt-220': 4,
  'bt-35': 7,
  'st-1-10': 2,
  'st-35': 2,
  'st-lt-1': 4,
};

const BASE_PRICE_BY_NAME: Record<string, number> = {
  '1-10千伏': 0.6412,
  '110千伏': 0.6128,
  '220千伏': 0.5963,
  '35千伏': 0.6295,
  '1-10（20千伏）': 0.6412,
  '不到1千伏': 0.658,
};

/** 与平台电站所在区域保持一致（山西 + 江苏），区域树细化到区/县 */
const REGION_SEEDS = [
  {
    cities: [
      {
        districts: [
          '小店区',
          '迎泽区',
          '杏花岭区',
          '尖草坪区',
          '万柏林区',
          '晋源区',
          '清徐县',
          '阳曲县',
          '娄烦县',
          '古交市',
        ],
        name: '太原市',
      },
      {
        districts: [
          '榆次区',
          '太谷区',
          '榆社县',
          '左权县',
          '和顺县',
          '昔阳县',
          '寿阳县',
          '祁县',
          '平遥县',
          '灵石县',
          '介休市',
        ],
        name: '晋中市',
      },
    ],
    province: '山西省',
  },
  {
    cities: [
      {
        districts: [
          '崇川区',
          '通州区',
          '海门区',
          '如东县',
          '启东市',
          '如皋市',
          '海安市',
        ],
        name: '南通市',
      },
      {
        districts: [
          '姑苏区',
          '虎丘区',
          '吴中区',
          '相城区',
          '吴江区',
          '常熟市',
          '张家港市',
          '昆山市',
          '太仓市',
        ],
        name: '苏州市',
      },
      {
        districts: ['天宁区', '钟楼区', '新北区', '武进区', '金坛区', '溧阳市'],
        name: '常州市',
      },
      {
        districts: [
          '亭湖区',
          '盐都区',
          '大丰区',
          '响水县',
          '滨海县',
          '阜宁县',
          '射阳县',
          '建湖县',
          '东台市',
        ],
        name: '盐城市',
      },
      {
        districts: ['锡山区', '惠山区', '滨湖区', '梁溪区', '新吴区', '江阴市', '宜兴市'],
        name: '无锡市',
      },
      {
        districts: [
          '鼓楼区',
          '云龙区',
          '贾汪区',
          '泉山区',
          '铜山区',
          '丰县',
          '沛县',
          '睢宁县',
          '新沂市',
          '邳州市',
        ],
        name: '徐州市',
      },
    ],
    province: '江苏省',
  },
] as const;

/** 演示数据按「先轮换城市、再轮换区县」落到区/县：山西省太原市迎泽区、江苏省苏州市昆山市 … */
const CITY_SEEDS = REGION_SEEDS.flatMap((province) =>
  province.cities.map((city) => ({
    city: city.name,
    districts: city.districts.map(
      (district) => `${province.province}${city.name}${district}`,
    ),
  })),
);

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

const TWO_PART_SUFFIX = [
  '',
  '（代理购电）',
  '（含输配电价）',
  '',
  '（峰谷分时）',
] as const;

const SINGLE_SUFFIX = ['', '', '（峰谷分时）'] as const;

const priceTypes = ref<PriceTypeConfig[]>(
  INITIAL_TYPES.map((item) => ({ ...item })),
);

function typesOf(category: Category) {
  return priceTypes.value
    .filter((item) => item.category === category)
    .slice()
    .sort((left, right) => left.sort - right.sort || left.name.localeCompare(right.name));
}

/** 构造本地演示数据：按电价类型分配电压等级，四个电压页签共 38 条 */
function createRows(): PriceRow[] {
  const rows: PriceRow[] = [];
  let id = 0;

  for (const type of priceTypes.value) {
    const count = TYPE_COUNTS[type.uuid] ?? 0;
    const twoPart = type.category === BINARY;
    const suffixList = twoPart ? TWO_PART_SUFFIX : SINGLE_SUFFIX;
    const base = BASE_PRICE_BY_NAME[type.name] ?? 0.62;

    for (let index = 0; index < count; index += 1) {
      const city = CITY_SEEDS[index % CITY_SEEDS.length]!;
      const districtIndex =
        Math.floor(index / CITY_SEEDS.length) % city.districts.length;
      const area = city.districts[districtIndex]!;
      const month = MONTHS[Math.floor(index / 2) % MONTHS.length]!;
      const suffix = suffixList[(index + Math.floor(index / 2)) % suffixList.length]!;
      const whetherToExecute: '否' | '是' = index % 2 === 0 ? '是' : '否';

      id += 1;
      rows.push({
        additionalFees: Number((0.0234 + (index % 4) * 0.0027).toFixed(4)),
        area,
        category: type.category,
        electricityType: type.uuid,
        flatConfig: Number((base + (index % 5) * 0.0027).toFixed(4)),
        id,
        month,
        monthDate: `${month}-15`,
        name: `${city.city}${twoPart ? '两部制大工业电价' : '一般工商业电价'}${suffix}`,
        peakConfig: Number((base + 0.15 + (index % 3) * 0.003).toFixed(4)),
        regionUuids: [area],
        tipConfig:
          whetherToExecute === '是'
            ? Number((base + 0.22 + (index % 3) * 0.004).toFixed(4))
            : null,
        updateTime: `${month}-${String((index % 5) + 2).padStart(2, '0')} 09:${String(
          (index * 7) % 60,
        ).padStart(2, '0')}:00`,
        valleyConfig: Number((base - 0.18).toFixed(4)),
        whetherToExecute,
      });
    }
  }

  return rows;
}

const rows = ref<PriceRow[]>(createRows());

/** 当前两级分类（源站页签左侧的下拉） */
const activeCategory = ref<Category>(BINARY);
/** 当前电压等级页签（源站页签 key 为电价类型 uuid） */
const activeTypeId = ref<string>(typesOf(BINARY)[0]?.uuid ?? '');

const categoryTypes = computed(() => typesOf(activeCategory.value));

const typeTabs = computed(() =>
  categoryTypes.value.map((item) => ({ label: item.name, value: item.uuid })),
);

const typeRows = computed(() =>
  rows.value.filter((row) => row.electricityType === activeTypeId.value),
);

/** 共享列表组件没有清空勾选的 API，批量删除后重挂载以同步选择状态 */
const viewKey = ref(0);

/** 切换两级分类时同步切换到该分类下的第一个电压页签 */
function selectCategory(category: Category, typeId?: string) {
  activeCategory.value = category;
  const list = typesOf(category);
  activeTypeId.value =
    typeId && list.some((item) => item.uuid === typeId)
      ? typeId
      : (list[0]?.uuid ?? '');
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
  tabs: typeTabs.value,
  title: '电价维护',
  toolbarActions: [{ key: 'batch-delete', label: '批量删除' }],
}));

/* -------------------------------- 新建 / 编辑 -------------------------------- */

interface RegionTreeNode {
  children?: RegionTreeNode[];
  key: string;
  title: string;
}

interface RegionOption {
  /** 所属市，用于自动生成电价名称 */
  cityTitle?: string;
  /** 区/县名称，选中区县时用于自动生成电价名称 */
  districtTitle?: string;
  hasChildren: boolean;
  /** 节点 key，本身即完整区域名称，如 山西省太原市迎泽区 */
  key: string;
  /** 1 省、2 市、3 区/县 */
  level: number;
  /** 所有上级节点 key */
  parentKeys: string[];
  title: string;
}

const REGION_TREE: RegionTreeNode[] = REGION_SEEDS.map((province) => {
  const provinceKey = province.province;
  return {
    key: provinceKey,
    title: provinceKey,
    children: province.cities.map((city) => {
      const cityKey = `${provinceKey}${city.name}`;
      return {
        key: cityKey,
        title: city.name,
        children: city.districts.map((district) => ({
          key: `${cityKey}${district}`,
          title: district,
        })),
      };
    }),
  };
});

const DEFAULT_EXPANDED_REGIONS = REGION_TREE.map((province) => province.key);

const REGION_OPTIONS: RegionOption[] = [];
const REGION_OPTION_MAP = new Map<string, RegionOption>();

function collectRegionOptions(
  nodes: RegionTreeNode[],
  parentKeys: string[] = [],
  level = 1,
  cityTitle?: string,
) {
  for (const node of nodes) {
    const option: RegionOption = {
      cityTitle,
      hasChildren: Boolean(node.children?.length),
      key: node.key,
      level,
      parentKeys,
      title: node.title,
    };
    if (level === 2) option.cityTitle = node.title;
    if (level === 3) option.districtTitle = node.title;

    REGION_OPTIONS.push(option);
    REGION_OPTION_MAP.set(option.key, option);

    if (node.children?.length) {
      collectRegionOptions(
        node.children,
        [...parentKeys, node.key],
        level + 1,
        level === 2 ? node.title : cityTitle,
      );
    }
  }
}

collectRegionOptions(REGION_TREE);

const formOpen = ref(false);
const editingId = ref<null | number>(null);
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
const expandedRegionKeys = ref<string[]>([...DEFAULT_EXPANDED_REGIONS]);

/**
 * 已选区域：只展示勾选层级最高的节点。
 * 例如整市勾选时展示「山西省太原市」，单独勾选区县时展示「山西省太原市迎泽区」。
 */
const selectedRegions = computed(() => {
  const checked = new Set(checkedRegionKeys.value);
  return REGION_OPTIONS.filter(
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
  name: [
    { max: 40, message: '最多 40 个字符', trigger: 'blur' },
  ],
  whetherToExecute: [
    { message: '请选择是否执行尖峰电价', required: true, trigger: 'change' },
  ],
}));

const dialogTitle = computed(() => (editingId.value ? '编辑电价' : '新建电价'));

function resetForm() {
  form.additionalFees = undefined;
  form.electricityType = activeTypeId.value || priceTypes.value[0]?.uuid || '';
  form.flatConfig = undefined;
  form.month = undefined;
  form.name = '';
  form.peakConfig = undefined;
  form.tipConfig = undefined;
  form.valleyConfig = undefined;
  form.whetherToExecute = undefined;
  checkedRegionKeys.value = [];
  expandedRegionKeys.value = [...DEFAULT_EXPANDED_REGIONS];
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
  form.additionalFees = row.additionalFees ?? undefined;
  form.electricityType = row.electricityType;
  form.flatConfig = row.flatConfig ?? undefined;
  form.month = dayjs(`${row.month}-01`);
  form.name = row.name;
  form.peakConfig = row.peakConfig ?? undefined;
  form.tipConfig = row.tipConfig ?? undefined;
  form.valleyConfig = row.valleyConfig ?? undefined;
  form.whetherToExecute = row.whetherToExecute;
  checkedRegionKeys.value =
    row.regionUuids.length > 0
      ? [...row.regionUuids]
      : row.area.split('、').filter(Boolean);
  expandForRegions(checkedRegionKeys.value);
  formOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

function handleCategoryChange(value: unknown) {
  if (value === BINARY || value === UNITARY) {
    selectCategory(value as Category);
  }
}

function expandForRegions(keys: string[]) {
  const expanded = new Set<string>(DEFAULT_EXPANDED_REGIONS);
  for (const key of keys) {
    const option = REGION_OPTION_MAP.get(key);
    if (!option) continue;
    option.parentKeys.forEach((parentKey) => expanded.add(parentKey));
    if (option.hasChildren) expanded.add(key);
  }
  expandedRegionKeys.value = [...expanded];
}

function handleRegionExpand(keys: Array<number | string>) {
  expandedRegionKeys.value = keys.map((key) => String(key));
}

function handleRegionCheck(keys: Array<number | string> | { checked: Array<number | string> }) {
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

  const type = priceTypes.value.find((item) => item.uuid === form.electricityType);
  if (!type) {
    message.warning('请选择电价类型');
    return;
  }

  const month = dayjs(form.month).format('YYYY-MM');
  const area = regions.map((region) => region.key).join('、');
  const firstRegion = regions[0]!;
  const location = `${firstRegion.cityTitle ?? firstRegion.title}${firstRegion.districtTitle ?? ''}`;
  const autoName = `${location}${type.name}电价`;

  const payload: Omit<PriceRow, 'id'> = {
    additionalFees: Number(form.additionalFees ?? 0),
    area,
    category: type.category,
    electricityType: type.uuid,
    flatConfig: form.flatConfig ?? null,
    month,
    monthDate: `${month}-15`,
    name: form.name.trim() || autoName,
    peakConfig: form.peakConfig ?? null,
    regionUuids: checkedRegionKeys.value.filter((key) =>
      REGION_OPTION_MAP.has(key),
    ),
    tipConfig: form.tipConfig ?? null,
    updateTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    valleyConfig: form.valleyConfig ?? null,
    whetherToExecute: form.whetherToExecute ?? '否',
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
  /* 保存的类型与当前页签不一致时自动切过去，避免“保存成功却看不到” */
  selectCategory(type.category, type.uuid);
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

/* ------------------------------- 电价类型管理 -------------------------------- */

const typeManageOpen = ref(false);
const manageCategory = ref<Category>(BINARY);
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
  return typesOf(manageCategory.value).reduce(
    (max, item) => Math.max(max, item.sort),
    0,
  ) + 1;
}

const manageRows = computed(() => {
  const list: PriceTypeConfig[] = typesOf(manageCategory.value).map((item) => ({
    ...item,
  }));
  if (newDraft.value) {
    list.push({
      category: manageCategory.value,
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

function saveEdit() {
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
  if (editingUuid.value === NEW_TYPE_UUID) {
    priceTypes.value.push({
      category: manageCategory.value,
      name,
      sort,
      uuid: `price-type-${Date.now()}`,
    });
  } else {
    const target = priceTypes.value.find(
      (item) => item.uuid === editingUuid.value,
    );
    if (!target) return;
    target.name = name;
    target.sort = sort;
  }

  cancelEdit();
  message.success('保存成功！');
}

function deleteType(record: Record<string, any>) {
  if (record.uuid === NEW_TYPE_UUID) {
    cancelEdit();
    return;
  }

  const used = rows.value.filter(
    (row) => row.electricityType === record.uuid,
  ).length;
  if (used > 0) {
    message.warning(`该电价类型下存在 ${used} 条电价，请先删除相关电价`);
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
    onOk: () => {
      priceTypes.value = priceTypes.value.filter(
        (item) => item.uuid !== record.uuid,
      );
      if (activeTypeId.value === record.uuid) {
        selectCategory(activeCategory.value);
      }
      message.success('删除成功！');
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
    '电价类型',
    '政府性基金及附加费用(元/kWh)',
    '尖峰电价',
    '尖值电价(元/kWh)',
    '峰值电价(元/kWh)',
    '平值电价(元/kWh)',
    '谷值电价(元/kWh)',
  ];

  const body = typeRows.value.map((row) => [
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
      v-model:active-tab="activeTypeId"
      :config="config"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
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
    </ListPageView>

    <!-- 新建 / 编辑电价：左电价区域 + 右电价信息，字段顺序与源站电价编辑页一致 -->
    <Modal
      v-model:open="formOpen"
      :body-style="{ maxHeight: '68vh', overflowY: 'auto' }"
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
              :tree-data="REGION_TREE"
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
