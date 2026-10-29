<script lang="ts" setup>
import type { Dayjs } from 'dayjs';
import type { TimelineApi } from '#/api/oam/devops/timeline';

import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, reactive, ref } from 'vue';

import {
  Button,
  DatePicker,
  Empty,
  Form,
  FormItem,
  message,
  Select,
  Spin,
  Tag,
  Tooltip,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  getAllSites,
  getInspectionTypeTree,
  getWorkOrderTimeline,
} from '#/api/oam/devops/timeline';
import { $t } from '#/locales';
import OamTablePageLayout from '#/views/oam/components/table-page-layout.vue';

defineOptions({ name: 'DevOpsWorkOrderTimeline' });

/** 每次渲染 8 条，滚动到底部继续追加（与源站一致） */
const PAGE_SIZE = 8;
/** 摘要超过 90 字截断，悬停查看全文 */
const SUMMARY_LIMIT = 90;

const TYPE_COLOR: Record<string, string> = {
  ALARM_LOSS_ORDER: '#ff4d4f',
  INSPECTION_ORDER: '#1677ff',
  STRING_UPHOLD_ORDER: '#722ed1',
};

const TYPE_LABEL_KEYS: Record<string, string> = {
  ALARM_LOSS_ORDER: 'type.ALARM_LOSS_ORDER',
  INSPECTION_ORDER: 'type.INSPECTION_ORDER',
  STRING_UPHOLD_ORDER: 'type.STRING_UPHOLD_ORDER',
};

const STATE_LABEL_KEYS: Record<string, string> = {
  Complete: 'state.Complete',
  PendingAudit: 'state.PendingAudit',
  Processing: 'state.Processing',
  Unstarted: 'state.Unstarted',
};

const AUDIT_LABEL_KEYS: Record<string, string> = {
  NotAudit: 'audit.NotAudit',
  NotPass: 'audit.NotPass',
  Pass: 'audit.Pass',
  PendingAudit: 'audit.PendingAudit',
};

const pageTitle = computed(() => $t('devops.timeline.title'));

const loading = ref(false);
const events = ref<TimelineApi.TimelineEvent[]>([]);
const visibleCount = ref(0);
const currentSiteUuid = ref<string>();
const siteOptions = ref<Array<{ label: string; value: string }>>([]);
const inspectionTypeMap = ref<Record<string, string>>({});
const sentinelRef = ref<HTMLDivElement>();

const form = reactive<{ date?: Dayjs; siteUuid?: string }>({
  date: dayjs().startOf('year'),
});

const visibleEvents = computed(() => events.value.slice(0, visibleCount.value));

const groups = computed(() => {
  const grouped = new Map<string, TimelineApi.TimelineEvent[]>();
  for (const event of visibleEvents.value) {
    const key = toDateKey(event.date ?? event.appointTime);
    const bucket = grouped.get(key) ?? [];
    bucket.push(event);
    grouped.set(key, bucket);
  }
  return [...grouped.entries()].map(([date, items]) => ({ date, items }));
});

const allLoaded = computed(() => visibleCount.value >= events.value.length);

const footerText = computed(() =>
  allLoaded.value
    ? `${$t('devops.timeline.allLoaded')} ${events.value.length} ${$t('devops.timeline.items')}`
    : $t('devops.timeline.scrollMore'),
);

function toDateKey(value?: string) {
  if (!value) {
    return '-';
  }
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : '-';
}

function formatMonthDay(value: string) {
  const date = dayjs(value);
  return date.isValid() ? date.format('MM.DD') : '-';
}

function formatYear(value: string) {
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY') : '-';
}

function normalizeAudit(code?: string) {
  switch (
    String(code ?? '')
      .replaceAll('_', '')
      .toUpperCase()
  ) {
    case 'NOTAUDIT': {
      return 'NotAudit';
    }
    case 'NOTPASS': {
      return 'NotPass';
    }
    case 'PASS': {
      return 'Pass';
    }
    case 'PENDINGAUDIT': {
      return 'PendingAudit';
    }
    default: {
      return '';
    }
  }
}

function typeLabel(event: TimelineApi.TimelineEvent) {
  const key = TYPE_LABEL_KEYS[event.workOrderType];
  if (key) {
    return $t(`devops.timeline.${key}`);
  }
  return event.workOrderTypeDesc || event.workOrderType || '-';
}

function typeColor(event: TimelineApi.TimelineEvent) {
  const desc = event.workOrderTypeDesc ?? '';
  if (desc.includes('告警')) {
    return TYPE_COLOR.ALARM_LOSS_ORDER!;
  }
  if (desc.includes('巡检')) {
    return TYPE_COLOR.INSPECTION_ORDER!;
  }
  if (desc.includes('组串')) {
    return TYPE_COLOR.STRING_UPHOLD_ORDER!;
  }
  return TYPE_COLOR[event.workOrderType] ?? '#8c8c8c';
}

function isInspection(event: TimelineApi.TimelineEvent) {
  return (
    event.workOrderType === 'INSPECTION_ORDER' ||
    (event.workOrderTypeDesc ?? '').includes('巡检')
  );
}

function inspectionLabel(event: TimelineApi.TimelineEvent) {
  const code = event.inspectionType;
  if (!code) {
    return '-';
  }
  return inspectionTypeMap.value[code] ?? event.inspectionTypeDesc ?? code;
}

function stateText(event: TimelineApi.TimelineEvent) {
  const key = STATE_LABEL_KEYS[event.workOrderState];
  if (key) {
    return $t(`devops.timeline.${key}`);
  }
  return event.workOrderStateDesc || event.workOrderState || '';
}

function auditText(event: TimelineApi.TimelineEvent) {
  const key = AUDIT_LABEL_KEYS[normalizeAudit(event.workOrderAudit)];
  if (key) {
    return $t(`devops.timeline.${key}`);
  }
  return event.workOrderAuditDesc || '';
}

/** 已完成展示审核结果，其余展示工单状态（与源站一致） */
function ribbonText(event: TimelineApi.TimelineEvent) {
  const completed =
    event.workOrderState === 'Complete' ||
    event.workOrderStateDesc === '已完成';
  if (!completed) {
    return stateText(event);
  }
  return auditText(event) || stateText(event);
}

function ribbonColor(text?: string) {
  if (!text) {
    return '#1677ff';
  }
  if (
    text.includes('审核通过') ||
    text.includes('完成') ||
    text.includes('Approved') ||
    text.includes('Completed')
  ) {
    return '#52c41a';
  }
  if (
    text.includes('处理') ||
    text.includes('进行') ||
    text.includes('Processing')
  ) {
    return '#1677ff';
  }
  if (
    text.includes('审核不通过') ||
    text.includes('取消') ||
    text.includes('驳回') ||
    text.includes('失败') ||
    text.includes('Rejected')
  ) {
    return '#ff4d4f';
  }
  if (
    text.includes('待审核') ||
    text.includes('延期') ||
    text.includes('待') ||
    text.includes('未开始') ||
    text.includes('Pending') ||
    text.includes('Not started')
  ) {
    return '#faad14';
  }
  return '#1677ff';
}

function summaryText(event: TimelineApi.TimelineEvent) {
  return event.remarkPrompt || '-';
}

function shortSummary(event: TimelineApi.TimelineEvent) {
  const text = summaryText(event);
  return text.length > SUMMARY_LIMIT
    ? `${text.slice(0, SUMMARY_LIMIT)}...`
    : text;
}

function isSummaryTruncated(event: TimelineApi.TimelineEvent) {
  return summaryText(event).length > SUMMARY_LIMIT;
}

function eventKey(
  group: { date: string; items: TimelineApi.TimelineEvent[] },
  event: TimelineApi.TimelineEvent,
  index: number,
) {
  return (
    event.id ||
    `${group.date}-${event.workOrderName}-${index}`
  );
}

function flattenDict(
  node: TimelineApi.DictTreeNode,
  target: Record<string, string>,
) {
  for (const child of node.children ?? []) {
    if (child.code && child.desc) {
      target[child.code] = child.desc;
    }
    flattenDict(child, target);
  }
  return target;
}

async function loadSites() {
  if (siteOptions.value.length > 0) {
    return;
  }
  try {
    const list = await getAllSites();
    siteOptions.value = (list ?? []).map((site) => ({
      label: site.siteName,
      value: site.siteUuid,
    }));
  } catch {
    siteOptions.value = [];
  }
}

async function loadInspectionTypes() {
  try {
    const tree = await getInspectionTypeTree();
    inspectionTypeMap.value = tree ? flattenDict(tree, {}) : {};
  } catch {
    inspectionTypeMap.value = {};
  }
}

function clearTimeline() {
  events.value = [];
  visibleCount.value = 0;
}

/**
 * 查询时间线：
 * - `allowCurrentSite` 为 false 时（重置/查询按钮）不沿用当前电站，需重新取第一个电站
 */
async function fetchTimeline(allowCurrentSite = true) {
  const dateText = form.date ? dayjs(form.date).format('YYYY-MM-DD') : undefined;
  const effectiveDate = dateText ?? dayjs().startOf('year').format('YYYY-MM-DD');

  loading.value = true;
  try {
    let siteUuid =
      form.siteUuid || (allowCurrentSite ? currentSiteUuid.value : undefined);

    if (!siteUuid) {
      // 未选择电站时默认取第一个电站（源站行为）
      await loadSites();
      siteUuid = siteOptions.value[0]?.value;
    }

    if (!siteUuid) {
      clearTimeline();
      return;
    }

    currentSiteUuid.value = siteUuid;
    form.siteUuid = siteUuid;
    form.date = dayjs(effectiveDate);

    const body = await getWorkOrderTimeline({
      current: 1,
      date: effectiveDate,
      pageSize: 9999,
      siteUuid,
    });

    const sourceGroups = body.success ? (body.data ?? []) : [];
    const flat = sourceGroups.flatMap((group) =>
      (group.events ?? []).map((event) => ({
        ...event,
        date: group.date || event.date,
      })),
    );

    const startOfDay = dayjs(effectiveDate).startOf('day').valueOf();
    const filtered = flat
      .filter((event) => {
        const time = event.appointTime || event.date;
        return time ? dayjs(time).valueOf() >= startOfDay : false;
      })
      .sort(
        (a, b) =>
          (b.date ? dayjs(b.date).valueOf() : 0) -
            (a.date ? dayjs(a.date).valueOf() : 0) ||
          (b.appointTime ? dayjs(b.appointTime).valueOf() : 0) -
            (a.appointTime ? dayjs(a.appointTime).valueOf() : 0),
      );

    events.value = filtered;
    visibleCount.value = Math.min(PAGE_SIZE, filtered.length);
  } catch {
    message.error($t('devops.timeline.loadFail'));
  } finally {
    loading.value = false;
    // 列表结构变化后重新绑定底部哨兵（空态切换时哨兵会被重建）
    await nextTick();
    setupObserver();
  }
}

function handleSiteChange(value: unknown) {
  currentSiteUuid.value = typeof value === 'string' ? value : undefined;
}

function handleQuery() {
  fetchTimeline(false);
}

function handleReset() {
  currentSiteUuid.value = undefined;
  form.siteUuid = undefined;
  form.date = dayjs().startOf('year');
  fetchTimeline(false);
}

function loadMore() {
  if (loading.value || allLoaded.value) {
    return;
  }
  visibleCount.value = Math.min(
    events.value.length,
    visibleCount.value + PAGE_SIZE,
  );
  nextTick(() => {
    // 视口足够高时哨兵仍然可见，需要继续补齐
    const rect = sentinelRef.value?.getBoundingClientRect();
    if (rect && rect.top < window.innerHeight + 80) {
      loadMore();
    }
  });
}

let observer: IntersectionObserver | undefined;

function setupObserver() {
  if (typeof IntersectionObserver === 'undefined') {
    return;
  }
  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadMore();
      }
    },
    { rootMargin: '0px 0px 80px 0px' },
  );
  if (sentinelRef.value) {
    observer.observe(sentinelRef.value);
  }
}

onMounted(async () => {
  await Promise.all([loadInspectionTypes(), loadSites()]);
  await fetchTimeline();
});

// 页签被 keep-alive 缓存后再次进入时，需要重新挂载哨兵监听
onActivated(async () => {
  await nextTick();
  setupObserver();
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = undefined;
});
</script>

<template>
  <OamTablePageLayout :title="pageTitle">
    <template #filters>
      <Form class="filter-form" layout="inline">
        <div class="filter-row">
          <FormItem class="filter-item" :label="`${$t('devops.timeline.site')}:`">
            <Select
              v-model:value="form.siteUuid"
              allow-clear
              option-filter-prop="label"
              :options="siteOptions"
              :placeholder="$t('devops.timeline.sitePlaceholder')"
              show-search
              style="width: 100%"
              @change="handleSiteChange"
            />
          </FormItem>
          <FormItem
            class="filter-item"
            :label="$t('devops.timeline.dispatchStartTime')"
          >
            <DatePicker v-model:value="form.date" style="width: 100%" />
          </FormItem>
          <div class="filter-actions">
            <Button @click="handleReset">重 置</Button>
            <Button type="primary" @click="handleQuery">查 询</Button>
          </div>
        </div>
      </Form>
    </template>

    <Spin :spinning="loading">
      <div v-if="groups.length > 0" class="timeline">
        <div
          v-for="(group, groupIndex) in groups"
          :key="group.date + groupIndex"
          class="timeline__group"
          :class="{ 'timeline__group--last': groupIndex === groups.length - 1 }"
        >
          <div class="timeline__date">
            <div class="timeline__day">{{ formatMonthDay(group.date) }}</div>
            <div class="timeline__year">{{ formatYear(group.date) }}</div>
          </div>
          <div class="timeline__axis">
            <span
              v-if="groupIndex !== groups.length - 1"
              class="timeline__line"
            ></span>
            <span class="timeline__dot"></span>
          </div>
          <div class="timeline__items">
            <article
              v-for="(event, eventIndex) in group.items"
              :key="eventKey(group, event, eventIndex)"
              class="timeline__card"
              :style="{
                borderLeftColor: typeColor(event),
                marginBottom:
                  eventIndex === group.items.length - 1 ? '0' : '12px',
              }"
            >
              <div class="timeline__card-head">
                <span class="timeline__card-title">{{ event.workOrderName || '-' }}</span>
              </div>
              <div class="timeline__card-meta">
                <span>{{ $t('devops.timeline.responsiblePerson') }}：{{ event.responsiblePerson || '-' }}</span>
                <span>{{ $t('devops.timeline.workOrderType') }}：<Tag v-if="typeLabel(event)" :color="typeColor(event)">{{ typeLabel(event) }}</Tag><template v-else>-</template></span>
                <span v-if="isInspection(event)">{{ $t('devops.timeline.inspectionType') }}：{{ inspectionLabel(event) }}</span>
              </div>
              <p class="timeline__card-summary">{{ $t('devops.timeline.summary') }}：<Tooltip v-if="isSummaryTruncated(event)" :title="summaryText(event)"><span>{{ shortSummary(event) }}</span></Tooltip><span v-else>{{ shortSummary(event) }}</span></p>
              <div
                v-if="ribbonText(event)"
                class="timeline__ribbon"
                :style="{ background: ribbonColor(ribbonText(event)) }"
              >
                {{ ribbonText(event) }}
              </div>
            </article>
          </div>
        </div>

        <div ref="sentinelRef" class="timeline__sentinel"></div>
        <div class="timeline__footer">{{ footerText }}</div>
      </div>
      <Empty v-else />
    </Spin>
  </OamTablePageLayout>
</template>

<style scoped>
.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 0;
  align-items: flex-start;
  width: 100%;
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-item {
  flex: 0 0 25%;
  padding-right: 24px;
}

.filter-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-left: auto;
}

.timeline {
  padding: 4px 0 0;
}

.timeline__group {
  display: grid;
  grid-template-columns: 88px 30px minmax(0, 1fr);
  align-items: start;
  padding-bottom: 28px;
}

.timeline__group--last {
  padding-bottom: 0;
}

.timeline__date {
  width: 72px;
  line-height: 1.1;
  text-align: right;
}

.timeline__day {
  color: #1677ff;
  font-size: 16px;
  font-weight: 700;
}

.timeline__year {
  margin-top: 4px;
  color: #999;
  font-size: 12px;
}

.timeline__axis {
  position: relative;
  display: flex;
  justify-content: center;
  min-height: 100%;
}

.timeline__line {
  position: absolute;
  top: 18px;
  bottom: -18px;
  width: 1px;
  background: #d9e8ff;
}

.timeline__dot {
  position: relative;
  z-index: 1;
  width: 10px;
  height: 10px;
  margin-top: 5px;
  background: #fff;
  border: 2px solid #1677ff;
  border-radius: 50%;
}

.timeline__card {
  position: relative;
  padding: 14px 72px 14px 16px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-left-width: 4px;
  border-radius: 8px;
}

.timeline__card-head {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.timeline__card-title {
  color: #1f1f1f;
  font-size: 15px;
  font-weight: 600;
}

.timeline__card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  margin-bottom: 8px;
  color: #666;
}

.timeline__card-meta :deep(.ant-tag) {
  margin-inline-end: 0;
}

.timeline__card-summary {
  margin: 0;
  color: #333;
}

.timeline__ribbon {
  position: absolute;
  top: 8px;
  right: -32px;
  width: 110px;
  height: 24px;
  color: #fff;
  font-size: 12px;
  line-height: 24px;
  text-align: center;
  transform: rotate(45deg);
  transform-origin: center;
}

.timeline__sentinel {
  height: 1px;
}

.timeline__footer {
  padding-top: 8px;
  color: #999;
  text-align: center;
}

@media (max-width: 992px) {
  .filter-item {
    flex: 0 0 50%;
  }
}

@media (max-width: 640px) {
  .filter-item {
    flex: 0 0 100%;
    padding-right: 0;
  }

  .filter-actions {
    margin-left: 0;
  }

  .timeline__group {
    grid-template-columns: 56px 20px minmax(0, 1fr);
  }

  .timeline__date {
    width: 52px;
  }

  .timeline__card {
    padding: 12px 44px 12px 12px;
  }

  .timeline__card-meta {
    gap: 6px 16px;
  }
}
</style>
