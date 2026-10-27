<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getDictValuePage } from '#/api/oam/system';
import { $t } from '#/locales';

defineOptions({ name: 'DataDictionaryValue' });

const route = useRoute();
const router = useRouter();

/** 字典 key id（路由参数） */
const keyId = computed(() => String(route.params.keyId ?? ''));

const disabledColor: Record<string, string> = {
  '0': 'green',
  '1': 'red',
};

const defaultedColor: Record<string, string> = {
  '0': 'default',
  '1': 'blue',
};

const formOptions = {
  collapsed: false,
  schema: [
    {
      component: 'Input',
      fieldName: 'desc',
      label: $t('system.dictionaryValue.desc'),
    },
    {
      component: 'Input',
      fieldName: 'code',
      label: $t('system.dictionaryValue.code'),
    },
  ],
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

const gridOptions: VxeTableGridOptions<SystemApi.DictValueRow> = {
  columns: [
    {
      field: 'desc',
      fixed: 'left',
      title: $t('system.dictionaryValue.desc'),
      width: 170,
    },
    {
      field: 'code',
      title: $t('system.dictionaryValue.code'),
      width: 150,
    },
    {
      field: 'disabled',
      slots: { default: 'disabled' },
      title: $t('system.dictionaryValue.disabled'),
      width: 100,
    },
    {
      field: 'defaulted',
      slots: { default: 'defaulted' },
      title: $t('system.dictionaryValue.defaulted'),
      width: 100,
    },
    {
      field: 'sort',
      title: $t('system.dictionaryValue.sort'),
      width: 80,
    },
    {
      field: 'remark',
      minWidth: 160,
      title: $t('system.dictionaryValue.remark'),
    },
    {
      field: 'chargePerson',
      title: $t('system.dictionaryValue.chargePerson'),
      width: 100,
    },
    {
      field: 'chargeDate',
      title: $t('system.dictionaryValue.chargeDate'),
      width: 160,
    },
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }, formValues) => {
        const body = await getDictValuePage({
          current: page.currentPage,
          pageSize: page.pageSize,
          keyId: keyId.value,
          ...formValues,
        });
        return { items: body?.data ?? [], total: body?.total ?? 0 };
      },
    },
  },
  rowConfig: { keyField: 'id' },
  toolbarConfig: { custom: true, refresh: true, zoom: true },
};

const [Grid, gridApi] = useVbenVxeGrid({ formOptions, gridOptions });

// keep-alive 或路由参数变化时按新的 keyId 重新查询
watch(keyId, () => {
  gridApi.query();
});

function handleBack() {
  router.push('/System/dataDictionary');
}
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card h-full rounded-md p-3">
      <Grid table-title="">
        <template #toolbar-actions>
          <Button @click="handleBack">
            {{ $t('system.button.back') }}
          </Button>
        </template>
        <template #disabled="{ row }">
          <Tag :color="disabledColor[row.disabled] || 'default'">
            {{ $t(`system.enum.disabled.${row.disabled}`) }}
          </Tag>
        </template>
        <template #defaulted="{ row }">
          <Tag :color="defaultedColor[row.defaulted] || 'default'">
            {{ $t(`system.enum.defaulted.${row.defaulted}`) }}
          </Tag>
        </template>
      </Grid>
    </div>
  </Page>
</template>
