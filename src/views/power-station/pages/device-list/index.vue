<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type { DeviceCategory, DeviceRow, DeviceStatus } from './api';

import { computed, h, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Badge, Button, Checkbox, message, Modal } from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  deleteDevice,
  queryAllDevices,
  queryDevices,
  toAlarmState,
} from './api';
import ListView from '../../components/list-view.vue';

defineOptions({ name: 'PowerStationDeviceList' });

const router = useRouter();

/** 设备类型页签（对应接口的 title 参数） */
const CATEGORY_TABS: DeviceCategory[] = ['计量表', '逆变器', '环境监测仪'];

/** 列表状态：数据、总数、分页与筛选全部由接口驱动 */
const rows = ref<DeviceRow[]>([]);
const total = ref(0);
const loading = ref(false);
const pager = reactive({ current: 1, pageSize: 10 });
const activeCategory = ref<DeviceCategory>('计量表');
const query = reactive<{
  alarmstate?: string;
  area?: string;
  isVirtually?: boolean;
  name?: string;
  sn?: string;
  station?: string;
}>({});

const STATUS_DOT: Record<DeviceStatus, 'default' | 'success' | 'warning'> = {
  在线: 'success',
  离线: 'default',
  未知: 'default',
  告警: 'warning',
};

const statusDotRender = ({ text }: any) =>
  h(Badge, {
    status: STATUS_DOT[text as DeviceStatus] ?? 'default',
    text,
  });

const BASE_COLUMNS: TableColumnsType = [
  { dataIndex: 'sn', ellipsis: true, key: 'sn', title: '设备SN', width: 140 },
  {
    dataIndex: 'name',
    ellipsis: true,
    key: 'name',
    title: '设备名称',
    width: 160,
  },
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
      (sum, column) => sum + (Number((column as any).width) || 100),
      0,
    ) + 128,
);

const config = computed<Omit<ListPageConfig, 'rows'>>(() => ({
  columns: columns.value,
  filters,
  headerActions: [{ key: 'create', label: '新建设备', type: 'primary' }],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  scrollX: scrollX.value,
  tabs: CATEGORY_TABS.map((item) => ({
    field: 'gaugeCategory',
    label: item,
    value: item,
  })),
  title: '设备列表',
}));

/* -------------------------------- 数据加载 -------------------------------- */

async function fetchRows() {
  loading.value = true;
  try {
    const result = await queryDevices({
      alarmstate: query.alarmstate,
      current: pager.current,
      isVirtually: query.isVirtually,
      name: query.name,
      pageSize: pager.pageSize,
      powerStationName: query.station,
      province: query.area,
      sn: query.sn,
      title: activeCategory.value,
    });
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

function handleSearch(values: Record<string, any>) {
  query.sn = String(values.sn ?? '').trim() || undefined;
  query.name = String(values.name ?? '').trim() || undefined;
  query.station = String(values.station ?? '').trim() || undefined;
  query.alarmstate = values.status
    ? toAlarmState(String(values.status))
    : undefined;
  query.isVirtually =
    values.isVirtual === '是'
      ? true
      : values.isVirtual === '否'
        ? false
        : undefined;
  query.area = String(values.area ?? '').trim() || undefined;
  pager.current = 1;
  fetchRows();
}

function handlePageChange(page: number, size: number) {
  pager.current = page;
  pager.pageSize = size;
  fetchRows();
}

async function handleRefresh() {
  await fetchRows();
  message.success('刷新成功');
}

watch(activeCategory, () => {
  pager.current = 1;
  fetchRows();
});

onMounted(fetchRows);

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
      async onOk() {
        await deleteDevice(row.id);
        if (rows.value.length === 1 && pager.current > 1) {
          pager.current -= 1;
        }
        message.success('删除成功');
        await fetchRows();
      },
      title: '删除确认',
    });
  }
}

async function exportCsv() {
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

  let exported = rows.value;
  try {
    const result = await queryAllDevices({
      alarmstate: query.alarmstate,
      isVirtually: query.isVirtually,
      name: query.name,
      powerStationName: query.station,
      province: query.area,
      sn: query.sn,
      title: activeCategory.value,
    });
    exported = result.items;
  } catch {
    // 导出接口失败时退回当前页数据
  }

  const body = exported.map((row) => [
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
  message.success(`已导出 ${exported.length} 条设备数据`);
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
}</script>

<template>
  <div class="device-list-page">
    <ListView
      v-model:active-tab="activeCategory"
      :config="config"
      :loading="loading"
      :rows="rows"
      :total="total"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @page-change="handlePageChange"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
      @search="handleSearch"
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


