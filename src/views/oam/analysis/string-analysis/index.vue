<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { Settings } from '@vben/icons';

import {
  Button,
  Card,
  DatePicker,
  Empty,
  Form,
  FormItem,
  Input,
  Select,
  TabPane,
  Tabs,
  Tree,
} from 'ant-design-vue';

import { getDevicePage } from '#/api/oam/powerstation/device';
import StringConfigModalComponent from '#/views/oam/powerstation/device/modules/string-config-modal.vue';

defineOptions({ name: 'StringInverterAnalysis' });

const router = useRouter();

const [StringConfigModal, stringConfigModalApi] = useVbenModal({
  connectedComponent: StringConfigModalComponent,
});

const snByGroupName = ref<Record<string, string>>({});

onMounted(async () => {
  try {
    const body = await getDevicePage({ current: 1, pageSize: 1000 });
    snByGroupName.value = Object.fromEntries(
      (body?.data ?? []).map((device) => [device.name, device.sn]),
    );
  } catch {
    snByGroupName.value = {};
  }
});

interface InverterGroup {
  name: string;
  pvs: PvItem[];
}

interface PvItem {
  hours: number;
  level: number;
  name: string;
}

interface RegionNode {
  children?: RegionNode[];
  count: number;
  key: string;
  title: string;
}

type TypeKey = 'GIVE_UP_TREATMENT' | 'NORMAL' | 'WAITING_FOR_RECOVERY';

const pv = (name: string, hours: number, level = 100): PvItem => ({
  hours,
  level,
  name,
});

const allGroups: InverterGroup[] = [
  {
    name: '6#NB',
    pvs: [
      pv('PV20', -0.01, 0),
      pv('PV1', 3.59),
      pv('PV2', 3.52),
      pv('PV3', 3.59),
      pv('PV4', 3.49),
      pv('PV5', 3.6),
      pv('PV7', 4.86),
      pv('PV9', 3.5),
      pv('PV11', 3.62),
      pv('PV13', 3.64),
      pv('PV15', 3.76),
      pv('PV17', 3.6),
      pv('PV19', 3.75),
    ],
  },
  {
    name: '1#NB',
    pvs: [
      pv('PV1', 2.4),
      pv('PV2', 2.36),
      pv('PV3', 2.44),
      pv('PV4', 2.29),
      pv('PV5', 2.35),
      pv('PV7', 2.47),
      pv('PV9', 2.45),
      pv('PV11', 2.41),
      pv('PV13', 1.46),
      pv('PV15', 1.49),
      pv('PV17', 1.47),
      pv('PV19', 1.44),
    ],
  },
  {
    name: '2#NB',
    pvs: [
      pv('PV1', 2.97),
      pv('PV2', 2.88),
      pv('PV3', 2.88),
      pv('PV4', 2.89),
      pv('PV5', 2.93),
      pv('PV7', 2.96),
      pv('PV9', 2.94),
      pv('PV11', 2.96),
      pv('PV13', 1.83),
      pv('PV15', 1.85),
      pv('PV17', 1.8),
      pv('PV19', 1.84),
    ],
  },
  {
    name: '3#NB',
    pvs: [
      pv('PV1', 3.47),
      pv('PV2', 3.56),
      pv('PV3', 3.46),
      pv('PV4', 3.58),
      pv('PV5', 3.52),
      pv('PV7', 3.66),
      pv('PV9', 3.54),
      pv('PV11', 3.66),
      pv('PV13', 3.57),
      pv('PV15', 3.67),
      pv('PV17', 3.45),
      pv('PV19', 3.53),
    ],
  },
  {
    name: '4#NB',
    pvs: [
      pv('PV1', 3.5),
      pv('PV2', 3.5),
      pv('PV3', 3.53),
      pv('PV4', 3.46),
      pv('PV5', 3.61),
      pv('PV7', 3.65),
      pv('PV9', 3.57),
      pv('PV11', 3.59),
      pv('PV13', 3.6),
      pv('PV15', 3.61),
      pv('PV17', 3.62),
      pv('PV19', 3.69),
    ],
  },
  {
    name: '5#NB',
    pvs: [
      pv('PV1', 3.57),
      pv('PV2', 3.54),
      pv('PV3', 3.59),
      pv('PV4', 3.47),
      pv('PV5', 3.62),
      pv('PV7', 3.68),
      pv('PV9', 3.56),
      pv('PV11', 3.63),
      pv('PV13', 3.59),
      pv('PV15', 3.6),
      pv('PV17', 3.56),
      pv('PV19', 3.61),
    ],
  },
  {
    name: '7#NB',
    pvs: [
      pv('PV1', 3.35),
      pv('PV2', 3.16),
      pv('PV3', 3.36),
      pv('PV4', 3.25),
      pv('PV5', 3.36),
      pv('PV6', 3.2),
      pv('PV7', 3.41),
      pv('PV8', 3.22),
    ],
  },
];

const baseTree: RegionNode[] = [
  {
    children: [
      {
        children: [
          { count: 1, key: 'site-bdh', title: '不冻河净水厂光伏' },
          { count: 7, key: 'site-sdx', title: '三大倾污水厂' },
        ],
        count: 8,
        key: 'city-wlcb',
        title: '乌兰察布市',
      },
    ],
    count: 8,
    key: 'region-nm',
    title: '内蒙古自治区',
  },
  { count: 81, key: 'region-sx', title: '山西省' },
  { count: 0, key: 'region-sxx', title: '陕西省' },
  { count: 0, key: 'region-other', title: '其他' },
];

const activeType = ref<TypeKey>('NORMAL');
const selectedKeys = ref<Array<number | string>>(['site-bdh']);
const batch = ref<any>();
const statusFilter = ref<string[]>([]);
const stationKeyword = ref('');

const statusOptions = ['优', '良', '中', '可', '差'].map((level) => ({
  label: level,
  value: level,
}));

const typeCards = [
  {
    capacity: '857.66',
    count: 81,
    key: 'NORMAL' as TypeKey,
    label: '正常运维型',
    levels: [
      { color: '#b6fcb3', label: '优', value: 80 },
      { color: '#b3e5fc', label: '良', value: 0 },
      { color: '#fcf0b3', label: '中', value: 0 },
      { color: '#fcdbb3', label: '可', value: 0 },
      { color: '#fcb6b3', label: '差', value: 1 },
    ],
  },
  {
    capacity: '0',
    count: 0,
    key: 'WAITING_FOR_RECOVERY' as TypeKey,
    label: '等待恢复型',
    levels: [],
  },
  {
    capacity: '0',
    count: 0,
    key: 'GIVE_UP_TREATMENT' as TypeKey,
    label: '无法处理型',
    levels: [],
  },
];

const kpis = [
  { label: '装机容量', unit: 'kWp', value: '1' },
  { label: '组串容量', unit: 'kWp', value: '857.66' },
  { label: '组串数量', unit: '个', value: '81' },
  { label: '组串最高满发小时数', unit: 'h', value: '4.86' },
  { label: '组串平均满发小时数', unit: 'h', value: '3.15' },
];

function filterTree(nodes: RegionNode[], keyword: string): RegionNode[] {
  const word = keyword.trim().toLowerCase();
  if (!word) {
    return nodes;
  }
  const result: RegionNode[] = [];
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

function findNode(nodes: RegionNode[], key?: string): RegionNode | undefined {
  if (!key) {
    return undefined;
  }
  for (const node of nodes) {
    if (node.key === key) {
      return node;
    }
    const match = findNode(node.children ?? [], key);
    if (match) {
      return match;
    }
  }
  return undefined;
}

const treeData = computed(() => filterTree(baseTree, stationKeyword.value));

const selectedSiteName = computed(() => {
  const key = selectedKeys.value[0];
  const node = key === undefined ? undefined : findNode(baseTree, String(key));
  if (!node) {
    return '不冻河净水厂光伏';
  }
  return node.key === 'site-sdx' ? node.title : '不冻河净水厂光伏';
});

const siteHasData = computed(() => String(selectedKeys.value[0]) !== 'site-sdx');

function levelOf(level: number) {
  if (level >= 95) return '优';
  if (level >= 85) return '良';
  if (level >= 70) return '中';
  if (level >= 60) return '可';
  return '差';
}

const filteredGroups = computed<InverterGroup[]>(() => {
  if (activeType.value !== 'NORMAL' || !siteHasData.value) {
    return [];
  }
  if (statusFilter.value.length === 0) {
    return allGroups;
  }
  return allGroups
    .map((group) => ({
      ...group,
      pvs: group.pvs.filter((item) =>
        statusFilter.value.includes(levelOf(item.level)),
      ),
    }))
    .filter((group) => group.pvs.length > 0);
});

function handleTypeChange(key: number | string) {
  const value = String(key);
  if (
    value === 'NORMAL' ||
    value === 'WAITING_FOR_RECOVERY' ||
    value === 'GIVE_UP_TREATMENT'
  ) {
    activeType.value = value as TypeKey;
  }
}

function openDispatch() {
  const key = String(selectedKeys.value[0] ?? '');
  const siteName = key.startsWith('site-') ? selectedSiteName.value : undefined;
  router.push({
    name: 'StringHealth',
    params: siteName ? { defaultSiteId: siteName } : {},
  });
}

function openStringConfig(group: InverterGroup) {
  const sn = snByGroupName.value[group.name] ?? group.name;
  stringConfigModalApi.setData({ sns: [sn] }).open();
}
</script>

<template>
  <Page auto-content-height>
    <StringConfigModal />
    <div class="flex h-full flex-col gap-3 overflow-auto pb-2">
      <h1 class="px-1 text-xl font-semibold">电站组串分析</h1>

      <div class="flex min-h-0 flex-col gap-4 lg:flex-row">
        <div
          class="w-full shrink-0 rounded-lg bg-white p-4 shadow-sm lg:w-[330px]"
        >
          <Tabs
            :active-key="activeType"
            size="small"
            @change="handleTypeChange"
          >
            <TabPane key="NORMAL" tab="正常运维型" />
            <TabPane key="WAITING_FOR_RECOVERY" tab="等待恢复型" />
            <TabPane key="GIVE_UP_TREATMENT" tab="伤重弃疗型" />
          </Tabs>

          <Form class="string-filter" layout="vertical">
            <FormItem label="选择批次">
              <DatePicker.RangePicker
                v-model:value="batch"
                allow-clear
                class="w-full"
                format="YYYY-MM-DD"
                :placeholder="['开始日期', '结束日期']"
              />
            </FormItem>
            <FormItem label="组串状态">
              <Select
                v-model:value="statusFilter"
                allow-clear
                :max-tag-count="2"
                mode="multiple"
                :options="statusOptions"
                placeholder="请选择组串状态"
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

          <div class="text-muted-foreground mb-2 text-xs">
            异常组串数量：<span class="text-foreground">89</span>
          </div>

          <Tree
            v-model:selected-keys="selectedKeys"
            :tree-data="treeData"
            block-node
            default-expand-all
          >
            <template #title="node">
              <span class="flex w-full items-center justify-between gap-2">
                <span class="truncate">{{ node.title }}</span>
                <span
                  v-if="Number(node.count) > 0"
                  class="text-muted-foreground shrink-0 text-xs"
                >
                  {{ node.count }}
                </span>
              </span>
            </template>
          </Tree>
        </div>

        <div class="min-w-0 flex-1">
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
                <span class="text-xl font-semibold">{{ item.value }}</span>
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
              @click="activeType = card.key"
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
                <span class="ml-2 text-base font-medium">{{ card.capacity }}</span>
                <span class="text-muted-foreground text-xs">kWp</span>
              </div>
              <div v-if="card.levels.length" class="mt-3 grid grid-cols-5 gap-1">
                <div
                  v-for="level in card.levels"
                  :key="level.label"
                  class="min-w-0 text-[11px] leading-4"
                >
                  <div class="truncate">{{ level.label }}:{{ level.value }}个</div>
                  <div
                    class="mt-1 h-1 rounded"
                    :style="{ backgroundColor: level.color }"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span class="text-base font-semibold">{{ selectedSiteName }}</span>
            <Button
              type="primary"
              :disabled="filteredGroups.length === 0"
              @click="openDispatch"
            >
              我要派单
            </Button>
          </div>

          <div
            v-if="filteredGroups.length > 0"
            class="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          >
            <Card
              v-for="group in filteredGroups"
              :key="group.name"
              :bordered="false"
              size="small"
            >
              <template #title>
                <span class="text-sm font-medium">{{ group.name }}</span>
              </template>
              <template #extra>
                <Button
                  size="small"
                  title="组串配置"
                  type="text"
                  @click="openStringConfig(group)"
                >
                  <Settings class="size-4" />
                </Button>
              </template>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div
                  v-for="item in group.pvs"
                  :key="item.name"
                  class="string-pv-tile rounded-md border p-2 text-center"
                  :class="
                    item.level === 0
                      ? 'border-red-300 bg-red-50'
                      : 'border-border bg-white'
                  "
                >
                  <Button
                    class="string-pv-gear"
                    size="small"
                    title="组串配置"
                    type="text"
                    @click.stop="openStringConfig(group)"
                  >
                    <Settings class="size-3.5" />
                  </Button>
                  <div class="text-muted-foreground text-xs">
                    {{ item.name }}
                  </div>
                  <div
                    class="text-lg font-semibold"
                    :class="item.level === 0 ? 'text-red-500' : ''"
                  >
                    {{ item.level }}
                  </div>
                  <div class="text-muted-foreground text-xs">
                    {{ item.hours }}h
                  </div>
                </div>
              </div>
            </Card>
          </div>
          <Empty v-else class="mt-10" description="暂无组串数据" />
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

.string-pv-tile {
  position: relative;
}

.string-pv-gear {
  position: absolute;
  top: 1px;
  right: 1px;
  width: 20px;
  height: 20px;
  padding: 0;
  color: #8c8c8c;
  opacity: 0.55;
  transition: opacity 0.2s ease;
}

.string-pv-tile:hover .string-pv-gear {
  color: #1677ff;
  opacity: 1;
}</style>
