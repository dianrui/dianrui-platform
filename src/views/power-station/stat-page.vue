<script lang="ts" setup>
import type { StatPageConfig } from './components/types';

import { computed } from 'vue';
import { useRoute } from 'vue-router';

import StatPageView from './components/stat-page-view.vue';
import { statPageConfigs } from './config/stat-pages';

defineOptions({ name: 'PowerStationStatPage' });

const route = useRoute();

const fallbackConfig: StatPageConfig = {
  title: '统计报表',
  charts: [],
  metrics: [],
};

const config = computed<StatPageConfig>(
  () => statPageConfigs[String(route.name)] ?? fallbackConfig,
);
</script>

<template>
  <StatPageView :config="config" />
</template>
