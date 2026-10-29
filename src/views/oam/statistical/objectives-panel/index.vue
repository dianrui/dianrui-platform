<script lang="ts" setup>
import type { ObjectiveApi } from '#/api/oam/statistic/objectives';

import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useDebounceFn } from '@vueuse/core';

import { Page } from '@vben/common-ui';

import {
  Button,
  Collapse,
  CollapsePanel,
  DatePicker,
  Empty,
  Input,
  message,
  Modal,
  Select,
  Spin,
  Textarea,
} from 'ant-design-vue';

import {
  getObjectivePersons,
  getObjectiveStatistic,
  saveObjectiveException,
} from '#/api/oam/statistic/objectives';
import { $t } from '#/locales';

import StationTargetCard from './components/station-target-card.vue';

defineOptions({ name: 'StatisticalOperationAndMaintenanceTargetPanel' });

const TP = 'statistical.objectivesPanel';

const route = useRoute();
const router = useRouter();

// 首次进入即显示居中 loading，避免空白闪烁
const loading = ref(true);
const persons = ref<ObjectiveApi.ResponsiblePerson[]>([]);
const overview = ref<null | ObjectiveApi.StatisticOverview>(null);
const activeKeys = ref<string[]>([]);
const editing = ref<null | ObjectiveApi.StatisticStation>(null);
const editRemark = ref('');
const editSaving = ref(false);
const editVisible = ref(false);

const filters = reactive<{
  chargeperson?: string;
  siteName?: string;
  year?: string;
}>({
  chargeperson: undefined,
  siteName: undefined,
  year: String(new Date().getFullYear()),
});

const personOptions = computed(() =>
  persons.value.map((item) => ({
    label: item.fullName,
    value: item.fullName,
  })),
);

const provinces = computed(() => overview.value?.items ?? []);

const progressColor = computed(() =>
  Number(overview.value?.progress ?? 0) >= 1 ? '#36CFC9' : '#FE4F4F',
);

const isEmpty = computed(() => !loading.value && !overview.value);

function provinceRateColor(rate: number) {
  return rate >= 1 ? '#36CFC9' : '#FE4F4F';
}

async function loadPersons() {
  const list = (await getObjectivePersons()) ?? [];
  persons.value = list;
  const rawName = String(route.params.defaultFullName ?? '');
  // 菜单链接里带的是占位符（:defaultFullName），按未传处理
  const routeName = rawName.startsWith(':') ? '' : rawName;
  const matched = list.find((item) => item.fullName === routeName);
  filters.chargeperson =
    matched?.fullName ?? filters.chargeperson ?? list[0]?.fullName;
}

async function loadData() {
  if (!filters.chargeperson) {
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const list = await getObjectiveStatistic({
      chargeperson: filters.chargeperson,
      siteName: filters.siteName?.trim() || undefined,
      year: filters.year,
    });
    overview.value = list?.[0] ?? null;
    activeKeys.value = (overview.value?.items ?? []).map((item) => item.province);
  } catch {
    overview.value = null;
  } finally {
    loading.value = false;
  }
}

const queryDebounced = useDebounceFn(loadData, 500);

watch(
  () => [filters.chargeperson, filters.siteName, filters.year],
  () => {
    queryDebounced();
  },
);

function handleRefresh() {
  loadData();
  message.success('刷新成功');
}

function handleScrollTop() {
  window.scrollTo({ behavior: 'smooth', top: 0 });
}

function handleEdit(station: ObjectiveApi.StatisticStation) {
  editing.value = station;
  editRemark.value = '';
  editVisible.value = true;
}

async function handleEditSave() {
  if (!editing.value) {
    return;
  }
  if (!editRemark.value.trim()) {
    message.warning('请输入情况说明');
    return;
  }
  editSaving.value = true;
  try {
    await saveObjectiveException({
      remark: editRemark.value.trim(),
      siteUuid: String(editing.value.siteUuid ?? ''),
    });
    editVisible.value = false;
    message.success('保存成功');
    await loadData();
  } finally {
    editSaving.value = false;
  }
}

onMounted(async () => {
  // 菜单链接中的 :defaultFullName 占位符替换为不带姓名的路径
  if (String(route.params.defaultFullName ?? '').startsWith(':')) {
    router
      .replace({ name: 'StatisticalOperationAndMaintenanceTargetPanel' })
      .catch(() => {});
  }
  // 设置默认运维经理后由 filters 的 watch 触发首次查询
  try {
    await loadPersons();
    if (!filters.chargeperson) {
      await loadData();
    }
  } catch {
    loading.value = false;
  }
});
</script>

<template>
  <Page content-class="!bg-[#f0f2f5]">
    <div class="objective-panel">
    <div class="objective-panel__filter-card">
      <div class="objective-panel__filter-row">
        <div class="objective-panel__field">
          <span class="objective-panel__label">{{ $t(`${TP}.manager`) }}：</span>
          <Select
            v-model:value="filters.chargeperson"
            :allow-clear="false"
            :options="personOptions"
            class="objective-panel__control"
          />
        </div>
        <div class="objective-panel__field">
          <span class="objective-panel__label">{{ $t(`${TP}.station`) }}：</span>
          <Input
            v-model:value="filters.siteName"
            allow-clear
            class="objective-panel__control"
            placeholder="请输入"
            @press-enter="loadData"
          />
        </div>
        <div class="objective-panel__field objective-panel__field--year">
          <span class="objective-panel__label">{{ $t(`${TP}.year`) }}：</span>
          <DatePicker
            v-model:value="filters.year"
            allow-clear
            class="objective-panel__control"
            picker="year"
            value-format="YYYY"
          />
        </div>
        <Button class="objective-panel__refresh" type="primary" @click="handleRefresh">
          {{ $t(`${TP}.refresh`) }}
        </Button>
      </div>
    </div>

    <div v-if="loading && !overview" class="objective-panel__loading">
      <Spin size="large" />
    </div>

    <Spin v-else :spinning="loading">
      <template v-if="overview">
        <div class="objective-panel__overview">
          <div class="objective-panel__personal">
            <div class="objective-panel__avatar">
              <img
                :alt="overview.chargeperson"
                :src="overview.avatar || '/avatar.svg'"
                style="width: 100%; padding: 10px"
              />
            </div>
            <div class="objective-panel__info">
              <div class="objective-panel__name">{{ overview.chargeperson }}</div>
              <div class="objective-panel__description">
                {{ $t(`${TP}.charge`) }}
                <span class="objective-panel__highlight">{{ overview.siteCount }}</span>
                {{ $t(`${TP}.sitesUnit`) }}，覆盖
                <span class="objective-panel__highlight">{{ provinces.length }}</span>
                {{ $t(`${TP}.provincesUnit`) }}
              </div>
            </div>
          </div>
          <div class="objective-panel__overview-content">
            <div class="objective-panel__overview-item">
              <div class="objective-panel__overview-label">
                {{ $t(`${TP}.capacity`) }}
              </div>
              <div class="objective-panel__overview-value">
                <span class="objective-panel__overview-number">
                  {{ (Number(overview.installcapacity) / 1000).toFixed(2) }}
                </span>
                <span class="objective-panel__overview-unit">MWp</span>
              </div>
            </div>
            <div class="objective-panel__overview-item">
              <div class="objective-panel__overview-label">
                {{ $t(`${TP}.yearTarget`) }}
              </div>
              <div class="objective-panel__overview-value">
                <span class="objective-panel__overview-number">
                  {{ (Number(overview.energyKwhTarget) / 1000).toFixed(2) }}
                </span>
                <span class="objective-panel__overview-unit">MWh</span>
              </div>
            </div>
            <div class="objective-panel__overview-item">
              <div class="objective-panel__overview-label">
                {{ $t(`${TP}.hoursTarget`) }}
              </div>
              <div class="objective-panel__overview-value">
                <span class="objective-panel__overview-number">
                  {{ Number(overview.serviceHoursTarget).toFixed(2) }}
                </span>
                <span class="objective-panel__overview-unit">h</span>
              </div>
            </div>
            <div class="objective-panel__overview-item">
              <div class="objective-panel__overview-label">
                {{ $t(`${TP}.progress`) }}
              </div>
              <div class="objective-panel__overview-value">
                <span
                  class="objective-panel__overview-number"
                  :style="{ color: progressColor }"
                >
                  {{ (Number(overview.progress) * 100).toFixed(2) }}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="objective-panel__provinces">
          <Collapse
            v-model:active-key="activeKeys"
            :bordered="false"
            class="objective-panel__collapse"
          >
            <CollapsePanel
              v-for="province in provinces"
              :key="province.province"
            >
              <template #header>
                <div class="objective-panel__province-header">
                  <div class="objective-panel__province-name">
                    <span class="objective-panel__province-icon">🏛️</span>
                    {{ province.province || '未知省份' }}
                    <span class="objective-panel__badge">
                      {{ $t(`${TP}.siteCountBadge`, { count: province.siteCount || 0 }) }}
                    </span>
                  </div>
                  <div class="objective-panel__province-stats">
                    <span>
                      {{ $t(`${TP}.capacity`) }}
                      <strong>{{
                        (Number(province.installcapacity) / 1000).toFixed(2)
                      }}</strong>
                      MWp
                    </span>
                    <span>
                      {{ $t(`${TP}.yearTarget`) }}
                      <strong>{{
                        (Number(province.energyKwhTarget) / 1000).toFixed(2)
                      }}</strong>
                      MWh
                    </span>
                    <span>
                      {{ $t(`${TP}.hoursTarget`) }}
                      <strong>{{
                        Number(province.serviceHoursTarget).toFixed(2)
                      }}</strong>
                      h
                    </span>
                    <span class="objective-panel__rate">
                      {{ $t(`${TP}.progress`) }}
                      <strong
                        :style="{ color: provinceRateColor(Number(province.progress)) }"
                      >
                        {{ (Number(province.progress) * 100).toFixed(2) }}%
                      </strong>
                    </span>
                  </div>
                </div>
              </template>

              <div class="objective-panel__station-grid">
                <template v-if="province.items?.length">
                  <StationTargetCard
                    v-for="station in province.items"
                    :key="station.siteUuid"
                    :station="station"
                    @edit="handleEdit"
                  />
                </template>
                <div v-else class="objective-panel__no-station">
                  {{ $t(`${TP}.noStation`) }}
                </div>
              </div>
            </CollapsePanel>
          </Collapse>
        </div>

        <div class="objective-panel__scroll-top" @click="handleScrollTop">↑</div>
      </template>

      <div v-else-if="isEmpty" class="objective-panel__empty">
        <Empty :description="$t(`${TP}.empty`)" />
      </div>
    </Spin>

    <Modal
      v-model:open="editVisible"
      :confirm-loading="editSaving"
      ok-text="保存"
      cancel-text="取消"
      title="编辑情况说明"
      @ok="handleEditSave"
    >
      <p class="objective-panel__edit-target">
        {{ editing?.siteName }}
      </p>
      <Textarea
        v-model:value="editRemark"
        :rows="4"
        placeholder="请输入情况说明"
        show-count
        :maxlength="200"
      />
    </Modal>
    </div>
  </Page>
</template>

<style scoped>
.objective-panel {
  min-height: 100%;
}

.objective-panel__filter-card {
  padding: 16px 16px 16px;
  margin-bottom: 16px;
  background: #fff;
  border-radius: 8px;
}

.objective-panel__filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: center;
}

.objective-panel__field {
  display: flex;
  flex: 1 1 220px;
  align-items: center;
  min-width: 200px;
  max-width: 340px;
}

.objective-panel__field--year {
  flex: 0 1 220px;
  max-width: 220px;
}

.objective-panel__label {
  flex: 0 0 auto;
  padding-right: 8px;
  color: rgb(0 0 0 / 88%);
  white-space: nowrap;
}

.objective-panel__control {
  flex: 1 1 0;
  min-width: 0;
}

.objective-panel__refresh {
  margin-left: auto;
}

.objective-panel__overview {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 80px;
  align-items: center;
  justify-items: flex-start;
  padding: 16px;
  background: #fff;
  border-radius: 8px;
}

.objective-panel__personal {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  margin-left: 20px;
}

.objective-panel__avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 85px;
  height: 85px;
  overflow: hidden;
  border-radius: 50%;
  box-shadow: 0 0 10px rgb(0 0 0 / 10%);
}

.objective-panel__info {
  margin-left: 20px;
}

.objective-panel__name {
  font-size: 24px;
  font-weight: 700;
  color: #333;
}

.objective-panel__description {
  font-size: 14px;
  color: #7a8b9f;
}

.objective-panel__highlight {
  padding: 0 5px;
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.objective-panel__overview-content {
  display: flex;
  flex-grow: 1;
  flex-direction: row;
  gap: 60px;
  align-items: center;
  justify-content: right;
  margin-right: 20px;
}

.objective-panel__overview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-right: 20px;
}

.objective-panel__overview-label {
  font-size: 16px;
  color: #333;
  white-space: nowrap;
}

.objective-panel__overview-value {
  font-size: 24px;
  color: #333;
  white-space: nowrap;
}

.objective-panel__overview-number {
  font-weight: 700;
}

.objective-panel__overview-unit {
  margin-left: 4px;
  font-size: 14px;
  color: #7a8b9f;
}

.objective-panel__provinces {
  margin-top: 16px;
}

.objective-panel__collapse {
  background: transparent;
}

.objective-panel__collapse :deep(.ant-collapse-item) {
  margin-bottom: 16px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e9edf4;
  border-radius: 14px !important;
}

.objective-panel__collapse :deep(.ant-collapse-item:hover) {
  box-shadow: 0 6px 20px rgb(0 20 40 / 6%);
}

.objective-panel__collapse :deep(.ant-collapse-header) {
  align-items: center !important;
  padding: 16px 24px !important;
  background: #f9fbfe;
}

.objective-panel__collapse :deep(.ant-collapse-header:hover) {
  background: #f2f6fd;
}

.objective-panel__collapse :deep(.ant-collapse-content) {
  border-top: 1px solid #e9edf4;
}

.objective-panel__collapse :deep(.ant-collapse-content-box) {
  padding: 0 !important;
}

.objective-panel__province-header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.objective-panel__province-name {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 18px;
  font-weight: 700;
  color: #0a1a2f;
}

.objective-panel__province-icon {
  font-size: 20px;
}

.objective-panel__badge {
  padding: 2px 12px;
  margin-top: 1px;
  font-size: 12px;
  font-weight: 400;
  color: #2c4a7c;
  background: #e0e8f5;
  border-radius: 20px;
}

.objective-panel__province-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 32px;
  font-size: 14px;
  color: #5a6d7e;
}

.objective-panel__province-stats strong {
  font-weight: 600;
  color: #1a2332;
}

.objective-panel__station-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px 24px 24px;
  background: #fff;
}

.objective-panel__no-station {
  padding: 20px;
  color: #aaa;
  text-align: center;
}

.objective-panel__scroll-top {
  position: fixed;
  right: 2%;
  bottom: 3%;
  width: 50px;
  height: 50px;
  font-size: 20px;
  line-height: 50px;
  text-align: center;
  cursor: pointer;
  background: rgb(255 255 255 / 80%);
  border: 1px solid #f1f1f1;
  border-radius: 999px;
  box-shadow: 0 0 5px #eee;
}

.objective-panel__empty {
  padding: 48px;
  margin-top: 16px;
  background-color: #fff;
  border-radius: 10px;
}

.objective-panel__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  /**
   * 首次加载时页面还没有内容高度，单独撑开一块与内容区等高的区域，
   * 否则 Spin 会贴在筛选卡片下方、看起来没有居中。
   */
  min-height: calc(var(--vben-content-height, 100vh) - 160px);
}

.objective-panel__edit-target {
  margin-bottom: 8px;
  color: #5a6d7e;
}

@media (max-width: 1335px) {
  .objective-panel__overview {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .objective-panel__overview-content {
    margin-left: 40px;
  }
}

@media (max-width: 768px) {
  .objective-panel__filter-card {
    padding: 12px;
  }

  /* 筛选条件在窄屏会换行堆叠，占位高度相应减少 */
  .objective-panel__loading {
    min-height: calc(var(--vben-content-height, 100vh) - 362px);
  }

  .objective-panel__field {
    flex: 1 1 100%;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
    max-width: none;
  }

  .objective-panel__field--year {
    flex: 1 1 100%;
    max-width: none;
  }

  .objective-panel__label {
    padding-right: 0;
    margin-bottom: 4px;
  }

  .objective-panel__refresh {
    align-self: flex-end;
    width: auto;
    margin-left: 0;
  }

  .objective-panel__overview {
    padding: 12px;
  }

  .objective-panel__personal {
    margin-left: 0;
  }

  .objective-panel__avatar {
    width: 64px;
    height: 64px;
  }

  .objective-panel__name {
    font-size: 20px;
  }

  .objective-panel__overview-content {
    flex-wrap: wrap;
    gap: 16px;
    justify-content: flex-start;
    margin-left: 0;
  }

  .objective-panel__overview-item {
    align-items: flex-start;
    margin-right: 0;
  }

  .objective-panel__overview-label {
    font-size: 13px;
  }

  .objective-panel__overview-value {
    font-size: 20px;
  }

  .objective-panel__collapse :deep(.ant-collapse-header) {
    padding: 12px 16px !important;
  }

  .objective-panel__province-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .objective-panel__province-stats {
    gap: 8px 16px;
  }

  .objective-panel__station-grid {
    padding: 16px;
  }
}
</style>
