import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiError, aofeiSuccess } from '~/utils/aofei-store';
import { aofeiSettlementOrganRows } from '~/utils/aofei-pages-store';

function today() {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const rows: any[] = aofeiSettlementOrganRows;
  const originalCode = String(body.originalCode ?? '').trim();

  if (originalCode) {
    const row = rows.find((r) => r.code === originalCode);
    if (!row) {
      return aofeiError('结算组织不存在');
    }
    Object.assign(row, {
      code: body.code ?? row.code,
      createrName: body.createrName ?? row.createrName,
      energyCompanyName: body.energyCompanyName ?? row.energyCompanyName,
      name: body.name ?? row.name,
      organParentName:
        body.energyCompanyName ?? row.energyCompanyName ?? row.organParentName,
      submitter: body.submitter ?? row.submitter,
      taxpayerNum: body.taxpayerNum ?? row.taxpayerNum,
    });
    return aofeiSuccess(row);
  }

  if (rows.some((r) => r.code === body.code)) {
    return aofeiError('组织编码已存在');
  }

  const seq =
    rows.reduce((max, row) => Math.max(max, Number(row.number) || 0), 0) + 1;
  const row = {
    account: '',
    bankType: '',
    code: String(body.code ?? ''),
    createrName: String(body.createrName ?? ''),
    createdDate: today(),
    energyCompanyName: String(body.energyCompanyName ?? ''),
    name: String(body.name ?? ''),
    number: seq,
    organParentName: String(body.energyCompanyName ?? ''),
    status: '正常',
    submitter: String(body.submitter ?? ''),
    taxpayerNum: String(body.taxpayerNum ?? ''),
  };
  rows.unshift(row);
  return aofeiSuccess(row);
});
