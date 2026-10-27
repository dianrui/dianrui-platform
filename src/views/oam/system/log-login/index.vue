<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { Page } from '@vben/common-ui';

import { Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getLoginLogPage } from '#/api/oam/system';
import { $t } from '#/locales';

defineOptions({ name: 'SystemLogLogin' });

const loginTypeOptions = [
  { label: $t('system.enum.loginType.sys'), value: 'sys' },
  { label: $t('system.enum.loginType.wx'), value: 'wx' },
  { label: $t('system.enum.loginType.app'), value: 'app' },
];

const stateColor: Record<string, string> = {
  '0': 'green',
  '1': 'red',
};

function loginTypeText(value: string) {
  const map: Record<string, string> = {
    app: $t('system.enum.loginType.app'),
    sys: $t('system.enum.loginType.sys'),
    wx: $t('system.enum.loginType.wx'),
  };
  return map[value] ?? value;
}

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'loginUsername',
      label: $t('system.logLogin.loginUsername'),
    },
    {
      component: 'Input',
      fieldName: 'fullName',
      label: $t('system.logLogin.fullName'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: loginTypeOptions,
      },
      fieldName: 'loginType',
      label: $t('system.logLogin.loginType'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<SystemApi.LoginLogRow> = {
  columns: [
    {
      field: 'fullName',
      fixed: 'left',
      title: $t('system.logLogin.fullName'),
      width: 100,
    },
    {
      field: 'loginUsername',
      title: $t('system.logLogin.loginUsername'),
      width: 120,
    },
    {
      field: 'state',
      slots: { default: 'state' },
      title: $t('system.logLogin.state'),
      width: 100,
    },
    {
      field: 'errorMsg',
      minWidth: 160,
      showOverflow: true,
      title: $t('system.logLogin.errorMsg'),
    },
    {
      field: 'loginIp',
      title: $t('system.logLogin.loginIp'),
      width: 130,
    },
    {
      field: 'loginType',
      slots: { default: 'loginType' },
      title: $t('system.logLogin.loginType'),
      width: 110,
    },
    {
      field: 'loginTime',
      title: $t('system.logLogin.loginTime'),
      width: 160,
    },
    {
      field: 'tenantName',
      title: $t('system.logLogin.tenantName'),
      width: 140,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getLoginLogPage({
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
        <template #state="{ row }">
          <Tag :color="stateColor[row.state] || 'default'">
            {{ $t(`system.enum.status.${row.state}`) }}
          </Tag>
        </template>
        <template #loginType="{ row }">
          {{ loginTypeText(row.loginType) }}
        </template>
      </Grid>
    </div>
  </Page>
</template>
