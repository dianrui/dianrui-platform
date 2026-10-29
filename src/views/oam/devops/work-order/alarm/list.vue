<script lang="ts" setup>
import type { AlarmOrderApi } from '#/api/oam/devops/alarm';

import { computed, h, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Expand, Info, RotateCw, Settings } from '@vben/icons';

import {
  Badge,
  Button,
  Checkbox,
  CheckboxGroup,
  ConfigProvider,
  Dropdown,
  Input,
  Menu,
  MenuItem,
  Modal,
  Pagination,
  Popover,
  Select,
  Table,
  Tooltip,
} from 'ant-design-vue';

import { getAlarmOrderPage } from '#/api/oam/devops/alarm';

defineOptions({ name: 'DevOpsWorkOrderAlarmList' });

const router = useRouter();

/** 原站「一键派单」页面（未纳入本次克隆范围，跳转源站真实页面） */
const DISPATCH_URL = 'https://gfgj.aofeine.com/DevOps/workOrderNew/alarmDispatch';

const stateLabel: Record<string, string> = {
  Complete: '已完成',
  Processing: '处理中',
  Unstarted: '未开始',
};
const stateStatus: Record<string, 'default' | 'processing' | 'success'> = {
  Complete: 'success',
  Processing: 'processing',
  Unstarted: 'default',
};
const auditLabel: Record<string, string> = {
  PASS: '通过',
  PENDING_AUDIT: '待审核',
  REJECT: '不通过',
};
const auditStatus: Record<string, 'error' | 'success' | 'warning'> = {
  PASS: 'success',
  PENDING_AUDIT: 'warning',
  REJECT: 'error',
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
const rows = ref<AlarmOrderApi.Row[]>([]);
const tableSize = ref<'large' | 'middle' | 'small'>('middle');
const tableCardRef = ref<HTMLElement>();

const filters = reactive<{
  operationMan?: string;
  responsiblePerson?: string;
  siteName?: string;
  workOrderAudit?: string;
  workOrderName?: string;
  workOrderState?: string;
}>({
  operationMan: undefined,
  responsiblePerson: undefined,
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

function formatDate(value?: string) {
  return value ? String(value).slice(0, 10) : '-';
}

const ALL_COLUMN_KEYS = [
  'workOrderName',
  'siteName',
  'workOrderType',
  'actualProcessingStartTime',
  'actualProcessingEndTime',
  'responsiblePerson',
  'operationMan',
  'workOrderState',
  'workOrderAudit',
  'createdDate',
  'createPerson',
];

const visibleColumnKeys = ref<string[]>([...ALL_COLUMN_KEYS]);

interface ColumnItem {
  dataIndex?: string;
  ellipsis?: boolean;
  fixed?: 'right';
  key: string;
  title: string;
  width: number;
}

const baseColumns: ColumnItem[] = [
  {
    dataIndex: 'workOrderName',
    ellipsis: true,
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
    ellipsis: true,
    key: 'workOrderType',
    title: '工单类型',
    width: 100,
  },
  {
    dataIndex: 'actualProcessingStartTime',
    key: 'actualProcessingStartTime',
    title: '开始时间',
    width: 100,
  },
  {
    dataIndex: 'actualProcessingEndTime',
    ellipsis: true,
    key: 'actualProcessingEndTime',
    title: '完成时间',
    width: 100,
  },
  {
    dataIndex: 'responsiblePerson',
    ellipsis: true,
    key: 'responsiblePerson',
    title: '工作负责人',
    width: 100,
  },
  {
    dataIndex: 'operationMan',
    ellipsis: true,
    key: 'operationMan',
    title: '接单人',
    width: 100,
  },
  {
    dataIndex: 'workOrderState',
    ellipsis: true,
    key: 'workOrderState',
    title: '工单状态',
    width: 100,
  },
  {
    dataIndex: 'workOrderAudit',
    ellipsis: true,
    key: 'workOrderAudit',
    title: '审核状态',
    width: 100,
  },
  {
    dataIndex: 'createdDate',
    key: 'createdDate',
    title: '创建时间',
    width: 100,
  },
  {
    dataIndex: 'createPerson',
    key: 'createPerson',
    title: '创建人',
    width: 100,
  },
];

const columns = computed(() => {
  const list = baseColumns
    .filter((column) => visibleColumnKeys.value.includes(column.key))
    .map((column) => {
      if (column.key === 'workOrderState') {
        return {
          ...column,
          customRender: ({ record }: { record: AlarmOrderApi.Row }) =>
            h(Badge, {
              status: stateStatus[record.workOrderState] ?? 'default',
              text:
                stateLabel[record.workOrderState] ??
                record.workOrderStateDesc ??
                '-',
            }),
        };
      }
      if (column.key === 'workOrderAudit') {
        return {
          ...column,
          customRender: ({ record }: { record: AlarmOrderApi.Row }) =>
            h('div', { class: 'audit-cell' }, [
              h(Badge, {
                status: auditStatus[record.workOrderAudit] ?? 'default',
                text:
                  auditLabel[record.workOrderAudit] ??
                  record.workOrderAuditDesc ??
                  '-',
              }),
              record.auditRemark && record.workOrderAudit !== 'PENDING_AUDIT'
                ? h(
                    Tooltip,
                    { title: '点击查看审核备注' },
                    () =>
                      h(Info, {
                        class: 'audit-remark-icon',
                        onClick: (event: Event) => {
                          event.stopPropagation();
                          showAuditRemark(record);
                        },
                      }),
                  )
                : null,
            ]),
        };
      }
      if (column.key === 'workOrderType') {
        return {
          ...column,
          customRender: () => '告警消缺单',
        };
      }
      if (
        [
          'actualProcessingStartTime',
          'actualProcessingEndTime',
          'createdDate',
        ].includes(column.key)
      ) {
        return {
          ...column,
          customRender: ({ text }: { text: string }) => formatDate(text),
        };
      }
      return column;
    });

  return [
    ...list,
    {
      fixed: 'right' as const,
      key: 'operation',
      title: '操作',
      width: 270,
      customRender: ({ record }: { record: AlarmOrderApi.Row }) =>
        h('div', { class: 'row-actions' }, [
          h(
            'a',
            {
              onClick: () => {
                router.push({
                  name: 'DevOpsWorkOrderAlarmDetail',
                  params: { id: record.id },
                });
              },
            },
            '查看',
          ),
          record.workOrderAudit === 'PENDING_AUDIT'
            ? h(
                'a',
                {
                  onClick: () => {
                    router.push({
                      name: 'DevOpsWorkOrderAlarmAudit',
                      params: { id: record.id },
                    });
                  },
                },
                '审核',
              )
            : null,
        ]),
    },
  ];
});

const tableScrollX = computed(() => {
  const fixedWidth = baseColumns
    .filter((column) => visibleColumnKeys.value.includes(column.key))
    .reduce((sum, column) => sum + column.width, 0);
  return Math.max(fixedWidth + 270, 1328);
});

async function fetchList() {
  loading.value = true;
  try {
    const body = await getAlarmOrderPage({
      ...filters,
      current: pagination.current,
      pageSize: pagination.pageSize,
      workOrderType: 'ALARM_LOSS_ORDER',
    });
    rows.value = body?.data ?? [];
    pagination.total = body?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  pagination.current = 1;
  fetchList();
}

function handleReset() {
  filters.workOrderName = undefined;
  filters.siteName = undefined;
  filters.responsiblePerson = undefined;
  filters.operationMan = undefined;
  filters.workOrderState = undefined;
  filters.workOrderAudit = undefined;
  handleSearch();
}

function handlePageChange(page: number, pageSize: number) {
  pagination.current = page;
  pagination.pageSize = pageSize;
  fetchList();
}

function handlePageSizeChange(_: number, size: number) {
  pagination.pageSize = size;
  pagination.current = 1;
  fetchList();
}

function openDispatch() {
  window.open(DISPATCH_URL, '_blank', 'noopener');
}

async function toggleFullscreen() {
  const element = tableCardRef.value;
  if (!element) {
    return;
  }
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }
  await element.requestFullscreen?.();
}

const density = ref('middle');
const densityItems = [
  { key: 'large', label: '默认' },
  { key: 'middle', label: '中等' },
  { key: 'small', label: '紧凑' },
];

function handleDensity({ key }: { key: number | string }) {
  const next = String(key);
  density.value = next;
  tableSize.value = next as 'large' | 'middle' | 'small';
}

function resetColumns() {
  visibleColumnKeys.value = [...ALL_COLUMN_KEYS];
}

function showAuditRemark(record: AlarmOrderApi.Row) {
  Modal.info({
    content: record.auditRemark,
    okText: '确 定',
    title: '审核备注',
    width: 480,
  });
}

onMounted(fetchList);

const LIST_TITLE = '告警消缺工单';
</script>

<template>
  <ConfigProvider
    :theme="{
      token: {
        borderRadius: 6,
        colorLink: '#1890ff',
        colorPrimary: '#1890ff',
        fontSize: 14,
      },
    }"
  >
    <div class="alarm-page" :aria-label="LIST_TITLE">
      <div class="alarm-search">
        <div class="alarm-search__grid">
          <div class="filter-item">
            <span class="filter-item__label">名称：</span>
            <Input
              v-model:value="filters.workOrderName"
              allow-clear
              placeholder="请输入"
              @press-enter="handleSearch"
            />
          </div>
          <div class="filter-item">
            <span class="filter-item__label">电站：</span>
            <Input
              v-model:value="filters.siteName"
              allow-clear
              placeholder="请输入"
              @press-enter="handleSearch"
            />
          </div>
          <div class="filter-item">
            <span class="filter-item__label">工作负责人：</span>
            <Input
              v-model:value="filters.responsiblePerson"
              allow-clear
              placeholder="请输入"
              @press-enter="handleSearch"
            />
          </div>
          <div class="filter-item">
            <span class="filter-item__label">接单人：</span>
            <Input
              v-model:value="filters.operationMan"
              allow-clear
              placeholder="请输入"
              @press-enter="handleSearch"
            />
          </div>
          <div class="filter-item">
            <span class="filter-item__label">工单状态：</span>
            <Select
              v-model:value="filters.workOrderState"
              allow-clear
              :options="stateOptions"
              placeholder="请选择"
            />
          </div>
          <div class="filter-item">
            <span class="filter-item__label">审核状态：</span>
            <Select
              v-model:value="filters.workOrderAudit"
              allow-clear
              :options="auditOptions"
              placeholder="请选择"
            />
          </div>
          <div class="filter-actions">
            <Button @click="handleReset">重 置</Button>
            <Button type="primary" @click="handleSearch">查 询</Button>
          </div>
        </div>
      </div>

      <div ref="tableCardRef" class="alarm-table-card">
        <div class="alarm-toolbar">
          <Button type="primary" @click="openDispatch">一键派单</Button>
          <div class="alarm-toolbar__icons">
            <Tooltip title="全屏">
              <button class="icon-button" type="button" @click="toggleFullscreen">
                <Expand class="size-4" />
              </button>
            </Tooltip>
            <Tooltip title="刷新">
              <button class="icon-button" type="button" @click="fetchList">
                <RotateCw class="size-4" />
              </button>
            </Tooltip>
            <Dropdown :trigger="['click']" placement="bottomRight">
              <button class="icon-button" type="button">
                <svg
                  aria-hidden="true"
                  class="size-4"
                  viewBox="0 0 1024 1024"
                >
                  <path
                    d="M120 120h784v112H120zM120 792h784v112H120zM456 296h112v432H456z"
                    fill="currentColor"
                  />
                </svg>
              </button>
              <template #overlay>
                <Menu
                  :selected-keys="[density]"
                  @click="handleDensity"
                >
                  <MenuItem v-for="item in densityItems" :key="item.key">
                    {{ item.label }}
                  </MenuItem>
                </Menu>
              </template>
            </Dropdown>
            <Popover placement="bottomRight" trigger="click">
              <template #content>
                <div class="column-setting">
                  <CheckboxGroup v-model:value="visibleColumnKeys">
                    <Checkbox
                      v-for="column in baseColumns"
                      :key="column.key"
                      :value="column.key"
                    >
                      {{ column.title }}
                    </Checkbox>
                  </CheckboxGroup>
                  <div class="column-setting__footer">
                    <a @click="resetColumns">重置</a>
                  </div>
                </div>
              </template>
              <button class="icon-button" type="button">
                <Settings class="size-4" />
              </button>
            </Popover>
          </div>
        </div>

        <Table
          class="alarm-table"
          :class="`density-${tableSize}`"
          :columns="columns"
          :data-source="rows"
          :loading="loading"
          :pagination="false"
          :scroll="{ x: tableScrollX }"
          :size="tableSize"
          row-key="id"
        />

        <div class="alarm-pagination">
          <Pagination
            :current="pagination.current"
            :page-size="pagination.pageSize"
            :page-size-options="['10', '20', '50', '100']"
            :show-size-changer="true"
            :show-total="
              (total: number, range: number[]) =>
                `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`
            "
            :total="pagination.total"
            @change="handlePageChange"
            @show-size-change="handlePageSizeChange"
          />
        </div>
      </div>
    </div>
  </ConfigProvider>
</template>

<style scoped>
.alarm-page {
  box-sizing: border-box;
  min-height: 100%;
  padding: 16px 16px 16px 0;
  background: #f0f2f5;
}

.alarm-search {
  padding: 24px;
  margin-bottom: 16px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 4px 8px rgb(0 0 0 / 10%);
}

.alarm-search__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 24px;
}

.filter-item {
  display: flex;
  align-items: center;
  min-width: 0;
}

.filter-item__label {
  flex: 0 0 80px;
  width: 80px;
  color: rgb(0 0 0 / 88%);
  font-size: 14px;
  text-align: right;
  white-space: nowrap;
}

.filter-item :deep(.ant-input-affix-wrapper),
.filter-item :deep(.ant-select) {
  flex: 1 1 auto;
  min-width: 0;
}

.filter-actions {
  display: flex;
  grid-column: -3 / -1;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
}

.alarm-table-card {
  padding: 16px;
  background: #fff;
  border-radius: 6px;
}

.alarm-table-card:fullscreen {
  overflow: auto;
  background: #fff;
}

.alarm-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  margin-bottom: 16px;
}

.alarm-toolbar__icons {
  display: flex;
  gap: 4px;
  align-items: center;
}

.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: rgb(0 0 0 / 65%);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
}

.icon-button:hover {
  color: #1890ff;
  background: rgb(0 0 0 / 4%);
}

.alarm-table :deep(.ant-table) {
  font-size: 14px;
  border-radius: 8px;
}

.alarm-table :deep(.ant-table-thead > tr) {
  background: #d7e9ff url('/sites/aofeine/devops/alarm/search-bg.jpg') left center /
    auto 100% repeat-x;
}

.alarm-table :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px !important;
  overflow: hidden;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  line-height: 22px;
  white-space: nowrap;
  background: transparent !important;
  border-bottom: 1px solid #f0f0f0 !important;
}

.alarm-table :deep(.ant-table-thead > tr > th::before) {
  top: 0;
  display: block;
  width: 1px;
  height: 100%;
  background-color: #f0f0f0;
}

.alarm-table :deep(.ant-table-thead > tr > th:first-child::before) {
  display: none;
}

.alarm-table :deep(.ant-table-thead > tr > th.ant-table-cell-fix-right) {
  background-color: #fff !important;
  background-image: none;
}

.alarm-table :deep(.ant-table-tbody > tr:not(.ant-table-measure-row) > td) {
  padding: 12px 8px !important;
  color: rgb(0 0 0 / 88%);
  line-height: 22px;
  border-bottom: 1px solid #f0f0f0 !important;
}

.alarm-table :deep(.ant-table-measure-row > td),
.alarm-table :deep(.ant-table-measure-row > th) {
  height: 0 !important;
  padding: 0 !important;
  border: 0 !important;
}

.alarm-table.density-small
  :deep(.ant-table-tbody > tr:not(.ant-table-measure-row) > td) {
  padding: 4px 8px !important;
}

.alarm-table.density-large
  :deep(.ant-table-tbody > tr:not(.ant-table-measure-row) > td) {
  padding: 16px 8px !important;
}

.alarm-table :deep(.ant-table-tbody > tr > td.ant-table-cell-fix-right) {
  background: #fff;
}

.alarm-table :deep(.ant-table-tbody > tr:hover > td.ant-table-cell-fix-right) {
  background: #fafafa;
}

.alarm-table :deep(.row-actions) {
  display: flex;
  gap: 12px;
  align-items: center;
}

.alarm-table :deep(.row-actions a) {
  color: #1890ff;
  white-space: nowrap;
}

.alarm-table :deep(.audit-cell) {
  display: flex;
  align-items: center;
  gap: 8px;
}

.alarm-table :deep(.audit-remark-icon) {
  color: #1890ff;
  cursor: pointer;
}

.alarm-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}

.alarm-pagination :deep(.ant-pagination) {
  margin: 0;
}

.alarm-pagination :deep(.ant-pagination-total-text) {
  margin-right: 16px;
  color: rgb(0 0 0 / 88%);
}

.alarm-pagination :deep(.ant-pagination-item-active) {
  border-color: #1890ff;
}

.alarm-pagination :deep(.ant-pagination-item-active a) {
  color: #1890ff;
}

.column-setting {
  min-width: 180px;
}

.column-setting :deep(.ant-checkbox-group) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.column-setting__footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  margin-top: 12px;
  border-top: 1px solid #f0f0f0;
}

@media (max-width: 767px) {
  .alarm-page {
    padding: 12px;
  }

  .alarm-search {
    padding: 16px;
  }

  .alarm-search__grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .filter-actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }

  .alarm-toolbar {
    margin-bottom: 12px;
  }

  .alarm-table-card {
    padding: 12px;
  }
}
</style>
