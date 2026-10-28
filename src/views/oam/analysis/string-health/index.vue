<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';

import type { TableColumnsType } from 'ant-design-vue';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';
import {
  CircleAlert,
  CircleCheckBig,
  CircleHelp,
  CircleX,
  IconifyIcon,
  LayoutGrid,
  RotateCw,
} from '@vben/icons';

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
  Tree,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import TableToolbar from '#/components/oam/table-toolbar/index.vue';

import { getStringHealthPage } from '#/api/oam/analysis';
import { getPowerstationList } from '#/api/oam/powerstation/device';

defineOptions({ name: 'StringHealth' });

type HealthLevel = '优' | '良' | '中' | '可' | '差';

interface StationTreeNode {
  children?: StationTreeNode[];
  isStation?: boolean;
  key: string;
  stationName?: string;
  title: string;
}

const route = useRoute();

const stationName = ref<string>();
const stationKeyword = ref('');
const selectedKeys = ref<string[]>([]);
const expandedKeys = ref<string[]>([]);
const batchRange = ref<[string, string]>([
  dayjs().format('YYYY-MM-DD'),
  dayjs().format('YYYY-MM-DD'),
]);
const statusFilter = ref<HealthLevel[]>([]);
const keyword = ref('');
const rows = ref<AnalysisApi.StringHealthRow[]>([]);
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(10);
const selectedRowKeys = ref<string[]>([]);
const stationRows = ref<
  Array<{
    city: string;
    name: string;
    province: string;
    rowName: string;
    uuid: string;
  }>
>([]);
const selectedCity = ref<string>();
const selectedProvince = ref<string>();

const CITY_BY_STATION: Record<string, string> = {
  杭州滨江屋顶分布式电站: '杭州市',
  宁波慈溪渔光互补电站: '宁波市',
  苏州工业园区地面电站: '苏州市',
  合肥肥东山丘电站: '合肥市',
  上海临港屋顶电站: '上海市',
  乌兰察布不冻河净水厂光伏: '乌兰察布市',
  不冻河净水厂光伏: '乌兰察布市',
  商都三大倾污水厂光伏: '乌兰察布市',
  大同云冈区山地电站: '大同市',
  渭南大荔农光互补电站: '渭南市',
  潍坊寒亭分布式电站: '潍坊市',
};

const STATION_ALIASES: Record<string, string> = {
  乌兰察布不冻河净水厂光伏: '不冻河净水厂光伏',
};

const dispatchOpen = ref(false);
const dispatchTargets = ref<AnalysisApi.StringHealthRow[]>([]);
const dispatchFormRef = ref();
const dispatchForm = reactive({
  owner: '',
  receiver: '',
  remark: '',
  title: '异常组串处理工单',
});

const personOptions = ['张伟', '王芳', '李强', '刘洋'].map((name) => ({
  label: name,
  value: name,
}));

const dispatchRules: Record<string, any> = {
  owner: [{ message: '请选择工作负责人', required: true, trigger: 'change' }],
};

const tableSize = ref<'middle' | 'small'>('middle');

const levels: HealthLevel[] = ['优', '良', '中', '可', '差'];
const statusOptions = levels.map((level) => ({ label: level, value: level }));
const statusColor: Record<HealthLevel, string> = {
  优: 'green',
  良: 'blue',
  中: 'gold',
  可: 'orange',
  差: 'red',
};
const levelIcons = {
  优: CircleCheckBig,
  良: CircleCheckBig,
  中: CircleHelp,
  可: CircleAlert,
  差: CircleX,
};

function levelOf(row: any): HealthLevel {
  const level = String(row.stringHealthLevel ?? '') as HealthLevel;
  if (levels.includes(level)) {
    return level;
  }
  const score = Number(row.stringHealthScore ?? 0);
  if (score >= 90) return '优';
  if (score >= 75) return '良';
  if (score >= 65) return '中';
  if (score > 0) return '可';
  return '差';
}

function stationTreeData(): StationTreeNode[] {
  const provinces = new Map<string, StationTreeNode>();
  for (const station of stationRows.value) {
    const province = station.province || '其他';
    if (!provinces.has(province)) {
      provinces.set(province, {
        children: [],
        key: `province:${province}`,
        title: province,
      });
    }
    const cityKey = `city:${province}/${station.city}`;
    let cityNode = provinces
      .get(province)
      ?.children?.find((node) => node.key === cityKey);
    if (!cityNode) {
      cityNode = {
        children: [],
        key: cityKey,
        title: station.city,
      };
      provinces.get(province)?.children?.push(cityNode);
    }
    cityNode.children?.push({
      isStation: true,
      key: `station:${station.name}`,
      stationName: station.name,
      title: station.name,
    });
  }
  return [...provinces.values()];
}

const treeData = computed(() => stationTreeData());

const visibleTree = computed(() => {
  const word = stationKeyword.value.trim().toLowerCase();
  if (!word) {
    return treeData.value;
  }
  const filter = (nodes: StationTreeNode[]): StationTreeNode[] =>
    nodes.flatMap((node) => {
      if (node.title.toLowerCase().includes(word)) {
        return [node];
      }
      const children = filter(node.children ?? []);
      return children.length > 0 ? [{ ...node, children }] : [];
    });
  return filter(treeData.value);
});

const stationScopedRows = computed(() => {
  if (stationName.value) {
    return rows.value.filter((row) => row.siteName === stationName.value);
  }
  if (selectedCity.value) {
    const names = new Set(
      stationRows.value
        .filter((station) => station.city === selectedCity.value)
        .map((station) => station.rowName),
    );
    return rows.value.filter((row) => names.has(row.siteName));
  }
  if (selectedProvince.value) {
    const names = new Set(
      stationRows.value
        .filter((station) => station.province === selectedProvince.value)
        .map((station) => station.rowName),
    );
    return rows.value.filter((row) => names.has(row.siteName));
  }
  return rows.value;
});

const overview = computed(() =>
  levels.map((level) => {
    const scoped = rows.value.filter((row) => levelOf(row) === level);
    return {
      capacity: (
        scoped.reduce((total, row) => total + Number(row.stringCapacity ?? 0), 0) /
        1000
      ).toFixed(2),
      count: scoped.length,
      label: level,
    };
  }),
);

const totalOverview = computed(() => ({
  capacity: overview.value
    .reduce((total, item) => total + Number(item.capacity), 0)
    .toFixed(2),
  count: rows.value.length,
}));

const abnormalCount = computed(
  () =>
    stationScopedRows.value.filter(
      (row) =>
        levelOf(row) === '差' &&
        String((row as any).processState ?? '') !== '已处理',
    ).length,
);

const filteredRows = computed(() => {
  const word = keyword.value.trim().toLowerCase();
  return stationScopedRows.value.filter((row) => {
    if (
      statusFilter.value.length > 0 &&
      !statusFilter.value.includes(levelOf(row))
    ) {
      return false;
    }
    if (!word) {
      return true;
    }
    return `${row.siteName ?? ''}${row.devName ?? ''}${row.pvIndex ?? ''}`
      .toLowerCase()
      .includes(word);
  });
});

const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredRows.value.slice(start, start + pageSize.value);
});

const batchLabel = computed(
  () => `${batchRange.value?.[0] ?? ''}至${batchRange.value?.[1] ?? ''}`,
);

const pagination = computed(() => ({
  current: currentPage.value,
  pageSize: pageSize.value,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (total: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
  total: filteredRows.value.length,
  onChange: (page: number, size: number) => {
    currentPage.value = page;
    pageSize.value = size;
  },
}));

const columns: TableColumnsType<AnalysisApi.StringHealthRow> = [
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站名称',
    width: 120,
  },
  { dataIndex: 'devName', key: 'devName', title: '逆变器', width: 80 },
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串', width: 70 },
  { key: 'status', title: '状态', width: 64 },
  { key: 'healthScore', title: '组串健康分数', width: 140 },
  {
    dataIndex: 'serviceHours',
    key: 'serviceHours',
    title: '满发小时数',
    width: 100,
  },
  {
    dataIndex: 'stringCapacity',
    key: 'stringCapacity',
    title: '组串容量(kWp)',
    width: 112,
  },
  {
    dataIndex: 'moduleQuantity',
    key: 'moduleQuantity',
    title: '组串数量',
    width: 80,
  },
  {
    dataIndex: 'maxModulePower',
    key: 'maxModulePower',
    title: '组串最大功率(kWp)',
    width: 132,
  },
];

function rowKey(row: Record<string, any>) {
  return `${row.siteName}-${row.devName}-${row.pvIndex}`;
}

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys: (number | string)[]) => {
    selectedRowKeys.value = keys.map((key) => String(key));
  },
}));

function handleTreeSelect(
  keys: Array<number | string>,
  info: any,
) {
  selectedKeys.value = keys.map((key) => String(key));
  const key = String(info.node.key ?? keys[0] ?? '');
  stationName.value = info.node.isStation ? info.node.stationName : undefined;
  selectedCity.value = key.startsWith('city:') ? info.node.title : undefined;
  selectedProvince.value = key.startsWith('province:')
    ? info.node.title
    : undefined;
  currentPage.value = 1;
}

function applyQuery() {
  currentPage.value = 1;
}

function handleReset() {
  stationName.value = undefined;
  selectedCity.value = undefined;
  selectedProvince.value = undefined;
  selectedKeys.value = [];
  keyword.value = '';
  statusFilter.value = [];
  batchRange.value = [dayjs().format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')];
  currentPage.value = 1;
}

function openDispatch(targets: AnalysisApi.StringHealthRow[]) {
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

async function submitDispatch() {
  try {
    await dispatchFormRef.value?.validate();
  } catch {
    return;
  }
  message.success(`已提交派单：${dispatchTargets.value.length} 个异常组串`);
  dispatchOpen.value = false;
  selectedRowKeys.value = [];
}

function toggleDensity() {
  tableSize.value = tableSize.value === 'small' ? 'middle' : 'small';
}

async function loadRows() {
  loading.value = true;
  try {
    const body = await getStringHealthPage({ current: 1, pageSize: 1000 });
    rows.value = body?.data ?? [];
    if (rows.value[0]) {
      selectedRowKeys.value = [rowKey(rows.value[0])];
    }
    if (!stationName.value && rows.value[0]?.siteName) {
      stationName.value = rows.value[0].siteName;
      selectedKeys.value = [`station:${rows.value[0].siteName}`];
    }
  } finally {
    loading.value = false;
  }
}

async function loadStations() {
  const list = (await getPowerstationList()) ?? [];
  stationRows.value = list.map((station) => {
    const displayName = STATION_ALIASES[station.name] ?? station.name;
    return {
      city: CITY_BY_STATION[displayName] ?? '其他',
      name: displayName,
      province: station.province ?? '其他',
      rowName: station.name,
      uuid: station.uuid,
    };
  });
  expandedKeys.value = stationRows.value.flatMap((station) => [
    `province:${station.province || '其他'}`,
    `city:${station.province || '其他'}/${station.city}`,
  ]);
}

onMounted(async () => {
  await Promise.all([loadStations(), loadRows()]);
  const defaultSiteId = String(route.params.defaultSiteId ?? '');
  if (defaultSiteId && defaultSiteId !== 'undefined') {
    const match = stationRows.value.find(
      (station) => station.uuid === defaultSiteId || station.name === defaultSiteId,
    );
    if (match) {
      stationName.value = match.name;
      selectedKeys.value = [`station:${match.name}`];
    }
  }
});
</script>

<template>
  <Page title="异常组串派单" content-class="!p-4 xl:!p-5">
    <div class="flex min-h-full flex-col gap-4 lg:flex-row">
      <section
        class="bg-card flex min-h-[620px] w-full shrink-0 flex-col rounded-md p-4 lg:w-[330px]"
      >
        <div class="mb-3 flex items-center justify-between">
          <div class="text-base font-semibold">选择电站</div>
          <div class="flex items-center gap-0.5">
            <Button
              size="small"
              title="刷新"
              type="text"
              @click="loadRows"
            >
              <RotateCw class="size-4" />
            </Button>
          </div>
        </div>

        <Input
          v-model:value="stationKeyword"
          allow-clear
          class="mb-3"
          placeholder="请输入查询"
        >
          <template #prefix>
            <IconifyIcon class="text-muted-foreground" icon="lucide:search" />
          </template>
        </Input>

        <div
          class="mb-3 rounded bg-muted-foreground/10 px-3 py-2 text-sm text-muted-foreground"
        >
          异常组串数量：{{ abnormalCount }}
        </div>

        <div class="min-h-0 flex-1 overflow-auto">
          <Tree
            v-model:expanded-keys="expandedKeys"
            v-model:selected-keys="selectedKeys"
            :tree-data="visibleTree"
            block-node
            show-line
            @select="handleTreeSelect"
          >
            <template #title="node">
              <span
                class="truncate"
                :class="node.isStation ? 'text-sm' : 'text-sm font-medium'"
              >
                {{ node.title }}
              </span>
            </template>
          </Tree>
        </div>
      </section>

      <div class="flex min-w-0 flex-1 flex-col gap-4">
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <div class="health-card health-card--total">
            <div class="health-card__head">
              <span class="health-card__title">组串总览</span>
              <LayoutGrid class="health-card__icon" />
            </div>
            <div class="health-card__value">
              <strong>{{ totalOverview.count }}</strong>
              <span class="health-card__unit">个</span>
            </div>
            <div class="health-card__capacity">
              {{ totalOverview.capacity }} kWp
            </div>
          </div>
          <div
            v-for="item in overview"
            :key="item.label"
            class="health-card"
            :class="`health-card--${item.label}`"
          >
            <div class="health-card__head">
              <span class="health-card__title">{{ item.label }}</span>
              <component
                :is="levelIcons[item.label as HealthLevel]"
                class="health-card__icon"
              />
            </div>
            <div class="health-card__value">
              <strong>{{ item.count }}</strong>
              <span class="health-card__unit">个</span>
            </div>
            <div class="health-card__capacity">{{ item.capacity }} kWp</div>
          </div>
        </div>

        <Card
          :bordered="false"
          class="rounded-xl shadow-sm"
          :body-style="{ padding: '24px' }"
        >
          <Form class="health-filter" layout="inline">
            <FormItem label="批次">
              <DatePicker.RangePicker
                v-model:value="batchRange"
                class="w-[230px] max-w-full"
                format="YYYY-MM-DD"
                :placeholder="['开始日期', '结束日期']"
                value-format="YYYY-MM-DD"
              />
            </FormItem>
            <FormItem label="状态">
              <Select
                v-model:value="statusFilter"
                allow-clear
                class="w-[260px] max-w-full"
                :max-tag-count="2"
                mode="multiple"
                :options="statusOptions"
                placeholder="请输入关键字搜索"
              />
            </FormItem>
            <div class="filter-actions">
              <Button @click="handleReset">重 置</Button>
              <Button type="primary" @click="applyQuery">查 询</Button>
            </div>
          </Form>
        </Card>

        <Card
          :bordered="false"
          class="table-card rounded-xl shadow-sm"
          :body-style="{ padding: '0' }"
        >
          <div class="table-card__toolbar">
            <TableToolbar
              :column-setting="false"
              :exportable="false"
              :size="tableSize"
              @refresh="loadRows"
              @toggle-density="toggleDensity"
            >
              <Button type="primary" @click="dispatchSelected">一键派单</Button>
              <span class="text-muted-foreground text-sm">
                统计时间：{{ batchLabel }}
              </span>
            </TableToolbar>
          </div>

          <div class="table-card__body">
            <Table
              :columns="columns"
              :data-source="pagedRows"
              :loading="loading"
              :pagination="pagination"
              :row-key="rowKey"
              :row-selection="rowSelection"
              :scroll="{ x: 900 }"
              :size="tableSize"
              :row-class-name="
                (record) =>
                  selectedRowKeys.includes(rowKey(record))
                    ? 'health-row--selected'
                    : ''
              "
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'status'">
                  <Tag :color="statusColor[levelOf(record)]">
                    {{ levelOf(record) }}
                  </Tag>
                </template>
                <template v-else-if="column.key === 'healthScore'">
                  <div class="health-score">
                    <div
                      class="health-score__track"
                      :class="{
                        'health-score__track--bad': levelOf(record) === '差',
                      }"
                    >
                      <div
                        class="health-score__fill"
                        :class="{
                          'health-score__fill--bad': levelOf(record) === '差',
                        }"
                        :style="{ width: `${Number(record.stringHealthScore ?? 0)}%` }"
                      ></div>
                    </div>
                    <span>{{ Number(record.stringHealthScore ?? 0) }} 分</span>
                  </div>
                </template>
                <template v-else-if="column.key === 'serviceHours'">
                  {{ record.serviceHours ?? '-' }}
                </template>
                <template v-else-if="column.key === 'stringCapacity'">
                  {{ record.stringCapacity ?? '-' }}
                </template>
                <template v-else-if="column.key === 'moduleQuantity'">
                  {{ record.moduleQuantity ?? '-' }}
                </template>
                <template v-else-if="column.key === 'maxModulePower'">
                  {{ record.maxModulePower ?? '-' }}
                </template>
              </template>
            </Table>
          </div>
        </Card>
      </div>
    </div>

    <Modal v-model:open="dispatchOpen" title="一键派单" @ok="submitDispatch">
      <Form
        ref="dispatchFormRef"
        :model="dispatchForm"
        :rules="dispatchRules"
        layout="vertical"
      >
        <FormItem label="工单名称">
          <Input v-model:value="dispatchForm.title" />
        </FormItem>
        <FormItem label="工作负责人" name="owner">
          <Select
            v-model:value="dispatchForm.owner"
            :options="personOptions"
            placeholder="请选择工作负责人"
            show-search
          />
        </FormItem>
        <FormItem label="接单人" name="receiver">
          <Select
            v-model:value="dispatchForm.receiver"
            allow-clear
            :options="personOptions"
            placeholder="请选择接单人"
            show-search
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
  </Page>
</template>

<style scoped>
.health-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  justify-content: center;
  min-height: 92px;
  padding: 12px 14px;
  background: #f5f9ff;
  border: 1px solid transparent;
  border-radius: 8px;
}

.health-card--total {
  background: #eef4ff;
  border-color: #d6e4ff;
}

.health-card--优 {
  background: #effaf2;
  border-color: #d9f2e1;
}

.health-card--良 {
  background: #eef7ff;
  border-color: #d7ebff;
}

.health-card--中 {
  background: #fffbe6;
  border-color: #fff1b8;
}

.health-card--可 {
  background: #fff7e6;
  border-color: #ffe7ba;
}

.health-card--差 {
  background: #fff1f0;
  border-color: #ffccc7;
}

.health-card__head {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
}

.health-card__icon {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  color: #1677ff;
}

.health-card--优 .health-card__icon {
  color: #52c41a;
}

.health-card--良 .health-card__icon {
  color: #1677ff;
}

.health-card--中 .health-card__icon {
  color: #faad14;
}

.health-card--可 .health-card__icon {
  color: #fa8c16;
}

.health-card--差 .health-card__icon {
  color: #ff4d4f;
}

.health-card__title {
  overflow: hidden;
  font-size: 12px;
  color: rgb(0 0 0 / 65%);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.health-card__value {
  display: flex;
  gap: 2px;
  align-items: baseline;
  font-size: 12px;
  color: rgb(0 0 0 / 65%);
}

.health-card__value strong {
  font-size: 20px;
  font-weight: 600;
  line-height: 1;
  color: rgb(0 0 0 / 88%);
}

.health-card__capacity {
  overflow: hidden;
  font-size: 12px;
  color: rgb(0 0 0 / 45%);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.table-card__toolbar {
  padding: 12px 16px 4px;
}

.table-card__body {
  padding: 8px 16px 16px;
}

.table-card :deep(.ant-table) {
  font-size: 14px;
}

.table-card :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  background: #d7e8ff;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.table-card :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.table-card :deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
}

.table-card :deep(.ant-table-tbody > tr > td:last-child) {
  border-right: 0;
}

.table-card :deep(.ant-pagination) {
  margin-bottom: 0;
}

.health-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 28px;
  align-items: center;
}

.health-filter :deep(.ant-form-item) {
  margin-bottom: 0;
}

.health-filter :deep(.ant-form-item-control) {
  min-width: 260px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.health-score {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 130px;
}

.health-score__track {
  flex: 1;
  height: 10px;
  overflow: hidden;
  background: #f0f0f0;
  border-radius: 5px;
}

.health-score__fill {
  height: 100%;
  background: #52c41a;
  border-radius: 5px;
}

.health-score__fill--bad {
  background: #ffccc7;
}

.health-score__track--bad {
  background: #fff1f0;
  border: 1px solid #ffccc7;
}

.table-card :deep(.health-row--selected > td) {
  background: #e6f4ff !important;
}

@media (max-width: 767px) {
  .health-card {
    min-height: 80px;
    padding: 14px;
  }

  .health-filter {
    align-items: stretch;
  }

  .health-filter :deep(.ant-form-item) {
    width: 100%;
  }

  .health-filter :deep(.ant-form-item-control) {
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
