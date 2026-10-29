<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Descriptions, DescriptionsItem, message, Tag } from 'ant-design-vue';

import { auditInspectionOrder, getWorkOrderDetail } from '#/api/oam/devops';
import { $t } from '#/locales';

defineOptions({ name: 'DevOpsWorkOrderDetail' });

const route = useRoute();
const router = useRouter();

/** 路由 → 工单类型（详情接口按类型区分） */
const ROUTE_WORK_ORDER_TYPE: Record<string, string> = {
  DevOpsWorkOrderAlarmDetail: 'ALARM_LOSS_ORDER',
  DevOpsWorkOrderInspectionDetail: 'INSPECTION_ORDER',
  DevOpsWorkOrderStringAudit: 'STRING_UPHOLD_ORDER',
};

const workOrderType = computed(
  () =>
    String(
      route.query.workOrderType ??
        ROUTE_WORK_ORDER_TYPE[String(route.name ?? '')] ??
        'INSPECTION_ORDER',
    ),
);

const detail = ref<DevOpsApi.WorkOrderRow | null>(null);
const auditing = ref(false);

const isAudit = computed(() =>
  String(route.name ?? '').endsWith('Audit'),
);

const pageTitle = computed(() =>
  isAudit.value
    ? $t('devops.workOrderForm.auditTitle')
    : $t('devops.workOrderForm.detailTitle'),
);

const stateColor: Record<string, string> = {
  Complete: 'green',
  PendingAudit: 'orange',
  Processing: 'blue',
  Unstarted: 'default',
};

const typeColor: Record<string, string> = {
  ALARM_LOSS_ORDER: 'orange',
  INSPECTION_ORDER: 'blue',
  STRING_UPHOLD_ORDER: 'cyan',
};

async function load() {
  const row = await getWorkOrderDetail(
    String(route.params.id ?? ''),
    workOrderType.value,
  );
  if (!row || !row.id) {
    message.error($t('devops.workOrderForm.loadFail'));
    router.back();
    return;
  }
  detail.value = row;
}

async function handleAudit(audit: 'NOT_PASS' | 'PASS') {
  if (!detail.value) {
    return;
  }
  auditing.value = true;
  try {
    await auditInspectionOrder({ audit, id: detail.value.id });
    message.success($t('devops.workOrderForm.auditSuccess'));
    await load();
  } finally {
    auditing.value = false;
  }
}

function handleBack() {
  router.back();
}

onMounted(load);
</script>

<template>
  <Page :title="pageTitle">
    <div class="bg-card rounded-md p-4">
      <Descriptions bordered :column="2" size="small">
        <DescriptionsItem :label="$t('devops.workOrderForm.workOrderName')">
          {{ detail?.workOrderName ?? '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.workOrderType')">
          <Tag :color="typeColor[detail?.workOrderType ?? ''] || 'default'">
            {{ $t(`devops.enum.type.${detail?.workOrderType}`) }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.siteName')">
          {{ detail?.siteName ?? '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.workOrderState')">
          <Tag :color="stateColor[detail?.workOrderState ?? ''] || 'default'">
            {{ $t(`devops.enum.state.${detail?.workOrderState}`) }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.responsiblePerson')">
          {{ detail?.responsiblePerson ?? '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.operationMan')">
          {{ detail?.operationMan ?? '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.startTime')">
          {{ detail?.actualProcessingStartTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.endTime')">
          {{ detail?.actualProcessingEndTime || '-' }}
        </DescriptionsItem>
        <DescriptionsItem
          :label="$t('devops.workOrderForm.createdDate')"
          :span="2"
        >
          {{ detail?.createdDate ?? '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.createPerson')">
          {{ detail?.createPerson ?? '-' }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('devops.workOrderForm.workOrderAudit')">
          {{
            detail?.workOrderAudit
              ? $t(`devops.enum.audit.${detail.workOrderAudit}`)
              : '-'
          }}
        </DescriptionsItem>
        <DescriptionsItem
          :label="$t('devops.workOrderForm.description')"
          :span="2"
        >
          {{ detail?.description || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div class="mt-4">
        <template v-if="isAudit">
          <Button
            :loading="auditing"
            type="primary"
            @click="handleAudit('PASS')"
          >
            {{ $t('devops.workOrderForm.approve') }}
          </Button>
          <Button
            :loading="auditing"
            class="ml-2"
            danger
            @click="handleAudit('NOT_PASS')"
          >
            {{ $t('devops.workOrderForm.reject') }}
          </Button>
        </template>
        <Button :class="{ 'ml-2': isAudit }" @click="handleBack">
          {{ $t('devops.workOrderForm.back') }}
        </Button>
      </div>
    </div>
  </Page>
</template>
