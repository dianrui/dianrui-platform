<script lang="ts" setup>
/**
 * 获取设备（获取逆变器）
 *
 * 按源站 /PowerStation/huawei/device 克隆的三步向导：
 *   1. 选择电站（华为云 getAllStation，前端分页）
 *   2. 获取逆变器（getHuaWeiDevice，按电站编号批量拉取）
 *   3. 生成逆变器（addDevices + add/value 写入额定输出功率）
 * 完成后关闭当前页签并回到设备列表。
 */
import type { TableColumnsType } from 'ant-design-vue';

import type { HuaweiApi } from '#/api/oam/powerstation/huawei';

import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';

import { Alert, Button, Card, message, Result, Steps, Table } from 'ant-design-vue';

import {
  addHuaweiDeviceValues,
  addHuaweiDevices,
  getAllHuaweiStations,
  getHuaweiInverters,
} from '#/api/oam/powerstation/huawei';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationHuaweiDevice' });

const HM = 'powerstation.huawei';

/** 额定输出功率动态字段 ID，与源站一致 */
const RATED_POWER_FIELD_ID = '217298682020626946';

const router = useRouter();
const route = useRoute();
const { closeTabByKey } = useTabs();

/** 当前步骤：0 选择电站 / 1 获取逆变器 / 2 生成逆变器 */
const current = ref(0);
const loading = ref(false);

const stations = ref<HuaweiApi.HuaweiStationRow[]>([]);
const stationKeys = ref<string[]>([]);
const inverters = ref<HuaweiApi.HuaweiInverterRow[]>([]);
const inverterKeys = ref<string[]>([]);

const steps = computed(() => [
  { title: $t(`${HM}.steps.selectStation`) },
  { title: $t(`${HM}.steps.getInverter`) },
  { title: $t(`${HM}.steps.createInverter`) },
]);

/** 逆变器行只带电站编号，需要回查电站名称 */
function stationName(siteno: string) {
  return stations.value.find((item) => item.siteno === siteno)?.name ?? '-';
}

function showTotal(total: number, range: number[]) {
  return `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`;
}

const pagination = {
  defaultPageSize: 10,
  pageSizeOptions: ['10', '20', '50', '100'],
  showSizeChanger: true,
  showTotal,
};

const stationColumns: TableColumnsType = [
  {
    dataIndex: 'siteno',
    ellipsis: true,
    key: 'siteno',
    title: $t(`${HM}.columns.siteno`),
    width: 210,
  },
  {
    dataIndex: 'name',
    key: 'name',
    title: $t(`${HM}.columns.stationName`),
    width: 240,
  },
  {
    dataIndex: 'installcapacity',
    key: 'installcapacity',
    title: $t(`${HM}.columns.capacity`),
    width: 160,
  },
  {
    dataIndex: 'address',
    ellipsis: true,
    key: 'address',
    title: $t(`${HM}.columns.address`),
    width: 360,
  },
  {
    customRender: ({ record }: any) => record.chargeperson || '-',
    dataIndex: 'chargeperson',
    key: 'chargeperson',
    title: $t(`${HM}.columns.chargeperson`),
    width: 110,
  },
  {
    customRender: ({ record }: any) => record.phone || '-',
    dataIndex: 'phone',
    key: 'phone',
    title: $t(`${HM}.columns.phone`),
    width: 150,
  },
];

const inverterColumns: TableColumnsType = [
  {
    customRender: ({ record }: any) => stationName(record.stationCode),
    dataIndex: 'stationCode',
    key: 'stationCode',
    title: $t(`${HM}.columns.station`),
    width: 260,
  },
  {
    dataIndex: 'devName',
    ellipsis: true,
    key: 'devName',
    title: $t(`${HM}.columns.deviceName`),
    width: 240,
  },
  {
    dataIndex: 'id',
    ellipsis: true,
    key: 'id',
    title: $t(`${HM}.columns.esn`),
    width: 220,
  },
  {
    dataIndex: 'ratedOutputPower',
    key: 'ratedOutputPower',
    title: $t(`${HM}.columns.ratedPower`),
    width: 190,
  },
];

const stationSelection = computed(() => ({
  onChange: (keys: Array<number | string>) => {
    stationKeys.value = keys.map(String);
  },
  selectedRowKeys: stationKeys.value,
}));

const inverterSelection = computed(() => ({
  onChange: (keys: Array<number | string>) => {
    inverterKeys.value = keys.map(String);
  },
  selectedRowKeys: inverterKeys.value,
}));

const selectedInverters = computed(() =>
  inverters.value.filter((item) => inverterKeys.value.includes(item.id)),
);

/* -------------------------------- 数据加载 -------------------------------- */

async function loadStations() {
  loading.value = true;
  try {
    const result = await getAllHuaweiStations();
    stations.value = result?.data ?? [];
  } catch {
    stations.value = [];
  } finally {
    loading.value = false;
  }
}

/** 第一步 → 第二步：按选中的电站批量获取逆变器 */
async function handleFetchInverters() {
  if (stationKeys.value.length === 0) {
    message.info($t(`${HM}.tips.selectStation`));
    return;
  }

  loading.value = true;
  try {
    const result = await getHuaweiInverters({
      current: 1,
      pageSize: 999,
      stationCode: stationKeys.value.join(','),
    });
    if (result?.code === 200) {
      inverters.value = result.data ?? [];
      inverterKeys.value = [];
      current.value = 1;
    }
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    loading.value = false;
  }
}

/** 第二步 → 第三步：生成设备并回写额定输出功率 */
async function handleCreateInverters() {
  const selected = selectedInverters.value;
  if (selected.length === 0) {
    message.info($t(`${HM}.tips.selectInverter`));
    return;
  }

  loading.value = true;
  try {
    const payload = selected.map((item) => ({
      esncode: item.esnCode,
      latitude: item.latitude,
      longitude: item.longitude,
      name: item.devName,
      powerstationuuid: stations.value.find(
        (station) => station.siteno === item.stationCode,
      )?.uuid,
      sn: item.id,
    }));

    const result = await addHuaweiDevices(payload);
    if (result?.code === 200 && result?.data) {
      const values = selected.map((item) => ({
        dynamicobjectid: result.data[item.id],
        fieldId: RATED_POWER_FIELD_ID,
        value: item.ratedOutputPower,
      }));
      const valueResult = await addHuaweiDeviceValues(values);
      if (valueResult?.code === 200) {
        current.value = 2;
      }
    }
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    loading.value = false;
  }
}

/** 完成：回到设备列表并关闭当前页签 */
async function handleFinish() {
  const currentPath = route.path;
  await router.push('/PowerStation/device');
  await closeTabByKey(currentPath);
}

onMounted(loadStations);
</script>

<template>
  <Page
    :title="$t('menu.PowerStation.PowerStationHuaweiDevice')"
    content-class="!p-4 xl:!p-5"
  >
    <div class="wizard-page">
      <Card
        :bordered="false"
        class="wizard-steps-card rounded-md shadow-sm"
      >
        <Steps :current="current" :items="steps" />
      </Card>

      <Card
        v-show="current === 0"
        :bordered="false"
        class="wizard-content-card rounded-md shadow-sm"
      >
        <Alert
          class="wizard-alert"
          :message="$t(`${HM}.tips.selectStation`)"
          type="warning"
        />

        <div v-if="stationKeys.length > 0" class="wizard-selection">
          <span class="text-muted-foreground">
            {{ $t(`${HM}.tips.selected`, { number: stationKeys.length }) }}
          </span>
          <Button size="small" type="link" @click="stationKeys = []">
            {{ $t(`${HM}.cancelSelection`) }}
          </Button>
        </div>

        <Table
          :columns="stationColumns"
          :data-source="stations"
          :loading="loading"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="pagination"
          :row-selection="stationSelection"
          :scroll="{ x: 1230 }"
          row-key="siteno"
          size="middle"
        />
      </Card>

      <Card
        v-show="current === 1"
        :bordered="false"
        class="wizard-content-card rounded-md shadow-sm"
      >
        <Alert
          class="wizard-alert"
          :description="$t(`${HM}.tips.selectInverter`)"
          :message="
            $t(`${HM}.tips.fetchedCount`, { number: inverters.length })
          "
          type="warning"
        />

        <div v-if="inverterKeys.length > 0" class="wizard-selection">
          <span class="text-muted-foreground">
            {{ $t(`${HM}.tips.selected`, { number: inverterKeys.length }) }}
          </span>
          <Button size="small" type="link" @click="inverterKeys = []">
            {{ $t(`${HM}.cancelSelection`) }}
          </Button>
        </div>

        <Table
          :columns="inverterColumns"
          :data-source="inverters"
          :loading="loading"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="pagination"
          :row-selection="inverterSelection"
          :scroll="{ x: 910 }"
          row-key="id"
          size="middle"
        />
      </Card>

      <Card
        v-show="current === 2"
        :bordered="false"
        class="wizard-content-card rounded-md shadow-sm"
      >
        <Result
          status="success"
          :title="
            $t(`${HM}.tips.createdCount`, {
              number: inverterKeys.length,
            })
          "
        />

        <Table
          :columns="inverterColumns"
          :data-source="selectedInverters"
          :locale="{ emptyText: '暂无数据' }"
          :pagination="pagination"
          :scroll="{ x: 910 }"
          row-key="id"
          size="middle"
        />
      </Card>
    </div>

    <div class="wizard-footer">
      <Button v-if="current > 0" @click="current -= 1">
        {{ $t(`${HM}.prev`) }}
      </Button>
      <Button
        v-if="current === 0"
        :loading="loading"
        type="primary"
        @click="handleFetchInverters"
      >
        {{ $t(`${HM}.steps.getInverter`) }}
      </Button>
      <Button
        v-else-if="current === 1"
        :loading="loading"
        type="primary"
        @click="handleCreateInverters"
      >
        {{ $t(`${HM}.steps.createInverter`) }}
      </Button>
      <Button v-else type="primary" @click="handleFinish">
        {{ $t(`${HM}.finish`) }}
      </Button>
    </div>
  </Page>
</template>

<style scoped>
.wizard-page {
  min-width: 0;
  /* 固定操作栏 + 布局页脚，避免最后一行被遮挡 */
  padding-bottom: 128px;
}

.wizard-steps-card {
  margin-bottom: 0;
}

.wizard-steps-card :deep(.ant-card-body) {
  padding: 36px 44px;
}

.wizard-content-card {
  margin-top: 0;
  background: hsl(var(--card));
}

.wizard-content-card :deep(.ant-card-body) {
  padding: 16px 24px;
}

.wizard-alert {
  margin: 20px;
}

.wizard-selection {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  margin-bottom: 8px;
  font-size: 14px;
  background: hsl(var(--muted));
  border-radius: 6px;
}

.wizard-content-card :deep(.ant-table) {
  font-size: 14px;
}

.wizard-content-card :deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
  font-weight: 600;
  background: #d7e8ff;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
}

.wizard-content-card :deep(.ant-table-thead > tr > th::before) {
  display: none;
}

.wizard-content-card :deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
  color: rgb(0 0 0 / 88%);
}

.wizard-content-card :deep(.ant-pagination) {
  margin-bottom: 0;
}

.wizard-footer {
  position: fixed;
  right: 0;
  /* 布局底部有 40px 版权栏，操作栏贴在其上方，避免遮挡与点击穿透 */
  bottom: 40px;
  left: 0;
  z-index: 100;
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  padding: 15px 40px;
  background: hsl(var(--background));
  border-top: 1px solid #f1f1f1;
}

@media (max-width: 768px) {
  .wizard-steps-card :deep(.ant-card-body) {
    padding: 20px;
  }

  .wizard-content-card :deep(.ant-card-body) {
    padding: 12px;
  }

  .wizard-alert {
    margin: 12px 0;
  }

  .wizard-footer {
    bottom: 0;
    z-index: 300;
    padding: 12px 16px;
  }

  .wizard-page {
    padding-bottom: 100px;
  }
}
</style>
