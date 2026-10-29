<script lang="ts" setup>

import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { PowerStation, StationType } from './seed';

import { computed, nextTick, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Cascader,
  Col,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Pagination,
  Radio,
  Row,
  Select,
  Spin,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import StationTile from './station-tile.vue';
import {
  createStation,
  deleteStation,
  queryPowerStations,
  syncStationDevices,
  updateStation,
} from './api';
import {
  GENERATION_MODE_OPTIONS,
  PAGE_SIZE,
  REGION_OPTIONS,
  STATION_CATEGORY_OPTIONS,
  STATION_TYPE_OPTIONS,
  VOLTAGE_OPTIONS,
} from './seed';

defineOptions({ name: 'PowerStationList' });

/** 当前登录账号所属能源公司，编辑电站时以只读方式展示 */
const ENERGY_COMPANY = '山西广粤新能源有限公司';

const loading = ref(false);
const saving = ref(false);
const stations = ref<PowerStation[]>([]);
const keyword = ref('');
const searchForm = reactive({ name: '' });
const pagination = reactive({
  current: 1,
  pageSize: PAGE_SIZE,
  total: 0,
});
const pageSizeOptions = ['9', '18', '27'];

const toOptions = (values: readonly string[]) =>
  values.map((value) => ({ label: value, value }));

const generationModeOptions = toOptions(GENERATION_MODE_OPTIONS);
const stationCategoryOptions = toOptions(STATION_CATEGORY_OPTIONS);
const voltageOptions = toOptions(VOLTAGE_OPTIONS);

interface StationFormModel {
  address: string;
  builddate: any;
  category: string | undefined;
  chargeperson: string;
  generationMode: string | undefined;
  installcapacity: any;
  investmentTotal: any;
  latitude: any;
  longitude: any;
  name: string;
  phone: string;
  region: string[];
  stationType: '' | StationType;
  voltage: string | undefined;
}

function emptyForm(): StationFormModel {
  return {
    address: '',
    builddate: null,
    category: undefined,
    chargeperson: '',
    generationMode: undefined,
    installcapacity: null,
    investmentTotal: null,
    latitude: null,
    longitude: null,
    name: '',
    phone: '',
    region: [],
    stationType: '',
    voltage: undefined,
  };
}

const formRef = ref<FormInstance>();
const formOpen = ref(false);
const form = reactive<StationFormModel>(emptyForm());
const editingStation = ref<null | PowerStation>(null);
const detailOpen = ref(false);
const detailStation = ref<null | PowerStation>(null);

const modalTitle = computed(() =>
  editingStation.value ? '编辑电站' : '新建电站',
);

const rules: Record<string, Rule[]> = {
  name: [{ message: '请输入电站名称', required: true, trigger: 'blur' }],
  phone: [
    { message: '请输入手机号码', required: true, trigger: 'blur' },
    {
      message: '请输入正确的手机号码',
      pattern: /^1[3-9]\d{9}$/,
      trigger: 'blur',
    },
  ],
};

const detailRegion = computed(
  () => detailStation.value?.region.split('/').join(' / ') || '-',
);

async function fetchData() {
  loading.value = true;
  try {
    const result = await queryPowerStations({
      current: pagination.current,
      name: keyword.value,
      pageSize: pagination.pageSize,
    });
    stations.value = result.items;
    pagination.total = result.total;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  keyword.value = searchForm.name.trim();
  pagination.current = 1;
  fetchData();
}

function handleReset() {
  searchForm.name = '';
  keyword.value = '';
  pagination.current = 1;
  fetchData();
}

function handlePageChange(page: number, size: number) {
  if (size !== pagination.pageSize) {
    pagination.pageSize = size;
    pagination.current = 1;
  } else {
    pagination.current = page;
  }
  fetchData();
}

function openCreate() {
  editingStation.value = null;
  Object.assign(form, emptyForm());
  formOpen.value = true;
  nextTick(() => formRef.value?.clearValidate());
}

function openEdit(station: PowerStation) {
  editingStation.value = station;
  Object.assign(form, {
    address: station.address,
    builddate: station.builddate ? dayjs(station.builddate) : null,
    category: station.category || undefined,
    chargeperson: station.chargeperson,
    generationMode: station.generationMode || undefined,
    installcapacity: station.installcapacity,
    investmentTotal: station.investmentTotal,
    latitude: station.latitude,
    longitude: station.longitude,
    name: station.name,
    phone: station.phone,
    region: station.region
      ? station.region.split('/')
      : [],
    stationType: station.stationType,
    voltage: station.voltage || undefined,
  });
  formOpen.value = true;
  nextTick(() => formRef.value?.clearValidate());
}

function openDetail(station: PowerStation) {
  detailStation.value = station;
  detailOpen.value = true;
}

function resetForm() {
  Object.assign(form, emptyForm());
  formRef.value?.clearValidate();
}

async function handleSave() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  saving.value = true;
  try {
    const values = {
      address: form.address.trim(),
      builddate: form.builddate ? form.builddate.format('YYYY-MM-DD') : '',
      category: form.category ?? '',
      chargeperson: form.chargeperson.trim(),
      generationMode: form.generationMode ?? '',
      installcapacity: Number(form.installcapacity ?? 0),
      investmentTotal: Number(form.investmentTotal ?? 0),
      latitude: form.latitude,
      longitude: form.longitude,
      name: form.name.trim(),
      phone: form.phone.trim(),
      region: form.region.length > 0 ? form.region.join('/') : '',
      stationType: form.stationType,
      voltage: form.voltage ?? '',
    };

    if (editingStation.value) {
      await updateStation(editingStation.value.id, {
        ...values,
        uuid: editingStation.value.uuid,
      } as any);
      message.success('修改电站成功');
    } else {
      await createStation(values as any);
      searchForm.name = '';
      keyword.value = '';
      pagination.current = 1;
      message.success('新建电站成功');
    }

    formOpen.value = false;
    await fetchData();
  } finally {
    saving.value = false;
  }
}

async function handleSync(station: PowerStation) {
  try {
    await syncStationDevices(station);
    message.success(`已同步【${station.name}】设备名称与SN号`);
  } catch {
    message.error(`同步【${station.name}】失败`);
  }
}

async function handleDelete(station: PowerStation) {
  try {
    await deleteStation(station.id);
    if (stations.value.length === 1 && pagination.current > 1) {
      pagination.current -= 1;
    }
    message.success('删除成功');
    await fetchData();
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

onMounted(fetchData);
</script>

<template>
  <Page content-class="!p-4" title="电站列表">
    <template #extra>
      <Button type="primary" @click="openCreate">新建电站</Button>
    </template>

    <div class="mb-4">
      <Card
        :bordered="false"
        class="filter-card rounded-xl shadow-sm"
        :body-style="{ padding: '16px 20px' }"
      >
        <Form
          :model="searchForm"
          class="filter-form"
          layout="inline"
          @finish="handleSearch"
        >
          <Form.Item class="filter-item" label="电站名称">
            <Input
              v-model:value="searchForm.name"
              allow-clear
              class="filter-input"
              placeholder="请输入"
              @press-enter="handleSearch"
            />
          </Form.Item>
          <div class="filter-actions ml-auto flex items-center gap-2">
            <Button @click="handleReset">重置</Button>
            <Button html-type="submit" type="primary">查询</Button>
          </div>
        </Form>
      </Card>
    </div>

    <Spin :spinning="loading">
      <div v-if="stations.length > 0" class="min-h-[220px]">
        <Row :gutter="[16, 16]">
          <Col
            v-for="station in stations"
            :key="station.id"
            :md="12"
            :sm="24"
            :xl="8"
            :xs="24"
          >
            <StationTile
              :station="station"
              @delete="handleDelete"
              @edit="openEdit"
              @sync="handleSync"
              @view="openDetail"
            />
          </Col>
        </Row>
      </div>
      <div v-else class="flex min-h-[240px] items-center justify-center">
        <Empty
          :description="
            keyword ? `未找到与“${keyword}”相关的电站` : '暂无电站数据'
          "
        />
      </div>
    </Spin>

    <div class="mt-4 flex flex-wrap items-center justify-end">
      <Pagination
        :current="pagination.current"
        :page-size="pagination.pageSize"
        :page-size-options="pageSizeOptions"
        :show-size-changer="true"
        :show-total="
          (total: number, range: number[]) =>
            `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`
        "
        :total="pagination.total"
        @change="handlePageChange"
      />
    </div>

    <Modal
      v-model:open="formOpen"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      :confirm-loading="saving"
      :title="modalTitle"
      :width="720"
      destroy-on-close
      wrap-class-name="station-modal"
    >
      <div class="station-section-title">基本信息</div>
      <Form
        ref="formRef"
        :label-col="{ style: { width: '104px' } }"
        :model="form"
        :rules="rules"
        :wrapper-col="{ style: { flex: 1 } }"
        class="station-form pt-1"
      >
        <Form.Item v-if="editingStation" label="能源公司">
          <Input :value="ENERGY_COMPANY" disabled />
        </Form.Item>
        <Form.Item label="电站名称" name="name">
          <Input v-model:value="form.name" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="电站类型" name="stationType">
          <Radio.Group v-model:value="form.stationType">
            <Radio
              v-for="item in STATION_TYPE_OPTIONS"
              :key="item"
              :value="item"
            >
              {{ item }}
            </Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item label="所在地区" name="region">
          <Cascader
            v-model:value="form.region"
            :options="REGION_OPTIONS"
            allow-clear
            class="w-full"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="负责人" name="chargeperson">
          <Input v-model:value="form.chargeperson" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="手机号码" name="phone">
          <Input
            v-model:value="form.phone"
            :maxlength="11"
            placeholder="请输入"
          />
        </Form.Item>
        <Form.Item label="装机容量" name="installcapacity">
          <InputNumber
            v-model:value="form.installcapacity"
            :min="0"
            addon-after="kwp"
            class="w-full"
            placeholder="请输入"
          />
        </Form.Item>
        <Form.Item label="投资总额" name="investmentTotal">
          <InputNumber
            v-model:value="form.investmentTotal"
            :min="0"
            addon-after="元"
            class="w-full"
            placeholder="请输入"
          />
        </Form.Item>
        <Form.Item label="建站时间" name="builddate">
          <DatePicker
            v-model:value="form.builddate"
            class="w-full"
            placeholder="请选择日期"
          />
        </Form.Item>
        <Form.Item label="发电模式" name="generationMode">
          <Select
            v-model:value="form.generationMode"
            :options="generationModeOptions"
            allow-clear
            class="w-full"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="电站类别" name="category">
          <Select
            v-model:value="form.category"
            :options="stationCategoryOptions"
            allow-clear
            class="w-full"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="并网点电压" name="voltage">
          <Select
            v-model:value="form.voltage"
            :options="voltageOptions"
            allow-clear
            class="w-full"
            placeholder="请选择"
          />
        </Form.Item>
        <Form.Item label="详细地址" name="address">
          <Input v-model:value="form.address" placeholder="请输入" />
        </Form.Item>
        <Form.Item label="经度" name="longitude">
          <InputNumber
            v-model:value="form.longitude"
            :precision="6"
            :step="0.000001"
            class="w-full"
            placeholder="请输入"
          />
        </Form.Item>
        <Form.Item label="纬度" name="latitude">
          <InputNumber
            v-model:value="form.latitude"
            :precision="6"
            :step="0.000001"
            class="w-full"
            placeholder="请输入"
          />
        </Form.Item>
      </Form>

      <template #footer>
        <div class="flex items-center justify-between">
          <Button v-if="!editingStation" @click="resetForm">重置</Button>
          <span v-else></span>
          <div class="flex items-center gap-2">
            <Button @click="formOpen = false">取消</Button>
            <Button :loading="saving" type="primary" @click="handleSave">
              提交
            </Button>
          </div>
        </div>
      </template>
    </Modal>

    <Modal
      v-model:open="detailOpen"
      :footer="null"
      :title="detailStation?.name ?? '电站信息'"
      :width="720"
      wrap-class-name="station-modal"
    >
      <div class="station-section-title">基本信息</div>
      <Descriptions
        v-if="detailStation"
        :column="{ md: 2, xs: 1 }"
        bordered
        size="small"
      >
        <Descriptions.Item label="能源公司" :span="2">
          {{ ENERGY_COMPANY }}
        </Descriptions.Item>
        <Descriptions.Item label="电站编号">
          {{ detailStation.siteno }}
        </Descriptions.Item>
        <Descriptions.Item label="电站类型">
          {{ detailStation.stationType || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="所在地区" :span="2">
          {{ detailRegion }}
        </Descriptions.Item>
        <Descriptions.Item label="负责人">
          {{ detailStation.chargeperson || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="手机号码">
          {{ detailStation.phone || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="装机容量">
          {{ detailStation.installcapacity }} kWp
        </Descriptions.Item>
        <Descriptions.Item label="投资总额">
          {{ detailStation.investmentTotal }} 元
        </Descriptions.Item>
        <Descriptions.Item label="建站时间">
          {{ detailStation.builddate || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="发电模式">
          {{ detailStation.generationMode || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="电站类别">
          {{ detailStation.category || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="并网点电压">
          {{ detailStation.voltage || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="详细地址" :span="2">
          {{ detailStation.address || '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="经度">
          {{ detailStation.longitude ?? '-' }}
        </Descriptions.Item>
        <Descriptions.Item label="纬度">
          {{ detailStation.latitude ?? '-' }}
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  </Page>
</template>

<style scoped>
.filter-form :deep(.ant-form-item) {
  margin-inline-end: 16px;
}

.filter-form :deep(.ant-form-item-label > label) {
  color: hsl(var(--foreground));
}

.filter-input {
  width: 320px;
}

.station-section-title {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 600;
  color: hsl(var(--foreground));
}

:global(.station-modal .ant-modal) {
  max-width: calc(100vw - 24px);
}

:global(.station-modal .ant-input-number) {
  width: 100%;
}

@media (max-width: 640px) {
  .filter-form {
    display: flex;
    flex-wrap: wrap;
    row-gap: 12px;
  }

  .filter-form :deep(.ant-form-item) {
    flex: 1 1 100%;
    margin-inline-end: 0;
  }

  .filter-form :deep(.ant-form-item-label) {
    flex: 0 0 100%;
    max-width: 100%;
    padding-bottom: 4px;
    text-align: left;
  }

  .filter-form :deep(.ant-form-item-control) {
    flex: 1 1 100%;
    max-width: 100%;
  }

  .filter-input {
    width: 100%;
  }

  .filter-actions {
    width: 100%;
    margin-left: 0;
    justify-content: flex-end;
  }
}

@media (max-width: 576px) {
  :global(.station-modal .ant-form-item-row) {
    display: block;
  }

  :global(.station-modal .ant-form-item-label) {
    padding-bottom: 4px;
    text-align: left;
  }

  :global(.station-modal .ant-form-item-control) {
    max-width: 100%;
  }
}
</style>
