<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import { computed, onMounted, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Table,
} from 'ant-design-vue';

import { deleteRole, getRoleDetail, getRolePage, saveRole } from '#/api/oam/system';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'SystemRole' });

const loading = ref(false);
const rows = ref<SystemApi.RoleRow[]>([]);
const tableSize = ref<'middle' | 'small'>('middle');
const editOpen = ref(false);
const editSaving = ref(false);
const editingId = ref('');
const roleFormRef = ref();
const roleForm = reactive<SystemApi.RolePayload>({
  name: '',
  remark: '',
});
const roleRules: Record<string, any> = {
  name: [{ message: '请输入名称', required: true, trigger: 'blur' }],
};

const filters = reactive({
  name: '',
});

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
});

const BASE_COLUMNS = [
  { dataIndex: 'name', key: 'name', title: '名称', width: 280 },
  { dataIndex: 'remark', key: 'remark', title: '描述' },
  { dataIndex: 'createTime', key: 'createTime', title: '创建时间', width: 190 },
  { key: 'operation', title: '操作', width: 160 },
];

const OPTIONAL_COLUMNS = [
  { key: 'name', label: '名称' },
  { key: 'remark', label: '描述' },
  { key: 'createTime', label: '创建时间' },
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
  showQuickJumper: false,
  showSizeChanger: true,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
  total: pagination.total,
  onChange: (page: number, pageSize: number) => {
    pagination.current = page;
    pagination.pageSize = pageSize;
    fetchRows();
  },
}));

const tableLocale = { emptyText: '暂无数据' };

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getRolePage({
      current: pagination.current,
      name: filters.name.trim() || undefined,
      pageSize: pagination.pageSize,
    });
    rows.value = body?.data ?? [];
    pagination.total = body?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  pagination.current = 1;
  fetchRows();
}

function handleReset() {
  filters.name = '';
  pagination.current = 1;
  fetchRows();
}

function handleCreate() {
  editingId.value = '';
  Object.assign(roleForm, { name: '', remark: '' });
  editOpen.value = true;
}

async function handleEdit(row: any) {
  editingId.value = row.id;
  try {
    const detail = await getRoleDetail(row.id);
    Object.assign(roleForm, {
      name: detail?.name ?? row.name,
      remark: detail?.remark ?? row.remark ?? '',
    });
    editOpen.value = true;
  } catch {
    message.error('角色数据加载失败');
  }
}

async function handleSaveRole() {
  try {
    await roleFormRef.value?.validate();
  } catch {
    return;
  }
  const payload: SystemApi.RolePayload = { ...roleForm };
  if (editingId.value) {
    payload.id = editingId.value;
  }
  editSaving.value = true;
  try {
    await saveRole(payload);
    message.success('保存成功');
    editOpen.value = false;
    await fetchRows();
  } catch {
    message.error('保存失败');
  } finally {
    editSaving.value = false;
  }
}

function handleDelete(row: any) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定要删除角色「${row.name}」吗？`,
    okText: '删除',
    okType: 'danger',
    title: '删除角色',
    async onOk() {
      await deleteRole(row.id);
      message.success('删除成功');
      if (rows.value.length === 1 && pagination.current > 1) {
        pagination.current -= 1;
      }
      await fetchRows();
    },
  });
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
  const header = ['名称', '描述', '创建时间'];
  const body = rows.value.map((row) => [
    row.name,
    row.remark ?? '',
    row.createTime ?? '',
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
  link.download = `角色管理-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

onMounted(fetchRows);
</script>

<template>
  <OamTablePageLayout title="角色管理">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <FormItem label="名称">
          <Input
            v-model:value="filters.name"
            allow-clear
            class="filter-input"
            placeholder="请输入名称"
            @press-enter="handleSearch"
          />
        </FormItem>
        <div class="filter-actions">
          <Button @click="handleReset">重 置</Button>
          <Button type="primary" @click="handleSearch">查 询</Button>
        </div>
      </Form>
    </template>

    <template #toolbar>
      <TableToolbar
        :size="tableSize"
        @action="() => handleCreate()"
        @column-setting="openColumnSetting"
        @export="exportCsv"
        @refresh="handleRefresh"
        @toggle-density="toggleDensity"
      >
        <Button type="primary" @click="handleCreate">新建角色</Button>
      </TableToolbar>
    </template>

      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :locale="tableLocale"
        :pagination="paginationConfig"
        :scroll="{ x: 800 }"
        row-key="id"
        :size="tableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'remark'">
            {{ record.remark || '-' }}
          </template>
          <template v-else-if="column.key === 'operation'">
            <div class="action-links">
              <a @click="handleEdit(record)">编辑</a>
              <a class="danger" @click="handleDelete(record)">删除</a>
            </div>
          </template>
        </template>
      </Table>

      <Modal
        v-model:open="editOpen"
        :confirm-loading="editSaving"
        :title="editingId ? '编辑角色' : '新建角色'"
        width="560px"
        @ok="handleSaveRole"
      >
        <Form ref="roleFormRef" :model="roleForm" :rules="roleRules" layout="vertical">
          <FormItem label="名称" name="name">
            <Input
              v-model:value="roleForm.name"
              :maxlength="50"
              placeholder="请输入角色名称"
            />
          </FormItem>
          <FormItem label="描述" name="remark">
            <Input.TextArea
              v-model:value="roleForm.remark"
              :maxlength="200"
              :rows="4"
              placeholder="请输入角色描述"
              show-count
            />
          </FormItem>
        </Form>
      </Modal>

      <Modal
        v-model:open="columnSettingOpen"
        :width="420"
        title="列设置"
      >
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
.system-page {
  min-height: 100%;
  min-width: 0;
  padding: 24px;
  overflow: hidden;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
  justify-content: space-between;
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
  margin-inline-end: 0;
}

.filter-form :deep(.ant-form-item-label) {
  padding-right: 8px;
}

.filter-form :deep(.ant-form-item-label > label) {
  height: 32px;
  color: rgba(0, 0, 0, 0.85);
}

.filter-input {
  width: 170px;
}

.filter-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

.system-page :deep(.ant-table-thead > tr > th) {
  background: #fafafa;
  color: rgba(0, 0, 0, 0.88);
  font-size: 14px;
  font-weight: 600;
}

.system-page :deep(.ant-table-tbody > tr > td) {
  padding: 8px;
  font-size: 14px;
}

.system-page :deep(.ant-pagination) {
  margin-bottom: 0;
}

.action-links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.action-links a {
  color: #1677ff;
}

.action-links a.danger {
  color: #f5222d;
}

@media (max-width: 640px) {
  .system-page {
    padding: 16px;
  }

  .filter-form {
    display: block;
  }

  .filter-form :deep(.ant-form-item) {
    display: flex;
    margin-bottom: 12px;
  }

  .filter-form :deep(.ant-form-item-row) {
    flex: 1;
    min-width: 0;
  }

  .filter-form :deep(.ant-form-item-control) {
    flex: 1;
    min-width: 0;
  }

  .filter-input {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    margin-left: 0;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 1;
  }
}
</style>
