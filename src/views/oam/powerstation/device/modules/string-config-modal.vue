<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import type { UploadFile } from 'ant-design-vue';

import { computed, nextTick, reactive, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import {
  Button,
  Checkbox,
  Image,
  Input,
  InputNumber,
  message,
  Modal as AntModal,
  Select,
  Upload,
} from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  batchSetInverterStringConfig,
  getDictByKey,
  getStringConfig,
  setStringConfig,
} from '#/api/oam/powerstation/device';
import { requestClient } from '#/api/request';
import { $t } from '#/locales';

defineOptions({ name: 'StringConfigModal' });

const TextArea = Input.TextArea;

interface StringRow {
  _editing: boolean;
  _key: number;
  attachmentIdList: string[];
  coefficient?: number;
  fileList: UploadFile[];
  id?: string;
  maxModulePower?: number;
  moduleQuantity?: number;
  pvIndex: string;
  pvType?: string;
  remark?: string;
  stringCapacity?: number;
}

let keySeq = 1;

const sns = ref<string[]>([]);
const rows = ref<StringRow[]>([]);
const pvTypeOptions = ref<Array<{ label: string; value: string }>>([]);

const isMulti = computed(() => sns.value.length > 1);

// 批量配置
const isBatch = ref(false);
const batchType = ref('0');
const batch = reactive<{
  coefficient?: number;
  count?: number;
  maxModulePower?: number;
  pvType?: string;
  stringCapacity?: number;
}>({});

const batchTypeOptions = [
  { label: $t('powerstation.string.batchType.all'), value: '0' },
  { label: $t('powerstation.string.batchType.odd'), value: '1' },
  { label: $t('powerstation.string.batchType.even'), value: '2' },
];

// 添加多行数据
const rowCount = ref(1);

// 备注弹层（批量模式下备注只读，点击弹层编辑）
const remarkOpen = ref(false);
const remarkDraft = ref('');
const remarkRow = ref<StringRow | null>(null);

// 附图预览
const previewOpen = ref(false);
const previewUrl = ref('');

const columns: VxeTableGridOptions['columns'] = [
  {
    field: 'pvIndex',
    fixed: 'left',
    title: $t('powerstation.string.pvIndex'),
    width: 70,
  },
  {
    field: 'moduleQuantity',
    slots: { default: 'moduleQuantity', header: 'moduleQuantityHeader' },
    title: $t('powerstation.string.moduleQuantity'),
    minWidth: 130,
  },
  {
    field: 'maxModulePower',
    slots: { default: 'maxModulePower' },
    title: $t('powerstation.string.maxModulePower'),
    minWidth: 150,
  },
  {
    field: 'stringCapacity',
    slots: { default: 'stringCapacity' },
    title: $t('powerstation.string.stringCapacity'),
    minWidth: 150,
  },
  {
    field: 'coefficient',
    slots: { default: 'coefficient' },
    title: $t('powerstation.string.coefficient'),
    width: 100,
  },
  {
    field: 'pvType',
    slots: { default: 'pvType' },
    title: $t('powerstation.string.pvType'),
    width: 130,
  },
  {
    field: 'remark',
    slots: { default: 'remark' },
    title: $t('powerstation.string.remark'),
    minWidth: 180,
  },
  {
    field: 'figure',
    slots: { default: 'figure' },
    title: $t('powerstation.string.figure'),
    minWidth: 260,
  },
  {
    field: 'operation',
    fixed: 'right',
    slots: { default: 'operation' },
    title: $t('powerstation.string.operation'),
    width: 110,
  },
];

const gridOptions: VxeTableGridOptions<StringRow> = {
  columns,
  data: [],
  height: 420,
  pagerConfig: { enabled: false },
  proxyConfig: { enabled: false },
  rowConfig: { keyField: '_key' },
  showOverflow: false,
};

const [Grid, gridApi] = useVbenVxeGrid({ gridOptions });

const [Modal, modalApi] = useVbenModal({
  onConfirm: handleSubmit,
  onOpenChange(isOpen: boolean) {
    if (isOpen) {
      init();
    }
  },
});

async function init() {
  const data = modalApi.getData<{ sns?: string[] }>();
  sns.value = data?.sns ?? [];
  isBatch.value = sns.value.length > 1;
  rows.value = [];
  rowCount.value = 1;
  batchType.value = '0';
  batch.coefficient = undefined;
  batch.count = undefined;
  batch.maxModulePower = undefined;
  batch.pvType = undefined;
  batch.stringCapacity = undefined;

  modalApi.setState({
    cancelText: $t('powerstation.button.cancel'),
    class: 'w-[1320px]',
    confirmText: $t('powerstation.string.save'),
    title:
      sns.value.length > 1
        ? $t('powerstation.string.batchTitle')
        : $t('powerstation.string.title'),
  });

  try {
    const dict = await getDictByKey('pv_type');
    pvTypeOptions.value = (dict?.valueList ?? []).map((v) => ({
      label: v.desc,
      value: v.code,
    }));
  } catch {}

  const sn = sns.value[0];
  if (sn) {
    try {
      const list = await getStringConfig(sn);
      rows.value = (list ?? []).map(fromDTO);
    } catch {
      rows.value = [];
    }
  }
  await nextTick();
  syncGrid();
}

function fromDTO(item: DeviceApi.StringConfigItem): StringRow {
  const ids = item.attachmentIdList ?? [];
  return {
    _editing: false,
    _key: keySeq++,
    attachmentIdList: [...ids],
    coefficient: item.coefficient,
    fileList: ids.map((id) => ({
      name: id,
      status: 'done',
      uid: id,
      url: item.attachment?.[id],
    })),
    id: item.id,
    maxModulePower: item.maxModulePower,
    moduleQuantity: item.moduleQuantity,
    pvIndex: item.pvIndex,
    pvType: item.pvType,
    remark: item.remark,
    stringCapacity: item.stringCapacity,
  };
}

function newRow(pvIndex: string): StringRow {
  return {
    _editing: true,
    _key: keySeq++,
    attachmentIdList: [],
    fileList: [],
    pvIndex,
  };
}

function maxPvNumber() {
  return rows.value.reduce((max, r) => {
    const n = Number.parseInt(r.pvIndex.replace(/^PV/i, ''), 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, 0);
}

function syncGrid() {
  gridApi.grid?.loadData(rows.value);
}

function pvTypeLabel(value?: string) {
  if (!value) {
    return '-';
  }
  return pvTypeOptions.value.find((o) => o.value === value)?.label ?? value;
}

function matchBatchType(pvIndex: string) {
  const n = Number.parseInt(pvIndex.replace(/^PV/i, ''), 10) || 0;
  if (batchType.value === '1') {
    return n % 2 === 1;
  }
  if (batchType.value === '2') {
    return n % 2 === 0;
  }
  return true;
}

function applyBatch() {
  if (!isBatch.value) {
    return;
  }
  const count = batch.count;
  if (count != null && count >= 1) {
    let next = maxPvNumber() + 1;
    while (rows.value.length < count) {
      rows.value.push(newRow(`PV${next}`));
      next++;
    }
    if (rows.value.length > count) {
      rows.value = rows.value.slice(0, count);
    }
    rows.value = [...rows.value];
  }
  for (const row of rows.value) {
    if (!matchBatchType(row.pvIndex)) {
      continue;
    }
    if (batch.maxModulePower != null) {
      row.maxModulePower = batch.maxModulePower;
    }
    if (batch.stringCapacity != null) {
      row.stringCapacity = batch.stringCapacity;
    }
    if (batch.coefficient != null) {
      row.coefficient = batch.coefficient;
    }
    if (batch.pvType != null) {
      row.pvType = batch.pvType;
    }
  }
  syncGrid();
}

let batchTimer: ReturnType<typeof setTimeout> | null = null;

watch(
  [
    () => batch.coefficient,
    () => batch.count,
    () => batch.maxModulePower,
    () => batch.pvType,
    () => batch.stringCapacity,
    () => batchType.value,
  ],
  () => {
    if (!isBatch.value) {
      return;
    }
    if (batchTimer) {
      clearTimeout(batchTimer);
    }
    batchTimer = setTimeout(() => {
      batchTimer = null;
      applyBatch();
    }, 300);
  },
);

function handleBatchSave() {
  if (batchTimer) {
    clearTimeout(batchTimer);
    batchTimer = null;
  }
  applyBatch();
  isBatch.value = false;
}

function handleAddRows() {
  const n = Math.trunc(rowCount.value ?? 0);
  if (!Number.isInteger(n) || n < 1 || n > 50) {
    message.warning($t('powerstation.string.rowCountTips'));
    return;
  }
  let next = maxPvNumber() + 1;
  for (let i = 0; i < n; i++) {
    rows.value.push(newRow(`PV${next}`));
    next++;
  }
  rows.value = [...rows.value];
  syncGrid();
  nextTick(() => {
    gridApi.grid?.scrollToRow(rows.value.at(-1));
  });
}

function handleDeleteRow(row: StringRow) {
  rows.value = rows.value.filter((r) => r._key !== row._key);
  syncGrid();
}

function openRemark(row: StringRow) {
  remarkRow.value = row;
  remarkDraft.value = row.remark ?? '';
  remarkOpen.value = true;
}

function saveRemark() {
  if (remarkRow.value) {
    remarkRow.value.remark = remarkDraft.value;
  }
  remarkOpen.value = false;
}

function customUpload(options: any) {
  const { file, onError, onSuccess } = options;
  const raw = file as File;
  if (!['image/jpeg', 'image/png'].includes(raw.type)) {
    message.error($t('powerstation.string.uploadTypeTip'));
    onError(new Error('type'));
    return;
  }
  if (raw.size > 10 * 1024 * 1024) {
    message.error($t('powerstation.string.uploadSizeTip'));
    onError(new Error('size'));
    return;
  }
  const formData = new FormData();
  formData.append('files', raw);
  requestClient
    .post<Record<string, string>>(
      '/aofei-system/system/attachment/upload/image',
      formData,
    )
    .then((data) => {
      const id = Object.keys(data ?? {})[0];
      if (!id) {
        onError(new Error('empty'));
        return;
      }
      onSuccess({ id, url: data![id] });
    })
    .catch((error) => {
      onError(error);
    });
}

function onFileChange(row: StringRow, info: any) {
  row.fileList = info.fileList.map((f: any) => {
    if (f.status === 'done' && f.response?.id && !f.url) {
      return {
        ...f,
        name: f.response.id,
        uid: f.response.id,
        url: f.response.url,
      };
    }
    return f;
  });
}

function handlePreview(file: any) {
  previewUrl.value = file?.url ?? '';
  previewOpen.value = true;
}

function confirmAsync(content: string) {
  return new Promise<boolean>((resolve) => {
    AntModal.confirm({
      cancelText: $t('powerstation.button.cancel'),
      content,
      okText: $t('powerstation.button.confirm'),
      onCancel: () => resolve(false),
      onOk: () => resolve(true),
      title: $t('powerstation.notification.title'),
    });
  });
}

async function handleSubmit() {
  if (rows.value.some((r) => r._editing)) {
    if (!(await confirmAsync($t('powerstation.string.unsavedTip')))) {
      return;
    }
  }
  if (rows.value.length === 0) {
    if (!(await confirmAsync($t('powerstation.string.clearedTip')))) {
      return;
    }
  } else if (rows.value.some((r) => r.moduleQuantity == null)) {
    message.warning($t('powerstation.edit.tips'));
    return;
  }
  if (sns.value.length > 1) {
    if (!(await confirmAsync($t('powerstation.string.confirmTip')))) {
      return;
    }
  }
  await doSave();
}

async function doSave() {
  modalApi.setState({ confirmLoading: true });
  try {
    const list = rows.value.map((r) => ({
      attachmentIdList: (r.fileList ?? [])
        .filter((f) => f.status === 'done')
        .map((f) => String(f.uid)),
      coefficient: r.coefficient,
      id: r.id,
      maxModulePower: r.maxModulePower,
      moduleQuantity: r.moduleQuantity,
      pvIndex: r.pvIndex,
      pvType: r.pvType,
      remark: r.remark,
      sn: sns.value.length === 1 ? sns.value[0] : undefined,
      stringCapacity: r.stringCapacity,
    }));
    const res =
      sns.value.length > 1
        ? await batchSetInverterStringConfig({
            snList: sns.value,
            stringConfigDTOList: list,
          })
        : await setStringConfig({
            sn: sns.value[0] ?? '',
            stringConfigDTOList: list,
          });
    if (res?.code === 200 && res?.msg === 'ok') {
      message.success($t('powerstation.message.saveSuccess'));
      modalApi.close();
    } else {
      message.error(res?.msg || $t('powerstation.message.saveFail'));
    }
  } finally {
    modalApi.setState({ confirmLoading: false });
  }
}
</script>

<template>
  <Modal>
    <div v-if="isMulti" class="mb-3 flex flex-wrap items-center gap-3">
      <Checkbox v-model:checked="isBatch">
        {{ $t('powerstation.string.isBatch') }}
      </Checkbox>
      <template v-if="isBatch">
        <Select
          v-model:value="batchType"
          :options="batchTypeOptions"
          class="w-44"
        />
        <InputNumber
          v-model:value="batch.count"
          :max="50"
          :min="1"
          :precision="0"
          :placeholder="$t('powerstation.string.batchStringCount')"
          class="w-28"
        />
        <InputNumber
          v-model:value="batch.maxModulePower"
          :min="0"
          :placeholder="$t('powerstation.string.batchMaxModulePower')"
          class="w-40"
        />
        <InputNumber
          v-model:value="batch.stringCapacity"
          :min="0"
          :placeholder="$t('powerstation.string.batchStringCapacity')"
          class="w-40"
        />
        <InputNumber
          v-model:value="batch.coefficient"
          :max="10"
          :min="0"
          :precision="2"
          :placeholder="$t('powerstation.string.batchCoefficient')"
          class="w-24"
        />
        <Select
          v-model:value="batch.pvType"
          :options="pvTypeOptions"
          :placeholder="$t('powerstation.string.batchPvType')"
          allow-clear
          class="w-40"
        />
        <Button type="primary" @click="handleBatchSave">
          {{ $t('powerstation.string.batchSave') }}
        </Button>
      </template>
    </div>

    <Grid>
      <template #moduleQuantityHeader>
        <span>
          <span class="text-red-500">*</span>
          {{ $t('powerstation.string.moduleQuantity') }}
        </span>
      </template>
      <template #moduleQuantity="{ row }">
        <InputNumber
          v-if="row._editing"
          v-model:value="row.moduleQuantity"
          :min="0"
          :precision="0"
          class="w-full"
        />
        <span v-else>{{ row.moduleQuantity ?? '-' }}</span>
      </template>
      <template #maxModulePower="{ row }">
        <InputNumber
          v-if="row._editing"
          v-model:value="row.maxModulePower"
          :min="0"
          class="w-full"
        />
        <span v-else>{{ row.maxModulePower ?? '-' }}</span>
      </template>
      <template #stringCapacity="{ row }">
        <InputNumber
          v-if="row._editing"
          v-model:value="row.stringCapacity"
          :min="0"
          class="w-full"
        />
        <span v-else>{{ row.stringCapacity ?? '-' }}</span>
      </template>
      <template #coefficient="{ row }">
        <InputNumber
          v-if="row._editing"
          v-model:value="row.coefficient"
          :max="10"
          :min="0"
          :precision="2"
          class="w-full"
        />
        <span v-else>{{ row.coefficient ?? '-' }}</span>
      </template>
      <template #pvType="{ row }">
        <Select
          v-if="row._editing"
          v-model:value="row.pvType"
          :options="pvTypeOptions"
          allow-clear
          class="w-full"
        />
        <span v-else>{{ pvTypeLabel(row.pvType) }}</span>
      </template>
      <template #remark="{ row }">
        <TextArea
          v-if="row._editing && !isBatch"
          v-model:value="row.remark"
          :auto-size="{ minRows: 1, maxRows: 3 }"
          :maxlength="255"
        />
        <span
          v-else-if="isBatch"
          class="cursor-pointer"
          @click="openRemark(row)"
        >
          {{ row.remark || '-' }}
        </span>
        <span v-else>{{ row.remark || '-' }}</span>
      </template>
      <template #figure="{ row }">
        <Upload
          v-if="row._editing"
          :custom-request="customUpload"
          :file-list="row.fileList"
          :max-count="9"
          accept=".png,.jpg,.jpeg"
          list-type="picture-card"
          @change="onFileChange(row, $event)"
          @preview="handlePreview"
        >
          <span class="text-lg">+</span>
        </Upload>
        <div v-else-if="row.fileList?.length" class="flex flex-wrap gap-1">
          <Image
            v-for="f in row.fileList"
            :key="f.uid"
            :height="40"
            :src="f.url"
            :width="40"
            class="rounded object-cover"
          />
        </div>
        <span v-else>-</span>
      </template>
      <template #operation="{ row }">
        <Button
          size="small"
          type="link"
          @click="row._editing = !row._editing"
        >
          {{
            row._editing
              ? $t('powerstation.string.save')
              : $t('powerstation.string.edit')
          }}
        </Button>
        <Button danger size="small" type="link" @click="handleDeleteRow(row)">
          {{ $t('powerstation.string.delete') }}
        </Button>
      </template>
    </Grid>

    <div class="mt-3 flex items-center gap-3">
      <span class="text-sm">{{ $t('powerstation.string.rowCount') }}</span>
      <InputNumber
        v-model:value="rowCount"
        :max="50"
        :min="1"
        :precision="0"
        class="w-24"
      />
      <Button @click="handleAddRows">
        {{ $t('powerstation.string.addRows') }}
      </Button>
    </div>

    <AntModal
      v-model:open="remarkOpen"
      :cancel-text="$t('powerstation.button.cancel')"
      :ok-text="$t('powerstation.button.confirm')"
      :title="$t('powerstation.string.remark')"
      :width="520"
      @ok="saveRemark"
    >
      <TextArea
        v-model:value="remarkDraft"
        :auto-size="{ minRows: 3, maxRows: 6 }"
        :maxlength="255"
        show-count
      />
    </AntModal>

    <AntModal
      v-model:open="previewOpen"
      :footer="null"
      :title="$t('powerstation.string.figure')"
      :width="640"
    >
      <img
        :alt="$t('powerstation.string.figure')"
        :src="previewUrl"
        class="w-full"
      />
    </AntModal>
  </Modal>
</template>

<style scoped>
:deep(.ant-upload.ant-upload-select) {
  height: 48px;
  width: 48px;
}

:deep(.ant-upload-list-item-container) {
  height: 48px;
  width: 48px;
}
</style>
