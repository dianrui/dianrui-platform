<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getActionLogPage } from '#/api/oam/system';
import { $t } from '#/locales';

defineOptions({ name: 'SystemLogAction' });

const statusOptions = [
  { label: $t('system.enum.status.0'), value: '0' },
  { label: $t('system.enum.status.1'), value: '1' },
];

const statusColor: Record<string, string> = {
  '0': 'green',
  '1': 'red',
};

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'title',
      label: $t('system.logAction.operModule'),
    },
    {
      component: 'Input',
      fieldName: 'operName',
      label: $t('system.logAction.operName'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: statusOptions,
      },
      fieldName: 'status',
      label: $t('system.logAction.status'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<SystemApi.ActionLogRow> = {
  columns: [
    {
      field: 'title',
      fixed: 'left',
      title: $t('system.logAction.operModule'),
      width: 140,
    },
    {
      field: 'status',
      slots: { default: 'status' },
      title: $t('system.logAction.status'),
      width: 100,
    },
    {
      field: 'errorMsg',
      minWidth: 160,
      showOverflow: true,
      title: $t('system.logAction.errorMsg'),
    },
    {
      field: 'method',
      title: $t('system.logAction.method'),
      width: 140,
    },
    {
      field: 'operParam',
      minWidth: 220,
      showOverflow: true,
      title: $t('system.logAction.operParam'),
    },
    {
      field: 'operTime',
      title: $t('system.logAction.operTime'),
      width: 160,
    },
    {
      field: 'operName',
      title: $t('system.logAction.operName'),
      width: 110,
    },
    {
      field: 'operIp',
      title: $t('system.logAction.operIp'),
      width: 130,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getActionLogPage({
          current: page.currentPage,
          pageSize: page.pageSize,
          ...formValues,
        });
        return { items: body?.data ?? [], total: body?.total ?? 0 };
      },
    },
  },
  toolbarConfig: { custom: true, refresh: true, zoom: true },
};

const [Grid] = useVbenVxeGrid({ formOptions, gridOptions });
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card h-full rounded-md p-3">
      <Grid table-title="">
        <template #status="{ row }">
          <Tag :color="statusColor[row.status] || 'default'">
            {{ $t(`system.enum.status.${row.status}`) }}
          </Tag>
        </template>
      </Grid>
    </div>
  </Page>
</template>
