<script lang="ts" setup>
import type { StatisticApi } from '#/api/oam/statistic';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { onMounted } from 'vue';

import { Page } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import { getEmissionPage } from '#/api/oam/statistic';
import { $t } from '#/locales';

defineOptions({ name: 'StatisticalEmissionReduction' });

const EM = 'statistical.emission';

const unitOptions = [
  { label: $t(`${EM}.unitDay`), value: 'day' },
  { label: $t(`${EM}.unitMonth`), value: 'month' },
  { label: $t(`${EM}.unitYear`), value: 'year' },
];

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: [],
        placeholder: $t(`${EM}.selectPlaceholder`),
      },
      fieldName: 'area',
      label: $t(`${EM}.area`),
    },
    {
      component: 'RadioGroup',
      componentProps: { options: unitOptions },
      fieldName: 'unit',
      label: $t(`${EM}.unit`),
    },
    {
      component: 'RangePicker',
      componentProps: {
        class: 'w-full',
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'date',
      label: $t(`${EM}.dateLabel`),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<StatisticApi.EmissionRow> = {
  columns: [
    {
      field: 'name',
      fixed: 'left',
      title: $t(`${EM}.name`),
      width: 170,
    },
    {
      field: 'area',
      title: $t(`${EM}.areaColumn`),
      width: 120,
    },
    {
      field: 'totalGeneration',
      title: $t(`${EM}.totalGeneration`),
      width: 150,
    },
    {
      field: 'co2Reduction',
      title: $t(`${EM}.co2Reduction`),
      width: 150,
    },
    {
      field: 'coalReduction',
      title: $t(`${EM}.coalReduction`),
      width: 150,
    },
    {
      field: 'treeEquivalence',
      title: $t(`${EM}.treeEquivalence`),
      width: 140,
    },
    {
      field: 'time',
      title: $t(`${EM}.time`),
      width: 150,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getEmissionPage({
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

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

onMounted(async () => {
  const list = (await getPowerstationList()) ?? [];
  const provinces = [
    ...new Set(list.map((s: any) => s.province).filter(Boolean)),
  ].map((province) => ({ label: province, value: province }));
  provinces.push({ label: '其他', value: '其他' });
  gridApi.formApi?.updateSchema?.([
    {
      componentProps: { allowClear: true, options: provinces },
      fieldName: 'area',
    },
  ]);
});
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card h-full rounded-md p-3">
      <Grid table-title="" />
    </div>
  </Page>
</template>
