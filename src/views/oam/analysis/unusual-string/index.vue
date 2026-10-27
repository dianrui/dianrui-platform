<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  InputNumber,
  RadioGroup,
  Select,
} from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getUnusualStringPage } from '#/api/oam/analysis';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

defineOptions({ name: 'AnalysisString' });

const US = 'analysis.unusualString';

const areaLevel = ref('district');
const timeUnit = ref('day');
const area = ref<string>();
const stationValue = ref<string>();
const dateRange = ref<any>();
const avgHours = ref(0);
const threshold = ref(0);
const thresholdMin = ref(0);
const collapsed = ref(false);

const areaLevelOptions = [
  { label: $t(`${US}.district`), value: 'district' },
  { label: $t(`${US}.city`), value: 'city' },
  { label: $t(`${US}.province`), value: 'province' },
];
const timeUnitOptions = [
  { label: $t(`${US}.unitDay`), value: 'day' },
  { label: $t(`${US}.unitMonth`), value: 'month' },
  { label: $t(`${US}.unitYear`), value: 'year' },
];

const areaOptions = ref<Array<{ label: string; value: string }>>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);

const countColumn = (field: string, title: string) => ({
  field,
  title,
  width: 100,
});

const gridOptions: VxeTableGridOptions<AnalysisApi.UnusualStringRow> = {
  columns: [
    {
      field: 'siteName',
      fixed: 'left',
      title: $t(`${US}.siteName`),
      minWidth: 160,
    },
    {
      field: 'devName',
      title: $t(`${US}.devName`),
      width: 130,
    },
    {
      field: 'stringName',
      title: $t(`${US}.stringName`),
      width: 110,
    },
    {
      field: 'firstSeen',
      title: $t(`${US}.firstSeen`),
      width: 170,
    },
    {
      field: 'lastSeen',
      title: $t(`${US}.lastSeen`),
      width: 170,
    },
    countColumn('broken', $t(`${US}.broken`)),
    countColumn('shade', $t(`${US}.shade`)),
    countColumn('voltageAbnormal', $t(`${US}.voltageAbnormal`)),
    countColumn('diodeFault', $t(`${US}.diodeFault`)),
    countColumn('lowEfficiency', $t(`${US}.lowEfficiency`)),
    countColumn('lowEfficiencyShade', $t(`${US}.lowEfficiencyShade`)),
    countColumn('workAbnormal', $t(`${US}.workAbnormal`)),
  ],
  height: 'auto',
  pagerConfig: { pageSize: 10, pageSizes: [10, 20, 50, 100] },
  proxyConfig: {
    ajax: {
      query: async ({ page }) => {
        const body = await getUnusualStringPage({
          area: area.value,
          areaLevel: areaLevel.value,
          current: page.currentPage,
          dateRange: dateRange.value,
          pageSize: page.pageSize,
          siteName: stationValue.value,
          unit: timeUnit.value,
        });
        return { items: body?.data ?? [], total: body?.total ?? 0 };
      },
    },
  },
  toolbarConfig: { custom: true, refresh: true, zoom: true },
};

const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

function handleReset() {
  areaLevel.value = 'district';
  timeUnit.value = 'day';
  area.value = undefined;
  stationValue.value = undefined;
  dateRange.value = undefined;
  avgHours.value = 0;
  threshold.value = 0;
  thresholdMin.value = 0;
  gridApi.query();
}

onMounted(async () => {
  const list = (await getPowerstationList()) ?? [];
  stationOptions.value = list.map((s: any) => ({
    label: s.name,
    value: s.name,
  }));
  const provinces = [
    ...new Set(list.map((s: any) => s.province).filter(Boolean)),
  ].map((province) => ({ label: province as string, value: province as string }));
  provinces.push({ label: '其他', value: '其他' });
  areaOptions.value = provinces;
});
</script>

<template>
  <Page auto-content-height>
    <div class="bg-card flex h-full flex-col rounded-md p-3">
      <div class="border-border mb-3 rounded-md border p-3 text-sm">
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
          <span class="text-muted-foreground">{{ $t(`${US}.unit`) }}</span>
          <RadioGroup v-model:value="areaLevel" :options="areaLevelOptions" />
          <span class="text-muted-foreground">{{ $t(`${US}.area`) }}</span>
          <Select
            v-model:value="area"
            allow-clear
            :options="areaOptions"
            placeholder="请选择"
            style="width: 160px"
          />
          <span class="text-muted-foreground">{{ $t(`${US}.unit`) }}</span>
          <RadioGroup v-model:value="timeUnit" :options="timeUnitOptions" />
          <span class="text-muted-foreground">{{ $t(`${US}.dateLabel`) }}</span>
          <DatePicker.RangePicker
            v-model:value="dateRange"
            value-format="YYYY-MM-DD"
          />
          <span class="text-muted-foreground">{{ $t(`${US}.station`) }}</span>
          <Select
            v-model:value="stationValue"
            allow-clear
            :options="stationOptions"
            :placeholder="$t(`${US}.stationPlaceholder`)"
            show-search
            style="width: 220px"
          />
          <Button @click="handleReset">{{ $t(`${US}.reset`) }}</Button>
          <Button type="primary" @click="gridApi.query()">
            {{ $t(`${US}.query`) }}
          </Button>
          <Button type="link" @click="collapsed = !collapsed">
            {{ collapsed ? $t(`${US}.expand`) : $t(`${US}.collapse`) }}
          </Button>
        </div>
        <div
          v-if="!collapsed"
          class="border-border mt-3 flex flex-wrap items-center gap-3 border-t border-dashed pt-3"
        >
          <span class="text-muted-foreground">{{ $t(`${US}.avgHours`) }}</span>
          <InputNumber v-model:value="avgHours" :min="0" style="width: 90px" />
          <span class="text-muted-foreground">
            {{ $t(`${US}.threshold`) }} %
          </span>
          <InputNumber v-model:value="thresholdMin" style="width: 90px" />
          <span>~</span>
          <InputNumber v-model:value="threshold" style="width: 100px" />
          <span>h</span>
          <Button @click="gridApi.query()">{{ $t(`${US}.filter`) }}</Button>
        </div>
      </div>
      <Grid class="min-h-0 flex-1" table-title="" />
    </div>
  </Page>
</template>
