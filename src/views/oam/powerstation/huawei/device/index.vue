<script lang="ts" setup>
import type { HuaweiApi } from '#/api/oam/powerstation/huawei';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Button, message, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getHuaweiDevices } from '#/api/oam/powerstation/huawei';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationHuaweiDevice' });

const HM = 'powerstation.huawei';

const stateColor: Record<string, string> = {
  Alarm: 'warning',
  Normal: 'success',
  Offline: 'error',
};

const gridOptions: VxeTableGridOptions<HuaweiApi.HuaweiDevice> = {
  columns: [
    { field: 'station', title: $t(`${HM}.station`), width: 220 },
    { field: 'deviceName', title: $t(`${HM}.deviceName`), width: 160 },
    { field: 'deviceType', title: $t(`${HM}.deviceType`), width: 130 },
    { field: 'sn', title: $t(`${HM}.deviceSn`), width: 180 },
    {
      field: 'online',
      slots: { default: 'online' },
      title: $t(`${HM}.online`),
      width: 110,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async () => {
        const list = (await getHuaweiDevices()) ?? [];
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
            {{ $t(`${HM}.syncDevice`) }}
          </Button>
        </template>
        <template #online="{ row }">
          <Tag :color="stateColor[row.online] || 'default'">
            {{ $t(`powerstation.enum.alarmstate.${row.online}`) }}
          </Tag>
        </template>
      </Grid>
    </div>
  </Page>
</template>
