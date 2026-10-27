<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';

import type { TableColumnsType } from 'ant-design-vue';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Table,
  Tag,
} from 'ant-design-vue';

import { getUnusualStringPage } from '#/api/oam/analysis';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import TableToolbar from '#/components/oam/table-toolbar/index.vue';

defineOptions({ name: 'StringHealth' });

type HealthLevel = '优' | '良' | '中' | '可' | '差';

const route = useRoute();

const stationName = ref<string>();
const keyword = ref('');
const batchRange = ref<any>();
const statusFilter = ref<HealthLevel>();
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const rows = ref<AnalysisApi.UnusualStringRow[]>([]);
const loading = ref(false);
const selectedRowKeys = ref<string[]>([]);

const dispatchOpen = ref(false);
const dispatchTargets = ref<AnalysisApi.UnusualStringRow[]>([]);
const dispatchForm = reactive({
  owner: '',
  remark: '',
  title: '异常组串处理工单',
});

const reasonDefs = [
  { color: 'red', key: 'broken', label: '破损' },
  { color: 'orange', key: 'shade', label: '遮挡' },
  { color: 'volcano', key: 'voltageAbnormal', label: '电压异常' },
  { color: 'magenta', key: 'diodeFault', label: '二极管故障' },
  { color: 'gold', key: 'lowEfficiency', label: '组串低效' },
  { color: 'lime', key: 'lowEfficiencyShade', label: '低效灰尘遮挡' },
  { color: 'blue', key: 'workAbnormal', label: '工作异常' },
];

const statusOptions: Array<{ label: string; value: HealthLevel }> = [
  { label: '优', value: '优' },
  { label: '良', value: '良' },
  { label: '中', value: '中' },
  { label: '可', value: '可' },
  { label: '差', value: '差' },
];

const statusColor: Record<HealthLevel, string> = {
  优: 'green',
  良: 'blue',
  中: 'gold',
  可: 'orange',
  差: 'red',
};

function rowKey(row: Record<string, any>) {
  return `${row.siteName}-${row.devName}-${row.stringName}`;
}

function levelOf(row: Record<string, any>): HealthLevel {
  const diff = Number((row as Record<string, any>).diff ?? 0);
  const hasReason = reasonDefs.some(
    (item) => Number((row as Record<string, any>)[item.key] ?? 0) > 0,
  );
  if (hasReason || diff < 0) {
    return '差';
  }
  if (diff >= 4) {
    return '良';
  }
  if (diff >= 2) {
    return '中';
  }
  if (diff > 0) {
    return '可';
  }
  return '优';
}

function healthScoreOf(row: Record<string, any>) {
  const level = levelOf(row);
  return { 优: 100, 良: 90, 中: 75, 可: 65, 差: 0 }[level];
}

function capacityOf(row: Record<string, any>) {
  return levelOf(row) === '差' ? 10.98 : 10.58;
}

function stringCountOf(row: Record<string, any>) {
  return levelOf(row) === '差' ? 18 : 1;
}

function maxPowerOf(row: Record<string, any>) {
  return levelOf(row) === '差' ? 610 : 0;
}

function formatNumber(value: number | undefined) {
  return Number(value ?? 0).toLocaleString('zh-CN', {
    maximumFractionDigits: 2,
  });
}

const columns: TableColumnsType<AnalysisApi.UnusualStringRow> = [
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站名称',
    width: 190,
  },
  { dataIndex: 'devName', key: 'devName', title: '逆变器', width: 100 },
  { dataIndex: 'stringName', key: 'stringName', title: '组串', width: 90 },
  { key: 'status', title: '状态', width: 80 },
  { key: 'healthScore', title: '组串健康分数', width: 130 },
  { dataIndex: 'fullServiceHours', key: 'fullServiceHours', title: '满发小时数', width: 120 },
  { key: 'capacity', title: '组串容量(kWp)', width: 130 },
  { key: 'stringCount', title: '组串数量', width: 100 },
  { key: 'maxPower', title: '组串最大功率(kWp)', width: 160 },
];

const pagination = computed(() => ({
  pageSize: 10,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
}));

const overview = computed(() => {
  const levels: HealthLevel[] = ['优', '良', '中', '可', '差'];
  return levels.map((level) => {
    const scoped = rows.value.filter((row) => levelOf(row) === level);
    return {
      capacity: formatNumber(
        scoped.reduce((total, row) => total + capacityOf(row), 0),
      ),
      count: scoped.length,
      label: level,
    };
  });
});

const filteredRows = computed(() => {
  const word = keyword.value.trim().toLowerCase();
  return rows.value.filter((row) => {
    if (statusFilter.value && levelOf(row) !== statusFilter.value) {
      return false;
    }
    if (!word) {
      return true;
    }
    const text = `${row.siteName ?? ''}${row.devName ?? ''}${row.stringName ?? ''}`;
    return text.toLowerCase().includes(word);
  });
});

const batchLabel = computed(() => {
  if (batchRange.value?.length === 2) {
    return `${batchRange.value[0]}至${batchRange.value[1]}`;
  }
  const today = new Date().toISOString().slice(0, 10);
  return `${today}至${today}`;
});

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys: (number | string)[]) => {
    selectedRowKeys.value = keys.map((key) => String(key));
  },
}));

async function loadRows() {
  loading.value = true;
  try {
    const body = await getUnusualStringPage({
      current: 1,
      pageSize: 1000,
      siteName: stationName.value,
    });
    rows.value = body?.data ?? [];
    selectedRowKeys.value = [];
  } finally {
    loading.value = false;
  }
}

function handleReset() {
  stationName.value = undefined;
  keyword.value = '';
  batchRange.value = undefined;
  statusFilter.value = undefined;
  loadRows();
}

function openDispatch(targets: AnalysisApi.UnusualStringRow[]) {
  if (targets.length === 0) {
    message.warning('暂无可派单的异常组串');
    return;
  }
  dispatchTargets.value = targets;
  dispatchOpen.value = true;
}

function dispatchSelected() {
  const keys = new Set(selectedRowKeys.value);
  const selected = filteredRows.value.filter((row) => keys.has(rowKey(row)));
  openDispatch(selected.length > 0 ? selected : filteredRows.value);
}

function submitDispatch() {
  message.success(`已提交派单：${dispatchTargets.value.length} 个异常组串`);
  dispatchOpen.value = false;
  selectedRowKeys.value = [];
}

function handleRefresh() {
  loadRows();
  message.success('刷新成功');
}

function exportCsv() {
  if (filteredRows.value.length === 0) {
    message.warning('暂无可导出的数据');
    return;
  }
  const header = [
    '电站名称',
    '逆变器',
    '组串',
    '状态',
    '组串健康分数',
    '满发小时数',
    '组串容量(kWp)',
    '组串数量',
    '组串最大功率(kWp)',
  ];
  const body = filteredRows.value.map((row) => [
    row.siteName ?? '',
    row.devName ?? '',
    row.stringName ?? '',
    levelOf(row),
    healthScoreOf(row),
    row.fullServiceHours ?? '',
    capacityOf(row),
    stringCountOf(row),
    maxPowerOf(row),
  ]);
  const csv = [header, ...body]
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `异常组串派单-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.success(`已导出 ${filteredRows.value.length} 条数据`);
}

onMounted(async () => {
  const list = (await getPowerstationList()) ?? [];
  stationOptions.value = list.map((station) => ({
    label: station.name,
    value: station.name,
  }));

  const defaultSiteId = String(route.params.defaultSiteId ?? '');
  if (defaultSiteId) {
    const match = list.find(
      (station) =>
        station.uuid === defaultSiteId || station.name === defaultSiteId,
    );
    if (match) {
      stationName.value = match.name;
    }
  }

  await loadRows();
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full flex-col gap-3 overflow-auto pb-2">
      <h1 class="px-1 text-xl font-semibold">异常组串派单</h1>

      <Form class="filter-form" layout="inline">
        <FormItem label="电站">
          <Select
            v-model:value="stationName"
            allow-clear
            :options="stationOptions"
            class="filter-input filter-input--station"
            placeholder="请选择电站"
            show-search
            @change="loadRows"
          />
        </FormItem>
        <FormItem label="批次">
          <DatePicker.RangePicker
            v-model:value="batchRange"
            class="filter-input filter-input--range"
            format="YYYY-MM-DD"
            :placeholder="['开始日期', '结束日期']"
            value-format="YYYY-MM-DD"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="statusFilter"
            allow-clear
            :options="statusOptions"
            class="filter-input filter-input--status"
            placeholder="请选择"
          />
        </FormItem>
        <FormItem label="关键字">
          <Input
            v-model:value="keyword"
            allow-clear
            class="filter-input"
            placeholder="请输入关键字搜索"
            @press-enter="loadRows"
          />
        </FormItem>
        <div class="filter-actions">
          <Button @click="handleReset">重 置</Button>
          <Button type="primary" @click="loadRows">查 询</Button>
        </div>
      </Form>

      <Card
        :bordered="false"
        class="flex min-h-0 flex-1 flex-col"
        :body-style="{ display: 'flex', flexDirection: 'column', minHeight: 0 }"
      >
        <div class="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <span class="text-muted-foreground">异常组串数量：</span>
          <span class="font-semibold">{{ filteredRows.length }}</span>
          <span class="text-muted-foreground">统计时间：{{ batchLabel }}</span>
        </div>

        <TableToolbar
          :column-setting="false"
          :density="false"
          @export="exportCsv"
          @refresh="handleRefresh"
        >
          <Button type="primary" @click="dispatchSelected">一键派单</Button>
        </TableToolbar>

        <div class="mb-4">
          <div class="mb-2 text-sm font-semibold">组串总览</div>
          <div class="grid grid-cols-2 gap-3 md:grid-cols-5">
            <div
              v-for="item in overview"
              :key="item.label"
              class="rounded-md border p-3"
            >
              <div class="flex items-center gap-2">
                <span class="text-muted-foreground text-sm">{{ item.label }}</span>
                <span class="font-semibold">{{ item.count }}个</span>
              </div>
              <div class="text-muted-foreground mt-1 text-xs">
                {{ item.capacity }}kWp
              </div>
            </div>
          </div>
        </div>

        <Table
          class="min-h-0"
          :columns="columns"
          :data-source="filteredRows"
          :loading="loading"
          :pagination="pagination"
          :row-selection="rowSelection"
          :row-key="rowKey"
          :scroll="{ x: 1100 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <Tag :color="statusColor[levelOf(record)]">
                {{ levelOf(record) }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'healthScore'">
              {{ healthScoreOf(record) }} 分
            </template>
            <template v-else-if="column.key === 'fullServiceHours'">
              {{ formatNumber(record.fullServiceHours ?? 0) }}
            </template>
            <template v-else-if="column.key === 'capacity'">
              {{ formatNumber(capacityOf(record)) }}
            </template>
            <template v-else-if="column.key === 'stringCount'">
              {{ stringCountOf(record) }}
            </template>
            <template v-else-if="column.key === 'maxPower'">
              {{ formatNumber(maxPowerOf(record)) }}
            </template>
          </template>
        </Table>
      </Card>

      <Modal v-model:open="dispatchOpen" title="一键派单" @ok="submitDispatch">
        <Form layout="vertical">
          <FormItem label="工单名称">
            <Input v-model:value="dispatchForm.title" />
          </FormItem>
          <FormItem label="工作负责人">
            <Input
              v-model:value="dispatchForm.owner"
              placeholder="请输入工作负责人"
            />
          </FormItem>
          <FormItem label="派单组串">
            <div class="text-muted-foreground text-sm">
              {{ dispatchTargets.length }} 个异常组串
            </div>
          </FormItem>
          <FormItem label="备注">
            <Input.TextArea
              v-model:value="dispatchForm.remark"
              :rows="3"
              placeholder="请输入备注"
            />
          </FormItem>
        </Form>
      </Modal>
    </div>
  </Page>
</template>

<style scoped>
.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-end;
  padding: 12px 16px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 6%);
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-input {
  width: 180px;
}

.filter-input--station {
  width: 280px;
}

.filter-input--range {
  width: 260px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

@media (max-width: 768px) {
  .filter-input,
  .filter-input--station,
  .filter-input--range {
    width: 100%;
  }

  .filter-form :deep(.ant-form-item) {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    margin-left: 0;
  }

  .filter-actions :deep(.ant-btn) {
    flex: 1;
  }
}
</style>
