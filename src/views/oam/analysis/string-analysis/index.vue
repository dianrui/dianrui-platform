<script lang="ts" setup>
import type {
  StringAnalysisAreaNode,
  StringAnalysisAreaTreeBody,
  StringAnalysisDetailData,
} from '#/api/oam/analysis/string-analysis';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { RotateCw, Settings } from '@vben/icons';

import {
  Button,
  Card,
  Empty,
  Form,
  FormItem,
  Input,
  Select,
  Spin,
  TabPane,
  Tabs,
  Tree,
} from 'ant-design-vue';

import { getStringHealthBatchList } from '#/api/oam/analysis';
import {
  getStringAnalysisAreaTree,
  getStringAnalysisDetail,
} from '#/api/oam/analysis/string-analysis';
import { getDictByKey } from '#/api/oam/powerstation/device';
import StringConfigModalComponent from '#/views/oam/powerstation/device/modules/string-config-modal.vue';

defineOptions({ name: 'StringInverterAnalysis' });

type PvTypeKey = 'GIVE_UP_TREATMENT' | 'NORMAL' | 'WAITING_FOR_RECOVERY';

interface LevelStyle {
  bgColor: string;
  color: string;
  label: string;
  pvColor: string;
}

/** 健康等级配色，与原站 enum.StringAnalysis.stringHealthLevel.* 一致 */
const HEALTH_LEVELS: Record<string, LevelStyle> = {
  0: {
    bgColor: '#FCB6B3',
    color: '#652216',
    label: '差',
    pvColor: '#DC2626',
  },
  1: {
    bgColor: '#FCDBB3',
    color: '#653516',
    label: '可',
    pvColor: '#EA580C',
  },
  2: {
    bgColor: '#FCF0B3',
    color: '#655516',
    label: '中',
    pvColor: '#CA8A04',
  },
  3: {
    bgColor: '#B3E5FC',
    color: '#164D65',
    label: '良',
    pvColor: '#2563EB',
  },
  4: {
    bgColor: '#B6FCB3',
    color: '#166534',
    label: '优',
    pvColor: '#16A326',
  },
};

/** 健康等级下拉/等级条顺序：优 -> 差 */
const HEALTH_LEVEL_KEYS = ['4', '3', '2', '1', '0'];

/** 运维可行性配色，与原站 enum.StringAnalysis.pvType.* 一致 */
const PV_TYPES: Record<PvTypeKey, LevelStyle> = {
  GIVE_UP_TREATMENT: {
    bgColor: '#e8e8e7',
    color: '#A6A6A6',
    label: '无法处理型',
    pvColor: '#6e6e6e',
  },
  NORMAL: {
    bgColor: '#B6FCB3',
    color: '#166534',
    label: '正常运维型',
    pvColor: '#16A326',
  },
  WAITING_FOR_RECOVERY: {
    bgColor: '#CFB3FC',
    color: '#611665',
    label: '等待恢复型',
    pvColor: '#A216A3',
  },
};

const PV_TYPE_KEYS: PvTypeKey[] = [
  'NORMAL',
  'WAITING_FOR_RECOVERY',
  'GIVE_UP_TREATMENT',
];

/** 运维可行性 -> 接口里的汇总字段前缀 */
const PV_TYPE_FIELDS: Record<PvTypeKey, string> = {
  GIVE_UP_TREATMENT: 'giveUpTreatment',
  NORMAL: 'normal',
  WAITING_FOR_RECOVERY: 'waitingForRecovery',
};

/** 健康等级 -> 接口里的汇总字段前缀 */
const LEVEL_FIELDS: Record<string, string> = {
  0: 'noPowerGeneration',
  1: 'difference',
  2: 'general',
  3: 'good',
  4: 'nice',
};

interface AnalysisTreeNode {
  children?: AnalysisTreeNode[];
  count: number;
  isStation: boolean;
  key: string;
  regionname: string;
  title: string;
  uuid: string;
}

const router = useRouter();

const [StringConfigModal, stringConfigModalApi] = useVbenModal({
  connectedComponent: StringConfigModalComponent,
});

const batches = ref<Array<{ countEndTime: string; countStartTime: string; id: string }>>(
  [],
);
const batchId = ref<string>();
const pvTypeOptions = ref<Array<{ label: string; value: PvTypeKey }>>([]);
const pvTypeDescMap = ref<Record<string, string>>({});
const activeType = ref<PvTypeKey>('NORMAL');
const selectedLevels = ref<string[]>([]);
const stationKeyword = ref('');

const treeBody = ref<StringAnalysisAreaTreeBody>();
const treeLoading = ref(false);
const expandedKeys = ref<string[]>([]);
const selectedKeys = ref<string[]>([]);
const selectedSite = ref<{ name: string; uuid: string }>({ name: '', uuid: '' });

const analysis = ref<StringAnalysisDetailData>();
const analysisLoading = ref(false);
/** 右侧内容容器（桌面端独立滚动），切站后回到顶部 */
const contentRef = ref<HTMLDivElement>();
/** 当前展示的数据来自回退批次时的批次文案（空表示就是所选批次） */
const fallbackBatchLabel = ref('');

/** 所选批次没有该电站的组串明细时，最多回溯几个批次 */
const FALLBACK_BATCH_LIMIT = 4;

let analysisSeq = 0;

function num(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function fixed(value: unknown) {
  return num(value).toFixed(2);
}

const batchOptions = computed(() =>
  batches.value.map((item) => ({
    label: `${item.countStartTime}至${item.countEndTime}`,
    value: item.id,
  })),
);

const batchLabel = computed(
  () =>
    batchOptions.value.find((item) => item.value === batchId.value)?.label ?? '',
);

const levelOptions = computed(() =>
  HEALTH_LEVEL_KEYS.map((key) => ({
    label: HEALTH_LEVELS[key]!.label,
    value: key,
  })),
);

/** 逆变器区空态文案：区分「该批次没有数据」与「筛选条件太窄」 */
const emptyHint = computed(() => {
  if (!selectedSite.value.uuid) {
    return '请选择左侧电站查看组串数据';
  }
  if (!analysis.value) {
    return '组串数据加载失败，请稍后重试';
  }
  return num(analysis.value.totalQuantity) === 0
    ? '该批次暂无该电站的组串数据'
    : '当前筛选条件下暂无组串数据';
});

const pvTypeTabs = computed(() =>
  pvTypeOptions.value.length > 0
    ? pvTypeOptions.value
    : PV_TYPE_KEYS.map((key) => ({
        label: PV_TYPES[key].label,
        value: key,
      })),
);

function toTreeNodes(nodes: StringAnalysisAreaNode[]): AnalysisTreeNode[] {
  return nodes.map((node) => {
    const children = node.children ?? [];
    const title = String(node.regionname ?? node.pathDesc ?? '');
    return {
      children: children.length > 0 ? toTreeNodes(children) : undefined,
      count: num(node.count),
      isStation: children.length === 0,
      key: String(node.uuid ?? node.path ?? ''),
      regionname: title,
      title,
      uuid: String(node.uuid ?? ''),
    };
  });
}

function filterTree(nodes: AnalysisTreeNode[], word: string): AnalysisTreeNode[] {
  if (!word) {
    return nodes;
  }
  const result: AnalysisTreeNode[] = [];
  for (const node of nodes) {
    const children = filterTree(node.children ?? [], word);
    if (node.title.toLowerCase().includes(word) || children.length > 0) {
      result.push({
        ...node,
        children: children.length > 0 ? children : undefined,
      });
    }
  }
  return result;
}

const treeData = computed(() =>
  filterTree(
    toTreeNodes(treeBody.value?.data ?? []),
    stationKeyword.value.trim().toLowerCase(),
  ),
);

function collectExpandedKeys(nodes: AnalysisTreeNode[]): string[] {
  const keys: string[] = [];
  for (const node of nodes) {
    if (node.children?.length) {
      keys.push(node.key);
      keys.push(...collectExpandedKeys(node.children));
    }
  }
  return keys;
}

function findStation(
  nodes: AnalysisTreeNode[],
  onlyWithData: boolean,
): AnalysisTreeNode | undefined {
  for (const node of nodes) {
    if (node.isStation) {
      if (!onlyWithData || node.count > 0) {
        return node;
      }
    } else {
      const matched = findStation(node.children ?? [], onlyWithData);
      if (matched) {
        return matched;
      }
    }
  }
  return undefined;
}

function findStationByKey(
  nodes: AnalysisTreeNode[],
  key: string,
): AnalysisTreeNode | undefined {
  for (const node of nodes) {
    if (node.key === key) {
      return node.isStation ? node : undefined;
    }
    const matched = findStationByKey(node.children ?? [], key);
    if (matched) {
      return matched;
    }
  }
  return undefined;
}

/** 顶部提示：未选状态时统计异常组串（差 + 未发电） */
const treeTip = computed(() => {
  const total = num(treeBody.value?.total);
  if (selectedLevels.value.length > 0) {
    const labels = selectedLevels.value
      .map((level) => HEALTH_LEVELS[level]?.label ?? level)
      .join('、');
    return `状态为${labels}的组串数量：${total}`;
  }
  return `异常组串数量：${total}`;
});

const kpis = computed(() => {
  const data: Record<string, any> = analysis.value ?? {};
  const install = num(data.installCapacity);
  const capacity = num(data.totalCapacity);
  const mismatch = Math.abs(install - capacity) > 1;
  return [
    {
      danger: mismatch,
      label: '装机容量',
      unit: 'kWp',
      value: fixed(install),
    },
    {
      danger: mismatch,
      label: '组串容量',
      unit: 'kWp',
      value: fixed(capacity),
    },
    {
      danger: false,
      label: '组串数量',
      unit: '个',
      value: String(num(data.totalQuantity)),
    },
    {
      danger: false,
      label: '组串最高满发小时数',
      unit: 'h',
      value: fixed(data.serviceHoursMax),
    },
    {
      danger: false,
      label: '组串平均满发小时数',
      unit: 'h',
      value: fixed(data.serviceHoursAvg),
    },
  ];
});

const typeCards = computed(() =>
  PV_TYPE_KEYS.map((key) => {
    const field = PV_TYPE_FIELDS[key];
    const data: Record<string, any> = analysis.value ?? {};
    return {
      capacity: fixed(data[`${field}Capacity`]),
      count: num(data[`${field}Quantity`]),
      key,
      label: pvTypeDescMap.value[key] ?? PV_TYPES[key].label,
      levels:
        key === 'NORMAL'
          ? HEALTH_LEVEL_KEYS.map((level) => ({
              ...HEALTH_LEVELS[level]!,
              count: num(data[`${LEVEL_FIELDS[level]}Quantity`]),
              key: level,
            }))
          : [],
    };
  }),
);

interface InverterGroup {
  devName: string;
  items: Array<Record<string, any>>;
  sn: string;
}

interface PvSection {
  inverters: InverterGroup[];
  key: string;
  title: string;
}

/** 组串按「运维可行性 -> 逆变器」两级分组，与原站一致 */
const pvSections = computed<PvSection[]>(() => {
  const rows: Array<Record<string, any>> = analysis.value?.list ?? [];
  const grouped = new Map<string, Map<string, InverterGroup>>();
  for (const row of rows) {
    const type = String(row.pvType ?? 'NORMAL');
    if (!grouped.has(type)) {
      grouped.set(type, new Map());
    }
    const byInverter = grouped.get(type)!;
    const sn = String(row.sn ?? row.devName ?? '');
    if (!byInverter.has(sn)) {
      byInverter.set(sn, {
        devName: String(row.devName ?? sn),
        items: [],
        sn,
      });
    }
    byInverter.get(sn)!.items.push(row);
  }
  return [...grouped.entries()]
    .sort(
      (a, b) =>
        PV_TYPE_KEYS.indexOf(a[0] as PvTypeKey) -
        PV_TYPE_KEYS.indexOf(b[0] as PvTypeKey),
    )
    .map(([type, byInverter]) => ({
      inverters: [...byInverter.values()]
        .map((inverter) => ({
          ...inverter,
          items: [...inverter.items].sort((a, b) =>
            String(a.pvIndex ?? '').localeCompare(String(b.pvIndex ?? ''), 'zh-CN', {
              numeric: true,
            }),
          ),
        }))
        .sort((a, b) =>
          a.devName.localeCompare(b.devName, 'zh-CN', { numeric: true }),
        ),
      key: type,
      title:
        pvTypeDescMap.value[type] ??
        PV_TYPES[type as PvTypeKey]?.label ??
        type,
    }));
});

/** 组串色块配色：无法处理型直接用灰色，其余按健康等级 */
function chipStyle(row: Record<string, any>) {
  const style =
    row.pvType === 'GIVE_UP_TREATMENT'
      ? PV_TYPES.GIVE_UP_TREATMENT
      : (HEALTH_LEVELS[String(row.stringHealthLevel ?? '0')] ??
        HEALTH_LEVELS['0']!);
  return {
    backgroundColor: style.bgColor,
    borderColor: style.pvColor,
    color: style.color,
  };
}

function formatScore(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return value;
}

function levelParam() {
  return selectedLevels.value.join(',');
}

/**
 * 明细接口的 stringHealthLevelList 同时接受运维可行性（pvType）与健康等级：
 * 传 WAITING_FOR_RECOVERY / GIVE_UP_TREATMENT 时只返回该类型的组串（原站也是这么传的），
 * 再叠加健康等级时两者是「与」关系，例如 NORMAL,4 只返回正常运维型里的「优」。
 */
function detailFilterParam() {
  return [activeType.value, ...selectedLevels.value].join(',');
}

async function loadDict() {
  try {
    const dict = await getDictByKey('pv_type');
    const list = dict?.valueList ?? [];
    pvTypeOptions.value = list.map((item) => ({
      label: item.desc,
      value: item.code as PvTypeKey,
    }));
    pvTypeDescMap.value = Object.fromEntries(
      list.map((item) => [item.code, item.desc]),
    );
  } catch {
    pvTypeOptions.value = [];
  }
}

async function loadBatches() {
  try {
    const list = await getStringHealthBatchList();
    batches.value = (list ?? []).filter((item) => item?.id !== undefined);
    batchId.value = batches.value[0]?.id;
  } catch {
    batches.value = [];
    batchId.value = undefined;
  }
}

async function loadAnalysis() {
  const site = selectedSite.value;
  if (!site.uuid || batchId.value === undefined) {
    analysis.value = undefined;
    fallbackBatchLabel.value = '';
    return;
  }
  const seq = ++analysisSeq;
  analysisLoading.value = true;
  const levelList = detailFilterParam();
  try {
    // 必须带当前运维可行性，否则切换「等待恢复型/无法处理型」后下方列表不变化；
    // 未选健康等级时只传类型即可（该参数不能为空）
    let data = (
      await getStringAnalysisDetail({
        current: 1,
        pageSize: 9999,
        siteUuid: site.uuid,
        stringHealthBatchId: batchId.value,
        stringHealthLevelList: levelList,
      })
    )?.data;
    if (seq !== analysisSeq) {
      return;
    }

    // 批次是按天增量跑的，新批次里可能只有少数电站在管组串明细
    // （totalQuantity = 0）。此时右侧 KPI 全为 0、逆变器整块消失，看起来就像
    // 「点了电站但右侧没数据」，所以回溯最近几个批次，找到第一个有明细的批次兜底。
    let fallbackLabel = '';
    if (data && num(data.totalQuantity) === 0) {
      const candidates = batches.value
        .filter((item) => String(item.id) !== String(batchId.value))
        .slice(0, FALLBACK_BATCH_LIMIT);
      for (const candidate of candidates) {
        const alt = await getStringAnalysisDetail({
          current: 1,
          pageSize: 9999,
          siteUuid: site.uuid,
          stringHealthBatchId: candidate.id,
          stringHealthLevelList: levelList,
        });
        if (seq !== analysisSeq) {
          return;
        }
        if (num(alt?.data?.totalQuantity) > 0) {
          data = alt?.data;
          fallbackLabel = `${candidate.countStartTime}至${candidate.countEndTime}`;
          break;
        }
      }
    }

    analysis.value = data ?? undefined;
    fallbackBatchLabel.value = fallbackLabel;
    contentRef.value?.scrollTo?.({ top: 0 });
  } catch {
    if (seq === analysisSeq) {
      analysis.value = undefined;
      fallbackBatchLabel.value = '';
    }
  } finally {
    if (seq === analysisSeq) {
      analysisLoading.value = false;
    }
  }
}

function selectSite(node: AnalysisTreeNode) {
  selectedKeys.value = [node.key];
  selectedSite.value = { name: node.regionname, uuid: node.uuid };
  loadAnalysis();
}

async function loadTree() {
  if (batchId.value === undefined) {
    treeBody.value = undefined;
    selectedKeys.value = [];
    selectedSite.value = { name: '', uuid: '' };
    analysis.value = undefined;
    return;
  }
  treeLoading.value = true;
  try {
    const body = await getStringAnalysisAreaTree({
      areaLevel: 2,
      pvTypeList: activeType.value,
      stringHealthBatchId: batchId.value,
      stringHealthLevelList: levelParam(),
    });
    treeBody.value = body;
    const nodes = toTreeNodes(body?.data ?? []);
    expandedKeys.value = collectExpandedKeys(nodes);
    const current = selectedSite.value.uuid
      ? findStationByKey(nodes, selectedSite.value.uuid)
      : undefined;
    const next = current ?? findStation(nodes, true) ?? findStation(nodes, false);
    if (next) {
      selectSite(next);
    } else {
      selectedKeys.value = [];
      selectedSite.value = { name: '', uuid: '' };
      analysis.value = undefined;
    }
  } catch {
    treeBody.value = undefined;
  } finally {
    treeLoading.value = false;
  }
}

function handleTypeChange(key: number | string) {
  const value = String(key) as PvTypeKey;
  if (!PV_TYPE_KEYS.includes(value) || activeType.value === value) {
    return;
  }
  activeType.value = value;
  loadTree();
}

function handleBatchChange() {
  loadTree();
}

function handleLevelsChange() {
  loadTree();
}

function handleTreeSelect(keys: Array<number | string>, info: any) {
  const node = info?.node as AnalysisTreeNode | undefined;
  // 省/市级节点没有组串明细，点它不应把右侧已选电站的数据清空，直接把选中态还原
  if (!node?.isStation) {
    selectedKeys.value = selectedSite.value.uuid
      ? [selectedSite.value.uuid]
      : [];
    return;
  }
  selectedKeys.value = keys.map(String);
  selectedSite.value = { name: node.regionname, uuid: node.uuid };
  loadAnalysis();
}

function refresh() {
  loadTree();
}

function openDispatch() {
  if (!selectedSite.value.uuid) {
    return;
  }
  router.push({
    name: 'StringHealth',
    params: { defaultSiteId: selectedSite.value.uuid },
  });
}

function openStringConfig(inverter: InverterGroup) {
  if (!inverter.sn) {
    return;
  }
  stringConfigModalApi.setData({ sns: [inverter.sn] }).open();
}

onMounted(async () => {
  await loadDict();
  await loadBatches();
  await loadTree();
});
</script>

<template>
  <Page auto-content-height>
    <StringConfigModal />
    <div
      class="flex h-full flex-col gap-3 overflow-y-auto pb-2 lg:overflow-hidden"
    >
      <h1 class="px-1 text-xl font-semibold">电站组串分析</h1>

      <div class="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <div
          class="flex w-full shrink-0 flex-col rounded-lg bg-white p-4 shadow-sm lg:h-full lg:w-[330px]"
        >
          <Tabs
            :active-key="activeType"
            size="small"
            @change="handleTypeChange"
          >
            <TabPane
              v-for="item in pvTypeTabs"
              :key="item.value"
              :tab="item.label"
            />
          </Tabs>

          <Form class="string-filter" layout="vertical">
            <FormItem label="选择批次">
              <Select
                v-model:value="batchId"
                :options="batchOptions"
                option-filter-prop="label"
                placeholder="请选择批次"
                show-search
                @change="handleBatchChange"
              />
            </FormItem>
            <FormItem label="组串状态">
              <Select
                v-model:value="selectedLevels"
                allow-clear
                :max-tag-count="2"
                mode="multiple"
                :options="levelOptions"
                placeholder="请选择组串状态"
                @change="handleLevelsChange"
              />
            </FormItem>
            <FormItem label="电站名称">
              <Input
                v-model:value="stationKeyword"
                allow-clear
                placeholder="请输入电站名称或省市地区"
              />
            </FormItem>
          </Form>

          <div
            class="text-muted-foreground mb-2 flex items-center justify-between gap-2 text-xs"
          >
            <span class="truncate">{{ treeTip }}</span>
            <Button size="small" title="刷新" type="text" @click="refresh">
              <RotateCw class="size-3.5" />
            </Button>
          </div>

          <Spin :spinning="treeLoading" wrapper-class-name="string-tree-spin">
            <div
              class="max-h-[50vh] min-h-0 flex-1 overflow-auto pr-1 lg:max-h-none"
            >
              <Tree
                v-if="treeData.length > 0"
                v-model:expanded-keys="expandedKeys"
                v-model:selected-keys="selectedKeys"
                :tree-data="treeData"
                block-node
                @select="handleTreeSelect"
              >
                <template #title="node">
                  <span class="flex w-full items-center justify-between gap-2">
                    <span class="truncate">{{ node.regionname }}</span>
                    <span
                      v-if="Number(node.count) > 0"
                      class="shrink-0 text-xs text-red-500"
                    >
                      {{ node.count }}
                    </span>
                  </span>
                </template>
              </Tree>
              <Empty
                v-else-if="!treeLoading"
                class="py-10"
                description="暂无电站数据"
              />
            </div>
          </Spin>
        </div>

        <div
          ref="contentRef"
          class="min-w-0 flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1"
        >
          <Spin :spinning="analysisLoading">
            <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              <div
                v-for="item in kpis"
                :key="item.label"
                class="rounded-lg bg-white p-4 shadow-sm"
              >
                <div class="text-muted-foreground truncate text-xs">
                  {{ item.label }}
                </div>
                <div class="mt-2 truncate">
                  <span
                    class="text-xl font-semibold"
                    :class="item.danger ? 'text-red-500' : ''"
                  >
                    {{ item.value }}
                  </span>
                  <span class="text-muted-foreground ml-1 text-xs">
                    {{ item.unit }}
                  </span>
                </div>
              </div>
            </div>

            <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div
                v-for="card in typeCards"
                :key="card.key"
                class="relative cursor-pointer rounded-lg border bg-white p-4 transition-shadow hover:shadow"
                :class="
                  activeType === card.key
                    ? 'border-blue-500 shadow'
                    : 'border-border'
                "
                @click="handleTypeChange(card.key)"
              >
                <div class="flex items-center justify-between">
                  <span class="text-sm font-semibold">{{ card.label }}</span>
                  <span
                    v-if="activeType === card.key"
                    class="flex size-5 items-center justify-center rounded-full bg-blue-500 text-xs text-white"
                  >
                    ✓
                  </span>
                </div>
                <div class="mt-2 flex flex-wrap items-baseline gap-x-1">
                  <span class="text-2xl font-semibold">{{ card.count }}</span>
                  <span class="text-muted-foreground text-xs">个</span>
                  <span class="ml-2 text-base font-medium">
                    {{ card.capacity }}
                  </span>
                  <span class="text-muted-foreground text-xs">kWp</span>
                </div>
                <div
                  v-if="card.levels.length"
                  class="mt-3 grid grid-cols-5 gap-1"
                >
                  <div
                    v-for="level in card.levels"
                    :key="level.key"
                    class="min-w-0 text-[11px] leading-4"
                  >
                    <div class="truncate">
                      {{ level.label }}:{{ level.count }}个
                    </div>
                    <div
                      class="mt-1 h-1 rounded"
                      :style="{ backgroundColor: level.pvColor }"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span class="text-base font-semibold">
                {{ selectedSite.name }}
              </span>
              <Button
                type="primary"
                :disabled="!selectedSite.uuid"
                @click="openDispatch"
              >
                我要派单
              </Button>
            </div>

            <div
              v-if="fallbackBatchLabel"
              class="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-700"
            >
              所选批次（{{ batchLabel }}）暂无该电站的组串明细，当前展示
              {{ fallbackBatchLabel }} 批次的数据；如需严格按所选批次查看，可在左侧切换批次。
            </div>

            <div v-if="pvSections.length" class="mt-3 flex flex-col gap-4">
              <section v-for="section in pvSections" :key="section.key">
                <div class="mb-2 text-sm font-semibold">
                  {{ section.title }}
                </div>
                <div
                  class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                >
                  <Card
                    v-for="inverter in section.inverters"
                    :key="inverter.sn"
                    :bordered="false"
                    size="small"
                  >
                    <template #title>
                      <span class="text-sm font-medium">
                        {{ inverter.devName }}
                      </span>
                    </template>
                    <template #extra>
                      <Button
                        size="small"
                        title="组串配置"
                        type="text"
                        @click="openStringConfig(inverter)"
                      >
                        <Settings class="size-4" />
                      </Button>
                    </template>
                    <div class="grid grid-cols-3 gap-1.5 2xl:grid-cols-4">
                      <div
                        v-for="item in inverter.items"
                        :key="item.id ?? item.pvIndex"
                        class="rounded-md border p-1.5 text-center"
                        :style="chipStyle(item)"
                      >
                        <div class="text-xs opacity-80">
                          {{ item.pvIndex }}
                        </div>
                        <div class="text-lg font-semibold">
                          {{ formatScore(item.stringHealthScore) }}
                        </div>
                        <div class="text-xs opacity-80">
                          {{ item.serviceHours }}h
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              </section>
            </div>
            <Empty v-else class="mt-10" :description="emptyHint" />
          </Spin>
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.string-filter :deep(.ant-form-item) {
  margin-bottom: 14px;
}

.string-filter :deep(.ant-form-item:last-child) {
  margin-bottom: 12px;
}

/* 左侧卡片：树区域吃掉剩余高度并在卡片内滚动，避免省份树溢出白色卡片 */
.string-tree-spin,
.string-tree-spin :deep(.ant-spin-container) {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}
</style>
