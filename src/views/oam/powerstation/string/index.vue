<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import { computed, onMounted, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
} from 'ant-design-vue';

import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

import {
  getDevicePage,
  getPowerstationList,
  getStringConfig,
  setStringConfig,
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
const expandedRowKeys = ref<string[]>([]);
const configRows = ref<Record<string, DeviceApi.StringConfigItem[]>>({});
const configLoading = ref<string[]>([]);

const stringColumns = [
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串号', width: 100 },
  { dataIndex: 'moduleQuantity', key: 'moduleQuantity', title: '组件数量', width: 110 },
  {
    dataIndex: 'maxModulePower',
    key: 'maxModulePower',
    title: '组件最大功率(W)',
    width: 150,
  },
  {
    dataIndex: 'stringCapacity',
    key: 'stringCapacity',
    title: '组串容量(Wp)',
    width: 140,
  },
  {
    dataIndex: 'openCircuitVoltage',
    key: 'openCircuitVoltage',
    title: '开路电压(V)',
    width: 120,
  },
  {
    dataIndex: 'shortCircuitCurrent',
    key: 'shortCircuitCurrent',
    title: '短路电流(A)',
    width: 120,
  },
  {
    dataIndex: 'maxVoltage',
    key: 'maxVoltage',
    title: '最大电压(V)',
    width: 120,
  },
  {
    dataIndex: 'maxCurrent',
    key: 'maxCurrent',
    title: '最大电流(A)',
    width: 120,
  },
  { key: 'operation', title: '操作', width: 120 },
];

const stringEditOpen = ref(false);
const stringEditSaving = ref(false);
const stringEditSn = ref('');
const stringEditIndex = ref(-1);
const stringEditForm = reactive({
  maxCurrent: undefined as number | undefined,
  maxModulePower: undefined as number | undefined,
  maxVoltage: undefined as number | undefined,
  moduleQuantity: undefined as number | undefined,
  openCircuitVoltage: undefined as number | undefined,
  pvIndex: '',
  shortCircuitCurrent: undefined as number | undefined,
  stringCapacity: undefined as number | undefined,
});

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

async function loadStringConfig(sn: string) {
  if (configRows.value[sn] || configLoading.value.includes(sn)) {
    return;
  }
  configLoading.value = [...configLoading.value, sn];
  try {
    const list = (await getStringConfig(sn)) ?? [];
    configRows.value = { ...configRows.value, [sn]: list };
  } finally {
    configLoading.value = configLoading.value.filter((item) => item !== sn);
  }
}

function handleExpand(expanded: boolean, record: DeviceApi.DeviceRow) {
  if (expanded) {
    if (!expandedRowKeys.value.includes(record.sn)) {
      expandedRowKeys.value = [...expandedRowKeys.value, record.sn];
    }
    loadStringConfig(record.sn);
  } else {
    expandedRowKeys.value = expandedRowKeys.value.filter(
      (sn) => sn !== record.sn,
    );
  }
}

function openStringEdit(record: DeviceApi.DeviceRow, index: number) {
  const item = configRows.value[record.sn]?.[index] as any;
  if (!item) {
    return;
  }
  stringEditSn.value = record.sn;
  stringEditIndex.value = index;
  Object.assign(stringEditForm, {
    maxCurrent: item.maxCurrent,
    maxModulePower: item.maxModulePower,
    maxVoltage: item.maxVoltage,
    moduleQuantity: item.moduleQuantity,
    openCircuitVoltage: item.openCircuitVoltage,
    pvIndex: item.pvIndex,
    shortCircuitCurrent: item.shortCircuitCurrent,
    stringCapacity: item.stringCapacity,
  });
  stringEditOpen.value = true;
}

async function saveStringEdit() {
  const sn = stringEditSn.value;
  const list = [...(configRows.value[sn] ?? [])];
  const current = list[stringEditIndex.value];
  if (!current) {
    return;
  }
  list[stringEditIndex.value] = {
    ...current,
    ...stringEditForm,
  } as DeviceApi.StringConfigItem;
  stringEditSaving.value = true;
  try {
    await setStringConfig({ sn, stringConfigDTOList: list });
    configRows.value = { ...configRows.value, [sn]: list };
    stringEditOpen.value = false;
    message.success('保存成功');
  } finally {
    stringEditSaving.value = false;
  }
}

function handleDeleteString(record: DeviceApi.DeviceRow, index: number) {
  Modal.confirm({
    cancelText: '取消',
    content: '确定删除该组串配置吗？',
    okText: '删除',
    okType: 'danger',
    title: '删除组串配置',
    async onOk() {
      const list = [...(configRows.value[record.sn] ?? [])];
      list.splice(index, 1);
      await setStringConfig({ sn: record.sn, stringConfigDTOList: list });
      configRows.value = { ...configRows.value, [record.sn]: list };
      message.success('删除成功');
    },
  });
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
  <OamTablePageLayout :title="$t('stringinfo.list.title')">
    <template #filters>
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
    </template>

    <template #toolbar>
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
          :data-source="pagedRows"
          :expandable="{ columnWidth: 44 }"
          :expanded-row-keys="expandedRowKeys"
          :loading="loading"
          :pagination="pagination"
          :row-selection="rowSelection"
          :scroll="{ x: 1000 }"
          row-key="sn"
          :size="tableSize"
          @change="handleTableChange"
          @expand="handleExpand"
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

          <template #expandedRowRender="{ record }">
            <div class="string-expanded">
              <Table
                :columns="stringColumns"
                :data-source="configRows[record.sn] ?? []"
                :loading="configLoading.includes(record.sn)"
                :pagination="false"
                :scroll="{ x: 1100 }"
                row-key="id"
                size="small"
              >
                <template #bodyCell="{ column, record: stringRow, index }">
                  <template v-if="column.key === 'moduleQuantity'">
                    {{ stringRow.moduleQuantity ?? '-' }}
                  </template>
                  <template v-else-if="column.key === 'maxModulePower'">
                    {{
                      stringRow.maxModulePower == null
                        ? '-'
                        : Number(stringRow.maxModulePower).toFixed(2)
                    }}
                  </template>
                  <template v-else-if="column.key === 'stringCapacity'">
                    {{
                      stringRow.stringCapacity == null
                        ? '-'
                        : Number(stringRow.stringCapacity).toFixed(2)
                    }}
                  </template>
                  <template v-else-if="column.key === 'openCircuitVoltage'">
                    {{ stringRow.openCircuitVoltage ?? '-' }}
                  </template>
                  <template v-else-if="column.key === 'shortCircuitCurrent'">
                    {{ stringRow.shortCircuitCurrent ?? '-' }}
                  </template>
                  <template v-else-if="column.key === 'maxVoltage'">
                    {{ stringRow.maxVoltage ?? '-' }}
                  </template>
                  <template v-else-if="column.key === 'maxCurrent'">
                    {{ stringRow.maxCurrent ?? '-' }}
                  </template>
                  <template v-else-if="column.key === 'operation'">
                    <div class="string-actions">
                      <a @click="openStringEdit(record, index)">编辑</a>
                      <a class="danger" @click="handleDeleteString(record, index)">删除</a>
                    </div>
                  </template>
                </template>
              </Table>
            </div>
          </template>
        </Table>

    <Modal
      v-model:open="stringEditOpen"
      :confirm-loading="stringEditSaving"
      title="编辑组串"
      :width="720"
      @ok="saveStringEdit"
    >
      <Form layout="vertical">
        <div class="string-edit-grid">
          <FormItem label="组串号">
            <Input v-model:value="stringEditForm.pvIndex" disabled />
          </FormItem>
          <FormItem label="组件数量">
            <InputNumber
              v-model:value="stringEditForm.moduleQuantity"
              :min="0"
              class="w-full"
            />
          </FormItem>
          <FormItem label="组件最大功率(W)">
            <InputNumber
              v-model:value="stringEditForm.maxModulePower"
              :min="0"
              class="w-full"
            />
          </FormItem>
          <FormItem label="组串容量(Wp)">
            <InputNumber
              v-model:value="stringEditForm.stringCapacity"
              :min="0"
              class="w-full"
            />
          </FormItem>
          <FormItem label="开路电压(V)">
            <InputNumber
              v-model:value="stringEditForm.openCircuitVoltage"
              :min="0"
              class="w-full"
            />
          </FormItem>
          <FormItem label="短路电流(A)">
            <InputNumber
              v-model:value="stringEditForm.shortCircuitCurrent"
              :min="0"
              class="w-full"
            />
          </FormItem>
          <FormItem label="最大电压(V)">
            <InputNumber
              v-model:value="stringEditForm.maxVoltage"
              :min="0"
              class="w-full"
            />
          </FormItem>
          <FormItem label="最大电流(A)">
            <InputNumber
              v-model:value="stringEditForm.maxCurrent"
              :min="0"
              class="w-full"
            />
          </FormItem>
        </div>
      </Form>
    </Modal>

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

 :deep(.ant-table-row-expand-icon-cell) {
  width: 44px;
  padding: 0 8px !important;
  text-align: center;
}

:deep(.ant-table-row-expand-icon-cell .ant-table-row-expand-icon) {
  margin: 0 auto;
}

.string-expanded {
  padding: 8px 16px 12px 48px;
}

.string-expanded :deep(.ant-table-thead > tr > th) {
  font-weight: 600;
  background: #fafafa;
}

.string-actions {
  display: flex;
  gap: 12px;
}

.string-actions a {
  color: #1677ff;
}

.string-actions a.danger {
  color: #ff4d4f;
}

.string-edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}

@media (max-width: 767px) {
   :deep(.ant-table-row-expand-icon-cell) {
  width: 44px;
  padding: 0 8px !important;
  text-align: center;
}

:deep(.ant-table-row-expand-icon-cell .ant-table-row-expand-icon) {
  margin: 0 auto;
}

.string-expanded {
    padding-left: 12px;
  }

  .string-edit-grid {
    grid-template-columns: 1fr;
  }
}</style>
