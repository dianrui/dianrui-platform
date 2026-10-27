<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { Dayjs } from 'dayjs';

import type {
  FilterField,
  ListPageConfig,
  RowAction,
} from '../../components/types';

import { computed, nextTick, reactive, ref } from 'vue';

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

import ListPageView from '../../components/list-page-view.vue';

defineOptions({ name: 'PowerStationSystemAccount' });

/** 登录机构：源站右上角、表格「能源公司」列均为该机构 */
const COMPANY = '山西广粤新能源有限公司';
/** 演示账号的手机号码（不使用任何真实登录凭据） */
const REAL_PHONE = '13800138000';

/** 页签：按账号所属角色过滤，顺序与源站一致 */
const ROLES = [
  '系统管理员',
  '基本角色',
  '小程序用户',
  '全部权限角色',
  '仅发电量角色',
] as const;

type Role = (typeof ROLES)[number];

/** 电站下拉：源站真实电站名称（表格不展示电站列，仅用于筛选与新建） */
const STATIONS = [
  '清众数谷',
  '山西和利科技印务有限责任公司',
  '洪洞新丽都装饰城光伏电站(一期)',
  '洪洞新丽都(1期)增容60kW',
  '临汾锦悦城光伏电站',
  '临汾锦悦城光伏电站(7号楼)',
] as const;

interface AccountRow {
  /** 能源公司 */
  company: string;
  id: number;
  /** 登陆账号 */
  login: string;
  /** 账号是否长期有效 */
  longTerm: boolean;
  /** 用户名称 */
  name: string;
  /** 手机号码 */
  phone: string;
  /** 所属角色 */
  role: Role;
  /** 所属电站：表格不展示，仅参与「电站」筛选 */
  station: string;
  /** 状态文案：源站该账号状态为空，表格显示「-」 */
  state: '' | '停用' | '启用';
  /** 状态筛选取值：源站状态列显示「-」，账号实际为启用 */
  stateValue: '停用' | '启用';
  /** 账号有效期：长期有效 / 2026-01-01 ~ 2026-12-31 */
  validity: string;
}

/**
 * 源站该机构下只有 1 个账号（系统管理员），分页显示「第 1-1 条/总共 1 条」；
 * 其余角色页签在证据中为空，因此只在第一个页签放这条真实数据。
 */
const SEED_ROWS: AccountRow[] = [
  {
    company: COMPANY,
    id: 1,
    login: REAL_PHONE,
    longTerm: true,
    name: COMPANY,
    phone: REAL_PHONE,
    role: '系统管理员',
    station: '清众数谷',
    state: '',
    stateValue: '启用',
    validity: '长期有效',
  },
];

function createRows(): AccountRow[] {
  return SEED_ROWS.map((row) => ({ ...row }));
}

const rows = ref<AccountRow[]>(createRows());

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

const stationOptions = STATIONS.map((value) => ({ label: value, value }));

const filters: FilterField[] = [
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
    options: stationOptions,
    placeholder: '请选择',
    type: 'select',
  },
];

const rowActions: RowAction[] = [
  { key: 'edit', label: '编辑' },
  { key: 'reset-password', label: '重置密码' },
  { danger: true, key: 'delete', label: '删除' },
];

const config = computed<ListPageConfig>(() => ({
  columns: columns.value,
  filters,
  headerActions: [{ key: 'create', label: '新建账号', type: 'primary' }],
  pageSize: 10,
  rowActions,
  rowKey: 'id',
  rows: rows.value,
  scrollX: scrollX.value,
  tabs: ROLES.map((role) => ({
    field: 'role',
    label: role,
    value: role,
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
  role: Role | undefined;
  state: '停用' | '启用';
  station: string | undefined;
}

const editorOpen = ref(false);
const editingRow = ref<AccountRow | null>(null);
const formRef = ref<FormInstance>();

const form = reactive<AccountForm>({
  company: COMPANY,
  login: '',
  longTerm: true,
  name: '',
  phone: '',
  range: undefined,
  role: undefined,
  state: '启用',
  station: undefined,
});

const roleOptions = ROLES.map((role) => ({ label: role, value: role }));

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
  form.company = COMPANY;
  form.login = '';
  form.longTerm = true;
  form.name = '';
  form.phone = '';
  form.range = undefined;
  // 默认角色与第一个页签一致，新建后可在当前页签直接看到结果
  form.role = ROLES[0];
  form.state = '启用';
  form.station = undefined;
}

function parseRange(validity: string): [Dayjs, Dayjs] | undefined {
  const [start, end] = validity.split('~').map((item) => item.trim());
  if (!start || !end) return undefined;
  const startDate = dayjs(start);
  const endDate = dayjs(end);
  if (!startDate.isValid() || !endDate.isValid()) return undefined;
  return [startDate, endDate];
}

function formatRange(range: Dayjs[]) {
  const [start, end] = range;
  const startText = start?.format('YYYY-MM-DD') ?? '';
  const endText = end?.format('YYYY-MM-DD') ?? '';
  return startText && endText ? `${startText} ~ ${endText}` : '';
}

async function openCreate() {
  editingRow.value = null;
  resetForm();
  editorOpen.value = true;
  await nextTick();
  formRef.value?.clearValidate();
}

async function openEdit(row: AccountRow) {
  editingRow.value = row;
  form.company = row.company;
  form.login = row.login;
  form.longTerm = row.longTerm;
  form.name = row.name;
  form.phone = row.phone;
  form.range = row.longTerm ? undefined : parseRange(row.validity);
  form.role = row.role;
  form.state = row.stateValue;
  form.station = row.station || undefined;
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
  const duplicated = rows.value.some(
    (row) => row.login === login && row.id !== editingRow.value?.id,
  );
  if (duplicated) {
    message.error(`登陆账号「${login}」已存在，请更换`);
    return;
  }

  const validity = form.longTerm
    ? '长期有效'
    : formatRange(form.range as Dayjs[]);

  const payload = {
    company: form.company,
    login,
    longTerm: form.longTerm,
    name: form.name.trim(),
    phone: form.phone.trim(),
    role: form.role as Role,
    station: form.station ?? '',
    state: form.state,
    stateValue: form.state,
    validity,
  };

  if (editingRow.value) {
    Object.assign(editingRow.value, payload);
    message.success('账号已保存');
  } else {
    const nextId = rows.value.reduce((max, row) => Math.max(max, row.id), 0) + 1;
    rows.value.push({ id: nextId, ...payload });
    message.success(`账号「${payload.name}」已创建，所属角色：${payload.role}`);
  }

  editorOpen.value = false;
}

/* -------------------------------- 重置密码 -------------------------------- */

const resetOpen = ref(false);
const resetTarget = ref<AccountRow | null>(null);
const resetResultOpen = ref(false);
const newPassword = ref('');

function openResetPassword(row: AccountRow) {
  resetTarget.value = row;
  resetOpen.value = true;
}

function randomPassword() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  let password = '';
  for (let index = 0; index < 6; index += 1) {
    password += letters[Math.floor(Math.random() * letters.length)];
  }
  for (let index = 0; index < 4; index += 1) {
    password += digits[Math.floor(Math.random() * digits.length)];
  }
  return password;
}

function confirmResetPassword() {
  newPassword.value = randomPassword();
  resetOpen.value = false;
  resetResultOpen.value = true;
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

function removeRow(row: AccountRow) {
  rows.value = rows.value.filter((item) => item.id !== row.id);
  message.success(`已删除账号「${row.name}」`);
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
      content: `确定删除账号「${row.name}」吗？删除后该账号将无法登录。`,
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

function handleRefresh() {
  rows.value = createRows();
  message.success('刷新成功');
}
</script>

<template>
  <div class="account-page">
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
            :options="stationOptions"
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
      :width="'min(480px, 94vw)'"
      ok-text="确认重置"
      title="重置密码"
      wrap-class-name="account-editor"
      @ok="confirmResetPassword"
    >
      <p class="text-muted-foreground mb-3 text-sm">
        重置后系统会生成随机初始密码，原密码立即失效。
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
