import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const row = aofeiWorkOrders.find((w) => w.id === String(body.id ?? ''));
  if (!row) {
    return aofeiError('工单不存在');
  }
  if (row.workOrderState === 'Complete') {
    return aofeiError('工单已完成，无法延期');
  }

  const extensionStartTime = String(body.extensionStartTime ?? '');
  const extensionEndTime = String(body.extensionEndTime ?? '');
  const extensionRemark = String(body.extensionRemark ?? '').trim();

  if (!extensionStartTime || !extensionEndTime) {
    return aofeiError('请选择延期时间');
  }
  if (extensionStartTime >= extensionEndTime) {
    return aofeiError('开始时间不能等于或晚于结束时间');
  }
  if (!extensionRemark) {
    return aofeiError('请输入延期原因');
  }

  row.extensionStartTime = extensionStartTime;
  row.extensionEndTime = extensionEndTime;
  row.extensionRemark = extensionRemark;

  return aofeiSuccess(row);
});
