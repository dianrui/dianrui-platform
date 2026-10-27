<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { ECOption, EchartsUIType } from '@vben/plugins/echarts';
import type { Dayjs } from 'dayjs';

import { computed, h, nextTick, ref, watch } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  DatePicker,
  Modal,
  Pagination,
  Select,
  Table,
  Tag,
  message,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { formatNumber, hashSeed, pageSizeOptions } from './monitor-mock';

defineOptions({ name: 'MonitorRobot' });

const props = defineProps<{
  deviceName: string;
  sn: string;
}>();

interface RobotRecord {
  afterPower: number;
  beforePower: number;
  cleanEndTime: string;
  cleanStartTime: string;
  efficiency: number;
  id: number;
  state: 'cleaning' | 'over';
}

const stateLabels: Record<RobotRecord['state'], string> = {
  cleaning: '正在清理',
  over: '清理完成',
};

function createRecords(): RobotRecord[] {
  return Array.from({ length: 14 }, (_, index) => {
    const start = dayjs()
      .startOf('day')
      .subtract(index * 2 + 1, 'day')
      .add(9, 'hour')
      .add(index % 3 === 0 ? 30 : 0, 'minute');
    const end = start.add(2, 'hour').add(15, 'minute');
    const state: RobotRecord['state'] = index === 3 ? 'cleaning' : 'over';
    const beforePower = 160 + ((index * 13) % 60);
    return {
      afterPower: beforePower + 18 + (index % 5) * 4,
      beforePower,
      cleanEndTime: state === 'over' ? end.format('YYYY-MM-DD HH:mm:ss') : '',
      cleanStartTime: start.format('YYYY-MM-DD HH:mm:ss'),
      efficiency: 0.1 + (index % 6) * 0.012,
      id: index + 1,
      state,
    };
  });
}

const records = ref<RobotRecord[]>(createRecords());
const filters = ref<{ range?: [Dayjs, Dayjs] }>({ range: undefined });
const appliedRange = ref<[Dayjs, Dayjs] | undefined>();
const current = ref(1);
const pageSize = ref(10);
const reportOpen = ref(false);
const report = ref<RobotRecord | null>(null);

const filteredRows = computed(() => {
  const range = appliedRange.value;
  return records.value.filter((row) => {
    if (!range || !range[0] || !range[1]) return true;
    const target = dayjs(row.cleanStartTime);
    return (
      !target.isBefore(range[0].startOf('day')) &&
      !target.isAfter(range[1].endOf('day'))
    );
  });
});

const pagedRows = computed(() =>
  filteredRows.value.slice(
    (current.value - 1) * pageSize.value,
    current.value * pageSize.value,
  ),
);

const rangeStart = computed(() =>
  filteredRows.value.length === 0
    ? 0
    : (current.value - 1) * pageSize.value + 1,
);

const rangeEnd = computed(() =>
  Math.min(current.value * pageSize.value, filteredRows.value.length),
);

function openReport(record: RobotRecord) {
  report.value = record;
  reportOpen.value = true;
}

const columns = computed<TableColumnsType>(() => [
  {
    dataIndex: 'index',
    customRender: ({ index }: { index: number }) =>
      (current.value - 1) * pageSize.value + index + 1,
    title: '序号',
    width: 72,
  },
  {
    dataIndex: 'state',
    customRender: ({ text }: { text: RobotRecord['state'] }) =>
      text === 'over'
        ? h(Tag, { color: 'green' }, () => stateLabels.over)
        : h(Tag, { color: 'processing' }, () => stateLabels.cleaning),
    title: '清洗状态',
    width: 110,
  },
  { dataIndex: 'cleanStartTime', title: '清洗开始时间', width: 180 },
  {
    customRender: ({ text }: { text?: string }) => text || '-',
    dataIndex: 'cleanEndTime',
    title: '清洗结束时间',
    width: 180,
  },
  {
    customRender: ({ record }: { record: RobotRecord }) =>
      record.state === 'over'
        ? h(
            Button,
            {
              size: 'small',
              type: 'link',
              onClick: () => openReport(record),
            },
            () => '查看报告',
          )
        : '-',
    key: 'operation',
    title: '操作',
    width: 100,
  },
]);

const reportOption = computed<ECOption>(() => ({
  color: ['#91caff', '#1677ff'],
  legend: { bottom: 0 },
  series: [
    {
      data: [
        { name: '清理前', value: report.value?.beforePower ?? 0 },
        { name: '清理后', value: report.value?.afterPower ?? 0 },
      ],
      label: { formatter: '{b}\n{d}%' },
      radius: ['0%', '62%'],
      type: 'pie',
    },
  ],
  tooltip: { trigger: 'item' },
}));

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

watch(reportOpen, async (open) => {
  if (!open) return;
  await nextTick();
  renderEcharts(reportOption.value);
});

watch(reportOption, (option) => {
  if (reportOpen.value) {
    renderEcharts(option);
  }
});

function handleQuery() {
  appliedRange.value = filters.value.range;
  current.value = 1;
}

function handleRangeChange(value: unknown) {
  filters.value.range =
    Array.isArray(value) && value[0] && value[1]
      ? [value[0] as Dayjs, value[1] as Dayjs]
      : undefined;
}

function handleReset() {
  filters.value = { range: undefined };
  appliedRange.value = undefined;
  current.value = 1;
}

function handleSizeChange() {
  current.value = 1;
}

function handleStartCleaning() {
  Modal.confirm({
    cancelText: '取消',
    content: `确认向「${props.deviceName}」下发清洗指令？清洗期间设备将自动运行。`,
    okText: '开始清洗',
    onOk() {
      const now = dayjs();
      const nextId =
        Math.max(0, ...records.value.map((item) => item.id)) + 1;
      records.value = [
        {
          afterPower: 0,
          beforePower: 0,
          cleanEndTime: '',
          cleanStartTime: now.format('YYYY-MM-DD HH:mm:ss'),
          efficiency: 0.1 + (hashSeed(props.sn) % 6) * 0.012,
          id: nextId,
          state: 'cleaning',
        },
        ...records.value,
      ];
      current.value = 1;
      message.success('清洗指令已下发');
    },
    title: '开始清洗',
  });
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-2 pb-3">
      <span class="text-muted-foreground text-sm">清洗日期：</span>
      <DatePicker.RangePicker
        :value="filters.range"
        class="robot-range"
        @change="handleRangeChange"
      />
      <Button type="primary" @click="handleQuery">查询</Button>
      <Button @click="handleReset">重置</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="pagedRows"
      :locale="{ emptyText: '暂无数据' }"
      :pagination="false"
      :row-key="'id'"
      :scroll="{ x: 720 }"
      size="small"
    />

    <div
      class="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex flex-wrap items-center gap-2">
        <Button type="primary" @click="handleStartCleaning">开始清洗</Button>
        <span class="text-muted-foreground text-sm">
          共 {{ filteredRows.length }} 条记录 · 第 {{ rangeStart }}-{{ rangeEnd }} 条
        </span>
      </div>
      <div class="pagination-wrap flex items-center gap-2 sm:justify-end">
        <Pagination
          v-model:current="current"
          :page-size="pageSize"
          :show-size-changer="false"
          :total="filteredRows.length"
          show-less-items
          size="small"
        />
        <Select
          v-model:value="pageSize"
          :options="pageSizeOptions"
          class="w-[104px]"
          size="small"
          @change="handleSizeChange"
        />
      </div>
    </div>

    <Modal
      v-model:open="reportOpen"
      :footer="null"
      :width="640"
      title="清洗报告"
    >
      <div v-if="report" class="pt-2">
        <div class="text-muted-foreground pb-2 text-center text-sm">
          清理时间：{{ report.cleanStartTime }} — {{ report.cleanEndTime }}
        </div>
        <EchartsUI ref="chartRef" height="260px" />
        <p class="mt-3 text-center text-base text-red-500">
          当前机器人清洗效率为：{{ formatNumber(report.efficiency * 100, 1) }}%
        </p>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.robot-range {
  max-width: 100%;
}

.pagination-wrap {
  max-width: 100%;
  overflow-x: auto;
}
</style>
