<script lang="ts" setup>
import type { StatisticApi } from '#/api/oam/statistic';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAlarmStatPage } from '#/api/oam/statistic';
import { $t } from '#/locales';

defineOptions({ name: 'StatisticalAlarm' });

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'powerstationname',
      label: $t('statistical.alarm.powerstationname'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<StatisticApi.AlarmStatRow> = {
  columns: [
    {
      field: 'powerstationname',
      fixed: 'left',
      title: $t('statistical.alarm.powerstationname'),
      width: 170,
    },
    {
      field: 'timerange',
      title: $t('statistical.alarm.timerange'),
      width: 120,
    },
    {
      align: 'right',
      field: 'acfault',
      title: $t('statistical.alarm.acfault'),
      width: 100,
    },
    {
      align: 'right',
      field: 'optimizerFault',
      title: $t('statistical.alarm.optimizerFault'),
      width: 110,
    },
    {
      align: 'right',
      field: 'esfault',
      title: $t('statistical.alarm.esfault'),
      width: 100,
    },
    {
      align: 'right',
      field: 'faultWarning',
      title: $t('statistical.alarm.faultWarning'),
      width: 100,
    },
    {
      align: 'right',
      field: 'environmentalAbnormal',
      title: $t('statistical.alarm.environmentalAbnormal'),
      width: 100,
    },
    {
      align: 'right',
      field: 'electricalFault',
      title: $t('statistical.alarm.electricalFault'),
      width: 100,
    },
    {
      align: 'right',
      field: 'dcfault',
      title: $t('statistical.alarm.dcfault'),
      width: 100,
    },
    {
      align: 'right',
      field: 'inverterFault',
      title: $t('statistical.alarm.inverterFault'),
      width: 110,
    },
    {
      align: 'right',
      field: 'offline',
      title: $t('statistical.alarm.offline'),
      width: 90,
    },
    {
      align: 'right',
      className: 'font-bold',
      field: 'alarmsum',
      title: $t('statistical.alarm.alarmsum'),
      width: 100,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getAlarmStatPage({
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
      <Grid table-title="" />
    </div>
  </Page>
</template>
