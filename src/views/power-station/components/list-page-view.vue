<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type { FilterField, ListPageConfig } from './types';

import { computed, h, reactive, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';
import { Download, Grip, RotateCw, Settings } from '@vben/icons';

import {
  Button,
  Card,
  Pagination,
  Table,
  Tabs,
  Tooltip,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import FilterBar from './filter-bar.vue';

const props = defineProps<{
  config: ListPageConfig;
}>();

const emit = defineEmits<{
  action: [key: string];
  'icon-action': [key: string];
  refresh: [];
  'row-action': [key: string, row: any];
  'toolbar-action': [key: string, rows: any[]];
}>();

const filterModel = reactive<Record<string, any>>({});
const current = ref(1);
const pageSize = ref(props.config.pageSize ?? 10);
const selectedRowKeys = ref<Array<number | string>>([]);
const tableSize = ref<'middle' | 'small'>('small');
/** 页签受控，便于页面在新建/编辑后自动切到对应页签 */
const activeTab = defineModel<string>('activeTab', { default: '' });

watch(
  () => props.config.tabs?.map((tab) => tab.value).join('|') ?? '',
  () => {
    const tabs = props.config.tabs ?? [];
    if (tabs.length === 0) {
      activeTab.value = '';
      return;
    }
    if (!tabs.some((tab) => tab.value === activeTab.value)) {
      activeTab.value = tabs[0]!.value;
    }
  },
  { immediate: true },
);

watch(
  () => props.config.title,
  () => {
    Object.keys(filterModel).forEach((key) => delete filterModel[key]);
    selectedRowKeys.value = [];
    current.value = 1;
    pageSize.value = props.config.pageSize ?? 10;
    activeTab.value = props.config.tabs?.[0]?.value ?? '';
  },
);

watch(activeTab, () => {
  selectedRowKeys.value = [];
  current.value = 1;
});

function rowValue(row: any, path: string) {
  return path.split('.').reduce((acc: any, key) => acc?.[key], row);
}

function matchField(row: any, field: FilterField) {
  const value = filterModel[field.key];
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return true;
  }

  const cell = rowValue(row, field.fieldName ?? field.key);
  const cellText = cell === undefined || cell === null ? '' : String(cell);

  if (field.type === 'select') {
    return cellText === String(value);
  }

  if (field.type === 'month' || field.type === 'date') {
    const format = field.type === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';
    return cellText.startsWith(dayjs(value).format(format));
  }

  if (field.type === 'monthRange' || field.type === 'range') {
    const [start, end] = value;
    if (!start || !end) return true;
    const target = dayjs(cellText);
    return (
      target.isAfter(dayjs(start).startOf('day')) &&
      target.isBefore(dayjs(end).endOf('day'))
    );
  }

  return cellText.toLowerCase().includes(String(value).toLowerCase());
}

const filteredRows = computed(() => {
  const fields = props.config.filters ?? [];
  return props.config.rows.filter((row) => {
    const tab = props.config.tabs?.find((item) => item.value === activeTab.value);
    if (tab?.field && String(row[tab.field] ?? '') !== tab.value) {
      return false;
    }
    return fields.every((field) => matchField(row, field));
  });
});

const filteredTotal = computed(() => filteredRows.value.length);

const pagedRows = computed(() => {
  const start = (current.value - 1) * pageSize.value;
  return filteredRows.value.slice(start, start + pageSize.value);
});

const columns = computed<TableColumnsType>(() => {
  const cols = [...props.config.columns];
  if (props.config.rowActions?.length) {
    cols.push({
      align: 'left',
      fixed: 'right',
      key: '__operation',
      title: '操作',
      width: Math.max(120, props.config.rowActions.length * 64),
      customRender: ({ record }) =>
        h(
          'div',
          { class: 'flex items-center gap-1' },
          props.config.rowActions?.map((action) =>
            h(
              Button,
              {
                danger: action.danger,
                size: 'small',
                type: 'link',
                onClick: () => emit('row-action', action.key, record),
              },
              () => action.label,
            ),
          ),
        ),
    });
  }
  return cols;
});

const rowSelection = computed(() => {
  if (!props.config.selectable) return undefined;
  return {
    selectedRowKeys: selectedRowKeys.value,
    onChange: (keys: Array<number | string>) => {
      selectedRowKeys.value = keys;
    },
  };
});

function handleSearch() {
  current.value = 1;
}

function handleReset() {
  current.value = 1;
}

function handlePageChange(page: number) {
  current.value = page;
}

function handleSizeChange(_page: number, size: number) {
  pageSize.value = size;
  current.value = 1;
}

function handleToolbar(key: string) {
  const selectedRows = props.config.rows.filter((row) =>
    selectedRowKeys.value.includes(row[props.config.rowKey ?? 'id']),
  );
  emit('toolbar-action', key, selectedRows);
}

function toggleDensity() {
  tableSize.value = tableSize.value === 'small' ? 'middle' : 'small';
}
</script>

<template>
  <Page
    :description="config.description"
    :title="config.title"
    content-class="!p-4 xl:!p-5"
  >
    <template #extra>
      <div class="flex items-center gap-2">
        <Button
          v-for="action in config.headerActions"
          :key="action.key"
          :danger="action.danger"
          :type="action.type ?? 'default'"
          @click="emit('action', action.key)"
        >
          {{ action.label }}
        </Button>
      </div>
    </template>

    <FilterBar
      v-if="config.filters?.length"
      :model-value="filterModel"
      :fields="config.filters"
      @reset="handleReset"
      @search="handleSearch"
    />

    <Card
      :bordered="false"
      class="list-table-card rounded-xl shadow-sm"
      :body-style="{ padding: '0' }"
    >
      <div
        class="list-card-head"
        :class="{ 'list-card-head--tabs': config.tabs?.length }"
      >
        <div v-if="$slots['tab-extra']" class="list-tab-extra">
          <slot name="tab-extra"></slot>
        </div>

        <Tabs
          v-if="config.tabs?.length"
          v-model:active-key="activeTab"
          class="list-tabs min-w-0 flex-1"
        >
          <Tabs.TabPane
            v-for="tab in config.tabs"
            :key="tab.value"
            :tab="tab.label"
          />
        </Tabs>

        <div
          v-if="!config.tabs?.length && config.toolbarActions?.length"
          class="list-toolbar-actions min-w-0 flex-1"
        >
          <Button
            v-for="action in config.toolbarActions"
            :key="action.key"
            :danger="action.danger"
            :disabled="
              ['batch-confirm', 'batch-delete', 'batch-sync', 'batch-update'].includes(
                action.key,
              ) && selectedRowKeys.length === 0
            "
            :type="action.type ?? 'default'"
            @click="handleToolbar(action.key)"
          >
            {{ action.label }}
          </Button>
          <span
            v-if="config.selectable && selectedRowKeys.length > 0"
            class="text-muted-foreground text-sm"
          >
            已选择 {{ selectedRowKeys.length }} 项
          </span>
        </div>

        <div class="list-toolbar-icons">
          <Tooltip title="导出">
            <Button type="text" @click="emit('icon-action', 'export')">
              <Download class="size-4" />
            </Button>
          </Tooltip>
          <Tooltip title="刷新">
            <Button type="text" @click="emit('refresh')">
              <RotateCw class="size-4" />
            </Button>
          </Tooltip>
          <Tooltip title="切换密度">
            <Button type="text" @click="toggleDensity">
              <Grip class="size-4" />
            </Button>
          </Tooltip>
          <Tooltip title="列设置">
            <Button type="text" @click="emit('icon-action', 'settings')">
              <Settings class="size-4" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <div
        v-if="config.tabs?.length && config.toolbarActions?.length"
        class="list-toolbar-actions px-4 pb-3"
      >
        <Button
          v-for="action in config.toolbarActions"
          :key="action.key"
          :danger="action.danger"
          :disabled="
            ['batch-confirm', 'batch-delete', 'batch-sync', 'batch-update'].includes(
              action.key,
            ) && selectedRowKeys.length === 0
          "
          :type="action.type ?? 'default'"
          @click="handleToolbar(action.key)"
        >
          {{ action.label }}
        </Button>
        <span
          v-if="config.selectable && selectedRowKeys.length > 0"
          class="text-muted-foreground text-sm"
        >
          已选择 {{ selectedRowKeys.length }} 项
        </span>
      </div>

      <div class="list-card-body">
        <Table
          :columns="columns"
          :data-source="pagedRows"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="false"
          :row-key="config.rowKey ?? 'id'"
          :row-selection="rowSelection"
          :scroll="config.scrollX ? { x: config.scrollX } : undefined"
          :size="tableSize"
        />

        <div class="flex justify-end border-t border-border pt-4">
          <Pagination
            :current="current"
            :page-size="pageSize"
            :page-size-options="['10', '20', '50']"
            :show-size-changer="true"
            :show-total="
              (total: number, range: number[]) =>
                `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`
            "
            :total="filteredTotal"
            @change="handlePageChange"
            @show-size-change="handleSizeChange"
          />
        </div>
      </div>
    </Card>
  </Page>
</template>

<style scoped>
.list-table-card {
  margin-top: 24px;
}

.list-card-body {
  padding: 8px 16px 16px;
}

.list-card-head {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 48px;
  padding: 8px 16px;
}

.list-card-head--tabs {
  min-height: 56px;
  padding-left: 16px;
}

.list-tab-extra {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

.list-tabs :deep(.ant-tabs-nav) {
  margin: 0;
}

.list-tabs :deep(.ant-tabs-nav::before) {
  border-bottom: 0;
}

.list-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.list-card-head .list-toolbar-actions {
  padding-top: 4px;
  padding-bottom: 12px;
}

.list-toolbar-icons {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

/* 表格默认 small 尺寸纵向偏紧，统一增加上下留白 */
.list-card-head ~ :deep(.ant-table-wrapper .ant-table-thead > tr > th) {
  padding-top: 12px;
  padding-bottom: 12px;
}

.list-card-head ~ :deep(.ant-table-wrapper .ant-table-tbody > tr > td) {
  padding-top: 12px;
  padding-bottom: 12px;
}

@media (max-width: 640px) {
  .list-table-card {
    margin-top: 20px;
  }

  .list-card-body {
    padding: 8px 12px 12px;
  }

  .list-card-head {
    padding-right: 12px;
    padding-left: 12px;
  }

  .list-toolbar-actions.px-4 {
    padding-right: 12px;
    padding-left: 12px;
  }
}
</style>


