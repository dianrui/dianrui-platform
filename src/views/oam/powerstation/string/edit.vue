<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Select,
  Spin,
} from 'ant-design-vue';

import dayjs from 'dayjs';

import {
  getStringDetail,
  updateStringDetail,
} from '#/api/oam/powerstation/device';

defineOptions({ name: 'PowerStationStringEdit' });

const route = useRoute();
const routeId = String(route.params.id ?? '');

const loading = ref(false);
const saving = ref(false);

const MODULE_TYPE_OPTIONS = [
  { label: '多晶', value: '多晶' },
  { label: '单晶', value: '单晶' },
  { label: '叠瓦', value: '叠瓦' },
  { label: 'P型双面', value: 'P型双面' },
  { label: 'N型双面', value: 'N型双面' },
];

const form = reactive<Record<string, any>>({
  cellQuantity: undefined,
  deviceName: '',
  fillFactor: undefined,
  gridConnectionDate: undefined,
  groupStringOrientation: undefined,
  id: '',
  id2: '',
  maxModulePower: undefined,
  maxPowerTemperatureCoefficient: undefined,
  moduleDegradationRateFromSecondYear: undefined,
  moduleDegradationRateInFirstYear: undefined,
  moduleManufacturer: undefined,
  moduleModel: undefined,
  moduleOpenCircuitVoltage: undefined,
  moduleQuantity: undefined,
  moduleShortCircuitCurrent: undefined,
  moduleType: undefined,
  nominalModuleEfficiency: undefined,
  northSouthSlope: undefined,
  openCircuitVoltageTemperatureCoefficient: undefined,
  optimalModuleOperatingCurrent: undefined,
  optimalModuleOperatingVoltage: undefined,
  pvIndex: '',
  shortCircuitCurrentTemperatureCoefficient: undefined,
  siteName: '',
  sn: '',
  stringCapacity: undefined,
});

function assignDetail(detail: DeviceApi.StringDetailItem) {
  Object.keys(form).forEach((key) => {
    if (key === 'gridConnectionDate') return;
    form[key] = (detail as any)?.[key] ?? undefined;
  });
  form.id = detail.id;
  form.id2 = detail.id2 ?? '';
  form.deviceName = detail.deviceName ?? '';
  form.siteName = detail.siteName ?? '';
  form.sn = detail.sn ?? '';
  form.pvIndex = detail.pvIndex ?? '';
  form.gridConnectionDate = detail.gridConnectionDate
    ? dayjs(detail.gridConnectionDate)
    : undefined;
}

async function loadDetail() {
  if (!routeId) return;
  loading.value = true;
  try {
    const detail = await getStringDetail(routeId);
    if (detail) {
      assignDetail(detail);
    } else {
      message.error('未找到组串详情');
    }
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  saving.value = true;
  try {
    const payload: DeviceApi.StringDetailItem = {
      ...(form as any),
      gridConnectionDate: form.gridConnectionDate
        ? dayjs(form.gridConnectionDate).format('YYYY-MM-DD')
        : null,
    };
    const response = await updateStringDetail(payload);
    if (response?.code === 200) {
      message.info(response?.data || '保存成功');
    } else {
      message.error(response?.msg || '保存失败');
    }
  } finally {
    saving.value = false;
  }
}

onMounted(loadDetail);
</script>

<template>
  <Page>
    <Card :bordered="false" class="string-edit-card" title="组串详情">
      <Spin :spinning="loading">
        <Form
          :label-col="{ style: { width: '200px' } }"
          :wrapper-col="{ style: { flex: 1 } }"
          class="string-edit-form"
          layout="horizontal"
        >
          <div class="string-edit-grid">
            <FormItem label="设备名">
              <Input :value="form.deviceName" disabled />
            </FormItem>
            <FormItem label="电站">
              <Input :value="form.siteName" disabled />
            </FormItem>
            <FormItem label="sn">
              <Input :value="form.sn" disabled />
            </FormItem>
            <FormItem label="组串">
              <Input :value="form.pvIndex" disabled />
            </FormItem>

            <FormItem label="组串容量(Wp)">
              <Input v-model:value="form.stringCapacity" />
            </FormItem>
            <FormItem label="组件最大功率(W)">
              <Input v-model:value="form.maxModulePower" />
            </FormItem>
            <FormItem label="最大电流(A)">
              <Input v-model:value="form.optimalModuleOperatingCurrent" />
            </FormItem>
            <FormItem label="最大电压(V)">
              <Input v-model:value="form.optimalModuleOperatingVoltage" />
            </FormItem>
            <FormItem label="开路电压(V)">
              <Input v-model:value="form.moduleOpenCircuitVoltage" />
            </FormItem>
            <FormItem label="短路电流(A)">
              <Input v-model:value="form.moduleShortCircuitCurrent" />
            </FormItem>
            <FormItem label="最大功率的温度系数 (%)">
              <Input v-model:value="form.maxPowerTemperatureCoefficient" />
            </FormItem>
            <FormItem label="开路电压的温度系数 (%)">
              <Input v-model:value="form.openCircuitVoltageTemperatureCoefficient" />
            </FormItem>
            <FormItem label="短路电流(Isc)的温度系数 (%)">
              <Input v-model:value="form.shortCircuitCurrentTemperatureCoefficient" />
            </FormItem>
            <FormItem label="组件类型">
              <Select
                v-model:value="form.moduleType"
                :options="MODULE_TYPE_OPTIONS"
                allow-clear
                placeholder="请选择"
              />
            </FormItem>
            <FormItem label="组件厂家">
              <Input v-model:value="form.moduleManufacturer" />
            </FormItem>
            <FormItem label="组件型号">
              <Input v-model:value="form.moduleModel" />
            </FormItem>
            <FormItem label="组件电池片数(片)">
              <Input v-model:value="form.cellQuantity" />
            </FormItem>
            <FormItem label="组件并网日期">
              <DatePicker
                v-model:value="form.gridConnectionDate"
                class="w-full"
                format="YYYY-MM-DD"
              />
            </FormItem>
            <FormItem label="组件首年衰减率(%)">
              <Input v-model:value="form.moduleDegradationRateInFirstYear" />
            </FormItem>
            <FormItem label="组件逐年衰减率(%)">
              <Input v-model:value="form.moduleDegradationRateFromSecondYear" />
            </FormItem>
            <FormItem label="填充因子(%)">
              <Input v-model:value="form.fillFactor" />
            </FormItem>
            <FormItem label="标称组件转换效率(%)">
              <Input v-model:value="form.nominalModuleEfficiency" />
            </FormItem>
            <FormItem label="组串朝向">
              <Input v-model:value="form.groupStringOrientation" />
            </FormItem>
            <FormItem label="南北坡">
              <Input v-model:value="form.northSouthSlope" />
            </FormItem>
          </div>

          <div class="string-edit-actions">
            <Button @click="loadDetail">重置</Button>
            <Button :loading="saving" type="primary" @click="handleSubmit">
              提交
            </Button>
          </div>
        </Form>
      </Spin>
    </Card>
  </Page>
</template>

<style scoped>
.string-edit-card {
  margin: 20px 40px;
}

.string-edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 48px;
}

.string-edit-grid :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.string-edit-grid :deep(.ant-form-item-label) {
  padding-right: 12px;
}

.string-edit-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  padding-top: 12px;
}

@media (max-width: 1100px) {
  .string-edit-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .string-edit-card {
    margin: 12px;
  }

  .string-edit-card :deep(.ant-form-item) {
    display: block;
    flex-direction: column;
  }

  .string-edit-card :deep(.ant-form-item-row) {
    display: block;
    width: 100%;
  }

  .string-edit-card :deep(.ant-form-item-label) {
    display: block;
    flex: none !important;
    width: 100% !important;
    max-width: 100%;
    padding: 0 0 4px;
    text-align: left;
  }

  .string-edit-card :deep(.ant-form-item-control) {
    flex: none;
    width: 100%;
  }
}
</style>
