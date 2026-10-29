<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Modal as AntModal,
  Select,
  Table,
  Tabs,
  Tag,
} from 'ant-design-vue';

import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

import {
  deleteDevice,
  getDevicePage,
  getDeviceTypes,
  getPowerstationList,
} from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

import StringConfigModalComponent from './modules/string-config-modal.vue';

defineOptions({ name: 'PowerStationDevice' });

const router = useRouter();

const activeType = ref('Inverter');
const deviceTypes = ref<Array<{ name: string; title: string }>>([]);
const checkedSns = ref<string[]>([]);
const loading = ref(false);
const rows = ref<DeviceApi.DeviceRow[]>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const tableSize = ref<'middle' | 'small'>('middle');

const page = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
});

const filters = reactive<{
  alarmstate?: string;
  id: string;
  isVirtually?: string;
  name: string;
  powerStationName?: string;
  province: string;
}>({
  alarmstate: undefined,
  id: '',
  isVirtually: undefined,
  name: '',
  powerStationName: undefined,
  province: '',
});

const alarmstateOptions = [
  { label: $t('powerstation.enum.alarmstate.Normal'), value: 'Normal' },
  { label: $t('powerstation.enum.alarmstate.Offline'), value: 'Offline' },
  { label: $t('powerstation.enum.alarmstate.Alarm'), value: 'Alarm' },
];

const virtualOptions = [
  { label: $t('powerstation.enum.is.true'), value: 'true' },
  { label: $t('powerstation.enum.is.false'), value: 'false' },
];

const stateColor: Record<string, string> = {
  Alarm: 'warning',
  Normal: 'success',
  Offline: 'error',
};

const tableTypes = computed(() =>
  deviceTypes.value.length > 0
    ? deviceTypes.value
    : [
        { name: 'Inverter', title: '逆变器' },
        { name: 'GaugeTable', title: '计量表' },
        { name: 'MeteorologicalStation', title: '气象站' },
        { name: 'MunicipalElectricityMonitoring', title: '市电监测' },
        { name: 'Camera', title: '摄像头' },
        { name: 'DryBrushRobot', title: '干刷机器人' },
      ],
);

/** 设备类型页签，与源站一致放在表格卡顶部，不再使用筛选下拉 */
const typeTabs = computed(() =>
  tableTypes.value.map((item) => ({ key: item.name, label: item.title })),
);

const isInverter = computed(() => activeType.value === 'Inverter');
const isGauge = computed(() => activeType.value === 'GaugeTable');

/** 源站创建时间 / 更换时间只展示到日期 */
function formatDate(value?: string) {
  return value ? String(value).slice(0, 10) : '-';
}

const visibleColumnKeys = ref<string[]>([
  'sn',
  'esnCode',
  'name',
  'powerStationName',
  'modelname',
  'alarmstate',
  'usagestatus',
  'createddate',
  'offlinetime',
  'changeddate',
]);

const columns = computed<any[]>(() => {
  const cols: any[] = [
    {
      dataIndex: 'sn',
      ellipsis: true,
      key: 'sn',
      // 源站：逆变器页签首列表头为 ID，其余设备类型为 设备SN号
      title: isInverter.value ? 'ID' : $t('powerstation.list.sn'),
      width: 150,
    },
    ...(isInverter.value
      ? [
          {
            customRender: ({ text }: any) => text || '-',
            dataIndex: 'esnCode',
            ellipsis: true,
            key: 'esnCode',
            title: $t('powerstation.list.sn'),
            width: 120,
          },
        ]
      : []),
    {
      dataIndex: 'name',
      ellipsis: true,
      key: 'name',
      title: $t('powerstation.list.name'),
      width: 90,
    },
    {
      dataIndex: 'powerStationName',
      key: 'powerStationName',
      ellipsis: true,
      title: $t('powerstation.list.powerstation'),
      width: 165,
    },
    {
      dataIndex: 'modelname',
      key: 'modelname',
      title: $t('powerstation.list.model'),
      width: 110,
    },
    {
      dataIndex: 'alarmstate',
      key: 'alarmstate',
      title: $t('powerstation.list.state'),
      width: 80,
    },
    {
      dataIndex: 'usagestatus',
      key: 'usagestatus',
      title: $t('powerstation.list.state'),
      width: 80,
    },
    {
      customRender: ({ text }: any) => formatDate(text),
      dataIndex: 'createddate',
      key: 'createddate',
      title: $t('powerstation.list.createdDate'),
      width: 100,
    },
    {
      customRender: ({ record }: any) =>
        record.alarmstate === 'Offline' ? record.offlinetime || '-' : '-',
      dataIndex: 'offlinetime',
      key: 'offlinetime',
      title: `${$t('powerstation.enum.alarmstate.Offline')}${$t('powerstation.list.time')}`,
      width: 170,
    },
    ...(isGauge.value
      ? [
          {
            customRender: ({ text }: any) => formatDate(text),
            dataIndex: 'changeddate',
            key: 'changeddate',
            title: $t('powerstation.list.changeDate'),
            width: 100,
          },
        ]
      : []),
    {
      dataIndex: 'operation',
      key: 'operation',
      title: $t('powerstation.list.operation'),
      width: 190,
    },
  ];
  return cols.filter(
    (col) =>
      col.key === 'operation' || visibleColumnKeys.value.includes(col.key),
  );
});

const rowSelection = computed(() =>
  activeType.value === 'Inverter'
    ? {
        selectedRowKeys: checkedSns.value,
        onChange: (keys: (number | string)[]) => {
          checkedSns.value = keys.map(String);
        },
      }
    : undefined,
);

const pagination = computed(() => ({
  current: page.current,
  pageSize: page.pageSize,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (total: number) => {
    const start = total === 0 ? 0 : (page.current - 1) * page.pageSize + 1;
    const end = Math.min(page.current * page.pageSize, total);
    return `第 ${start}-${end} 条/总共 ${total} 条`;
  },
  total: page.total,
}));

async function loadDevices() {
  loading.value = true;
  try {
    const body = await getDevicePage({
      alarmstate: filters.alarmstate,
      current: page.current,
      isVirtually: filters.isVirtually,
      name: filters.name || undefined,
      pageSize: page.pageSize,
      powerStationName: filters.powerStationName,
      province: filters.province || undefined,
      // 原站「ID」筛选实际按设备编号（sn）查询，不是内部主键 id
      sn: filters.id || undefined,
      // 原站按设备类型的中文标题过滤（Inverter -> 逆变器），传英文 code 会查不到数据
      title:
        tableTypes.value.find((item) => item.name === activeType.value)?.title ??
        activeType.value,
    });
    rows.value = body?.data ?? [];
    page.total = body?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  page.current = 1;
  checkedSns.value = [];
  loadDevices();
}

function handleReset() {
  filters.id = '';
  filters.name = '';
  filters.powerStationName = undefined;
  filters.alarmstate = undefined;
  filters.isVirtually = undefined;
  filters.province = '';
  handleQuery();
}

function handleTableChange(pag: any) {
  page.current = pag.current;
  page.pageSize = pag.pageSize;
  loadDevices();
}

function handleTabChange(name: unknown) {
  activeType.value = String(name);
  checkedSns.value = [];
  page.current = 1;
  loadDevices();
}

function handleNew() {
  router.push('/PowerStation/device/edit/0');
}

function handleEdit(row: any) {
  router.push(`/PowerStation/device/edit/${row.id}`);
}

function handleGetInverter() {
  router.push('/PowerStation/huawei/device');
}

function handleDelete(row: any) {
  AntModal.confirm({
    cancelText: $t('powerstation.button.cancel'),
    content: $t('powerstation.message.deleteContent'),
    okText: $t('powerstation.button.confirm'),
    onOk: async () => {
      const res = await deleteDevice(row.id);
      if (res?.code === 200 && res?.msg === 'ok') {
        message.success($t('powerstation.message.deleteSuccess'));
        loadDevices();
      } else {
        message.error(res?.msg || $t('powerstation.message.deleteFail'));
      }
    },
    title: $t('powerstation.notification.title'),
  });
}

const [StringConfigModal, stringConfigModalApi] = useVbenModal({
  connectedComponent: StringConfigModalComponent,
});

function handleStringConfig(row: any) {
  stringConfigModalApi.setData({ sns: [row.sn] }).open();
}

function handleBatchStringConfig() {
  if (checkedSns.value.length === 0) {
    message.warning('请先勾选需要配置的逆变器');
    return;
  }
  // 勾选保存的是内部 id，组串接口需要设备编号（sn）
  const sns = rows.value
    .filter((row) => checkedSns.value.includes(String(row.id)))
    .map((row) => row.sn);
  stringConfigModalApi.setData({ sns }).open();
}

const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([]);
const ALL_COLUMN_KEYS = [
  'sn',
  'esnCode',
  'name',
  'powerStationName',
  'modelname',
  'alarmstate',
  'usagestatus',
  'createddate',
  'offlinetime',
  'changeddate',
];
const OPTIONAL_COLUMNS = computed(() =>
  columns.value
    .filter((c: any) => c.key !== 'operation')
    .map((c: any) => ({ key: String(c.key), label: String(c.title) })),
);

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
  draftKeys.value = [...ALL_COLUMN_KEYS];
}

function handleRefresh() {
  loadDevices();
  message.success('刷新成功');
}

function toggleDensity() {
  tableSize.value = tableSize.value === 'small' ? 'middle' : 'small';
}

function exportCsv() {
  if (rows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = OPTIONAL_COLUMNS.value
    .filter((c) => visibleColumnKeys.value.includes(c.key))
    .map((c) => c.label);
  const body = rows.value.map((row: any) =>
    visibleColumnKeys.value.map((key) => String(row[key] ?? '')),
  );
  const csv = [header, ...body]
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `设备列表-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

onMounted(async () => {
  const [types, stations] = await Promise.all([
    getDeviceTypes(),
    getPowerstationList(),
  ]);
  deviceTypes.value = (types ?? []).filter((t) => t.name !== 'Collector');
  stationOptions.value = (stations ?? []).map((s) => ({
    label: s.name,
    value: s.name,
  }));
  await loadDevices();
});
</script>

<template>
  <OamTablePageLayout :title="$t('menu.PowerStation.PowerStationDevice')">
    <StringConfigModal />
    <template #extra>
      <Button class="mr-2" @click="handleGetInverter">
        {{ $t('powerstation.list.getInverter') }}
      </Button>
      <Button type="primary" @click="handleNew">
        {{ $t('powerstation.list.new') }}
      </Button>
    </template>

    <template #filters>
      <!-- 筛选区（设备类型改为表格卡顶部页签，不再占用筛选项） -->
      <Form class="filter-form" layout="inline">
        <FormItem label="ID">
          <Input
            v-model:value="filters.id"
            allow-clear
            class="filter-input"
            placeholder="请输入"
            @press-enter="handleQuery"
          />
        </FormItem>
        <FormItem label="设备名称">
          <Input
            v-model:value="filters.name"
            allow-clear
            class="filter-input"
            placeholder="请输入"
            @press-enter="handleQuery"
          />
        </FormItem>
        <FormItem label="电站">
          <Select
            v-model:value="filters.powerStationName"
            :options="stationOptions"
            allow-clear
            class="filter-input"
            option-filter-prop="label"
            placeholder="请选择"
            show-search
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="filters.alarmstate"
            :options="alarmstateOptions"
            allow-clear
            class="filter-input"
            placeholder="请选择"
          />
        </FormItem>
        <FormItem label="是否虚拟">
          <Select
            v-model:value="filters.isVirtually"
            :options="virtualOptions"
            allow-clear
            class="filter-input"
            placeholder="请选择"
          />
        </FormItem>
        <FormItem label="地区">
          <Input
            v-model:value="filters.province"
            allow-clear
            class="filter-input"
            placeholder="请输入"
            @press-enter="handleQuery"
          />
        </FormItem>
        <div class="filter-actions">
          <Button
            v-if="activeType === 'Inverter'"
            :disabled="checkedSns.length === 0"
            type="primary"
            @click="handleBatchStringConfig"
          >
            {{ $t('powerstation.list.batchStringConfig') }}
          </Button>
          <Button @click="handleReset">
            {{ $t('powerstation.button.reset') }}
          </Button>
          <Button type="primary" @click="handleQuery">
            {{ $t('powerstation.list.search') }}
          </Button>
        </div>
      </Form>
    </template>

    <template #tabs>
      <div class="device-tabs">
        <Tabs
          v-model:active-key="activeType"
          class="device-tabs__nav"
          @change="handleTabChange"
        >
          <Tabs.TabPane
            v-for="tab in typeTabs"
            :key="tab.key"
            :tab="tab.label"
          />
        </Tabs>
        <TableToolbar
          :size="tableSize"
          @column-setting="openColumnSetting"
          @export="exportCsv"
          @refresh="handleRefresh"
          @toggle-density="toggleDensity"
        />
      </div>
    </template>

    <Table
      :columns="columns"
      :data-source="rows"
      :loading="loading"
      :pagination="pagination"
      :row-selection="rowSelection"
      :scroll="{ x: 1302 }"
      :size="tableSize"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'alarmstate'">
          <Tag :color="stateColor[record.alarmstate] || 'default'">
            {{ $t(`powerstation.enum.alarmstate.${record.alarmstate}`) }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'usagestatus'">
          {{ $t(`powerstation.enum.usagestatus.${record.usagestatus}`) }}
        </template>
        <template v-else-if="column.key === 'operation'">
          <Button size="small" type="link" @click="handleEdit(record)">
            {{ $t('powerstation.button.edit') }}
          </Button>
          <Button
            v-if="record.title === '逆变器'"
            size="small"
            type="link"
            @click="handleStringConfig(record)"
          >
            {{ $t('powerstation.list.stringConfig') }}
          </Button>
          <Button danger size="small" type="link" @click="handleDelete(record)">
            {{ $t('powerstation.button.delete') }}
          </Button>
        </template>
      </template>
    </Table>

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
.device-tabs {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid hsl(var(--border));
}

.device-tabs__nav {
  flex: 1;
  min-width: 0;
}

.device-tabs :deep(.ant-tabs-nav) {
  margin: 0;
}

.device-tabs :deep(.ant-tabs-nav::before) {
  border-bottom: none;
}

.device-tabs :deep(.ant-tabs-tab) {
  padding: 14px 0;
}

.device-tabs :deep(.table-toolbar) {
  flex: none;
  min-height: 0;
  margin-bottom: 0;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
  margin-bottom: 12px;
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-input {
  width: 180px;
}

.filter-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

@media (max-width: 768px) {
  .filter-input {
    width: 100%;
  }

  .filter-form :deep(.ant-form-item) {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    margin-left: 0;
  }
}
</style>



