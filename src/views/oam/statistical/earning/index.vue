<script lang="ts" setup>
import type { StatisticApi } from '#/api/oam/statistic';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getEarningPage } from '#/api/oam/statistic';
import { $t } from '#/locales';

defineOptions({ name: 'StatisticalEarning' });

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'sitename',
      label: $t('statistical.earning.sitename'),
    },
    {
      component: 'Input',
      fieldName: 'datetime',
      label: $t('statistical.earning.datetime'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<StatisticApi.EarningRow> = {
  columns: [
    {
      field: 'sitename',
      fixed: 'left',
      title: $t('statistical.earning.sitename'),
      width: 150,
    },
    {
      field: 'datetime',
      title: $t('statistical.earning.datetime'),
      width: 100,
    },
    {
      field: 'generatedenergy',
      title: $t('statistical.earning.generatedenergy'),
      width: 110,
    },
    {
      field: 'generateelectricitydays',
      title: $t('statistical.earning.generateelectricitydays'),
      width: 100,
    },
    {
      field: 'electricityconsumption',
      title: $t('statistical.earning.electricityconsumption'),
      width: 110,
    },
    {
      field: 'givenenergy',
      title: $t('statistical.earning.givenenergy'),
      width: 110,
    },
    {
      field: 'onlineenergy',
      title: $t('statistical.earning.onlineenergy'),
      width: 110,
    },
    {
      field: 'systemloss',
      title: $t('statistical.earning.systemloss'),
      width: 110,
    },
    {
      field: 'matching',
      title: $t('statistical.earning.matching'),
      width: 100,
    },
    {
      field: 'greenelectricityratio',
      title: $t('statistical.earning.greenelectricityratio'),
      width: 110,
    },
    {
      field: 'givenearning',
      title: $t('statistical.earning.givenearning'),
      width: 110,
    },
    {
      field: 'onlineearning',
      title: $t('statistical.earning.onlineearning'),
      width: 110,
    },
    {
      field: 'subsidiesearning',
      title: $t('statistical.earning.subsidiesearning'),
      width: 110,
    },
    {
      className: 'font-bold',
      field: 'totalearning',
      title: $t('statistical.earning.totalearning'),
      width: 120,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getEarningPage({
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
