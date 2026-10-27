<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  DatePicker,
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

import {
  auditWorkOrder,
  getWorkOrderPage,
  saveWorkOrder,
} from '#/api/oam/devops';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'DevOpsWorkOrder' });

const tableSize = ref<'middle' | 'small'>('middle');

const route = useRoute();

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
  PendingAudit: '待审核',
  Processing: '进行中',
  Unstarted: '未开始',
};

const stateColor: Record<string, string> = {
  Complete: '#52c41a',
  PendingAudit: '#faad14',
  Processing: '#1890ff',
  Unstarted: '#8c8c8c',
};

const auditLabel: Record<string, string> = {
  NotAudit: '未审核',
  NotPass: '已驳回',
  Pass: '已通过',
};

const auditColor: Record<string, string> = {
  NotAudit: '#fa8c16',
  NotPass: '#ff4d4f',
  Pass: '#52c41a',
};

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

const filters = reactive<{
  siteName?: string;
  workOrderAudit?: string;
  workOrderName?: string;
  workOrderState?: string;
}>({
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
    dataIndex: 'actualProcessingStartTime',
    key: 'actualProcessingStartTime',
    title: '开始时间',
    width: 170,
  },
  {
    dataIndex: 'actualProcessingEndTime',
    key: 'actualProcessingEndTime',
    title: '完成时间',
    width: 170,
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
    width: 180,
  },
];

const OPTIONAL_COLUMNS = [
  { key: 'workOrderName', label: '名称' },
  { key: 'siteName', label: '电站' },
  { key: 'workOrderType', label: '工单类型' },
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

/* ------------------------------------------------------------------ 列表 */

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getWorkOrderPage({
      current: pagination.current,
      pageSize: pagination.pageSize,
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
  filters.workOrderState = undefined;
  filters.workOrderAudit = undefined;
  pagination.current = 1;
  fetchRows();
}

async function loadStations() {
  try {
    const list = await getPowerstationList();
    stationOptions.value = (list ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  } catch {
    stationOptions.value = [];
  }
}

/* ------------------------------------------------------------------ 查看 */

const viewOpen = ref(false);
const viewRow = ref<DevOpsApi.WorkOrderRow | null>(null);

function handleView(row: any) {
  viewRow.value = row;
  viewOpen.value = true;
}

/* ------------------------------------------------------------------ 编辑 / 新建 */

const editOpen = ref(false);
const editSaving = ref(false);
const editRow = ref<DevOpsApi.WorkOrderRow | null>(null);
const formRef = ref();
const editForm = reactive({
  actualProcessingEndTime: undefined as string | undefined,
  actualProcessingStartTime: undefined as string | undefined,
  description: '',
  operationMan: '',
  responsiblePerson: '',
  siteName: undefined as string | undefined,
  workOrderName: '',
  workOrderState: 'Unstarted',
  workOrderType: 'INSPECTION_ORDER',
});

const editTitle = computed(() =>
  editRow.value ? '编辑工单' : '新建巡检单',
);

const editRules: Record<string, any> = {
  siteName: [{ message: '请选择电站', required: true, trigger: 'change' }],
  workOrderName: [{ message: '请输入工单名称', required: true, trigger: 'blur' }],
};

function resetEditForm() {
  editForm.actualProcessingEndTime = undefined;
  editForm.actualProcessingStartTime = undefined;
  editForm.description = '';
  editForm.operationMan = '';
  editForm.responsiblePerson = '';
  editForm.siteName = undefined;
  editForm.workOrderName = '';
  editForm.workOrderState = 'Unstarted';
  editForm.workOrderType = fixedType.value || 'INSPECTION_ORDER';
}

function handleCreate() {
  editRow.value = null;
  resetEditForm();
  editOpen.value = true;
}

function handleEdit(row: any) {
  editRow.value = row;
  editForm.actualProcessingEndTime =
    row.actualProcessingEndTime || undefined;
  editForm.actualProcessingStartTime =
    row.actualProcessingStartTime || undefined;
  editForm.description = row.description ?? '';
  editForm.operationMan = row.operationMan ?? '';
  editForm.responsiblePerson = row.responsiblePerson ?? '';
  editForm.siteName = row.siteName || undefined;
  editForm.workOrderName = row.workOrderName ?? '';
  editForm.workOrderState = row.workOrderState || 'Unstarted';
  editForm.workOrderType = row.workOrderType || fixedType.value;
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
  editSaving.value = true;
  try {
    const payload: DevOpsApi.WorkOrderPayload = {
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
    message.success('保存成功');
    editOpen.value = false;
    fetchRows();
  } catch {
    message.error('保存失败');
  } finally {
    editSaving.value = false;
  }
}

/* ------------------------------------------------------------------ 审核 */

const auditOpen = ref(false);
const auditRow = ref<DevOpsApi.WorkOrderRow | null>(null);
const auditing = ref(false);

function handleAudit(row: any) {
  auditRow.value = row;
  auditOpen.value = true;
}

async function submitAudit(audit: 'Pass' | 'Reject') {
  if (!auditRow.value) {
    return;
  }
  auditing.value = true;
  try {
    await auditWorkOrder({ audit, id: auditRow.value.id });
    message.success('审核完成');
    auditOpen.value = false;
    fetchRows();
  } finally {
    auditing.value = false;
  }
}

/* ------------------------------------------------------------------ 生命周期 */

onMounted(async () => {
  await loadStations();
  await fetchRows();
});

watch(
  () => route.path,
  () => {
    viewOpen.value = false;
    editOpen.value = false;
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
        :scroll="{ x: 1760 }"
        row-key="id"
        :size="tableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'workOrderType'">
            {{ typeLabel[record.workOrderType] || record.workOrderType }}
          </template>
          <template v-else-if="column.key === 'workOrderState'">
            <span :style="{ color: stateColor[record.workOrderState] }">
              {{ stateLabel[record.workOrderState] || record.workOrderState }}
            </span>
          </template>
          <template v-else-if="column.key === 'workOrderAudit'">
            <span :style="{ color: auditColor[record.workOrderAudit] }">
              {{ auditLabel[record.workOrderAudit] || record.workOrderAudit }}
            </span>
          </template>
          <template v-else-if="column.key === 'actualProcessingStartTime'">
            {{ record.actualProcessingStartTime || '-' }}
          </template>
          <template v-else-if="column.key === 'actualProcessingEndTime'">
            {{ record.actualProcessingEndTime || '-' }}
          </template>
          <template v-else-if="column.key === 'operation'">
            <div class="operation-cell">
              <Button size="small" type="link" @click="handleView(record)">
                查看
              </Button>
              <Button size="small" type="link" @click="handleEdit(record)">
                编辑
              </Button>
              <Button
                v-if="
                  record.workOrderType === 'STRING_UPHOLD_ORDER' ||
                  record.workOrderState === 'PendingAudit'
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

    <!-- 查看工单 -->
    <Modal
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
      </Descriptions>
    </Modal>

    <!-- 编辑 / 新建 -->
    <Modal
      v-model:open="editOpen"
      :confirm-loading="editSaving"
      :title="editTitle"
      ok-text="保存"
      cancel-text="取消"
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
      <template #footer>
        <Button :loading="auditing" danger @click="submitAudit('Reject')">
          驳 回
        </Button>
        <Button
          :loading="auditing"
          type="primary"
          @click="submitAudit('Pass')"
        >
          审核通过
        </Button>
      </template>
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
  width: 240px;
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
</style>
