<script lang="ts" setup>
import type { AlarmOrderApi } from '#/api/oam/devops/alarm';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import {
  Button,
  ConfigProvider,
  Image,
  message,
  Radio,
  RadioGroup,
  Spin,
  Table,
  Textarea,
  Tooltip,
} from 'ant-design-vue';

import {
  auditAlarmOrder,
  getAlarmOrderDetail,
} from '#/api/oam/devops/alarm';

defineOptions({ name: 'DevOpsWorkOrderAlarmDetail' });

const props = defineProps<{
  mode: 'audit' | 'view';
}>();

const route = useRoute();
const router = useRouter();

const LIST_PATH = '/DevOps/workOrder/ALARM_LOSS_ORDER';

const loading = ref(false);
const detail = ref<AlarmOrderApi.Detail | null>(null);
const submitting = ref(false);
const auditError = ref(false);
const auditForm = reactive<{
  audit?: 'PASS' | 'REJECT';
  auditRemark: string;
}>({
  audit: undefined,
  auditRemark: '',
});

const isAudit = computed(() => props.mode === 'audit');

const remarkText = computed(() => detail.value?.auditRemark || '-');
const auditStateText = computed(() => {
  const audit = detail.value?.workOrderAudit;
  if (audit === 'PASS') {
    return '审核通过';
  }
  if (audit === 'REJECT') {
    return '审核不通过';
  }
  return '待审核';
});

interface AlarmTableItem extends AlarmOrderApi.Item {
  _rowSpan: number;
}

const tableItems = computed<AlarmTableItem[]>(() => {
  const list = detail.value?.itemList ?? [];
  const result: AlarmTableItem[] = list.map((item) => ({
    ...item,
    _rowSpan: 1,
  }));
  let index = 0;
  while (index < result.length) {
    let end = index + 1;
    while (
      end < result.length &&
      result[end]?.devName === result[index]?.devName
    ) {
      end += 1;
    }
    const first = result[index];
    if (first) {
      first._rowSpan = end - index;
    }
    for (let i = index + 1; i < end; i += 1) {
      const item = result[i];
      if (item) {
        item._rowSpan = 0;
      }
    }
    index = end;
  }
  return result;
});

const columns = [
  {
    align: 'center' as const,
    dataIndex: 'index',
    key: 'index',
    title: '序号',
    width: 60,
  },
  {
    dataIndex: 'devName',
    key: 'devName',
    title: '逆变器名称',
    width: 270,
    customCell: (record: AlarmTableItem) => ({
      rowSpan: record._rowSpan,
    }),
  },
  {
    dataIndex: 'alarmName',
    key: 'alarmName',
    title: '告警类型',
    width: 164,
  },
  {
    align: 'center' as const,
    dataIndex: 'alarmLevelDesc',
    key: 'alarmLevelDesc',
    title: '告警级别',
    width: 164,
  },
  {
    align: 'center' as const,
    dataIndex: 'checkResult',
    key: 'checkResult',
    title: '检查结果/修复',
    width: 160,
  },
  {
    dataIndex: 'showUrlList',
    key: 'showUrlList',
    title: '附件',
  },
];

async function load() {
  loading.value = true;
  try {
    const id = String(route.params.id ?? '');
    detail.value = await getAlarmOrderDetail(id);
    if (!detail.value) {
      message.error('工单不存在');
      router.replace(LIST_PATH);
      return;
    }
    auditForm.auditRemark = detail.value.auditRemark ?? '';
  } catch {
    message.error('工单加载失败');
  } finally {
    loading.value = false;
  }
}

async function submitAudit() {
  if (!auditForm.audit) {
    auditError.value = true;
    message.error('请填写审核信息');
    return;
  }
  if (!detail.value) {
    return;
  }
  submitting.value = true;
  try {
    await auditAlarmOrder({
      audit: auditForm.audit,
      auditRemark: auditForm.auditRemark,
      id: detail.value.id,
    });
    message.success('提交成功');
    router.push(LIST_PATH);
  } catch {
    message.error('提交失败！');
  } finally {
    submitting.value = false;
  }
}

function handleAuditChange() {
  auditError.value = false;
}

function levelClass(level: string) {
  return level === 'URGENT' ? 'alarm-level--urgent' : 'alarm-level--normal';
}

onMounted(load);
</script>

<template>
  <ConfigProvider
    :theme="{
      token: {
        borderRadius: 6,
        colorLink: '#1890ff',
        colorPrimary: '#1890ff',
        fontSize: 14,
      },
    }"
  >
    <div class="alarm-detail">
      <Spin :spinning="loading">
        <div class="section-card">
          <div class="section-title">基础信息</div>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-item__label">电站名称：</span>
              <span class="info-item__value">
                {{ detail?.siteName || '-' }}
              </span>
            </div>
            <div class="info-item">
              <span class="info-item__label">业主名：</span>
              <span class="info-item__value">
                {{ detail?.contactOwner || '-' }}
              </span>
            </div>
            <div class="info-item">
              <span class="info-item__label">业主电话：</span>
              <span class="info-item__value">
                {{ detail?.contactPhone || '-' }}
              </span>
            </div>
            <div class="info-item">
              <span class="info-item__label">派单时间：</span>
              <span class="info-item__value">
                {{ detail?.appointTime || '-' }}
              </span>
            </div>
            <div class="info-item info-item--wide">
              <span class="info-item__label">完成时间：</span>
              <span class="info-item__value">
                {{ detail?.actualProcessingEndTime || '-' }}
              </span>
            </div>
          </div>
        </div>

        <div v-if="!isAudit" class="section-card">
          <div class="section-title">审核信息</div>
          <div class="audit-view">
            <div class="audit-view__row">
              <span class="info-item__label">审核状态：</span>
              <span class="info-item__value">{{ auditStateText }}</span>
            </div>
            <div class="audit-view__row">
              <span class="info-item__label">审核备注：</span>
              <span class="info-item__value">{{ remarkText }}</span>
            </div>
          </div>
        </div>

        <div class="section-card">
          <div class="section-title">告警逆变器列表</div>
          <Table
            class="alarm-detail-table"
            :bordered="true"
            :columns="columns"
            :data-source="tableItems"
            :pagination="false"
            :scroll="{ x: 1020 }"
            row-key="id"
            size="middle"
          >
            <template #bodyCell="{ column, index, record }">
              <template v-if="column.key === 'index'">
                {{ index + 1 }}
              </template>
              <template v-else-if="column.key === 'alarmLevelDesc'">
                <span class="alarm-level" :class="levelClass(record.alarmLevel)">
                  {{ record.alarmLevelDesc }}
                </span>
              </template>
              <template v-else-if="column.key === 'showUrlList'">
                <div class="attachment-list">
                  <div
                    v-for="(url, urlIndex) in record.showUrlList"
                    :key="urlIndex"
                    class="attachment-box"
                  >
                    <Image
                      :height="82"
                      :src="url"
                      :width="82"
                      class="attachment-image"
                    />
                  </div>
                </div>
              </template>
            </template>
          </Table>
        </div>

        <div class="section-card">
          <div class="section-title">下一步建议</div>
          <Textarea
            :maxlength="255"
            :rows="5"
            :value="detail?.remark || ''"
            class="suggestion-textarea"
            placeholder=""
            readonly
            show-count
          />
        </div>

        <div v-if="isAudit" class="section-card">
          <div class="section-title">审核信息</div>
          <div class="audit-form">
            <div class="audit-form__row">
              <span class="audit-form__label">
                <i class="required-mark">*</i>审核状态：
              </span>
              <div class="audit-form__control">
                <RadioGroup
                  v-model:value="auditForm.audit"
                  @change="handleAuditChange"
                >
                  <Radio value="PASS">通过</Radio>
                  <Radio value="REJECT">不通过</Radio>
                </RadioGroup>
                <div v-if="auditError" class="audit-form__error">
                  请输入审核状态
                </div>
              </div>
            </div>
            <div class="audit-form__row">
              <span class="audit-form__label">审核备注：</span>
              <div class="audit-form__control">
                <Textarea
                  v-model:value="auditForm.auditRemark"
                  :maxlength="200"
                  :rows="3"
                  class="remark-textarea"
                  placeholder="请输入"
                  show-count
                />
              </div>
            </div>
          </div>
        </div>

        <div v-if="isAudit" class="submit-bar">
          <Tooltip :title="detail?.workOrderName || ''">
            <Button type="primary" :loading="submitting" @click="submitAudit">
              提 交
            </Button>
          </Tooltip>
        </div>
      </Spin>
    </div>
  </ConfigProvider>
</template>

<style scoped>
.alarm-detail {
  box-sizing: border-box;
  min-height: 100%;
  padding: 16px 16px 16px 0;
  background: #f0f2f5;
}

.section-card {
  padding: 16px;
  margin-bottom: 16px;
  background: #fff;
  border-radius: 6px;
}

.section-card:last-of-type {
  margin-bottom: 0;
}

.section-title {
  position: relative;
  display: flex;
  align-items: center;
  padding-bottom: 8px;
  margin-bottom: 16px;
  overflow: hidden;
  color: rgb(0 0 0 / 88%);
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  border-bottom: 1px solid #f0f0f0;
}

.section-title::before {
  display: inline-block;
  width: 3px;
  height: 16px;
  margin-right: 8px;
  background: #1890ff;
  border-radius: 2px;
  content: '';
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 24px;
}

.info-item {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 32px;
  font-size: 14px;
  line-height: 22px;
}

.info-item--wide {
  grid-column: span 2;
}

.info-item__label {
  flex: 0 0 auto;
  color: rgb(0 0 0 / 45%);
  white-space: nowrap;
}

.info-item__value {
  min-width: 0;
  overflow: hidden;
  color: rgb(0 0 0 / 88%);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.audit-view__row {
  display: flex;
  align-items: center;
  gap: 0;
  min-height: 32px;
  margin-bottom: 6px;
  font-size: 14px;
  line-height: 22px;
}

.audit-view__row:last-child {
  margin-bottom: 0;
}

.alarm-detail-table :deep(.ant-table) {
  font-size: 14px;
  border-radius: 8px;
}

.alarm-detail-table :deep(.ant-table-thead > tr) {
  background: #d7e9ff url('/sites/aofeine/devops/alarm/search-bg.jpg') left center /
    auto 100% repeat-x;
}

.alarm-detail-table :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px !important;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  line-height: 22px;
  background: transparent !important;
  border-right: 1px solid #f0f0f0 !important;
  border-bottom: 1px solid #f0f0f0 !important;
}

.alarm-detail-table :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.alarm-detail-table :deep(.ant-table-thead > tr > th:first-child) {
  border-radius: 8px 0 0;
}

.alarm-detail-table :deep(.ant-table-thead > tr > th:last-child) {
  border-radius: 0 8px 0 0;
}

.alarm-detail-table
  :deep(.ant-table-tbody > tr:not(.ant-table-measure-row) > td) {
  padding: 12px 8px !important;
  color: rgb(0 0 0 / 88%);
  line-height: 22px;
  border-right: 1px solid #f0f0f0 !important;
  border-bottom: 1px solid #f0f0f0 !important;
}

.alarm-detail-table :deep(.ant-table-measure-row > td),
.alarm-detail-table :deep(.ant-table-measure-row > th) {
  height: 0 !important;
  padding: 0 !important;
  border: 0 !important;
}

.alarm-detail-table :deep(.ant-table-tbody > tr:last-child > td) {
  border-bottom: 0;
}

.alarm-level {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  height: 24px;
  padding: 0 8px;
  font-size: 14px;
  line-height: 22px;
  border-radius: 12px;
}

.alarm-level--urgent {
  color: #f00;
  background: rgb(255 0 0 / 10%);
  border: 1px solid rgb(255 0 0 / 22.7%);
}

.alarm-level--normal {
  color: #fa8c16;
  background: rgb(250 140 22 / 10%);
  border: 1px solid rgb(250 140 22 / 22.7%);
}

.attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
  justify-content: flex-start;
  height: 100%;
}

.attachment-box {
  box-sizing: border-box;
  width: 100px;
  height: 100px;
  padding: 8px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
}

.attachment-image {
  display: block;
}

.suggestion-textarea {
  width: 100%;
  font-size: 14px;
  resize: none;
}

.audit-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.audit-form__row {
  display: flex;
  align-items: flex-start;
}

.audit-form__label {
  flex: 0 0 80px;
  width: 80px;
  padding-top: 5px;
  color: rgb(0 0 0 / 88%);
  font-size: 14px;
  line-height: 22px;
  text-align: right;
  white-space: nowrap;
}

.required-mark {
  margin-right: 4px;
  color: #ff4d4f;
  font-style: normal;
}

.audit-form__control {
  flex: 1 1 auto;
  min-width: 0;
}

.audit-form__control :deep(.ant-radio-group) {
  line-height: 32px;
}

.audit-form__error {
  color: #ff4d4f;
  font-size: 14px;
  line-height: 22px;
}

.remark-textarea {
  width: 428px;
  max-width: 100%;
}

.submit-bar {
  position: sticky;
  bottom: 0;
  z-index: 10;
  display: flex;
  justify-content: flex-end;
  padding: 15px 40px;
  margin: 16px -16px 0;
  background: linear-gradient(
    to right,
    rgb(225 225 225 / 0%),
    #fff 25%,
    #fff 100%
  );
}

.submit-bar :deep(.ant-btn) {
  margin-right: 10px;
}

@media (max-width: 767px) {
  .alarm-detail {
    padding: 12px;
  }

  .section-card {
    padding: 12px;
  }

  .info-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .info-item--wide {
    grid-column: span 1;
  }

  .submit-bar {
    margin: 12px -12px 0;
    padding: 12px 16px;
  }
}
</style>
