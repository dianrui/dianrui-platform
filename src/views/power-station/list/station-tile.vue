<script lang="ts" setup>
import type { PowerStation } from './seed';

import { ArrowRightLeft, Eye, Pencil, Trash2 } from '@vben/icons';

import { Card, Descriptions, Popconfirm, Tooltip } from 'ant-design-vue';

const props = defineProps<{
  station: PowerStation;
}>();

const emit = defineEmits<{
  delete: [station: PowerStation];
  edit: [station: PowerStation];
  sync: [station: PowerStation];
  view: [station: PowerStation];
}>();

function handleView() {
  emit('view', props.station);
}

function handleEdit() {
  emit('edit', props.station);
}

function handleSync() {
  emit('sync', props.station);
}

function handleDelete() {
  emit('delete', props.station);
}
</script>

<template>
  <Card
    :bordered="false"
    class="station-tile h-full overflow-hidden rounded-xl shadow-sm transition-shadow hover:shadow-md"
    :body-style="{ padding: '12px 20px 4px' }"
  >
    <template #title>
      <span
        class="block truncate text-[15px] font-semibold leading-6"
        :title="station.name"
      >
        {{ station.name }}
      </span>
    </template>

    <Descriptions :column="2" class="station-meta" size="small">
      <Descriptions.Item label="负责人">
        {{ station.chargeperson }}
      </Descriptions.Item>
      <Descriptions.Item label="手机号码">
        {{ station.phone }}
      </Descriptions.Item>
      <Descriptions.Item label="建站时间">
        {{ station.builddate }}
      </Descriptions.Item>
      <Descriptions.Item label="装机容量">
        {{ station.installcapacity }} kWp
      </Descriptions.Item>
      <Descriptions.Item label="并网点电压">
        {{ station.voltage || '-' }}
      </Descriptions.Item>
      <Descriptions.Item label="详细地址">
        <Tooltip :title="station.address || '未填写'">
          <span class="block w-full truncate">{{ station.address }}</span>
        </Tooltip>
      </Descriptions.Item>
    </Descriptions>

    <template #actions>
      <button
        type="button"
        aria-label="查看"
        class="station-action"
        title="查看"
        @click="handleView"
      >
        <Eye class="size-4" />
      </button>

      <button
        type="button"
        aria-label="编辑"
        class="station-action"
        title="编辑"
        @click="handleEdit"
      >
        <Pencil class="size-4" />
      </button>

      <Popconfirm
        cancel-text="取消"
        description="请确认是否提交！"
        ok-text="确定"
        placement="top"
        title="提示"
        @confirm="handleSync"
      >
        <button
          type="button"
          aria-label="同步设备名称与SN号"
          class="station-action"
          title="同步设备名称与SN号"
        >
          <ArrowRightLeft class="size-4" />
        </button>
      </Popconfirm>

      <Popconfirm
        cancel-text="取消"
        description="请确认是否删除！"
        ok-text="删除"
        ok-type="danger"
        placement="top"
        title="提示"
        @confirm="handleDelete"
      >
        <button
          type="button"
          aria-label="删除"
          class="station-action station-action--danger"
          title="删除"
        >
          <Trash2 class="size-4" />
        </button>
      </Popconfirm>
    </template>
  </Card>
</template>

<style scoped>
.station-meta :deep(.ant-descriptions-item-label) {
  white-space: nowrap;
}

.station-meta :deep(.ant-descriptions-item-content) {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  color: hsl(var(--foreground));
}

.station-meta :deep(.ant-descriptions-row > td) {
  padding-bottom: 10px;
}

.station-tile :deep(.ant-card-head) {
  min-height: 48px;
  padding: 0 20px;
}

.station-tile :deep(.ant-card-head-title) {
  padding: 12px 0;
}

.station-tile :deep(.ant-card-actions) {
  background: transparent;
}

.station-tile :deep(.ant-card-actions > li) {
  margin: 0;
}

.station-tile :deep(.ant-card-actions > li > span) {
  display: block;
  width: 100%;
}

.station-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 42px;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 0;
  transition: color 0.2s ease;
}

.station-action:hover {
  color: hsl(var(--primary));
}

.station-action--danger:hover {
  color: #ff4d4f;
}
</style>
