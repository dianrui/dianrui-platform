<script lang="ts" setup>
import type { AlarmApi } from '#/api/oam/alarm';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAlarmMappingPage } from '#/api/oam/alarm';
import { $t } from '#/locales';

defineOptions({ name: 'AlarmClassificationMapping' });

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'name',
      label: $t('alarm.mapping.name'),
    },
    {
      component: 'Input',
      fieldName: 'deviceModel',
      label: $t('alarm.mapping.deviceModel'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<AlarmApi.AlarmMappingRow> = {
  columns: [
    {
      field: 'alarmId',
      fixed: 'left',
      title: $t('alarm.mapping.alarmId'),
      width: 100,
    },
    {
      field: 'deviceModel',
      title: $t('alarm.mapping.deviceModel'),
      width: 150,
    },
    {
      field: 'name',
      title: $t('alarm.mapping.name'),
      width: 170,
    },
    {
      field: 'alarmFaultClassificationId',
      title: $t('alarm.mapping.alarmFaultClassificationId'),
      width: 130,
    },
    {
      field: 'inventoryObject',
      title: $t('alarm.mapping.inventoryObject'),
      width: 100,
    },
    {
      field: 'category',
      title: $t('alarm.mapping.category'),
      width: 110,
    },
    {
      field: 'alarmLevelDesc',
      title: $t('alarm.mapping.alarmLevelDesc'),
      width: 110,
    },
    {
      field: 'operation',
      slots: { default: 'operation' },
      title: $t('alarm.mapping.operation'),
      width: 80,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getAlarmMappingPage({
          current: page.currentPage,
          pageSize: page.pageSize,
          ...formValues,
        });
        return { items: body?.data ?? [], total: body?.total ?? 0 };
      },
    },
  },
  rowConfig: { keyField: 'id' },
  toolbarConfig: { custom: true, refresh: true, zoom: true },
};

const [Grid] = useVbenVxeGrid({ formOptions, gridOptions });
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card h-full rounded-md p-3">
      <Grid table-title="">
        <template #operation>
          <span>-</span>
        </template>
      </Grid>
    </div>
  </Page>
</template>
