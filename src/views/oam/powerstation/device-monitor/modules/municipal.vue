<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { watch } from 'vue';

import { Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getDetectorRecord } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

defineOptions({ name: 'DeviceMonitorMunicipal' });

const props = defineProps<{ sn: string }>();

const DM = 'monitor.deviceMonitor';

const stateColor: Record<string, string> = {
  Alarm: 'warning',
  Normal: 'success',
  Offline: 'error',
};

const alarmStateOptions = [
  { label: $t('monitor.enum.alarmState.Normal'), value: 'Normal' },
  { label: $t('monitor.enum.alarmState.Alarm'), value: 'Alarm' },
  { label: $t('monitor.enum.alarmState.Offline'), value: 'Offline' },
];

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: alarmStateOptions,
      },
      fieldName: 'alarmState',
      label: $t(`${DM}.municipalElectricity.status`),
    },
    {
      component: 'RangePicker',
      componentProps: {
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'dateRange',
      label: $t(`${DM}.municipalElectricity.date`),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
};

const gridOptions: VxeTableGridOptions<MonitorApi.DetectorRecord> = {
  columns: [
    { type: 'seq', title: $t(`${DM}.municipalElectricity.index`), width: 70 },
    {
      field: 'alarmState',
      slots: { default: 'alarmState' },
      title: $t(`${DM}.municipalElectricity.status`),
      width: 140,
    },
    { field: 'statusChangeTime', title: $t(`${DM}.municipalElectricity.time`) },
  ],
  height: 'auto',
  keepSource: true,
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const { alarmState, dateRange } = formValues as {
          alarmState?: string;
          dateRange?: string[];
        };
        const [beginTime, endTime] = dateRange ?? [];
        const body = await getDetectorRecord({
          alarmState,
          beginTime,
          current: page.currentPage,
          endTime,
          pageSize: page.pageSize,
          sn: props.sn,
        });
        return { items: body?.data ?? [], total: body?.total ?? 0 };
      },
    },
  },
  rowConfig: { keyField: 'id' },
  toolbarConfig: { custom: true, refresh: true, zoom: true },
};

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions,
  gridOptions,
});

watch(
  () => props.sn,
  () => gridApi.query(),
);
</script>

<template>
  <Grid table-title="">
    <template #alarmState="{ row }">
      <Tag :color="stateColor[row.alarmState] || 'default'">
        {{ $t(`monitor.enum.alarmState.${row.alarmState}`) }}
      </Tag>
    </template>
  </Grid>
</template>
