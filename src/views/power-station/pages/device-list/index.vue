<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, h, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Badge, Button, Checkbox, message, Modal } from 'ant-design-vue';
import dayjs from 'dayjs';

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationDeviceList' });

type DeviceCategory = '环境监测仪' | '计量表' | '逆变器';
type DeviceStatus = '告警' | '离线' | '在线';
type UsageStatus = '使用中' | '已弃用';

interface DeviceRow {
  area: string;
  createTime: string;
  gaugeCategory: DeviceCategory;
  id: number;
  isVirtual: '否' | '是';
  model: string;
  name: string;
  offlineTime: string;
  replaceTime: string;
  sn: string;
  station: string;
  status: DeviceStatus;
  usageStatus: UsageStatus;
}

const router = useRouter();

const STATIONS = [
  { area: '太原市', name: '山西和利科技印务有限责任公司' },
  { area: '晋中市', name: '清众数谷' },
  { area: '南通市', name: '中天钢铁集团（南通）有限公司' },
  { area: '苏州市', name: '江苏永钢集团有限公司' },
  { area: '南通市', name: '南通中集能源装备有限公司' },
  { area: '苏州市', name: '苏州协鑫光伏科技有限公司' },
  { area: '常州市', name: '常州天合光能股份有限公司' },
  { area: '盐城市', name: '盐城正泰新能源科技有限公司' },
  { area: '无锡市', name: '无锡尚德太阳能电力有限公司' },
] as const;

const DEVICE_DATES = [
  '2024-04-17',
  '2024-06-25',
  '2024-09-03',
  '2024-11-19',
  '2025-01-08',
  '2025-03-21',
  '2025-05-14',
  '2025-07-30',
  '2025-10-11',
  '2025-12-24',
  '2026-01-16',
  '2026-02-27',
  '2026-04-15',
  '2026-05-28',
  '2026-07-09',
  '2026-08-21',
  '2026-09-12',
] as const;

const OFFLINE_DATES = ['2026-09-28', '2026-10-03', '2026-10-12', '2026-10-19'] as const;

const METER_NAMES = [
  '1#并网计量表',
  '2#并网计量表',
  '储能计量表',
  '办公楼总表',
  '厂房动力表',
  '充电桩计量表',
  '3#并网计量表',
  '备用计量表',
  '污水站计量表',
  '综合楼计量表',
  '光伏区总表',
  '车间计量表',
] as const;

const INVERTER_NAMES = [
  '1#逆变器',
  '2#逆变器',
  '3#NB',
  '4#NB',
  '5#NB',
  '6#NB',
  '7#NB',
  '8#NB',
  '9#NB',
  '10#NB',
  '11#NB',
  '12#NB',
  '13#NB',
  '14#NB',
  '15#NB',
  '16#NB',
] as const;

const ENV_NAMES = [
  '屋顶环境监测仪',
  '厂区环境监测仪',
  '1#环境监测仪',
  '2#环境监测仪',
  '辐照仪',
  '组件温度监测仪',
  '气象站',
  '3#环境监测仪',
] as const;

const INVERTER_MODELS = [
  'SUN2000-100KTL-M1',
  'SG110CX',
  'GW75K-MT',
  'SUN2000-50KTL-M3',
] as const;

const ENV_MODELS = ['PC-4S', 'NHY-100', 'TRM-2'] as const;

/** 线上首屏 4 台计量表，字段与真实页面一致 */
const METER_SEED: DeviceRow[] = [
  {
    area: '太原市',
    createTime: '2025-08-08',
    gaugeCategory: '计量表',
    id: 1,
    isVirtual: '否',
    model: '移轩红外抄表',
    name: '发电AF01100076',
    offlineTime: '-',
    replaceTime: '2025-08-08',
    sn: '242304082087',
    station: '山西和利科技印务有限责任公司',
    status: '在线',
    usageStatus: '使用中',
  },
  {
    area: '晋中市',
    createTime: '2025-11-14',
    gaugeCategory: '计量表',
    id: 2,
    isVirtual: '否',
    model: '移轩红外抄表',
    name: '总表',
    offlineTime: '-',
    replaceTime: '2025-11-14',
    sn: '232304227033',
    station: '清众数谷',
    status: '在线',
    usageStatus: '使用中',
  },
  {
    area: '太原市',
    createTime: '2026-06-02',
    gaugeCategory: '计量表',
    id: 3,
    isVirtual: '否',
    model: '移轩红外抄表',
    name: '上网AF02030287',
    offlineTime: '-',
    replaceTime: '2026-06-02',
    sn: '252304970719',
    station: '山西和利科技印务有限责任公司',
    status: '在线',
    usageStatus: '使用中',
  },
  {
    area: '晋中市',
    createTime: '2026-08-05',
    gaugeCategory: '计量表',
    id: 4,
    isVirtual: '否',
    model: '移轩红外抄表',
    name: '光伏表',
    offlineTime: '-',
    replaceTime: '2026-08-05',
    sn: '242304082511',
    station: '清众数谷',
    status: '在线',
    usageStatus: '使用中',
  },
];

/** 构造本地演示数据：计量表 24 条、逆变器 16 条、环境监测仪 8 条 */
function createRows(): DeviceRow[] {
  const rows: DeviceRow[] = METER_SEED.map((row) => ({ ...row }));

  for (let index = 0; index < 20; index += 1) {
    const station = STATIONS[(index + 3) % STATIONS.length]!;
    const status: DeviceStatus =
      index % 9 === 4 ? '离线' : index % 11 === 7 ? '告警' : '在线';
    const createTime = DEVICE_DATES[index % DEVICE_DATES.length]!;
    rows.push({
      area: station.area,
      createTime,
      gaugeCategory: '计量表',
      id: rows.length + 1,
      isVirtual: index % 12 === 5 ? '是' : '否',
      model: '移轩红外抄表',
      name: METER_NAMES[index % METER_NAMES.length]!,
      offlineTime:
        status === '离线' ? OFFLINE_DATES[index % OFFLINE_DATES.length]! : '-',
      replaceTime: index % 7 === 3 ? '-' : createTime,
      sn: `${
        ['25230497', '24230408', '23230422', '25230496'][index % 4]
      }${String(820 + index * 17).padStart(4, '0')}`,
      station: station.name,
      status,
      usageStatus: index % 10 === 6 ? '已弃用' : '使用中',
    });
  }

  for (let index = 0; index < 16; index += 1) {
    const station = STATIONS[(index + 1) % STATIONS.length]!;
    const status: DeviceStatus =
      index % 8 === 5 ? '离线' : index % 6 === 3 ? '告警' : '在线';
    const createTime = DEVICE_DATES[(index + 4) % DEVICE_DATES.length]!;
    rows.push({
      area: station.area,
      createTime,
      gaugeCategory: '逆变器',
      id: rows.length + 1,
      isVirtual: index % 13 === 9 ? '是' : '否',
      model: INVERTER_MODELS[index % INVERTER_MODELS.length]!,
      name: INVERTER_NAMES[index]!,
      offlineTime:
        status === '离线'
          ? OFFLINE_DATES[(index + 1) % OFFLINE_DATES.length]!
          : '-',
      replaceTime: index % 6 === 4 ? '-' : createTime,
      sn:
        index === 0
          ? 'INV-6T20C9020543'
          : index === 1
            ? '1000000343670249'
            : `INV-6T20C${String(9020544 + index)}`,
      station: station.name,
      status,
      usageStatus: index % 9 === 7 ? '已弃用' : '使用中',
    });
  }

  for (let index = 0; index < 8; index += 1) {
    const station = STATIONS[(index + 4) % STATIONS.length]!;
    const status: DeviceStatus =
      index === 2 ? '告警' : index === 5 ? '离线' : '在线';
    const createTime = DEVICE_DATES[(index + 6) % DEVICE_DATES.length]!;
    rows.push({
      area: station.area,
      createTime,
      gaugeCategory: '环境监测仪',
      id: rows.length + 1,
      isVirtual: index % 4 === 3 ? '是' : '否',
      model: ENV_MODELS[index % ENV_MODELS.length]!,
      name: ENV_NAMES[index]!,
      offlineTime:
        status === '离线'
          ? OFFLINE_DATES[(index + 2) % OFFLINE_DATES.length]!
          : '-',
      replaceTime: index % 3 === 2 ? '-' : createTime,
      sn: `ENV-2026${String(index + 1).padStart(3, '0')}`,
      station: station.name,
      status,
      usageStatus: index === 6 ? '已弃用' : '使用中',
    });
  }

  return rows;
}

const STATUS_DOT: Record<DeviceStatus, 'default' | 'success' | 'warning'> = {
  在线: 'success',
  离线: 'default',
  告警: 'warning',
};

const statusDotRender = ({ text }: any) =>
  h(Badge, {
    status: STATUS_DOT[text as DeviceStatus] ?? 'default',
    text,
  });

const BASE_COLUMNS: TableColumnsType = [
  { dataIndex: 'sn', ellipsis: true, key: 'sn', title: '设备SN', width: 140 },
  { dataIndex: 'name', ellipsis: true, key: 'name', title: '设备名称', width: 160 },
  {
    dataIndex: 'station',
    ellipsis: true,
    key: 'station',
    title: '电站',
    width: 220,
  },
  {
    dataIndex: 'model',
    ellipsis: true,
    key: 'model',
    title: '设备型号',
    width: 150,
  },
  {
    customRender: statusDotRender,
    dataIndex: 'status',
    key: 'status',
    title: '状态',
    width: 90,
  },
  {
    customHeaderCell: () => ({ title: '使用状态' }),
    dataIndex: 'usageStatus',
    key: 'usageStatus',
    title: '状态',
    width: 100,
  },
  {
    dataIndex: 'createTime',
    key: 'createTime',
    title: '创建时间',
    width: 110,
  },
  {
    dataIndex: 'offlineTime',
    key: 'offlineTime',
    title: '离线时间',
    width: 110,
  },
  {
    dataIndex: 'replaceTime',
    key: 'replaceTime',
    title: '更换时间',
    width: 110,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'name', label: '设备名称' },
  { key: 'station', label: '电站' },
  { key: 'model', label: '设备型号' },
  { key: 'status', label: '状态' },
  { key: 'usageStatus', label: '使用状态' },
  { key: 'createTime', label: '创建时间' },
  { key: 'offlineTime', label: '离线时间' },
  { key: 'replaceTime', label: '更换时间' },
] as const;

const DEFAULT_VISIBLE_KEYS = OPTIONAL_COLUMNS.map((column) => column.key);

const filters: FilterField[] = [
  { key: 'sn', label: '设备SN', placeholder: '请输入' },
  { key: 'name', label: '设备名称', placeholder: '请输入' },
  { key: 'station', label: '电站', placeholder: '请输入' },
  {
    key: 'status',
    label: '状态',
    options: [
      { label: '在线', value: '在线' },
      { label: '离线', value: '离线' },
      { label: '告警', value: '告警' },
    ],
    placeholder: '请选择',
    type: 'select',
  },
  {
    key: 'isVirtual',
    label: '是否虚拟',
    options: [
      { label: '是', value: '是' },
      { label: '否', value: '否' },
    ],
    placeholder: '请选择',
    type: 'select',
  },
  { key: 'area', label: '地区', placeholder: '请输入' },
];

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { danger: true, key: 'delete', label: '删除' },
];

const rows = ref<DeviceRow[]>(createRows());
const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([]);

const columns = computed<TableColumnsType>(() => {
  const optionalKeys = new Set<string>(DEFAULT_VISIBLE_KEYS);
  return BASE_COLUMNS.filter(
    (column) =>
      !optionalKeys.has(String(column.key)) ||
      visibleKeys.value.includes(String(column.key)),
  );
});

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
  headerActions: [{ key: 'create', label: '新建设备', type: 'primary' }],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  tabs: [
    { field: 'gaugeCategory', label: '计量表', value: '计量表' },
    { field: 'gaugeCategory', label: '逆变器', value: '逆变器' },
    { field: 'gaugeCategory', label: '环境监测仪', value: '环境监测仪' },
  ],
  title: '设备列表',
}));

function openDeviceEditor(id: number | string) {
  router.push({
    name: 'PowerStationDeviceEdit',
    params: { id: String(id) },
  });
}

function handleHeaderAction(key: string) {
  if (key === 'create') {
    openDeviceEditor(0);
  }
}

function handleRowAction(key: string, row: DeviceRow) {
  if (key === 'edit') {
    openDeviceEditor(row.id);
    return;
  }

  if (key === 'delete') {
    Modal.confirm({
      cancelText: '取消',
      content: `确定删除设备「${row.name}」吗？删除后不可恢复。`,
      okText: '删除',
      okType: 'danger',
      onOk: () => {
        rows.value = rows.value.filter((item) => item.id !== row.id);
        message.success('删除成功');
      },
      title: '删除确认',
    });
  }
}

function exportCsv() {
  const header = [
    '设备SN',
    '设备名称',
    '电站',
    '设备型号',
    '状态',
    '使用状态',
    '创建时间',
    '离线时间',
    '更换时间',
  ];

  const body = rows.value.map((row) => [
    row.sn,
    row.name,
    row.station,
    row.model,
    row.status,
    row.usageStatus,
    row.createTime,
    row.offlineTime,
    row.replaceTime,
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
  link.download = `设备列表-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条设备数据`);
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
  rows.value = createRows();
  message.success('刷新成功');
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

function resetColumnSetting() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
}
</script>

<template>
  <div class="device-list-page">
    <ListPageView
      :config="config"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
    />

    <Modal
      v-model:open="columnSettingOpen"
      :width="420"
      title="列设置"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，设备SN 与操作为固定列。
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
.device-list-page {
  min-width: 0;
}

.device-list-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.device-list-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

@media (max-width: 640px) {
  /* 线上移动端保留每页条数选择，覆盖 Ant Design 的窄屏隐藏规则 */
  .device-list-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .device-list-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>
