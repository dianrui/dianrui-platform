<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import { computed, ref, watch } from 'vue';

import { Button, Input, message, Modal, Spin } from 'ant-design-vue';

import { getWorkOrderDetail } from '#/api/oam/devops';

import {
  workOrderStateLabel,
  workOrderTypeLabel,
} from '../work-order-meta';

defineOptions({ name: 'InspectionViewModal' });

const props = defineProps<{
  open: boolean;
  order: DevOpsApi.WorkOrderRow | null;
}>();

const emit = defineEmits<{
  'update:open': [boolean];
}>();

const loading = ref(false);
const detail = ref<DevOpsApi.WorkOrderRow | null>(null);

const items = computed(() => detail.value?.itemList ?? []);
const extensionText = computed(() => {
  const row = detail.value;
  if (!row?.extensionStartTime && !row?.extensionEndTime) {
    return '-';
  }
  return `${row?.extensionStartTime || '-'} 至 ${row?.extensionEndTime || '-'}`;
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
    message.error('加载工单详情失败');
  } finally {
    loading.value = false;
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
    :body-style="{
      background: '#f5f7fa',
      maxHeight: 'calc(100vh - 220px)',
      overflowY: 'auto',
      padding: '20px 24px',
    }"
    :open="open"
    :width="'min(1020px, 94vw)'"
    title="查看巡检单"
    @update:open="emit('update:open', $event)"
  >
    <Spin :spinning="loading">
      <div class="inspection-detail">
        <section class="detail-panel">
          <div class="panel-title">基础信息</div>
          <div class="detail-grid">
            <div class="detail-field">
              <span class="detail-label">电站名称：</span>
              <span class="detail-value">{{ detail?.siteName || '-' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">工作负责人：</span>
              <span class="detail-value">
                {{ detail?.responsiblePerson || '-' }}
              </span>
            </div>
            <div class="detail-field">
              <span class="detail-label">业主名：</span>
              <span class="detail-value">{{ detail?.contactOwner || '-' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">业主电话：</span>
              <span class="detail-value">{{ detail?.contactPhone || '-' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">屋顶结构：</span>
              <span class="detail-value">{{ detail?.roofStructure || '-' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">派单时间：</span>
              <span class="detail-value">
                {{ detail?.appointTime || detail?.createdDate || '-' }}
              </span>
            </div>
            <div class="detail-field">
              <span class="detail-label">完成时间：</span>
              <span class="detail-value">
                {{ detail?.actualProcessingEndTime || '-' }}
              </span>
            </div>
            <div class="detail-field">
              <span class="detail-label">巡检类型：</span>
              <span class="detail-value">{{ detail?.inspectionType || '-' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">工单状态：</span>
              <span class="detail-value">
                {{
                  workOrderStateLabel[detail?.workOrderState || ''] ||
                  detail?.workOrderState ||
                  '-'
                }}
              </span>
            </div>
            <div class="detail-field">
              <span class="detail-label">工单类型：</span>
              <span class="detail-value">
                {{
                  workOrderTypeLabel[detail?.workOrderType || ''] ||
                  detail?.workOrderType ||
                  '-'
                }}
              </span>
            </div>
            <div class="detail-field">
              <span class="detail-label">接单人：</span>
              <span class="detail-value">{{ detail?.operationMan || '-' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">延期时间：</span>
              <span class="detail-value">{{ extensionText }}</span>
            </div>
            <div v-if="detail?.extensionRemark" class="detail-field is-full">
              <span class="detail-label">延期原因：</span>
              <span class="detail-value">{{ detail.extensionRemark }}</span>
            </div>
            <div class="detail-field is-full">
              <span class="detail-label">摘要：</span>
              <span class="detail-value">
                {{ detail?.remarkPrompt || detail?.description || '-' }}
              </span>
            </div>
          </div>
        </section>

        <section class="detail-panel">
          <div class="panel-title">巡检项目列表</div>
          <div class="item-table-wrap">
            <table class="item-table">
              <thead>
                <tr>
                  <th class="col-index">序号</th>
                  <th>巡检项目</th>
                  <th>检查范围</th>
                  <th>备注</th>
                  <th class="col-result">检查结果/修复</th>
                  <th class="col-file">附件</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in items" :key="item.id">
                  <td class="col-index">{{ index + 1 }}</td>
                  <td>{{ item.checkType || '-' }}</td>
                  <td>{{ item.checkItem || '-' }}</td>
                  <td>{{ item.remark || '-' }}</td>
                  <td>
                    <span
                      v-if="item.checkResult"
                      :class="[
                        'check-result',
                        item.checkResult === '异常' ? 'is-error' : 'is-ok',
                      ]"
                    >
                      {{ item.checkResult }}
                    </span>
                    <span v-else>-</span>
                  </td>
                  <td>
                    <template v-if="item.showUrlList?.length">
                      <a
                        v-for="(url, fileIndex) in item.showUrlList"
                        :key="url"
                        :href="url"
                        rel="noreferrer"
                        target="_blank"
                      >
                        附件{{ fileIndex + 1 }}
                      </a>
                    </template>
                    <span v-else>-</span>
                  </td>
                </tr>
                <tr v-if="items.length === 0">
                  <td class="empty-cell" colspan="6">暂无数据</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="detail-panel">
          <div class="panel-title">备注</div>
          <Input.TextArea
            :maxlength="255"
            :rows="4"
            :value="detail?.remark || ''"
            placeholder="暂无备注"
            readonly
            show-count
          />
        </section>
      </div>
    </Spin>

    <template #footer>
      <Button @click="close">关 闭</Button>
    </template>
  </Modal>
</template>

<style scoped>
.inspection-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-panel {
  padding: 18px 22px 20px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.panel-title {
  position: relative;
  padding-left: 12px;
  margin-bottom: 18px;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  color: #1f1f1f;
}

.panel-title::before {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 0;
  width: 3px;
  content: '';
  background: #1677ff;
  border-radius: 2px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 24px;
}

.detail-field {
  display: flex;
  min-width: 0;
  font-size: 14px;
  line-height: 22px;
}

.detail-field.is-full {
  grid-column: 1 / -1;
}

.detail-label {
  flex: none;
  color: rgb(0 0 0 / 60%);
}

.detail-value {
  min-width: 0;
  color: rgb(0 0 0 / 88%);
  word-break: break-word;
}

.item-table-wrap {
  overflow-x: auto;
}

.item-table {
  width: 100%;
  border-spacing: 0;
  border-collapse: separate;
  font-size: 14px;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}

.item-table th,
.item-table td {
  padding: 11px 12px;
  text-align: left;
  vertical-align: middle;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.item-table th:last-child,
.item-table td:last-child {
  border-right: 0;
}

.item-table tbody tr:last-child td {
  border-bottom: 0;
}

.item-table th {
  font-weight: 600;
  color: rgb(0 0 0 / 88%);
  background: #d7e8ff;
}

.item-table .col-index,
.item-table .col-result,
.item-table .col-file {
  width: 120px;
  text-align: center;
}

.item-table .col-index {
  width: 64px;
}

.check-result.is-ok {
  color: #52c41a;
}

.check-result.is-error {
  color: #ff4d4f;
}

.empty-cell {
  height: 72px;
  color: rgb(0 0 0 / 45%);
  text-align: center;
}

@media (max-width: 900px) {
  .detail-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
