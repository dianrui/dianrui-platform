<script lang="ts" setup>
import { onMounted, ref } from 'vue';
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
</style>
