import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';
import { queryAlarmOrders } from '~/utils/aofei-alarm-store';

/**
 * 工单分页查询（GET）。
 *
 * 原站告警消缺工单页使用 `GET /v2/workOrder/getWorkOrder?workOrderType=ALARM_LOSS_ORDER`，
 * 这里对该类型返回真实告警消缺工单；其他类型沿用页面内的既有 mock 数据，
 * 避免与 POST 版本的行为不一致。
 */
export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event) as Record<string, any>;

  if (String(query.workOrderType ?? '') === 'ALARM_LOSS_ORDER') {
    const { data, total } = queryAlarmOrders(query);
    return aofeiSuccess(data, total);
  }

  const current = Number(query.current ?? 1);
  const pageSize = Number(query.pageSize ?? 10);
  const contains = (value: unknown, keyword: unknown) =>
    !keyword ||
    String(value ?? '')
      .toLowerCase()
      .includes(String(keyword).toLowerCase());

  const list = aofeiWorkOrders.filter(
    (row: Record<string, any>) =>
      contains(row.workOrderName, query.workOrderName) &&
      contains(row.siteName, query.siteName) &&
      (!query.workOrderState ||
        String(row.workOrderState) === String(query.workOrderState)) &&
      (!query.workOrderAudit ||
        String(row.workOrderAudit) === String(query.workOrderAudit)) &&
      (!query.workOrderType ||
        String(row.workOrderType) === String(query.workOrderType)),
  );

  return aofeiSuccess(
    list.slice((current - 1) * pageSize, current * pageSize),
    list.length,
  );
});
