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
  Select,
  Table,
} from 'ant-design-vue';

import { getPowerstationList } from '#/api/oam/powerstation/device';
import {
  deleteAccount,
  getAccountDetail,
  getAccountPage,
  getRolePage,
  getSettlementOrganPage,
  resetAccountPassword,
  saveAccount,
} from '#/api/oam/system';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'SystemAccount' });

const loading = ref(false);
const rows = ref<SystemApi.AccountRow[]>([]);
const tableSize = ref<'middle' | 'small'>('middle');
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const companyOptions = ref<Array<{ label: string; value: string }>>([]);
const roleOptions = ref<Array<{ label: string; value: string }>>([]);

const editOpen = ref(false);
const editSaving = ref(false);
const editingId = ref('');
const accountFormRef = ref();
const accountForm = reactive<SystemApi.AccountPayload>({
  fullName: '',
  phone: '',
  roleName: undefined,
  siteUuid: undefined,
  state: '0',
  tenantName: undefined,
  username: '',
  validityPeriod: '长期有效',
});

const accountRules: Record<string, any> = {
  fullName: [{ message: '请输入用户名称', required: true, trigger: 'blur' }],
  phone: [
    { message: '请输入手机号码', required: true, trigger: 'blur' },
    {
      message: '请输入正确的手机号码',
      pattern: /^1\d{10}$/,
      trigger: 'blur',
    },
  ],
  roleName: [{ message: '请选择所属角色', required: true, trigger: 'change' }],
  state: [{ message: '请选择状态', required: true, trigger: 'change' }],
  username: [{ message: '请输入登陆账号', required: true, trigger: 'blur' }],
};

const filters = reactive<{
  fullName: string;
  phone: string;
  siteUuid?: string;
  state?: string;
}>({
  fullName: '',
  phone: '',
  siteUuid: undefined,
  state: undefined,
});

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
});

const stateOptions = [
  { label: '正常', value: '0' },
  { label: '停用', value: '1' },
];

const BASE_COLUMNS = [
  {
    dataIndex: 'tenantName',
    ellipsis: true,
    key: 'tenantName',
    title: '能源公司',
    width: 260,
  },
  { dataIndex: 'fullName', key: 'fullName', title: '用户名称', width: 170 },
  { dataIndex: 'username', key: 'username', title: '登陆账号', width: 170 },
  { dataIndex: 'phone', key: 'phone', title: '手机号码', width: 160 },
  { dataIndex: 'roleName', key: 'roleName', title: '所属角色', width: 150 },
  { dataIndex: 'state', key: 'state', title: '状态', width: 90 },
  {
    dataIndex: 'validityPeriod',
    key: 'validityPeriod',
    title: '账号有效期',
    width: 140,
  },
  { key: 'operation', title: '操作', width: 210 },
];

const OPTIONAL_COLUMNS = [
  { key: 'tenantName', label: '能源公司' },
  { key: 'fullName', label: '用户名称' },
  { key: 'username', label: '登陆账号' },
  { key: 'phone', label: '手机号码' },
  { key: 'roleName', label: '所属角色' },
  { key: 'state', label: '状态' },
  { key: 'validityPeriod', label: '账号有效期' },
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

function stateText(state?: string) {
  if (state === '0') {
    return '正常';
  }
  if (state === '1') {
    return '停用';
  }
  return '-';
}

async function fetchRows() {
  loading.value = true;
  try {
    const body = await getAccountPage({
      current: pagination.current,
      fullName: filters.fullName.trim() || undefined,
      pageSize: pagination.pageSize,
      phone: filters.phone.trim() || undefined,
      siteUuid: filters.siteUuid,
      state: filters.state,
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
  filters.fullName = '';
  filters.phone = '';
  filters.siteUuid = undefined;
  filters.state = undefined;
  pagination.current = 1;
  fetchRows();
}

async function loadEditOptions() {
  const [organs, roles] = await Promise.allSettled([
    getSettlementOrganPage({ current: 1, pageSize: 100 }),
    getRolePage({ current: 1, pageSize: 100 }),
  ]);
  if (organs.status === 'fulfilled') {
    companyOptions.value = (organs.value?.data ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  }
  if (roles.status === 'fulfilled') {
    roleOptions.value = (roles.value?.data ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  }
}

async function handleCreate() {
  editingId.value = '';
  Object.assign(accountForm, {
    fullName: '',
    phone: '',
    roleName: undefined,
    siteUuid: undefined,
    state: '0',
    tenantName: undefined,
    username: '',
    validityPeriod: '长期有效',
  });
  await loadEditOptions();
  editOpen.value = true;
}

async function handleEdit(row: any) {
  editingId.value = row.id;
  try {
    await loadEditOptions();
    const detail = await getAccountDetail(row.id);
    Object.assign(accountForm, {
      fullName: detail?.fullName ?? row.fullName,
      phone: detail?.phone ?? row.phone,
      roleName: detail?.roleName ?? row.roleName,
      siteUuid: detail?.siteUuid ?? row.siteUuid,
      state: detail?.state ?? row.state ?? '0',
      tenantName: detail?.tenantName ?? row.tenantName,
      username: detail?.username ?? row.username,
      validityPeriod: detail?.validityPeriod || '长期有效',
    });
    editOpen.value = true;
  } catch {
    message.error('账号数据加载失败');
  }
}

async function handleSaveAccount() {
  try {
    await accountFormRef.value?.validate();
  } catch {
    return;
  }
  const payload: SystemApi.AccountPayload = { ...accountForm };
  if (editingId.value) {
    payload.id = editingId.value;
  }
  editSaving.value = true;
  try {
    await saveAccount(payload);
    message.success('保存成功');
    editOpen.value = false;
    await fetchRows();
  } catch {
    message.error('保存失败');
  } finally {
    editSaving.value = false;
  }
}

function handleResetPassword(row: any) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定要重置「${row.fullName || row.username}」的登录密码吗？`,
    okText: '重置',
    title: '重置密码',
    async onOk() {
      await resetAccountPassword(row.id);
      message.success('密码重置成功');
    },
  });
}

function handleDelete(row: any) {
  Modal.confirm({
    cancelText: '取消',
    content: `确定要删除账号「${row.fullName || row.username}」吗？`,
    okText: '删除',
    okType: 'danger',
    title: '删除账号',
    async onOk() {
      await deleteAccount(row.id);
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
    row.tenantName ?? '',
    row.fullName ?? '',
    row.username ?? '',
    row.phone ?? '',
    row.roleName ?? '',
    stateText(row.state),
    row.validityPeriod ?? '',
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
  link.download = `账号管理-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${rows.value.length} 条数据`);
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

onMounted(async () => {
  await loadStations();
  await fetchRows();
});
</script>

<template>
  <OamTablePageLayout title="账号管理">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <FormItem label="用户名称">
          <Input
            v-model:value="filters.fullName"
            allow-clear
            class="filter-input"
            placeholder="请输入用户名称"
            @press-enter="handleSearch"
          />
        </FormItem>
        <FormItem label="手机号码">
          <Input
            v-model:value="filters.phone"
            allow-clear
            class="filter-input"
            placeholder="请输入手机号码"
            @press-enter="handleSearch"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="filters.state"
            allow-clear
            class="filter-input"
            :options="stateOptions"
            placeholder="请选择"
          />
        </FormItem>
        <FormItem label="电站">
          <Select
            v-model:value="filters.siteUuid"
            allow-clear
            class="filter-input filter-input--station"
            :options="stationOptions"
            placeholder="请选择"
            show-search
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
        <Button type="primary" @click="handleCreate">新建账号</Button>
      </TableToolbar>
    </template>

      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :locale="tableLocale"
        :pagination="paginationConfig"
        :scroll="{ x: 1350 }"
        row-key="id"
        :size="tableSize"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'state'">
            <span
              :class="[
                'state-text',
                record.state === '0' ? 'state-normal' : '',
                record.state === '1' ? 'state-disabled' : '',
              ]"
            >
              {{ stateText(record.state) }}
            </span>
          </template>
          <template v-else-if="column.key === 'validityPeriod'">
            {{ record.validityPeriod || '-' }}
          </template>
          <template v-else-if="column.key === 'operation'">
            <div class="action-links">
              <a @click="handleEdit(record)">编辑</a>
              <a @click="handleResetPassword(record)">重置密码</a>
              <a class="danger" @click="handleDelete(record)">删除</a>
            </div>
          </template>
        </template>
      </Table>

      <Modal
        v-model:open="editOpen"
        :confirm-loading="editSaving"
        :title="editingId ? '编辑账号' : '新建账号'"
        width="760px"
        @ok="handleSaveAccount"
      >
        <Form
          ref="accountFormRef"
          :model="accountForm"
          :rules="accountRules"
          layout="vertical"
        >
          <div class="account-form-grid">
            <FormItem label="能源公司" name="tenantName">
              <Select
                v-model:value="accountForm.tenantName"
                allow-clear
                :options="companyOptions"
                placeholder="请选择能源公司"
                show-search
              />
            </FormItem>
            <FormItem label="用户名称" name="fullName">
              <Input
                v-model:value="accountForm.fullName"
                placeholder="请输入用户名称"
              />
            </FormItem>
            <FormItem label="登陆账号" name="username">
              <Input
                v-model:value="accountForm.username"
                :disabled="!!editingId"
                placeholder="请输入登陆账号"
              />
            </FormItem>
            <FormItem label="手机号码" name="phone">
              <Input
                v-model:value="accountForm.phone"
                :maxlength="11"
                placeholder="请输入手机号码"
              />
            </FormItem>
            <FormItem label="所属角色" name="roleName">
              <Select
                v-model:value="accountForm.roleName"
                allow-clear
                :options="roleOptions"
                placeholder="请选择所属角色"
              />
            </FormItem>
            <FormItem label="电站" name="siteUuid">
              <Select
                v-model:value="accountForm.siteUuid"
                allow-clear
                :options="stationOptions"
                placeholder="请选择电站"
                show-search
              />
            </FormItem>
            <FormItem label="状态" name="state">
              <Select
                v-model:value="accountForm.state"
                :options="stateOptions"
                placeholder="请选择状态"
              />
            </FormItem>
            <FormItem label="账号有效期" name="validityPeriod">
              <Input
                v-model:value="accountForm.validityPeriod"
                placeholder="如：长期有效"
              />
            </FormItem>
          </div>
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
.account-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}

@media (max-width: 640px) {
  .account-form-grid {
    grid-template-columns: 1fr;
  }
}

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
  width: 160px;
}

.filter-input--station {
  width: 190px;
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

.state-text {
  color: rgba(0, 0, 0, 0.65);
}

.state-normal {
  color: #52c41a;
}

.state-disabled {
  color: #ff4d4f;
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

@media (max-width: 900px) {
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

  .filter-input,
  .filter-input--station {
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

@media (max-width: 640px) {
  .system-page {
    padding: 16px;
  }
}
</style>
