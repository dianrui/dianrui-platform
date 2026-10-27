<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { TableColumnsType } from 'ant-design-vue';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, nextTick, reactive, ref } from 'vue';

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

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationConfigGrid' });

interface GridConnectionRow {
  /** 购电方公司编码 */
  buyerCompanyCode: string;
  /** 购电方公司名称 */
  buyerCompanyName: string;
  /** 购电方名称 */
  buyerName: string;
  id: number;
  /** 用电户编号 */
  meterNo: string;
  /** 电厂编号 */
  plantCode: string;
  /** 售电方名称 */
  sellerName: string;
  /** 电站名称 */
  station: string;
  /** 税率（%），源站为纯文本输入 */
  taxRate: string;
}

/** 登录机构：源站编辑弹层会以它预填空的「售电方名称」 */
const ORG_MAIN = '山西广粤新能源有限公司';

/** 电站下拉：取自源站电站下拉首屏的真实电站（虚拟列表 10 条）+ 列表中的清众数谷 */
const STATIONS = [
  '山西和利科技印务有限责任公司',
  '清众数谷',
  '洪洞新丽都装饰城光伏电站(一期)',
  '临汾锦悦城光伏电站（2号楼）',
  '临汾锦悦城光伏电站',
  '临汾锦悦城光伏电站(7号楼)',
  '洪洞新丽都(1期)增容60kW',
  '临汾锦悦城1号楼屋顶',
  '洪洞新丽都电站一期1-1',
  '洪洞新丽都电站一期2-1',
  '洪洞新丽都电站一期3-1',
] as const;

/**
 * 源站账号内共 2 条购电方信息，除电站名称与税率（13）外均未配置，
 * 表格中显示为「-」；本地按截图逐条还原。
 */
const SEED_ROWS: GridConnectionRow[] = [
  {
    buyerCompanyCode: '',
    buyerCompanyName: '',
    buyerName: '',
    id: 1,
    meterNo: '',
    plantCode: '',
    sellerName: '',
    station: '清众数谷',
    taxRate: '13',
  },
  {
    buyerCompanyCode: '',
    buyerCompanyName: '',
    buyerName: '',
    id: 2,
    meterNo: '',
    plantCode: '',
    sellerName: '',
    station: '山西和利科技印务有限责任公司',
    taxRate: '13',
  },
];

const rows = ref<GridConnectionRow[]>(SEED_ROWS.map((row) => ({ ...row })));

/** 空文本统一显示为「-」，与源站一致 */
function dash(value: null | number | string | undefined) {
  if (value === undefined || value === null) return '-';
  const text = String(value).trim();
  return text === '' ? '-' : text;
}

function renderText(accessor: (row: GridConnectionRow) => null | number | string) {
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

const DEFAULT_VISIBLE_KEYS = COLUMN_OPTIONS.map((column) => column.key as string);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter((column) => visibleKeys.value.includes(String(column.key))),
);

/** 表格最小宽度：所有数据列宽度 + 固定操作列（128） */
const scrollX = computed(
  () =>
    BASE_COLUMNS.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 128,
);

const stationOptions = STATIONS.map((value) => ({ label: value, value }));

const filters: FilterField[] = [
  {
    key: 'station',
    label: '电站',
    options: stationOptions,
    placeholder: '请选择电站',
    type: 'select',
  },
];

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { danger: true, key: 'delete', label: '删除' },
];

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  headerActions: [{ key: 'create', label: '新建购电方信息', type: 'primary' }],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  title: '购电方信息',
}));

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

async function openEdit(row: GridConnectionRow) {
  editingRow.value = row;
  form.buyerCompanyCode = row.buyerCompanyCode;
  form.buyerCompanyName = row.buyerCompanyName;
  form.buyerName = row.buyerName;
  form.meterNo = row.meterNo;
  form.plantCode = row.plantCode;
  // 源站编辑时「售电方名称」会带出登录机构（列表里仍显示未配置的「-」）
  form.sellerName = row.sellerName || ORG_MAIN;
  form.station = row.station;
  form.taxRate = row.taxRate;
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

  const payload = {
    buyerCompanyCode: form.buyerCompanyCode.trim(),
    buyerCompanyName: form.buyerCompanyName.trim(),
    buyerName: form.buyerName.trim(),
    meterNo: form.meterNo.trim(),
    plantCode: form.plantCode.trim(),
    sellerName: form.sellerName.trim(),
    station: form.station ?? '',
    taxRate: form.taxRate.trim(),
  };

  if (editingRow.value) {
    Object.assign(editingRow.value, payload);
    message.success('购电方信息已保存');
  } else {
    const nextId =
      rows.value.reduce((max, row) => Math.max(max, row.id), 0) + 1;
    rows.value.push({ id: nextId, ...payload });
    message.success('购电方信息已创建');
  }

  editorOpen.value = false;
}

/* -------------------------------- 行操作/删除 ------------------------------- */

function removeRow(row: GridConnectionRow) {
  rows.value = rows.value.filter((item) => item.id !== row.id);
  message.success(`已删除「${row.station}」的购电方信息`);
}

function handleRowAction(key: string, row: GridConnectionRow) {
  if (key === 'edit') {
    openEdit(row);
    return;
  }

  if (key === 'delete') {
    Modal.confirm({
      cancelText: '取消',
      content: `确定删除「${row.station}」的购电方信息吗？删除后不可恢复。`,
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
    visibleColumns.map((column) => dash(row[column.key as keyof GridConnectionRow])),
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
  message.success(`已导出 ${rows.value.length} 条购电方信息`);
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

function handleRefresh() {
  rows.value = SEED_ROWS.map((row) => ({ ...row }));
  message.success('刷新成功');
}
</script>

<template>
  <div class="config-grid-page">
    <ListPageView
      :config="config"
      @action="handleHeaderAction"
      @icon-action="handleIconAction"
      @refresh="handleRefresh"
      @row-action="handleRowAction"
    />

    <Modal
      v-model:open="editorOpen"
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
