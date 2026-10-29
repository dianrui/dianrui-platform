<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';

import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Col,
  Form,
  Input,
  message,
  Radio,
  Row,
  Select,
  Spin,
} from 'ant-design-vue';

import {
  createDevice,
  fetchDeviceDetail,
  updateDevice,
} from '../pages/device-list/api';
import { deviceModels } from '../mock/common';

defineOptions({ name: 'PowerStationDeviceEdit' });

const route = useRoute();
const router = useRouter();
const formRef = ref<FormInstance>();

const isEdit = String(route.params.id ?? '0') !== '0';

const loading = ref(false);
const saving = ref(false);
/** 原站设备详情原始对象与动态属性（变比等） */
const rawDevice = ref<any>(null);
const dynamicValues = ref<any[]>([]);

const form = reactive({
  area: '',
  communicate: '否',
  frequency: '按天采集',
  meterType: '发电电表',
  model: '',
  name: '',
  ratio: '',
  sn: '',
  station: '',
  status: '在线',
  type: '计量表',
  usageStatus: '使用中',
});

const typeOptions = ['计量表', '逆变器', '环境监测仪'].map((value) => ({
  label: value,
  value,
}));

const modelOptions = deviceModels.map((value) => ({ label: value, value }));

const ALARM_LABEL: Record<string, string> = {
  Alarm: '告警',
  Normal: '在线',
  Offline: '离线',
};

const ALARM_VALUE: Record<string, string> = {
  告警: 'Alarm',
  在线: 'Normal',
  离线: 'Offline',
};

const ACQUISITION_LABEL: Record<string, string> = {
  Day: '按天采集',
  Hour: '按小时采集',
};

const ACQUISITION_VALUE: Record<string, string> = {
  按小时采集: 'Hour',
  按天采集: 'Day',
};

function fillForm(detail: any) {
  const device = detail?.raw ?? {};
  rawDevice.value = device;
  dynamicValues.value = detail?.values ?? [];
  const ratioValue = (detail?.values ?? []).find(
    (item: any) => item?.title === '变比',
  );

  form.type = device.title || '计量表';
  form.name = device.name ?? '';
  form.sn = device.sn ?? '';
  form.station = device.powerStationName ?? '';
  form.model = device.modelname ?? '';
  form.area = device.area ?? '';
  form.meterType =
    device.gaugetablecategory === 'GenerateElectricity'
      ? '发电电表'
      : (device.gaugetablecategory ?? '发电电表');
  form.frequency = ACQUISITION_LABEL[device.acquisitionfrequency] ?? '按天采集';
  form.communicate = Number(device.iscommunication) === 1 ? '是' : '否';
  form.usageStatus = device.usagestatus === 'InUse' ? '使用中' : '已弃用';
  form.status = ALARM_LABEL[device.alarmstate] ?? '在线';
  form.ratio = ratioValue
    ? String(ratioValue.changevalue ?? ratioValue.value ?? '')
    : '';
}

async function loadDetail() {
  if (!isEdit) return;
  loading.value = true;
  try {
    const detail = await fetchDeviceDetail(String(route.params.id));
    if (detail) {
      fillForm(detail);
    } else {
      message.warning('未获取到设备详情');
    }
  } finally {
    loading.value = false;
  }
}

onMounted(loadDetail);

function generateSn() {
  form.sn = `2523${String(Date.now()).slice(-8)}`;
  message.success('SN号生成成功');
}

function handleReset() {
  if (rawDevice.value) {
    fillForm({ raw: rawDevice.value, values: dynamicValues.value });
    return;
  }
  formRef.value?.resetFields();
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    message.warning('请填写完整必填项');
    return;
  }

  if (!isEdit && !form.station) {
    message.warning('请先在电站设备页选择电站后新建设备');
    return;
  }

  saving.value = true;
  try {
    const raw = rawDevice.value ?? {};
    const payload: Record<string, any> = {
      ...raw,
      acquisitionfrequency: ACQUISITION_VALUE[form.frequency] ?? 'Day',
      alarmstate: ALARM_VALUE[form.status] ?? 'Normal',
      area: form.area,
      gaugetablecategory:
        form.meterType === '发电电表' ? 'GenerateElectricity' : form.meterType,
      iscommunication: form.communicate === '是' ? 1 : 0,
      modelname: form.model,
      name: form.name,
      sn: form.sn,
      title: form.type,
      usagestatus: form.usageStatus === '使用中' ? 'InUse' : 'Discard',
    };

    if (isEdit) {
      await updateDevice(payload);
    } else {
      await createDevice(payload);
    }

    // 变比等动态属性单独提交：新增用 add/value，编辑用 update/value
    const ratioValue = form.ratio.trim();
    const ratioField = dynamicValues.value.find(
      (item: any) => item?.title === '变比',
    );
    if (ratioValue && ratioField?.fieldId) {
      const { deviceManagementAddValue, deviceManagementUpdateValue } =
        await import('#/api/charging');
      const valuePayload = {
        ...(isEdit
          ? { id: ratioField.id, objectId: ratioField.objectId }
          : {}),
        changevalue: ratioValue,
        fieldId: ratioField.fieldId,
        title: '变比',
        value: ratioValue,
      };
      if (isEdit) {
        await deviceManagementUpdateValue(valuePayload);
      } else {
        await deviceManagementAddValue(valuePayload);
      }
    }

    message.success(isEdit ? '设备信息修改成功' : '设备新建成功');
    router.push('/PowerStation/device');
  } finally {
    saving.value = false;
  }
}

function handleBack() {
  router.push('/PowerStation/device');
}
</script>

<template>
  <Page content-class="!p-4" title="设备信息">
    <Spin :spinning="loading || saving">
      <Card :bordered="false" class="rounded-xl shadow-sm" title="基本信息">
        <Form
          ref="formRef"
          :label-col="{ span: 24 }"
          :model="form"
          :wrapper-col="{ span: 24 }"
          layout="vertical"
        >
          <Row :gutter="[36, 0]">
            <Col :md="12" :span="24" :xl="6">
              <Form.Item
                label="设备类型"
                name="type"
                :rules="[{ message: '请选择设备类型', required: true }]"
              >
                <Select v-model:value="form.type" :options="typeOptions" />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item
                label="设备名称"
                name="name"
                :rules="[{ message: '请输入设备名称', required: true }]"
              >
                <Input v-model:value="form.name" allow-clear placeholder="请输入" />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="所属电站" name="station">
                <Input v-model:value="form.station" disabled placeholder="-" />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item
                label="设备SN号"
                name="sn"
                :rules="[{ message: '请输入设备SN号', required: true }]"
              >
                <div class="flex gap-2">
                  <Input
                    v-model:value="form.sn"
                    allow-clear
                    class="flex-1"
                    placeholder="请输入"
                  />
                  <Button @click="generateSn">生成SN号</Button>
                </div>
              </Form.Item>
            </Col>

            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="设备型号" name="model">
                <Select
                  v-model:value="form.model"
                  :options="modelOptions"
                  allow-clear
                  placeholder="请选择"
                />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="所属区域" name="area">
                <Input v-model:value="form.area" allow-clear placeholder="请输入" />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="计量表类型" name="meterType">
                <Select
                  v-model:value="form.meterType"
                  :options="[
                    { label: '发电电表', value: '发电电表' },
                    { label: '上网电表', value: '上网电表' },
                  ]"
                  placeholder="请选择"
                />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="数据采集频率" name="frequency">
                <Select
                  v-model:value="form.frequency"
                  :options="[
                    { label: '按天采集', value: '按天采集' },
                    { label: '按小时采集', value: '按小时采集' },
                  ]"
                />
              </Form.Item>
            </Col>

            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="设备是否通讯" name="communicate">
                <Radio.Group v-model:value="form.communicate">
                  <Radio value="否">否</Radio>
                  <Radio value="是">是</Radio>
                </Radio.Group>
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="使用状态" name="usageStatus">
                <Radio.Group v-model:value="form.usageStatus">
                  <Radio value="使用中">使用中</Radio>
                  <Radio value="已弃用">已弃用</Radio>
                </Radio.Group>
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item label="状态" name="status">
                <Select
                  v-model:value="form.status"
                  :options="[
                    { label: '在线', value: '在线' },
                    { label: '离线', value: '离线' },
                    { label: '告警', value: '告警' },
                  ]"
                  placeholder="请选择"
                />
              </Form.Item>
            </Col>
            <Col :md="12" :span="24" :xl="6">
              <Form.Item
                label="变比"
                name="ratio"
                :rules="[{ message: '请输入变比', required: true }]"
              >
                <Input v-model:value="form.ratio" allow-clear placeholder="请输入" />
              </Form.Item>
            </Col>
          </Row>

          <div class="mt-4 flex items-center justify-end gap-3">
            <Button @click="handleBack">返回</Button>
            <Button @click="handleReset">重置</Button>
            <Button type="primary" :loading="saving" @click="handleSubmit">
              提交
            </Button>
          </div>
        </Form>
      </Card>
    </Spin>
  </Page>
</template>
