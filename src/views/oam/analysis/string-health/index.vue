<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';
import type { StationApi } from '#/api/oam/powerstation/station';

import type { TableColumnsType } from 'ant-design-vue';

import { computed, onMounted, reactive, ref, watch } from 'vue';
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
  Empty,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Spin,
  Table,
  Tag,
  Tree,
} from 'ant-design-vue';

import TableToolbar from '#/components/oam/table-toolbar/index.vue';

import {
  getStringHealthBatchList,
  getStringHealthPage,
} from '#/api/oam/analysis';
import { getStationPage } from '#/api/oam/powerstation/station';

defineOptions({ name: 'StringHealth' });

type HealthLevel = '优' | '良' | '中' | '可' | '差';

interface StationTreeNode {
  children?: StationTreeNode[];
  isStation?: boolean;
  key: string;
  stationName?: string;
  stationUuid?: string;
  title: string;
}

const route = useRoute();

const LEVELS: HealthLevel[] = ['优', '良', '中', '可', '差'];

/** 后端 stringHealthLevel 是数值：4 优 / 3 良 / 2 中 / 1 可 / 0 差 */
const LEVEL_BY_VALUE: Record<number, HealthLevel> = {
  0: '差',
  1: '可',
  2: '中',
  3: '良',
  4: '优',
};

/** 兼容后端下发的 stringHealthLevelDesc（优秀/良好/中等/一般/较差） */
const LEVEL_BY_DESC: Record<string, HealthLevel> = {
  一般: '可',
  中等: '中',
  优秀: '优',
  良好: '良',
  优: '优',
  良: '良',
  中: '中',
  可: '可',
  差: '差',
  较差: '差',
};

/* -------------------------------- 左侧电站 -------------------------------- */

const stationRows = ref<StationApi.StationRow[]>([]);
const stationLoading = ref(false);
const stationKeyword = ref('');
const selectedKeys = ref<string[]>([]);
const expandedKeys = ref<string[]>([]);
const treeScrollRef = ref<HTMLElement>();
const selectedStationUuid = ref<string>();
const selectedStationName = ref<string>();

/* -------------------------------- 右侧数据 -------------------------------- */

const batches = ref<AnalysisApi.StringHealthBatch[]>([]);
const batchId = ref<string>();
const statusFilter = ref<HealthLevel[]>([]);
const rows = ref<AnalysisApi.StringHealthRow[]>([]);
/** 该电站的等级汇总（不随状态筛选变化，接口固定返回全量汇总） */
const summary = ref<AnalysisApi.StringHealthOverview | null>(null);
const total = ref(0);
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(10);
const selectedRowKeys = ref<string[]>([]);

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

const statusOptions = LEVELS.map((level) => ({ label: level, value: level }));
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

/** 后端健康等级是数值，兼容中文/描述文案与分数兜底 */
function levelOf(row: Record<string, any>): HealthLevel {
  const raw: any = row?.stringHealthLevel;
  const numeric =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && raw.trim() !== ''
        ? Number(raw)
        : Number.NaN;
  if (!Number.isNaN(numeric) && LEVEL_BY_VALUE[numeric]) {
    return LEVEL_BY_VALUE[numeric]!;
  }
  const desc = String((row as any)?.stringHealthLevelDesc ?? '').trim();
  if (LEVEL_BY_DESC[desc]) {
    return LEVEL_BY_DESC[desc]!;
  }
  const score = Number((row as any)?.stringHealthScore ?? 0);
  if (score >= 90) return '优';
  if (score >= 75) return '良';
  if (score >= 65) return '中';
  if (score > 0) return '可';
  return '差';
}

/* ---------------------------- 电站树（省市分组） ---------------------------- */

/** 与电站列表一致：所在地区取自 provincecitydistrict（省-市-区） */
function regionOf(station: StationApi.StationRow) {
  const [province, city] = String(station.provincecitydistrict ?? '').split('-');
  return {
    city: (city ?? '').trim() || '其他',
    province: (province ?? '').trim() || '其他',
  };
}

const stationTree = computed<StationTreeNode[]>(() => {
  const provinces = new Map<string, StationTreeNode>();
  for (const station of stationRows.value) {
    const { city, province } = regionOf(station);
    let provinceNode = provinces.get(province);
    if (!provinceNode) {
      provinceNode = {
        children: [],
        key: `province:${province}`,
        title: province,
      };
      provinces.set(province, provinceNode);
    }
    const cityKey = `city:${province}/${city}`;
    let cityNode = provinceNode.children?.find((node) => node.key === cityKey);
    if (!cityNode) {
      cityNode = { children: [], key: cityKey, title: city };
      provinceNode.children?.push(cityNode);
    }
    cityNode.children?.push({
      isStation: true,
      key: `station:${station.uuid}`,
      stationName: station.name,
      stationUuid: station.uuid,
      title: station.name,
    });
  }
  // 省、市按拼音排序，与电站列表的地区字段顺序保持一致
  const sorted = [...provinces.values()].sort((a, b) =>
    a.title.localeCompare(b.title, 'zh-CN'),
  );
  for (const province of sorted) {
    province.children?.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'));
  }
  return sorted;
});

function filterStationNodes(nodes: StationTreeNode[], keyword: string): StationTreeNode[] {
  if (!keyword) {
    return nodes;
  }
  const result: StationTreeNode[] = [];
  for (const node of nodes) {
    if (node.title.toLowerCase().includes(keyword)) {
      result.push(node);
      continue;
    }
    const children = filterStationNodes(node.children ?? [], keyword);
    if (children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

const filteredStationTree = computed(() =>
  filterStationNodes(stationTree.value, stationKeyword.value.trim().toLowerCase()),
);

function collectExpandableKeys(nodes: StationTreeNode[]): string[] {
  return nodes.flatMap((node) =>
    node.children?.length
      ? [node.key, ...collectExpandableKeys(node.children)]
      : [],
  );
}

/** 等级卡片：数据取自接口返回的全量汇总（不受状态筛选影响） */
const overview = computed(() => {
  const data = summary.value;
  const quantityOf: Record<HealthLevel, number> = {
    优: Number(data?.niceQuantity ?? 0),
    良: Number(data?.goodQuantity ?? 0),
    中: Number(data?.generalQuantity ?? 0),
    可: Number(data?.differenceQuantity ?? 0),
    差: Number(data?.noPowerGenerationQuantity ?? 0),
  };
  const capacityOf: Record<HealthLevel, number> = {
    优: Number(data?.niceCapacity ?? 0),
    良: Number(data?.goodCapacity ?? 0),
    中: Number(data?.generalCapacity ?? 0),
    可: Number(data?.differenceCapacity ?? 0),
    差: Number(data?.noPowerGenerationCapacity ?? 0),
  };
  return LEVELS.map((level) => ({
    capacity: capacityOf[level].toFixed(2),
    count: quantityOf[level],
    label: level,
  }));
});

const totalOverview = computed(() => ({
  capacity: Number(summary.value?.totalCapacity ?? 0).toFixed(2),
  count: Number(summary.value?.totalQuantity ?? 0),
}));

/** 异常组串 = 未发电（健康等级「差」）的组串 */
const abnormalCount = computed(() =>
  Number(summary.value?.noPowerGenerationQuantity ?? 0),
);

const batchOptions = computed(() =>
  batches.value.map((batch) => ({
    label: `${batch.countStartTime ?? ''} 至 ${batch.countEndTime ?? ''}`,
    value: batch.id,
  })),
);

const batchLabel = computed(() => {
  const batch = batches.value.find((item) => item.id === batchId.value);
  return batch
    ? `${batch.countStartTime ?? ''} 至 ${batch.countEndTime ?? ''}`
    : '-';
});

const pagination = computed(() => ({
  current: currentPage.value,
  pageSize: pageSize.value,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal: (count: number, range: [number, number]) =>
    `第 ${range[0]}-${range[1]} 条/总共 ${count} 条`,
  total: total.value,
  onChange: (page: number, size: number) => {
    currentPage.value = page;
    pageSize.value = size;
    void loadRows();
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
    title: '组串容量(Wp)',
    width: 112,
  },
  {
    dataIndex: 'moduleQuantity',
    key: 'moduleQuantity',
    title: '组件数量',
    width: 80,
  },
  {
    dataIndex: 'maxModulePower',
    key: 'maxModulePower',
    title: '组件最大功率(W)',
    width: 132,
  },
];

function rowKey(row: Record<string, any>) {
  return row.id
    ? String(row.id)
    : `${row.siteName}-${row.devName}-${row.pvIndex}`;
}

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys: (number | string)[]) => {
    selectedRowKeys.value = keys.map((key) => String(key));
  },
}));

/** 电站所在的省/市节点 key，用于定位时自动展开 */
function ancestorKeysOf(station: StationApi.StationRow) {
  const { city, province } = regionOf(station);
  return [`province:${province}`, `city:${province}/${city}`];
}

function selectStation(station: StationApi.StationRow) {
  selectedStationUuid.value = station.uuid;
  selectedStationName.value = station.name;
  selectedKeys.value = [`station:${station.uuid}`];
  const ancestors = ancestorKeysOf(station);
  expandedKeys.value = [...new Set([...expandedKeys.value, ...ancestors])];
  scrollSelectedIntoView();
}

/** 选中项滚动到左侧树可视区域（电站较多时树很长，且不滚动整个页面） */
function scrollSelectedIntoView() {
  setTimeout(() => {
    const container = treeScrollRef.value;
    const el = container?.querySelector<HTMLElement>(
      '.ant-tree-node-selected',
    );
    if (!container || !el) {
      return;
    }
    const box = container.getBoundingClientRect();
    const item = el.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      container.scrollTop +=
        item.top - box.top - box.height / 2 + item.height / 2;
    }
  }, 60);
}

/** 点击省/市：展开并选中其下第一座电站（明细接口必须按电站查询） */
function selectFirstStationOf(node?: StationTreeNode) {
  const first = node?.children?.[0];
  if (!first) {
    return;
  }
  if (first.isStation && first.stationUuid) {
    selectedStationUuid.value = first.stationUuid;
    selectedStationName.value = first.stationName;
    selectedKeys.value = [first.key];
    return;
  }
  selectFirstStationOf(first);
}

function handleTreeSelect(keys: Array<number | string>, info?: any) {
  const node: StationTreeNode | undefined = info?.node;
  if (node?.isStation) {
    selectedKeys.value = String(node.key) ? [String(node.key)] : [];
    selectedStationUuid.value = node.stationUuid;
    selectedStationName.value = node.stationName;
  } else if (node) {
    // 省/市节点只做层级展开，数据仍按电站粒度查询
    expandedKeys.value = [...new Set([...expandedKeys.value, String(node.key)])];
    selectedKeys.value = [];
    selectFirstStationOf(node);
  } else {
    selectedKeys.value = keys.map((key) => String(key));
  }
  currentPage.value = 1;
  void loadRows();
}

function handleStationRefresh() {
  void loadStations();
  void loadRows();
}

watch(stationKeyword, () => {
  expandedKeys.value = collectExpandableKeys(filteredStationTree.value);
});

function handleBatchChange() {
  currentPage.value = 1;
  void loadRows();
}

function handleStatusChange() {
  currentPage.value = 1;
  void loadRows();
}

function applyQuery() {
  currentPage.value = 1;
  void loadRows();
}

function handleReset() {
  statusFilter.value = [];
  currentPage.value = 1;
  void loadRows();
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
  const selected = rows.value.filter((row) => keys.has(rowKey(row)));
  openDispatch(selected.length > 0 ? selected : rows.value);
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

/** 健康等级 -> 后端 stringHealthLevel 数值 */
const LEVEL_VALUE: Record<HealthLevel, number> = {
  优: 4,
  良: 3,
  中: 2,
  可: 1,
  差: 0,
};

/** 所有健康等级（后端要求 stringHealthLevelList 必传） */
const ALL_LEVELS = [4, 3, 2, 1, 0];

/**
 * 组串健康度分页查询
 * - 状态筛选走后端 stringHealthLevelList（不选则为全部等级）
 * - 汇总卡片取自同一响应里的全量汇总字段
 */
async function loadRows() {
  const siteUuid = selectedStationUuid.value;
  if (!batchId.value || !siteUuid) {
    rows.value = [];
    summary.value = null;
    total.value = 0;
    return;
  }
  const levelList =
    statusFilter.value.length > 0
      ? statusFilter.value.map((level) => LEVEL_VALUE[level]).join(',')
      : ALL_LEVELS.join(',');
  loading.value = true;
  try {
    const body = await getStringHealthPage({
      current: currentPage.value,
      pageSize: pageSize.value,
      siteUuid,
      stringHealthBatchId: batchId.value,
      stringHealthLevelList: levelList,
    });
    rows.value = body?.data?.list ?? [];
    summary.value = body?.data ?? null;
    total.value = Number(body?.total ?? body?.data?.totalCount ?? 0);
  } catch {
    // 请求层已统一提示错误，这里只兜底为空数据，避免未捕获的 Promise 异常
    rows.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

/** 左侧电站：与电站列表同一个接口（power_station/page），按电站名称后端查询 */
async function loadStations() {
  stationLoading.value = true;
  try {
    const body = await getStationPage({
      current: 1,
      pageSize: 500,
    });
    stationRows.value = body?.data ?? [];
  } catch {
    stationRows.value = [];
  } finally {
    stationLoading.value = false;
    const selected = stationRows.value.find(
      (station) => station.uuid === selectedStationUuid.value,
    );
    if (selected) {
      expandedKeys.value = ancestorKeysOf(selected);
    }
  }
}

async function loadBatches() {
  try {
    const list = (await getStringHealthBatchList()) ?? [];
    batches.value = list;
    if (!batchId.value && list[0]) {
      batchId.value = list[0].id;
    }
  } catch {
    batches.value = [];
  }
}

/** 路由带入的电站（默认站点）：支持 uuid 或电站名称 */
function resolveRouteStation() {
  const defaultSiteId = String(route.params.defaultSiteId ?? '');
  if (!defaultSiteId || defaultSiteId === 'undefined') {
    return undefined;
  }
  return stationRows.value.find(
    (station) =>
      station.uuid === defaultSiteId ||
      station.name === defaultSiteId ||
      station.name?.includes(defaultSiteId),
  );
}

onMounted(async () => {
  await Promise.all([loadBatches(), loadStations()]);
  // 明细接口必须按电站查询：优先用路由带入的电站，否则默认选中第一座
  const routeStation = resolveRouteStation() ?? stationRows.value[0];
  if (routeStation) {
    selectStation(routeStation);
  }
  await loadRows();
});
</script>

<template>
  <Page content-class="!p-0">
    <div class="string-health-page">
      <aside class="string-health-tree">
        <div class="tree-header">
          <span class="tree-title">选择电站</span>
          <div class="tree-actions">
            <Button
              size="small"
              title="刷新"
              type="text"
              @click="handleStationRefresh"
            >
              <RotateCw class="size-4" />
            </Button>
          </div>
        </div>

        <Input
          v-model:value="stationKeyword"
          allow-clear
          class="tree-search"
          placeholder="请输入查询"
        >
          <template #prefix>
            <IconifyIcon class="text-muted-foreground size-4" icon="lucide:search" />
          </template>
        </Input>

        <div class="tree-tip">
          异常组串数量：<b>{{ abnormalCount }}</b> 个
        </div>

        <div ref="treeScrollRef" class="tree-scroll">
          <Spin :spinning="stationLoading">
            <Empty
              v-if="!stationLoading && filteredStationTree.length === 0"
              description="暂无电站"
            />
            <Tree
              v-else
              v-model:expanded-keys="expandedKeys"
              v-model:selected-keys="selectedKeys"
              :tree-data="filteredStationTree"
              block-node
              class="station-tree"
              show-line
              @select="handleTreeSelect"
            >
              <template #title="node">
                <span
                  class="tree-node-name"
                  :class="node.isStation ? 'text-sm' : 'text-sm font-medium'"
                  :title="node.title"
                >
                  {{ node.title }}
                </span>
              </template>
            </Tree>
          </Spin>
        </div>
      </aside>
      <div class="string-health-content flex min-w-0 flex-1 flex-col gap-4">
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
              <Select
                v-model:value="batchId"
                class="w-[260px] max-w-full"
                :options="batchOptions"
                placeholder="请选择批次"
                show-search
                @change="handleBatchChange"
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
                placeholder="请选择健康等级"
                @change="handleStatusChange"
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
              :data-source="rows"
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
/* 电站名过长时省略，避免撑破左侧栏 */
.station-tree :deep(.ant-tree-node-content-wrapper) {
  min-width: 0;
}

.station-tree :deep(.ant-tree-title) {
  display: block;
  min-width: 0;
  overflow: hidden;
}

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

.string-health-page {
  display: flex;
  gap: 16px;
  align-items: stretch;
  min-height: calc(100vh - 150px);
  padding: 16px;
}

.string-health-tree {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  width: 280px;
  min-height: calc(100vh - 190px);
  padding: 12px 12px 8px;
  background: #fff;
  border-radius: 6px;
}

.tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
}

.tree-title {
  font-size: 18px;
  font-weight: 600;
  color: #000;
}

.tree-actions {
  display: flex;
  gap: 2px;
  align-items: center;
}

.tree-search {
  margin-bottom: 10px;
}

.tree-tip {
  padding: 5px 10px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #fa8c16;
  background: #fff7e6;
  border: 1px solid #ffd591;
  border-radius: 4px;
}

.tree-tip b {
  font-weight: 600;
  color: #f56c0b;
}

.tree-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.tree-scroll :deep(.ant-tree) {
  background: transparent;
}

.tree-scroll :deep(.ant-tree-node-content-wrapper) {
  min-width: 0;
}

.tree-node-name {
  display: block;
  min-width: 0;
  line-height: 1.5;
  white-space: normal;
  word-break: break-all;
}

.string-health-content {
  min-height: 0;
}

@media (max-width: 900px) {
  .string-health-page {
    flex-direction: column;
    min-height: auto;
  }

  .string-health-tree {
    width: 100%;
    min-height: 320px;
  }
}</style>
