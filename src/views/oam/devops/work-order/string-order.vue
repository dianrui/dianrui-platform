<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';
import type { UploadFile } from 'ant-design-vue';

import { computed, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';
import { useWindowSize } from '@vueuse/core';
import {
  Button,
  Card,
  Descriptions,
  DescriptionsItem,
  Image,
  Input,
  message,
  Select,
  Spin,
  Table,
  Upload,
} from 'ant-design-vue';

import {
  getStringUpholdDetail,
  updateStringUphold,
} from '#/api/oam/devops';

defineOptions({ name: 'StringUpholdOrderPage' });

interface EditableItem extends DevOpsApi.StringUpholdItem {
  fileList: UploadFile[];
}

const route = useRoute();
const { width } = useWindowSize();

const mode = computed<'detail' | 'edit'>(() =>
  route.path.includes('/stringEdit/') ? 'edit' : 'detail',
);
const orderId = computed(() => String(route.params.id ?? ''));
const loading = ref(false);
const saving = ref(false);
const detail = ref<DevOpsApi.StringUpholdDetail | null>(null);
const items = ref<EditableItem[]>([]);

const form = reactive({
  contactOwner: '',
  contactPhone: '',
  remark: '',
});

const descColumns = computed(() =>
  width.value < 640 ? 1 : width.value < 1200 ? 2 : 4,
);

const healthLevels: Record<number, { color: string; label: string }> = {
  0: { color: '#FF0000', label: '差' },
  1: { color: '#FF9500', label: '可' },
  2: { color: '#EABE00', label: '中' },
  3: { color: '#30B8F6', label: '良' },
  4: { color: '#34C759', label: '优' },
};

const checkResultOptions = [
  { label: '接线脱落', value: 'A' },
  { label: '污染严重', value: 'B' },
  { label: '遮挡', value: 'C' },
  { label: '设备故障', value: 'D' },
  { label: '其他（说明）', value: 'E' },
];

const auditLabel: Record<string, string> = {
  NotAudit: '未审核',
  NotPass: '审核驳回',
  Pass: '审核通过',
};

const auditVisible = computed(() =>
  ['NotPass', 'PASS', 'Pass'].includes(String(detail.value?.workOrderAudit)),
);

const auditText = computed(
  () =>
    detail.value?.workOrderAuditDesc ||
    auditLabel[String(detail.value?.workOrderAudit)] ||
    '-',
);

const columns = computed(() => {
  const cols: Array<Record<string, any>> = [
    {
      align: 'center',
      key: 'index',
      title: '序号',
      width: 64,
    },
    {
      customCell: (record: EditableItem) => inverterCell(record),
      dataIndex: 'inverterName',
      key: 'inverterName',
      title: '逆变器名称',
      width: 150,
    },
    {
      dataIndex: 'stringName',
      key: 'stringName',
      title: '组串编码',
      width: 120,
    },
    {
      align: 'center',
      key: 'status',
      title: '状态',
      width: 100,
    },
    {
      dataIndex: 'serviceHours',
      key: 'serviceHours',
      title: '满发小时数',
      width: 120,
    },
    {
      key: 'checkResult',
      title: '检查结果/修复',
      width: mode.value === 'edit' ? 260 : 200,
    },
    {
      key: 'attachment',
      title: '附件',
      width: 150,
    },
  ];
  if (mode.value !== 'edit' && auditVisible.value) {
    cols.push({
      align: 'center',
      key: 'pvType',
      title: '运维可行性',
      width: 150,
    });
  }
  return cols;
});

function healthLevel(level: number) {
  return healthLevels[level] ?? healthLevels[0]!;
}

function inverterCell(record: EditableItem) {
  const list = items.value;
  const firstIndex = list.findIndex(
    (item) => item.inverterSn === record.inverterSn,
  );
  const index = list.findIndex((item) => item.id === record.id);
  if (firstIndex !== index) {
    return { rowSpan: 0 };
  }
  return {
    rowSpan: list.filter((item) => item.inverterSn === record.inverterSn).length,
  };
}

function formatCheckResult(item: any) {
  if (!item.checkResult) {
    return '-';
  }
  const desc =
    item.checkResultDesc ||
    checkResultOptions.find((option) => option.value === item.checkResult)
      ?.label ||
    item.checkResult;
  return item.checkResultRemark ? `${desc}：${item.checkResultRemark}` : desc;
}

function handleCheckResultChange(item: any) {
  if (item.checkResult !== 'E') {
    item.checkResultRemark = '';
  }
}

function handlePhoneInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
    .replace(/\D/g, '')
    .slice(0, 11);
  form.contactPhone = value;
}

function handleUploadChange(item: any, info: any) {
  const fileList = (info?.fileList ?? []) as UploadFile[];
  fileList.forEach((file) => {
    if (!file.url && !file.thumbUrl && file.originFileObj) {
      file.thumbUrl = URL.createObjectURL(file.originFileObj as Blob);
    }
  });
  item.fileList = fileList.slice(-1);
  item.attachmentUrlList = item.fileList
    .map((file: UploadFile) => file.url || file.thumbUrl || file.name)
    .filter(Boolean);
  item.showUrlList = item.fileList
    .map((file: UploadFile) => file.url || file.thumbUrl || file.name)
    .filter(Boolean);
}

async function load() {
  if (!orderId.value) {
    return;
  }
  loading.value = true;
  try {
    const data = await getStringUpholdDetail(orderId.value);
    detail.value = data;
    form.contactOwner = data.contactOwner ?? '';
    form.contactPhone = data.contactPhone ?? '';
    form.remark = data.remark ?? '';
    items.value = (data.data ?? []).map((item) => ({
      ...item,
      fileList: (item.showUrlList ?? []).map((url, index) => ({
        name: `附件${index + 1}`,
        status: 'done' as const,
        uid: `${item.id}-${index}`,
        url,
      })),
    }));
  } catch {
    message.error('加载组串维护单失败');
  } finally {
    loading.value = false;
  }
}

async function submit() {
  if (!detail.value?.id) {
    return;
  }
  if (form.contactPhone && !/^\d{11}$/.test(form.contactPhone)) {
    message.error('请输入11位业主电话');
    return;
  }
  const invalid = items.value.find(
    (item) => item.checkResult === 'E' && !item.checkResultRemark?.trim(),
  );
  if (invalid) {
    message.warning(`请填写「${invalid.stringName}」的其他说明`);
    return;
  }
  saving.value = true;
  try {
    await updateStringUphold({
      contactOwner: form.contactOwner,
      contactPhone: form.contactPhone,
      id: detail.value.id,
      list: items.value.map((item) => ({
        attachmentUrlList: item.attachmentUrlList ?? [],
        checkResult: item.checkResult ?? null,
        checkResultRemark: item.checkResultRemark ?? '',
        id: item.id,
      })),
      remark: form.remark,
    });
    message.success('保存成功！');
    await load();
  } catch {
    message.error('保存失败');
  } finally {
    saving.value = false;
  }
}

watch(
  () => route.fullPath,
  () => load(),
  { immediate: true },
);
</script>

<template>
  <Page content-class="p-0">
    <Spin :spinning="loading">
      <div class="string-order-page">
        <Card :bordered="false" :body-style="{ padding: '16px' }" class="form-card">
          <div class="section-title">基础信息</div>
          <Descriptions :column="descColumns" :colon="false" size="middle">
            <DescriptionsItem label="电站名称">
              {{ detail?.siteName || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="业主名">
              <Input
                v-if="mode === 'edit'"
                v-model:value="form.contactOwner"
                :maxlength="30"
                class="contact-input"
                placeholder="业主名"
              />
              <span v-else>{{ detail?.contactOwner || '-' }}</span>
            </DescriptionsItem>
            <DescriptionsItem label="业主电话">
              <Input
                v-if="mode === 'edit'"
                :maxlength="11"
                :value="form.contactPhone"
                class="contact-input"
                placeholder="业主电话"
                @input="handlePhoneInput"
              />
              <span v-else>{{ detail?.contactPhone || '-' }}</span>
            </DescriptionsItem>
            <DescriptionsItem label="装机容量">
              {{ detail?.installCapacity ?? '-' }} kWp
            </DescriptionsItem>
            <DescriptionsItem label="组串容量">
              {{ detail?.totalCapacity ?? '-' }} kWp
            </DescriptionsItem>
            <DescriptionsItem label="年满发小时">
              {{ detail?.serviceHoursYear ?? '-' }} h
            </DescriptionsItem>
            <DescriptionsItem label="报告时间">
              {{
                detail?.reportStartTime && detail?.reportEndTime
                  ? `${detail.reportStartTime}至${detail.reportEndTime}`
                  : '-'
              }}
            </DescriptionsItem>
            <DescriptionsItem label="并网日期">
              {{ detail?.gridConnectionDate || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="派单时间">
              {{ detail?.appointTime || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="完成时间">
              {{ detail?.actualProcessingEndTime || '-' }}
            </DescriptionsItem>
          </Descriptions>
        </Card>

        <Card
          v-if="mode !== 'edit' && auditVisible"
          :bordered="false"
          :body-style="{ padding: '16px' }"
          class="form-card"
        >
          <div class="section-title">审核信息</div>
          <Descriptions :column="1" :colon="false" size="middle">
            <DescriptionsItem label="审核状态">
              {{ auditText }}
            </DescriptionsItem>
            <DescriptionsItem label="审核备注">
              {{ detail?.auditRemark || '-' }}
            </DescriptionsItem>
          </Descriptions>
        </Card>

        <Card :bordered="false" :body-style="{ padding: '16px' }" class="form-card">
          <div class="section-title">异常组串列表</div>
          <Table
            :columns="columns"
            :data-source="items"
            :locale="{ emptyText: '暂无数据' }"
            :pagination="false"
            :scroll="{ x: 1100 }"
            bordered
            row-key="id"
            size="middle"
          >
            <template #bodyCell="{ column, index, record }">
              <template v-if="column.key === 'index'">
                {{ index + 1 }}
              </template>
              <template v-else-if="column.key === 'status'">
                <span
                  class="health-pill"
                  :style="{
                    backgroundColor: `${healthLevel(record.stringHealthLevel).color}1A`,
                    borderColor: `${healthLevel(record.stringHealthLevel).color}3A`,
                    color: healthLevel(record.stringHealthLevel).color,
                  }"
                >
                  {{ healthLevel(record.stringHealthLevel).label }}
                </span>
              </template>
              <template v-else-if="column.key === 'checkResult'">
                <div v-if="mode === 'edit'" class="check-result-editor">
                  <Select
                    v-model:value="record.checkResult"
                    :options="checkResultOptions"
                    allow-clear
                    class="check-result-select"
                    placeholder="请选择检查结果"
                    @change="handleCheckResultChange(record)"
                  />
                  <Input
                    v-if="record.checkResult === 'E'"
                    v-model:value="record.checkResultRemark"
                    :maxlength="200"
                    class="check-result-remark"
                    placeholder="请输入其他说明（必填项）"
                    show-count
                  />
                </div>
                <span v-else>{{ formatCheckResult(record) }}</span>
              </template>
              <template v-else-if="column.key === 'attachment'">
                <div
                  v-if="mode !== 'edit' && record.showUrlList?.length"
                  class="attachment-list"
                >
                  <Image
                    v-for="url in record.showUrlList"
                    :key="url"
                    :height="84"
                    :src="url"
                    :width="84"
                    class="attachment-image"
                  />
                </div>
                <Upload
                  v-else-if="mode === 'edit'"
                  :before-upload="() => false"
                  :file-list="record.fileList"
                  :max-count="1"
                  accept=".jpg,.jpeg,.png"
                  list-type="picture-card"
                  @change="(info) => handleUploadChange(record, info)"
                >
                  <div v-if="!record.fileList.length" class="upload-tile">
                    <span class="upload-plus">+</span>
                    <span>Upload</span>
                  </div>
                </Upload>
                <span v-else>-</span>
              </template>
              <template v-else-if="column.key === 'pvType'">
                {{ record.pvTypeDesc || '-' }}
              </template>
            </template>
          </Table>
        </Card>

        <Card :bordered="false" :body-style="{ padding: '16px' }" class="form-card">
          <div class="section-title">下一步建议</div>
          <Input.TextArea
            v-model:value="form.remark"
            :maxlength="255"
            :readonly="mode !== 'edit'"
            :rows="5"
            placeholder="请输入"
            show-count
          />
        </Card>

        <div v-if="mode === 'edit'" class="submit-bar">
          <Button :loading="saving" size="large" type="primary" @click="submit">
            提 交
          </Button>
        </div>
      </div>
    </Spin>
  </Page>
</template>

<style scoped>
.string-order-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px;
  background: #f5f7fa;
}

.form-card {
  background: #fff;
  border-radius: 6px;
}

.section-title {
  position: relative;
  padding-left: 12px;
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  color: rgba(0, 0, 0, 0.88);
}

.section-title::before {
  position: absolute;
  top: 4px;
  left: 0;
  width: 4px;
  height: 16px;
  content: '';
  background: #1890ff;
  border-radius: 2px;
}

.string-order-page :deep(.ant-descriptions-item-label) {
  color: rgba(0, 0, 0, 0.45);
}

.string-order-page :deep(.ant-descriptions-item-content) {
  color: rgba(0, 0, 0, 0.88);
}

.contact-input {
  width: 200px;
}

.string-order-page :deep(.ant-table-thead > tr > th) {
  font-weight: 600;
  background: #eaf3ff;
}

.string-order-page :deep(.ant-table-tbody > tr > td) {
  vertical-align: middle;
}

.health-pill {
  display: inline-block;
  width: 40px;
  height: 24px;
  font-size: 14px;
  line-height: 22px;
  text-align: center;
  border: 1px solid;
  border-radius: 12px;
}

.check-result-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.check-result-select,
.check-result-remark {
  width: 100%;
}

.attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.attachment-image :deep(img) {
  object-fit: cover;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
}

.upload-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #8c8c8c;
}

.upload-plus {
  font-size: 24px;
  line-height: 1;
}

.submit-bar {
  position: fixed;
  right: 32px;
  bottom: 32px;
  z-index: 20;
  display: flex;
  justify-content: flex-end;
}

.submit-bar :deep(.ant-btn) {
  min-width: 96px;
  box-shadow: 0 4px 12px rgb(22 119 255 / 30%);
}

@media (max-width: 768px) {
  .string-order-page {
    padding: 8px;
  }

  .contact-input {
    width: 100%;
  }

  .submit-bar {
    right: 16px;
    bottom: 16px;
  }
}
</style>
