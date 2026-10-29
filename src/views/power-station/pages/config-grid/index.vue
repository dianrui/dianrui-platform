<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type { GridConnectionRow } from './api';

import { computed, nextTick, onMounted, reactive, ref } from 'vue';

import {
  Button,
  Checkbox,
  Form,
  Input,
  message,
  Modal,
  Select,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  createGridConnection,
  deleteGridConnection,
  fetchSellerName,
  fetchStationOptions,
  queryAllGridConnections,
  queryGridConnections,
  updateGridConnection,
} from './api';
import ListView from '../../components/list-view.vue';

defineOptions({ name: 'PowerStationConfigGrid' });

/** 登录机构：售电方名称取不到时退回的兜底值 */
const ORG_MAIN = '山西广粤新能源有限公司';

/** 列表状态：数据、总数、分页与筛选全部由接口驱动 */
const rows = ref<GridConnectionRow[]>([]);
const total = ref(0);
const loading = ref(false);
const saving = ref(false);
const pager = reactive({ current: 1, pageSize: 10 });
const query = reactive<{ siteUuid?: string }>({ siteUuid: undefined });

/** 电站下拉：来自电站分页接口 */
const stationOptions = ref<Array<{ label: string; value: string }>>([]);

/** 空文本统一显示为「-」，与源站一致 */
function dash(value: null | number | string | undefined) {
  if (value === undefined || value === null) return '-';
  const text = String(value).trim();
  return text === '' ? '-' : text;
}

function renderText(
  accessor: (row: GridConnectionRow) => null | number | string,
) {
  return ({ record }: any) => dash(accessor(record as GridConnectionRow));
}

const BASE_COLUMNS: TableColumnsType = [
  {
    customRender: renderText((row) => row.station),
    dataIndex: 'station',
    ellipsis: true,
    key: 'station',
    title: '电站名称',
    width: 130,
  },
  {
    customRender: renderText((row) => row.sellerName),
    dataIndex: 'sellerName',
    ellipsis: true,
    key: 'sellerName',
    title: '售电方名称',
    width: 150,
  },
  {
    customRender: renderText((row) => row.buyerName),
    dataIndex: 'buyerName',
    ellipsis: true,
    key: 'buyerName',
    title: '购电方名称',
    width: 150,
  },
  {
    customRender: renderText((row) => row.buyerCompanyCode),
    dataIndex: 'buyerCompanyCode',
    ellipsis: true,
    key: 'buyerCompanyCode',
    title: '购电方公司编码',
    width: 150,
  },
  {
    customRender: renderText((row) => row.buyerCompanyName),
    dataIndex: 'buyerCompanyName',
    ellipsis: true,
    key: 'buyerCompanyName',
    title: '购电方公司名称',
    width: 150,
  },
  {
    customRender: renderText((row) => row.plantCode),
    dataIndex: 'plantCode',
    ellipsis: true,
    key: 'plantCode',
    title: '电厂编号',
    width: 140,
  },
  {
    customRender: renderText((row) => row.meterNo),
    dataIndex: 'meterNo',
    ellipsis: true,
    key: 'meterNo',
    title: '用电户编号',
    width: 140,
  },
  {
    customRender: renderText((row) => row.taxRate),
    dataIndex: 'taxRate',
    ellipsis: true,
    key: 'taxRate',
    title: '税率',
    width: 90,
  },
];

/** 列设置里的可选列（操作列固定，不在列表内） */
const COLUMN_OPTIONS = [
  { key: 'station', label: '电站名称' },
  { key: 'sellerName', label: '售电方名称' },
  { key: 'buyerName', label: '购电方名称' },
  { key: 'buyerCompanyCode', label: '购电方公司编码' },
  { key: 'buyerCompanyName', label: '购电方公司名称' },
  { key: 'plantCode', label: '电厂编号' },
  { key: 'meterNo', label: '用电户编号' },
  { key: 'taxRate', label: '税率' },
] as const;

const DEFAULT_VISIBLE_KEYS = COLUMN_OPTIONS.map(
  (column) => column.key as string,
);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter((column) =>
    visibleKeys.value.includes(String(column.key)),
  ),
);

/** 表格最小宽度：所有数据列宽度 + 固定操作列（128） */
const scrollX = computed(
  () =>
    BASE_COLUMNS.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 128,
);

const filters = computed<FilterField[]>(() => [
  {
    key: 'station',
    label: '电站',
    options: stationOptions.value,
    placeholder: '请选择电站',
    type: 'select',
  },
]);

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { danger: true, key: 'delete', label: '删除' },
];

const config = computed<Omit<ListPageConfig, 'rows'>>(() => ({
  columns: columns.value,
  filters: filters.value,
  headerActions: [{ key: 'create', label: '新建购电方信息', type: 'primary' }],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  scrollX: scrollX.value,
  title: '购电方信息',
}));

/* -------------------------------- 数据加载 -------------------------------- */

async function fetchRows() {
  loading.value = true;
  try {
    const result = await queryGridConnections({
      current: pager.current,
      pageSize: pager.pageSize,
      siteUuid: query.siteUuid,
    });
    rows.value = result.items;
    total.value = result.total;
  } catch {
    // 请求失败时清空列表，错误提示由请求拦截器统一处理
    rows.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

async function fetchStations() {
  try {
    stationOptions.value = await fetchStationOptions();
  } catch {
    stationOptions.value = [];
  }
}

function handleSearch(values: Record<string, any>) {
  query.siteUuid = values.station ? String(values.station) : undefined;
  pager.current = 1;
  fetchRows();
}

function handlePageChange(page: number, size: number) {
  pager.current = page;
  pager.pageSize = size;
  fetchRows();
}

async function handleRefresh() {
  await fetchRows();
  message.success('刷新成功');
}

onMounted(async () => {
  await Promise.all([fetchRows(), fetchStations()]);
});

/* ------------------------------ 新建 / 编辑弹窗 ----------------------------- */

const editorOpen = ref(false);
const editingRow = ref<GridConnectionRow | null>(null);
const formRef = ref<FormInstance>();

const form = reactive({
  buyerCompanyCode: '',
  buyerCompanyName: '',
  buyerName: '',
  meterNo: '',
  plantCode: '',
  sellerName: '',
  station: undefined as string | undefined,
  taxRate: '',
});

const rules: Record<string, Rule[]> = {
  station: [{ message: '请选择电站', required: true, trigger: 'change' }],
  taxRate: [
    {
      message: '请输入税率数字，如 13',
      pattern: /^\d+(\.\d{1,2})?$/,
      trigger: 'blur',
    },
  ],
};

const editorTitle = computed(() =>
  editingRow.value ? '编辑购电方信息' : '新建购电方信息',
);

function resetForm() {
  form.buyerCompanyCode = '';
  form.buyerCompanyName = '';
  form.buyerName = '';
  form.meterNo = '';
  form.plantCode = '';
  form.sellerName = '';
  form.station = undefined;
  form.taxRate = '13';
}

async function openCreate() {
  editingRow.value = null;
  resetForm();
  editorOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

/** 选择电站后按源站规则预填售电方名称（登录机构） */
async function handleStationChange(value: unknown) {
  const siteUuid = value ? String(value) : '';
  if (!siteUuid) {
    return;
  }
  try {
    const name = await fetchSellerName(siteUuid);
    if (name) {
      form.sellerName = name;
    }
  } catch {
    // 预填失败不影响用户手动填写
  }
}

async function openEdit(row: GridConnectionRow) {
  editingRow.value = row;
  form.buyerCompanyCode = row.buyerCompanyCode;
  form.buyerCompanyName = row.buyerCompanyName;
  form.buyerName = row.buyerName;
  form.meterNo = row.meterNo;
  form.plantCode = row.plantCode;
  // 源站编辑时「售电方名称」会带出登录机构（列表里仍显示未配置的「-」）
  form.sellerName = row.sellerName;
  form.station = row.siteUuid || undefined;
  form.taxRate = row.taxRate;
  editorOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();

  if (!row.sellerName) {
    if (row.siteUuid) {
      try {
        const name = await fetchSellerName(row.siteUuid);
        form.sellerName = name || ORG_MAIN;
      } catch {
        form.sellerName = ORG_MAIN;
      }
    } else {
      form.sellerName = ORG_MAIN;
    }
  }
}

async function submitEditor() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const payload: Partial<GridConnectionRow> = {
    buyerCompanyCode: form.buyerCompanyCode.trim(),
    buyerCompanyName: form.buyerCompanyName.trim(),
    buyerName: form.buyerName.trim(),
    meterNo: form.meterNo.trim(),
    plantCode: form.plantCode.trim(),
    sellerName: form.sellerName.trim(),
    siteUuid: form.station ?? '',
    taxRate: form.taxRate.trim(),
  };

  saving.value = true;
  try {
    if (editingRow.value) {
      await updateGridConnection(editingRow.value.id, payload);
      message.success('购电方信息已保存');
    } else {
      await createGridConnection(payload);
      message.success('购电方信息已创建');
    }
  } catch {
    return;
  } finally {
    saving.value = false;
  }

  editorOpen.value = false;
  await fetchRows();
}

/* -------------------------------- 行操作/删除 ------------------------------- */

function removeRow(row: GridConnectionRow) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定删除「${row.station}」的购电方信息吗？删除后不可恢复。`,
    okText: '确定',
    okType: 'danger',
    async onOk() {
      await deleteGridConnection(row.id);
      if (rows.value.length === 1 && pager.current > 1) {
        pager.current -= 1;
      }
      message.success(`已删除「${row.station}」的购电方信息`);
      await fetchRows();
    },
    title: '删除确认',
  });
}

function handleRowAction(key: string, row: GridConnectionRow) {
  if (key === 'edit') {
    openEdit(row);
    return;
  }

  if (key === 'delete') {
    removeRow(row);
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

async function exportCsv() {
  const visibleColumns = COLUMN_OPTIONS.filter((column) =>
    visibleKeys.value.includes(column.key),
  );

  let exported = rows.value;
  try {
    const result = await queryAllGridConnections(query.siteUuid);
    exported = result.items;
  } catch {
    // 导出接口失败时退回当前页数据
  }

  const body = exported.map((row) =>
    visibleColumns.map((column) =>
      dash(row[column.key as keyof GridConnectionRow] as any),
    ),
  );

  const csv = [visibleColumns.map((column) => column.label), ...body]
    .map((cells) =>
      cells
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    )
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `购电方信息-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${exported.length} 条购电方信息`);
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
}</script>

<template>
  <div class="config-grid-page">
    <ListView
      :config="config"
      :loading="loading"
      :rows="rows"
      :total="total"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @page-change="handlePageChange"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
      @search="handleSearch"
    />

    <Modal
      v-model:open="editorOpen"
      :confirm-loading="saving"
      :mask-closable="false"
      :title="editorTitle"
      :width="'min(640px, 94vw)'"
      cancel-text="取消"
      destroy-on-close
      ok-text="确定"
      wrap-class-name="config-grid-editor"
      @ok="submitEditor"
    >
      <Form
        ref="formRef"
        :label-col="{ style: { width: '120px' } }"
        :model="form"
        :required-mark="false"
        :rules="rules"
        :wrapper-col="{ style: { flex: 1 } }"
        class="pt-2"
        layout="horizontal"
      >
        <Form.Item label="电站" name="station" :rules="rules.station">
          <Select
            v-model:value="form.station"
            :options="stationOptions"
            option-filter-prop="label"
            placeholder="请选择电站"
            show-search
            @change="handleStationChange"
          />
        </Form.Item>

        <Form.Item label="售电方名称" name="sellerName">
          <Input
            v-model:value="form.sellerName"
            :maxlength="60"
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="购电方名称" name="buyerName">
          <Input
            v-model:value="form.buyerName"
            :maxlength="60"
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="购电方公司编码" name="buyerCompanyCode">
          <Input
            v-model:value="form.buyerCompanyCode"
            :maxlength="40"
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="购电方公司名称" name="buyerCompanyName">
          <Input
            v-model:value="form.buyerCompanyName"
            :maxlength="60"
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="电厂编号" name="plantCode">
          <Input
            v-model:value="form.plantCode"
            :maxlength="40"
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="用电户编号" name="meterNo">
          <Input
            v-model:value="form.meterNo"
            :maxlength="40"
            placeholder="请输入"
          />
        </Form.Item>

        <Form.Item label="税率" name="taxRate" :rules="rules.taxRate">
          <Input
            v-model:value="form.taxRate"
            :maxlength="6"
            inputmode="decimal"
            placeholder="请输入"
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
.config-grid-page {
  min-width: 0;
}

/* 源站表头为浅蓝渐变、表头单元格用白色分隔线，表体只有横向分隔线 */
.config-grid-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th) {
  background: linear-gradient(180deg, #d7e9ff 0%, #e0eeff 100%);
  border-inline-end: 1px solid #fff;
  color: #1f1f1f;
  font-weight: 500;
  padding: 13px 16px;
}

.config-grid-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:first-child) {
  border-start-start-radius: 8px;
}

.config-grid-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:last-child) {
  border-start-end-radius: 8px;
}

.config-grid-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
  border-bottom: 1px solid #f0f0f0;
  padding: 12px 16px;
}

/* 固定操作列需要不透明背景，避免横向滚动时透出内容 */
.config-grid-page :deep(.ant-table-cell-fix-right) {
  background: hsl(var(--card));
}

.config-grid-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.config-grid-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

.config-grid-page :deep(.ant-form-item-label > label) {
  color: hsl(var(--foreground));
}

.config-grid-page :deep(.ant-form-item-control) {
  min-width: 0;
}

@media (max-width: 640px) {
  .config-grid-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .config-grid-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>

<!-- 弹窗通过 teleport 渲染到 body，scoped 样式命中不到，改用 wrapClassName 限定作用域 -->
<style>
/* 弹窗内容较长时（窄屏 8 行表单）限制高度，保证「取消 / 确定」始终可见 */
.config-grid-editor .ant-modal-body {
  max-height: calc(100vh - 220px);
  overflow-y: auto;
}

@media (max-width: 640px) {
  .config-grid-editor .ant-form-item-row {
    flex-wrap: wrap;
  }

  .config-grid-editor .ant-form-item .ant-form-item-label {
    flex: 0 0 100% !important;
    width: auto !important;
    max-width: 100%;
    padding-bottom: 6px;
    text-align: start;
  }

  .config-grid-editor .ant-form-item .ant-form-item-control {
    flex: 0 0 100% !important;
    max-width: 100%;
  }
}
</style>


