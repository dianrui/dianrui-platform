<script lang="ts" setup>
/**
 * 表格右上角功能按钮栏。
 *
 * 布局参照 aofeine-yz 的 list-page-view.vue：
 *   左侧为自定义操作按钮（插槽 / actions），右侧为图标按钮组
 *   导出 / 刷新 / 切换密度 / 列设置。
 */
import { Button, Tooltip } from 'ant-design-vue';
import { Download, Grip, RotateCw, Settings } from '@vben/icons';

defineOptions({ name: 'TableToolbar' });

export interface TableToolbarAction {
  danger?: boolean;
  key: string;
  label: string;
  type?: 'dashed' | 'default' | 'link' | 'primary' | 'text';
}

withDefaults(
  defineProps<{
    actions?: TableToolbarAction[];
    /** 是否展示列设置图标按钮 */
    columnSetting?: boolean;
    /** 是否展示密度切换图标按钮 */
    density?: boolean;
    /** 是否展示导出图标按钮 */
    exportable?: boolean;
    /** 当前是否紧凑密度，用于密度按钮的选中态提示 */
    size?: 'middle' | 'small';
  }>(),
  {
    actions: () => [],
    columnSetting: true,
    density: true,
    exportable: true,
    size: 'middle',
  },
);

const emit = defineEmits<{
  'action': [key: string];
  'column-setting': [];
  'export': [];
  'refresh': [];
  'toggle-density': [];
}>();
</script>

<template>
  <div class="table-toolbar">
    <div class="table-toolbar__actions">
      <slot>
        <Button
          v-for="action in actions"
          :key="action.key"
          :danger="action.danger"
          :type="action.type ?? 'default'"
          @click="emit('action', action.key)"
        >
          {{ action.label }}
        </Button>
      </slot>
    </div>

    <div class="table-toolbar__icons">
      <Tooltip v-if="exportable" title="导出">
        <Button type="text" @click="emit('export')">
          <Download class="size-4" />
        </Button>
      </Tooltip>
      <Tooltip title="刷新">
        <Button type="text" @click="emit('refresh')">
          <RotateCw class="size-4" />
        </Button>
      </Tooltip>
      <Tooltip v-if="density" :title="size === 'small' ? '标准密度' : '紧凑密度'">
        <Button type="text" @click="emit('toggle-density')">
          <Grip class="size-4" />
        </Button>
      </Tooltip>
      <Tooltip v-if="columnSetting" title="列设置">
        <Button type="text" @click="emit('column-setting')">
          <Settings class="size-4" />
        </Button>
      </Tooltip>
    </div>
  </div>
</template>

<style scoped>
.table-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  min-height: 40px;
  margin-bottom: 12px;
}

.table-toolbar__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  min-width: 0;
  flex: 1;
}

.table-toolbar__icons {
  display: flex;
  flex-shrink: 0;
  gap: 2px;
  align-items: center;
}

.table-toolbar__icons :deep(.ant-btn) {
  color: rgb(0 0 0 / 65%);
}

@media (max-width: 640px) {
  .table-toolbar__actions {
    width: 100%;
  }

  .table-toolbar__icons {
    margin-left: auto;
  }
}
</style>
