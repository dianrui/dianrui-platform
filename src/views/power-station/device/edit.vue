<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';

import { reactive, ref } from 'vue';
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
} from 'ant-design-vue';

import { deviceModels, stationOptions } from '../mock/common';
import { deviceRows } from '../mock/devices';

defineOptions({ name: 'PowerStationDeviceEdit' });

const route = useRoute();
const router = useRouter();
const formRef = ref<FormInstance>();
const paramFormRef = ref<FormInstance>();

const isEdit = String(route.params.id ?? '0') !== '0';
const savedDevice = (deviceRows.find(
  (item) => item.id === Number(route.params.id),
) ?? {}) as Record<string, any>;

const editStationOptions = [
  {
    label: '山西和利科技印务有限责任公司',
    value: '山西和利科技印务有限责任公司',
  },
  ...stationOptions.filter(
    (item) => item.value !== '山西和利科技印务有限责任公司',
  ),
];

const form = reactive({
  type: savedDevice.type ?? '计量表',
  name: savedDevice.name ?? '',
  station: savedDevice.station ?? '山西和利科技印务有限责任公司',
  sn: savedDevice.sn ?? '',
  model: savedDevice.model ?? '',
  area: savedDevice.area ?? '',
  meterType: '三相',
  generationType: '光伏',
  directCurrent: '否',
  communicate: '否',
  usageStatus: savedDevice.usageStatus ?? '使用中',
  status: savedDevice.status ?? '在线',
});

const typeOptions = ['计量表', '逆变器', '环境监测仪'].map((value) => ({
  label: value,
  value,
}));

const modelOptions = deviceModels.map((value) => ({ label: value, value }));

const paramForm = reactive({
  altitude: '',
  batteryCapacity: '',
  dimensions: '',
  frequency: '',
  manufacturer: '',
  maxApparentPower: '',
  maxEfficiency: '',
  maxInputPower: '',
  maxOutputCurrent: '',
  maxOutputPower: '',
  mpptCount: '',
  mpptEfficiency: '',
  mpptShortCircuitCurrent: '',
  mpptStringsPerInput: '',
  protectionLevel: '',
  ratedInputVoltage: '',
  ratedOutputCurrent: '',
  ratedOutputPower: '',
  ratedOutputVoltage: '',
  weight: '',
});

const paramRules: Record<string, any> = {
  ratedOutputPower: [
    { message: '请输入额定输出功率', required: true, trigger: 'blur' },
  ],
};

function generateSn() {
  form.sn = `2523${String(Date.now()).slice(-8)}`;
  message.success('SN号生成成功');
}

function handleReset() {
  formRef.value?.resetFields();
  paramFormRef.value?.resetFields();
}

function handleSubmit() {
  Promise.all([formRef.value?.validate(), paramFormRef.value?.validate()])
    .then(() => {
      message.success(isEdit ? '设备信息修改成功' : '设备新建成功');
      router.push('/PowerStation/device');
    })
    .catch(() => {
      message.warning('请填写完整必填项');
    });
}

function handleBack() {
  router.push('/PowerStation/device');
}
</script>

<template>
  <Page title="设备信息" content-class="!p-4">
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
              <Select
                v-model:value="form.station"
                :options="editStationOptions"
                disabled
                show-search
              />
            </Form.Item>
          </Col>
          <Col :md="12" :span="24" :xl="6">
            <Form.Item
              label="设备SN号"
              name="sn"
              :rules="[{ message: '请输入设备SN号', required: true }]"
            >
              <div class="flex gap-2">
                <Input v-model:value="form.sn" allow-clear class="flex-1" placeholder="请输入" />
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
            <Form.Item label="类型" name="meterType">
              <Select
                v-model:value="form.meterType"
                :options="[
                  { label: '三相', value: '三相' },
                  { label: '单相', value: '单相' },
                ]"
                placeholder="请选择"
              />
            </Form.Item>
          </Col>
          <Col :md="12" :span="24" :xl="6">
            <Form.Item label="发电类型" name="generationType">
              <Select
                v-model:value="form.generationType"
                :options="[
                  { label: '光伏', value: '光伏' },
                  { label: '风电', value: '风电' },
                ]"
              />
            </Form.Item>
          </Col>

          <Col :md="12" :span="24" :xl="6">
            <Form.Item label="设备是否直流" name="directCurrent">
              <Radio.Group v-model:value="form.directCurrent">
                <Radio value="否">否</Radio>
                <Radio value="是">是</Radio>
              </Radio.Group>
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
        </Row>
      </Form>
    </Card>

    <Card
      :bordered="false"
      class="parameter-card mt-4 rounded-xl shadow-sm"
      title="参数信息"
    >
      <Form
        ref="paramFormRef"
        :label-col="{ style: { width: '220px' } }"
        :model="paramForm"
        :rules="paramRules"
        class="parameter-form"
        layout="horizontal"
      >
        <Form.Item label="额定输入电压（V）" name="ratedInputVoltage">
          <Input v-model:value="paramForm.ratedInputVoltage" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="最大输入功率（W）" name="maxInputPower">
          <Input v-model:value="paramForm.maxInputPower" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="每路MPPT短路电流" name="mpptShortCircuitCurrent">
          <Input
            v-model:value="paramForm.mpptShortCircuitCurrent"
            placeholder="请输入"
          />
        </Form.Item>
        <Form.Item label="MPPT数量" name="mpptCount">
          <Input v-model:value="paramForm.mpptCount" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="每路MPPT输入组串数" name="mpptStringsPerInput">
          <Input
            v-model:value="paramForm.mpptStringsPerInput"
            placeholder="请输入"
          />
        </Form.Item>
        <Form.Item label="额定输出电压（V）" name="ratedOutputVoltage">
          <Input v-model:value="paramForm.ratedOutputVoltage" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="频率（Hz）" name="frequency">
          <Input v-model:value="paramForm.frequency" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="额定输出电流（A）" name="ratedOutputCurrent">
          <Input v-model:value="paramForm.ratedOutputCurrent" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="最大输出电流（A）" name="maxOutputCurrent">
          <Input v-model:value="paramForm.maxOutputCurrent" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="最大输出视在功率（VA）" name="maxApparentPower">
          <Input v-model:value="paramForm.maxApparentPower" placeholder="请输入" />
        </Form.Item>
        <Form.Item
          label="额定输出功率（W）"
          name="ratedOutputPower"
          :rules="[{ message: '请输入额定输出功率', required: true }]"
        >
          <Input v-model:value="paramForm.ratedOutputPower" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="最大输出功率（W）" name="maxOutputPower">
          <Input v-model:value="paramForm.maxOutputPower" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="最大转换效率（%）" name="maxEfficiency">
          <Input v-model:value="paramForm.maxEfficiency" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="MPPT效率（%）" name="mpptEfficiency">
          <Input v-model:value="paramForm.mpptEfficiency" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="尺寸（mm）" name="dimensions">
          <Input v-model:value="paramForm.dimensions" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="重量（kg）" name="weight">
          <Input v-model:value="paramForm.weight" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="工作海拔（m）" name="altitude">
          <Input v-model:value="paramForm.altitude" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="防护等级（IP65）" name="protectionLevel">
          <Input v-model:value="paramForm.protectionLevel" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="设备厂家" name="manufacturer">
          <Input v-model:value="paramForm.manufacturer" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="电池额定容量（kWh）" name="batteryCapacity">
          <Input v-model:value="paramForm.batteryCapacity" placeholder="请输入" />
        </Form.Item>
      </Form>
    </Card>

    <div class="mt-4 flex items-center justify-end gap-3">
      <Button @click="handleBack">返回</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleSubmit">提交</Button>
    </div>
  </Page>
</template>

<style scoped>
.parameter-form :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.parameter-form :deep(.ant-form-item-label) {
  text-align: right;
}

.parameter-form :deep(.ant-form-item-control) {
  min-width: 0;
}
</style>