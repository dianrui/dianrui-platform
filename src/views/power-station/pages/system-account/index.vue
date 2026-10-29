<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';
import type { AccountQuery, AccountRow, RoleOption, SiteOption } from './api';

import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';

import { useUserStore } from '@vben/stores';

import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  message,
  Modal,
  Radio,
  Result,
  Select,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import ServerListPage from '../../components/server-list-page.vue';
import {
  checkLoginAvailable,
  createAccount,
  deleteAccount,
  getAccountDetail,
  queryAccountRoles,
  queryAccountSites,
  queryAccounts,
  resetAccountPassword,
  updateAccount,
} from './api';

defineOptions({ name: 'PowerStationSystemAccount' });

const userStore = useUserStore();

/** 当前页账号（服务端分页，按页签角色 + 查询条件请求） */
const rows = ref<AccountRow[]>([]);
/** 角色页签：来自 accountManager/selectAllRole，顺序与源站一致 */
const roles = ref<RoleOption[]>([]);
/** 电站下拉：来自 accountManager/selectAllSite */
const sites = ref<SiteOption[]>([]);
/** 当前页签（角色名），切换时重新请求该角色下的账号 */
const activeTab = ref('');
/** 能源公司：取接口返回的 tenantName，兜底当前登录用户所属机构 */
const tenantName = ref(userStore.userInfo?.desc ?? '');

const loading = ref(false);
const filters = reactive<Record<string, any>>({});
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

/** 空值统一显示为「-」，与源站一致 */
function dash(value: null | number | string | undefined) {
  if (value === undefined || value === null) return '-';
  const text = String(value).trim();
  return text === '' ? '-' : text;
}

const BASE_COLUMNS: TableColumnsType = [
  {
    dataIndex: 'company',
    ellipsis: true,
    key: 'company',
    title: '能源公司',
    width: 220,
  },
  {
    dataIndex: 'name',
    ellipsis: true,
    key: 'name',
    title: '用户名称',
    width: 200,
  },
  {
    dataIndex: 'login',
    key: 'login',
    title: '登陆账号',
    width: 150,
  },
  {
    dataIndex: 'phone',
    key: 'phone',
    title: '手机号码',
    width: 140,
  },
  {
    dataIndex: 'role',
    key: 'role',
    title: '所属角色',
    width: 140,
  },
  {
    customRender: ({ text }: any) => dash(text),
    dataIndex: 'state',
    key: 'state',
    title: '状态',
    width: 100,
  },
  {
    customRender: ({ text }: any) => dash(text),
    dataIndex: 'validity',
    key: 'validity',
    title: '账号有效期',
    width: 160,
  },
];

/** 列设置里的可选列（操作列为固定列，不在列表内） */
const COLUMN_OPTIONS = [
  { key: 'company', label: '能源公司' },
  { key: 'name', label: '用户名称' },
  { key: 'login', label: '登陆账号' },
  { key: 'phone', label: '手机号码' },
  { key: 'role', label: '所属角色' },
  { key: 'state', label: '状态' },
  { key: 'validity', label: '账号有效期' },
] as const;

const DEFAULT_VISIBLE_KEYS = COLUMN_OPTIONS.map((column) => column.key as string);

const visibleKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);
const columnSettingOpen = ref(false);
const draftKeys = ref<string[]>([...DEFAULT_VISIBLE_KEYS]);

const columns = computed<TableColumnsType>(() =>
  BASE_COLUMNS.filter((column) => visibleKeys.value.includes(String(column.key))),
);

/** 表格最小宽度：数据列宽度之和 + 固定操作列（3 个行操作 = 192） */
const scrollX = computed(
  () =>
    columns.value.reduce(
      (total, column) => total + (Number((column as any).width) || 100),
      0,
    ) + 192,
);

/** 筛选「电站」下拉：真实电站名称（表格不展示电站列，仅用于筛选） */
const stationFilterOptions = computed(() =>
  sites.value.map((site) => ({ label: site.siteName, value: site.siteName })),
);

/** 新建/编辑弹窗的「所属电站」下拉：值为 siteUuid */
const stationSelectOptions = computed(() =>
  sites.value.map((site) => ({ label: site.siteName, value: site.siteUuid })),
);

const filtersFields = computed<FilterField[]>(() => [
  {
    fieldName: 'name',
    key: 'name',
    label: '用户名称',
    placeholder: '请输入',
    type: 'input',
  },
  {
    fieldName: 'phone',
    key: 'phone',
    label: '手机号码',
    placeholder: '请输入',
    type: 'input',
  },
  {
    fieldName: 'stateValue',
    key: 'status',
    label: '状态',
    options: [
      { label: '启用', value: '启用' },
      { label: '停用', value: '停用' },
    ],
    placeholder: '请选择',
    type: 'select',
  },
  {
    fieldName: 'station',
    key: 'station',
    label: '电站',
    options: stationFilterOptions.value,
    placeholder: '请选择',
    type: 'select',
  },
]);

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { key: 'reset-password', label: '重置密码' },
  { danger: true, key: 'delete', label: '删除' },
];

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters: filtersFields.value,
  headerActions: [{ key: 'create', label: '新建账号', type: 'primary' }],
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  tabs: roles.value.map((role) => ({
    field: 'role',
    label: role.name,
    value: role.name,
  })),
  title: '账号管理',
}));

/* ------------------------------ 新建 / 编辑弹窗 ----------------------------- */

interface AccountForm {
  company: string;
  login: string;
  longTerm: boolean;
  name: string;
  phone: string;
  range: [Dayjs, Dayjs] | undefined;
  role: string | undefined;
  state: '停用' | '启用';
  station: string | undefined;
}

const editorOpen = ref(false);
const editingRow = ref<AccountRow | null>(null);
/** 编辑时 dataEcho 返回的完整数据，保存时用于保留页面未展示字段 */
const editingDetail = ref<any>({});
const formRef = ref<FormInstance>();

const form = reactive<AccountForm>({
  company: '',
  login: '',
  longTerm: true,
  name: '',
  phone: '',
  range: undefined,
  role: undefined,
  state: '启用',
  station: undefined,
});

const roleOptions = computed(() =>
  roles.value.map((role) => ({ label: role.name, value: role.name })),
);

const validityRule: Rule = {
  validator: () => {
    if (form.longTerm) return Promise.resolve();
    const [start, end] = form.range ?? [];
    if (start && end) return Promise.resolve();
    return Promise.reject(new Error('请选择账号有效期'));
  },
};

const nameRule: Rule = {
  message: '请输入用户名称',
  required: true,
  trigger: 'blur',
};

const loginRule: Rule = {
  message: '请输入登陆账号',
  required: true,
  trigger: 'blur',
};

const phoneRule: Rule = {
  message: '请输入正确的手机号码',
  pattern: /^1[3-9]\d{9}$/,
  required: true,
  trigger: 'blur',
};

const roleRule: Rule = {
  message: '请选择所属角色',
  required: true,
  trigger: 'change',
};

const editorTitle = computed(() =>
  editingRow.value ? '编辑账号' : '新建账号',
);

function resetForm() {
  form.company = tenantName.value || '-';
  form.login = '';
  form.longTerm = true;
  form.name = '';
  form.phone = '';
  form.range = undefined;
  // 默认角色与当前页签一致，新建后可在当前页签直接看到结果
  form.role = activeTab.value || roles.value[0]?.name;
  form.state = '启用';
  form.station = undefined;
}

/** 接口里的有效期是单个日期，页面用区间控件承载，编辑时两端取同一天 */
function parseValidity(validity: string): [Dayjs, Dayjs] | undefined {
  const text = validity.trim();
  if (!text || text === '长期有效' || text === '-') return undefined;
  const date = dayjs(text);
  if (!date.isValid()) return undefined;
  return [date, date];
}

async function openCreate() {
  editingRow.value = null;
  editingDetail.value = {};
  resetForm();
  editorOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function openEdit(row: AccountRow) {
  editingRow.value = row;

  let detail: any = row.echo ?? {};
  try {
    detail = await getAccountDetail(row.id);
  } catch {
    // 详情失败时退回列表行（错误提示由请求拦截器统一处理）
  }
  if (!detail || typeof detail !== 'object') detail = {};
  editingDetail.value = detail;

  const roleIds: string[] = Array.isArray(detail.roleIds)
    ? detail.roleIds.map(String)
    : [];
  const siteUuids: string[] = Array.isArray(detail.siteUuids)
    ? detail.siteUuids.map(String)
    : [];

  form.company = row.company || '-';
  form.login = row.login;
  form.longTerm = row.longTerm;
  form.name = row.name;
  form.phone = row.phone;
  form.range = row.longTerm ? undefined : parseValidity(row.validity);
  form.role =
    row.role || roles.value.find((role) => roleIds.includes(role.id))?.name;
  form.state = row.stateValue;
  form.station = siteUuids[0];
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

  const login = form.login.trim();
  const editing = editingRow.value;
  const detail = editingDetail.value ?? {};
  const roleName = form.role ?? '';
  const roleId = roles.value.find((role) => role.name === roleName)?.id ?? '';

  if (!editing) {
    try {
      const available = await checkLoginAvailable(login);
      if (!available) {
        message.error(`登陆账号「${login}」已存在，请更换`);
        return;
      }
    } catch {
      // 重复校验失败不阻断提交，是否重复最终由后端判定
    }
  }

  // 页面只支持单角色/单主电站：仅在用户改动时收敛，避免覆盖账号已有的其他角色/电站
  const currentRoleIds: string[] = Array.isArray(detail.roleIds)
    ? detail.roleIds.map(String)
    : [];
  const roleIds = currentRoleIds.includes(roleId)
    ? currentRoleIds
    : roleId
      ? [roleId]
      : [];

  const station = form.station ?? '';
  const currentSiteUuids: string[] = Array.isArray(detail.siteUuids)
    ? detail.siteUuids.map(String)
    : [];
  const siteUuids = currentSiteUuids.includes(station)
    ? currentSiteUuids
    : station
      ? [station]
      : [];

  const validityDate =
    !form.longTerm && form.range?.[1]
      ? form.range[1].format('YYYY-MM-DD')
      : '';

  const input = {
    areaList: Array.isArray(detail.areaList) ? detail.areaList : [],
    echo: detail,
    id: editing?.id,
    login,
    longTerm: form.longTerm,
    name: form.name.trim(),
    phone: form.phone.trim(),
    roleIds,
    siteUuidBlocklist: Array.isArray(detail.siteUuidBlocklist)
      ? detail.siteUuidBlocklist
      : [],
    siteUuids,
    state: form.state,
    validityDate,
  };

  if (editing) {
    try {
      await updateAccount({ ...input, id: editing.id });
    } catch {
      // 错误提示由请求拦截器统一处理
      return;
    }
    message.success('账号已保存');
  } else {
    try {
      await createAccount(input);
    } catch {
      // 错误提示由请求拦截器统一处理
      return;
    }
    message.success(`账号「${input.name}」已创建，所属角色：${roleName}`);
  }

  editorOpen.value = false;

  if (!editing && roleName && roleName !== activeTab.value) {
    // 切到新账号所属角色页签，watch 会自动重新拉取
    activeTab.value = roleName;
    return;
  }
  page.value = 1;
  await fetchRows();
}

/* -------------------------------- 重置密码 -------------------------------- */

const resetOpen = ref(false);
const resetTarget = ref<AccountRow | null>(null);
const resetResultOpen = ref(false);
const resetting = ref(false);
const newPassword = ref('');

function openResetPassword(row: AccountRow) {
  resetTarget.value = row;
  resetOpen.value = true;
}

async function confirmResetPassword() {
  const target = resetTarget.value;
  if (!target) return;

  resetting.value = true;
  try {
    const password = await resetAccountPassword(target.id);
    newPassword.value = password || '-';
    resetOpen.value = false;
    resetResultOpen.value = true;
    if (!password) {
      message.warning('密码已重置，但接口未返回新密码，请向用户提供初始密码');
    }
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    resetting.value = false;
  }
}

async function copyPassword() {
  try {
    await navigator.clipboard.writeText(newPassword.value);
    message.success('新密码已复制');
  } catch {
    message.warning('当前环境不支持自动复制，请手动选择密码复制');
  }
}

/* -------------------------------- 行操作/删除 ------------------------------- */

async function removeRow(row: AccountRow) {
  try {
    await deleteAccount(row.id);
  } catch {
    // 错误提示由请求拦截器统一处理
    return;
  }
  message.success(`已删除账号「${row.name || row.login}」`);
  if (rows.value.length === 1 && page.value > 1) {
    page.value -= 1;
  }
  await fetchRows();
}

function handleRowAction(key: string, row: AccountRow) {
  if (key === 'edit') {
    openEdit(row);
    return;
  }

  if (key === 'reset-password') {
    openResetPassword(row);
    return;
  }

  if (key === 'delete') {
    Modal.confirm({
      cancelText: '取消',
      content: `确定删除账号「${row.name || row.login}」吗？删除后该账号将无法登录。`,
      okText: '删除',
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

/* -------------------------------- 列设置/刷新 ------------------------------- */

function handleIconAction(key: string) {
  if (key === 'settings') {
    draftKeys.value = [...visibleKeys.value];
    columnSettingOpen.value = true;
  }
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

function resetColumnSetting() {
  draftKeys.value = [...DEFAULT_VISIBLE_KEYS];
}

/* --------------------------------- 数据请求 -------------------------------- */

/** 把页面筛选条件翻译成接口参数 */
function buildQuery(): AccountQuery {
  const query: AccountQuery = {
    current: page.value,
    pageSize: pageSize.value,
  };

  const name = String(filters.name ?? '').trim();
  if (name) query.name = name;

  const phone = String(filters.phone ?? '').trim();
  if (phone) query.phone = phone;

  if (filters.status === '启用') query.state = 'enable';
  else if (filters.status === '停用') query.state = 'disable';

  const station = String(filters.station ?? '').trim();
  if (station) {
    const site = sites.value.find((item) => item.siteName === station);
    if (site) query.siteUuid = site.siteUuid;
  }

  return query;
}

async function fetchRows() {
  const role = roles.value.find((item) => item.name === activeTab.value);
  if (!role) {
    rows.value = [];
    total.value = 0;
    return;
  }

  loading.value = true;
  try {
    const result = await queryAccounts(role.id, buildQuery());
    rows.value = result.items;
    total.value = result.total;
    const company = result.items.find((row) => row.company !== '')?.company;
    if (company) tenantName.value = company;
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

watch(activeTab, () => {
  if (roles.value.length === 0) return;
  page.value = 1;
  fetchRows();
});

onMounted(async () => {
  try {
    const [roleList, siteList] = await Promise.all([
      queryAccountRoles(),
      queryAccountSites(),
    ]);
    roles.value = roleList;
    sites.value = siteList;
    if (activeTab.value) await fetchRows();
  } catch {
    // 错误提示由请求拦截器统一处理
  }
});
</script>

<template>
  <div class="account-page">
    <ServerListPage
      v-model:active-tab="activeTab"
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
      :width="'min(600px, 94vw)'"
      cancel-text="取消"
      destroy-on-close
      ok-text="确定"
      wrap-class-name="account-editor"
      @ok="submitEditor"
    >
      <Form
        ref="formRef"
        :label-col="{ style: { width: '100px' } }"
        :model="form"
        :required-mark="false"
        :wrapper-col="{ style: { flex: 1 } }"
        class="pt-2"
        layout="horizontal"
      >
        <Form.Item label="能源公司" name="company">
          <Input v-model:value="form.company" disabled />
        </Form.Item>

        <Form.Item label="用户名称" name="name" :rules="nameRule">
          <Input
            v-model:value="form.name"
            :maxlength="40"
            placeholder="请输入用户名称"
          />
        </Form.Item>

        <Form.Item label="登陆账号" name="login" :rules="loginRule">
          <Input
            v-model:value="form.login"
            :maxlength="30"
            placeholder="请输入登陆账号"
          />
        </Form.Item>

        <Form.Item label="手机号码" name="phone" :rules="phoneRule">
          <Input
            v-model:value="form.phone"
            :maxlength="11"
            inputmode="numeric"
            placeholder="请输入手机号码"
          />
        </Form.Item>

        <Form.Item label="所属角色" name="role" :rules="roleRule">
          <Select
            v-model:value="form.role"
            :options="roleOptions"
            placeholder="请选择所属角色"
          />
        </Form.Item>

        <Form.Item label="状态" name="state">
          <Radio.Group v-model:value="form.state">
            <Radio value="启用">启用</Radio>
            <Radio value="停用">停用</Radio>
          </Radio.Group>
        </Form.Item>

        <Form.Item label="账号有效期" name="range" :rules="validityRule">
          <div class="flex flex-col gap-2">
            <Radio.Group v-model:value="form.longTerm">
              <Radio :value="true">长期有效</Radio>
              <Radio :value="false">自定义</Radio>
            </Radio.Group>
            <DatePicker.RangePicker
              v-if="!form.longTerm"
              v-model:value="form.range"
              class="w-full"
              :placeholder="['开始日期', '结束日期']"
            />
          </div>
        </Form.Item>

        <Form.Item label="所属电站" name="station">
          <Select
            v-model:value="form.station"
            :options="stationSelectOptions"
            allow-clear
            option-filter-prop="label"
            placeholder="请选择所属电站"
            show-search
          />
        </Form.Item>
      </Form>
    </Modal>

    <Modal
      v-model:open="resetOpen"
      cancel-text="取消"
      :confirm-loading="resetting"
      :width="'min(480px, 94vw)'"
      ok-text="确认重置"
      title="重置密码"
      wrap-class-name="account-editor"
      @ok="confirmResetPassword"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        重置后系统会生成新的初始密码，原密码立即失效。
      </p>
      <div class="reset-summary">
        <div class="reset-line">
          <span class="text-muted-foreground">用户名称</span>
          <span class="truncate">{{ resetTarget?.name }}</span>
        </div>
        <div class="reset-line">
          <span class="text-muted-foreground">登陆账号</span>
          <span>{{ resetTarget?.login }}</span>
        </div>
        <div class="reset-line">
          <span class="text-muted-foreground">手机号码</span>
          <span>{{ resetTarget?.phone }}</span>
        </div>
      </div>
    </Modal>

    <Modal
      v-model:open="resetResultOpen"
      :footer="null"
      :width="'min(480px, 94vw)'"
      wrap-class-name="account-editor"
    >
      <Result
        status="success"
        sub-title="请将新密码通过电话或短信告知用户，并提醒其登录后立即修改。"
        title="重置密码成功"
      >
        <div class="reset-password-box">
          <span class="text-muted-foreground text-sm">新密码</span>
          <span class="reset-password-text">{{ newPassword }}</span>
        </div>
        <p class="text-muted-foreground mt-3 mb-0 text-sm">
          账号：{{ resetTarget?.login }}（{{ resetTarget?.name }}）
        </p>
      </Result>
      <div class="flex items-center justify-end gap-2">
        <Button @click="copyPassword">复制密码</Button>
        <Button type="primary" @click="resetResultOpen = false">知道了</Button>
      </div>
    </Modal>

    <Modal
      v-model:open="columnSettingOpen"
      :width="420"
      cancel-text="取消"
      ok-text="确定"
      title="列设置"
      @ok="applyColumnSetting"
    >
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
.account-page {
  min-width: 0;
}

/* 源站表头为浅蓝底、单元格用白色分隔线，表体只有横向分隔线 */
.account-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th) {
  background: linear-gradient(180deg, #d7e9ff 0%, #e0eeff 100%);
  border-inline-end: 1px solid #fff;
  color: #1f1f1f;
  font-weight: 500;
  padding: 13px 16px;
}

.account-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:first-child) {
  border-start-start-radius: 8px;
}

.account-page
  :deep(.ant-table-wrapper .ant-table .ant-table-thead > tr > th:last-child) {
  border-start-end-radius: 8px;
}

.account-page
  :deep(.ant-table-wrapper .ant-table .ant-table-tbody > tr > td) {
  border-bottom: 1px solid #f0f0f0;
  padding: 12px 16px;
}

/* 固定操作列需要不透明背景，避免横向滚动时透出内容 */
.account-page :deep(.ant-table-cell-fix-right) {
  background: hsl(var(--card));
}

.account-page :deep(.ant-pagination) {
  flex-wrap: wrap;
  row-gap: 8px;
}

.account-page :deep(.ant-table-wrapper) {
  max-width: 100%;
}

.account-page :deep(.ant-form-item-label > label) {
  color: hsl(var(--foreground));
}

.account-page :deep(.ant-form-item-control) {
  min-width: 0;
}

/* 源站卡片工具条只有刷新 / 行高 / 列设置三个图标，隐藏共享组件多给的导出按钮 */
.account-page :deep(.list-toolbar-icons .ant-btn:first-child) {
  display: none;
}

/* 重置密码弹窗中的账号信息与密码展示 */
.reset-summary {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  font-size: 14px;
  background: hsl(var(--muted) / 60%);
  border-radius: 8px;
}

.reset-line {
  display: flex;
  gap: 16px;
  justify-content: space-between;
}

.reset-password-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  padding: 12px 16px;
  background: hsl(var(--muted) / 60%);
  border-radius: 8px;
}

.reset-password-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: hsl(var(--primary));
}

@media (min-width: 1280px) {
  /* 桌面端四个筛选项保持一行，按钮由 FilterBar 放在右上角 */
  .account-page :deep(.ant-form .filter-grid) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .account-page :deep(.ant-pagination .ant-pagination-options) {
    display: inline-block;
  }

  .account-page :deep(.ant-pagination-total-text) {
    width: 100%;
    margin-right: 0;
    text-align: right;
  }
}
</style>

<!-- 弹窗通过 teleport 渲染到 body，scoped 样式命中不到，改用 wrapClassName 限定作用域 -->
<style>
@media (max-width: 640px) {
  .account-editor .ant-form-item-row {
    flex-wrap: wrap;
  }

  .account-editor .ant-form-item .ant-form-item-label {
    flex: 0 0 100% !important;
    width: auto !important;
    max-width: 100%;
    padding-bottom: 6px;
    text-align: start;
  }

  .account-editor .ant-form-item .ant-form-item-control {
    flex: 0 0 100% !important;
    max-width: 100%;
  }
}
</style>

