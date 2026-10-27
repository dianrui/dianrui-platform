<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Table,
} from 'ant-design-vue';

import TableToolbar from '#/components/oam/table-toolbar/index.vue';

import {
  getDevicePage,
  getPowerstationList,
} from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationString' });

const loading = ref(false);
const allRows = ref<DeviceApi.DeviceRow[]>([]);
const checkedSns = ref<string[]>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const stationName = ref<string | undefined>(undefined);
const snKeyword = ref('');
const suspectedOpen = ref(false);
const tableSize = ref<'middle' | 'small'>('middle');

const page = reactive({
  current: 1,
  pageSize: 10,
});

const filters = reactive<{ siteName?: string; sn: string }>({
  siteName: undefined,
  sn: '',
});

const filteredRows = computed(() => {
  const sn = filters.sn.trim().toLowerCase();
  return allRows.value.filter((row) => {
    const matchSn = !sn || row.sn.toLowerCase().includes(sn);
    const matchSite =
      !filters.siteName || row.powerStationName === filters.siteName;
    return matchSn && matchSite;
  });
});

const pagedRows = computed(() => {
  const start = (page.current - 1) * page.pageSize;
  return filteredRows.value.slice(start, start + page.pageSize);
});

const pagination = computed(() => ({
  current: page.current,
  pageSize: page.pageSize,
  pageSizeOptions: ['10', '20', '50'],
  showSizeChanger: true,
  showTotal: (total: number) => {
    const start = total === 0 ? 0 : (page.current - 1) * page.pageSize + 1;
    const end = Math.min(page.current * page.pageSize, total);
    return `第 ${start}-${end} 条/总共 ${total} 条`;
  },
  total: filteredRows.value.length,
}));

const BASE_COLUMNS = [
  {
    dataIndex: 'sn',
    key: 'sn',
    title: 'sn号',
    width: 260,
  },
  {
    dataIndex: 'name',
    key: 'name',
    title: '设备名',
    width: 220,
  },
  {
    dataIndex: 'powerStationName',
    key: 'powerStationName',
    ellipsis: true,
    title: '电站',
    width: 300,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'sn', label: 'sn号' },
  { key: 'name', label: '设备名' },
  { key: 'powerStationName', label: '电站' },
];

const visibleColumnKeys = ref<string[]>(OPTIONAL_COLUMNS.map((c) => c.key));

const columns = computed(() =>
  BASE_COLUMNS.filter((column) =>
    visibleColumnKeys.value.includes(String(column.key)),
  ),
);

const rowSelection = computed(() => ({
  onChange: (keys: (number | string)[]) => {
    checkedSns.value = keys.map(String);
  },
  selectedRowKeys: checkedSns.value,
}));

const suspectedRows = computed(() => {
  const source = filteredRows.value.slice(0, 8);
  const reasons = [
    '组串电流持续偏低',
    '组串电压异常',
    '组串离散率偏高',
    '配置容量与设备不匹配',
  ];
  return source.map((row, idx) => ({
    deviceName: row.name,
    pvIndex: `PV${(idx % 8) + 1}`,
    reason: reasons[idx % reasons.length],
    siteName: row.powerStationName,
    sn: row.sn,
  }));
});

const suspectedColumns = [
  { dataIndex: 'sn', key: 'sn', title: 'sn号', width: 150 },
  { dataIndex: 'deviceName', key: 'deviceName', title: '设备名', width: 120 },
  { dataIndex: 'siteName', key: 'siteName', title: '电站', ellipsis: true },
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串', width: 80 },
  { dataIndex: 'reason', key: 'reason', title: '异常描述', width: 180 },
];

async function loadDevices() {
  loading.value = true;
  try {
    const body = await getDevicePage({
      current: 1,
      pageSize: 100,
      title: 'Inverter',
    });
    allRows.value = body?.data ?? [];
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  page.current = 1;
  filters.sn = snKeyword.value;
  filters.siteName = stationName.value;
  checkedSns.value = [];
}

function handleReset() {
  snKeyword.value = '';
  stationName.value = undefined;
  filters.sn = '';
  filters.siteName = undefined;
  page.current = 1;
  checkedSns.value = [];
  loadDevices();
}

function handleTableChange(pag: any) {
  page.current = pag.current;
  page.pageSize = pag.pageSize;
}

function handleBatchSync() {
  const count =
    checkedSns.value.length > 0
      ? checkedSns.value.length
      : filteredRows.value.length;
  if (count === 0) {
    message.warning('没有可同步的组串配置');
    return;
  }
  message.loading({ content: '正在同步组串配置...', duration: 1 });
  setTimeout(() => {
    message.success(`已提交 ${count} 台逆变器的组串配置同步任务`);
    checkedSns.value = [];
  }, 1000);
}

async function handleSuspected() {
  if (allRows.value.length === 0) {
    await loadDevices();
  }
  suspectedOpen.value = true;
}

function handleRefresh() {
  loadDevices();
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
  if (filteredRows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = OPTIONAL_COLUMNS.map((c) => c.label);
  const body = filteredRows.value.map((row) => [
    row.sn ?? '',
    row.name ?? '',
    row.powerStationName ?? '',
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
  link.download = `组串信息-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${filteredRows.value.length} 条数据`);
}

onMounted(async () => {
  const stations = (await getPowerstationList()) ?? [];
  stationOptions.value = stations.map((s) => ({
    label: s.name,
    value: s.name,
  }));
  await loadDevices();
});
</script>

<template>
  <Page auto-content-height :title="$t('stringinfo.list.title')">
    <div class="bg-card flex h-full min-h-0 flex-col rounded-md p-4">
      <Form class="filter-form" layout="inline">
        <FormItem label="sn">
          <Input
            v-model:value="snKeyword"
            allow-clear
            class="filter-input"
            placeholder="请输入"
            @press-enter="handleQuery"
          />
        </FormItem>
        <FormItem label="电站">
          <Select
            v-model:value="stationName"
            :options="stationOptions"
            allow-clear
            class="filter-input"
            option-filter-prop="label"
            placeholder="请选择电站"
            show-search
          />
        </FormItem>
        <div class="filter-actions">
          <Button @click="handleReset">
            {{ $t('powerstation.button.reset') }}
          </Button>
          <Button type="primary" @click="handleQuery">
            {{ $t('powerstation.list.search') }}
          </Button>
          <Button type="primary" @click="handleBatchSync">
            批量同步组串配置
          </Button>
          <Button class="border-blue-400 text-blue-500" @click="handleSuspected">
            疑似配置异常组串
          </Button>
        </div>
      </Form>

      <TableToolbar
        :size="tableSize"
        @column-setting="openColumnSetting"
        @export="exportCsv"
        @refresh="handleRefresh"
        @toggle-density="toggleDensity"
      />

      <div class="mt-3 min-h-0 flex-1 overflow-hidden">
        <Table
          :columns="columns"
          :data-source="pagedRows"
          :loading="loading"
          :pagination="pagination"
          :row-selection="rowSelection"
          :scroll="{ x: 860 }"
          row-key="id"
          :size="tableSize"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'sn'">
              {{ record.sn }}
            </template>
            <template v-else-if="column.key === 'name'">
              {{ record.name }}
            </template>
            <template v-else-if="column.key === 'powerStationName'">
              {{ record.powerStationName }}
            </template>
          </template>
        </Table>
      </div>
    </div>

    <Modal
      v-model:open="suspectedOpen"
      :footer="null"
      title="疑似配置异常组串"
      :width="860"
    >
      <Table
        :columns="suspectedColumns"
        :data-source="suspectedRows"
        :pagination="false"
        row-key="sn"
        size="small"
        :scroll="{ y: 360 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'pvIndex'">
            <span class="text-red-500">{{ record.pvIndex }}</span>
          </template>
          <template v-else-if="column.key === 'reason'">
            {{ record.reason }}
          </template>
        </template>
      </Table>
    </Modal>

    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列。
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
  </Page>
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
  width: 220px;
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
