<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type { ObjectiveApi } from '#/api/oam/statistic/objectives';

import { computed, h, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useWindowSize } from '@vueuse/core';

import {
  Button,
  Checkbox,
  DatePicker,
  Dropdown,
  Empty,
  Form,
  FormItem,
  Input,
  message,
  Select,
  Table,
} from 'ant-design-vue';

import { Download, Grip, RotateCw, Settings } from '@vben/icons';

import {
  getObjectivePersons,
  getObjectiveTargetPage,
} from '#/api/oam/statistic/objectives';
import { $t } from '#/locales';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'StatisticalOperationsObjectivesReport' });

const TS = 'statistical.objectivesReport';

const route = useRoute();
const router = useRouter();
const { height: windowHeight } = useWindowSize();

const loading = ref(false);
const exporting = ref(false);
const rows = ref<ObjectiveApi.TargetRow[]>([]);
const total = ref(0);
const persons = ref<ObjectiveApi.ResponsiblePerson[]>([]);
const density = ref<'middle' | 'small'>('middle');
const visibleGroups = reactive({ annual: true, months: true });

const filters = reactive<{
  chargeperson?: string;
  siteName?: string;
  year?: string;
}>({
  chargeperson: undefined,
  siteName: undefined,
  year: String(new Date().getFullYear()),
});

const tableScrollY = ref(520);
const tableWrap = ref<HTMLElement | null>(null);

function recalcTableHeight() {
  const el = tableWrap.value;
  if (!el) {
    return;
  }
  const top = el.getBoundingClientRect().top;
  tableScrollY.value = Math.max(
    240,
    Math.round(windowHeight.value - top - 148),
  );
}

const personOptions = computed(() =>
  persons.value.map((item) => ({
    label: item.fullName,
    value: item.fullName,
  })),
);

const num = (value: any) => (value === null || value === undefined ? 0 : Number(value));

/** 达成率：0 显示 0，其余按百分比着色 */
function renderProgress(value: any) {
  const rate = num(value);
  if (rate === 0) {
    return 0;
  }
  return h(
    'span',
    { style: { color: rate < 1 ? '#ff4d4f' : '#52c41a' } },
    `${Math.round(rate * 10000) / 100}%`,
  );
}

const sorterOf = (field: string) => (a: any, b: any) => num(a[field]) - num(b[field]);

const monthColumns = computed<TableColumnsType>(() => {
  if (!visibleGroups.months) {
    return [];
  }
  const list: TableColumnsType = [];
  for (let month = 1; month <= 12; month++) {
    const width = month >= 10 ? 100 : 90;
    const rateWidth = month >= 10 ? 108 : 100;
    list.push(
      {
        align: 'center',
        customRender: ({ text }: any) => Math.round((num(text) / 1000) * 100) / 100,
        dataIndex: `energyKwhMonth${month}`,
        key: `energyKwhMonth${month}`,
        sorter: sorterOf(`energyKwhMonth${month}`),
        title: $t(`${TS}.monthTarget`, { month }),
        width,
      },
      {
        align: 'center',
        customRender: ({ text }: any) => Math.round((num(text) / 1000) * 100) / 100,
        dataIndex: `energyKwhCurrentMonth${month}`,
        key: `energyKwhCurrentMonth${month}`,
        sorter: sorterOf(`energyKwhCurrentMonth${month}`),
        title: $t(`${TS}.monthActual`, { month }),
        width,
      },
      {
        align: 'center',
        customRender: ({ text }: any) => renderProgress(text),
        dataIndex: `progressMonth${month}`,
        key: `progressMonth${month}`,
        sorter: sorterOf(`progressMonth${month}`),
        title: $t(`${TS}.monthProgress`, { month }),
        width: rateWidth,
      },
    );
  }
  return list;
});

const annualColumns = computed<TableColumnsType>(() => {
  if (!visibleGroups.annual) {
    return [];
  }
  return [
    {
      align: 'center',
      customRender: ({ text }: any) => Math.round((num(text) / 1000) * 100) / 100,
      dataIndex: 'energyKwh',
      key: 'energyKwh',
      sorter: sorterOf('energyKwh'),
      title: $t(`${TS}.yearTarget`),
      width: 116,
    },
    {
      align: 'center',
      customRender: ({ text }: any) => Math.round((num(text) / 1000) * 100) / 100,
      dataIndex: 'energyKwhCurrentAsOfToday',
      key: 'energyKwhCurrentAsOfToday',
      sorter: sorterOf('energyKwhCurrentAsOfToday'),
      title: $t(`${TS}.yearActual`),
      width: 112,
    },
    {
      align: 'center',
      dataIndex: 'serviceHours',
      key: 'serviceHours',
      sorter: sorterOf('serviceHours'),
      title: $t(`${TS}.hoursTarget`),
      width: 116,
    },
    {
      align: 'center',
      dataIndex: 'energyKwhCurrentAsOfTodayServiceHours',
      key: 'energyKwhCurrentAsOfTodayServiceHours',
      sorter: sorterOf('energyKwhCurrentAsOfTodayServiceHours'),
      title: $t(`${TS}.hoursActual`),
      width: 112,
    },
    {
      align: 'center',
      customRender: ({ text }: any) => renderProgress(text),
      dataIndex: 'progressAsOfToday',
      defaultSortOrder: 'ascend',
      fixed: 'right',
      key: 'progressAsOfToday',
      sorter: sorterOf('progressAsOfToday'),
      title: $t(`${TS}.yearProgress`),
      width: 116,
    },
  ];
});

const columns = computed<TableColumnsType>(() => [
  {
    align: 'center',
    dataIndex: 'chargeperson',
    fixed: 'left',
    key: 'chargeperson',
    title: $t(`${TS}.manager`),
    width: 80,
  },
  {
    dataIndex: 'siteName',
    ellipsis: true,
    fixed: 'left',
    key: 'siteName',
    title: $t(`${TS}.station`),
    width: 220,
  },
  {
    align: 'center',
    customRender: ({ text }: any) => Math.round(num(text) * 100) / 100,
    dataIndex: 'installcapacity',
    key: 'installcapacity',
    sorter: sorterOf('installcapacity'),
    title: $t(`${TS}.capacity`),
    width: 90,
  },
  {
    align: 'center',
    customRender: ({ text }: any) => Math.round(num(text) * 100) / 100,
    dataIndex: 'investmentTotal',
    key: 'investmentTotal',
    sorter: sorterOf('investmentTotal'),
    title: $t(`${TS}.investment`),
    width: 110,
  },
  {
    align: 'center',
    customRender: ({ text }: any) => Math.round(num(text) * 100) / 100,
    dataIndex: 'costPerWatt',
    key: 'costPerWatt',
    sorter: sorterOf('costPerWatt'),
    title: $t(`${TS}.costPerWatt`),
    width: 88,
  },
  {
    align: 'center',
    dataIndex: 'numOfMonthsOnline',
    key: 'numOfMonthsOnline',
    sorter: (a: any, b: any) =>
      num(a.numOfMonthsOnline) - num(b.numOfMonthsOnline),
    title: $t(`${TS}.monthsOnline`),
    width: 90,
  },
  ...monthColumns.value,
  ...annualColumns.value,
]);

const tableScrollX = computed(() =>
  columns.value.reduce((sum, column: any) => sum + (Number(column.width) || 0), 0),
);

const pagination = computed(() => ({
  current: 1,
  pageSize: 9999,
  showSizeChanger: false,
  showTotal: (count: number) => `总共 ${count} 条`,
  total: total.value,
}));

const columnSettingItems = computed(() => [
  { key: 'months', label: '月度目标 / 完成 / 达成率（1-12 月）' },
  { key: 'annual', label: '年度汇总（发电目标 / 满发小时 / 完成率）' },
]);

function handleColumnSetting(key: string) {
  visibleGroups[key as 'annual' | 'months'] =
    !visibleGroups[key as 'annual' | 'months'];
}

async function loadPersons() {
  const list = (await getObjectivePersons()) ?? [];
  persons.value = list;
  const rawName = String(route.params.defaultFullName ?? '');
  // 菜单链接里带的是占位符（:defaultFullName），按未传处理
  const routeName = rawName.startsWith(':') ? '' : rawName;
  const matched = list.find((item) => item.fullName === routeName);
  filters.chargeperson =
    matched?.fullName ?? filters.chargeperson ?? list[0]?.fullName;
}

async function loadRows() {
  loading.value = true;
  try {
    const body = await getObjectiveTargetPage({
      chargeperson: filters.chargeperson,
      current: 1,
      pageSize: 9999,
      siteName: filters.siteName?.trim() || undefined,
      year: filters.year,
    });
    rows.value = (body?.data ?? []) as ObjectiveApi.TargetRow[];
    total.value = Number(body?.total ?? rows.value.length);
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  loadRows();
}

function handleReset() {
  filters.chargeperson = persons.value[0]?.fullName;
  filters.siteName = undefined;
  filters.year = String(new Date().getFullYear());
  loadRows();
}

function handleRefresh() {
  loadRows();
  message.success('刷新成功');
}

function toggleDensity() {
  density.value = density.value === 'small' ? 'middle' : 'small';
}

function exportCsv() {
  if (rows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  exporting.value = true;
  try {
    const header = columns.value.map((column: any) =>
      String(column.title ?? ''),
    );
    const fields = columns.value.map((column: any) => column.dataIndex);
    const body = rows.value.map((row) =>
      fields.map((field: string) => {
        const value = row[field];
        if (field.startsWith('progress')) {
          return `${Math.round(num(value) * 10000) / 100}%`;
        }
        return value ?? 0;
      }),
    );
    const csv = [header, ...body]
      .map((cells) =>
        cells
          .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
          .join(','),
      )
      .join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `运维目标报表-${filters.year ?? ''}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.success(`已导出 ${rows.value.length} 条数据`);
  } finally {
    exporting.value = false;
  }
}

onMounted(async () => {
  // 菜单链接中的 :defaultFullName 占位符替换为不带姓名的路径
  if (String(route.params.defaultFullName ?? '').startsWith(':')) {
    router.replace({ name: 'StatisticalOperationsObjectivesReport' }).catch(() => {});
  }
  await loadPersons();
  await loadRows();
  recalcTableHeight();
  window.addEventListener('resize', recalcTableHeight);
});

watch(windowHeight, recalcTableHeight);
</script>

<template>
  <OamTablePageLayout :title="$t(`${TS}.title`)">
    <template #filters>
      <Form layout="inline" class="objective-filter">
        <div class="objective-filter__row">
          <FormItem class="objective-filter__item" :label="$t(`${TS}.manager`)">
            <Select
              v-model:value="filters.chargeperson"
              :allow-clear="false"
              :options="personOptions"
              :placeholder="$t(`${TS}.manager`)"
            />
          </FormItem>
          <FormItem class="objective-filter__item" :label="$t(`${TS}.station`)">
            <Input
              v-model:value="filters.siteName"
              allow-clear
              placeholder="请输入"
              @press-enter="handleQuery"
            />
          </FormItem>
          <FormItem
            class="objective-filter__item objective-filter__item--year"
            :label="$t(`${TS}.year`)"
          >
            <DatePicker
              v-model:value="filters.year"
              allow-clear
              picker="year"
              value-format="YYYY"
            />
          </FormItem>
          <div class="filter-actions">
            <Button @click="handleReset">{{ $t(`${TS}.reset`) }}</Button>
            <Button :loading="loading" type="primary" @click="handleQuery">
              {{ $t(`${TS}.query`) }}
            </Button>
          </div>
        </div>
      </Form>
    </template>

    <template #toolbar>
      <div class="objective-toolbar">
        <Button :loading="exporting" type="primary" @click="exportCsv">
          <template #icon><Download class="size-4" /></template>
          {{ $t(`${TS}.export`) }}
        </Button>
        <div class="objective-toolbar__icons">
          <Button type="text" @click="handleRefresh">
            <RotateCw class="size-4" />
          </Button>
          <Button type="text" @click="toggleDensity">
            <Grip class="size-4" />
          </Button>
          <Dropdown :trigger="['click']" placement="bottomRight">
            <Button type="text">
              <Settings class="size-4" />
            </Button>
            <template #overlay>
              <div class="objective-column-setting">
                <div class="objective-column-setting__title">列设置</div>
                <Checkbox
                  v-for="item in columnSettingItems"
                  :key="item.key"
                  :checked="visibleGroups[item.key as 'annual' | 'months']"
                  @change="handleColumnSetting(item.key)"
                >
                  {{ item.label }}
                </Checkbox>
              </div>
            </template>
          </Dropdown>
        </div>
      </div>
    </template>

    <div ref="tableWrap">
      <Table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: tableScrollX, y: tableScrollY }"
        :size="density"
        row-key="id"
        class="objective-table"
      >
        <template #emptyText>
          <Empty description="暂无数据" />
        </template>
      </Table>
    </div>
  </OamTablePageLayout>
</template>

<style scoped>
.objective-filter__row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
}

.objective-filter__item {
  width: 240px;
}

.objective-filter__item--year {
  width: 180px;
}

.objective-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.objective-toolbar__icons {
  display: flex;
  flex-shrink: 0;
  gap: 2px;
  align-items: center;
}

.objective-toolbar__icons :deep(.ant-btn) {
  color: rgb(0 0 0 / 65%);
}

.objective-column-setting {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 260px;
  padding: 12px 16px;
  background: hsl(var(--popover));
  border: 1px solid hsl(var(--border));
  border-radius: 8px;
  box-shadow: 0 6px 16px rgb(0 0 0 / 8%);
}

.objective-column-setting__title {
  font-weight: 600;
}

.objective-table :deep(.ant-table-content) {
  scrollbar-width: thin;
}

@media (max-width: 640px) {
  .objective-filter__item,
  .objective-filter__item--year {
    width: 100%;
  }

  .objective-filter :deep(.ant-form-item-row) {
    flex-direction: column;
    align-items: flex-start;
  }

  .objective-filter :deep(.ant-form-item-label) {
    padding-right: 0;
    text-align: left;
  }

  .objective-filter :deep(.ant-form-item-label > label) {
    height: auto;
  }

  .objective-filter__row {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-actions {
    justify-content: flex-end;
    width: 100%;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 0 0 auto;
    min-width: 96px;
  }
}
</style>
