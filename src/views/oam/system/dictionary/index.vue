<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getDictKeyPage } from '#/api/oam/system';
import { $t } from '#/locales';

defineOptions({ name: 'DataDictionary' });

const router = useRouter();

const disabledColor: Record<string, string> = {
  '0': 'green',
  '1': 'red',
};

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'desc',
      label: $t('system.dictionary.desc'),
    },
    {
      component: 'Input',
      fieldName: 'code',
      label: $t('system.dictionary.code'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<SystemApi.DictKeyRow> = {
  columns: [
    {
      field: 'desc',
      fixed: 'left',
      title: $t('system.dictionary.desc'),
      width: 170,
    },
    {
      field: 'code',
      title: $t('system.dictionary.code'),
      width: 150,
    },
    {
      field: 'disabled',
      slots: { default: 'disabled' },
      title: $t('system.dictionary.disabled'),
      width: 100,
    },
    {
      field: 'createPerson',
      title: $t('system.dictionary.createPerson'),
      width: 100,
    },
    {
      field: 'createdDate',
      title: $t('system.dictionary.createdDate'),
      width: 160,
    },
    {
      field: 'chargePerson',
      title: $t('system.dictionary.chargePerson'),
      width: 100,
    },
    {
      field: 'chargeDate',
      title: $t('system.dictionary.chargeDate'),
      width: 160,
    },
    {
      field: 'operation',
      fixed: 'right',
      slots: { default: 'operation' },
      title: $t('system.dictionary.operation'),
      width: 110,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getDictKeyPage({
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

function handleViewData(row: SystemApi.DictKeyRow) {
  router.push(`/System/dataDictionaryValue/${row.id}`);
}
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card h-full rounded-md p-3">
      <Grid table-title="">
        <template #disabled="{ row }">
          <Tag :color="disabledColor[row.disabled] || 'default'">
            {{ $t(`system.enum.disabled.${row.disabled}`) }}
          </Tag>
        </template>
        <template #operation="{ row }">
          <Button size="small" type="link" @click="handleViewData(row)">
            {{ $t('system.dictionary.viewData') }}
          </Button>
        </template>
      </Grid>
    </div>
  </Page>
</template>
