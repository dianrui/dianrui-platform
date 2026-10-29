<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { Descriptions, DescriptionsItem } from 'ant-design-vue';

import { getRealTimeDev } from '#/api/oam/powerstation/monitor';

defineOptions({ name: 'MonitorInverterRealtime' });

const props = defineProps<{ sn: string }>();

/**
 * 直流/交流转换示意图（源站 static/DC_AC.gif，240×64）。
 * 整张图连同连接线由 GIF 自带，这里只负责尺寸。
 */
const DC_AC_IMAGE = '/sites/aofeine/assets/device-monitor/DC_AC.gif';

const dev = ref<MonitorApi.RealtimeDev | null>(null);

/** 直流路数：原站固定渲染 PV1 ~ PV20 */
const DC_CHANNELS = 20;

/**
 * 按候选字段取通道值。
 * 原站读的是 dcVoltage.u1…u30 / dcCurrent.i1…i30；
 * 部分机型只回填 pv1U / pv1I，这里做兜底。
 */
function channelValue(
  map: Record<string, number> | undefined,
  ...keys: string[]
): number {
  for (const key of keys) {
    const value = map?.[key];
    if (value !== undefined && value !== null) {
      return Number(value);
    }
  }
  return 0;
}

function num(value: unknown): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** 原站数值为 0 时不展示单位（表格里显示 0 而不是 0V） */
function withUnit(value: number, unit: string): string {
  return value ? `${value}${unit}` : '0';
}

const efficiency = computed(() =>
  num(dev.value?.transFactor?.tf ?? dev.value?.tf),
);

const efficiencyText = computed(() => `${efficiency.value}%`);

const temperatureText = computed(() => `${num(dev.value?.temp?.tcin)}°C`);

const statusText = computed(() =>
  dev.value?.status?.inverterStatus === undefined
    ? '-'
    : String(dev.value.status.inverterStatus),
);

const dcRows = computed(() =>
  Array.from({ length: DC_CHANNELS }, (_, index) => {
    const channel = index + 1;
    return {
      current: channelValue(dev.value?.dcCurrent, `i${channel}`, `pv${channel}I`),
      key: `PV${channel}`,
      label: `PV${channel}`,
      voltage: channelValue(dev.value?.dcVoltage, `u${channel}`, `pv${channel}U`),
    };
  }),
);

const acRows = computed(() => {
  const voltage = dev.value?.voltage ?? ({} as Record<string, number>);
  const current = dev.value?.current ?? ({} as Record<string, number>);
  return [
    { current: null, key: 'AB', label: 'AB', voltage: num(voltage.uab) },
    { current: null, key: 'BC', label: 'BC', voltage: num(voltage.ubc) },
    { current: null, key: 'CA', label: 'CA', voltage: num(voltage.uca) },
    { current: num(current.ia), key: 'A', label: 'A', voltage: num(voltage.ua) },
    { current: num(current.ib), key: 'B', label: 'B', voltage: num(voltage.ub) },
    { current: num(current.ic), key: 'C', label: 'C', voltage: num(voltage.uc) },
  ];
});

/** 中间栏 7 项统计，字段与单位对齐原站 */
const stats = computed(() => [
  { label: '直流总功率', value: `${num(dev.value?.dcPower?.pdc)}W` },
  { label: '总有功功率', value: `${num(dev.value?.power?.p)}W` },
  { label: '总无功功率', value: `${num(dev.value?.power?.q)}kvar` },
  { label: '输出功率因数', value: String(num(dev.value?.powerFactor?.pf)) },
  { label: '电网频率', value: `${num(dev.value?.frequency?.pgf)}Hz` },
  { label: '累计发电量', value: `${num(dev.value?.energy?.tph)}kWh` },
  { label: '当日发电量', value: `${num(dev.value?.energy?.dph)}kWh` },
]);

async function load() {
  try {
    dev.value = (await getRealTimeDev(props.sn)) ?? null;
  } catch {
    // 请求层已提示错误，这里保留上一次数据，避免界面闪空
  }
}

let timer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  load();
  // 原站 5 分钟轮询一次实时数据
  timer = setInterval(load, 300_000);
});

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer);
  }
});
</script>

<template>
  <div class="inverter-realtime">
    <Descriptions :column="{ md: 4, sm: 2, xs: 1 }" size="middle">
      <DescriptionsItem label="转换效率">{{ efficiencyText }}</DescriptionsItem>
      <DescriptionsItem label="机身温度">{{ temperatureText }}</DescriptionsItem>
      <DescriptionsItem label="设备状态">{{ statusText }}</DescriptionsItem>
    </Descriptions>

    <div class="inverter-bg">
      <div class="inverter-grid">
        <div class="inverter-table-card">
          <table class="inverter-table">
            <colgroup>
              <col style="width: 36.7%" />
              <col style="width: 31.65%" />
              <col style="width: 31.65%" />
            </colgroup>
            <thead>
              <tr>
                <th>直流</th>
                <th>电压</th>
                <th>电流</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in dcRows" :key="row.key">
                <td class="is-key">{{ row.label }}</td>
                <td>{{ withUnit(row.voltage, 'V') }}</td>
                <td>{{ withUnit(row.current, 'A') }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="inverter-center">
          <img :src="DC_AC_IMAGE" alt="直流转交流" class="inverter-center__image" />
          <div class="inverter-stats">
            <div v-for="item in stats" :key="item.label" class="inverter-stat">
              <span class="inverter-stat__label">{{ item.label }}：</span>
              <span class="inverter-stat__value">{{ item.value }}</span>
            </div>
          </div>
        </div>

        <div class="inverter-table-card">
          <table class="inverter-table">
            <colgroup>
              <col style="width: 33.4%" />
              <col style="width: 33.3%" />
              <col style="width: 33.3%" />
            </colgroup>
            <thead>
              <tr>
                <th>交流</th>
                <th>电压</th>
                <th>电流</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in acRows" :key="row.key">
                <td class="is-key">{{ row.label }}</td>
                <td>{{ withUnit(row.voltage, 'V') }}</td>
                <td>{{ row.current === null ? '-' : withUnit(row.current, 'A') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 直流表 / DC-AC 示意 / 交流表共用一张背景卡片（与计量表四张卡一致） */
.inverter-bg {
  padding: 15px;
  margin-top: 15px;
  background: #f5f5f5;
  border-radius: 10px;
}

.inverter-grid {
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
}

.inverter-table-card {
  flex: 0 1 300px;
  min-width: 200px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgb(5 5 5 / 6%);
  border-radius: 6px;
}

.inverter-table {
  width: 100%;
  font-size: 14px;
  border-collapse: collapse;
  table-layout: fixed;
}

.inverter-table th {
  height: 47px;
  padding: 12px 8px;
  font-weight: 600;
  color: rgb(0 0 0 / 88%);
  text-align: center;
  background: #d7e8ff;
  border-bottom: 1px solid #f0f0f0;
}

.inverter-table td {
  height: 47px;
  padding: 12px 8px;
  font-size: 14px;
  color: rgb(0 0 0 / 88%);
  text-align: center;
  overflow-wrap: anywhere;
  border-bottom: 1px solid #f0f0f0;
}

.inverter-table tbody tr:last-child td {
  border-bottom: none;
}

.inverter-table td.is-key {
  color: #1677ff;
}

.inverter-table tbody tr:hover td {
  background: #fafafa;
}

/* 中间示意与两侧表格一致，也用白色卡片，共同落在同一张灰色背景卡上 */
.inverter-center {
  display: flex;
  flex: 0 0 264px;
  flex-direction: column;
  align-items: center;
  width: 264px;
  max-width: 100%;
  padding: 12px;
  background: #fff;
  border: 1px solid rgb(5 5 5 / 6%);
  border-radius: 6px;
}

.inverter-center__image {
  width: 100%;
  max-width: 100%;
  height: 64px;
  object-fit: contain;
}

.inverter-stats {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-top: 8px;
  font-size: 14px;
  line-height: 22px;
}

.inverter-stat {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.inverter-stat__label {
  flex: 0 0 auto;
  color: rgb(0 0 0 / 45%);
}

.inverter-stat__value {
  color: rgb(0 0 0 / 88%);
  font-variant-numeric: tabular-nums;
}

/* 窄屏：中线收窄、两侧表格保底 190px，保持三栏但不互相挤压 */
@media (max-width: 1500px) {
  .inverter-grid {
    gap: 16px;
    justify-content: center;
  }

  .inverter-center {
    flex-basis: 224px;
    width: 224px;
  }

  .inverter-table-card {
    min-width: 190px;
  }
}

@media (max-width: 1100px) {
  .inverter-grid {
    flex-direction: column;
    gap: 24px;
    align-items: center;
  }

  .inverter-table-card {
    flex: none;
    width: 100%;
    max-width: 420px;
  }

  .inverter-center {
    order: 2;
    width: 100%;
    max-width: 420px;
  }
}
</style>
