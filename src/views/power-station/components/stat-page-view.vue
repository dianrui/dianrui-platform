<script lang="ts" setup>
import type { StatPageConfig } from './types';

import { reactive, ref, watch } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Col,
  message,
  Row,
  Table,
} from 'ant-design-vue';

import ChartCard from './chart-card.vue';
import FilterBar from './filter-bar.vue';
import MetricCard from './metric-card.vue';

const props = defineProps<{
  config: StatPageConfig;
}>();

const filterModel = reactive<Record<string, any>>({});
const loading = ref(false);

watch(
  () => props.config.title,
  () => {
    Object.keys(filterModel).forEach((key) => delete filterModel[key]);
  },
);

function handleSearch() {
  loading.value = true;
  setTimeout(() => {
    loading.value = false;
    message.success('查询完成');
  }, 300);
}

function handleReset() {
  message.success('已重置查询条件');
}

function handleAction(key: string) {
  const action = props.config.headerActions?.find((item) => item.key === key);
  message.success(`${action?.label ?? key}已完成`);
}
</script>

<template>
  <Page
    :description="config.description"
    :title="config.title"
    content-class="!p-4"
  >
    <template v-if="config.headerActions?.length" #extra>
      <div class="flex items-center gap-2">
        <Button
          v-for="action in config.headerActions"
          :key="action.key"
          :danger="action.danger"
          :type="action.type ?? 'default'"
          @click="handleAction(action.key)"
        >
          {{ action.label }}
        </Button>
      </div>
    </template>

    <div v-if="config.filters?.length" class="mb-6">
      <FilterBar
        :model-value="filterModel"
        :fields="config.filters"
        :loading="loading"
        @reset="handleReset"
        @search="handleSearch"
      />
    </div>

    <Row v-if="config.metrics?.length" :gutter="[16, 16]" class="mb-4">
      <Col
        v-for="metric in config.metrics"
        :key="metric.label"
        :lg="6"
        :md="12"
        :sm="12"
        :xs="24"
      >
        <MetricCard
          :label="metric.label"
          :sub="metric.sub"
          :unit="metric.unit"
          :value="metric.value"
        />
      </Col>
    </Row>

    <Row v-if="config.charts?.length" :gutter="[16, 16]" class="mb-4">
      <Col
        v-for="chart in config.charts"
        :key="chart.title"
        :lg="chart.span ?? 24"
        :span="24"
      >
        <ChartCard
          :height="chart.height ?? 300"
          :option="chart.option"
          :title="chart.title"
        />
      </Col>
    </Row>

    <Card
      v-if="config.tips?.length"
      :bordered="false"
      class="mb-4 rounded-xl shadow-sm"
      title="计算说明"
    >
      <ol class="text-muted-foreground list-decimal space-y-2 pl-5 text-sm">
        <li v-for="tip in config.tips" :key="tip">{{ tip }}</li>
      </ol>
    </Card>

    <Card
      v-if="config.columns?.length"
      :bordered="false"
      class="rounded-xl shadow-sm"
      :body-style="{ padding: '0' }"
    >
      <div class="border-border flex items-center justify-between border-b px-4 py-3">
        <div class="font-medium">数据明细</div>
        <div class="text-muted-foreground text-sm">
          共 {{ config.rows?.length ?? 0 }} 条
        </div>
      </div>
      <Table
        :columns="config.columns"
        :data-source="config.rows"
        :locale="{ emptyText: '暂无数据' }"
        :pagination="false"
        :row-key="'id'"
        :scroll="{ x: 'max-content' }"
        size="small"
      />
    </Card>
  </Page>
</template>


