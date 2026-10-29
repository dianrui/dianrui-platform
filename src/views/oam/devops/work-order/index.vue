<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Descriptions,
  Drawer,
  DescriptionsItem,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  RangePicker,
  Select,
  Switch,
  Table,
  Tree,
  Upload,
} from 'ant-design-vue';

import {
  appointWorkOrder,
  auditInspectionOrder,
  auditStringUphold,
  cancelWorkOrder,
  completeWorkOrder,
  createBatchInspectionOrder,
  createInspectionOrder,
  extendWorkOrder,
  getInspectionTypeItems,
  getInspectionTypeTree,
  getOperationManList,
  getResponsiblePersonList,
  getRoofStructureDict,
  getWorkOrderPage,
  saveWorkOrder,
} from '#/api/oam/devops';
import { auditAlarmOrder } from '#/api/oam/devops/alarm';
import {
  getPowerstationList,
  getStationAreaList,
} from '#/api/oam/powerstation/device';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

import InspectionEditModal from './components/inspection-edit-modal.vue';
import InspectionExportModal from './components/inspection-export-modal.vue';
import InspectionViewModal from './components/inspection-view-modal.vue';
import { inspectionTypeOptions } from './work-order-meta';

defineOptions({ name: 'DevOpsWorkOrder' });

const tableSize = ref<'middle' | 'small'>('middle');

const route = useRoute();
const router = useRouter();

/** 固定工单类型：告警消缺单 / 巡检工单 / 组串维护单 */
const fixedType = computed(() => {
  const seg = route.path.split('/').filter(Boolean).pop() ?? '';
  return ['ALARM_LOSS_ORDER', 'INSPECTION_ORDER', 'STRING_UPHOLD_ORDER'].includes(
    seg,
  )
    ? seg
    : '';
});

const isInspection = computed(
  () => fixedType.value === 'INSPECTION_ORDER',
);

const typeLabel: Record<string, string> = {
  ALARM_LOSS_ORDER: '告警消缺单',
  INSPECTION_ORDER: '巡检单',
  STRING_UPHOLD_ORDER: '组串维护单',
};

const stateLabel: Record<string, string> = {
  Complete: '已完成',
  Processing: '进行中',
  Unstarted: '未开始',
};

const stateColor: Record<string, string> = {
  Complete: '#52c41a',
  Processing: '#1890ff',
  Unstarted: '#8c8c8c',
};

/** 审核状态：原站枚举为 PENDING_AUDIT / PASS / NOT_PASS */
const auditLabel: Record<string, string> = {
  NOT_PASS: '未通过',
  PASS: '已通过',
  PENDING_AUDIT: '待审核',
};

const auditColor: Record<string, string> = {
  NOT_PASS: '#ff4d4f',
  PASS: '#52c41a',
  PENDING_AUDIT: '#fa8c16',
};

/** 工单状态筛选项：后端的枚举只有这三个值（PendingAudit 会返回“参数有误”） */
const stateOptions = Object.entries(stateLabel).map(([value, label]) => ({
  label,
  value,
}));
const auditOptions = Object.entries(auditLabel).map(([value, label]) => ({
  label,
  value,
}));

const loading = ref(false);
const rows = ref<DevOpsApi.WorkOrderRow[]>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const stationList = ref<Array<{ name: string; province: string; uuid: string }>>([]);

const inspectionBatch = ref(false);
const inspectionStationKeyword = ref('');
const inspectionStationKeys = ref<string[]>([]);
const inspectionRelatedOrder = ref<string>();
/** 屋顶结构 dict id */
const inspectionRoof = ref<string>();
const inspectionSummary = ref('');
const inspectionFiles = ref<any[]>([]);

/** 新建巡检单：巡检项目查询关键字 */
const inspectionProjectKeyword = ref('');
/** 已选巡检项目（字典 id） */
const inspectionProjects = ref<string[]>([]);

/** 电站区域树（含省份 regionId，新建巡检单用） */
const inspectionStations = ref<
  Array<{ name: string; province: string; regionId: string; uuid: string }>
>([]);

/** 巡检类型（字典 order_inspection_item 一级节点） */
const inspectionTypes = ref<
  Array<{ code: string; desc: string; id: string }>
>([]);

/** 当前巡检类型下的巡检项目（字典 getKeyTree/{code}） */
const inspectionItems = ref<Array<{ desc: string; id: string }>>([]);

/** 没有预置巡检项目、需要自定义检查范围的类型（原站 addItemMap） */
const CUSTOM_ITEM_TYPES = new Set(['owner_disassembles_factory', 'water_leakage']);

/** 巡检类型选项：筛选与新建都用字典 code（后端按 code 过滤/存储） */
const inspectionTypeSelectOptions = computed(() =>
  inspectionTypes.value.length > 0
    ? inspectionTypes.value.map((item) => ({
        label: item.desc,
        value: item.code,
      }))
    : inspectionTypeOptions.map((option) => ({
        label: option.label,
        value: option.value,
      })),
);

/** 屋顶结构下拉（value 用字典 id） */
const inspectionRoofSelectOptions = ref<Array<{ label: string; value: string }>>(
  ['彩钢瓦', '水泥屋顶'].map((value, index) => ({
    label: value,
    value: String(index === 0 ? 19 : 63),
  })),
);

const inspectionTypeLabel = computed(() => {
  const code = editForm.inspectionType;
  return (
    inspectionTypes.value.find((item) => item.code === code)?.desc ??
    code ??
    ''
  );
});

/** 工作负责人 / 接单人选项（value 用人员 uuid，新建巡检单提交需要） */
const inspectionOwnerOptions = computed(() =>
  responsibleOptions.value.length > 0
    ? responsibleOptions.value
    : fallbackPersonOptions().map((option) => ({
        label: option.label,
        value: option.value,
      })),
);

const inspectionOperationManOptions = computed(() =>
  operationManOptions.value.length > 0
    ? operationManOptions.value
    : fallbackPersonOptions().map((option) => ({
        label: option.label,
        value: option.value,
      })),
);

const inspectionProjectOptions = computed(() => {
  const keyword = inspectionProjectKeyword.value.trim();
  return keyword
    ? inspectionItems.value.filter((item) => item.desc.includes(keyword))
    : inspectionItems.value;
});

const inspectionRelatedOptions = computed(() =>
  rows.value
    .filter((row) => row.id !== editRow.value?.id)
    .map((row) => ({
      label: `${row.workOrderName}  ${row.siteName ?? ''}`,
      value: row.id,
    })),
);

function inspectionStationTree() {
  const provinces = new Map<string, any>();
  for (const station of inspectionStations.value) {
    const province = station.province || '其他';
    if (!provinces.has(province)) {
      provinces.set(province, {
        children: [],
        key: `province:${province}`,
        selectable: false,
        title: province,
      });
    }
    provinces.get(province).children.push({
      isStation: true,
      key: `station:${station.uuid}`,
      title: station.name.includes('不冻河')
        ? '不冻河净水厂光伏'
        : station.name.includes('三大倾')
          ? '三大倾污水厂'
          : station.name,
    });
  }
  return [...provinces.values()];
}

const inspectionTree = computed(() => {
  const tree = inspectionStationTree();
  const keyword = inspectionStationKeyword.value.trim().toLowerCase();
  if (!keyword) {
    return tree;
  }
  return tree
    .map((province: any) => ({
      ...province,
      children: province.children.filter((node: any) =>
        node.title.toLowerCase().includes(keyword),
      ),
    }))
    .filter((province: any) => province.children.length > 0);
});

const allInspectionProjectsSelected = computed(() => {
  const options = inspectionProjectOptions.value;
  return (
    options.length > 0 &&
    options.every((project) => inspectionProjects.value.includes(project.id))
  );
});

function toggleInspectionProjects(checked: boolean) {
  inspectionProjects.value = checked
    ? inspectionProjectOptions.value.map((project) => project.id)
    : [];
}

function handleInspectionSelect(keys: Array<number | string>) {
  if (inspectionBatch.value) {
    return;
  }
  const key = String(keys[0] ?? '');
  inspectionStationKeys.value = key.startsWith('station:') ? [key] : [];
}

function handleInspectionCheck(keys: any) {
  inspectionStationKeys.value = (keys ?? []).map((key: any) => String(key));
}

function handleInspectionAllProjects(event: any) {
  toggleInspectionProjects(Boolean(event?.target?.checked));
}

function handleInspectionBatchChange(checked: any) {
  if (!Boolean(checked) && inspectionStationKeys.value.length > 1) {
    inspectionStationKeys.value = inspectionStationKeys.value.slice(0, 1);
  }
}
const filters = reactive<{
  inspectionType?: string;
  siteName?: string;
  workOrderAudit?: string;
  workOrderName?: string;
  workOrderState?: string;
}>({
  inspectionType: undefined,
  siteName: undefined,
  workOrderAudit: undefined,
  workOrderName: undefined,
  workOrderState: undefined,
});

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
});

const tableLocale = { emptyText: '暂无数据' };

const BASE_COLUMNS = [
  {
    dataIndex: 'workOrderName',
    ellipsis: true,
    fixed: 'left' as const,
    key: 'workOrderName',
    title: '名称',
    width: 220,
  },
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站',
    width: 200,
  },
  {
    dataIndex: 'workOrderType',
    key: 'workOrderType',
    title: '工单类型',
    width: 120,
  },
  {
    dataIndex: 'inspectionType',
    key: 'inspectionType',
    title: '巡检类型',
    width: 110,
  },
  {
    dataIndex: 'actualProcessingStartTime',
    key: 'actualProcessingStartTime',
    title: '开始时间',
    width: 120,
  },
  {
    dataIndex: 'actualProcessingEndTime',
    key: 'actualProcessingEndTime',
    title: '完成时间',
    width: 120,
  },
  {
    dataIndex: 'responsiblePerson',
    key: 'responsiblePerson',
    title: '工作负责人',
    width: 120,
  },
  {
    dataIndex: 'operationMan',
    key: 'operationMan',
    title: '接单人',
    width: 100,
  },
  {
    dataIndex: 'workOrderState',
    key: 'workOrderState',
    title: '工单状态',
    width: 110,
  },
  {
    dataIndex: 'workOrderAudit',
    key: 'workOrderAudit',
    title: '审核状态',
    width: 100,
  },
  {
    dataIndex: 'createdDate',
    key: 'createdDate',
    title: '创建时间',
    width: 120,
  },
  {
    dataIndex: 'createPerson',
    key: 'createPerson',
    title: '创建人',
    width: 100,
  },
  {
    fixed: 'right' as const,
    key: 'operation',
    title: '操作',
    width: 280,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'workOrderName', label: '名称' },
  { key: 'siteName', label: '电站' },
  { key: 'workOrderType', label: '工单类型' },
  { key: 'inspectionType', label: '巡检类型' },
  { key: 'actualProcessingStartTime', label: '开始时间' },
  { key: 'actualProcessingEndTime', label: '完成时间' },
  { key: 'responsiblePerson', label: '工作负责人' },
  { key: 'operationMan', label: '接单人' },
  { key: 'workOrderState', label: '工单状态' },
  { key: 'workOrderAudit', label: '审核状态' },
  { key: 'createdDate', label: '创建时间' },
  { key: 'createPerson', label: '创建人' },
];

const visibleColumnKeys = ref<string[]>(OPTIONAL_COLUMNS.map((c) => c.key));

const columns = computed(() =>
  BASE_COLUMNS.filter(
    (column) =>
      (column.key !== 'inspectionType' || isInspection.value) &&
      (column.key === 'operation' ||
        visibleColumnKeys.value.includes(String(column.key))),
  ).map((column) =>
    column.key === 'operation' &&
    fixedType.value === 'STRING_UPHOLD_ORDER'
      ? { ...column, width: 240 }
      : column,
  ),
);

const paginationConfig = computed(() => ({
  current: pagination.current,
  pageSize: pagination.pageSize,
  showSizeChanger: false,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
  total: pagination.total,
  onChange: (page: number, pageSize: number) => {
    pagination.current = page;
    pagination.pageSize = pageSize;
    fetchRows();
  },
}));

/* ------------------------------------------------------------------ 列表 */

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getWorkOrderPage({
      current: pagination.current,
      pageSize: pagination.pageSize,
      inspectionType: filters.inspectionType || undefined,
      siteName: filters.siteName || undefined,
      workOrderAudit: filters.workOrderAudit || undefined,
      workOrderName: filters.workOrderName || undefined,
      workOrderState: filters.workOrderState || undefined,
      workOrderType: fixedType.value || undefined,
    });
    rows.value = body?.data ?? [];
    pagination.total = body?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  pagination.current = 1;
  fetchRows();
}

function handleReset() {
  filters.workOrderName = undefined;
  filters.siteName = undefined;
  filters.inspectionType = undefined;
  filters.workOrderState = undefined;
  filters.workOrderAudit = undefined;
  pagination.current = 1;
  fetchRows();
}

async function loadStations() {
  const [stationsResult, areaResult] = await Promise.allSettled([
    getPowerstationList(),
    getStationAreaList(),
  ]);

  if (stationsResult.status === 'fulfilled') {
    const list = stationsResult.value ?? [];
    stationList.value = list.map((item) => ({
      name: item.name,
      province: item.province ?? '其他',
      uuid: item.uuid,
    }));
    stationOptions.value = list.map((item) => ({
      label: item.name,
      value: item.name,
    }));
  } else {
    stationOptions.value = [];
  }

  // 新建巡检单需要省份 regionId：原站用区域树接口
  if (areaResult.status === 'fulfilled' && areaResult.value.length > 0) {
    inspectionStations.value = areaResult.value;
  } else {
    inspectionStations.value = stationList.value.map((station) => ({
      name: station.name,
      province: station.province,
      regionId: '',
      uuid: station.uuid,
    }));
  }
}

/** 巡检类型 + 屋顶结构字典 */
async function loadInspectionDictionaries() {
  try {
    const [typeTree, roofDict] = await Promise.all([
      getInspectionTypeTree(),
      getRoofStructureDict(),
    ]);
    const types = (typeTree?.children ?? []).map((item) => ({
      code: String(item.code),
      desc: String(item.desc),
      id: String(item.id),
    }));
    if (types.length > 0) {
      inspectionTypes.value = types;
    }
    const roofs = (roofDict?.valueList ?? []).map((item) => ({
      label: item.desc,
      value: String(item.id),
    }));
    if (roofs.length > 0) {
      inspectionRoofSelectOptions.value = roofs;
    }
  } catch {
    // 字典不可用时沿用内置选项
  }
}

/** 切换巡检类型：按类型加载巡检项目（字典 getKeyTree/{code}） */
async function loadInspectionItems(code?: string) {
  inspectionProjectKeyword.value = '';
  inspectionProjects.value = [];
  inspectionItems.value = [];
  if (!code) {
    return;
  }
  const typeDesc =
    inspectionTypes.value.find((item) => item.code === code)?.desc ?? code;
  try {
    const dict = await getInspectionTypeItems(code);
    // 电站巡检的项目在 children 里，其余类型在 valueList 里
    const raw =
      dict?.children && dict.children.length > 0
        ? dict.children
        : (dict?.valueList ?? []);
    inspectionItems.value = raw.map((item: any) => ({
      desc: String(item.desc),
      id: String(item.id),
    }));
  } catch {
    inspectionItems.value = [];
  }
  // 漏水 / 厂房拆装没有预置项目，按原站约定自定义检查范围
  if (inspectionItems.value.length === 0 && CUSTOM_ITEM_TYPES.has(code)) {
    inspectionItems.value = [{ desc: typeDesc, id: `custom:${code}` }];
  }
}

/* ------------------------------------------------------------------ 查看 */

const viewOpen = ref(false);
const viewRow = ref<DevOpsApi.WorkOrderRow | null>(null);

/** 巡检单：弹窗展示基础信息 / 巡检项目列表 / 备注 */
const inspectionViewOpen = ref(false);
const inspectionViewRow = ref<DevOpsApi.WorkOrderRow | null>(null);

function handleView(row: any) {
  if (row.workOrderType === 'STRING_UPHOLD_ORDER') {
    router.push({
      name: 'DevOpsWorkOrderStringDetail',
      params: { id: row.id },
    });
    return;
  }
  if (row.workOrderType === 'INSPECTION_ORDER') {
    inspectionViewRow.value = row;
    inspectionViewOpen.value = true;
    return;
  }
  viewRow.value = row;
  viewOpen.value = true;
}

/* ------------------------------------------------------------------ 编辑 / 新建 */

const createOpen = ref(false);
const editOpen = ref(false);
const editSaving = ref(false);
const editRow = ref<DevOpsApi.WorkOrderRow | null>(null);

/** 巡检单编辑弹窗 */
const inspectionEditOpen = ref(false);
const inspectionEditRow = ref<DevOpsApi.WorkOrderRow | null>(null);

const formRef = ref();
const editForm = reactive({
  actualProcessingEndTime: undefined as string | undefined,
  actualProcessingStartTime: undefined as string | undefined,
  description: '',
  /** 巡检类型（新建巡检单必填） */
  inspectionType: undefined as string | undefined,
  operationMan: undefined as string | undefined,
  responsiblePerson: undefined as string | undefined,
  siteName: undefined as string | undefined,
  workOrderName: '',
  workOrderState: 'Unstarted',
  workOrderType: 'INSPECTION_ORDER',
});

/** 切换巡检类型时按类型重新加载巡检项目 */
watch(
  () => editForm.inspectionType,
  (code) => {
    loadInspectionItems(code ?? undefined);
  },
);

const editTitle = computed(() =>
  editRow.value ? '编辑工单' : '新建巡检单',
);

const editRules: Record<string, any> = {
  siteName: [{ message: '请选择电站', required: true, trigger: 'change' }],
  workOrderName: [{ message: '请输入工单名称', required: true, trigger: 'blur' }],
};

const inspectionRules: Record<string, any> = {
  inspectionType: [
    { message: '请选择巡检类型', required: true, trigger: 'change' },
  ],
  operationMan: [
    { message: '请选择接单人', required: true, trigger: 'change' },
  ],
  responsiblePerson: [
    { message: '请选择工作负责人', required: true, trigger: 'change' },
  ],
};

function resetEditForm() {
  editForm.actualProcessingEndTime = undefined;
  editForm.actualProcessingStartTime = undefined;
  editForm.description = '';
  editForm.operationMan = undefined;
  editForm.responsiblePerson = undefined;
  editForm.siteName = undefined;
  editForm.workOrderName = '';
  editForm.workOrderState = 'Unstarted';
  editForm.workOrderType = fixedType.value || 'INSPECTION_ORDER';
  inspectionBatch.value = false;
  inspectionStationKeyword.value = '';
  inspectionStationKeys.value = [];
  inspectionRelatedOrder.value = undefined;
  inspectionRoof.value = undefined;
  inspectionSummary.value = '';
  editForm.inspectionType = undefined;
  inspectionProjectKeyword.value = '';
  inspectionProjects.value = [];
  inspectionItems.value = [];
  inspectionFiles.value = [];
}

function handleCreate() {
  editRow.value = null;
  resetEditForm();
  createOpen.value = true;
  loadWorkOrderPersons();
}

function handleEdit(row: any) {
  if (row.workOrderType === 'STRING_UPHOLD_ORDER') {
    router.push({
      name: 'DevOpsWorkOrderStringEdit',
      params: { id: row.id },
    });
    return;
  }
  if (row.workOrderType === 'INSPECTION_ORDER') {
    inspectionEditRow.value = row;
    inspectionEditOpen.value = true;
    return;
  }
  editRow.value = row;
  editForm.actualProcessingEndTime =
    row.actualProcessingEndTime || undefined;
  editForm.actualProcessingStartTime =
    row.actualProcessingStartTime || undefined;
  editForm.description = row.description ?? '';
  editForm.operationMan = row.operationMan ?? undefined;
  editForm.responsiblePerson = row.responsiblePerson ?? undefined;
  editForm.siteName = row.siteName || undefined;
  editForm.workOrderName = row.workOrderName ?? '';
  editForm.workOrderState = row.workOrderState || 'Unstarted';
  editForm.workOrderType = row.workOrderType || fixedType.value;
  if (isInspection.value) {
    inspectionStationKeys.value = stationList.value
      .filter((station) => station.name === row.siteName)
      .map((station) => `station:${station.uuid}`);
    inspectionSummary.value = row.description ?? '';
    inspectionProjects.value = [];
    inspectionFiles.value = [];
  }
  editOpen.value = true;
}

function handleRefresh() {
  fetchRows();
  message.success('刷新成功');
}

function toggleDensity() {
  tableSize.value = tableSize.value === 'small' ? 'middle' : 'small';
}

const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([]);

function openColumnSetting() {
  draftKeys.value = [...visibleColumnKeys.value];
  columnSettingOpen.value = true;
}

function applyColumnSetting() {
  if (draftKeys.value.length === 0) {
    message.warning('请至少保留一列表格数据');
    return;
  }
  visibleColumnKeys.value = draftKeys.value.map((key) => String(key));
  columnSettingOpen.value = false;
  message.success('列设置已更新');
}

function resetColumnSetting() {
  draftKeys.value = OPTIONAL_COLUMNS.map((c) => c.key);
}

function exportCsv() {
  if (rows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = OPTIONAL_COLUMNS.map((c) => c.label);
  const body = rows.value.map((row) => [
    row.workOrderName ?? '',
    row.siteName ?? '',
    typeLabel[row.workOrderType] || row.workOrderType || '',
    row.inspectionType ?? '',
    row.actualProcessingStartTime ?? '',
    row.actualProcessingEndTime ?? '',
    row.responsiblePerson ?? '',
    row.operationMan ?? '',
    stateLabel[row.workOrderState] || row.workOrderState || '',
    auditLabel[row.workOrderAudit] || row.workOrderAudit || '',
    row.createdDate ?? '',
    row.createPerson ?? '',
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
  link.download = `${typeLabel[fixedType.value] || '工单'}管理-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

async function handleSave() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (isInspection.value && inspectionStationKeys.value.length === 0) {
    message.warning('请选择电站');
    return;
  }
  if (isInspection.value && inspectionProjects.value.length === 0) {
    message.warning('请选择巡检项目');
    return;
  }
  editSaving.value = true;
  try {
    if (isInspection.value) {
      await submitInspectionOrder();
    } else {
      const payload: any = {
        actualProcessingEndTime: editForm.actualProcessingEndTime,
        actualProcessingStartTime: editForm.actualProcessingStartTime,
        description: editForm.description,
        operationMan: editForm.operationMan,
        responsiblePerson: editForm.responsiblePerson,
        siteName: editForm.siteName,
        workOrderName: editForm.workOrderName,
        workOrderState: editForm.workOrderState,
        workOrderType: fixedType.value || editForm.workOrderType,
      };
      if (editRow.value) {
        payload.id = editRow.value.id;
      }
      await saveWorkOrder(payload);
    }
    message.success('保存成功');
    createOpen.value = false;
    editOpen.value = false;
    fetchRows();
  } catch {
    message.error('保存失败');
  } finally {
    editSaving.value = false;
  }
}

/**
 * 新建巡检单：按原站 orderInspection/create 的入参提交
 * （电站 uuid / 省份 regionId / 人员 uuid / 巡检项目字典 id）。
 */
async function submitInspectionOrder() {
  const selectedStations = inspectionStations.value.filter((station) =>
    inspectionStationKeys.value.includes(`station:${station.uuid}`),
  );
  const [primary, ...rest] = selectedStations;
  if (!primary) {
    message.warning('请选择电站');
    return;
  }
  if (!editForm.inspectionType) {
    message.warning('请选择巡检类型');
    return;
  }
  if (!editForm.responsiblePerson || !editForm.operationMan) {
    message.warning('请选择工作负责人与接单人');
    return;
  }
  if (!primary.regionId) {
    message.error('电站区域信息缺失，请刷新页面后重试');
    return;
  }

  const type = inspectionTypes.value.find(
    (item) => item.code === editForm.inspectionType,
  );
  const isCustomType = CUSTOM_ITEM_TYPES.has(String(editForm.inspectionType));
  // 用完整项目列表过滤，避免被「巡检项目查询」关键字裁剪掉已选项
  const selectedItems = inspectionItems.value.filter((item) =>
    inspectionProjects.value.includes(item.id),
  );

  const payload: DevOpsApi.InspectionOrderCreatePayload = {
    attachmentUrlList: [],
    inspectionType: String(editForm.inspectionType),
    lnkWorkOrderId: inspectionRelatedOrder.value ?? null,
    operationManUuid: String(editForm.operationMan),
    regionId: String(primary.regionId),
    remarkPrompt: inspectionSummary.value,
    responsiblePersonUuid: String(editForm.responsiblePerson),
    roofStructureId: inspectionRoof.value ?? null,
    siteName: primary.name,
    siteUuid: primary.uuid,
    siteUuidList: rest.map((station) => station.uuid),
  };

  if (isCustomType) {
    // 漏水 / 厂房拆装：自定义检查范围（key 为巡检类型字典 id）
    payload.addItemMap = {
      [String(type?.id ?? '')]: selectedItems.map((item) => item.desc),
    };
  } else {
    payload.itemIdList = inspectionProjects.value.map((id) => String(id));
  }

  if (payload.siteUuidList && payload.siteUuidList.length > 0) {
    await createBatchInspectionOrder(payload);
  } else {
    await createInspectionOrder(payload);
  }
}

/* ------------------------------------------------------------------ 审核 */

const auditOpen = ref(false);
const auditRow = ref<DevOpsApi.WorkOrderRow | null>(null);
const auditing = ref(false);
/** 审核备注（不通过时必填，与原站一致） */
const auditRemark = ref('');

function handleAudit(row: any) {
  auditRow.value = row;
  auditRemark.value = '';
  auditOpen.value = true;
}

/**
 * 审核：原站 audit 取值 PASS / NOT_PASS（不是 Pass / Reject），走各自的审核接口。
 */
async function submitAudit(audit: 'NOT_PASS' | 'PASS') {
  if (!auditRow.value) {
    return;
  }
  if (audit === 'NOT_PASS' && !auditRemark.value.trim()) {
    message.warning('请填写审核备注');
    return;
  }
  auditing.value = true;
  try {
    const row = auditRow.value;
    if (row.workOrderType === 'INSPECTION_ORDER') {
      await auditInspectionOrder({
        audit,
        auditRemark: auditRemark.value.trim(),
        id: row.id,
      });
    } else if (row.workOrderType === 'STRING_UPHOLD_ORDER') {
      await auditStringUphold({
        audit,
        auditRemark: auditRemark.value.trim(),
        id: row.id,
      });
    } else {
      await auditAlarmOrder({
        audit: audit === 'PASS' ? 'PASS' : 'REJECT',
        auditRemark: auditRemark.value.trim(),
        id: row.id,
      });
    }
    message.success('审核完成');
    auditOpen.value = false;
    fetchRows();
  } finally {
    auditing.value = false;
  }
}

/* ------------------------------------------------------------------ 完成 */

function handleComplete(row: any) {
  Modal.confirm({
    centered: true,
    content: `请确认是否完成工单「${row.workOrderName}」？完成后工单状态将变为已完成。`,
    okText: '确 定',
    cancelText: '取 消',
    title: '提示',
    onOk: async () => {
      await completeWorkOrder(row.id);
      message.success('工单已完成');
      fetchRows();
    },
  });
}

/* ------------------------------------------------------------------ 转派 */

const transferOpen = ref(false);
const transferRow = ref<DevOpsApi.WorkOrderRow | null>(null);
const transferSaving = ref(false);
const transferFormRef = ref();
const transferForm = reactive<{
  operationManUuid?: string;
  responsiblePersonUuid?: string;
}>({
  operationManUuid: undefined,
  responsiblePersonUuid: undefined,
});

const responsibleOptions = ref<Array<{ label: string; value: string }>>([]);
const operationManOptions = ref<Array<{ label: string; value: string }>>([]);
let personsLoaded = false;

const transferRules = computed<Record<string, any>>(() => ({
  operationManUuid: transferRow.value?.operationMan
    ? [{ message: '请选择接单人', required: true, trigger: 'change' }]
    : [],
  responsiblePersonUuid: [
    { message: '请选择工作负责人', required: true, trigger: 'change' },
  ],
}));

function personLabel(person: DevOpsApi.WorkOrderPerson) {
  return person.fullName || person.name || person.uuid;
}

function fallbackPersonOptions() {
  const names = new Set<string>();
  for (const row of rows.value) {
    if (row.responsiblePerson) {
      names.add(row.responsiblePerson);
    }
    if (row.operationMan) {
      names.add(row.operationMan);
    }
  }
  return [...names].map((name) => ({ label: name, value: name }));
}

function ensurePersonOption(
  options: Array<{ label: string; value: string }>,
  name?: string,
) {
  if (name && !options.some((option) => option.label === name)) {
    options.push({ label: name, value: name });
  }
}

async function loadWorkOrderPersons() {
  if (personsLoaded) {
    return;
  }
  try {
    const [responsible, operationMan] = await Promise.all([
      getResponsiblePersonList(),
      getOperationManList(),
    ]);
    responsibleOptions.value = (responsible ?? []).map((person) => ({
      label: personLabel(person),
      value: person.uuid,
    }));
    operationManOptions.value = (operationMan ?? []).map((person) => ({
      label: personLabel(person),
      value: person.uuid,
    }));
  } catch {
    // 人员接口不可用时退化为使用列表中的已有人员
  }
  if (responsibleOptions.value.length === 0) {
    responsibleOptions.value = fallbackPersonOptions();
  }
  if (operationManOptions.value.length === 0) {
    operationManOptions.value = fallbackPersonOptions();
  }
  personsLoaded = true;
}

function findPersonValue(
  options: Array<{ label: string; value: string }>,
  name?: string,
) {
  return options.find((option) => option.label === name)?.value;
}

async function handleTransfer(row: any) {
  transferRow.value = row;
  transferForm.responsiblePersonUuid = undefined;
  transferForm.operationManUuid = undefined;
  transferOpen.value = true;
  await loadWorkOrderPersons();
  ensurePersonOption(responsibleOptions.value, row.responsiblePerson);
  ensurePersonOption(operationManOptions.value, row.operationMan);
  transferForm.responsiblePersonUuid = findPersonValue(
    responsibleOptions.value,
    row.responsiblePerson,
  );
  transferForm.operationManUuid = findPersonValue(
    operationManOptions.value,
    row.operationMan,
  );
}

async function submitTransfer() {
  if (!transferRow.value) {
    return;
  }
  try {
    await transferFormRef.value?.validate();
  } catch {
    return;
  }
  transferSaving.value = true;
  try {
    await appointWorkOrder({
      id: transferRow.value.id,
      operationManUuid: transferForm.operationManUuid,
      userUuid: transferForm.responsiblePersonUuid,
    });
    message.success('转派成功');
    transferOpen.value = false;
    fetchRows();
  } finally {
    transferSaving.value = false;
  }
}

/* ------------------------------------------------------------------ 延期 */

const extendOpen = ref(false);
const extendRow = ref<DevOpsApi.WorkOrderRow | null>(null);
const extendSaving = ref(false);
const extendFormRef = ref();
const extendForm = reactive<{
  dateRange?: [string, string];
  extensionRemark: string;
}>({
  dateRange: undefined,
  extensionRemark: '',
});

const extendRules: Record<string, any> = {
  dateRange: [
    {
      message: '请选择延期时间',
      required: true,
      trigger: 'change',
      type: 'array',
    },
  ],
  extensionRemark: [
    { message: '请输入延期原因', required: true, trigger: 'blur' },
  ],
};

function handleExtend(row: any) {
  extendRow.value = row;
  extendForm.dateRange = undefined;
  extendForm.extensionRemark = '';
  extendOpen.value = true;
}

async function submitExtend() {
  if (!extendRow.value) {
    return;
  }
  try {
    await extendFormRef.value?.validate();
  } catch {
    return;
  }
  const [start, end] = extendForm.dateRange ?? [];
  if (!start || !end) {
    message.warning('请选择延期时间');
    return;
  }
  if (start >= end) {
    message.warning('开始时间不能等于或晚于结束时间');
    return;
  }
  extendSaving.value = true;
  try {
    await extendWorkOrder({
      extensionEndTime: `${end} 00:00:00`,
      extensionRemark: extendForm.extensionRemark.trim(),
      extensionStartTime: `${start} 00:00:00`,
      id: extendRow.value.id,
    });
    message.success('延期成功');
    extendOpen.value = false;
    fetchRows();
  } finally {
    extendSaving.value = false;
  }
}

/* ------------------------------------------------------------------ 取消 */

const cancelOpen = ref(false);
const cancelRow = ref<DevOpsApi.WorkOrderRow | null>(null);
const cancelSaving = ref(false);

function handleCancel(row: any) {
  cancelRow.value = row;
  cancelOpen.value = true;
}

async function submitCancel() {
  if (!cancelRow.value) {
    return;
  }
  cancelSaving.value = true;
  try {
    await cancelWorkOrder(cancelRow.value.id);
    message.success('工单已取消');
    cancelOpen.value = false;
    fetchRows();
  } catch {
    message.error('取消失败');
  } finally {
    cancelSaving.value = false;
  }
}

/* ------------------------------------------------------------------ 导出 */

const exportOpen = ref(false);
const exportRow = ref<DevOpsApi.WorkOrderRow | null>(null);

/** 非巡检单直接导出当前行 CSV */
function exportSingleRowCsv(row: DevOpsApi.WorkOrderRow) {
  const header = OPTIONAL_COLUMNS.map((column) => column.label);
  const cells = [
    row.workOrderName ?? '',
    row.siteName ?? '',
    typeLabel[row.workOrderType] || row.workOrderType || '',
    row.inspectionType ?? '',
    row.actualProcessingStartTime ?? '',
    row.actualProcessingEndTime ?? '',
    row.responsiblePerson ?? '',
    row.operationMan ?? '',
    stateLabel[row.workOrderState] || row.workOrderState || '',
    auditLabel[row.workOrderAudit] || row.workOrderAudit || '',
    row.createdDate ?? '',
    row.createPerson ?? '',
  ];
  const csv = [header, cells]
    .map((line) =>
      line.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${row.workOrderName || '工单'}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success('导出成功');
}

function handleExport(row: any) {
  if (row.workOrderType !== 'INSPECTION_ORDER') {
    exportSingleRowCsv(row);
    return;
  }
  exportRow.value = row;
  exportOpen.value = true;
}

/* ------------------------------------------------------------------ 生命周期 */

onMounted(() => {
  // 列表优先渲染，电站 / 字典在后台补齐
  fetchRows();
  loadStations();
  loadInspectionDictionaries();
});

watch(
  () => route.path,
  () => {
    viewOpen.value = false;
    createOpen.value = false;
    editOpen.value = false;
    inspectionViewOpen.value = false;
    inspectionEditOpen.value = false;
    cancelOpen.value = false;
    exportOpen.value = false;
    auditOpen.value = false;
    handleReset();
  },
);
</script>

<template>
  <OamTablePageLayout title="工单管理">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <div class="filter-row">
          <FormItem class="filter-item" label="名称">
            <Input
              v-model:value="filters.workOrderName"
              allow-clear
              placeholder="请输入"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem class="filter-item" label="电站">
            <Input
              v-model:value="filters.siteName"
              allow-clear
              placeholder="请输入"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem v-if="isInspection" class="filter-item" label="巡检类型">
            <Select
              v-model:value="filters.inspectionType"
              allow-clear
              :options="inspectionTypeSelectOptions"
              placeholder="请选择"
            />
          </FormItem>
          <FormItem class="filter-item" label="工单状态">
            <Select
              v-model:value="filters.workOrderState"
              allow-clear
              :options="stateOptions"
              placeholder="请选择"
            />
          </FormItem>
          <FormItem class="filter-item" label="审核状态">
            <Select
              v-model:value="filters.workOrderAudit"
              allow-clear
              :options="auditOptions"
              placeholder="请选择"
            />
          </FormItem>
          <div class="filter-actions">
            <Button type="primary" @click="handleReset">重 置</Button>
            <Button type="primary" @click="handleQuery">查 询</Button>
          </div>
        </div>
      </Form>
    </template>

    <template #toolbar>
      <TableToolbar
        :size="tableSize"
        @column-setting="openColumnSetting"
        @export="exportCsv"
        @refresh="handleRefresh"
        @toggle-density="toggleDensity"
      >
        <Button v-if="isInspection" type="primary" @click="handleCreate">
          新建巡检单
        </Button>
      </TableToolbar>
    </template>

      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :locale="tableLocale"
        :pagination="paginationConfig"
        :scroll="{
          x:
            fixedType === 'STRING_UPHOLD_ORDER'
              ? 1670
              : isInspection
                ? 1820
                : 1710,
        }"
        row-key="id"
        :size="tableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'workOrderType'">
            {{ typeLabel[record.workOrderType] || record.workOrderType }}
          </template>
          <template v-else-if="column.key === 'inspectionType'">
            {{ record.inspectionType || '-' }}
          </template>
          <template v-else-if="column.key === 'workOrderState'">
            <span class="status-text">
              <span
                class="status-dot"
                :style="{ background: stateColor[record.workOrderState] }"
              ></span>
              {{ stateLabel[record.workOrderState] || record.workOrderState }}
            </span>
          </template>
          <template v-else-if="column.key === 'workOrderAudit'">
            <span :style="{ color: auditColor[record.workOrderAudit] }">
              {{ auditLabel[record.workOrderAudit] || record.workOrderAudit }}
            </span>
          </template>
          <template v-else-if="column.key === 'actualProcessingStartTime'">
            {{ record.actualProcessingStartTime?.slice(0, 10) || '-' }}
          </template>
          <template v-else-if="column.key === 'actualProcessingEndTime'">
            {{ record.actualProcessingEndTime?.slice(0, 10) || '-' }}
          </template>
          <template v-else-if="column.key === 'createdDate'">
            {{ record.createdDate?.slice(0, 10) || '-' }}
          </template>
          <template v-else-if="column.key === 'operation'">
            <div class="operation-cell">
              <Button size="small" type="link" @click="handleView(record)">
                查看
              </Button>
              <Button
                v-if="record.workOrderState !== 'Complete'"
                size="small"
                type="link"
                @click="handleEdit(record)"
              >
                编辑
              </Button>
              <Button
                v-if="
                  record.workOrderState === 'Processing' && !isInspection
                "
                size="small"
                type="link"
                @click="handleComplete(record)"
              >
                完成
              </Button>
              <Button
                v-if="record.workOrderState !== 'Complete'"
                size="small"
                type="link"
                @click="handleTransfer(record)"
              >
                转派
              </Button>
              <Button
                v-if="record.workOrderState !== 'Complete'"
                size="small"
                type="link"
                @click="handleExtend(record)"
              >
                延期
              </Button>
              <Button
                v-if="
                  fixedType !== 'STRING_UPHOLD_ORDER' &&
                  record.workOrderState !== 'Complete'
                "
                danger
                size="small"
                type="link"
                @click="handleCancel(record)"
              >
                取消
              </Button>
              <Button
                v-if="fixedType !== 'STRING_UPHOLD_ORDER'"
                size="small"
                type="link"
                @click="handleExport(record)"
              >
                导出
              </Button>
              <Button
                v-if="
                  fixedType !== 'STRING_UPHOLD_ORDER' &&
                  record.workOrderAudit === 'PENDING_AUDIT'
                "
                size="small"
                type="link"
                @click="handleAudit(record)"
              >
                审核
              </Button>
            </div>
          </template>
        </template>
      </Table>

    <!-- 查看巡检单 -->
    <InspectionViewModal
      v-if="isInspection"
      v-model:open="inspectionViewOpen"
      :order="inspectionViewRow"
    />

    <!-- 查看其他工单 -->
    <Modal
      v-else
      v-model:open="viewOpen"
      title="查看工单"
      :footer="null"
      width="min(720px, 92vw)"
    >
      <Descriptions v-if="viewRow" bordered :column="2" size="small">
        <DescriptionsItem label="名称">
          {{ viewRow.workOrderName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="电站">
          {{ viewRow.siteName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工单类型">
          {{ typeLabel[viewRow.workOrderType] || viewRow.workOrderType }}
        </DescriptionsItem>
        <DescriptionsItem label="工单状态">
          {{ stateLabel[viewRow.workOrderState] || viewRow.workOrderState }}
        </DescriptionsItem>
        <DescriptionsItem label="开始时间">
          {{ viewRow.actualProcessingStartTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="完成时间">
          {{ viewRow.actualProcessingEndTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工作负责人">
          {{ viewRow.responsiblePerson || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="接单人">
          {{ viewRow.operationMan || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="审核状态">
          {{ auditLabel[viewRow.workOrderAudit] || viewRow.workOrderAudit }}
        </DescriptionsItem>
        <DescriptionsItem label="创建人">
          {{ viewRow.createPerson || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="创建时间" :span="2">
          {{ viewRow.createdDate || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工单说明" :span="2">
          {{ viewRow.description || '-' }}
        </DescriptionsItem>
        <DescriptionsItem
          v-if="
            viewRow.extensionStartTime ||
            viewRow.extensionEndTime ||
            viewRow.extensionRemark
          "
          label="延期时间"
          :span="2"
        >
          {{ viewRow.extensionStartTime || '-' }} 至
          {{ viewRow.extensionEndTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem
          v-if="viewRow.extensionRemark"
          label="延期原因"
          :span="2"
        >
          {{ viewRow.extensionRemark }}
        </DescriptionsItem>
      </Descriptions>
    </Modal>

    <!-- 新建巡检单 -->
    <Drawer
      v-if="isInspection"
      v-model:open="createOpen"
      :body-style="{ background: '#f5f7fa', padding: '20px 24px' }"
      title="新建巡检单"
      :width="'min(1100px, 94vw)'"
      class="inspection-drawer"
      placement="right"
    >
      <Form
        ref="formRef"
        :model="editForm"
        :rules="inspectionRules"
        layout="vertical"
      >
        <div class="inspection-basic-card">
          <div class="inspection-section-title">基础信息</div>
          <div class="inspection-basic-grid">
            <FormItem label="工作负责人" name="responsiblePerson">
              <Select
                v-model:value="editForm.responsiblePerson"
                :disabled="inspectionStationKeys.length === 0"
                :options="inspectionOwnerOptions"
                placeholder="请先选择电站，再选择工作负责人"
                show-search
              />
            </FormItem>
            <FormItem label="巡检类型" name="inspectionType">
              <Select
                v-model:value="editForm.inspectionType"
                allow-clear
                :options="inspectionTypeSelectOptions"
                placeholder="请选择"
              />
            </FormItem>
            <FormItem label="屋顶结构">
              <Select
                v-model:value="inspectionRoof"
                allow-clear
                :options="inspectionRoofSelectOptions"
                placeholder="请选择"
              />
            </FormItem>
            <FormItem label="接单人" name="operationMan">
              <Select
                v-model:value="editForm.operationMan"
                :options="inspectionOperationManOptions"
                placeholder="请选择接单人"
                show-search
              />
            </FormItem>
            <FormItem label="关联工单">
              <Select
                v-model:value="inspectionRelatedOrder"
                allow-clear
                :disabled="inspectionStationKeys.length === 0"
                :options="inspectionRelatedOptions"
                placeholder="请先选择电站，再选择关联工单"
              />
            </FormItem>
            <FormItem class="inspection-summary" label="摘要">
              <Input.TextArea
                v-model:value="inspectionSummary"
                :maxlength="500"
                :rows="4"
                placeholder="请输入"
              />
            </FormItem>
            <FormItem label="摘要附件">
              <Upload
                v-model:file-list="inspectionFiles"
                :before-upload="() => false"
                :max-count="3"
                accept=".jpg,.jpeg,.png"
                list-type="picture-card"
              >
                <div class="inspection-upload">
                  <span>+</span>
                  <span>Upload</span>
                </div>
              </Upload>
            </FormItem>
          </div>
        </div>

        <div class="inspection-bottom">
          <div class="inspection-panel">
            <div class="inspection-panel-head">
              <span class="inspection-section-title">选择电站</span>
              <span class="inspection-batch">
                <Switch
                  v-model:checked="inspectionBatch"
                  size="small"
                  @change="handleInspectionBatchChange"
                />
                <span>批量</span>
              </span>
            </div>
            <Input
              v-model:value="inspectionStationKeyword"
              allow-clear
              class="inspection-search"
              placeholder="请输入查询"
            >
              <template #prefix>
                <span class="text-muted-foreground">🔍</span>
              </template>
            </Input>
            <div class="inspection-tree-box">
              <Tree
                :checkable="inspectionBatch"
                :checked-keys="inspectionStationKeys"
                check-strictly
                :selected-keys="inspectionStationKeys"
                :show-icon="false"
                :tree-data="inspectionTree"
                block-node
                show-line
                @check="handleInspectionCheck"
                @select="handleInspectionSelect"
              >
                <template #title="node">
                  <span class="text-sm">{{ node.title }}</span>
                </template>
              </Tree>
            </div>
          </div>

          <div class="inspection-panel">
            <div class="inspection-panel-head">
              <span class="inspection-section-title">选择巡检项目</span>
            </div>
            <div v-if="!editForm.inspectionType" class="inspection-empty">
              请先选择巡检类型
            </div>
            <template v-else>
              <Input
                v-model:value="inspectionProjectKeyword"
                allow-clear
                class="inspection-search"
                placeholder="请输入查询"
              />
              <Checkbox
                :checked="allInspectionProjectsSelected"
                class="inspection-check-all"
                @change="handleInspectionAllProjects"
              >
                {{ inspectionTypeLabel }}
              </Checkbox>
              <CheckboxGroup v-model:value="inspectionProjects">
                <div class="inspection-project-list">
                  <Checkbox
                    v-for="project in inspectionProjectOptions"
                    :key="project.id"
                    :value="project.id"
                  >
                    {{ project.desc }}
                  </Checkbox>
                  <span
                    v-if="inspectionProjectOptions.length === 0"
                    class="inspection-empty is-small"
                  >
                    暂无匹配的巡检项目
                  </span>
                </div>
              </CheckboxGroup>
            </template>
          </div>
        </div>
      </Form>

      <template #footer>
        <div class="inspection-drawer-footer">
          <Button @click="createOpen = false">取 消</Button>
          <Button :loading="editSaving" type="primary" @click="handleSave">
            提 交
          </Button>
        </div>
      </template>
    </Drawer>

    <!-- 编辑巡检单 -->
    <InspectionEditModal
      v-if="isInspection"
      v-model:open="inspectionEditOpen"
      :order="inspectionEditRow"
      @saved="fetchRows"
    />

    <!-- 其他工单编辑 -->
    <Modal
      v-else
      v-model:open="editOpen"
      :confirm-loading="editSaving"
      :title="editTitle"
      cancel-text="取消"
      ok-text="保存"
      width="min(760px, 92vw)"
      @ok="handleSave"
    >
      <Form
        ref="formRef"
        :model="editForm"
        :rules="editRules"
        class="edit-form"
        layout="vertical"
      >
        <div class="edit-grid">
          <FormItem label="工单名称" name="workOrderName">
            <Input v-model:value="editForm.workOrderName" placeholder="请输入" />
          </FormItem>
          <FormItem label="电站" name="siteName">
            <Select
              v-model:value="editForm.siteName"
              :options="stationOptions"
              allow-clear
              placeholder="请选择"
              show-search
            />
          </FormItem>
          <FormItem label="工单类型" name="workOrderType">
            <Select
              v-model:value="editForm.workOrderType"
              disabled
              :options="[
                { label: '告警消缺单', value: 'ALARM_LOSS_ORDER' },
                { label: '巡检单', value: 'INSPECTION_ORDER' },
                { label: '组串维护单', value: 'STRING_UPHOLD_ORDER' },
              ]"
            />
          </FormItem>
          <FormItem label="工单状态" name="workOrderState">
            <Select
              v-model:value="editForm.workOrderState"
              :options="stateOptions"
            />
          </FormItem>
          <FormItem label="工作负责人" name="responsiblePerson">
            <Input v-model:value="editForm.responsiblePerson" placeholder="请输入" />
          </FormItem>
          <FormItem label="接单人" name="operationMan">
            <Input v-model:value="editForm.operationMan" placeholder="请输入" />
          </FormItem>
          <FormItem label="开始时间" name="actualProcessingStartTime">
            <DatePicker
              v-model:value="editForm.actualProcessingStartTime"
              class="w-full"
              show-time
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </FormItem>
          <FormItem label="完成时间" name="actualProcessingEndTime">
            <DatePicker
              v-model:value="editForm.actualProcessingEndTime"
              class="w-full"
              show-time
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </FormItem>
          <FormItem class="edit-grid__full" label="工单说明" name="description">
            <Input.TextArea v-model:value="editForm.description" :rows="3" />
          </FormItem>
        </div>
      </Form>
    </Modal>
    <!-- 审核 -->
    <Modal
      v-model:open="auditOpen"
      title="审核工单"
      width="min(640px, 92vw)"
    >
      <Descriptions v-if="auditRow" bordered :column="2" size="small">
        <DescriptionsItem label="名称">
          {{ auditRow.workOrderName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="电站">
          {{ auditRow.siteName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工作负责人">
          {{ auditRow.responsiblePerson || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="当前状态">
          {{ stateLabel[auditRow.workOrderState] || auditRow.workOrderState }}
        </DescriptionsItem>
        <DescriptionsItem label="工单说明" :span="2">
          {{ auditRow.description || '-' }}
        </DescriptionsItem>
      </Descriptions>
      <div class="mt-4">
        <div class="mb-1 text-sm text-muted-foreground">
          审核备注<span v-if="auditRemark.length === 0">（不通过时必填）</span>
        </div>
        <Input.TextArea
          v-model:value="auditRemark"
          :maxlength="200"
          :rows="3"
          placeholder="请输入审核备注"
          show-count
        />
      </div>
      <template #footer>
        <Button :loading="auditing" danger @click="submitAudit('NOT_PASS')">
          驳 回
        </Button>
        <Button
          :loading="auditing"
          type="primary"
          @click="submitAudit('PASS')"
        >
          审核通过
        </Button>
      </template>
    </Modal>

    <!-- 转派工单 -->
    <Modal
      v-model:open="transferOpen"
      :confirm-loading="transferSaving"
      cancel-text="取 消"
      ok-text="确 定"
      title="转派工单"
      width="min(620px, 92vw)"
      @ok="submitTransfer"
    >
      <Descriptions
        v-if="transferRow"
        bordered
        class="transfer-summary"
        :column="2"
        size="small"
      >
        <DescriptionsItem label="工单名称" :span="2">
          {{ transferRow.workOrderName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="电站">
          {{ transferRow.siteName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="当前负责人">
          {{ transferRow.responsiblePerson || '-' }}
        </DescriptionsItem>
      </Descriptions>
      <Form
        ref="transferFormRef"
        :model="transferForm"
        :rules="transferRules"
        layout="vertical"
      >
        <FormItem label="工作负责人" name="responsiblePersonUuid">
          <Select
            v-model:value="transferForm.responsiblePersonUuid"
            allow-clear
            :options="responsibleOptions"
            placeholder="请选择工作负责人"
            show-search
          />
        </FormItem>
        <FormItem label="接单人" name="operationManUuid">
          <Select
            v-model:value="transferForm.operationManUuid"
            allow-clear
            :options="operationManOptions"
            placeholder="请选择接单人"
            show-search
          />
        </FormItem>
      </Form>
    </Modal>

    <!-- 延期 -->
    <Modal
      v-model:open="extendOpen"
      :confirm-loading="extendSaving"
      cancel-text="取 消"
      ok-text="确 定"
      title="延期"
      width="min(620px, 92vw)"
      @ok="submitExtend"
    >
      <Form
        ref="extendFormRef"
        :model="extendForm"
        :rules="extendRules"
        layout="vertical"
      >
        <FormItem label="延期时间" name="dateRange">
          <RangePicker
            v-model:value="extendForm.dateRange"
            allow-clear
            class="w-full"
            format="YYYY-MM-DD"
            :placeholder="['开始日期', '结束日期']"
            value-format="YYYY-MM-DD"
          />
        </FormItem>
        <FormItem label="延期原因" name="extensionRemark">
          <Input.TextArea
            v-model:value="extendForm.extensionRemark"
            :maxlength="200"
            :rows="3"
            placeholder="请输入延期原因"
            show-count
          />
        </FormItem>
      </Form>
    </Modal>

    <!-- 取消 -->
    <Modal
      v-model:open="cancelOpen"
      :confirm-loading="cancelSaving"
      :ok-button-props="{ danger: true }"
      :width="'min(460px, 92vw)'"
      cancel-text="取 消"
      ok-text="确 认"
      title="提示"
      @ok="submitCancel"
    >
      <div class="cancel-confirm">
        <div class="cancel-confirm__title">请确认是否取消！</div>
        <div v-if="cancelRow" class="cancel-confirm__desc">
          {{ cancelRow.workOrderName }}（{{ cancelRow.siteName || '-' }}）
        </div>
      </div>
    </Modal>

    <!-- 导出 -->
    <InspectionExportModal
      v-if="isInspection"
      v-model:open="exportOpen"
      :order="exportRow"
    />

    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，操作列为固定列。
      </p>
      <CheckboxGroup v-model:value="draftKeys">
        <div class="flex flex-col gap-3">
          <Checkbox
            v-for="item in OPTIONAL_COLUMNS"
            :key="item.key"
            :value="item.key"
          >
            {{ item.label }}
          </Checkbox>
        </div>
      </CheckboxGroup>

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
  </OamTablePageLayout>
</template>

<style scoped>
.work-order-page {
  min-height: 100%;
  overflow: hidden;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-item {
  width: 200px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 0;
  margin-left: auto;
}

.toolbar-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}

.operation-cell {
  display: flex;
  align-items: center;
  margin: 0 -4px;
  white-space: nowrap;
}

.operation-cell :deep(.ant-btn) {
  padding-inline: 3px;
}

.status-text {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.status-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.cancel-confirm {
  padding: 4px 0 2px;
}

.cancel-confirm__title {
  font-size: 14px;
  line-height: 22px;
  color: rgb(0 0 0 / 88%);
}

.cancel-confirm__desc {
  margin-top: 8px;
  font-size: 13px;
  line-height: 20px;
  color: rgb(0 0 0 / 55%);
  word-break: break-all;
}

.transfer-summary {
  margin-bottom: 16px;
}

.edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.edit-grid__full {
  grid-column: 1 / -1;
}

@media (max-width: 640px) {
  .filter-item {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 1;
  }

  .toolbar-row {
    justify-content: stretch;
  }

  .toolbar-row :deep(.ant-btn) {
    width: 100%;
  }

  .edit-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.inspection-basic-card {
  padding: 20px 24px;
  margin-bottom: 16px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.inspection-section-title {
  position: relative;
  padding-left: 12px;
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 600;
  color: #1f1f1f;
}

.inspection-section-title::before {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 0;
  width: 3px;
  content: '';
  background: #1677ff;
  border-radius: 2px;
}

.inspection-basic-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 24px;
}

.inspection-basic-grid :deep(.ant-form-item) {
  margin-bottom: 0;
}

.inspection-summary {
  grid-column: span 2;
}

.inspection-summary :deep(textarea) {
  min-height: 96px;
}

.inspection-empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
  font-size: 14px;
  color: rgb(0 0 0 / 45%);
}

.inspection-empty.is-small {
  justify-content: flex-start;
  padding: 4px 0;
  font-size: 13px;
}

.inspection-upload {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #8c8c8c;
}

.inspection-upload span:first-child {
  font-size: 24px;
  line-height: 1;
}

.inspection-bottom {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.inspection-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 480px;
  padding: 16px 20px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.inspection-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.inspection-panel-head .inspection-section-title {
  margin-bottom: 0;
}

.inspection-batch {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-size: 13px;
  color: #8c8c8c;
}

.inspection-search {
  margin-bottom: 12px;
}

.inspection-tree-box {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.inspection-tree-box :deep(.ant-tree) {
  background: transparent;
}

.inspection-check-all {
  margin-bottom: 12px;
  font-weight: 500;
}

.inspection-project-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-left: 24px;
}

.inspection-project-list :deep(.ant-checkbox-wrapper) {
  margin-inline-start: 0;
}

.inspection-drawer-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

@media (max-width: 900px) {
  .inspection-basic-grid,
  .inspection-bottom {
    grid-template-columns: 1fr;
  }

  .inspection-panel {
    height: 360px;
  }
}</style>