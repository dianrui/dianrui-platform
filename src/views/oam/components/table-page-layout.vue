<script lang="ts" setup>
import { Page } from '@vben/common-ui';

import { Card } from 'ant-design-vue';

defineOptions({ name: 'OamTablePageLayout' });

withDefaults(
  defineProps<{
    title?: string;
  }>(),
  {
    title: '',
  },
);
</script>

<template>
  <Page :title="title" content-class="!p-4 xl:!p-5">
    <template v-if="$slots.extra" #extra>
      <slot name="extra"></slot>
    </template>

    <Card
      v-if="$slots.filters"
      :bordered="false"
      class="oam-filter-card rounded-xl shadow-sm"
      :body-style="{ padding: '24px' }"
    >
      <slot name="filters"></slot>
    </Card>

    <Card
      :bordered="false"
      class="oam-table-card rounded-xl shadow-sm"
      :body-style="{ padding: '0' }"
    >
      <slot name="tabs"></slot>
      <div v-if="$slots.toolbar" class="oam-table-card__toolbar">
        <slot name="toolbar"></slot>
      </div>
      <div class="oam-table-card__body">
        <slot></slot>
      </div>
    </Card>
  </Page>
</template>

<style scoped>
.oam-filter-card {
  margin-bottom: 24px;
}

.oam-filter-card :deep(.ant-form-item) {
  margin-bottom: 0;
}

.oam-filter-card :deep(.ant-form-item-row) {
  flex-wrap: nowrap;
}

.oam-filter-card :deep(.ant-form-item-label) {
  flex: 0 0 auto;
  padding-right: 8px;
}

.oam-filter-card :deep(.ant-form-item-label > label) {
  height: 32px;
  color: hsl(var(--foreground));
}

.oam-filter-card :deep(.ant-form-item-control) {
  flex: 1 1 0;
  min-width: 140px;
}

.oam-filter-card :deep(.filter-actions) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
  margin-left: auto;
}

.oam-table-card__toolbar {
  padding: 12px 16px 4px;
}

.oam-table-card__body {
  padding: 8px 16px 16px;
}

.oam-table-card :deep(.ant-table) {
  font-size: 14px;
}

.oam-table-card :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  background: #d7e8ff;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.oam-table-card :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.oam-table-card :deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
}

.oam-table-card :deep(.ant-table-tbody > tr > td:last-child) {
  border-right: 0;
}

.oam-table-card :deep(.ant-pagination) {
  margin-bottom: 0;
}

@media (max-width: 640px) {
  .oam-filter-card {
    margin-bottom: 20px;
  }

  .oam-filter-card :deep(.ant-card-body) {
    padding: 16px !important;
  }

  .oam-table-card__toolbar {
    padding: 10px 12px 2px;
  }

  .oam-table-card__body {
    padding: 8px 12px 12px;
  }
}
</style>
