<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import { Table } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    columns: TableColumnsType;
    /** 表格行数据，字段由列定义中的 dataIndex 决定 */
    rows: Record<string, any>[];
    emptyText?: string;
    loading?: boolean;
    /** 横向滚动宽度：24 个小时列 + 电站 + 日期 + 总发电量 */
    scrollX?: number;
  }>(),
  {
    emptyText: '暂无数据',
    loading: false,
    rows: () => [],
    scrollX: 2340,
  },
);
</script>

<template>
  <div class="power-table">
    <Table
      :columns="props.columns"
      :data-source="props.rows"
      :loading="props.loading"
      :locale="{ emptyText: props.emptyText }"
      :pagination="false"
      :row-key="'id'"
      :scroll="{ x: props.scrollX }"
    />
  </div>
</template>

<style scoped>
.power-table {
  min-width: 0;
}

.power-table :deep(.ant-table) {
  font-size: 13px;
}

.power-table :deep(.ant-table-wrapper),
.power-table :deep(.ant-table-content) {
  max-width: 100%;
}

/* 源站表头为浅蓝底、白色分隔线，字体 13px 加粗 */
.power-table :deep(.ant-table-thead > tr > th) {
  padding: 14px 16px;
  color: #333;
  font-weight: 600;
  line-height: 20px;
  background: #d8e9ff;
  border-right: 1px solid #fff;
  border-bottom: 1px solid #fff;
}

.power-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.power-table :deep(.ant-table-thead > tr > th:last-child) {
  border-right: 0;
}

/* 单元格细边框与 46px 行高，与源站一致；数值为 0 时用浅灰（见页面 customCell） */
.power-table :deep(.ant-table-tbody > tr > td) {
  padding: 13px 16px;
  color: #333;
  line-height: 20px;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.power-table :deep(.ant-table-tbody > tr > td:last-child) {
  border-right: 0;
}

/* 总发电量列固定在右侧，需要自己的底色，避免横向滚动时穿透 */
.power-table :deep(.ant-table-cell-fix-right) {
  background: #fff;
}

.power-table :deep(.ant-table-thead .ant-table-cell-fix-right) {
  background: #d8e9ff;
}

.power-table :deep(.ant-table-tbody > tr:hover > td.ant-table-cell-fix-right) {
  background: #fafafa;
}

.power-table :deep(.ant-table-cell-fix-right-first::after),
.power-table :deep(.ant-table-cell-fix-left-last::after) {
  display: none;
}

.power-table :deep(.ant-table-empty .ant-table-tbody > tr > td) {
  border-right: 0;
}

@media (max-width: 767px) {
  .power-table :deep(.ant-table-thead > tr > th) {
    padding: 14px 12px;
  }

  .power-table :deep(.ant-table-tbody > tr > td) {
    padding: 13px 12px;
  }
}
</style>
