<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Empty, message } from 'ant-design-vue';

import { downloadElementAsPdf, safeFilename } from './energy-pdf';
import EnergyDocument from './energy-document.vue';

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
</style>
