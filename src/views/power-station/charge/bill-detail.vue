<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import dayjs from 'dayjs';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Empty, message } from 'ant-design-vue';

import BillDocument from './bill-document.vue';
import { downloadElementAsPdf, safeFilename } from './energy-pdf';

defineOptions({ name: 'ChargeBillingDetail' });

const router = useRouter();
const bill = ref<any>(null);
const documentRef = ref<HTMLElement>();
const downloading = ref(false);

onMounted(() => {
  try {
    const raw = sessionStorage.getItem('bill-detail-record');
    bill.value = raw ? JSON.parse(raw) : null;
  } catch {
    bill.value = null;
  }
});

function formatPeriod(value: string) {
  const start = dayjs(`${value}-01`);
  return `${start.format('YYYY-MM-DD')} 至 ${start.endOf('month').format('YYYY-MM-DD')}`;
}

function generatedAtText() {
  if (bill.value?.generatedAt) {
    return bill.value.generatedAt;
  }
  return bill.value?.month
    ? dayjs(`${bill.value.month}-01`).add(1, 'month').format('YYYY-MM-DD 10:00')
    : '-';
}

function openEnergy() {
  const current = bill.value;
  if (!current) {
    return;
  }
  let energy: any;
  try {
    const stored = JSON.parse(
      sessionStorage.getItem('charge-energy-records') || '[]',
    );
    energy = stored.find(
      (item: any) =>
        item.station === current.station && item.monthValue === current.month,
    );
  } catch {
    energy = undefined;
  }
  if (!energy) {
    energy = {
      alarm: '正常',
      checkedAt: current.confirmTime || '',
      checker: current.confirmer || '',
      generatedAt: current.generatedAt || current.confirmTime || '',
      id: `energy-${current.month}-${current.station}`,
      inverterGeneration: Number(current.total || 0),
      monthValue: current.month,
      onGrid: Number(current.flat || 0),
      organization: current.organization,
      selfUse: Number(current.peak || 0),
      station: current.station,
      status: current.status === '已确认' ? '核对无误' : '等待核对',
    };
  }
  sessionStorage.setItem('energy-detail-record', JSON.stringify(energy));
  router.push({ name: 'ChargeEnergyDetail', params: { id: energy.id } });
}

async function downloadPdf() {
  if (!bill.value || !documentRef.value || downloading.value) {
    return;
  }
  downloading.value = true;
  try {
    await downloadElementAsPdf(
      documentRef.value,
      safeFilename(
        `${bill.value.station}-${bill.value.month}-节能电费账单.pdf`,
      ),
    );
    message.success('PDF 已开始下载');
  } catch {
    message.error('PDF 下载失败');
  } finally {
    downloading.value = false;
  }
}
</script>

<template>
  <Page title="节能电费账单详情" content-class="!p-4 xl:!p-5">
    <div class="bill-detail-page">
      <div class="bill-detail-toolbar">
        <Button @click="router.push('/Charge/billing')">返 回</Button>
        <Button
          v-if="bill"
          :loading="downloading"
          type="primary"
          @click="downloadPdf"
        >
          下载 PDF
        </Button>
      </div>

      <div v-if="bill" class="bill-detail-meta">
        <div><span>生成时间：</span>{{ generatedAtText() }}</div>
        <div><span>统计时段：</span>{{ formatPeriod(bill.month) }}</div>
        <div><span>核对人：</span>{{ bill.confirmer || '-' }}</div>
        <div><span>核对时间：</span>{{ bill.confirmTime || '-' }}</div>
        <div class="bill-energy-link">
          <span>用电量确认单：</span>
          <a @click="openEnergy">{{ bill.station }}用电量确认单</a>
        </div>
      </div>
      <div v-if="bill" ref="documentRef" class="bill-detail-document">
        <BillDocument :bill="bill" />
      </div>
      <Empty v-else description="未找到电费账单" />
    </div>
  </Page>
</template>

<style scoped>
.bill-detail-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}

.bill-detail-toolbar {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  width: 794px;
  max-width: 100%;
}

.bill-detail-document {
  width: 794px;
  max-width: 100%;
  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgb(15 23 42 / 8%);
}

.bill-detail-meta {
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

.bill-detail-meta span {
  color: #8c8c8c;
}

.bill-energy-link {
  grid-column: span 2;
}

.bill-energy-link a {
  color: #1677ff;
  cursor: pointer;
}</style>
