<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { getRealTimeGaugeTable } from '#/api/oam/powerstation/monitor';

defineOptions({ name: 'MonitorGaugeRealtime' });

const props = defineProps<{ sn: string }>();

const energy = ref<Record<string, number>>({});
const meterTime = ref('');

/** 四张卡片的字段映射：上月/当前 × 正向/反向 × 尖峰平谷 + 有功总电量 */
const CARDS = [
  { prefix: 'lm', suffix: 'Plus', title: '上月正向' },
  { prefix: 'lm', suffix: 'Minus', title: '上月反向' },
  { prefix: '', suffix: 'Plus', title: '当前正向' },
  { prefix: '', suffix: 'Minus', title: '当前反向' },
] as const;

const ROWS: Array<{ field: string; label: string; total?: boolean }> = [
  { field: 'topPh', label: '尖' },
  { field: 'peakPh', label: '峰' },
  { field: 'flatPh', label: '平' },
  { field: 'valleyPh', label: '谷' },
  { field: 'ph', label: '有功总电量', total: true },
];

const cards = computed(() =>
  CARDS.map((card) => ({
    title: card.title,
    rows: ROWS.map((row) => ({
      label: row.label,
      total: Boolean(row.total),
      value: energy.value[`${card.prefix}${row.field}${card.suffix}`] ?? 0,
    })),
  })),
);

async function load() {
  const data = await getRealTimeGaugeTable(props.sn);
  const raw = (data?.energy ?? {}) as Record<string, any>;
  energy.value = raw as Record<string, number>;
  meterTime.value = raw.time ?? data?.time ?? '';
}

let timer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  load();
  // 原站 5 分钟刷新一次抄表数据
  timer = setInterval(load, 300_000);
});

onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer);
  }
});
</script>

<template>
  <div class="gauge-realtime">
    <h5 class="meter-time">抄表时间：{{ meterTime || '-' }}</h5>
    <div class="gauge-list">
      <div v-for="card in cards" :key="card.title" class="gauge-card">
        <div class="gauge-card__head">{{ card.title }}</div>
        <div class="gauge-card__body">
          <div
            v-for="row in card.rows"
            :key="row.label"
            class="gauge-row"
            :class="{ 'gauge-row--total': row.total }"
          >
            <div class="gauge-row__label">{{ row.label }}</div>
            <div class="gauge-row__right">
              <div class="gauge-row__value">{{ row.value }}</div>
              <div class="gauge-row__unit">kWh</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.meter-time {
  margin: 0 0 8px;
  padding: 10px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
  color: rgb(0 0 0 / 88%);
  text-align: right;
}

.gauge-list {
  display: flex;
  gap: 16px;
  padding: 15px;
  background: #f5f5f5;
  border-radius: 10px;
}

.gauge-card {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgb(5 5 5 / 6%);
  border-radius: 6px;
}

.gauge-card__head {
  padding: 16px 24px 15px;
  font-size: 16px;
  font-weight: 500;
  line-height: 1.5;
  border-bottom: 1px solid #f1f1f1;
}

.gauge-card__body {
  padding: 16px;
}

.gauge-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 0;
  font-size: 14px;
  line-height: 22px;
}

.gauge-row__label {
  flex: 0 1 auto;
  color: rgb(0 0 0 / 88%);
}

.gauge-row__right {
  display: flex;
  flex: 0 0 auto;
  align-items: baseline;
  justify-content: flex-end;
}

.gauge-row__value {
  margin-right: 5px;
  font-size: 16px;
  line-height: 18px;
  color: rgb(0 0 0 / 88%);
  text-align: right;
  word-break: break-all;
}

.gauge-row__unit {
  flex: 0 0 auto;
  font-size: 12px;
  line-height: 18px;
  color: #999;
}

.gauge-row--total .gauge-row__value {
  font-size: 20px;
  font-weight: 600;
}

/* 四张卡在窄屏下两列排布，避免「有功总电量」被挤成竖排文字 */
@media (max-width: 1400px) {
  .gauge-list {
    flex-wrap: wrap;
  }

  .gauge-card {
    flex: 1 1 calc(50% - 8px);
  }
}

@media (max-width: 767px) {
  .gauge-card {
    flex: 1 1 100%;
  }
}
</style>
