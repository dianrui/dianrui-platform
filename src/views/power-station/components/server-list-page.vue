<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type { ListPageConfig } from './types';

import { computed, h, ref, watch } from 'vue';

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

import FilterBar from './filter-bar.vue';

/**
 * 服务端分页版列表壳
 *
 * 与共享的 `components/list-page-view.vue` 保持完全相同的视觉结构，区别只在数据行为：
 * - 表格数据由页面按 current/pageSize 从真实接口获取，本组件不再本地过滤 / 切片；
 * - 分页总数、页码、每页条数、页签、筛选条件由页面持有（v-model），本组件只抛事件；
 * - 筛选栏的「查询 / 重置」向页面抛出事件，由页面重新请求。
 *
 * 共享组件在本任务范围内不可修改，故在页面目录内提供同 UI 的实现。
 */
const props = withDefaults(
  defineProps<{
    config: ListPageConfig;
    /** 表格 loading */
    loading?: boolean;
    /** 服务端返回的总条数 */
    total?: number;
  }>(),
  {
    loading: false,
    total: 0,
  },
);

const emit = defineEmits<{
  action: [key: string];
  'icon-action': [key: string];
  'page-change': [page: number, size: number];
  refresh: [];
  reset: [];
  'row-action': [key: string, row: any];
  search: [];
  'toolbar-action': [key: string, rows: any[]];
}>();

/** 筛选条件模型，由页面持有以便拼装查询参数 */
const filters = defineModel<Record<string, any>>('filters', {
  default: () => ({}),
});
/** 当前页 / 每页条数，由页面持有并驱动请求 */
const page = defineModel<number>('page', { default: 1 });
const pageSize = defineModel<number>('pageSize', { default: 10 });
/** 页签，由页面持有（切换后重新请求） */
const activeTab = defineModel<string>('activeTab', { default: '' });

const selectedRowKeys = ref<Array<number | string>>([]);
const tableSize = ref<'middle' | 'small'>('small');

watch(
  () => [page.value, props.total],
  () => {
    selectedRowKeys.value = [];
  },
);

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

watch(activeTab, () => {
  selectedRowKeys.value = [];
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
  emit('search');
}

function handleReset() {
  emit('reset');
}

function handlePageChange(nextPage: number, nextSize: number) {
  emit('page-change', nextPage, nextSize);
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
      v-model="filters"
      :fields="config.filters"
      :loading="loading"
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
          :data-source="config.rows"
          :loading="loading"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="false"
          :row-key="config.rowKey ?? 'id'"
          :row-selection="rowSelection"
          :scroll="config.scrollX ? { x: config.scrollX } : undefined"
          :size="tableSize"
        />

        <div class="flex justify-end border-t border-border pt-4">
          <Pagination
            :current="page"
            :page-size="pageSize"
            :page-size-options="['10', '20', '50']"
            :show-size-changer="true"
            :show-total="
              (total: number, range: number[]) =>
                `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`
            "
            :total="total"
            @change="handlePageChange"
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

