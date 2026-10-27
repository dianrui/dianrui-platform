<script lang="ts" setup>
import type { AlarmApi } from '#/api/oam/alarm';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAlarmClassPage } from '#/api/oam/alarm';
import { $t } from '#/locales';

defineOptions({ name: 'AlarmClassification' });

/** 告警级别取值为中文本身 */
const LEVEL_VALUES = ['严重', '重要', '一般'] as const;

const levelColor: Record<string, string> = {
  一般: 'blue',
  重要: 'orange',
  严重: 'red',
};

function levelText(value: string) {
  const map: Record<string, string> = {
    一般: $t('alarm.enum.level.general'),
    严重: $t('alarm.enum.level.severe'),
    重要: $t('alarm.enum.level.important'),
  };
  return map[value] ?? value;
}

const levelOptions = LEVEL_VALUES.map((value) => ({
  label: levelText(value),
  value,
}));

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'name',
      label: $t('alarm.classification.name'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: levelOptions,
      },
      fieldName: 'alarmLevel',
      label: $t('alarm.classification.alarmLevel'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<AlarmApi.AlarmClassRow> = {
  columns: [
    {
      field: 'name',
      fixed: 'left',
      title: $t('alarm.classification.name'),
      width: 170,
    },
    {
      field: 'alarmLevel',
      slots: { default: 'alarmLevel' },
      title: $t('alarm.classification.alarmLevel'),
      width: 110,
    },
    {
      field: 'category',
      title: $t('alarm.classification.category'),
      width: 110,
    },
    {
      field: 'inventoryObject',
      title: $t('alarm.classification.inventoryObject'),
      width: 100,
    },
    {
      field: 'measurementType',
      title: $t('alarm.classification.measurementType'),
      width: 120,
    },
    {
      field: 'measurementSeries',
      title: $t('alarm.classification.measurementSeries'),
      width: 120,
    },
    {
      field: 'parameterMeasurementType',
      title: $t('alarm.classification.parameterMeasurementType'),
      width: 120,
    },
    {
      field: 'operation',
      slots: { default: 'operation' },
      title: $t('alarm.classification.operation'),
      width: 80,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getAlarmClassPage({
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
        <template #alarmLevel="{ row }">
          <Tag :color="levelColor[row.alarmLevel] || 'default'">
            {{ levelText(row.alarmLevel) }}
          </Tag>
        </template>
        <template #operation>
          <span>-</span>
        </template>
      </Grid>
    </div>
  </Page>
</template>
