<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import { computed, onMounted, reactive, ref } from 'vue';

import { Plus } from '@vben/icons';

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

import {
  deleteSettlementOrgan,
  getSettlementOrganPage,
  saveSettlementOrgan,
} from '#/api/oam/system';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'SysConfigSettlementOrgan' });

const loading = ref(false);
const saving = ref(false);
const rows = ref<SystemApi.SettlementOrganRow[]>([]);
const tableSize = ref<'middle' | 'small'>('middle');

const filters = reactive({
  name: '',
});

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
});

const BANK_NAMES = [
  '兴业银行',
  '建设银行',
  '交通银行',
  '平安银行',
  '浦发银行',
  '招商银行',
  '广东农村信用社',
];

const bankOptions = BANK_NAMES.map((value) => ({ label: value, value }));

const bankColumns = [
  { key: 'bankType', title: '银行名称', width: '42%' },
  { key: 'bankAccount', title: '银行账户' },
  { key: 'operation', title: '操作', width: 64 },
];

const modalOpen = ref(false);
const editingCode = ref('');
const formRef = ref();
const form = reactive({
  banks: [] as SystemApi.SettlementOrganBank[],
  code: '',
  name: '',
  number: undefined as number | undefined,
  submitter: '',
  taxpayerNum: '',
});

const formRules: Record<string, any> = {
  code: [{ message: '请输入组织编码', required: true, trigger: 'blur' }],
  name: [{ message: '请输入组织名称', required: true, trigger: 'blur' }],
  number: [{ message: '请输入编号', required: true, trigger: 'change' }],
};

let bankSeed = 0;

function nextBankId() {
  bankSeed += 1;
  return Date.now() + bankSeed;
}

function addBank() {
  form.banks.push({ bankAccount: '', bankType: '', id: nextBankId() });
}

function removeBank(id: number) {
  form.banks = form.banks.filter((item) => item.id !== id);
}

function rowBanks(row: any): SystemApi.SettlementOrganBank[] {
  if (Array.isArray(row.banks) && row.banks.length > 0) {
    return row.banks.map((bank: any, index: number) => ({
      bankAccount: String(bank.bankAccount ?? ''),
      bankType: String(bank.bankType ?? ''),
      id: Number(bank.id) || index + 1,
    }));
  }
  if (row.bankType || row.account) {
    return [
      {
        bankAccount: String(row.account ?? ''),
        bankType: String(row.bankType ?? ''),
        id: nextBankId(),
      },
    ];
  }
  return [];
}

const BASE_COLUMNS = [
  { align: 'left' as const, dataIndex: 'number', key: 'number', title: '编号', width: 80 },
  { dataIndex: 'code', key: 'code', title: '组织编码', width: 120 },
  { dataIndex: 'name', ellipsis: true, key: 'name', title: '组织名称', width: 250 },
  { dataIndex: 'submitter', key: 'submitter', title: '提交人', width: 110 },
  {
    dataIndex: 'taxpayerNum',
    key: 'taxpayerNum',
    title: '纳税人识别号',
    width: 210,
  },
  {
    dataIndex: 'energyCompanyName',
    ellipsis: true,
    key: 'energyCompanyName',
    title: '能源公司名称',
    width: 240,
  },
  { dataIndex: 'createrName', key: 'createrName', title: '创建人', width: 180 },
  { dataIndex: 'createdDate', key: 'createdDate', title: '创建时间', width: 150 },
  { key: 'operation', title: '操作', width: 140 },
];

const OPTIONAL_COLUMNS = [
  { key: 'number', label: '编号' },
  { key: 'code', label: '组织编码' },
  { key: 'name', label: '组织名称' },
  { key: 'submitter', label: '提交人' },
  { key: 'taxpayerNum', label: '纳税人识别号' },
  { key: 'energyCompanyName', label: '能源公司名称' },
  { key: 'createrName', label: '创建人' },
  { key: 'createdDate', label: '创建时间' },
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

function energyCompany(row: any) {
  return row.energyCompanyName || row.organParentName || row.name || '-';
}

function formatNumber(value?: number) {
  if (value === undefined || value === null) {
    return '-';
  }
  return String(value).padStart(2, '0');
}

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getSettlementOrganPage({
      current: pagination.current,
      name: filters.name.trim() || undefined,
      pageSize: pagination.pageSize,
    });
    rows.value = (body?.data ?? []).map((row) => ({
      ...row,
      energyCompanyName: row.energyCompanyName || row.organParentName,
    }));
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

function resetForm() {
  Object.assign(form, {
    banks: [],
    code: '',
    name: '',
    number: undefined,
    submitter: '',
    taxpayerNum: '',
  });
  formRef.value?.clearValidate?.();
}

async function handleCreate() {
  editingCode.value = '';
  resetForm();
  let nextNumber = pagination.total + 1;
  try {
    const body = await getSettlementOrganPage({ current: 1, pageSize: 1 });
    nextNumber = (body?.total ?? 0) + 1;
  } catch {
    nextNumber = pagination.total + 1;
  }
  form.number = nextNumber;
  modalOpen.value = true;
}

function handleEdit(row: any) {
  editingCode.value = row.code;
  Object.assign(form, {
    banks: rowBanks(row),
    code: row.code,
    name: row.name,
    number: row.number,
    submitter: row.submitter === '-' ? '' : row.submitter,
    taxpayerNum: row.taxpayerNum === '-' ? '' : row.taxpayerNum,
  });
  modalOpen.value = true;
}

async function handleModalOk() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    await saveSettlementOrgan({
      ...form,
      originalCode: editingCode.value || undefined,
    });
    message.success('保存成功');
    modalOpen.value = false;
    if (!editingCode.value) {
      pagination.current = 1;
    }
    await fetchRows();
  } catch {
    message.error('保存失败');
  } finally {
    saving.value = false;
  }
}

function handleDelete(row: any) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定要删除「${row.name}」吗？`,
    okText: '删除',
    okType: 'danger',
    title: '删除结算组织',
    async onOk() {
      await deleteSettlementOrgan(row.code);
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
  const header = OPTIONAL_COLUMNS.map((c) => c.label);
  const body = rows.value.map((row) => [
    formatNumber(row.number),
    row.code ?? '',
    row.name ?? '',
    row.submitter ?? '',
    row.taxpayerNum ?? '',
    energyCompany(row),
    row.createrName ?? '',
    row.createdDate ?? '',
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
  link.download = `结算组织-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
}

onMounted(fetchRows);
</script>

<template>
  <OamTablePageLayout title="结算组织">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <FormItem label="组织名称">
          <Input
            v-model:value="filters.name"
            allow-clear
            class="filter-input"
            placeholder="请输入组织名称"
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
        @column-setting="openColumnSetting"
        @export="exportCsv"
        @refresh="handleRefresh"
        @toggle-density="toggleDensity"
      >
        <Button type="primary" @click="handleCreate">新建结算组织</Button>
      </TableToolbar>
    </template>

      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :locale="tableLocale"
        :pagination="paginationConfig"
        :scroll="{ x: 1480 }"
        row-key="code"
        :size="tableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'number'">
            {{ formatNumber(record.number) }}
          </template>
          <template v-else-if="column.key === 'energyCompanyName'">
            {{ energyCompany(record) }}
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
      v-model:open="modalOpen"
      :confirm-loading="saving"
      :title="editingCode ? '编辑结算组织' : '新建结算组织'"
      cancel-text="取消"
      ok-text="确定"
      :width="720"
      @ok="handleModalOk"
    >
      <Form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <FormItem label="编号" name="number">
          <InputNumber
            v-model:value="form.number"
            class="w-full"
            :min="1"
            :precision="0"
            placeholder="请输入编号"
          />
        </FormItem>
        <div class="form-grid">
          <FormItem label="组织编码" name="code">
            <Input v-model:value="form.code" placeholder="请输入组织编码" />
          </FormItem>
          <FormItem label="组织名称" name="name">
            <Input v-model:value="form.name" placeholder="请输入组织名称" />
          </FormItem>
          <FormItem label="纳税人识别号" name="taxpayerNum">
            <Input v-model:value="form.taxpayerNum" placeholder="请输入纳税人识别号" />
          </FormItem>
          <FormItem label="提交人" name="submitter">
            <Input v-model:value="form.submitter" placeholder="请输入提交人" />
          </FormItem>
        </div>

        <div class="text-sm font-medium">银行信息</div>
        <Table
          :columns="bankColumns"
          :data-source="form.banks"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="false"
          class="mt-2"
          row-key="id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'bankType'">
              <Select
                v-model:value="record.bankType"
                class="w-full"
                :options="bankOptions"
                placeholder="请选择"
              />
            </template>
            <template v-else-if="column.key === 'bankAccount'">
              <Input v-model:value="record.bankAccount" placeholder="请输入" />
            </template>
            <template v-else-if="column.key === 'operation'">
              <a class="bank-remove" @click="removeBank(record.id)">删除</a>
            </template>
          </template>
        </Table>
        <Button block class="mt-3" type="dashed" @click="addBank">
          <template #icon>
            <Plus class="size-4" />
          </template>
          添加一行数据
        </Button>
      </Form>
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

.toolbar {
  display: flex;
  margin-top: 16px;
  margin-bottom: 16px;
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

.bank-remove {
  color: #f5222d;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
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

  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
