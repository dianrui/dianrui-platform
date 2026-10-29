<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Empty, message } from 'ant-design-vue';
import dayjs from 'dayjs';
import { useRoute, useRouter } from 'vue-router';

import type { EnergyRecord } from './api';

import {
  buildEnergyDetailRecord,
  loadOrganizations,
  saveEnergyPdf,
} from './api';
import EnergyDocument from './energy-document.vue';
import { downloadElementAsPdf, safeFilename } from './energy-pdf';

defineOptions({ name: 'ChargeEnergyDetail' });

const router = useRouter();
const route = useRoute();
const record = ref<EnergyRecord | null>(null);
const documentRef = ref<HTMLElement>();
const downloading = ref(false);
const loading = ref(true);

function readFallback() {
  try {
    const raw = sessionStorage.getItem('energy-detail-record');
    const parsed = raw ? JSON.parse(raw) : null;
    const id = String(route.params.id ?? '');
    if (!parsed) return null;
    return String(parsed.id) === id ? parsed : null;
  } catch {
    return null;
  }
}

onMounted(async () => {
  const id = String(route.params.id ?? '');
  const fallback = readFallback();
  try {
    const organizations = await loadOrganizations().catch(() => []);
    record.value = await buildEnergyDetailRecord(
      id,
      fallback,
      organizations[0]?.label ?? '',
    );
  } catch {
    record.value = fallback;
  } finally {
    loading.value = false;
  }
});

function formatPeriod(value: string) {
  if (!value) return '-';
  const start = dayjs(`${value}-01`);
  return `${start.format('YYYY-MM-DD')} 至 ${start.endOf('month').format('YYYY-MM-DD')}`;
}

function openBill() {
  const current = record.value;
  if (!current) {
    return;
  }
  if (current.billSetId) {
    router.push({
      name: 'ChargeBillingDetail',
      params: { id: current.billSetId },
    });
    return;
  }
  message.info('该用电量确认单尚未生成电费账单');
}

async function downloadPdf() {
  if (!record.value || downloading.value) {
    return;
  }
  downloading.value = true;
  const filename = safeFilename(
    `${record.value.station}-${record.value.monthValue}-用电量确认单.pdf`,
  );
  try {
    await saveEnergyPdf(record.value.id, filename);
    message.success('PDF 已开始下载');
  } catch {
    if (!documentRef.value) {
      message.error('PDF 下载失败');
      return;
    }
    try {
      await downloadElementAsPdf(documentRef.value, filename);
      message.success('PDF 已开始下载');
    } catch {
      message.error('PDF 下载失败');
    }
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

      <template v-if="record">
        <div class="energy-detail-meta">
          <div><span>生成时间：</span>{{ record.generatedAt || '-' }}</div>
          <div><span>统计时段：</span>{{ formatPeriod(record.monthValue) }}</div>
          <div><span>核对人：</span>{{ record.checker || '-' }}</div>
          <div><span>核对时间：</span>{{ record.checkedAt || '-' }}</div>
          <div class="energy-bill-link">
            <span>电费账单：</span>
            <a @click="openBill">{{ record.station }}节能电费账单</a>
          </div>
        </div>
        <div ref="documentRef" class="energy-detail-document">
          <EnergyDocument :record="record" />
        </div>
      </template>
      <Empty v-else-if="!loading" description="未找到用电量确认单" />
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
}
</style>
