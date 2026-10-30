import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import {
  aofeiWorkOrderPersons,
  aofeiWorkOrders,
} from '~/utils/aofei-pages-store';

function resolvePersonName(value: unknown) {
  if (!value) {
    return undefined;
  }
  const key = String(value);
  const person = aofeiWorkOrderPersons.find((item) => item.uuid === key);
  if (person) {
    return person.fullName;
  }
  return aofeiWorkOrderPersons.some((item) => item.fullName === key)
    ? key
    : undefined;
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  if (body.siteUuid && !body.id) {
    return aofeiSuccess({ success: true });
  }
  const row = aofeiWorkOrders.find((w) => w.id === String(body.id ?? ''));
  if (!row) {
    return aofeiError('工单不存在');
  }
  if (row.workOrderState === 'Complete') {
    return aofeiError('工单已完成，无法转派');
  }

  const responsiblePerson = resolvePersonName(
    body.userUuid ?? body.responsiblePersonUuid,
  );
  if (!responsiblePerson) {
    return aofeiError('请选择工作负责人');
  }

  row.responsiblePerson = responsiblePerson;

  const operationMan = resolvePersonName(body.operationManUuid);
  if (operationMan) {
    row.operationMan = operationMan;
  }

  return aofeiSuccess(row);
});
