<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import { computed, onMounted, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Descriptions,
  DescriptionsItem,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Table,
} from 'ant-design-vue';

import { getMaintenancePage } from '#/api/oam/devops';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'DevOpsMaintenance' });

const tableSize = ref<'middle' | 'small'>('middle');

const stateLabel: Record<string, string> = {
  Complete: '已完成',
  Notpass: '未通过',
  Pass: '通过',
  Processing: '进行中',
  Unstarted: '未开始',
};

const stateColor: Record<string, string> = {
  Complete: '#52c41a',
  Notpass: '#ff4d4f',
  Pass: '#52c41a',
  Processing: '#1890ff',
  Unstarted: '#8c8c8c',
};

const stateOptions = Object.entries(stateLabel).map(([value, label]) => ({
  label,
  value,
}));

const loading = ref(false);
const rows = ref<DevOpsApi.MaintenanceRow[]>([]);

const filters = reactive<{
  name?: string;
  number?: string;
  workOrderState?: string;
}>({
  name: undefined,
  number: undefined,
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
    dataIndex: 'number',
    fixed: 'left' as const,
    key: 'number',
    title: '编号',
    width: 150,
  },
  {
    dataIndex: 'name',
    ellipsis: true,
    key: 'name',
    title: '名称',
    width: 200,
  },
  {
    dataIndex: 'workOrderTypeUuid',
    key: 'workOrderTypeUuid',
    title: '工单类型',
    width: 120,
  },
  {
    dataIndex: 'siteNames',
    ellipsis: true,
    key: 'siteNames',
    title: '电站',
    width: 200,
  },
  {
    dataIndex: 'startTime',
    key: 'startTime',
    title: '开始时间',
    width: 170,
  },
  {
    dataIndex: 'completeTime',
    key: 'completeTime',
    title: '完成时间',
    width: 170,
  },
  {
    dataIndex: 'chargePerson',
    key: 'chargePerson',
    title: '工作负责人',
    width: 120,
  },
  {
    dataIndex: 'workOrderState',
    key: 'workOrderState',
    title: '工单状态',
    width: 110,
  },
  {
    dataIndex: 'createdDate',
    key: 'createdDate',
    title: '创建时间',
    width: 170,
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
    width: 90,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'number', label: '编号' },
  { key: 'name', label: '名称' },
  { key: 'workOrderTypeUuid', label: '工单类型' },
  { key: 'siteNames', label: '电站' },
  { key: 'startTime', label: '开始时间' },
  { key: 'completeTime', label: '完成时间' },
  { key: 'chargePerson', label: '工作负责人' },
  { key: 'workOrderState', label: '工单状态' },
  { key: 'createdDate', label: '创建时间' },
  { key: 'createPerson', label: '创建人' },
];

const visibleColumnKeys = ref<string[]>(OPTIONAL_COLUMNS.map((c) => c.key));

const columns = computed(() =>
  BASE_COLUMNS.filter(
    (column) =>
      column.key === 'operation' ||
      visibleColumnKeys.value.includes(String(column.key)),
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

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getMaintenancePage({
      current: pagination.current,
      pageSize: pagination.pageSize,
      name: filters.name || undefined,
      number: filters.number || undefined,
      workOrderState: filters.workOrderState || undefined,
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
  filters.name = undefined;
  filters.number = undefined;
  filters.workOrderState = undefined;
  pagination.current = 1;
  fetchRows();
}

const viewOpen = ref(false);
const viewRow = ref<DevOpsApi.MaintenanceRow | null>(null);

function handleView(row: any) {
  viewRow.value = row;
  viewOpen.value = true;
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
    row.number ?? '',
    row.name ?? '',
    '巡检单',
    row.siteNames ?? '',
    row.startTime ?? '',
    row.completeTime ?? '',
    row.chargePerson ?? '',
    stateLabel[row.workOrderState] || row.workOrderState || '',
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
  link.download = `巡检记录-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

onMounted(fetchRows);
</script>

<template>
  <OamTablePageLayout title="巡检记录">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <div class="filter-row">
          <FormItem class="filter-item" label="编号">
            <Input
              v-model:value="filters.number"
              allow-clear
              placeholder="请输入"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem class="filter-item" label="名称">
            <Input
              v-model:value="filters.name"
              allow-clear
              placeholder="请输入"
              @press-enter="handleQuery"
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
      />
    </template>

      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :locale="tableLocale"
        :pagination="paginationConfig"
        :scroll="{ x: 1600 }"
        row-key="number"
        :size="tableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'workOrderTypeUuid'">
            巡检单
          </template>
          <template v-else-if="column.key === 'workOrderState'">
            <span :style="{ color: stateColor[record.workOrderState] }">
              {{ stateLabel[record.workOrderState] || record.workOrderState }}
            </span>
          </template>
          <template v-else-if="column.key === 'startTime'">
            {{ record.startTime || '-' }}
          </template>
          <template v-else-if="column.key === 'completeTime'">
            {{ record.completeTime || '-' }}
          </template>
          <template v-else-if="column.key === 'operation'">
            <Button size="small" type="link" @click="handleView(record)">
              查看
            </Button>
          </template>
        </template>
      </Table>

    <Modal
      v-model:open="viewOpen"
      title="查看巡检记录"
      :footer="null"
      width="min(680px, 92vw)"
    >
      <Descriptions v-if="viewRow" bordered :column="2" size="small">
        <DescriptionsItem label="编号">
          {{ viewRow.number || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="名称">
          {{ viewRow.name || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工单类型">巡检单</DescriptionsItem>
        <DescriptionsItem label="电站">
          {{ viewRow.siteNames || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="开始时间">
          {{ viewRow.startTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="完成时间">
          {{ viewRow.completeTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工作负责人">
          {{ viewRow.chargePerson || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="工单状态">
          {{ stateLabel[viewRow.workOrderState] || viewRow.workOrderState }}
        </DescriptionsItem>
        <DescriptionsItem label="创建时间">
          {{ viewRow.createdDate || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="创建人">
          {{ viewRow.createPerson || '-' }}
        </DescriptionsItem>
      </Descriptions>
    </Modal>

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
.maintenance-page {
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
  width: 240px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 0;
  margin-left: auto;
}

@media (max-width: 640px) {
  .filter-item {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    gap: 8px;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 1;
  }
}
</style>
