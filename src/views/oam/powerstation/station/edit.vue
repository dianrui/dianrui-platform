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

const schema: VbenFormSchema[] = [
  {
    component: 'Input',
    fieldName: 'name',
    label: $t('station.edit.name'),
    rules: 'required',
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
    component: 'DatePicker',
    componentProps: {
      class: 'w-full',
      valueFormat: 'YYYY-MM-DD',
    },
    fieldName: 'builddate',
    label: $t('station.edit.builddate'),
  },
  {
    component: 'InputNumber',
    fieldName: 'installcapacity',
    label: $t('station.edit.installcapacity'),
  },
  {
    component: 'Input',
    fieldName: 'gridsupplypointvoltage',
    label: $t('station.edit.gridsupplypointvoltage'),
  },
  {
    component: 'Select',
    componentProps: {
      allowClear: true,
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
    component: 'Textarea',
    componentProps: {
      rows: 3,
    },
    fieldName: 'address',
    label: $t('station.edit.address'),
  },
];

const [Form, formApi] = useVbenForm({
  layout: 'vertical',
  schema,
  showDefaultActions: false,
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
});

onMounted(async () => {
  if (isLook.value) {
    formApi.setState({ commonConfig: { disabled: true } });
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
    gridsupplypointvoltage: detail.gridsupplypointvoltage,
    installcapacity: detail.installcapacity,
    name: detail.name,
    phone: detail.phone,
    powergenerationmode: detail.powergenerationmode,
    powerstationtype: detail.powerstationtype,
    provincecitydistrict: detail.provincecitydistrict,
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
    gridsupplypointvoltage: values.gridsupplypointvoltage,
    installcapacity: values.installcapacity,
    name: values.name,
    phone: values.phone,
    powergenerationmode: values.powergenerationmode,
    powerstationtype: values.powerstationtype,
    provincecitydistrict: values.provincecitydistrict,
  };
  if (isEdit) {
    payload.investmentTotal = stationDetail.value?.investmentTotal;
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
