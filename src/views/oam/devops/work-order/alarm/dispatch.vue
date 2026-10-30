<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Empty,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Pagination,
  Select,
  Spin,
  Tag,
} from 'ant-design-vue';

import {
  appointAlarmDispatch,
  clearAlarm,
  clearSiteAlarm,
  getAlarmDispatchPage,
} from '#/api/oam/devops/alarm-dispatch';
import {
  getOperationManList,
  getResponsiblePersonList,
} from '#/api/oam/devops';

defineOptions({ name: 'DevOpsAlarmDispatch' });

const router = useRouter();
const loading = ref(false);
const sites = ref<any[]>([]);
const total = ref(0);
const page = reactive({ current: 1, pageSize: 10 });
const keyword = ref('');
const status = ref<'NOT_RECOVERED' | 'RECOVERED'>('NOT_RECOVERED');
const ordered = ref<'false' | 'true'>('false');
const expanded = reactive<Record<string, boolean>>({});

const dispatchOpen = ref(false);
const dispatchSite = ref<any>();
const dispatchItem = ref<any>();
const dispatchFormRef = ref<FormInstance>();
const submitting = ref(false);
const personLoading = ref(false);
const responsibleOptions = ref<Array<{ label: string; value: string }>>([]);
const operationManOptions = ref<Array<{ label: string; value: string }>>([]);
const dispatchForm = reactive({
  operationMan: undefined as string | undefined,
  responsiblePerson: undefined as string | undefined,
});

const statusOptions = [
  { label: '当前告警', value: 'NOT_RECOVERED' },
  { label: '历史告警', value: 'RECOVERED' },
];
const orderedOptions = [
  { label: '未派单', value: 'false' },
  { label: '已派单', value: 'true' },
];

const dispatchTitle = computed(() =>
  dispatchItem.value?.devName ? '单独派单' : '一键派单',
);

async function loadSites() {
  loading.value = true;
  try {
    const body = await getAlarmDispatchPage({
      current: page.current,
      keyword: keyword.value.trim() || undefined,
      ordered: ordered.value === 'true',
      pageSize: page.pageSize,
      status: status.value,
    });
    sites.value = body?.data ?? [];
    total.value = body?.total ?? 0;
    for (const site of sites.value) {
      if (expanded[site.siteUuid] === undefined) {
        expanded[site.siteUuid] = true;
      }
    }
  } catch {
    sites.value = [];
    total.value = 0;
    message.error('获取告警派单数据失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  page.current = 1;
  loadSites();
}

function handleReset() {
  keyword.value = '';
  status.value = 'NOT_RECOVERED';
  ordered.value = 'false';
  page.current = 1;
  loadSites();
}

function handlePageChange(current: number, pageSize: number) {
  page.current = current;
  page.pageSize = pageSize;
  loadSites();
}

async function loadPersonOptions(site: any) {
  personLoading.value = true;
  try {
    const [responsible, operationMan] = await Promise.allSettled([
      getResponsiblePersonList(site.regionId, site.siteUuid),
      getOperationManList(),
    ]);
    responsibleOptions.value =
      responsible.status === 'fulfilled'
        ? (responsible.value ?? []).map((item) => ({
            label: item.fullName,
            value: item.uuid,
          }))
        : [];
    operationManOptions.value =
      operationMan.status === 'fulfilled'
        ? (operationMan.value ?? []).map((item) => ({
            label: item.fullName,
            value: item.uuid,
          }))
        : [];
  } finally {
    personLoading.value = false;
  }
}

async function openDispatch(site: any, item?: any) {
  dispatchSite.value = site;
  dispatchItem.value = item;
  dispatchForm.responsiblePerson = undefined;
  dispatchForm.operationMan = undefined;
  dispatchOpen.value = true;
  await loadPersonOptions(site);
}

async function submitDispatch() {
  try {
    await dispatchFormRef.value?.validate();
  } catch {
    return;
  }
  const site = dispatchSite.value;
  if (!site?.siteUuid || !site?.regionId) {
    message.error('派单信息不完整');
    return;
  }
  const item = dispatchItem.value;
  const payload: any = {
    operationManUuid: dispatchForm.operationMan,
    regionId: site.regionId,
    responsiblePersonUuid: dispatchForm.responsiblePerson,
    siteUuid: site.siteUuid,
  };
  if (item) {
    payload.id = String(item.id);
    payload.alarmMessageIdList = item.id ? [Number(item.id)] : undefined;
  }
  submitting.value = true;
  try {
    const response: any = await appointAlarmDispatch(payload);
    if (response?.success === false) {
      message.error(response.msg || '派单失败');
      return;
    }
    message.success('派单成功');
    dispatchOpen.value = false;
    router.push('/DevOps/workOrder/ALARM_LOSS_ORDER');
  } catch {
    message.error('派单失败');
  } finally {
    submitting.value = false;
  }
}

function confirmClearSite(site: any) {
  Modal.confirm({
    cancelText: '取消',
    content: `确认消除「${site.siteName}」的全部告警？`,
    okButtonProps: { danger: true },
    okText: '确认',
    onOk: async () => {
      const response: any = await clearSiteAlarm(site.siteUuid);
      if (response?.success === false) {
        message.error(response.msg || '消除失败');
        return;
      }
      message.success('消除成功');
      await loadSites();
    },
    title: '确认消除该电站的全部告警？',
  });
}

function confirmClearAlarm(item: any) {
  Modal.confirm({
    cancelText: '取消',
    content: `确认消除告警「${item.name || item.alarmCause || '-'}」？`,
    okButtonProps: { danger: true },
    okText: '确认',
    onOk: async () => {
      const response: any = await clearAlarm(item.id);
      if (response?.success === false) {
        message.error(response.msg || '消除失败');
        return;
      }
      message.success('消除成功');
      await loadSites();
    },
    title: '确认消除该告警？',
  });
}

function toggleSite(siteUuid: string) {
  expanded[siteUuid] = !expanded[siteUuid];
}

function levelClass(level: string) {
  if (level === '紧急') return 'level-urgent';
  if (level === '重要') return 'level-important';
  if (level === '忽略') return 'level-ignore';
  return 'level-normal';
}

onMounted(loadSites);
</script>

<template>
  <Page content-class="!p-4 xl:!p-5">
    <div class="alarm-dispatch-page">
      <Card :bordered="false" class="search-card">
        <div class="dispatch-toolbar">
          <div class="dispatch-filters">
            <span>搜索：</span>
            <Input
              v-model:value="keyword"
              allow-clear
              placeholder="请输入电站名称或设备SN"
              style="width: 300px"
              @press-enter="handleSearch"
            />
            <span class="filter-gap">告警状态：</span>
            <Select
              v-model:value="status"
              :options="statusOptions"
              style="width: 180px"
            />
            <span class="filter-gap">是否已派单：</span>
            <Select
              v-model:value="ordered"
              :options="orderedOptions"
              style="width: 180px"
            />
          </div>
          <div class="dispatch-actions">
            <Button @click="handleReset">重 置</Button>
            <Button type="primary" @click="handleSearch">查 询</Button>
          </div>
        </div>
      </Card>

      <Card :bordered="false" class="list-card" :body-style="{ padding: '0' }">
        <Spin :spinning="loading">
          <div v-if="sites.length > 0" class="station-list">
            <div
              v-for="site in sites"
              :key="site.siteUuid"
              class="station-card"
            >
              <div class="station-header">
                <div class="station-name" :title="site.siteName">
                  <span class="station-marker"></span>
                  <span>{{ site.siteName }}</span>
                </div>
                <div class="station-operations">
                  <Button
                    class="dispatch-button"
                    :disabled="submitting || personLoading"
                    @click="openDispatch(site)"
                  >
                    一键派单
                  </Button>
                  <Button
                    class="clear-button"
                    :disabled="submitting || personLoading"
                    @click="confirmClearSite(site)"
                  >
                    一键消除
                  </Button>
                  <Button
                    class="expand-button"
                    type="text"
                    :aria-label="expanded[site.siteUuid] ? '收起工单' : '展开工单'"
                    @click="toggleSite(site.siteUuid)"
                  >
                    <IconifyIcon
                      :icon="
                        expanded[site.siteUuid]
                          ? 'lucide:chevron-up'
                          : 'lucide:chevron-down'
                      "
                      class="size-4"
                    />
                  </Button>
                </div>
              </div>

              <div v-if="expanded[site.siteUuid]" class="alarm-table-wrap">
                <div class="alarm-table">
                  <div class="alarm-row alarm-header">
                    <span>设备名称</span>
                    <span>故障类型</span>
                    <span>告警类型</span>
                    <span>告警SN</span>
                    <span>告警时间</span>
                    <span>级别</span>
                    <span>操作</span>
                  </div>
                  <div
                    v-for="item in site.itemList"
                    :key="item.id"
                    class="alarm-row"
                  >
                    <span class="ellipsis" :title="item.devName">
                      {{ item.devName || '-' }}
                    </span>
                    <span class="ellipsis" :title="item.category">
                      {{ item.category || '-' }}
                    </span>
                    <span class="ellipsis" :title="item.alarmCause || item.name">
                      {{ item.alarmCause || item.name || '-' }}
                    </span>
                    <span class="ellipsis" :title="item.devSn">
                      {{ item.devSn || '-' }}
                    </span>
                    <span class="ellipsis" :title="item.raiseTime">
                      {{ item.raiseTime || '-' }}
                    </span>
                    <span>
                      <Tag class="level-tag" :class="levelClass(item.alarmLevelDesc)">
                        {{ item.alarmLevelDesc || '-' }}
                      </Tag>
                    </span>
                    <span class="alarm-row-actions">
                      <Button
                        class="view-button"
                        :disabled="submitting || personLoading"
                        type="link"
                        @click="openDispatch(site, item)"
                      >
                        单独派单
                      </Button>
                      <Button
                        class="clear-link-button"
                        :disabled="submitting || personLoading"
                        type="link"
                        @click="confirmClearAlarm(item)"
                      >
                        消除单条
                      </Button>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <Empty
            v-else-if="!loading"
            class="empty-state"
            description="暂无数据"
          />
        </Spin>
        <div class="dispatch-pagination">
          <Pagination
            :current="page.current"
            :page-size="page.pageSize"
            :show-size-changer="true"
            :total="total"
            @change="handlePageChange"
            @show-size-change="handlePageChange"
          />
        </div>
      </Card>
    </div>

    <Modal
      v-model:open="dispatchOpen"
      :confirm-loading="submitting"
      :title="dispatchTitle"
      :width="600"
      cancel-text="取消"
      destroy-on-close
      ok-text="确定"
      @ok="submitDispatch"
    >
      <Form
        ref="dispatchFormRef"
        :model="dispatchForm"
        layout="vertical"
      >
        <FormItem
          label="工作负责人"
          name="responsiblePerson"
          :rules="[{ message: '请选择工作负责人', required: true }]"
        >
          <Select
            v-model:value="dispatchForm.responsiblePerson"
            :loading="personLoading"
            :options="responsibleOptions"
            placeholder="请选择"
            show-search
          />
        </FormItem>
        <FormItem
          label="接单人"
          name="operationMan"
          :rules="[{ message: '请选择接单人', required: true }]"
        >
          <Select
            v-model:value="dispatchForm.operationMan"
            :loading="personLoading"
            :options="operationManOptions"
            placeholder="请选择"
            show-search
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>

<style scoped>
.alarm-dispatch-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-card {
  border-radius: 12px;
}

.search-card :deep(.ant-card-body) {
  padding: 20px 24px;
}

.dispatch-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.dispatch-filters,
.dispatch-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.dispatch-filters > span {
  font-size: 14px;
  color: #333;
  white-space: nowrap;
}

.filter-gap {
  margin-left: 8px;
}

.list-card {
  overflow: hidden;
  border-radius: 12px;
}

.station-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
}

.station-card {
  overflow: hidden;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
}

.station-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 58px;
  padding: 0 18px;
}

.station-name {
  display: flex;
  gap: 10px;
  align-items: center;
  min-width: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.station-name > span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.station-marker {
  flex: 0 0 auto;
  width: 4px;
  height: 18px;
  background: #1677ff;
}

.station-operations {
  display: flex;
  gap: 10px;
  align-items: center;
}

.dispatch-button {
  height: 30px;
  color: #1677ff;
  border-color: #1677ff;
  border-radius: 16px;
}

.clear-button {
  height: 30px;
  color: #ff4d4f;
  border-color: #ff4d4f;
  border-radius: 16px;
}

.expand-button {
  width: 24px;
  height: 30px;
  padding: 0;
  color: #8c8c8c;
}

.alarm-table-wrap {
  overflow-x: auto;
}

.alarm-table {
  min-width: 1080px;
  margin: 0 18px 12px;
  overflow: hidden;
  border-radius: 8px;
}

.alarm-row {
  display: grid;
  grid-template-columns:
    minmax(150px, 1.25fr) minmax(110px, 0.95fr) minmax(120px, 1fr)
    minmax(165px, 1.05fr) minmax(120px, 1fr) 70px 190px;
  column-gap: 8px;
  align-items: center;
  min-height: 44px;
  font-size: 14px;
  color: #2a3038;
  border-bottom: 1px solid #f3f4f6;
}

.alarm-header {
  min-height: 40px;
  font-weight: 600;
  color: #1f2937;
  background: linear-gradient(180deg, #dfeeff, #d9e7fb);
  border-bottom: 0;
}

.alarm-row > span {
  min-width: 0;
  padding: 0 12px;
}

.alarm-row > span:not(:last-child) {
  border-right: 1px solid #f3f4f6;
}

.alarm-row > span:last-child {
  text-align: center;
}

.alarm-header > span:not(:last-child) {
  border-right: 1px solid rgb(255 255 255 / 80%);
}

.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.level-tag {
  min-width: 40px;
  margin: 0;
  text-align: center;
  border-radius: 12px;
}

.level-normal {
  color: #d89614;
  background: #fffbe6;
  border-color: #ffe58f;
}

.level-important {
  color: #d46b08;
  background: #fff7e6;
  border-color: #ffd591;
}

.level-urgent {
  color: #cf1322;
  font-weight: 600;
  background: #fff1f0;
  border-color: #ffa39e;
}

.level-ignore {
  color: #595959;
  background: #f5f5f5;
  border-color: #d9d9d9;
}

.alarm-row-actions {
  display: flex;
  align-items: center;
  justify-content: center;
}

.view-button {
  min-width: 0;
  padding: 0;
  color: #1677ff;
}

.clear-link-button {
  min-width: 0;
  margin-left: 12px;
  padding: 0;
  color: #ff4d4f;
}

.empty-state {
  margin: 72px 0;
  text-align: center;
}

.dispatch-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 0 16px 16px;
}

@media (max-width: 900px) {
  .dispatch-toolbar {
    align-items: stretch;
  }

  .dispatch-filters,
  .dispatch-actions {
    width: 100%;
  }

  .dispatch-filters > .ant-input,
  .dispatch-filters > .ant-select {
    width: 100% !important;
  }
}
</style>
