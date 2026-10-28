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

function normalizeBanks(input: any) {
  if (!Array.isArray(input)) {
    return [];
  }
  return input.map((bank: any, index: number) => ({
    bankAccount: String(bank?.bankAccount ?? ''),
    bankType: String(bank?.bankType ?? ''),
    id: Number(bank?.id) || index + 1,
  }));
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
    const banks =
      body.banks === undefined ? row.banks : normalizeBanks(body.banks);
    Object.assign(row, {
      account: banks[0]?.bankAccount ?? '',
      bankType: banks[0]?.bankType ?? '',
      banks,
      code: body.code ?? row.code,
      createrName: body.createrName ?? row.createrName,
      energyCompanyName: body.energyCompanyName ?? row.energyCompanyName,
      name: body.name ?? row.name,
      number: body.number ?? row.number,
      organParentName: body.energyCompanyName ?? row.organParentName,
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
  const banks = normalizeBanks(body.banks);
  const row = {
    account: banks[0]?.bankAccount ?? '',
    bankType: banks[0]?.bankType ?? '',
    banks,
    code: String(body.code ?? ''),
    createrName: String(body.createrName ?? body.submitter ?? ''),
    createdDate: today(),
    energyCompanyName: String(body.energyCompanyName ?? ''),
    name: String(body.name ?? ''),
    number: Number(body.number) || seq,
    organParentName: String(body.energyCompanyName ?? '奥伏能源集团'),
    status: '正常',
    submitter: String(body.submitter ?? ''),
    taxpayerNum: String(body.taxpayerNum ?? ''),
  };
  rows.unshift(row);
  return aofeiSuccess(row);
});
