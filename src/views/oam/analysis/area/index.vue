<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAreaPage } from '#/api/oam/analysis';
import { $t } from '#/locales';

defineOptions({ name: 'AnalysisArea' });

const cleanColor: Record<string, string> = {
  是: 'green',
  否: 'default',
};

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'siteName',
      label: $t('analysis.area.siteName'),
    },
    {
      component: 'Input',
      fieldName: 'month',
      label: $t('analysis.area.month'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<AnalysisApi.AreaRow> = {
  columns: [
    {
      field: "siteName",
      fixed: "left",
      title: $t("analysis.area.siteName"),
      width: 170,
    },
    {
      field: 'provincecitydistrict',
      title: $t('analysis.area.provincecitydistrict'),
      width: 150,
    },
    {
      field: 'areaHour',
      title: $t('analysis.area.areaHour'),
      width: 160,
    },
    {
      field: 'installcapacity',
      title: $t('analysis.area.installcapacity'),
      width: 130,
    },
    {
      field: 'powerGeneration',
      title: $t('analysis.area.powerGeneration'),
      width: 130,
    },
    {
      field: 'fullLoadHour',
      title: $t('analysis.area.fullLoadHour'),
      width: 160,
    },
    {
      field: 'exceptionPowerGeneration',
      title: $t('analysis.area.exceptionPowerGeneration'),
      width: 130,
    },
    {
      field: 'lastCleanDate',
      title: $t('analysis.area.lastCleanDate'),
      width: 120,
    },
    {
      field: 'finalHealth',
      title: $t('analysis.area.finalHealth'),
      width: 130,
    },
    {
      field: 'DoYouRecommendCleaning',
      slots: { default: 'cleaning' },
      title: $t('analysis.area.DoYouRecommendCleaning'),
      width: 120,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getAreaPage({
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
        <template #cleaning="{ row }">
          <Tag :color="cleanColor[row.DoYouRecommendCleaning] || 'default'">
            {{ row.DoYouRecommendCleaning }}
          </Tag>
        </template>
      </Grid>
    </div>
  </Page>
</template>
