<script lang="ts" setup>
import type { DevOpsApi } from '#/api/oam/devops';

import type { VbenFormSchema } from '#/adapter/form';

import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getWorkOrderDetail, saveWorkOrder } from '#/api/oam/devops';
import { getPowerstationList } from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

defineOptions({ name: 'DevOpsWorkOrderEdit' });

const route = useRoute();
const router = useRouter();

const routeId = String(route.params.id ?? '0');
const isEdit = routeId !== '0';

/** 固定类型的编辑路由：路由名 → 工单类型 */
const FIXED_TYPES: Record<string, string> = {
  DevOpsAddInspection: 'INSPECTION_ORDER',
  DevOpsWorkOrderAlarmEdit: 'ALARM_LOSS_ORDER',
  DevOpsWorkOrderInspectionEdit: 'INSPECTION_ORDER',
  DevOpsWorkOrderStringEdit: 'STRING_UPHOLD_ORDER',
};

const fixedType = computed(
  () => FIXED_TYPES[String(route.name ?? '')] ?? '',
);

/** 详情接口按工单类型区分，路由未指明时取固定类型 */
const detailType = computed(
  () =>
    String(route.query.workOrderType ?? '') || fixedType.value || 'INSPECTION_ORDER',
);

const saving = ref(false);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);

const pageTitle = computed(() =>
  isEdit
    ? $t('devops.workOrderForm.editTitle')
    : $t('devops.workOrderForm.newTitle'),
);

const typeOptions = [
  {
    label: $t('devops.enum.type.ALARM_LOSS_ORDER'),
    value: 'ALARM_LOSS_ORDER',
  },
  {
    label: $t('devops.enum.type.INSPECTION_ORDER'),
    value: 'INSPECTION_ORDER',
  },
  {
    label: $t('devops.enum.type.STRING_UPHOLD_ORDER'),
    value: 'STRING_UPHOLD_ORDER',
  },
];

const stateOptions = [
  { label: $t('devops.enum.state.Unstarted'), value: 'Unstarted' },
  { label: $t('devops.enum.state.Processing'), value: 'Processing' },
  { label: $t('devops.enum.state.PendingAudit'), value: 'PendingAudit' },
  { label: $t('devops.enum.state.Complete'), value: 'Complete' },
];

const schema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'workOrderName',
    label: $t('devops.workOrderForm.workOrderName'),
    rules: 'required',
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: [],
    },
    fieldName: 'siteName',
    label: $t('devops.workOrderForm.siteName'),
    rules: 'required',
  },
  {
    component: 'Select',
    componentProps: {
      disabled: Boolean(fixedType.value),
      options: typeOptions,
    },
    fieldName: 'workOrderType',
    label: $t('devops.workOrderForm.workOrderType'),
    rules: 'required',
  },
  {
    component: 'Select',
    componentProps: {
      options: stateOptions,
    },
    fieldName: 'workOrderState',
    label: $t('devops.workOrderForm.workOrderState'),
  },
  {
    component: 'Input',
    fieldName: 'responsiblePerson',
    label: $t('devops.workOrderForm.responsiblePerson'),
  },
  {
    component: 'Input',
    fieldName: 'operationMan',
    label: $t('devops.workOrderForm.operationMan'),
  },
  {
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      showTime: true,
      valueFormat: 'YYYY-MM-DD HH:mm:ss',
    },
    fieldName: 'actualProcessingStartTime',
    label: $t('devops.workOrderForm.startTime'),
  },
  {
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      showTime: true,
      valueFormat: 'YYYY-MM-DD HH:mm:ss',
    },
    fieldName: 'actualProcessingEndTime',
    label: $t('devops.workOrderForm.endTime'),
  },
  {
    component: 'Textarea',
    componentProps: {
      rows: 4,
    },
    fieldName: 'description',
    label: $t('devops.workOrderForm.description'),
  },
];

const [Form, formApi] = useVbenForm({
  layout: 'vertical',
  schema,
  showDefaultActions: false,
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
});

function backToList() {
  router.push(
    fixedType.value ? `/DevOps/workOrder/${fixedType.value}` : '/DevOps/workOrder',
  );
}

onMounted(async () => {
  const stations = await getPowerstationList();
  stationOptions.value = (stations ?? []).map((s) => ({
    label: s.name,
    value: s.name,
  }));
  formApi.updateSchema([
    {
      componentProps: { options: stationOptions.value },
      fieldName: 'siteName',
    },
  ]);

  if (isEdit) {

    const row = await getWorkOrderDetail(routeId, detailType.value);
    if (!row || !row.id) {
      message.error($t('devops.workOrderForm.loadFail'));
      backToList();
      return;
    }
    await formApi.setValues({
      actualProcessingEndTime: row.actualProcessingEndTime,
      actualProcessingStartTime: row.actualProcessingStartTime,
      description: row.description,
      operationMan: row.operationMan,
      responsiblePerson: row.responsiblePerson,
      siteName: row.siteName,
      workOrderName: row.workOrderName,
      workOrderState: row.workOrderState,
      workOrderType: row.workOrderType,
    });
    return;
  }

  await formApi.setValues({
    workOrderState: 'Unstarted',
    workOrderType: fixedType.value || 'INSPECTION_ORDER',
  });
});

async function handleSave() {
  const result = await formApi.validate();
  if (!result?.valid) {
    message.warning($t('devops.workOrderForm.tips'));
    return;
  }
  const values = (await formApi.getValues()) as Record<string, any>;
  const payload: DevOpsApi.WorkOrderPayload = {
    actualProcessingEndTime: values.actualProcessingEndTime,
    actualProcessingStartTime: values.actualProcessingStartTime,
    description: values.description,
    operationMan: values.operationMan,
    responsiblePerson: values.responsiblePerson,
    siteName: values.siteName,
    workOrderName: values.workOrderName,
    workOrderState: values.workOrderState,
    workOrderType: fixedType.value || values.workOrderType,
  };
  if (isEdit) {
    payload.id = routeId;
  }

  saving.value = true;
  try {
    await saveWorkOrder(payload);
    message.success($t('devops.workOrderForm.saveSuccess'));
    backToList();
  } catch {
    message.error($t('devops.workOrderForm.saveFail'));
  } finally {
    saving.value = false;
  }
}

function handleBack() {
  router.back();
}
</script>

<template>
  <Page :title="pageTitle">
    <div class="bg-card rounded-md p-4">
      <Form />
      <div class="mt-4">
        <Button :loading="saving" type="primary" @click="handleSave">
          {{ $t('devops.workOrderForm.save') }}
        </Button>
        <Button class="ml-2" @click="handleBack">
          {{ $t('devops.workOrderForm.back') }}
        </Button>
      </div>
    </div>
  </Page>
</template>
