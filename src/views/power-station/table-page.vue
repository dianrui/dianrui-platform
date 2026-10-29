<script lang="ts" setup>
import type { ActionItem, ListPageConfig } from './components/types';

import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { message, Modal } from 'ant-design-vue';

import ListPageView from './components/list-page-view.vue';
import ServerListPage from './components/server-list-page.vue';
import { tablePageConfigs } from './config/table-pages';
import { queryActionLogPage, queryLoginLogPage } from './log-api';
import { deleteOnlinePrice, queryOnlinePricePage } from './online-price-api';

defineOptions({ name: 'PowerStationTablePage' });

const route = useRoute();
const router = useRouter();

const fallbackConfig: ListPageConfig = {
  title: '页面',
  columns: [],
  rows: [],
};

const baseConfig = computed<ListPageConfig>(
  () => tablePageConfigs[String(route.name)] ?? fallbackConfig,
);

/** 已接真实接口的配置驱动页面：走服务端分页 */
const SERVER_FETCHERS: Record<
  string,
  (params: Record<string, any>) => Promise<{ items: any[]; total: number }>
> = {
  SystemLogAction: queryActionLogPage,
  SystemLogLogin: queryLoginLogPage,
  SysConfigOnlinePrice: queryOnlinePricePage,
};

const serverFetcher = computed(() => SERVER_FETCHERS[String(route.name)]);

const rows = ref<any[]>([]);

const serverRows = ref<any[]>([]);
const serverTotal = ref(0);
const serverLoading = ref(false);
const serverPage = ref(1);
const serverPageSize = ref(10);
const serverFilters = ref<Record<string, any>>({});

async function loadServerRows() {
  const fetcher = serverFetcher.value;
  if (!fetcher) return;
  serverLoading.value = true;
  try {
    const result = await fetcher({
      ...serverFilters.value,
      current: serverPage.value,
      pageSize: serverPageSize.value,
    });
    serverRows.value = result.items;
    serverTotal.value = result.total;
  } finally {
    serverLoading.value = false;
  }
}

function handleServerSearch() {
  serverPage.value = 1;
  loadServerRows();
}

function handleServerReset() {
  serverFilters.value = {};
  serverPage.value = 1;
  loadServerRows();
}

function handleServerPageChange(page: number, size: number) {
  serverPage.value = page;
  serverPageSize.value = size;
  loadServerRows();
}

onMounted(() => {
  if (serverFetcher.value) {
    loadServerRows();
  }
});

watch(
  baseConfig,
  (config) => {
    rows.value = config.rows.map((item) => ({ ...item }));
    serverRows.value = [];
    serverTotal.value = 0;
    serverPage.value = 1;
    serverFilters.value = {};
    if (serverFetcher.value) {
      loadServerRows();
    }
  },
  { immediate: true },
);

const config = computed<ListPageConfig>(() => ({
  ...baseConfig.value,
  rows: serverFetcher.value ? serverRows.value : rows.value,
}));

function actionLabel(list: ActionItem[] | undefined, key: string) {
  return list?.find((item) => item.key === key)?.label ?? key;
}

function handleCreate() {
  if (serverFetcher.value) {
    message.info('该页面暂未提供新建表单，请在原站新建');
    return;
  }
  if (config.value.createPath) {
    router.push(config.value.createPath);
    return;
  }
  const template = rows.value[0] ?? {};
  const newRow = { ...template, id: Date.now() };
  if (typeof newRow.name === 'string') {
    newRow.name = `${newRow.name}（新增）`;
  }
  if (typeof newRow.sn === 'string') {
    newRow.sn = `${newRow.sn}-NEW`;
  }
  rows.value = [newRow, ...rows.value];
  message.success('新建成功（演示数据）');
}

function handleHeaderAction(key: string) {
  if (key === 'create') {
    handleCreate();
    return;
  }
  message.success(`${actionLabel(baseConfig.value.headerActions, key)}已完成`);
}

function handleToolbarAction(key: string, selectedRows: any[]) {
  if (key === 'batch-delete') {
    if (selectedRows.length === 0) {
      message.warning('请先选择数据');
      return;
    }
    Modal.confirm({
      cancelText: '取消',
      content: `确定删除选中的 ${selectedRows.length} 条数据吗？`,
      okText: '删除',
      okType: 'danger',
      onOk: () => {
        const ids = new Set(selectedRows.map((item) => item.id));
        rows.value = rows.value.filter((item) => !ids.has(item.id));
        message.success('删除成功');
      },
      title: '批量删除',
    });
    return;
  }

  if (['batch-confirm', 'batch-sync', 'batch-update'].includes(key)) {
    if (selectedRows.length === 0) {
      message.warning('请先选择数据');
      return;
    }
    message.success(
      `${actionLabel(baseConfig.value.toolbarActions, key)}成功，共 ${selectedRows.length} 条`,
    );
    return;
  }

  message.success(`${actionLabel(baseConfig.value.toolbarActions, key)}已完成`);
}

function handleRowAction(key: string, row: any) {
  // 服务端分页页面：删除走真实接口
  if (serverFetcher.value && key === 'delete') {
    Modal.confirm({
      cancelText: '取消',
      content: '确定删除这条数据吗？删除后不可恢复。',
      okText: '删除',
      okType: 'danger',
      onOk: async () => {
        await deleteOnlinePrice(String(row.id));
        message.success('删除成功');
        await loadServerRows();
      },
      title: '删除确认',
    });
    return;
  }

  if (key === 'edit' && config.value.editPath) {
    router.push({
      path: config.value.editPath.replace(':id', String(row.id)),
      state: { device: row },
    });
    return;
  }

  if (key === 'delete') {
    Modal.confirm({
      cancelText: '取消',
      content: '确定删除这条数据吗？删除后不可恢复。',
      okText: '删除',
      okType: 'danger',
      onOk: () => {
        rows.value = rows.value.filter((item) => item.id !== row.id);
        message.success('删除成功');
      },
      title: '删除确认',
    });
    return;
  }

  if (key === 'reset-password') {
    Modal.success({
      content: '重置后的初始密码为：Aa123456',
      title: '密码重置成功',
    });
    return;
  }

  message.success(
    `已打开${key === 'view' ? '查看' : '编辑'}：${row.name ?? row.sn ?? row.id}`,
  );
}

function handleRefresh() {
  if (serverFetcher.value) {
    loadServerRows();
    return;
  }
  message.success('刷新成功');
}

function handleIconAction(key: string) {
  if (key === 'export') {
    message.success('导出成功');
    return;
  }
  message.info('列设置功能演示');
}
</script>

<template>
  <ServerListPage
    v-if="serverFetcher"
    v-model:filters="serverFilters"
    v-model:page="serverPage"
    v-model:page-size="serverPageSize"
    :config="config"
    :loading="serverLoading"
    :total="serverTotal"
    @action="handleHeaderAction"
    @icon-action="handleIconAction"
    @page-change="handleServerPageChange"
    @refresh="handleRefresh"
    @reset="handleServerReset"
    @row-action="handleRowAction"
    @search="handleServerSearch"
  />
  <ListPageView
    v-else
    :config="config"
    @action="handleHeaderAction"
    @icon-action="handleIconAction"
    @refresh="handleRefresh"
    @row-action="handleRowAction"
    @toolbar-action="handleToolbarAction"
  />
</template>


