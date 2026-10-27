<script lang="ts" setup>
import { Card } from 'ant-design-vue';

withDefaults(
  defineProps<{
    label: string;
    sub?: string;
    unit?: string;
    value: number | string;
  }>(),
  {
    sub: '',
    unit: '',
  },
);
</script>

<template>
  <Card :bordered="false" class="h-full rounded-xl shadow-sm">
    <div class="text-muted-foreground text-sm">{{ label }}</div>
    <div class="mt-2 flex items-end gap-1">
      <span class="text-2xl font-semibold tracking-tight">{{ value }}</span>
      <span v-if="unit" class="text-muted-foreground mb-1 text-xs">{{ unit }}</span>
    </div>
    <div v-if="sub" class="text-muted-foreground mt-2 text-xs">{{ sub }}</div>
  </Card>
</template>
