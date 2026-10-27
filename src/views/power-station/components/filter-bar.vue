<script lang="ts" setup>
import type { FilterField } from './types';

import { Button, Card, DatePicker, Form, Input, Select } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    fields: FilterField[];
    loading?: boolean;
  }>(),
  {
    fields: () => [],
    loading: false,
  },
);

const model = defineModel<Record<string, any>>({ default: () => ({}) });

const emit = defineEmits<{
  reset: [];
  search: [];
}>();

function handleReset() {
  props.fields.forEach((field) => {
    model.value[field.key] = undefined;
  });
  emit('reset');
}
</script>

<template>
  <Card
    :bordered="false"
    class="power-filter-card rounded-xl shadow-sm"
    :body-style="{ padding: '24px' }"
  >
    <Form layout="horizontal">
      <div class="filter-layout">
        <div
          class="filter-grid grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3"
        >
          <Form.Item
            v-for="field in fields"
            :key="field.key"
            :label="field.label"
            :label-col="{ style: { width: '92px' } }"
            :wrapper-col="{ style: { flex: 1 } }"
            :class="['!mb-0', { 'md:col-span-2': field.span === 2 }]"
          >
            <Input
              v-if="!field.type || field.type === 'input'"
              v-model:value="model[field.key]"
              :placeholder="field.placeholder ?? '请输入'"
              allow-clear
            />
            <Select
              v-else-if="field.type === 'select'"
              v-model:value="model[field.key]"
              :options="field.options"
              :placeholder="field.placeholder ?? '请选择'"
              allow-clear
            />
            <DatePicker
              v-else-if="field.type === 'month'"
              v-model:value="model[field.key]"
              class="w-full"
              picker="month"
              :placeholder="field.placeholder ?? '请选择月份'"
            />
            <DatePicker
              v-else-if="field.type === 'date'"
              v-model:value="model[field.key]"
              class="w-full"
              :placeholder="field.placeholder ?? '请选择日期'"
            />
            <DatePicker.RangePicker
              v-else-if="field.type === 'monthRange'"
              v-model:value="model[field.key]"
              class="w-full"
              picker="month"
              :placeholder="['开始月份', '结束月份']"
            />
            <DatePicker.RangePicker
              v-else
              v-model:value="model[field.key]"
              class="w-full"
              :placeholder="['开始日期', '结束日期']"
            />
          </Form.Item>
        </div>

        <div class="filter-actions">
          <Button @click="handleReset">重置</Button>
          <Button :loading="loading" type="primary" @click="emit('search')">
            查询
          </Button>
        </div>
      </div>
    </Form>
  </Card>
</template>

<style scoped>
:deep(.ant-form-item-label > label) {
  color: hsl(var(--foreground));
}

.filter-layout {
  position: relative;
}

.filter-actions {
  display: flex;
  flex-shrink: 0;
  gap: 10px;
  align-items: center;
  justify-content: flex-end;
  margin-top: 18px;
}

@media (min-width: 1024px) {
  /* 宽屏把按钮放到筛选区右上角，避免单独占一行留下大块空白 */
  .filter-layout {
    padding-right: 168px;
  }

  .filter-actions {
    position: absolute;
    top: 0;
    right: 0;
    margin-top: 0;
  }
}

@media (max-width: 640px) {
  /* 移动端保持「标签在左、控件在右」的紧凑表单，避免筛选卡过高 */
  .power-filter-card :deep(.ant-card-body) {
    padding: 16px !important;
  }

  .filter-grid {
    gap-y: 14px;
  }

  .filter-actions {
    margin-top: 14px;
  }

  .power-filter-card :deep(.ant-form .ant-form-item .ant-form-item-label) {
    flex: 0 0 84px !important;
    width: 84px !important;
    max-width: 84px;
    padding: 0 8px 0 0;
    text-align: start;
  }

  .power-filter-card :deep(.ant-form .ant-form-item-label > label) {
    height: 32px;
    font-size: 13px;
  }

  .power-filter-card :deep(.ant-form .ant-form-item .ant-form-item-control) {
    flex: 1 1 0 !important;
    min-width: 0;
    max-width: 100%;
  }
}
</style>
