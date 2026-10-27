<script lang="ts" setup>
import type { ECOption } from '@vben/plugins/echarts';

import { computed, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { Search } from '@vben/icons';

import {
  Card,
  Col,
  Descriptions,
  Input,
  Row,
  Tag,
  Tree,
} from 'ant-design-vue';

import ChartCard from '../components/chart-card.vue';
import MetricCard from '../components/metric-card.vue';

defineOptions({ name: 'PowerStationRealtime' });

const keyword = ref('');
const selectedKeys = ref<string[]>(['dev-1']);
const expandedKeys = ref<string[]>(['st-1', 'st-2']);

const treeData = [
  {
    key: 'st-1',
    title: '中天钢铁集团（南通）有限公司',
    children: [
      { key: 'dev-1', title: '1# 逆变器' },
      { key: 'dev-2', title: '2# 逆变器' },
      { key: 'dev-3', title: '1# 关口表' },
    ],
  },
  {
    key: 'st-2',
    title: '江苏永钢集团有限公司',
    children: [
      { key: 'dev-4', title: '1# 逆变器' },
      { key: 'dev-5', title: '环境监测仪' },
    ],
  },
  {
    key: 'st-3',
    title: '南通中集能源装备有限公司',
    children: [
      { key: 'dev-6', title: '1# 逆变器' },
      { key: 'dev-7', title: '2# 逆变器' },
    ],
  },
];

const deviceMap: Record<
  string,
  { model: string; name: string; sn: string; station: string; status: string; type: string }
> = {
  'dev-1': { model: 'SUN2000-100KTL-M1', name: '1# 逆变器', sn: 'INV20260001', station: '中天钢铁集团（南通）有限公司', status: '运行中', type: '逆变器' },
  'dev-2': { model: 'SUN2000-100KTL-M1', name: '2# 逆变器', sn: 'INV20260002', station: '中天钢铁集团（南通）有限公司', status: '运行中', type: '逆变器' },
  'dev-3': { model: 'DTSU666', name: '1# 关口表', sn: 'METER20260001', station: '中天钢铁集团（南通）有限公司', status: '运行中', type: '电表' },
  'dev-4': { model: 'SG110CX', name: '1# 逆变器', sn: 'INV20260004', station: '江苏永钢集团有限公司', status: '运行中', type: '逆变器' },
  'dev-5': { model: 'HUAWEI SmartLogger', name: '环境监测仪', sn: 'ENV20260001', station: '江苏永钢集团有限公司', status: '离线', type: '环境监测仪' },
  'dev-6': { model: 'GW75K-MT', name: '1# 逆变器', sn: 'INV20260006', station: '南通中集能源装备有限公司', status: '运行中', type: '逆变器' },
  'dev-7': { model: 'GW75K-MT', name: '2# 逆变器', sn: 'INV20260007', station: '南通中集能源装备有限公司', status: '告警', type: '逆变器' },
};

const treeDataFiltered = computed(() => {
  if (!keyword.value) return treeData;
  const kw = keyword.value.toLowerCase();
  return treeData
    .map((station) => ({
      ...station,
      children: station.children?.filter((item) =>
        item.title.toLowerCase().includes(kw),
      ),
    }))
    .filter(
      (station) =>
        station.title.toLowerCase().includes(kw) ||
        (station.children && station.children.length > 0),
    );
});

const selectedDevice = computed(() => {
  const key = selectedKeys.value[0] ?? 'dev-1';
  return (
    deviceMap[key] ?? {
      model: '-',
      name: '请选择设备',
      sn: '-',
      station: '-',
      status: '-',
      type: '-',
    }
  );
});

const powerOption = computed<ECOption>(() => ({
  color: ['#1890ff'],
  grid: { bottom: 36, left: 56, right: 24, top: 36 },
  series: [
    {
      areaStyle: { opacity: 0.14 },
      data: Array.from({ length: 24 }, (_, index) =>
        Math.max(0, Math.round(Math.sin(((index - 5) / 24) * Math.PI) * 86)),
      ),
      name: '有功功率',
      smooth: true,
      type: 'line',
    },
  ],
  tooltip: { trigger: 'axis' },
  xAxis: {
    boundaryGap: false,
    data: Array.from({ length: 24 }, (_, index) => `${String(index).padStart(2, '0')}:00`),
    type: 'category',
  },
  yAxis: { name: 'kW', splitLine: { lineStyle: { type: 'dashed' } }, type: 'value' },
}));

const compositionOption = computed<ECOption>(() => ({
  color: ['#1890ff', '#52c41a', '#faad14'],
  legend: { bottom: 0 },
  series: [
    {
      data: [
        { name: '自用电量', value: 428 },
        { name: '上网电量', value: 186 },
        { name: '损耗电量', value: 14 },
      ],
      label: { show: false },
      radius: ['42%', '66%'],
      type: 'pie',
    },
  ],
  tooltip: { trigger: 'item' },
}));

const statusColor = computed(() =>
  selectedDevice.value.status === '运行中'
    ? 'green'
    : selectedDevice.value.status === '告警'
      ? 'orange'
      : 'default',
);
</script>

<template>
  <Page title="实时监测" content-class="!p-4">
    <Row :gutter="[16, 16]">
      <Col :lg="6" :span="24">
        <Card :bordered="false" class="h-full rounded-xl shadow-sm" title="电站与设备">
          <Input
            v-model:value="keyword"
            allow-clear
            placeholder="搜索电站或设备"
          >
            <template #prefix>
              <Search class="text-muted-foreground size-4" />
            </template>
          </Input>
          <div class="mt-3 max-h-[640px] overflow-auto">
            <Tree
              v-model:expanded-keys="expandedKeys"
              v-model:selected-keys="selectedKeys"
              :tree-data="treeDataFiltered"
              block-node
              default-expand-all
            />
          </div>
        </Card>
      </Col>

      <Col :lg="18" :span="24">
        <Card :bordered="false" class="mb-4 rounded-xl shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2 text-lg font-semibold">
                {{ selectedDevice.station }}
                <Tag :color="statusColor">{{ selectedDevice.status }}</Tag>
              </div>
              <div class="text-muted-foreground mt-1 text-sm">
                {{ selectedDevice.name }} · {{ selectedDevice.sn }}
              </div>
            </div>
            <div class="text-muted-foreground flex items-center gap-4 text-sm">
              <span>最后更新：2026-10-26 19:30:00</span>
              <Tag color="blue">实时数据</Tag>
            </div>
          </div>
        </Card>

        <Row :gutter="[16, 16]" class="mb-4">
          <Col :lg="6" :sm="12" :span="24">
            <MetricCard label="当前功率" sub="较上一时刻 +2.4%" unit="kW" value="82.6" />
          </Col>
          <Col :lg="6" :sm="12" :span="24">
            <MetricCard label="今日发电量" sub="目标完成率 86%" unit="kWh" value="628.4" />
          </Col>
          <Col :lg="6" :sm="12" :span="24">
            <MetricCard label="等效利用小时" sub="本月累计 186.5 h" unit="h" value="4.86" />
          </Col>
          <Col :lg="6" :sm="12" :span="24">
            <MetricCard label="设备在线率" sub="3 台在线 · 0 台离线" unit="%" value="100" />
          </Col>
        </Row>

        <Row :gutter="[16, 16]" class="mb-4">
          <Col :lg="16" :span="24">
            <ChartCard :option="powerOption" title="24 小时有功功率曲线" />
          </Col>
          <Col :lg="8" :span="24">
            <ChartCard :option="compositionOption" title="电量构成" />
          </Col>
        </Row>

        <Card :bordered="false" class="rounded-xl shadow-sm" title="设备信息">
          <Descriptions :column="3" :colon="false" size="small">
            <Descriptions.Item label="设备名称">{{ selectedDevice.name }}</Descriptions.Item>
            <Descriptions.Item label="设备 SN">{{ selectedDevice.sn }}</Descriptions.Item>
            <Descriptions.Item label="设备类型">{{ selectedDevice.type }}</Descriptions.Item>
            <Descriptions.Item label="设备型号">{{ selectedDevice.model }}</Descriptions.Item>
            <Descriptions.Item label="所属电站">{{ selectedDevice.station }}</Descriptions.Item>
            <Descriptions.Item label="通讯状态">
              <Tag :color="statusColor">{{ selectedDevice.status }}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="直流电压">620.4 V</Descriptions.Item>
            <Descriptions.Item label="直流电流">128.6 A</Descriptions.Item>
            <Descriptions.Item label="交流电压">398.2 V</Descriptions.Item>
            <Descriptions.Item label="交流电流">118.4 A</Descriptions.Item>
            <Descriptions.Item label="功率因数">0.998</Descriptions.Item>
            <Descriptions.Item label="今日发电量">628.4 kWh</Descriptions.Item>
          </Descriptions>
        </Card>
      </Col>
    </Row>
  </Page>
</template>

