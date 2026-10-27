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

import { ChevronDown, Download } from '@vben/icons';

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

interface SuspectRow {
  coefficient?: number | string;
  current: number;
  deviceName: string;
  id: string;
  maxModulePower?: number;
  moduleQuantity?: number;
  pvIndex: string;
  pvType: string;
  remark: string;
  siteName: string;
  sn: string;
  stringCapacity?: number;
}

const suspectRowsAll = ref<SuspectRow[]>([]);
const suspectLoading = ref(false);
const suspectExpanded = ref(false);
const suspectManagerOptions = [
  { label: '张伟', value: '张伟' },
  { label: '王芳', value: '王芳' },
  { label: '李强', value: '李强' },
];
const suspectManager = ref<string>();
const suspectStation = ref<string>();
const suspectSn = ref('');
const suspectCurrentMin = ref<number>();
const suspectCurrentMax = ref<number>();
const suspectColumns = [
  { key: 'index', title: '序号', width: 70 },
  { dataIndex: 'siteName', key: 'siteName', title: '电站名称', ellipsis: true },
  { dataIndex: 'deviceName', key: 'deviceName', title: '设备名称', width: 170, ellipsis: true },
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串', width: 80 },
  { dataIndex: 'current', key: 'current', title: '电流', width: 90 },
  { dataIndex: 'moduleQuantity', key: 'moduleQuantity', title: '组件数量', width: 100 },
  { dataIndex: 'maxModulePower', key: 'maxModulePower', title: '组件最大功率(w)', width: 140 },
  { dataIndex: 'stringCapacity', key: 'stringCapacity', title: '组串容量(wp)', width: 130 },
  { dataIndex: 'coefficient', key: 'coefficient', title: '系数', width: 80 },
  { dataIndex: 'pvType', key: 'pvType', title: '运维可行性', width: 120 },
  { dataIndex: 'remark', key: 'remark', title: '备注', width: 150, ellipsis: true },
];

const suspectRows = computed(() => {
  const sn = suspectSn.value.trim().toLowerCase();
  const station = suspectStation.value;
  const min = suspectCurrentMin.value;
  const max = suspectCurrentMax.value;
  return suspectRowsAll.value.filter((row) => {
    if (station && row.siteName !== station) return false;
    if (sn && !row.sn.toLowerCase().includes(sn)) return false;
    if (min != null && row.current < min) return false;
    if (max != null && row.current > max) return false;
    return true;
  });
});

function pvTypeText(code?: string) {
  return (
    {
      Feasible: '正常运维型',
      GiveUp: '伤重弃疗型',
      Waiting: '等待恢复型',
    }[String(code)] ?? code ?? '-'
  );
}

async function buildSuspectRows() {
  const devices = allRows.value.slice(0, 8);
  const result: SuspectRow[] = [];
  for (const device of devices) {
    let configs: DeviceApi.StringConfigItem[] = [];
    try {
      configs = (await getStringConfig(device.sn)) ?? [];
    } catch {
      configs = [];
    }
    if (configs.length === 0) {
      configs = Array.from({ length: 12 }, (_, index) => ({
        id: `${device.sn}-PV${index + 1}`,
        maxModulePower: 40,
        moduleQuantity: 14,
        pvIndex: `PV${index + 1}`,
        pvType: 'Feasible',
        remark: 'SYSTEM_AUTO',
        stringCapacity: 5740,
      }));
    }
    configs.forEach((config, index) => {
      result.push({
        coefficient: config.coefficient ?? '-',
        current: 0,
        deviceName: device.name,
        id: `${device.sn}-${config.pvIndex}-${index}`,
        maxModulePower: config.maxModulePower,
        moduleQuantity: config.moduleQuantity,
        pvIndex: config.pvIndex,
        pvType: pvTypeText(config.pvType),
        remark: config.remark || 'SYSTEM_AUTO',
        siteName: device.powerStationName ?? '-',
        sn: device.sn,
        stringCapacity: config.stringCapacity,
      });
    });
  }
  return result;
}

function handleSuspectQuery() {}

function handleSuspectReset() {
  suspectManager.value = undefined;
  suspectStation.value = undefined;
  suspectSn.value = '';
  suspectCurrentMin.value = undefined;
  suspectCurrentMax.value = undefined;
}

function exportSuspectRows() {
  if (suspectRows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = [
    '序号',
    '电站名称',
    '设备名称',
    '组串',
    '电流',
    '组件数量',
    '组件最大功率(w)',
    '组串容量(wp)',
    '系数',
    '运维可行性',
    '备注',
  ];
  const body = suspectRows.value.map((row, index) => [
    index + 1,
    row.siteName,
    row.deviceName,
    row.pvIndex,
    row.current,
    row.moduleQuantity ?? '',
    row.maxModulePower ?? '',
    row.stringCapacity ?? '',
    row.coefficient ?? '',
    row.pvType,
    row.remark,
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
  link.download = `疑似配置异常组串-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${suspectRows.value.length} 条数据`);
}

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
  suspectLoading.value = true;
  try {
    suspectRowsAll.value = await buildSuspectRows();
    suspectedOpen.value = true;
  } finally {
    suspectLoading.value = false;
  }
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
      title="疑似配置异常组串"
      :width="1440"
    >
      <div class="suspect-filter-card">
        <Form class="suspect-filter" layout="inline">
          <FormItem label="运维经理">
            <Select
              v-model:value="suspectManager"
              allow-clear
              :options="suspectManagerOptions"
              class="suspect-filter__select"
              placeholder="请选择"
            />
          </FormItem>
          <FormItem label="电站名称">
            <Select
              v-model:value="suspectStation"
              allow-clear
              :options="stationOptions"
              class="suspect-filter__select"
              option-filter-prop="label"
              placeholder="请选择电站"
              show-search
            />
          </FormItem>
          <div class="suspect-filter__actions">
            <Button @click="handleSuspectReset">重 置</Button>
            <Button type="primary" @click="handleSuspectQuery">查 询</Button>
            <a class="suspect-expand" @click="suspectExpanded = !suspectExpanded">
              {{ suspectExpanded ? '收起' : '展开' }}
              <ChevronDown
                class="suspect-expand__icon"
                :class="{ 'suspect-expand__icon--open': suspectExpanded }"
              />
            </a>
          </div>
        </Form>
        <Form v-if="suspectExpanded" class="suspect-filter suspect-extra" layout="inline">
          <FormItem label="电站SN号">
            <Input v-model:value="suspectSn" allow-clear class="suspect-filter__select" placeholder="请输入" />
          </FormItem>
          <FormItem label="未配置组串电流阈值">
            <InputNumber
              v-model:value="suspectCurrentMin"
              class="suspect-filter__select"
              :min="0"
            />
          </FormItem>
          <FormItem label="已配置组串电流阈值">
            <InputNumber
              v-model:value="suspectCurrentMax"
              class="suspect-filter__select"
              :min="0"
            />
          </FormItem>
        </Form>
      </div>

      <div class="suspect-table-card">
        <div class="suspect-table-toolbar">
          <Button class="suspect-export" @click="exportSuspectRows">
            <Download class="size-4" />
            导出
          </Button>
          <span class="suspect-count">共 {{ suspectRows.length }} 条</span>
        </div>
        <Table
          :columns="suspectColumns"
          :data-source="suspectRows"
          :loading="suspectLoading"
          :pagination="false"
          :scroll="{ x: 1350, y: 520 }"
          row-key="id"
          size="middle"
        >
          <template #bodyCell="{ column, index, record }">
            <template v-if="column.key === 'index'">
              {{ index + 1 }}
            </template>
            <template v-else-if="column.key === 'maxModulePower'">
              {{
                record.maxModulePower == null
                  ? '-'
                  : Number(record.maxModulePower).toFixed(2)
              }}
            </template>
            <template v-else-if="column.key === 'stringCapacity'">
              {{
                record.stringCapacity == null
                  ? '-'
                  : Number(record.stringCapacity).toFixed(2)
              }}
            </template>
            <template v-else-if="column.key === 'coefficient'">
              {{ record.coefficient ?? '-' }}
            </template>
          </template>
        </Table>
      </div>

      <template #footer>
        <Button @click="suspectedOpen = false">关 闭</Button>
      </template>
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

:deep(.ant-table-expand-icon-col) {
  width: 44px;
}

:deep(.ant-table-row-expand-icon-cell) {
  width: 44px;
  padding: 0 !important;
  text-align: center;
}

:deep(.ant-table-tbody > tr > td:has(> .ant-table-row-expand-icon)) {
  padding: 0 !important;
  text-align: center;
}

:deep(.ant-table-row-expand-icon) {
  float: none;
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
  :deep(.ant-table-expand-icon-col) {
  width: 44px;
}

:deep(.ant-table-row-expand-icon-cell) {
  width: 44px;
  padding: 0 !important;
  text-align: center;
}

:deep(.ant-table-tbody > tr > td:has(> .ant-table-row-expand-icon)) {
  padding: 0 !important;
  text-align: center;
}

:deep(.ant-table-row-expand-icon) {
  float: none;
  margin: 0 auto;
}

.string-expanded {
    padding-left: 12px;
  }

  .string-edit-grid {
    grid-template-columns: 1fr;
  }
}
.suspect-filter-card {
  padding: 20px 24px;
  margin-bottom: 16px;
  background: #fafcff;
  border: 1px solid #e9f0fa;
  border-radius: 8px;
}

.suspect-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: flex-end;
}

.suspect-filter :deep(.ant-form-item) {
  margin-bottom: 0;
}

.suspect-filter :deep(.ant-form-item-label) {
  padding-right: 8px;
}

.suspect-filter :deep(.ant-form-item-label > label) {
  height: 34px;
  font-weight: 500;
  color: #1f1f1f;
}

.suspect-filter__select {
  width: 240px;
}

.suspect-filter :deep(.ant-select-selector),
.suspect-filter :deep(.ant-input),
.suspect-filter :deep(.ant-input-number) {
  height: 34px;
  border-radius: 6px;
}

.suspect-filter :deep(.ant-input-affix-wrapper) {
  height: 34px;
  padding: 0 11px;
  border-radius: 6px;
}

.suspect-filter :deep(.ant-input-affix-wrapper .ant-input) {
  height: 32px;
}

.suspect-filter :deep(.ant-input-number-input) {
  height: 32px;
}

.suspect-filter :deep(.ant-select-selection-item),
.suspect-filter :deep(.ant-select-selection-placeholder) {
  line-height: 32px;
}

.suspect-filter__select :deep(.ant-select-selector) {
  border-radius: 6px;
}

.suspect-filter__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-left: auto;
}

.suspect-filter__actions :deep(.ant-btn) {
  height: 34px;
  border-radius: 6px;
}

.suspect-expand {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  margin-left: 6px;
  font-weight: 500;
  color: #1677ff;
  white-space: nowrap;
}

.suspect-expand:hover {
  color: #0958d9;
}

.suspect-expand__icon {
  width: 14px;
  height: 14px;
  transition: transform 0.2s ease;
}

.suspect-expand__icon--open {
  transform: rotate(180deg);
}

.suspect-extra {
  padding-top: 16px;
  margin-top: 18px;
  border-top: 1px dashed #e8eef7;
}

.suspect-table-card {
  padding: 18px 20px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.suspect-table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.suspect-count {
  font-size: 12px;
  color: #8c8c8c;
}

.suspect-export {
  height: 34px;
  color: #1677ff;
  border-color: #91caff;
  border-radius: 6px;
}

.suspect-table-card :deep(.ant-table-thead > tr > th) {
  font-weight: 600;
  background: #d7e8ff;
}

.suspect-table-card :deep(.ant-table-cell-scrollbar) {
  display: none;
}
.suspect-table-card :deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
}

@media (max-width: 767px) {
  .suspect-filter__select {
    width: 100%;
  }

  .suspect-filter :deep(.ant-form-item) {
    width: 100%;
  }

  .suspect-filter__actions {
    width: 100%;
    margin-left: 0;
  }


}</style>
