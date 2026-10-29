<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import { computed, ref, watch } from 'vue';

import { message, Modal, Spin } from 'ant-design-vue';

import { getWorkOrderDetail } from '#/api/oam/devops';
import {
  downloadElementAsPdf,
  downloadBlob,
} from '#/views/power-station/charge/energy-pdf';

import { workOrderStateLabel } from '../work-order-meta';

defineOptions({ name: 'InspectionExportModal' });

const props = defineProps<{
  open: boolean;
  order: DevOpsApi.WorkOrderRow | null;
}>();

const emit = defineEmits<{
  'update:open': [boolean];
}>();

const loading = ref(false);
const exporting = ref(false);
const detail = ref<DevOpsApi.WorkOrderRow | null>(null);
const sheetRef = ref<HTMLElement>();

const items = computed(() => detail.value?.itemList ?? []);
const filename = computed(() => {
  const name = detail.value?.workOrderName || props.order?.workOrderName || '巡检单';
  return String(name).replaceAll(/[\\/:*?"<>|]/g, '-');
});

function close() {
  emit('update:open', false);
}

async function load() {
  if (!props.order?.id) {
    return;
  }
  loading.value = true;
  detail.value = null;
  try {
    detail.value = await getWorkOrderDetail(
      props.order.id,
      props.order.workOrderType || 'INSPECTION_ORDER',
    );
  } catch {
    detail.value = props.order;
    message.error('加载巡检单失败');
  } finally {
    loading.value = false;
  }
}

function exportCsvFallback(row: DevOpsApi.WorkOrderRow) {
  const lines: string[][] = [
    ['工单名称', row.workOrderName ?? ''],
    ['电站', row.siteName ?? ''],
    ['巡检类型', row.inspectionType ?? ''],
    ['工作负责人', row.responsiblePerson ?? ''],
    ['业主名', row.contactOwner ?? ''],
    ['业主电话', row.contactPhone ?? ''],
    ['派单时间', row.appointTime || row.createdDate || ''],
    ['完成时间', row.actualProcessingEndTime || ''],
    ['摘要', row.remarkPrompt || row.description || ''],
    ['备注', row.remark ?? ''],
    [],
    ['序号', '巡检项目', '检查范围', '备注', '检查结果', '附件'],
    ...(row.itemList ?? []).map((item, index) => [
      `${index + 1}`,
      item.checkType ?? '',
      item.checkItem ?? '',
      item.remark ?? '',
      item.checkResult ?? '',
      (item.showUrlList ?? []).join(' '),
    ]),
  ];
  const csv = lines
    .map((cells) =>
      cells.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
  downloadBlob(
    new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }),
    `${filename.value}.csv`,
  );
}

async function confirmExport() {
  if (!detail.value) {
    await load();
  }
  const row = detail.value;
  if (!row) {
    message.error('巡检单数据加载失败');
    return;
  }
  exporting.value = true;
  try {
    if (sheetRef.value) {
      await downloadElementAsPdf(sheetRef.value, `${filename.value}.pdf`);
    } else {
      exportCsvFallback(row);
    }
    message.success('导出成功');
    close();
  } catch {
    exportCsvFallback(row);
    message.warning('PDF 生成失败，已改为导出 CSV');
    close();
  } finally {
    exporting.value = false;
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      load();
    }
  },
);
</script>

<template>
  <Modal
    :confirm-loading="exporting"
    :open="open"
    :width="'min(560px, 92vw)'"
    cancel-text="取 消"
    ok-text="确认导出"
    title="导出"
    @ok="confirmExport"
    @update:open="emit('update:open', $event)"
  >
    <Spin :spinning="loading">
      <div class="export-dialog">
        <div class="export-tip">确认导出该巡检单吗？</div>
        <div class="export-summary">
          <div class="summary-row">
            <span class="summary-label">工单名称</span>
            <span class="summary-value">
              {{ detail?.workOrderName || order?.workOrderName || '-' }}
            </span>
          </div>
          <div class="summary-row">
            <span class="summary-label">电站</span>
            <span class="summary-value">
              {{ detail?.siteName || order?.siteName || '-' }}
            </span>
          </div>
          <div class="summary-row">
            <span class="summary-label">巡检类型</span>
            <span class="summary-value">
              {{ detail?.inspectionType || order?.inspectionType || '-' }}
            </span>
          </div>
          <div class="summary-row">
            <span class="summary-label">工单状态</span>
            <span class="summary-value">
              {{
                workOrderStateLabel[detail?.workOrderState || ''] ||
                workOrderStateLabel[order?.workOrderState || ''] ||
                '-'
              }}
            </span>
          </div>
          <div class="summary-row">
            <span class="summary-label">导出格式</span>
            <span class="summary-value">PDF</span>
          </div>
        </div>
      </div>
    </Spin>

    <!-- PDF 渲染内容（移出可视区域，仅用于导出） -->
    <div ref="sheetRef" class="export-sheet">
      <h1 class="sheet-title">巡检单</h1>
      <table class="sheet-table">
        <tbody>
          <tr>
            <th>工单名称</th>
            <td colspan="3">{{ detail?.workOrderName || '-' }}</td>
          </tr>
          <tr>
            <th>电站名称</th>
            <td>{{ detail?.siteName || '-' }}</td>
            <th>巡检类型</th>
            <td>{{ detail?.inspectionType || '-' }}</td>
          </tr>
          <tr>
            <th>工作负责人</th>
            <td>{{ detail?.responsiblePerson || '-' }}</td>
            <th>接单人</th>
            <td>{{ detail?.operationMan || '-' }}</td>
          </tr>
          <tr>
            <th>业主名</th>
            <td>{{ detail?.contactOwner || '-' }}</td>
            <th>业主电话</th>
            <td>{{ detail?.contactPhone || '-' }}</td>
          </tr>
          <tr>
            <th>派单时间</th>
            <td>{{ detail?.appointTime || detail?.createdDate || '-' }}</td>
            <th>完成时间</th>
            <td>{{ detail?.actualProcessingEndTime || '-' }}</td>
          </tr>
          <tr>
            <th>摘要</th>
            <td colspan="3">
              {{ detail?.remarkPrompt || detail?.description || '-' }}
            </td>
          </tr>
          <tr>
            <th>备注</th>
            <td colspan="3">{{ detail?.remark || '-' }}</td>
          </tr>
        </tbody>
      </table>

      <h2 class="sheet-subtitle">巡检项目列表</h2>
      <table class="sheet-table">
        <thead>
          <tr>
            <th class="cell-index">序号</th>
            <th>巡检项目</th>
            <th>检查范围</th>
            <th>备注</th>
            <th>检查结果</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in items" :key="item.id">
            <td class="cell-index">{{ index + 1 }}</td>
            <td>{{ item.checkType || '-' }}</td>
            <td>{{ item.checkItem || '-' }}</td>
            <td>{{ item.remark || '-' }}</td>
            <td>{{ item.checkResult || '-' }}</td>
          </tr>
          <tr v-if="items.length === 0">
            <td class="cell-index">-</td>
            <td colspan="4">暂无巡检项目</td>
          </tr>
        </tbody>
      </table>
      <div class="sheet-footer">
        导出时间：{{ new Date().toLocaleString('zh-CN') }}
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.export-dialog {
  padding-top: 4px;
}

.export-tip {
  margin-bottom: 16px;
  font-size: 14px;
  line-height: 22px;
  color: rgb(0 0 0 / 88%);
}

.export-summary {
  padding: 4px 16px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
}

.summary-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 9px 0;
  font-size: 14px;
  line-height: 22px;
  border-bottom: 1px dashed #f0f0f0;
}

.summary-row:last-child {
  border-bottom: 0;
}

.summary-label {
  flex: none;
  width: 76px;
  color: rgb(0 0 0 / 60%);
}

.summary-value {
  min-width: 0;
  color: rgb(0 0 0 / 88%);
  word-break: break-all;
}

/* 离屏渲染，仅用于生成 PDF */
.export-sheet {
  position: fixed;
  top: 0;
  left: -10000px;
  width: 860px;
  padding: 32px 36px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei',
    sans-serif;
  color: #1f1f1f;
  background: #fff;
}

.sheet-title {
  margin: 0 0 20px;
  font-size: 24px;
  font-weight: 600;
  text-align: center;
}

.sheet-subtitle {
  margin: 24px 0 12px;
  font-size: 16px;
  font-weight: 600;
}

.sheet-table {
  width: 100%;
  border-spacing: 0;
  border-collapse: collapse;
  font-size: 13px;
}

.sheet-table th,
.sheet-table td {
  padding: 8px 10px;
  text-align: left;
  vertical-align: top;
  word-break: break-word;
  border: 1px solid #d9d9d9;
}

.sheet-table th {
  font-weight: 500;
  color: #595959;
  background: #fafafa;
  white-space: nowrap;
}

.sheet-table .cell-index {
  width: 56px;
  text-align: center;
}

.sheet-footer {
  margin-top: 16px;
  font-size: 12px;
  color: #8c8c8c;
  text-align: right;
}
</style>
