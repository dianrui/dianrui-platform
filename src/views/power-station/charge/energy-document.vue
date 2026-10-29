<script lang="ts" setup>
import { computed } from 'vue';

import dayjs from 'dayjs';

const props = defineProps<{ record: any }>();

interface MeterRow {
  curr: string;
  direction: string;
  id: string;
  meterName: string;
  meterNo: string;
  period: string;
  prev: string;
  ratio: string;
}

function formatMonth(value: string) {
  return dayjs(`${value}-01`).format('YYYY年MM月');
}

function formatPeriod(value: string) {
  const start = dayjs(`${value}-01`);
  return `${start.format('YYYY-MM-DD')} 至 ${start.endOf('month').format('YYYY-MM-DD')}`;
}

function buildMeters(item: any): MeterRow[] {
  if (Array.isArray(item?.meters) && item.meters.length > 0) {
    return item.meters;
  }
  const seed = Number(String(item?.id ?? '').replace(/\D/g, '')) || 1;
  const groups = [
    {
      direction: '反向',
      meterName: '发电电表',
      meterNo: `24230408${String(2500 + (seed % 700)).padStart(4, '0')}`,
      ratio: '40',
      total: Number(item?.selfUse ?? 0),
    },
    {
      direction: '反向',
      meterName: '上网电表',
      meterNo: `23230422${String(7200 + (seed % 700)).padStart(4, '0')}`,
      ratio: '3000',
      total: Number(item?.onGrid ?? 0),
    },
  ];
  const rows: MeterRow[] = [];
  groups.forEach((group, groupIndex) => {
    ['尖', '峰', '平', '谷'].forEach((period, periodIndex) => {
      const share = [0.34, 0.28, 0.23, 0.15][periodIndex] ?? 0.25;
      const prevValue = group.total * share * (groupIndex === 0 ? 1 : 0.98);
      const currValue = prevValue * (1 + (periodIndex % 2 === 0 ? 0.006 : 0.004));
      rows.push({
        curr: currValue.toFixed(4),
        direction: periodIndex === 0 ? group.direction : '',
        id: `${item?.id}-meter-${groupIndex}-${periodIndex}`,
        meterName: periodIndex === 0 ? group.meterName : '',
        meterNo: periodIndex === 0 ? group.meterNo : '',
        period,
        prev: prevValue.toFixed(4),
        ratio: periodIndex === 0 ? group.ratio : '',
      });
    });
  });
  return rows;
}

const meters = computed(() => buildMeters(props.record));
const totalGeneration = computed(
  () => Number(props.record?.selfUse ?? 0) + Number(props.record?.onGrid ?? 0),
);
const rate = computed(() => {
  const total = totalGeneration.value || 1;
  return ((Number(props.record?.inverterGeneration ?? 0) - total) / total) * 100;
});
const rateText = computed(() => `${rate.value.toFixed(2)}%`);
const rateAbnormal = computed(() => Math.abs(rate.value) > 3);
</script>

<template>
  <div class="energy-document">
    <div class="document-header">
      <div class="document-org">{{ record.organization }}</div>
      <h1 class="document-title">用电量确认单</h1>
      <div class="document-subtitle">
        {{ formatMonth(record.monthValue) }} · {{ formatPeriod(record.monthValue) }}
      </div>
      <div
        class="document-stamp"
        :class="record.status === '核对无误' ? 'is-ok' : 'is-waiting'"
      >
        {{ record.status }}
      </div>
    </div>

    <div class="document-meta">
      <div><span>确认单编号：</span>EC-{{ record.id }}</div>
      <div><span>电站名称：</span>{{ record.station }}</div>
      <div><span>生成时间：</span>{{ record.generatedAt }}</div>
      <div><span>统计时段：</span>{{ formatPeriod(record.monthValue) }}</div>
      <div><span>核对人：</span>{{ record.checker || '-' }}</div>
      <div><span>核对时间：</span>{{ record.checkedAt || '-' }}</div>
    </div>

    <table class="document-table summary-table">
      <thead>
        <tr>
          <th>项目</th>
          <th>数值</th>
          <th>项目</th>
          <th>数值</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>上网电量</td>
          <td>{{ Number(record.onGrid ?? 0).toFixed(2) }} kWh</td>
          <td>自发自用电量</td>
          <td>{{ Number(record.selfUse ?? 0).toFixed(2) }} kWh</td>
        </tr>
        <tr>
          <td>逆变器发电量</td>
          <td>{{ Number(record.inverterGeneration ?? 0).toFixed(0) }} kWh</td>
          <td>总发电量</td>
          <td>{{ totalGeneration.toFixed(2) }} kWh</td>
        </tr>
        <tr>
          <td>差异比例</td>
          <td :class="{ 'is-abnormal': rateAbnormal }">{{ rateText }}</td>
          <td>结算组织</td>
          <td>{{ record.organization }}</td>
        </tr>
        <tr>
          <td>用电状态</td>
          <td>{{ record.alarm || '正常' }}</td>
          <td>确认状态</td>
          <td>{{ record.status }}</td>
        </tr>
      </tbody>
    </table>

    <div class="document-section-title">电表读数（kWh）</div>
    <table class="document-table meter-table">
      <thead>
        <tr>
          <th>方向</th>
          <th>电表名称</th>
          <th>电表编号</th>
          <th>倍率</th>
          <th>时段</th>
          <th>上次读数</th>
          <th>本次读数</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="meter in meters" :key="meter.id">
          <td>{{ meter.direction }}</td>
          <td>{{ meter.meterName }}</td>
          <td>{{ meter.meterNo }}</td>
          <td>{{ meter.ratio }}</td>
          <td>{{ meter.period }}</td>
          <td>{{ meter.prev }}</td>
          <td>{{ meter.curr }}</td>
        </tr>
      </tbody>
    </table>

    <div class="document-note">
      本确认单由光伏智能管家平台自动生成，用于核对电站当月用电量数据。如对数据有异议，请在核对期内联系运维人员。
    </div>

    <div class="document-signatures">
      <div>制单人：系统自动生成</div>
      <div>核对人：{{ record.checker || '________________' }}</div>
      <div>核对日期：{{ record.checkedAt || '________________' }}</div>
    </div>
  </div>
</template>

<style scoped>
.energy-document {
  box-sizing: border-box;
  width: 794px;
  max-width: 100%;
  min-height: 1000px;
  padding: 42px 48px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: #1f2937;
  background: #fff;
}

.document-header {
  position: relative;
  padding-bottom: 20px;
  text-align: center;
  border-bottom: 2px solid #1f2937;
}

.document-org {
  margin-bottom: 14px;
  font-size: 14px;
  color: #595959;
}

.document-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 4px;
  color: #111827;
}

.document-subtitle {
  margin-top: 10px;
  font-size: 13px;
  color: #6b7280;
}

.document-stamp {
  position: absolute;
  top: 12px;
  right: 0;
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 600;
  border: 2px solid currentColor;
  border-radius: 6px;
  transform: rotate(-8deg);
}

.document-stamp.is-ok {
  color: #1677ff;
}

.document-stamp.is-waiting {
  color: #faad14;
}

.document-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px 30px;
  padding: 18px 0;
  font-size: 13px;
}

.document-meta span {
  color: #6b7280;
}

.document-section-title {
  margin: 18px 0 10px;
  font-size: 15px;
  font-weight: 600;
}

.document-table {
  width: 100%;
  font-size: 12px;
  border-collapse: collapse;
  table-layout: fixed;
}

.document-table th,
.document-table td {
  padding: 8px 10px;
  color: #374151;
  text-align: left;
  word-break: break-all;
  border: 1px solid #d9e2ef;
}

.document-table th {
  font-weight: 600;
  color: #1f2937;
  background: #eef5ff;
}

.summary-table td:nth-child(2),
.summary-table td:nth-child(4) {
  font-weight: 600;
}

.is-abnormal {
  color: #dc2626;
}

.meter-table th,
.meter-table td {
  text-align: center;
}

.document-note {
  padding: 14px 16px;
  margin-top: 18px;
  font-size: 12px;
  line-height: 1.8;
  color: #6b7280;
  background: #f7f9fc;
  border-radius: 4px;
}

.document-signatures {
  display: flex;
  gap: 40px;
  margin-top: 34px;
  font-size: 13px;
  color: #374151;
}
</style>
