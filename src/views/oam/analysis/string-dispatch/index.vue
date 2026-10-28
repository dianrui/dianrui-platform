<script lang="ts" setup>
import type { AnalysisApi } from '#/api/oam/analysis';

import type { TableColumnsType } from 'ant-design-vue';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Empty,
  Form,
  FormItem,
  Input,
  message,
  Select,
  Table,
  Tag,
} from 'ant-design-vue';

import { saveWorkOrder } from '#/api/oam/devops';

defineOptions({ name: 'StringDispatch' });

const router = useRouter();
const rows = ref<AnalysisApi.StringHealthRow[]>([]);
const saving = ref(false);
const formRef = ref();

const form = reactive({
  owner: undefined as string | undefined,
  receiver: undefined as string | undefined,
  remark: '',
});

const personOptions = ['张伟', '王芳', '李强', '刘洋'].map((name) => ({
  label: name,
  value: name,
}));

const rules: Record<string, any> = {
  owner: [{ message: '请选择工作负责人', required: true, trigger: 'change' }],
  receiver: [{ message: '请选择接单人', required: true, trigger: 'change' }],
};

const statusColor: Record<string, string> = {
  优: 'green',
  良: 'blue',
  中: 'gold',
  可: 'orange',
  差: 'red',
};

const columns: TableColumnsType<AnalysisApi.StringHealthRow> = [
  {
    dataIndex: 'siteName',
    ellipsis: true,
    key: 'siteName',
    title: '电站名称',
    width: 180,
  },
  { dataIndex: 'devName', key: 'devName', title: '逆变器', width: 100 },
  { dataIndex: 'pvIndex', key: 'pvIndex', title: '组串', width: 90 },
  { key: 'status', title: '状态', width: 80 },
  { dataIndex: 'serviceHours', key: 'serviceHours', title: '满发小时数', width: 120 },
  { key: 'score', title: '健康分数', width: 100 },
];

onMounted(() => {
  try {
    const raw = sessionStorage.getItem('oam-string-dispatch');
    rows.value = raw ? JSON.parse(raw) : [];
  } catch {
    rows.value = [];
  }
});

async function submit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (rows.value.length === 0) {
    message.warning('没有待派单的组串');
    return;
  }
  saving.value = true;
  try {
    await saveWorkOrder({
      description: form.remark,
      operationMan: form.receiver,
      responsiblePerson: form.owner,
      siteName: rows.value[0]?.siteName,
      workOrderName: `组串派单-${new Date().toISOString().slice(0, 10)}`,
      workOrderState: 'Unstarted',
      workOrderType: 'STRING_UPHOLD_ORDER',
      stringList: rows.value,
    } as any);
    message.success(`派单成功：${rows.value.length} 个组串`);
    sessionStorage.removeItem('oam-string-dispatch');
    router.push('/Analysis/StringHealth/undefined');
  } finally {
    saving.value = false;
  }
}

function cancel() {
  router.back();
}
</script>

<template>
  <Page title="组串派单" content-class="!p-4 xl:!p-5">
    <div class="dispatch-page">
      <Card :bordered="false" class="dispatch-card">
        <div class="dispatch-section-title">派单信息</div>
        <Form ref="formRef" :model="form" :rules="rules" layout="vertical">
          <div class="dispatch-form-grid">
            <FormItem label="工作负责人" name="owner">
              <Select
                v-model:value="form.owner"
                :options="personOptions"
                placeholder="请选择"
              />
            </FormItem>
            <FormItem label="接单人" name="receiver">
              <Select
                v-model:value="form.receiver"
                :options="personOptions"
                placeholder="请选择"
              />
            </FormItem>
            <FormItem class="dispatch-remark" label="备注">
              <Input.TextArea
                v-model:value="form.remark"
                :maxlength="255"
                :rows="3"
                placeholder="请输入备注"
                show-count
              />
            </FormItem>
          </div>
        </Form>
      </Card>

      <Card :bordered="false" class="dispatch-card">
        <div class="dispatch-table-head">
          <span class="dispatch-section-title">待派单组串</span>
          <span class="dispatch-count">共 {{ rows.length }} 个</span>
        </div>
        <Table
          :columns="columns"
          :data-source="rows"
          :pagination="false"
          :scroll="{ y: 420 }"
          row-key="pvIndex"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <Tag :color="statusColor[record.stringHealthLevel] || 'default'">
                {{ record.stringHealthLevel }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'score'">
              {{ Number(record.stringHealthScore ?? 0) }} 分
            </template>
          </template>
        </Table>
        <Empty v-if="rows.length === 0" description="没有待派单的组串" />
      </Card>

      <div class="dispatch-footer">
        <Button @click="cancel">取 消</Button>
        <Button :loading="saving" type="primary" @click="submit">
          提交派单
        </Button>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.dispatch-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dispatch-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.dispatch-section-title {
  position: relative;
  padding-left: 12px;
  font-size: 16px;
  font-weight: 600;
  color: #1f1f1f;
}

.dispatch-section-title::before {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 0;
  width: 3px;
  content: '';
  background: #1677ff;
  border-radius: 2px;
}

.dispatch-form-grid {
  display: grid;
  grid-template-columns: 240px 240px minmax(0, 1fr);
  gap: 16px 24px;
  margin-top: 18px;
}

.dispatch-form-grid :deep(.ant-form-item) {
  margin-bottom: 0;
}

.dispatch-remark {
  min-width: 0;
}

.dispatch-table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.dispatch-count {
  font-size: 13px;
  color: #8c8c8c;
}

.dispatch-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

@media (max-width: 900px) {
  .dispatch-form-grid {
    grid-template-columns: 1fr;
  }
}

.dispatch-card :deep(.ant-table-thead > tr > th) {
  padding: 12px 12px;
  font-weight: 600;
  color: #1f1f1f;
  background: #d7e8ff;
}

.dispatch-card :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.dispatch-card :deep(.ant-table-tbody > tr > td) {
  padding: 12px;
}</style>
