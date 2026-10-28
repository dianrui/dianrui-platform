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
  meterType: savedDevice.meterType ?? '发电电表',
  ratio: savedDevice.ratio ?? '',
  frequency: '按天采集',
  communicate: '否',
  usageStatus: savedDevice.usageStatus ?? '使用中',
  status: savedDevice.status ?? '在线',
});

const typeOptions = ['计量表', '逆变器', '环境监测仪'].map((value) => ({
  label: value,
  value,
}));

const modelOptions = deviceModels.map((value) => ({ label: value, value }));

function generateSn() {
  form.sn = `2523${String(Date.now()).slice(-8)}`;
  message.success('SN号生成成功');
}

function handleReset() {
  formRef.value?.resetFields();
}

function handleSubmit() {
  formRef.value
    ?.validate()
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
          <Button type="primary" @click="handleSubmit">提交</Button>
        </div>
      </Form>
    </Card>
  </Page>
</template>

