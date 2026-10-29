/**
 * 告警消缺工单（ALARM_LOSS_ORDER）mock 存储。
 *
 * 列表数据来自原站抓取的真实分页结果（96 条），明细按同一接口结构补齐：
 * `/aofei-work-order/v2/workOrder/orderInverterAlarm/:id` 返回工单基础信息 + 告警逆变器列表。
 */

import type { AlarmOrderSeedItem } from './data/aofei-alarm-orders';

import {
  alarmOrderSeedDetails,
  alarmOrderSeedRows,
} from './data/aofei-alarm-orders';

export type AlarmOrderState = 'Complete' | 'Processing' | 'Unstarted';
export type AlarmOrderAudit = 'PASS' | 'PENDING_AUDIT' | 'REJECT';

export interface AlarmOrderRow {
  actualProcessingEndTime: string;
  actualProcessingStartTime: string;
  appointTime: string;
  auditRemark: string;
  createPerson: string;
  createdDate: string;
  id: string;
  operationMan: string;
  responsiblePerson: string;
  siteName: string;
  workOrderAudit: AlarmOrderAudit;
  workOrderAuditDesc: string;
  workOrderName: string;
  workOrderState: AlarmOrderState;
  workOrderStateDesc: string;
  workOrderType: 'ALARM_LOSS_ORDER';
}

export interface AlarmOrderListItem {
  actualProcessingEndTime: string;
  alarmLevel: string;
  alarmLevelDesc: string;
  alarmName: string;
  alarmType: string;
  attachmentUrlList: string[];
  checkResult: string;
  checkResultRemark: string;
  devName: string;
  id: string;
  showUrlList: string[];
  workOrderId: string;
}

export interface AlarmOrderDetail extends AlarmOrderRow {
  contactOwner: string;
  contactPhone: string;
  itemList: AlarmOrderListItem[];
  remark: string;
}

const auditLabel: Record<AlarmOrderAudit, string> = {
  PASS: '审核通过',
  PENDING_AUDIT: '待审核',
  REJECT: '审核不通过',
};

const stateLabel: Record<AlarmOrderState, string> = {
  Complete: '已完成',
  Processing: '处理中',
  Unstarted: '未开始',
};

const PHOTOS = [1, 2, 3, 4].map(
  (n) => `/sites/aofeine/devops/alarm/photo-${n}.jpg`,
);

export const alarmOrderRows: AlarmOrderRow[] = alarmOrderSeedRows.map(
  (row) => ({
    ...row,
    auditRemark: row.auditRemark ?? '',
    workOrderAudit: (row.workOrderAudit || 'PENDING_AUDIT') as AlarmOrderAudit,
    workOrderAuditDesc:
      row.workOrderAuditDesc ||
      auditLabel[(row.workOrderAudit || 'PENDING_AUDIT') as AlarmOrderAudit],
    workOrderState: (row.workOrderState || 'Complete') as AlarmOrderState,
    workOrderStateDesc:
      row.workOrderStateDesc ||
      stateLabel[(row.workOrderState || 'Complete') as AlarmOrderState],
    workOrderType: 'ALARM_LOSS_ORDER',
  }),
);

function hashCode(value: string) {
  let hash = 0;
  for (const ch of value) {
    hash = (hash * 31 + ch.charCodeAt(0)) % 100_000;
  }
  return hash;
}

/** 未抓取过明细的工单按 id 稳定生成 2~5 条告警记录 */
function buildGeneratedItems(row: AlarmOrderRow): AlarmOrderListItem[] {
  const hash = hashCode(row.id);
  const count = 2 + (hash % 4);
  const start = 1 + (hash % 8);
  const items: AlarmOrderListItem[] = [];
  for (let i = 0; i < count; i++) {
    const photoCount = (hash + i) % 3 === 0 ? 2 : 1;
    items.push({
      actualProcessingEndTime: row.actualProcessingEndTime,
      alarmLevel: 'URGENT',
      alarmLevelDesc: '紧急',
      alarmName: i % 3 === 0 ? '设备网络连接异常' : '电网掉电',
      alarmType: i % 3 === 0 ? '逆变器故障' : '交流故障',
      attachmentUrlList: PHOTOS.slice(0, photoCount),
      checkResult: '正常',
      checkResultRemark: '',
      devName: `${start + i}号逆变器`,
      id: `${row.id}-${i + 1}`,
      showUrlList: PHOTOS.slice(0, photoCount),
      workOrderId: row.id,
    });
  }
  return items;
}

function buildSeedItems(
  row: AlarmOrderRow,
  seedItems: AlarmOrderSeedItem[],
): AlarmOrderListItem[] {
  return seedItems.map((item, index) => {
    const photos = PHOTOS.slice(0, Math.max(0, item.attachmentCount));
    return {
      actualProcessingEndTime: row.actualProcessingEndTime,
      alarmLevel: item.alarmLevel || 'URGENT',
      alarmLevelDesc: item.alarmLevelDesc || '紧急',
      alarmName: item.alarmName || '电网掉电',
      alarmType: item.category || '交流故障',
      attachmentUrlList: photos,
      checkResult: item.checkResult || '正常',
      checkResultRemark: item.checkResultRemark || '',
      devName: item.devName || '逆变器',
      id: `${row.id}-${index + 1}`,
      showUrlList: photos,
      workOrderId: row.id,
    };
  });
}

export function queryAlarmOrders(params: Record<string, any>) {
  const current = Math.max(1, Number(params.current ?? 1));
  const pageSize = Math.max(1, Number(params.pageSize ?? 10));
  const contains = (value: string | undefined, keyword: unknown) =>
    !keyword ||
    String(value ?? '')
      .toLowerCase()
      .includes(String(keyword).toLowerCase());

  let list = [...alarmOrderRows];
  list = list.filter(
    (row) =>
      contains(row.workOrderName, params.workOrderName) &&
      contains(row.siteName, params.siteName) &&
      contains(row.responsiblePerson, params.responsiblePerson) &&
      contains(row.operationMan, params.operationMan) &&
      (!params.workOrderState ||
        row.workOrderState === String(params.workOrderState)) &&
      (!params.workOrderAudit ||
        row.workOrderAudit === String(params.workOrderAudit)),
  );

  return {
    data: list.slice((current - 1) * pageSize, current * pageSize),
    total: list.length,
  };
}

export function getAlarmOrderDetail(id: string): AlarmOrderDetail | null {
  const row = alarmOrderRows.find((item) => item.id === id);
  if (!row) {
    return null;
  }
  const seed = alarmOrderSeedDetails[id];
  return {
    ...row,
    contactOwner: seed?.contactOwner || (hashCode(id) % 2 === 0 ? '李总' : '-'),
    contactPhone:
      seed?.contactPhone || (hashCode(id) % 2 === 0 ? '13572189284' : '-'),
    itemList: seed
      ? buildSeedItems(row, seed.items)
      : buildGeneratedItems(row),
    remark: seed?.remark ?? '',
  };
}

export function auditAlarmOrder(
  id: string,
  audit: string,
  auditRemark: string,
) {
  const row = alarmOrderRows.find((item) => item.id === id);
  if (!row) {
    return null;
  }
  const next = audit === 'REJECT' ? 'REJECT' : 'PASS';
  row.workOrderAudit = next;
  row.workOrderAuditDesc = auditLabel[next];
  row.auditRemark = auditRemark ?? '';
  return row;
}
