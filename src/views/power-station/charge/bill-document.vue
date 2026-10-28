<script lang="ts" setup>
import { computed } from 'vue';

import dayjs from 'dayjs';

const props = defineProps<{ bill: any }>();

function formatMonth(value: string) {
  return dayjs(`${value}-01`).format('YYYY年MM月');
}

const total = computed(() => {
  const bill = props.bill ?? {};
  return Number(
    bill.total ??
      Number(bill.tip ?? 0) +
        Number(bill.peak ?? 0) +
        Number(bill.flat ?? 0) +
        Number(bill.valley ?? 0),
  ).toFixed(2);
});
</script>

<template>
  <div class="bill-document">
    <div class="bill-header">
      <div class="bill-org">{{ bill.organization }}</div>
      <h1 class="bill-title">节能电费账单</h1>
      <div class="bill-subtitle">
        {{ formatMonth(bill.month) }} · {{ bill.station }}
      </div>
      <div
        class="bill-stamp"
        :class="{
          'is-confirmed': bill.status === '已确认',
          'is-rejected': bill.status === '已驳回',
          'is-pending': bill.status === '待确认',
        }"
      >
        {{ bill.status }}
      </div>
    </div>

    <div class="bill-meta">
      <div><span>账单编号：</span>BL-{{ bill.id }}</div>
      <div><span>电站名称：</span>{{ bill.station }}</div>
      <div><span>结算组织：</span>{{ bill.organization }}</div>
      <div><span>账单月份：</span>{{ formatMonth(bill.month) }}</div>
      <div><span>客户确认人：</span>{{ bill.confirmer || '-' }}</div>
      <div><span>确认时间：</span>{{ bill.confirmTime || '-' }}</div>
    </div>

    <div class="bill-section-title">电费明细</div>
    <table class="bill-table">
      <thead>
        <tr>
          <th>电费类型</th>
          <th>金额（元）</th>
          <th>说明</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>尖值电费</td>
          <td>{{ Number(bill.tip ?? 0).toFixed(2) }}</td>
          <td>尖峰时段结算金额</td>
        </tr>
        <tr>
          <td>峰值电费</td>
          <td>{{ Number(bill.peak ?? 0).toFixed(2) }}</td>
          <td>高峰时段结算金额</td>
        </tr>
        <tr>
          <td>平值电费</td>
          <td>{{ Number(bill.flat ?? 0).toFixed(2) }}</td>
          <td>平段时段结算金额</td>
        </tr>
        <tr>
          <td>谷值电费</td>
          <td>{{ Number(bill.valley ?? 0).toFixed(2) }}</td>
          <td>低谷时段结算金额</td>
        </tr>
        <tr class="bill-total-row">
          <td>实缴电费</td>
          <td>{{ total }}</td>
          <td>本期合计应缴金额</td>
        </tr>
      </tbody>
    </table>

    <div class="bill-section-title">确认信息</div>
    <table class="bill-table">
      <tbody>
        <tr>
          <th>客户确认人</th>
          <td>{{ bill.confirmer || '-' }}</td>
          <th>确认时间</th>
          <td>{{ bill.confirmTime || '-' }}</td>
        </tr>
        <tr>
          <th>账单状态</th>
          <td>{{ bill.status }}</td>
          <th>合同约定超时</th>
          <td>{{ bill.timeout || '否' }}</td>
        </tr>
      </tbody>
    </table>

    <div class="bill-note">
      本账单由光伏智能管家平台根据电站用电数据自动生成，如有异议请在确认期内联系结算组织核对。
    </div>

    <div class="bill-signatures">
      <div>制单人：系统自动生成</div>
      <div>客户确认人：{{ bill.confirmer || '________________' }}</div>
      <div>确认日期：{{ bill.confirmTime || '________________' }}</div>
    </div>
  </div>
</template>

<style scoped>
.bill-document {
  box-sizing: border-box;
  width: 794px;
  max-width: 100%;
  min-height: 1000px;
  padding: 42px 48px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: #1f2937;
  background: #fff;
}

.bill-header {
  position: relative;
  padding-bottom: 20px;
  text-align: center;
  border-bottom: 2px solid #1f2937;
}

.bill-org {
  margin-bottom: 14px;
  font-size: 14px;
  color: #595959;
}

.bill-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 4px;
  color: #111827;
}

.bill-subtitle {
  margin-top: 10px;
  font-size: 13px;
  color: #6b7280;
}

.bill-stamp {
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

.bill-stamp.is-confirmed {
  color: #16a34a;
}

.bill-stamp.is-rejected {
  color: #dc2626;
}

.bill-stamp.is-pending {
  color: #faad14;
}

.bill-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px 30px;
  padding: 18px 0;
  font-size: 13px;
}

.bill-meta span {
  color: #6b7280;
}

.bill-section-title {
  margin: 20px 0 10px;
  font-size: 15px;
  font-weight: 600;
}

.bill-table {
  width: 100%;
  font-size: 12px;
  border-collapse: collapse;
  table-layout: fixed;
}

.bill-table th,
.bill-table td {
  padding: 9px 10px;
  color: #374151;
  text-align: left;
  border: 1px solid #d9e2ef;
}

.bill-table th {
  font-weight: 600;
  color: #1f2937;
  background: #eef5ff;
}

.bill-table td:nth-child(2) {
  text-align: right;
}

.bill-total-row td {
  font-weight: 700;
  color: #b45309;
  background: #fffbeb;
}

.bill-note {
  padding: 14px 16px;
  margin-top: 18px;
  font-size: 12px;
  line-height: 1.8;
  color: #6b7280;
  background: #f7f9fc;
  border-radius: 4px;
}

.bill-signatures {
  display: flex;
  gap: 40px;
  margin-top: 34px;
  font-size: 13px;
  color: #374151;
}
</style>
