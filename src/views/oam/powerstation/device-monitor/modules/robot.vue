<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { watch } from 'vue';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenModal } from '@vben/common-ui';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { cleanRobotControl, getDryBrushRobot } from '#/api/oam/powerstation/monitor';
import { $t } from '#/locales';

import RobotReportModal from './robot-report-modal.vue';

defineOptions({ name: 'DeviceMonitorRobot' });

const props = defineProps<{ sn: string }>();

const DM = 'monitor.deviceMonitor';

const stateColor: Record<string, string> = {
  cleaning: 'processing',
  over: 'success',
};

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'RangePicker',
      componentProps: {
        valueFormat: 'YYYY-MM-DD',
      },
      fieldName: 'dateRange',
      label: $t(`${DM}.robot.date`),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
};

const gridOptions: VxeTableGridOptions<MonitorApi.RobotRecord> = {
  columns: [
    { type: 'seq', title: $t(`${DM}.robot.index`), width: 70 },
    {
      field: 'cleanState',
      slots: { default: 'cleanState' },
      title: $t(`${DM}.robot.status`),
      width: 120,
    },
    { field: 'cleanStartTime', title: $t(`${DM}.robot.startTime`), width: 180 },
    { field: 'cleanEndTime', title: $t(`${DM}.robot.endTime`), width: 180 },
    {
      field: 'editor',
      slots: { default: 'editor' },
      title: $t(`${DM}.robot.editor`),
      width: 110,
    },
  ],
  height: 'auto',
  keepSource: true,
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const { dateRange } = formValues as { dateRange?: string[] };
        const [beginTime, endTime] = dateRange ?? [];
        const body = await getDryBrushRobot({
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

const [RobotReport, robotReportApi] = useVbenModal({
  connectedComponent: RobotReportModal,
});

async function handleStartClean() {
  await cleanRobotControl(props.sn);
  message.success($t(`${DM}.robot.success`));
  gridApi.query();
}

function handleViewReport(row: MonitorApi.RobotRecord) {
  robotReportApi.setData({ id: row.id }).open();
}

watch(
  () => props.sn,
  () => gridApi.query(),
);
</script>

<template>
  <div class="flex h-full flex-col">
    <Grid class="min-h-0 flex-1" :table-title="''">
      <template #toolbar-actions>
        <Button type="primary" @click="handleStartClean">
          {{ $t(`${DM}.robot.start`) }}
        </Button>
      </template>
      <template #cleanState="{ row }">
        <Tag :color="stateColor[row.cleanState] || 'default'">
          {{ $t(`monitor.deviceMonitor.enum.cleanState.${row.cleanState}`) }}
        </Tag>
      </template>
      <template #editor="{ row }">
        <Button
          v-if="row.cleanState === 'over'"
          size="small"
          type="link"
          @click="handleViewReport(row)"
        >
          {{ $t(`${DM}.robot.report`) }}
        </Button>
      </template>
    </Grid>
    <RobotReport />
  </div>
</template>
