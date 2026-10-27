import { eventHandler, readBody } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';

interface DictValueRow {
  chargeDate: string;
  chargePerson: string;
  code: string;
  defaulted: string;
  desc: string;
  disabled: string;
  id: string;
  keyId: string;
  remark: string;
  sort: number;
}

const VALUE_SEEDS: Record<string, DictValueRow[]> = {
  bank_type: [
    ['bank-1', '兴业银行', '启用', '默认'],
    ['bank-2', '建设银行', '启用', ''],
    ['bank-3', '交通银行', '启用', ''],
    ['bank-4', '平安银行', '停用', ''],
    ['bank-5', '浦发银行', '启用', ''],
    ['bank-6', '招商银行', '启用', ''],
    ['bank-7', '广东农村信用社', '启用', ''],
  ],
  device_state: [
    ['ds-1', 'Normal', '启用', '默认'],
    ['ds-2', 'Alarm', '启用', ''],
    ['ds-3', 'Offline', '启用', ''],
  ],
  pv_type: [
    ['pv-1', '正常运维型', '启用', '默认'],
    ['pv-2', '等待恢复型', '启用', ''],
    ['pv-3', '伤重弃疗型', '启用', ''],
  ],
  alarm_level: [
    ['al-1', '严重', '启用', ''],
    ['al-2', '重要', '启用', '默认'],
    ['al-3', '一般', '启用', ''],
  ],
};

const KEY_INDEX: Record<string, string> = {
  'dict-001': 'pv_type',
  'dict-002': 'alarm_level',
  'dict-003': 'bank_type',
  'dict-004': 'device_state',
};

function buildRows(keyId: string): DictValueRow[] {
  const code = KEY_INDEX[keyId] ?? keyId;
  const seeds = VALUE_SEEDS[code] ?? [];
  return seeds.map(([id, desc, disabled, defaulted], i) => ({
    chargeDate: '2026-09-01 10:00:00',
    chargePerson: '张伟',
    code: desc === 'Normal' || desc === 'Alarm' || desc === 'Offline' ? desc : `CODE-${String(i + 1).padStart(2, '0')}`,
    defaulted: defaulted ? '1' : '0',
    desc,
    disabled: disabled === '停用' ? '1' : '0',
    id,
    keyId,
    remark: '',
    sort: i + 1,
  }));
}

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const body = (await readBody(event).catch(() => ({}))) ?? {};
  const current = Number(body.current ?? 1);
  const pageSize = Number(body.pageSize ?? 10);
  const keyId = String(body.keyId ?? body.code ?? '');

  let list = buildRows(keyId);
  if (body.desc) {
    const v = String(body.desc).toLowerCase();
    list = list.filter((r) => r.desc.toLowerCase().includes(v));
  }
  if (body.code) {
    const v = String(body.code).toLowerCase();
    list = list.filter((r) => r.code.toLowerCase().includes(v));
  }

  const total = list.length;
  const data = list.slice((current - 1) * pageSize, current * pageSize);

  return aofeiSuccess(data, total);
});
