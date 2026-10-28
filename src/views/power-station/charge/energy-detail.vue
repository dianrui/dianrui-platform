<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import dayjs from 'dayjs';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Empty, message } from 'ant-design-vue';

import { downloadElementAsPdf, safeFilename } from './energy-pdf';
import EnergyDocument from './energy-document.vue';
import { findBillingLookup } from './billing-lookup';

defineOptions({ name: 'ChargeEnergyDetail' });

const router = useRouter();
const record = ref<any>(null);
const documentRef = ref<HTMLElement>();
const downloading = ref(false);

onMounted(() => {
  try {
    const raw = sessionStorage.getItem('energy-detail-record');
    record.value = raw ? JSON.parse(raw) : null;
  } catch {
    record.value = null;
  }
});

function formatPeriod(value: string) {
  const start = dayjs(`${value}-01`);
  return `${start.format('YYYY-MM-DD')} 至 ${start.endOf('month').format('YYYY-MM-DD')}`;
}

function openBill() {
  const current = record.value;
  if (!current) {
    return;
  }
  let bill: any;
  try {
    const stored = JSON.parse(
      sessionStorage.getItem('charge-billing-records') || '[]',
    );
    bill = stored.find(
      (item: any) =>
        item.station === current.station && item.month === current.monthValue,
    );
  } catch {
    bill = undefined;
  }
  if (!bill) {
    const lookup = findBillingLookup(current.station, current.monthValue);
    bill = {
      confirmTime:
        lookup?.status === '已确认' ? current.checkedAt : '',
      confirmer: lookup?.status === '已确认' ? current.checker : '',
      flat: lookup?.flat ?? Number(current.onGrid || 0),
      id: `bill-${current.monthValue}-${current.station}`,
      month: current.monthValue,
      organization: current.organization,
      peak: lookup?.peak ?? Number(current.selfUse || 0),
      station: current.station,
      status:
        lookup?.status ??
        (current.status === '核对无误' ? '已确认' : '待确认'),
      timeout: lookup?.timeout ?? '否',
      tip: lookup?.tip ?? 0,
      total:
        lookup?.total ??
        Number(current.selfUse || 0) + Number(current.onGrid || 0),
      valley: lookup?.valley ?? 0,
    };
  }
  sessionStorage.setItem('bill-detail-record', JSON.stringify(bill));
  router.push({ name: 'ChargeBillingDetail', params: { id: bill.id } });
}

async function downloadPdf() {
  if (!record.value || !documentRef.value || downloading.value) {
    return;
  }
  downloading.value = true;
  try {
    const filename = safeFilename(
      `${record.value.station}-${record.value.monthValue}-用电量确认单.pdf`,
    );
    await downloadElementAsPdf(documentRef.value, filename);
    message.success('PDF 已开始下载');
  } catch {
    message.error('PDF 下载失败');
  } finally {
    downloading.value = false;
  }
}
</script>

<template>
  <Page title="用电量确认单详情" content-class="!p-4 xl:!p-5">
    <div class="energy-detail-page">
      <div class="energy-detail-toolbar">
        <Button @click="router.push('/Charge/energy')">返 回</Button>
        <Button
          v-if="record"
          :loading="downloading"
          type="primary"
          @click="downloadPdf"
        >
          下载 PDF
        </Button>
      </div>

      <div v-if="record" class="energy-detail-meta">
        <div><span>生成时间：</span>{{ record.generatedAt }}</div>
        <div><span>统计时段：</span>{{ formatPeriod(record.monthValue) }}</div>
        <div><span>核对人：</span>{{ record.checker || '-' }}</div>
        <div><span>核对时间：</span>{{ record.checkedAt || '-' }}</div>
        <div class="energy-bill-link">
          <span>电费账单：</span>
          <a @click="openBill">{{ record.station }}节能电费账单</a>
        </div>
      </div>
      <div v-if="record" ref="documentRef" class="energy-detail-document">
        <EnergyDocument :record="record" />
      </div>
      <Empty v-else description="未找到用电量确认单" />
    </div>
  </Page>
</template>

<style scoped>
.energy-detail-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}

.energy-detail-toolbar {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  width: 794px;
  max-width: 100%;
}

.energy-detail-document {
  width: 794px;
  max-width: 100%;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgb(15 23 42 / 8%);
}

.energy-detail-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 32px;
  box-sizing: border-box;
  width: 794px;
  max-width: 100%;
  padding: 16px 22px;
  font-size: 13px;
  color: #374151;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(15 23 42 / 6%);
}

.energy-detail-meta span {
  color: #8c8c8c;
}

.energy-bill-link {
  grid-column: span 2;
}

.energy-bill-link a {
  color: #1677ff;
  cursor: pointer;
}</style>
