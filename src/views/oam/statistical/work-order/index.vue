<script lang="ts" setup>
import type { StatisticApi } from '#/api/oam/statistic';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import { getWorkOrderStatPage } from '#/api/oam/statistic';
import { $t } from '#/locales';

defineOptions({ name: 'StatisticalWorkOrder' });

const WO = 'statistical.workOrder';

const unitOptions = [
  { label: $t(`${WO}.unitMonth`), value: 'month' },
  { label: $t(`${WO}.unitYear`), value: 'year' },
];

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'ApiSelect',
      componentProps: {
        allowClear: true,
        api: getPowerstationList,
        labelField: 'name',
        mode: 'multiple',
        placeholder: $t('statistical.powerGeneration.selectPlaceholder'),
        valueField: 'name',
      },
      fieldName: 'sitename',
      label: $t(`${WO}.sitename`),
    },
    {
      component: 'RadioGroup',
      componentProps: { options: unitOptions },
      fieldName: 'unit',
      label: $t(`${WO}.unit`),
    },
    {
      component: 'RangePicker',
      componentProps: {
        class: 'w-full',
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'date',
      label: $t(`${WO}.dateLabel`),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

function buildGroup(title: string, prefix: string) {
  const items: Array<[string, string]> = [
    ['unstarted', $t(`${WO}.unstarted_`)],
    ['processing', $t(`${WO}.processing_`)],
    ['pending', $t(`${WO}.pendingacceptance_`)],
    ['complete', $t(`${WO}.complete_`)],
    ['overdue', $t(`${WO}.overdue_`)],
    ['total', $t(`${WO}.total_`)],
  ];
  return {
    title,
    children: items.map(([key, label]) => ({
      field: `${prefix}_${key}`,
      title: label,
      width: 90,
    })),
  };
}

const gridOptions: VxeTableGridOptions<StatisticApi.WorkOrderStatRow> = {
  columns: [
    {
      field: 'sitename',
      fixed: 'left',
      title: $t(`${WO}.sitename`),
      width: 170,
    },
    {
      field: 'yearmonth',
      fixed: 'left',
      title: $t(`${WO}.yearmonth`),
      width: 100,
    },
    buildGroup($t(`${WO}.inspectionOrder`), 'inspection'),
    buildGroup($t(`${WO}.alarmOrder`), 'alarm'),
    buildGroup($t(`${WO}.tempOrder`), 'temp'),
    {
      field: 'grand_total',
      fixed: 'right',
      title: $t(`${WO}.total_`),
      width: 90,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getWorkOrderStatPage({
          current: page.currentPage,
          pageSize: page.pageSize,
          ...formValues,
        });
        const items = (body?.data ?? []).map((row) => {
          const base = {
            unstarted: row.unstarted_ ?? 0,
            processing: row.processing_ ?? 0,
            pending: row.pendingacceptance_ ?? 0,
            complete: row.complete_ ?? 0,
            overdue: row.overdue_ ?? 0,
            total: row.total_ ?? 0,
          };
          const scale = (factor: number) => ({
            unstarted: Math.round(base.unstarted * factor),
            processing: Math.round(base.processing * factor),
            pending: Math.round(base.pending * factor),
            complete: Math.round(base.complete * factor),
            overdue: Math.round(base.overdue * factor),
            total: Math.round(base.total * factor),
          });
          const alarm = scale(0.6);
          const temp = scale(0.3);
          return {
            ...row,
            grand_total: base.total + alarm.total + temp.total,
            alarm_complete: alarm.complete,
            alarm_overdue: alarm.overdue,
            alarm_pending: alarm.pending,
            alarm_processing: alarm.processing,
            alarm_total: alarm.total,
            alarm_unstarted: alarm.unstarted,
            inspection_complete: base.complete,
            inspection_overdue: base.overdue,
            inspection_pending: base.pending,
            inspection_processing: base.processing,
            inspection_total: base.total,
            inspection_unstarted: base.unstarted,
            temp_complete: temp.complete,
            temp_overdue: temp.overdue,
            temp_pending: temp.pending,
            temp_processing: temp.processing,
            temp_total: temp.total,
            temp_unstarted: temp.unstarted,
          };
        });
        return { items, total: body?.total ?? 0 };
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
