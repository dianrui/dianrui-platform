<script lang="ts" setup>
import type { DeviceApi } from '#/api/oam/powerstation/device';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import type { UploadFile } from 'ant-design-vue';

import { nextTick, reactive, ref, watch } from 'vue';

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

// 批量配置
const isBatch = ref(false);
const batchType = ref<string>();
const batch = reactive<{
  coefficient?: number;
  count?: number;
  maxModulePower?: number;
  pvType?: string;
  remark?: string;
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
  batchType.value = undefined;
  batch.coefficient = undefined;
  batch.count = undefined;
  batch.maxModulePower = undefined;
  batch.pvType = undefined;
  batch.remark = undefined;
  batch.stringCapacity = undefined;

  modalApi.setState({
    cancelText: $t('powerstation.button.cancel'),
    class: 'w-[1320px]',
    confirmText: '确定',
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
    if (batch.remark != null) {
      row.remark = batch.remark;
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
    () => batch.remark,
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
  const n = Number(batch.count) > 0 ? Math.trunc(Number(batch.count)) : 5;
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

function handleAddRow() {
  rows.value.push(newRow(`PV${maxPvNumber() + 1}`));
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
    <div class="string-toolbar">
      <div class="string-toolbar__left">
        <Checkbox v-model:checked="isBatch">
          {{ $t('powerstation.string.isBatch') }}
        </Checkbox>
        <Select
          v-model:value="batchType"
          allow-clear
          :options="batchTypeOptions"
          class="batch-type-select"
          placeholder="批量配置"
        />
      </div>
      <div class="string-toolbar__right">
        <Button type="primary" @click="handleBatchSave">
          批量保存配置
        </Button>
        <Button type="primary" @click="handleAddRows">添加多行数据</Button>
      </div>
    </div>

    <div v-if="isBatch" class="batch-fields">
      <label class="batch-field">
        <span>组串数：</span>
        <InputNumber
          v-model:value="batch.count"
          :max="50"
          :min="1"
          :precision="0"
          class="batch-field__input"
        />
      </label>
      <label class="batch-field">
        <span>组件最大功率：</span>
        <InputNumber
          v-model:value="batch.maxModulePower"
          :min="0"
          class="batch-field__input"
        />
      </label>
      <label class="batch-field">
        <span>组串容量：</span>
        <InputNumber
          v-model:value="batch.stringCapacity"
          :min="0"
          class="batch-field__input"
        />
      </label>
      <label class="batch-field">
        <span>系数：</span>
        <InputNumber
          v-model:value="batch.coefficient"
          :max="10"
          :min="0"
          :precision="2"
          class="batch-field__input"
        />
      </label>
      <label class="batch-field">
        <span>运维可行性：</span>
        <Select
          v-model:value="batch.pvType"
          allow-clear
          :options="pvTypeOptions"
          class="batch-field__input"
        />
      </label>
      <label class="batch-field">
        <span>备注：</span>
        <Input v-model:value="batch.remark" class="batch-field__input" />
      </label>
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
        <Button
          v-if="row._editing"
          size="small"
          type="link"
          @click="row._editing = false"
        >
          取消
        </Button>
      </template>
    </Grid>

<button class="add-row-dash" type="button" @click="handleAddRow">
      + 添加一行数据
    </button>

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

.string-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.string-toolbar__left,
.string-toolbar__right {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.batch-type-select {
  width: 200px;
}

.batch-fields {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  padding-bottom: 14px;
}

.batch-field {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
  font-size: 13px;
  color: #595959;
  white-space: nowrap;
}

.batch-field__input {
  flex: 1;
  min-width: 0;
}

.add-row-dash {
  width: 100%;
  padding: 10px;
  margin-top: 12px;
  font-size: 14px;
  color: #595959;
  cursor: pointer;
  background: #fff;
  border: 1px dashed #d9d9d9;
  border-radius: 4px;
}

.add-row-dash:hover {
  color: #1677ff;
  border-color: #1677ff;
}

:deep(.vxe-table--header .vxe-header--column) {
  background: #d7e8ff;
}

:deep(.vxe-table--header-wrapper) {
  background: #d7e8ff;
}

@media (max-width: 1200px) {
  .batch-fields {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .batch-fields {
    grid-template-columns: 1fr;
  }
}</style>
