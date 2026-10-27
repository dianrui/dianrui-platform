<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';

import type { MonitorStatus } from './monitor-mock';

import { computed, h, ref } from 'vue';

import {
  Button,
  DatePicker,
  Pagination,
  Select,
  Table,
  Tag,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { municipalStatusOptions, pageSizeOptions, statusTagColor } from './monitor-mock';

defineOptions({ name: 'MonitorMunicipal' });

defineProps<{
  sn: string;
}>();

interface MunicipalRecord {
  id: number;
  status: MonitorStatus;
  time: string;
}

const statusCycle: MonitorStatus[] = ['正常', '正常', '告警', '正常', '离线'];

const records = ref<MunicipalRecord[]>(
  Array.from({ length: 26 }, (_, index) => ({
    id: index + 1,
    status: statusCycle[(index * 3) % statusCycle.length] ?? '正常',
    time: dayjs()
      .subtract(index * 5 + 2, 'hour')
      .format('YYYY-MM-DD HH:mm:ss'),
  })),
);

const filters = ref<{ range?: [Dayjs, Dayjs]; status: string }>({
  range: undefined,
  status: '全部',
});

const applied = ref<{ range?: [Dayjs, Dayjs]; status: string }>({
  range: undefined,
  status: '全部',
});

const current = ref(1);
const pageSize = ref(10);

const filteredRows = computed(() =>
  records.value.filter((row) => {
    if (applied.value.status !== '全部' && row.status !== applied.value.status) {
      return false;
    }
    const range = applied.value.range;
    if (range && range[0] && range[1]) {
      const target = dayjs(row.time);
      if (
        target.isBefore(range[0].startOf('day')) ||
        target.isAfter(range[1].endOf('day'))
      ) {
        return false;
      }
    }
    return true;
  }),
);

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

const columns = computed<TableColumnsType>(() => [
  {
    dataIndex: 'index',
    customRender: ({ index }: { index: number }) =>
      (current.value - 1) * pageSize.value + index + 1,
    title: '序号',
    width: 80,
  },
  {
    dataIndex: 'status',
    customRender: ({ text }: { text: MonitorStatus }) =>
      h(Tag, { color: statusTagColor(text) }, () => text),
    title: '告警状态',
    width: 120,
  },
  { dataIndex: 'time', title: '状态变更时间' },
]);

function handleQuery() {
  applied.value = { ...filters.value };
  current.value = 1;
}

function handleRangeChange(value: unknown) {
  filters.value.range =
    Array.isArray(value) && value[0] && value[1]
      ? [value[0] as Dayjs, value[1] as Dayjs]
      : undefined;
}

function handleReset() {
  filters.value = { range: undefined, status: '全部' };
  applied.value = { range: undefined, status: '全部' };
  current.value = 1;
}

function handleSizeChange() {
  current.value = 1;
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-2 pb-3">
      <span class="text-muted-foreground text-sm">告警状态：</span>
      <Select
        v-model:value="filters.status"
        :options="municipalStatusOptions"
        class="w-[132px]"
      />
      <span class="text-muted-foreground text-sm">变更日期：</span>
      <DatePicker.RangePicker
        :value="filters.range"
        class="municipal-range"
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
      :scroll="{ x: 420 }"
      size="small"
    />

    <div
      class="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <span class="text-muted-foreground text-sm">
        共 {{ filteredRows.length }} 条记录 · 第 {{ rangeStart }}-{{ rangeEnd }} 条
      </span>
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
  </div>
</template>

<style scoped>
.municipal-range {
  max-width: 100%;
}

.pagination-wrap {
  max-width: 100%;
  overflow-x: auto;
}
</style>
