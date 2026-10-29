<script lang="ts" setup>
import type { MonitorApi } from '#/api/oam/powerstation/monitor';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { getRealTimeDev } from '#/api/oam/powerstation/monitor';

defineOptions({ name: 'MonitorInverterRealtime' });

const props = defineProps<{ sn: string }>();

const dev = ref<MonitorApi.RealtimeDev | null>(null);

const DC_AC_IMAGE = '/sites/aofeine/assets/device-monitor/DC_AC.gif';

const summary = computed(() => [
  { label: '转换效率', value: `${dev.value?.tf ?? 0}%` },
  { label: '机身温度', value: `${dev.value?.temp?.tcin ?? '-'}°C` },
  { label: '设备状态', value: dev.value?.status?.inverterStatus ?? '-' },
]);

const dcRows = computed(() =>
  Array.from({ length: 20 }, (_, index) => {
    const line = String(index + 1);
    return {
      current: dev.value?.dcCurrent?.[line] ?? 0,
      key: `PV${line}`,
      label: `PV${line}`,
      voltage: dev.value?.dcVoltage?.[line] ?? 0,
    };
  }),
);

const acRows = computed(() => {
  const voltage = (dev.value?.voltage ?? {}) as Record<string, number>;
  const current = (dev.value?.current ?? {}) as Record<string, number>;
  return [
    { current: '-', key: 'AB', label: 'AB', voltage: voltage.uab ?? voltage.ua ?? 0 },
    { current: '-', key: 'BC', label: 'BC', voltage: voltage.ubc ?? voltage.ub ?? 0 },
    { current: '-', key: 'CA', label: 'CA', voltage: voltage.uca ?? voltage.uc ?? 0 },
    { current: current.ia ?? 0, key: 'A', label: 'A', voltage: voltage.ua ?? 0 },
    { current: current.ib ?? 0, key: 'B', label: 'B', voltage: voltage.ub ?? 0 },
    { current: current.ic ?? 0, key: 'C', label: 'C', voltage: voltage.uc ?? 0 },
  ];
});

const stats = computed(() => [
  { label: '直流总功率', value: `${dev.value?.dcPower?.pdc ?? 0}W` },
  { label: '总有功功率', value: `${((dev.value?.power?.p ?? 0) * 1000).toFixed(0)}W` },
  { label: '总无功功率', value: `${dev.value?.power?.q ?? 0}kvar` },
  { label: '输出功率因数', value: `${dev.value?.powerFactor?.pf ?? 0}` },
  { label: '电网频率', value: `${dev.value?.frequency?.pgf ?? 0}Hz` },
  { label: '累计发电量', value: `${dev.value?.energy?.tph ?? 0}kWh` },
  { label: '当日发电量', value: `${dev.value?.energy?.dph ?? 0}kWh` },
]);

async function load() {
  dev.value = await getRealTimeDev(props.sn);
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
    <div class="inverter-summary">
      <span v-for="item in summary" :key="item.label" class="inverter-summary__item">
        <span class="inverter-summary__label">{{ item.label }}：</span>
        <span class="inverter-summary__value">{{ item.value }}</span>
      </span>
    </div>

    <div class="inverter-grid">
      <div class="inverter-table-card">
        <table class="inverter-table">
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
              <td>{{ row.voltage }}</td>
              <td>{{ row.current }}</td>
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
              <td>{{ row.voltage }}</td>
              <td>{{ row.current }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inverter-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 64px;
  margin: 2px 0 18px;
  font-size: 14px;
  color: rgb(0 0 0 / 65%);
}

.inverter-summary__value {
  color: rgb(0 0 0 / 88%);
}

.inverter-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 268px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.inverter-table-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}

.inverter-table {
  width: 100%;
  font-size: 14px;
  border-collapse: collapse;
}

.inverter-table th {
  padding: 12px 8px;
  font-weight: 600;
  color: rgb(0 0 0 / 88%);
  text-align: center;
  background: #d7e8ff;
}

.inverter-table td {
  padding: 9px 8px;
  color: #595959;
  text-align: center;
  border-top: 1px solid #f0f4fa;
}

.inverter-table td.is-key {
  color: #1677ff;
}

.inverter-table tbody tr:hover td {
  background: #fafafa;
}

.inverter-center {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.inverter-center__image {
  width: 240px;
  max-width: 100%;
  height: 64px;
  object-fit: contain;
}

.inverter-stats {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-top: 22px;
  font-size: 13px;
}

.inverter-stat {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.inverter-stat__label {
  color: rgb(0 0 0 / 45%);
}

.inverter-stat__value {
  color: rgb(0 0 0 / 88%);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1200px) {
  .inverter-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .inverter-center {
    padding: 10px 0 4px;
  }
}
</style>
