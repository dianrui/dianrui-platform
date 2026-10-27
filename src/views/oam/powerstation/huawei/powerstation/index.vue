<script lang="ts" setup>
import type { HuaweiApi } from '#/api/oam/powerstation/huawei';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getHuaweiStations } from '#/api/oam/powerstation/huawei';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationHuaweiPowerstation' });

const HM = 'powerstation.huawei';

const statusColor: Record<string, string> = {
  Normal: 'success',
  Offline: 'error',
};

const gridOptions: VxeTableGridOptions<HuaweiApi.HuaweiStation> = {
  columns: [
    { field: 'name', title: $t(`${HM}.name`), width: 220 },
    { field: 'sn', title: $t(`${HM}.sn`), width: 160 },
    { field: 'province', title: $t('sysconfig.onlinePrice.province'), width: 120 },
    { field: 'capacity', title: $t(`${HM}.capacity`), width: 150 },
    {
      field: 'status',
      slots: { default: 'status' },
      title: $t(`${HM}.status`),
      width: 110,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async () => {
        const list = (await getHuaweiStations()) ?? [];
        return { items: list, total: list.length };
      },
    },
  },
  rowConfig: { keyField: 'id' },
  toolbarConfig: { custom: true, refresh: true, zoom: true },
};

const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

async function handleSync() {
  await gridApi.query();
  message.success($t(`${HM}.syncSuccess`));
}
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card h-full rounded-md p-3">
      <Grid table-title="">
        <template #toolbar-actions>
          <Button type="primary" @click="handleSync">
            {{ $t(`${HM}.sync`) }}
          </Button>
        </template>
        <template #status="{ row }">
          <Tag :color="statusColor[row.status] || 'default'">
            {{ $t(`powerstation.enum.alarmstate.${row.status}`) }}
          </Tag>
        </template>
      </Grid>
    </div>
  </Page>
</template>
