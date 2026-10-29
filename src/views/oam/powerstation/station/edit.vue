<script lang="ts" setup>
import type { StationApi } from '#/api/oam/powerstation/station';

import type { VbenFormSchema } from '#/adapter/form';

import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  addStation,
  getStationCategories,
  getStationDetail,
  updateStation,
} from '#/api/oam/powerstation/station';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationPowerStationEdit' });

const route = useRoute();
const router = useRouter();

const routeId = String(route.params.id ?? '0');
const isEdit = routeId !== '0';
const isLook = computed(() => route.query.mode === 'look');

const saving = ref(false);
const stationDetail = ref<StationApi.StationRow | null>(null);

const pageTitle = computed(() => {
  if (isLook.value) {
    return stationDetail.value?.name || $t('station.edit.editTitle');
  }
  return isEdit ? $t('station.edit.editTitle') : $t('station.edit.newTitle');
});

/** 并网点电压：接口存 `_380V`，页面展示 `380V` */
const VOLTAGE_OPTIONS = ['220V', '380V', '10kV', '35kV', '100kV'].map(
  (value) => ({ label: value, value: `_${value}` }),
);

function normalizeVoltage(value?: null | string) {
  if (!value) {
    return undefined;
  }
  if (VOLTAGE_OPTIONS.some((item) => item.value === value)) {
    return value;
  }
  const prefixed = `_${value}`;
  return VOLTAGE_OPTIONS.some((item) => item.value === prefixed)
    ? prefixed
    : value;
}

const schema: VbenFormSchema[] = [
  // 源站仅在编辑时展示「能源公司」，取结算组织名称，只读
  ...(isEdit
    ? [
        {
          component: 'Input',
          componentProps: { disabled: true },
          fieldName: 'settlementorganizationname',
          label: $t('station.edit.settlementorganizationname'),
        } satisfies VbenFormSchema,
      ]
    : []),
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('station.edit.name'),
    rules: 'required',
  },
  {
    component: 'RadioGroup',
    componentProps: {
      options: [
        {
          label: $t('station.enum.powerstationtype.Centralization'),
          value: 'Centralization',
        },
        {
          label: $t('station.enum.powerstationtype.Distributed'),
          value: 'Distributed',
        },
      ],
    },
    fieldName: 'powerstationtype',
    label: $t('station.edit.powerstationtype'),
  },
  {
    component: 'Input',
    fieldName: 'provincecitydistrict',
    label: $t('station.edit.provincecitydistrict'),
  },
  {
    component: 'Input',
    fieldName: 'chargeperson',
    label: $t('station.edit.chargeperson'),
  },
  {
    component: 'Input',
    fieldName: 'phone',
    label: $t('station.edit.phone'),
  },
  {
    component: 'Input',
    fieldName: 'contactOwner',
    label: $t('station.edit.contactOwner'),
  },
  {
    component: 'Input',
    fieldName: 'contactPhone',
    label: $t('station.edit.contactPhone'),
  },
  {
    component: 'InputNumber',
    componentProps: { addonAfter: 'kwp', class: 'w-full' },
    fieldName: 'installcapacity',
    label: $t('station.edit.installcapacity'),
  },
  {
    component: 'InputNumber',
    componentProps: { addonAfter: '元', class: 'w-full' },
    fieldName: 'investmentTotal',
    label: $t('station.edit.investmentTotal'),
  },
  {
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      valueFormat: 'YYYY-MM-DD',
    },
    fieldName: 'builddate',
    label: $t('station.edit.builddate'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: [
        {
          label: $t('station.enum.powergenerationmode.UserInternet'),
          value: 'UserInternet',
        },
        {
          label: $t('station.enum.powergenerationmode.Use'),
          value: 'Use',
        },
        {
          label: $t('station.enum.powergenerationmode.Internet'),
          value: 'Internet',
        },
      ],
    },
    fieldName: 'powergenerationmode',
    label: $t('station.edit.powergenerationmode'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: [],
      placeholder: '请选择',
    },
    fieldName: 'powerstationcategory',
    label: $t('station.edit.powerstationcategory'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
      options: VOLTAGE_OPTIONS,
    },
    fieldName: 'gridsupplypointvoltage',
    label: $t('station.edit.gridsupplypointvoltage'),
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      precision: 6,
      step: 0.000_001,
    },
    fieldName: 'longitude',
    label: '经度',
  },
  {
    component: 'InputNumber',
    componentProps: {
      class: 'w-full',
      precision: 6,
      step: 0.000_001,
    },
    fieldName: 'latitude',
    label: '纬度',
  },
  {
    component: 'Textarea',
    componentProps: { rows: 3 },
    fieldName: 'address',
    formItemClass: 'md:col-span-2 xl:col-span-4',
    label: $t('station.edit.address'),
  },
];

const [Form, formApi] = useVbenForm({
  layout: 'vertical',
  schema,
  showDefaultActions: false,
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
});

onMounted(async () => {
  if (isLook.value) {
    formApi.setState({ commonConfig: { disabled: true } });
  }

  // 电站类别选项（uuid -> 名称），编辑与详情都需要用于回显
  try {
    const categories = (await getStationCategories()) ?? [];
    await formApi.updateSchema([
      {
        componentProps: {
          options: categories.map((item) => ({
            label: item.name,
            value: item.uuid,
          })),
        },
        fieldName: 'powerstationcategory',
      },
    ]);
  } catch {
    // 选项加载失败时保留空下拉，不阻塞电站信息回显
  }

  if (!isEdit) {
    return;
  }
  const detail = await getStationDetail(routeId);
  if (!detail || !detail.uuid) {
    message.error($t('station.edit.loadFail'));
    router.back();
    return;
  }
  stationDetail.value = detail;
  await formApi.setValues({
    address: detail.address,
    builddate: detail.builddate,
    chargeperson: detail.chargeperson,
    contactOwner: detail.contactOwner,
    contactPhone: detail.contactPhone,
    gridsupplypointvoltage: normalizeVoltage(detail.gridsupplypointvoltage),
    installcapacity: detail.installcapacity,
    investmentTotal: detail.investmentTotal,
    latitude: detail.latitude,
    longitude: detail.longitude,
    name: detail.name,
    phone: detail.phone,
    powergenerationmode: detail.powergenerationmode,
    powerstationcategory: detail.powerstationcategory,
    powerstationtype: detail.powerstationtype,
    provincecitydistrict: detail.provincecitydistrict,
    settlementorganizationname: detail.settlementorganizationname,
  });
});

async function handleSave() {
  const result = await formApi.validate();
  if (!result?.valid) {
    message.warning($t('station.edit.tips'));
    return;
  }
  const values = (await formApi.getValues()) as Record<string, any>;

  const payload: StationApi.StationPayload = {
    address: values.address,
    builddate: values.builddate,
    chargeperson: values.chargeperson,
    contactOwner: values.contactOwner,
    contactPhone: values.contactPhone,
    gridsupplypointvoltage: values.gridsupplypointvoltage,
    installcapacity: values.installcapacity,
    investmentTotal: values.investmentTotal,
    latitude: values.latitude,
    longitude: values.longitude,
    name: values.name,
    phone: values.phone,
    powerstationcategory: values.powerstationcategory,
    powergenerationmode: values.powergenerationmode,
    powerstationtype: values.powerstationtype,
    provincecitydistrict: values.provincecitydistrict,
  };
  if (isEdit) {
    payload.settlementorganizationname = values.settlementorganizationname;
    payload.uuid = routeId;
  }

  saving.value = true;
  try {
    const res = isEdit
      ? await updateStation(payload)
      : await addStation(payload);
    if (res?.code !== 200) {
      message.error(res?.msg || $t('station.edit.saveFail'));
      return;
    }
    message.success($t('station.edit.saveSuccess'));
    router.push('/PowerStation/powerStation');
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
        <Button
          v-if="!isLook"
          :loading="saving"
          type="primary"
          @click="handleSave"
        >
          {{ $t('station.edit.save') }}
        </Button>
        <Button :class="{ 'ml-2': !isLook }" @click="handleBack">
          {{ $t('station.edit.back') }}
        </Button>
      </div>
    </div>
  </Page>
</template>
