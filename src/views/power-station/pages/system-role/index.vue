<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type { RoleRow } from './api';

import { computed, nextTick, onMounted, reactive, ref } from 'vue';

import { useMediaQuery } from '@vueuse/core';
import { Button, Checkbox, Form, Input, message, Modal } from 'ant-design-vue';
import dayjs from 'dayjs';

import ServerListPage from '../../components/server-list-page.vue';
import { createRole, deleteRole, queryRoles, updateRole } from './api';

defineOptions({ name: 'PowerStationSystemRole' });

/** 当前页角色（服务端分页，真实接口 role/selectRole） */
const rows = ref<RoleRow[]>([]);
const loading = ref(false);
const filters = reactive<Record<string, any>>({});
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

/** 源站 390px 下表格 4 列压进一屏（内部无横向滚动） */
const isNarrow = useMediaQuery('(max-width: 640px)');

/** 空文本统一显示为「-」，与源站一致 */
function dash(value: null | number | string | undefined) {
  if (value === undefined || value === null) return '-';
  const text = String(value).trim();
  return text === '' ? '-' : text;
}

const filterFields: FilterField[] = [
  {
    fieldName: 'name',
    key: 'name',
    label: '名称',
    placeholder: '请输入',
    type: 'input',
  },
];

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { danger: true, key: 'delete', label: '删除' },
];

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'name',
    ellipsis: true,
    key: 'name',
    title: '名称',
    width: 420,
  },
  {
    customRender: ({ record }: any) => dash(record.description),
    dataIndex: 'description',
    ellipsis: true,
    key: 'description',
    title: '描述',
    width: 260,
  },
  {
    dataIndex: 'createdAt',
    key: 'createdAt',
    title: '创建时间',
    width: 320,
  },
];

/** 列设置里的可选列（操作列为固定列，不在列表内） */
const COLUMN_OPTIONS = [
  { key: 'name', label: '名称' },
  { key: 'description', label: '描述' },
  { key: 'createdAt', label: '创建时间' },
] as const;

const DEFAULT_VISIBLE_KEYS = COLUMN_OPTIONS.map((column) => column.key as string);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<Array<boolean | number | string>>([
  ...DEFAULT_VISIBLE_KEYS,
]);

const columns = computed<TableColumnsType>(() => {
  const visible = BASE_COLUMNS.filter((column) =>
    visibleKeys.value.includes(String(column.key)),
  );

  if (!isNarrow.value) {
    return visible;
  }

  // 源站在 390px 下把 4 列压缩进一屏、不出现横向滚动，窄屏同步取消列宽与省略号
  return visible.map((column) => {
    const { ellipsis, width, ...rest } = column as any;
    return rest;
  });
});

/** 表格最小宽度：数据列宽度之和 + 固定操作列（128）；窄屏交给浏览器自适应 */
const scrollX = computed(() => {
  if (isNarrow.value) {
    return undefined;
  }
  return (
    BASE_COLUMNS.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 128
  );
});

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters: filterFields,
  headerActions: [{ key: 'create', label: '新建角色', type: 'primary' }],
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  title: '角色管理',
}));

/* ------------------------------ 新建 / 编辑弹窗 ----------------------------- */

const editorOpen = ref(false);
const editingRow = ref<null | RoleRow>(null);
const formRef = ref<FormInstance>();

const form = reactive({
  description: '',
  name: '',
});

const rules: Record<string, Rule[]> = {
  name: [
    {
      message: '请输入角色名称',
      required: true,
      trigger: ['blur', 'change'],
    },
    {
      message: '角色名称长度为 1-30 个字符',
      max: 30,
      min: 1,
      trigger: ['blur', 'change'],
    },
  ],
};

const editorTitle = computed(() =>
  editingRow.value ? '编辑角色' : '新建角色',
);

function resetForm() {
  form.name = '';
  form.description = '';
}

async function openCreate() {
  editingRow.value = null;
  resetForm();
  editorOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function openEdit(row: RoleRow) {
  editingRow.value = row;
  form.name = row.name;
  form.description = row.description;
  editorOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function submitEditor() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const name = form.name.trim();
  const description = form.description.trim();

  if (!name) {
    message.warning('请输入角色名称');
    return;
  }

  const duplicated = rows.value.some(
    (row) => row.id !== editingRow.value?.id && row.name === name,
  );
  if (duplicated) {
    message.warning(`角色「${name}」已存在`);
    return;
  }

  const editing = editingRow.value;
  if (editing) {
    try {
      await updateRole(editing.id, name, description);
    } catch {
      // 错误提示由请求拦截器统一处理
      return;
    }
    message.success(`角色「${name}」已保存`);
  } else {
    try {
      await createRole(name, description);
    } catch {
      // 错误提示由请求拦截器统一处理
      return;
    }
    message.success(`角色「${name}」已创建`);
    page.value = 1;
  }

  editorOpen.value = false;
  await fetchRows();
}

/* -------------------------------- 行操作/删除 ------------------------------- */

async function removeRow(row: RoleRow) {
  try {
    await deleteRole(row.id);
  } catch {
    // 错误提示由请求拦截器统一处理
    return;
  }
  message.success(`角色「${row.name}」已删除`);
  if (rows.value.length === 1 && page.value > 1) {
    page.value -= 1;
  }
  await fetchRows();
}

function handleRowAction(key: string, row: RoleRow) {
  if (key === 'edit') {
    openEdit(row);
    return;
  }

  if (key === 'delete') {
    Modal.confirm({
      cancelText: '取消',
      content: `确定删除角色「${row.name}」吗？删除后不可恢复。`,
      okText: '确定',
      okType: 'danger',
      onOk: () => removeRow(row),
      title: '删除确认',
    });
  }
}

function handleHeaderAction(key: string) {
  if (key === 'create') {
    openCreate();
  }
}

/* -------------------------------- 列设置/导出 ------------------------------- */

function resetColumnSetting() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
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

function exportCsv() {
  const visibleColumns = COLUMN_OPTIONS.filter((column) =>
    visibleKeys.value.includes(column.key),
  );

  const body = rows.value.map((row) =>
    visibleColumns.map((column) =>
      dash(row[column.key as keyof RoleRow] as any),
    ),
  );

  const csv = [visibleColumns.map((column) => column.label), ...body]
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `角色管理-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条角色`);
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

/* --------------------------------- 数据请求 -------------------------------- */

async function fetchRows() {
  loading.value = true;
  try {
    const name = String(filters.name ?? '').trim();
    const result = await queryRoles({
      current: page.value,
      pageSize: pageSize.value,
      ...(name ? { name } : {}),
    });
    rows.value = result.items;
    total.value = result.total;
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  page.value = 1;
  fetchRows();
}

function handleReset() {
  page.value = 1;
  fetchRows();
}

function handlePageChange(nextPage: number, nextSize: number) {
  if (nextSize !== pageSize.value) {
    pageSize.value = nextSize;
    page.value = 1;
  } else {
    page.value = nextPage;
  }
  fetchRows();
}

async function handleRefresh() {
  await fetchRows();
  message.success('刷新成功');
}

onMounted(fetchRows);
</script>

<template>
  <div class="system-role-page">
    <ServerListPage
      v-model:page="page"
      v-model:page-size="pageSize"
      :config="config"
      :filters="filters"
      :loading="loading"
      :total="total"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @page-change="handlePageChange"
      @refresh="handleRefresh"
      @reset="handleReset"
      @row-action="handleRowAction"
      @search="handleSearch"
    />

    <Modal
      v-model:open="editorOpen"
      :mask-closable="false"
      :title="editorTitle"
      :width="'min(520px, 94vw)'"
      cancel-text="取消"
      destroy-on-close
      ok-text="确定"
      wrap-class-name="system-role-editor"
      @ok="submitEditor"
    >
      <Form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="pt-2"
        layout="vertical"
        @submit.prevent
      >
        <Form.Item label="名称" name="name">
          <Input
            v-model:value="form.name"
            :maxlength="30"
            allow-clear
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="描述" name="description">
          <Input.TextArea
            v-model:value="form.description"
            :maxlength="100"
            :rows="3"
            placeholder="请输入"
            show-count
          />
        </Form.Item>
      </Form>
    </Modal>

    <Modal v-model:open="columnSettingOpen" :width="420" title="列设置">
      <p class="text-muted-foreground mb-3 text-sm">
        勾选需要在表格中展示的列，「操作」列为固定列。
      </p>
      <Checkbox.Group v-model:value="draftKeys">
        <div class="flex flex-col gap-3">
          <Checkbox
            v-for="item in COLUMN_OPTIONS"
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
.system-role-page {
  min-width: 0;
}

/* 源站表头为浅蓝渐变，表头单元格用白色分隔线 */
.system-role-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th) {
  background: linear-gradient(180deg, #d7e9ff 0%, #e0eeff 100%);
  border-inline-end: 1px solid #fff;
  color: #1f1f1f;
  font-weight: 500;
  padding: 13px 16px;
}

.system-role-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:first-child) {
  border-start-start-radius: 8px;
}

.system-role-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:last-child) {
  border-start-end-radius: 8px;
}

/* 表体只有横向分隔线 */
.system-role-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
  border-bottom: 1px solid #f0f0f0;
  padding: 12px 16px;
}

/* 固定操作列需要不透明背景，避免横向滚动时透出内容 */
.system-role-page :deep(.ant-table-cell-fix-right) {
  background: hsl(var(--card));
}

.system-role-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.system-role-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

.system-role-page :deep(.ant-form-item-label > label) {
  color: hsl(var(--foreground));
}

.system-role-page :deep(.ant-form-item-control) {
  min-width: 0;
}

@media (max-width: 640px) {
  /* 源站 390px 下 4 列压进一屏、单行显示，靠收紧内边距与字号实现 */
  .system-role-page
    :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th),
  .system-role-page
    :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
    font-size: 12px;
    padding: 10px 3px;
    white-space: nowrap;
  }

  /* 紧凑操作按钮，避免 4 列在 390px 下被撑出容器 */
  .system-role-page :deep(.ant-table-tbody .ant-btn-link) {
    padding-inline: 3px;
  }

  /* 兜底：极端窄屏下只让表格自身横向滚动，页面不溢出 */
  .system-role-page :deep(.ant-table-content) {
    overflow-x: auto;
  }

  /* 窄屏取消操作列 128px 的固定宽度，避免把表格撑出容器 */
  .system-role-page :deep(.ant-table colgroup col:last-child) {
    width: auto !important;
  }

  .system-role-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .system-role-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>

<!-- 弹窗通过 teleport 渲染到 body，scoped 样式命中不到，改用 wrapClassName 限定作用域 -->
<style>
@media (max-width: 640px) {
  .system-role-editor .ant-modal {
    max-width: 94vw;
  }
}
</style>

