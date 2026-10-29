import { eventHandler, getQuery } from 'h3';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiStations, aofeiWorkOrders } from '~/utils/aofei-pages-store';
import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

/**
 * 工单时间线，源站：GET /api/aofei-work-order/v2/workOrder/timeLine/site
 * 入参：siteUuid、date（派单开始时间，含当天）、current、pageSize
 */

const TYPE_DESC: Record<string, string> = {
  ALARM_LOSS_ORDER: '告警消缺单',
  INSPECTION_ORDER: '巡检单',
  STRING_UPHOLD_ORDER: '组串维护单',
};

const STATE_DESC: Record<string, string> = {
  Complete: '已完成',
  PendingAudit: '待审核',
  Processing: '处理中',
  Unstarted: '未开始',
};

const AUDIT_DESC: Record<string, string> = {
  NOTAUDIT: '未审核',
  NOTPASS: '审核不通过',
  PASS: '审核通过',
  PENDINGAUDIT: '待审核',
};

const SITE_UUID_BY_NAME = new Map(
  aofeiStations.map((station) => [station.name, station.uuid]),
);

function normalize(value: string) {
  return String(value ?? '')
    .replaceAll(/[_-]/g, '')
    .toUpperCase();
}

function dateOf(value?: null | string) {
  if (!value) {
    return '';
  }
  const matched = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return matched?.[1] ?? '';
}

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const siteUuid = String(query.siteUuid ?? '');
  const startDate = dateOf(String(query.date ?? '')) || `${new Date().getFullYear()}-01-01`;

  const events = aofeiWorkOrders
    .filter((row) => {
      if (!siteUuid) {
        return false;
      }
      const uuid =
        SITE_UUID_BY_NAME.get(String(row.siteName ?? '')) ??
        `mock-site-${String(row.siteName ?? '')}`;
      const appointDate = dateOf(row.appointTime ?? row.createdDate);
      return uuid === siteUuid && appointDate >= startDate;
    })
    .map((row) => {
      const audit = String(row.workOrderAudit ?? '');
      return {
        appointTime: row.appointTime ?? row.createdDate ?? '',
        id: row.id,
        inspectionType: row.inspectionType ?? null,
        inspectionTypeDesc: row.inspectionType ?? null,
        operationMan: row.operationMan ?? '',
        overdueTime: null,
        remarkPrompt: row.remarkPrompt ?? row.description ?? null,
        responsiblePerson: row.responsiblePerson ?? '',
        siteName: row.siteName ?? '',
        siteUuid: SITE_UUID_BY_NAME.get(String(row.siteName ?? '')) ?? '',
        workOrderAudit: audit,
        workOrderAuditDesc: AUDIT_DESC[normalize(audit)] ?? audit,
        workOrderName: row.workOrderName ?? '',
        workOrderState: row.workOrderState ?? '',
        workOrderStateDesc: STATE_DESC[String(row.workOrderState ?? '')] ?? row.workOrderState ?? '',
        workOrderType: row.workOrderType ?? '',
        workOrderTypeDesc: TYPE_DESC[String(row.workOrderType ?? '')] ?? row.workOrderType ?? '',
      };
    })
    .toSorted(
      (a, b) => new Date(b.appointTime).getTime() - new Date(a.appointTime).getTime(),
    );

  const groups = new Map<string, typeof events>();
  for (const item of events) {
    const date = dateOf(item.appointTime);
    const bucket = groups.get(date) ?? [];
    bucket.push(item);
    groups.set(date, bucket);
  }

  const data = [...groups.entries()]
    .toSorted((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
    .map(([date, items]) => ({ date, events: items }));

  return aofeiSuccess(data, data.length);
});
