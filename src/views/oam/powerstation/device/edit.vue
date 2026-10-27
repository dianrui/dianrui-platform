<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import type { VbenFormSchema } from '#/adapter/form';

import { computed, h, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  addDevice,
  addDeviceValues,
  getDeviceByIot,
  getDeviceDetail,
  getDeviceTypes,
  getHardwareModel,
  getPowerstationList,
  updateDevice,
  updateDeviceValues,
} from '#/api/oam/powerstation/device';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationDeviceEdit' });

const route = useRoute();
const router = useRouter();

const routeId = String(route.params.id ?? '0');
const isEdit = routeId !== '0';

const saving = ref(false);
const deviceName = ref('');
const activeType = ref('');
const deviceTypes = ref<Array<{ name: string; title: string }>>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const modelOptions = ref<Array<{ label: string; value: string }>>([]);
const dynamicFields = ref<DeviceApi.DynamicField[]>([]);
const existingValues = new Map<string, { id: string; objectId: string }>();

const pageTitle = computed(() =>
  isEdit
    ? deviceName.value || $t('powerstation.edit.basic')
    : $t('powerstation.list.new'),
);

const defaultBasicValues = {
  acquisitionfrequency: 'Day',
  alarmstate: 'Normal',
  gaugetablecategory: 'GenerateElectricity',
  iscommunication: 'true',
  isdirectcurrent: 'true',
  usagestatus: 'InUse',
};

function buildBasicSchema(): VbenFormSchema[] {
  const schema: VbenFormSchema[] = [
    {
      component: 'Select',
      componentProps: {
        disabled: isEdit,
        options: deviceTypes.value.map((t) => ({
          label: t.title,
          value: t.name,
        })),
        onChange: handleTypeChange,
      },
      fieldName: 'dynamictype',
      label: $t('powerstation.edit.deviceType'),
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: {
        maxlength: 20,
      },
      fieldName: 'name',
      label: $t('powerstation.edit.name'),
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        disabled: isEdit,
        mode: 'tags',
        options: stationOptions.value,
        placeholder: $t('powerstation.edit.powerstation'),
      },
      fieldName: 'powerstationuuid',
      label: $t('powerstation.edit.powerstation'),
    },
    {
      component: 'Input',
      componentProps: () => {
        if (isEdit) {
          return { disabled: true };
        }
        return {
          suffix: h(
            Button,
            { onClick: handleGetSn, size: 'small', type: 'link' },
            () => $t('powerstation.edit.getSn'),
          ),
        };
      },
      fieldName: 'sn',
      label: $t('powerstation.edit.sn'),
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        options: modelOptions.value,
        placeholder: $t('powerstation.edit.model'),
      },
      fieldName: 'modeluuid',
      label: $t('powerstation.edit.model'),
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'area',
      label: $t('powerstation.edit.area'),
    },
  ];

  if (activeType.value === 'GaugeTable') {
    schema.push(
      {
        component: 'Select',
        componentProps: {
          options: [
            {
              label: $t('powerstation.enum.gaugetablecategory.GenerateElectricity'),
              value: 'GenerateElectricity',
            },
            {
              label: $t('powerstation.enum.gaugetablecategory.OnGrid'),
              value: 'OnGrid',
            },
          ],
        },
        fieldName: 'gaugetablecategory',
        label: $t('powerstation.edit.gaugetablecategory'),
        rules: 'required',
      },
      {
        component: 'Select',
        componentProps: {
          options: [
            {
              label: $t('powerstation.enum.acquisitionfrequency.RealTime'),
              value: 'RealTime',
            },
            {
              label: $t('powerstation.enum.acquisitionfrequency.Day'),
              value: 'Day',
            },
          ],
        },
        fieldName: 'acquisitionfrequency',
        label: $t('powerstation.edit.acquisitionfrequency'),
        rules: 'required',
      },
    );
  }

  if (activeType.value === 'Inverter') {
    schema.push(
      {
        component: 'Select',
        componentProps: {
          options: [
            {
              label: $t('powerstation.enum.photovoltaicdevicetype.ThreePhase'),
              value: 'ThreePhase',
            },
            {
              label: $t('powerstation.enum.photovoltaicdevicetype.SinglePhase'),
              value: 'SinglePhase',
            },
          ],
        },
        fieldName: 'photovoltaicdevicetype',
        label: $t('powerstation.edit.photovoltaicdevicetype'),
      },
      {
        component: 'Select',
        componentProps: {
          options: [
            {
              label: $t('powerstation.enum.generateelectricitytype.Photovoltaic'),
              value: 'Photovoltaic',
            },
            {
              label: $t('powerstation.enum.generateelectricitytype.Windpower'),
              value: 'Windpower',
            },
          ],
        },
        fieldName: 'generateelectricitytype',
        label: $t('powerstation.edit.generateelectricitytype'),
      },
      {
        component: 'RadioGroup',
        componentProps: {
          options: [
            {
              label: $t('powerstation.enum.is.true'),
              value: 'true',
            },
            {
              label: $t('powerstation.enum.is.false'),
              value: 'false',
            },
          ],
        },
        fieldName: 'isdirectcurrent',
        label: $t('powerstation.edit.isdirectcurrent'),
      },
    );
  }

  schema.push(
    {
      component: 'RadioGroup',
      componentProps: {
        options: [
          { label: $t('powerstation.enum.is.true'), value: 'true' },
          { label: $t('powerstation.enum.is.false'), value: 'false' },
        ],
      },
      fieldName: 'iscommunication',
      label: $t('powerstation.edit.iscommunication'),
    },
    {
      component: 'RadioGroup',
      componentProps: {
        options: [
          { label: $t('powerstation.enum.usagestatus.InUse'), value: 'InUse' },
          {
            label: $t('powerstation.enum.usagestatus.Discard'),
            value: 'Discard',
          },
        ],
      },
      fieldName: 'usagestatus',
      label: $t('powerstation.edit.usagestatus'),
    },
    {
      component: 'RadioGroup',
      componentProps: {
        options: [
          { label: $t('powerstation.enum.alarmstate.Normal'), value: 'Normal' },
          {
            label: $t('powerstation.enum.alarmstate.Offline'),
            value: 'Offline',
          },
          { label: $t('powerstation.enum.alarmstate.Alarm'), value: 'Alarm' },
        ],
      },
      fieldName: 'alarmstate',
      label: $t('powerstation.edit.alarmstate'),
    },
  );

  return schema;
}

function buildParamSchema(): VbenFormSchema[] {
  return dynamicFields.value
    .filter((f) => f.type === 'Textbox')
    .map((f) => ({
      component: 'Input',
      fieldName: `param_${f.fieldId}`,
      label: f.title,
      rules: f.validationtype === 'Required' ? 'required' : undefined,
    }));
}

const [BasicForm, basicFormApi] = useVbenForm({
  layout: 'vertical',
  schema: [],
  showDefaultActions: false,
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
});

const [ParamsForm, paramsFormApi] = useVbenForm({
  layout: 'vertical',
  schema: [],
  showDefaultActions: false,
  submitOnChange: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
});

async function loadType(type: string) {
  activeType.value = type;
  const res = await getHardwareModel(type);
  modelOptions.value = (res?.hardwareModelVO ?? []).map((m) => ({
    label: m.modelname,
    value: m.uuid,
  }));
  dynamicFields.value = res?.dynamicFieldVO ?? [];

  basicFormApi.setState({ schema: buildBasicSchema() });
  paramsFormApi.setState({ schema: buildParamSchema() });
}

async function handleTypeChange(value: any) {
  if (isEdit) {
    return;
  }
  await loadType(String(value));
  basicFormApi.setFieldValue('modeluuid', undefined);
  await basicFormApi.setValues({ ...defaultBasicValues });
}

async function handleGetSn() {
  const values = await basicFormApi.getValues();
  const type = String(values?.dynamictype ?? '');
  if (!type) {
    return;
  }
  const meterNumber = `${type}${Date.now()}`;
  try {
    const res = await getDeviceByIot(meterNumber);
    if (res && Object.keys(res).length > 0) {
      message.warning($t('powerstation.edit.exits'));
      return;
    }
  } catch {
    // 查询异常时按不存在处理
  }
  basicFormApi.setFieldValue('sn', meterNumber);
  message.success($t('powerstation.edit.getSnSuccess'));
}

onMounted(async () => {
  const [types, stations] = await Promise.all([
    getDeviceTypes(),
    getPowerstationList(),
  ]);
  deviceTypes.value = types ?? [];
  stationOptions.value = (stations ?? []).map((s) => ({
    label: s.name,
    value: s.uuid,
  }));

  if (isEdit) {
    const detail = await getDeviceDetail(routeId);
    const device = detail?.photovoltaicDeviceVO;
    if (!device) {
      message.error($t('powerstation.message.saveFail'));
      router.back();
      return;
    }
    deviceName.value = device.name;
    for (const v of detail?.dynamicValueVOs ?? []) {
      existingValues.set(v.fieldId, { id: v.id, objectId: v.objectId });
    }
    await loadType(device.dynamictype);
    await basicFormApi.setValues({
      acquisitionfrequency: device.acquisitionfrequency,
      alarmstate: device.alarmstate,
      area: device.area,
      dynamictype: device.dynamictype,
      gaugetablecategory: device.gaugetablecategory,
      generateelectricitytype: device.generateelectricitytype,
      iscommunication: device.iscommunication,
      isdirectcurrent: device.isdirectcurrent,
      modeluuid: device.modeluuid,
      name: device.name,
      photovoltaicdevicetype: device.photovoltaicdevicetype,
      powerstationuuid: device.powerstationuuid,
      sn: device.sn,
      usagestatus: device.usagestatus,
    });
    const paramValues: Record<string, any> = {};
    for (const v of detail?.dynamicValueVOs ?? []) {
      paramValues[`param_${v.fieldId}`] = v.changevalue ?? v.value;
    }
    await paramsFormApi.setValues(paramValues);
  } else {
    const first = deviceTypes.value[0]?.name ?? 'Inverter';
    await loadType(first);
    await basicFormApi.setValues({ ...defaultBasicValues });
  }
});

async function handleSave() {
  const basicResult = await basicFormApi.validate();
  const paramsResult = await paramsFormApi.validate();
  if (!basicResult?.valid || !paramsResult?.valid) {
    message.warning($t('powerstation.edit.tips'));
    return;
  }
  const basicValues = (await basicFormApi.getValues()) as Record<string, any>;
  const paramValues = (await paramsFormApi.getValues()) as Record<
    string,
    any
  >;

  const payload: DeviceApi.DevicePayload = {
    acquisitionfrequency: basicValues.acquisitionfrequency,
    alarmstate: basicValues.alarmstate,
    area: basicValues.area,
    dynamictype: basicValues.dynamictype,
    gaugetablecategory: basicValues.gaugetablecategory,
    generateelectricitytype: basicValues.generateelectricitytype,
    iscommunication: basicValues.iscommunication,
    isdirectcurrent: basicValues.isdirectcurrent,
    isVirtually: false,
    modeluuid: basicValues.modeluuid,
    name: basicValues.name,
    photovoltaicdevicetype: basicValues.photovoltaicdevicetype,
    powerstationuuid: basicValues.powerstationuuid,
    sn: basicValues.sn,
    usagestatus: basicValues.usagestatus,
  };
  if (isEdit) {
    payload.id = routeId;
  }

  saving.value = true;
  try {
    const res = isEdit ? await updateDevice(payload) : await addDevice(payload);
    if (res?.code !== 200) {
      message.error(res?.msg || $t('powerstation.message.saveFail'));
      return;
    }

    const objectId = isEdit ? routeId : String(res?.data ?? '');
    if (objectId) {
      const values: DeviceApi.DynamicValue[] = dynamicFields.value
        .filter((f) => f.type === 'Textbox')
        .map((f) => {
          const existing = existingValues.get(f.fieldId);
          return {
            dynamicobjectid: objectId,
            fieldId: f.fieldId,
            id: existing?.id ?? '0',
            value: String(paramValues[`param_${f.fieldId}`] ?? ''),
          };
        });
      if (values.length > 0) {
        const valueRes = isEdit
          ? await updateDeviceValues(values)
          : await addDeviceValues(values);
        if (valueRes?.code !== 200) {
          message.error(valueRes?.msg || $t('powerstation.message.saveFail'));
          return;
        }
      }
    }

    message.success($t('powerstation.message.saveSuccess'));
    if (isEdit) {
      router.back();
    } else {
      await basicFormApi.resetForm();
      await paramsFormApi.resetForm();
      await basicFormApi.setValues({ ...defaultBasicValues });
    }
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Page :title="pageTitle">
    <div class="bg-card mb-4 rounded-md p-4">
      <div class="mb-3 font-medium">
        {{ $t('powerstation.edit.basic') }}
      </div>
      <BasicForm />
    </div>
    <div class="bg-card mb-4 rounded-md p-4">
      <div class="mb-3 font-medium">
        {{ $t('powerstation.edit.param') }}
      </div>
      <ParamsForm />
    </div>
    <div class="bg-card rounded-md p-4">
      <Button :loading="saving" type="primary" @click="handleSave">
        {{ $t('powerstation.string.save') }}
      </Button>
    </div>
  </Page>
</template>
