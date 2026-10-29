import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiWorkOrders } from '~/utils/aofei-pages-store';
import {
  AOFEI_STRING_CHECK_RESULT_DESC,
  buildStringUpholdDetail,
  getStringUpholdItems,
  setStringUpholdOverride,
} from '~/utils/aofei-string-uphold-store';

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

  setStringUpholdOverride(row.id, {
    contactOwner: String(body.contactOwner ?? ''),
    contactPhone: String(body.contactPhone ?? ''),
    remark: String(body.remark ?? ''),
  });

  const items = getStringUpholdItems(
    row.id,
    ['Complete', 'PendingAudit'].includes(row.workOrderState),
  );
  for (const update of Array.isArray(body.list) ? body.list : []) {
    const item = items.find((entry) => entry.id === String(update?.id ?? ''));
    if (!item) {
      continue;
    }
    const checkResult = update.checkResult ? String(update.checkResult) : null;
    item.checkResult = checkResult;
    item.checkResultDesc = checkResult
      ? (AOFEI_STRING_CHECK_RESULT_DESC[checkResult] ?? null)
      : null;
    item.checkResultRemark = String(update.checkResultRemark ?? '');
    const attachments = Array.isArray(update.attachmentUrlList)
      ? update.attachmentUrlList.map((url: unknown) => String(url)).filter(Boolean)
      : [];
    item.attachmentUrlList = attachments;
    item.showUrlList = attachments;
  }

  return aofeiSuccess(buildStringUpholdDetail(row));
});
