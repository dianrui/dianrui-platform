<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';
import type { UploadFile } from 'ant-design-vue';

import { computed, onMounted, reactive, ref, watch } from 'vue';

import {
  Button,
  Input,
  message,
  Modal,
  Select,
  Spin,
  Upload,
} from 'ant-design-vue';

import { getWorkOrderDetail, getInspectionCheckResultDict, updateInspectionOrder } from '#/api/oam/devops';

import { workOrderStateLabel } from '../work-order-meta';

defineOptions({ name: 'InspectionEditModal' });

interface CheckResultOption {
  id: number;
  label: string;
  value: string;
}

interface EditItem {
  attachmentUrlList: string[];
  checkItem: string;
  checkResultCode: null | string;
  checkResultId: null | number;
  checkResultRemark: string;
  checkType: string;
  files: UploadFile[];
  id: string;
  remark: string;
  showUrlList: string[];
}

const props = defineProps<{
  open: boolean;
  order: DevOpsApi.WorkOrderRow | null;
}>();

const emit = defineEmits<{
  'update:open': [boolean];
  saved: [];
}>();

const loading = ref(false);
const saving = ref(false);
const detail = ref<DevOpsApi.WorkOrderRow | null>(null);

const form = reactive({
  contactOwner: '',
  contactPhone: '',
  remark: '',
});

const editItems = ref<EditItem[]>([]);

/**
 * 检查结果选项来自字典 order_inspection_item_check_result：
 * normal(正常, id=1) / exception(异常, id=2)。保存时提交的是字典 id。
 */
const checkResultOptions = ref<CheckResultOption[]>([
  { id: 1, label: '正常', value: 'normal' },
  { id: 2, label: '异常', value: 'exception' },
]);

async function loadCheckResultOptions() {
  try {
    const dict = await getInspectionCheckResultDict();
    const list = (dict?.valueList ?? []).map((item) => ({
      id: item.id,
      label: item.desc,
      value: item.code,
    }));
    if (list.length > 0) {
      checkResultOptions.value = list;
    }
  } catch {
    // 字典不可用时沿用默认两项
  }
}

const canSubmit = computed(() => Boolean(detail.value?.id));

function close() {
  emit('update:open', false);
}

function optionByCode(code?: null | string) {
  return checkResultOptions.value.find((option) => option.value === code);
}

function resolveCheckResultCode(item: DevOpsApi.InspectionItem) {
  if (item.checkResultCode) {
    return item.checkResultCode;
  }
  if (item.checkResult === '正常') {
    return 'normal';
  }
  if (item.checkResult === '异常') {
    return 'exception';
  }
  return null;
}

function resetFromDetail(row: DevOpsApi.WorkOrderRow) {
  form.contactOwner = row.contactOwner ?? '';
  form.contactPhone = row.contactPhone ?? '';
  form.remark = row.remark ?? '';
  editItems.value = (row.itemList ?? []).map((item) => {
    const checkResultCode = resolveCheckResultCode(item);
    return {
      attachmentUrlList: item.attachmentUrlList ?? [],
      checkItem: item.checkItem ?? '',
      checkResultCode,
      checkResultId: item.checkResultId ?? optionByCode(checkResultCode)?.id ?? null,
      checkResultRemark: item.checkResultRemark ?? '',
      checkType: item.checkType ?? '',
      files: (item.showUrlList ?? []).map((url, index) => ({
        name: `附件${index + 1}`,
        status: 'done',
        uid: `${item.id}-${index}`,
        url,
      })) as UploadFile[],
      id: item.id,
      remark: item.remark ?? '',
      showUrlList: item.showUrlList ?? [],
    };
  });
}

async function load() {
  if (!props.order?.id) {
    return;
  }
  loading.value = true;
  detail.value = null;
  try {
    const row = await getWorkOrderDetail(
      props.order.id,
      props.order.workOrderType || 'INSPECTION_ORDER',
    );
    detail.value = row;
    resetFromDetail(row);
  } catch {
    detail.value = props.order;
    resetFromDetail(props.order);
    message.error('加载巡检单失败');
  } finally {
    loading.value = false;
  }
}

function handleCheckResult(item: EditItem, value: string) {
  item.checkResultCode = value;
  item.checkResultId = optionByCode(value)?.id ?? null;
  if (value !== 'exception') {
    item.checkResultRemark = '';
  }
}

async function submit() {
  if (!detail.value?.id) {
    return;
  }
  const exception = editItems.value.find(
    (item) =>
      item.checkResultCode === 'exception' && !item.checkResultRemark.trim(),
  );
  if (exception) {
    message.warning(`「${exception.checkItem}」检查结果为异常，请填写异常原因`);
    return;
  }
  saving.value = true;
  try {
    await updateInspectionOrder({
      contactOwner: form.contactOwner,
      contactPhone: form.contactPhone,
      id: detail.value.id,
      itemList: editItems.value.map((item) => ({
        // 附件保持服务端返回值，避免提交本地文件名
        attachmentUrlList: item.attachmentUrlList,
        checkResultId: item.checkResultId,
        checkResultRemark:
          item.checkResultCode === 'exception' ? item.checkResultRemark : '',
        id: item.id,
      })),
      remark: form.remark,
    });
    message.success('保存成功');
    emit('update:open', false);
    emit('saved');
  } catch {
    message.error('保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(loadCheckResultOptions);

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
      maxHeight: 'calc(100vh - 240px)',
      overflowY: 'auto',
      padding: '20px 24px',
    }"
    :confirm-loading="saving"
    :open="open"
    :width="'min(1080px, 94vw)'"
    cancel-text="取 消"
    ok-text="提 交"
    title="编辑巡检单"
    @ok="submit"
    @update:open="emit('update:open', $event)"
  >
    <Spin :spinning="loading">
      <div class="inspection-edit">
        <section class="edit-panel">
          <div class="panel-title">基础信息</div>
          <div class="edit-grid">
            <div class="edit-field">
              <span class="edit-label">电站名称：</span>
              <span class="edit-value">{{ detail?.siteName || '-' }}</span>
            </div>
            <div class="edit-field">
              <span class="edit-label">工作负责人：</span>
              <span class="edit-value">
                {{ detail?.responsiblePerson || '-' }}
              </span>
            </div>
            <div class="edit-field">
              <span class="edit-label">业主名：</span>
              <Input
                v-model:value="form.contactOwner"
                class="edit-input"
                placeholder="请输入业主名"
                size="small"
              />
            </div>
            <div class="edit-field">
              <span class="edit-label">业主电话：</span>
              <Input
                v-model:value="form.contactPhone"
                class="edit-input"
                placeholder="请输入业主电话"
                size="small"
              />
            </div>
            <div class="edit-field">
              <span class="edit-label">屋顶结构：</span>
              <span class="edit-value">{{ detail?.roofStructure || '-' }}</span>
            </div>
            <div class="edit-field">
              <span class="edit-label">派单时间：</span>
              <span class="edit-value">
                {{ detail?.appointTime || detail?.createdDate || '-' }}
              </span>
            </div>
            <div class="edit-field">
              <span class="edit-label">完成时间：</span>
              <span class="edit-value">
                {{ detail?.actualProcessingEndTime || '-' }}
              </span>
            </div>
            <div class="edit-field">
              <span class="edit-label">巡检类型：</span>
              <span class="edit-value">{{ detail?.inspectionType || '-' }}</span>
            </div>
            <div class="edit-field">
              <span class="edit-label">工单状态：</span>
              <span class="edit-value">
                {{
                  workOrderStateLabel[detail?.workOrderState || ''] ||
                  detail?.workOrderState ||
                  '-'
                }}
              </span>
            </div>
            <div class="edit-field is-full">
              <span class="edit-label">摘要：</span>
              <span class="edit-value">
                {{ detail?.remarkPrompt || detail?.description || '-' }}
              </span>
            </div>
          </div>
        </section>

        <section class="edit-panel">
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
                <tr v-for="(item, index) in editItems" :key="item.id">
                  <td class="col-index">{{ index + 1 }}</td>
                  <td>{{ item.checkType || '-' }}</td>
                  <td>{{ item.checkItem || '-' }}</td>
                  <td>{{ item.remark || '-' }}</td>
                  <td>
                    <Select
                      :options="checkResultOptions"
                      :value="item.checkResultCode || undefined"
                      placeholder="请选择检查结果"
                      size="small"
                      @change="(value) => handleCheckResult(item, String(value))"
                    />
                    <Input
                      v-if="item.checkResultCode === 'exception'"
                      v-model:value="item.checkResultRemark"
                      class="exception-input"
                      placeholder="请填写异常原因"
                      size="small"
                    />
                  </td>
                  <td>
                    <Upload
                      v-model:file-list="item.files"
                      :before-upload="() => false"
                      :max-count="1"
                      accept=".jpg,.jpeg,.png,.pdf"
                      list-type="picture-card"
                    >
                      <div class="upload-trigger">
                        <span class="upload-plus">+</span>
                        <span>Upload</span>
                      </div>
                    </Upload>
                  </td>
                </tr>
                <tr v-if="editItems.length === 0">
                  <td class="empty-cell" colspan="6">暂无巡检项目</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="edit-panel">
          <div class="panel-title">备注</div>
          <Input.TextArea
            v-model:value="form.remark"
            :maxlength="255"
            :rows="4"
            placeholder="请输入"
            show-count
          />
        </section>
      </div>
    </Spin>

    <template #footer>
      <Button @click="close">取 消</Button>
      <Button
        :disabled="!canSubmit"
        :loading="saving"
        type="primary"
        @click="submit"
      >
        提 交
      </Button>
    </template>
  </Modal>
</template>

<style scoped>
.inspection-edit {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.edit-panel {
  padding: 18px 22px 6px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.edit-panel:last-child {
  padding-bottom: 16px;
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

.edit-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 24px;
  padding-bottom: 14px;
}

.edit-field {
  display: flex;
  gap: 4px;
  align-items: center;
  min-width: 0;
  font-size: 14px;
  line-height: 22px;
}

.edit-field.is-full {
  grid-column: 1 / -1;
  align-items: flex-start;
}

.edit-label {
  flex: none;
  color: rgb(0 0 0 / 60%);
}

.edit-value {
  min-width: 0;
  color: rgb(0 0 0 / 88%);
  word-break: break-word;
}

.edit-input {
  flex: 1;
  min-width: 0;
}

.item-table-wrap {
  overflow-x: auto;
}

.item-table {
  width: 100%;
  margin-bottom: 16px;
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

.item-table .col-result {
  width: 190px;
}

.item-table .col-file {
  width: 120px;
}

.item-table .col-index {
  width: 64px;
  text-align: center;
}

.exception-input {
  margin-top: 8px;
}

.upload-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  line-height: 1.4;
  color: rgb(0 0 0 / 45%);
}

.upload-plus {
  font-size: 22px;
  line-height: 1;
}

.item-table :deep(.ant-upload.ant-upload-select) {
  width: 72px;
  height: 72px;
  margin: 0;
}

.item-table :deep(.ant-upload-list-item-container) {
  width: 72px !important;
  height: 72px !important;
}

.empty-cell {
  height: 72px;
  color: rgb(0 0 0 / 45%);
  text-align: center;
}

@media (max-width: 900px) {
  .edit-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .edit-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
