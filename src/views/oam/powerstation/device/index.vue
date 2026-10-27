<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';
import { useUserStore } from '@vben/stores';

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
import { getHuaweiDevices } from '#/api/oam/powerstation/huawei';
import { $t } from '#/locales';

import StringConfigModalComponent from './modules/string-config-modal.vue';

defineOptions({ name: 'PowerStationDevice' });

const router = useRouter();
const userStore = useUserStore();

const isOam = () => (userStore.userInfo as any)?.platform === 'oam';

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
        { name: 'WeatherStation', title: '气象站' },
      ],
);

const deviceTypeOptions = computed(() =>
  tableTypes.value.map((item) => ({
    label: item.title,
    value: item.name,
  })),
);

const visibleColumnKeys = ref<string[]>([
  'id',
  'sn',
  'name',
  'powerStationName',
  'modelname',
  'alarmstate',
  'usagestatus',
  'createdDate',
  'offlinetime',
]);

const columns = computed<any[]>(() => {
  const cols: any[] = [
    {
      dataIndex: 'id',
      key: 'id',
      title: 'ID',
      width: 110,
    },
    {
      dataIndex: 'sn',
      key: 'sn',
      title: $t('powerstation.list.sn'),
      width: 160,
    },
    {
      dataIndex: 'name',
      key: 'name',
      title: $t('powerstation.list.name'),
      width: 140,
    },
    {
      dataIndex: 'powerStationName',
      key: 'powerStationName',
      ellipsis: true,
      title: $t('powerstation.list.powerstation'),
      width: 220,
    },
    {
      dataIndex: 'modelname',
      key: 'modelname',
      title: $t('powerstation.list.model'),
      width: 190,
    },
    {
      dataIndex: 'alarmstate',
      key: 'alarmstate',
      title: $t('powerstation.list.state'),
      width: 100,
    },
    {
      dataIndex: 'usagestatus',
      key: 'usagestatus',
      title: $t('powerstation.list.state'),
      width: 100,
    },
    {
      dataIndex: 'createdDate',
      key: 'createdDate',
      title: $t('powerstation.list.createdDate'),
      width: 170,
    },
    {
      dataIndex: 'offlinetime',
      key: 'offlinetime',
      title: `${$t('powerstation.enum.alarmstate.Offline')}${$t('powerstation.list.time')}`,
      width: 170,
    },
    {
      dataIndex: 'operation',
      key: 'operation',
      title: $t('powerstation.list.operation'),
      width: 180,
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
      id: filters.id || undefined,
      isVirtually: filters.isVirtually,
      name: filters.name || undefined,
      pageSize: page.pageSize,
      powerStationName: filters.powerStationName,
      province: filters.province || undefined,
      title: activeType.value,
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

async function handleGetInverter() {
  const hide = message.loading('正在获取逆变器数据...', 0);
  try {
    const list = await getHuaweiDevices();
    message.success(`已获取 ${list?.length ?? 0} 台逆变器`);
    await loadDevices();
  } finally {
    hide();
  }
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
  stringConfigModalApi.setData({ sns: [...checkedSns.value] }).open();
}

const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([]);
const ALL_COLUMN_KEYS = [
  'id',
  'sn',
  'name',
  'powerStationName',
  'modelname',
  'alarmstate',
  'usagestatus',
  'createdDate',
  'offlinetime',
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
      <Button v-if="isOam()" class="mr-2" @click="handleGetInverter">
        {{ $t('powerstation.list.getInverter') }}
      </Button>
      <Button type="primary" @click="handleNew">
        {{ $t('powerstation.list.new') }}
      </Button>
    </template>

    <template #filters>
      <!-- 筛选区 -->
      <Form class="filter-form" layout="inline">
        <FormItem label="设备类型">
          <Select
            v-model:value="activeType"
            :options="deviceTypeOptions"
            class="filter-input"
            placeholder="请选择"
            @change="handleTabChange"
          />
        </FormItem>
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

    <template #toolbar>
      <!-- 表格 -->
      <TableToolbar
        :size="tableSize"
        @column-setting="openColumnSetting"
        @export="exportCsv"
        @refresh="handleRefresh"
        @toggle-density="toggleDensity"
      />
    </template>

        <Table
          :columns="columns"
          :data-source="rows"
          :loading="loading"
          :pagination="pagination"
          :row-selection="rowSelection"
          :scroll="{ x: 1450 }"
          row-key="id"
          :size="tableSize"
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
            <template v-else-if="column.key === 'offlinetime'">
              {{ record.alarmstate === 'Offline' ? record.offlinetime : '' }}
            </template>
            <template v-else-if="column.key === 'operation'">
              <Button size="small" type="link" @click="handleEdit(record)">
                {{ $t('powerstation.button.edit') }}
              </Button>
              <Button danger size="small" type="link" @click="handleDelete(record)">
                {{ $t('powerstation.button.delete') }}
              </Button>
              <Button
                v-if="record.dynamictype === 'Inverter'"
                size="small"
                type="link"
                @click="handleStringConfig(record)"
              >
                {{ $t('powerstation.list.stringConfig') }}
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
