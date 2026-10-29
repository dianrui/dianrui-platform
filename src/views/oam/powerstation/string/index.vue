<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import { computed, onMounted, reactive, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';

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
  notification,
  Select,
  Table,
} from 'ant-design-vue';

import { ChevronDown, Download } from '@vben/icons';

import dayjs from 'dayjs';

import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

import {
  batchSyncStringConfig,
  deleteStringDetail,
  exportStringConfigError,
  getAllSites,
  getDictByKey,
  getResponsiblePersons,
  getStringConfigError,
  getStringDetailList,
  getStringDevicePage,
} from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationString' });

const router = useRouter();

const loading = ref(false);
const rows = ref<DeviceApi.StringDeviceRow[]>([]);
const total = ref(0);
const checkedSns = ref<string[]>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const tableSize = ref<'middle' | 'small'>('middle');
const expandedRowKeys = ref<string[]>([]);
const configRows = ref<Record<string, DeviceApi.StringDetailItem[]>>({});
const configLoading = ref<string[]>([]);
const batchLoading = ref(false);

const page = reactive({
  current: 1,
  pageSize: 10,
});

const filters = reactive<{ sn: string; uuid?: string }>({
  sn: '',
  uuid: undefined,
});

const snKeyword = ref('');
const stationUuid = ref<string | undefined>(undefined);

const pagination = computed(() => ({
  current: page.current,
  pageSize: page.pageSize,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (count: number) => {
    const start = count === 0 ? 0 : (page.current - 1) * page.pageSize + 1;
    const end = Math.min(page.current * page.pageSize, count);
    return `第 ${start}-${end} 条/总共 ${count} 条`;
  },
  total: total.value,
}));

const BASE_COLUMNS = [
  {
    dataIndex: 'sn',
    key: 'sn',
    title: 'sn号',
    ellipsis: true,
  },
  {
    dataIndex: 'deviceName',
    key: 'deviceName',
    title: '设备名',
    ellipsis: true,
  },
  {
    dataIndex: 'siteName',
    key: 'siteName',
    title: '电站',
    ellipsis: true,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'sn', label: 'sn号' },
  { key: 'deviceName', label: '设备名' },
  { key: 'siteName', label: '电站' },
];

const visibleColumnKeys = ref<string[]>(OPTIONAL_COLUMNS.map((c) => c.key));

const columns = computed(() =>
  BASE_COLUMNS.filter((column) =>
    visibleColumnKeys.value.includes(String(column.key)),
  ),
);

const rowSelection = computed(() => ({
  columnWidth: 50,
  onChange: (keys: (number | string)[]) => {
    checkedSns.value = keys.map(String);
  },
  selectedRowKeys: checkedSns.value,
}));

const stringColumns = [
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串号', ellipsis: true },
  {
    dataIndex: 'moduleQuantity',
    key: 'moduleQuantity',
    title: '组件数量',
    ellipsis: true,
  },
  {
    dataIndex: 'maxModulePower',
    key: 'maxModulePower',
    title: '组件最大功率(W)',
    ellipsis: true,
  },
  {
    dataIndex: 'stringCapacity',
    key: 'stringCapacity',
    title: '组串容量(Wp)',
    ellipsis: true,
  },
  {
    dataIndex: 'moduleOpenCircuitVoltage',
    key: 'moduleOpenCircuitVoltage',
    title: '开路电压(V)',
    ellipsis: true,
  },
  {
    dataIndex: 'moduleShortCircuitCurrent',
    key: 'moduleShortCircuitCurrent',
    title: '短路电流(A)',
    ellipsis: true,
  },
  {
    dataIndex: 'optimalModuleOperatingVoltage',
    key: 'optimalModuleOperatingVoltage',
    title: '最大电压(V)',
    ellipsis: true,
  },
  {
    dataIndex: 'optimalModuleOperatingCurrent',
    key: 'optimalModuleOperatingCurrent',
    title: '最大电流(A)',
    ellipsis: true,
  },
  { key: 'operation', title: '操作', width: 120 },
].map((column) => ({ align: 'center' as const, ...column }));

interface SuspectRow extends DeviceApi.ConfigErrorItem {
  _index: number;
}

const suspectedOpen = ref(false);
const suspectLoading = ref(false);
const suspectExporting = ref(false);
const suspectRowsAll = shallowRef<SuspectRow[]>([]);
const suspectTotal = ref(0);
const suspectPage = reactive({ current: 1, pageSize: 10 });
const suspectExpanded = ref(false);
const managerOptions = ref<Array<{ label: string; value: string }>>([]);
const suspectManager = ref<string>();
const suspectStation = ref<string>();
const suspectSn = ref('');
const suspectCurrentMin = ref<number>();
const suspectCurrentMax = ref<number>();
const configErrorCache = new Map<
  string,
  { data: SuspectRow[]; total: number }
>();

const suspectPagination = computed(() => ({
  current: suspectPage.current,
  pageSize: suspectPage.pageSize,
  pageSizeOptions: ['10', '20', '50'],
  showSizeChanger: true,
  showTotal: (count: number) => `共 ${count} 条`,
  total: suspectTotal.value,
}));

const pvTypeMap = ref<Record<string, string>>({});
const PV_TYPE_FALLBACK: Record<string, string> = {
  GIVE_UP_TREATMENT: '无法处理型',
  NORMAL: '正常运维型',
  WAITING_FOR_RECOVERY: '等待恢复型',
};

const suspectColumns = [
  { key: 'index', title: '序号', width: 60 },
  { dataIndex: 'siteName', key: 'siteName', title: '电站名称', width: 230, ellipsis: true },
  { dataIndex: 'deviceName', key: 'deviceName', title: '设备名称', width: 170, ellipsis: true },
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串', width: 70 },
  {
    dataIndex: 'dcCurrent',
    key: 'dcCurrent',
    title: '电流',
    width: 90,
    sorter: (a: SuspectRow, b: SuspectRow) =>
      Number(a.dcCurrent ?? 0) - Number(b.dcCurrent ?? 0),
  },
  {
    dataIndex: 'moduleQuantity',
    key: 'moduleQuantity',
    title: '组件数量',
    width: 100,
    sorter: (a: SuspectRow, b: SuspectRow) =>
      Number(a.moduleQuantity ?? 0) - Number(b.moduleQuantity ?? 0),
  },
  {
    dataIndex: 'maxModulePower',
    key: 'maxModulePower',
    title: '组件最大功率(w)',
    width: 140,
  },
  {
    dataIndex: 'stringCapacity',
    key: 'stringCapacity',
    title: '组串容量(wp)',
    width: 130,
  },
  { dataIndex: 'coefficient', key: 'coefficient', title: '系数', width: 70 },
  { dataIndex: 'pvType', key: 'pvType', title: '运维可行性', width: 110 },
  { dataIndex: 'remark', key: 'remark', title: '备注', width: 150, ellipsis: true },
].map((column) => ({ align: 'center' as const, ...column }));

function isNil(value: unknown) {
  return value === '' || value === null || value === undefined;
}

function textOrDash(value: unknown) {
  return isNil(value) ? '-' : String(value);
}

function decimalOrDash(value: unknown) {
  if (isNil(value)) return '-';
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2) : String(value);
}

function pvTypeText(code?: null | string) {
  if (!code) return '-';
  return pvTypeMap.value[code] ?? PV_TYPE_FALLBACK[code] ?? code;
}

let requestSeq = 0;

async function loadDevices() {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const body = await getStringDevicePage({
      current: page.current,
      pageSize: page.pageSize,
      ...(filters.sn.trim() ? { sn: filters.sn.trim() } : {}),
      ...(filters.uuid ? { uuid: filters.uuid } : {}),
    });
    if (seq !== requestSeq) return;
    rows.value = body?.data ?? [];
    total.value = body?.total ?? 0;
  } finally {
    if (seq === requestSeq) {
      loading.value = false;
    }
  }
}

async function loadStringConfig(sn: string, force = false) {
  if (!force && (configRows.value[sn] || configLoading.value.includes(sn))) {
    return;
  }
  if (configLoading.value.includes(sn)) return;
  configLoading.value = [...configLoading.value, sn];
  try {
    const list = (await getStringDetailList(sn)) ?? [];
    configRows.value = { ...configRows.value, [sn]: list };
  } finally {
    configLoading.value = configLoading.value.filter((item) => item !== sn);
  }
}

function handleExpand(expanded: boolean, record: DeviceApi.StringDeviceRow) {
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

function customRow(record: DeviceApi.StringDeviceRow) {
  return {
    onClick: (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'a, button, input, label, .ant-checkbox-wrapper, .ant-table-row-expand-icon',
        )
      ) {
        return;
      }
      handleExpand(!expandedRowKeys.value.includes(record.sn), record);
    },
  };
}

function openStringEdit(record: any) {
  if (!record?.id) return;
  router.push(`/PowerStation/string/edit/${record.id}`);
}

function handleDeleteString(record: DeviceApi.StringDeviceRow, stringRow: any) {
  Modal.confirm({
    cancelText: 'No',
    centered: true,
    content: '请确认是否删除？',
    okText: 'Yes',
    title: '提示',
    async onOk() {
      const response = await deleteStringDetail({
        id: stringRow.id,
        id2: stringRow.id2,
      });
      if (response?.success === false) {
        message.error(response?.msg || '删除失败！');
        return;
      }
      message.info('删除成功！');
      await loadStringConfig(record.sn, true);
    },
  });
}

function handleQuery() {
  page.current = 1;
  filters.sn = snKeyword.value;
  filters.uuid = stationUuid.value;
  checkedSns.value = [];
  loadDevices();
}

function handleReset() {
  snKeyword.value = '';
  stationUuid.value = undefined;
  filters.sn = '';
  filters.uuid = undefined;
  page.current = 1;
  checkedSns.value = [];
  loadDevices();
}

function handleTableChange(pag: any) {
  page.current = pag?.current ?? 1;
  page.pageSize = pag?.pageSize ?? 10;
  loadDevices();
}

async function handleBatchSync() {
  if (checkedSns.value.length === 0) return;
  batchLoading.value = true;
  try {
    const response = await batchSyncStringConfig(checkedSns.value);
    if (response?.code === 200 && response?.success) {
      notification.success({
        description:
          '批量同步组串配置任务开始执行，由于逆变器接口限流限制，系统后台自动执行同步任务，请稍等一段时间后查看组串配置是否同步成功。',
        duration: 0,
        message: '提示',
      });
      checkedSns.value = [];
    } else {
      message.warning(response?.msg || '同步失败');
    }
  } finally {
    batchLoading.value = false;
  }
}

function buildSuspectParams() {
  return {
    configuredDcCurrent: suspectCurrentMax.value,
    filterError: true,
    notConfiguredDcCurrent: suspectCurrentMin.value,
    ...(suspectManager.value ? { chargeperson: suspectManager.value } : {}),
    ...(suspectStation.value ? { siteUuid: suspectStation.value } : {}),
    ...(suspectSn.value.trim() ? { sns: suspectSn.value.trim() } : {}),
  };
}

let suspectRequestSeq = 0;

async function loadConfigErrors(params: ReturnType<typeof buildSuspectParams>) {
  const cacheKey = JSON.stringify(params);
  const cached = configErrorCache.get(cacheKey);
  if (cached) {
    suspectRowsAll.value = cached.data;
    suspectTotal.value = cached.total;
    suspectPage.current = 1;
    return;
  }

  const seq = ++suspectRequestSeq;
  suspectLoading.value = true;
  try {
    const body = await getStringConfigError(params);
    if (seq !== suspectRequestSeq) return;
    const list = body?.data ?? [];
    const data = list.map((row, index) => ({
      ...row,
      _index: index,
    }));
    const total = body?.total ?? list.length;
    configErrorCache.set(cacheKey, { data, total });
    suspectRowsAll.value = data;
    suspectTotal.value = total;
    suspectPage.current = 1;
  } finally {
    if (seq === suspectRequestSeq) {
      suspectLoading.value = false;
    }
  }
}

function handleSuspectTableChange(pag: any) {
  suspectPage.current = pag?.current ?? 1;
  suspectPage.pageSize = pag?.pageSize ?? 20;
}

async function handleSuspected() {
  suspectedOpen.value = true;
  await loadConfigErrors(buildSuspectParams());
}

async function handleSuspectQuery() {
  await loadConfigErrors(buildSuspectParams());
}

function handleSuspectReset() {
  suspectManager.value = undefined;
  suspectStation.value = undefined;
  suspectSn.value = '';
  suspectCurrentMin.value = undefined;
  suspectCurrentMax.value = undefined;
}

async function exportSuspectRows() {
  if (suspectRowsAll.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  suspectExporting.value = true;
  try {
    const blob = await exportStringConfigError(buildSuspectParams());
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `疑似配置异常组串_${dayjs().format('YYYY年MM月DD日HH时mm分ss秒')}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.success('导出成功');
  } finally {
    suspectExporting.value = false;
  }
}

function handleRefresh() {
  loadDevices();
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

async function loadStationOptions() {
  const sites = (await getAllSites()) ?? [];
  stationOptions.value = sites
    .filter((site) => site?.siteUuid && site?.siteName)
    .map((site) => ({ label: site.siteName, value: site.siteUuid }));
}

async function loadManagerOptions() {
  const people = (await getResponsiblePersons()) ?? [];
  const seen = new Set<string>();
  managerOptions.value = people
    .map((person) => person?.fullName)
    .filter((name): name is string => {
      if (!name || seen.has(name)) return false;
      seen.add(name);
      return true;
    })
    .map((name) => ({ label: name, value: name }));
}

async function loadPvTypes() {
  const dict = await getDictByKey('pv_type');
  const map: Record<string, string> = {};
  (dict?.valueList ?? []).forEach((item) => {
    map[item.code] = item.desc;
  });
  pvTypeMap.value = map;
}

onMounted(async () => {
  await Promise.allSettled([
    loadStationOptions(),
    loadManagerOptions(),
    loadPvTypes(),
    loadDevices(),
  ]);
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
            v-model:value="stationUuid"
            :options="stationOptions"
            allow-clear
            class="filter-input"
            option-filter-prop="label"
            placeholder="请选择电站"
            show-search
          />
        </FormItem>
        <div class="filter-actions">
          <Button @click="handleReset">重置</Button>
          <Button type="primary" @click="handleQuery">查询</Button>
        </div>
      </Form>
    </template>

    <template #toolbar>
      <TableToolbar
        class="string-toolbar"
        :exportable="false"
        :size="tableSize"
        @column-setting="openColumnSetting"
        @refresh="handleRefresh"
        @toggle-density="toggleDensity"
      >
        <Button
          :disabled="checkedSns.length === 0"
          :loading="batchLoading"
          @click="handleBatchSync"
        >
          批量同步组串配置
        </Button>
        <Button type="primary" @click="handleSuspected">
          疑似配置异常组串
        </Button>
      </TableToolbar>
    </template>

    <div class="string-table-wrap">
      <Table
        :columns="columns"
        :data-source="rows"
        :custom-row="customRow"
        :expandable="{ columnWidth: 50 }"
        :expanded-row-keys="expandedRowKeys"
        :loading="loading"
        :pagination="pagination"
        :row-selection="rowSelection"
        :size="tableSize"
        row-key="sn"
        table-layout="fixed"
        @change="handleTableChange"
        @expand="handleExpand"
      >
        <template #expandedRowRender="{ record }">
          <div class="string-expanded">
            <div class="string-expanded__scroll">
              <Table
                :columns="stringColumns"
                :data-source="configRows[record.sn] ?? []"
                :loading="configLoading.includes(record.sn)"
                :pagination="false"
                row-key="id"
                size="small"
              >
                <template #bodyCell="{ column, record: stringRow }">
                  <template v-if="column.key === 'moduleQuantity'">
                    {{ textOrDash(stringRow.moduleQuantity) }}
                  </template>
                  <template v-else-if="column.key === 'maxModulePower'">
                    {{ decimalOrDash(stringRow.maxModulePower) }}
                  </template>
                  <template v-else-if="column.key === 'stringCapacity'">
                    {{ decimalOrDash(stringRow.stringCapacity) }}
                  </template>
                  <template v-else-if="column.key === 'moduleOpenCircuitVoltage'">
                    {{ textOrDash(stringRow.moduleOpenCircuitVoltage) }}
                  </template>
                  <template v-else-if="column.key === 'moduleShortCircuitCurrent'">
                    {{ textOrDash(stringRow.moduleShortCircuitCurrent) }}
                  </template>
                  <template v-else-if="column.key === 'optimalModuleOperatingVoltage'">
                    {{ textOrDash(stringRow.optimalModuleOperatingVoltage) }}
                  </template>
                  <template v-else-if="column.key === 'optimalModuleOperatingCurrent'">
                    {{ textOrDash(stringRow.optimalModuleOperatingCurrent) }}
                  </template>
                  <template v-else-if="column.key === 'operation'">
                    <div class="string-actions">
                      <a @click.stop="openStringEdit(stringRow)">编辑</a>
                      <a
                        class="danger"
                        @click.stop="handleDeleteString(record, stringRow)"
                      >
                        删除
                      </a>
                    </div>
                  </template>
                </template>
              </Table>
            </div>
          </div>
        </template>
      </Table>
    </div>

    <Modal
      v-model:open="suspectedOpen"
      centered
      :mask-closable="false"
      title="疑似配置异常组串"
      width="90%"
    >
      <div class="suspect-filter-card">
        <Form class="suspect-filter" layout="inline">
          <FormItem label="运维经理">
            <Select
              v-model:value="suspectManager"
              allow-clear
              :options="managerOptions"
              class="suspect-filter__select"
              placeholder="请选择"
              show-search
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
            <Button @click="handleSuspectReset">重置</Button>
            <Button type="primary" @click="handleSuspectQuery">查询</Button>
            <a
              class="suspect-expand"
              @click="suspectExpanded = !suspectExpanded"
            >
              {{ suspectExpanded ? '收起' : '展开' }}
              <ChevronDown
                class="suspect-expand__icon"
                :class="{ 'suspect-expand__icon--open': suspectExpanded }"
              />
            </a>
          </div>
        </Form>
        <Form
          v-if="suspectExpanded"
          class="suspect-filter suspect-extra"
          layout="inline"
        >
          <FormItem label="电站SN号">
            <Input
              v-model:value="suspectSn"
              allow-clear
              class="suspect-filter__select"
              placeholder="请输入"
            />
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
          <Button
            :loading="suspectExporting"
            type="primary"
            @click="exportSuspectRows"
          >
            <Download class="size-4" />
            导出
          </Button>
        </div>
        <Table
          :columns="suspectColumns"
          :data-source="suspectRowsAll"
          :loading="suspectLoading"
          :pagination="suspectPagination"
          row-key="id"
          size="middle"
          @change="handleSuspectTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'index'">
              {{ record._index + 1 }}
            </template>
            <template v-else-if="column.key === 'dcCurrent'">
              {{ decimalOrDash(record.dcCurrent) }}
            </template>
            <template v-else-if="column.key === 'moduleQuantity'">
              {{ textOrDash(record.moduleQuantity) }}
            </template>
            <template v-else-if="column.key === 'maxModulePower'">
              {{ decimalOrDash(record.maxModulePower) }}
            </template>
            <template v-else-if="column.key === 'stringCapacity'">
              {{ decimalOrDash(record.stringCapacity) }}
            </template>
            <template v-else-if="column.key === 'coefficient'">
              {{ textOrDash(record.coefficient) }}
            </template>
            <template v-else-if="column.key === 'pvType'">
              {{ pvTypeText(record.pvType) }}
            </template>
            <template v-else-if="column.key === 'remark'">
              {{ textOrDash(record.remark) }}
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
  width: 320px;
}

.filter-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

.string-table-wrap {
  overflow-x: auto;
}

.string-expanded {
  padding: 8px 16px 12px 56px;
}

.string-expanded__scroll {
  overflow-x: auto;
}

.string-expanded :deep(.ant-table) {
  font-size: 14px;
}

.string-expanded :deep(.ant-table-thead > tr > th) {
  font-weight: 600;
  background: #d7e8ff;
  border-bottom: 0;
}

.string-expanded :deep(.ant-table-tbody > tr > td) {
  text-align: center;
}

.string-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.string-actions a {
  color: #1677ff;
}

.string-actions a.danger {
  color: #ff4d4f;
}

.suspect-filter-card {
  padding: 20px 24px;
  margin-bottom: 16px;
  background: #fff;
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
  overflow-x: auto;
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

.suspect-table-card :deep(.ant-table-thead > tr > th) {
  font-weight: 600;
  background: #d7e8ff;
  border-bottom: 0;
  text-align: center;
}

.suspect-table-card :deep(.ant-table-tbody > tr > td) {
  text-align: center;
}

@media (max-width: 768px) {
  .filter-input {
    width: 100%;
  }

  .filter-form {
    display: block;
  }

  .filter-form :deep(.ant-form-item) {
    display: block;
    width: 100%;
    margin-bottom: 12px;
  }

  .filter-form :deep(.ant-form-item-row) {
    display: block;
    width: 100%;
  }

  .filter-form :deep(.ant-form-item-label) {
    display: block;
    width: 100%;
    padding: 0 0 6px;
    text-align: left;
  }

  .filter-form :deep(.ant-form-item-label > label::after) {
    display: none;
  }

  .filter-form :deep(.ant-form-item-control) {
    display: block;
    width: 100%;
  }

  .filter-actions {
    display: flex;
    justify-content: flex-end;
    width: 100%;
    margin-top: 4px;
    margin-left: 0;
  }

  .string-table-wrap {
    overflow-x: visible;
  }

  .string-table-wrap :deep(.ant-table) {
    min-width: 0;
  }

  .string-toolbar :deep(.table-toolbar__actions) {
    width: 100%;
  }

  .string-toolbar :deep(.table-toolbar__icons) {
    width: 100%;
    margin-left: 0;
    justify-content: flex-end;
  }

  .string-expanded {
    padding-left: 12px;
  }

  .suspect-filter__select {
    width: 100%;
  }

  .suspect-filter :deep(.ant-form-item) {
    display: block;
    width: 100%;
    margin-bottom: 12px;
  }

  .suspect-filter :deep(.ant-form-item-row) {
    display: block;
    width: 100%;
  }

  .suspect-filter :deep(.ant-form-item-label) {
    display: block;
    width: 100%;
    height: auto;
    padding: 0 0 6px;
    text-align: left;
  }

  .suspect-filter :deep(.ant-form-item-label > label) {
    height: auto;
  }

  .suspect-filter__actions {
    width: 100%;
    margin-left: 0;
  }
}
</style>
