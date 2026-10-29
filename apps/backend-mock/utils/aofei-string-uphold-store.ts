/**
 * 组串维护单详情 mock 数据：异常组串列表 + 业主信息/建议的编辑覆盖。
 * 结构对齐 gfgj.aofeine.com `orderStringUphold/{id}` 返回。
 */

import type { AofeiWorkOrderRow } from './aofei-pages-store';

export interface AofeiStringUpholdItem {
  attachmentUrlList: string[];
  checkResult: null | string;
  checkResultDesc: null | string;
  checkResultRemark: string;
  id: string;
  inverterName: string;
  inverterSn: string;
  pvType: null | string;
  pvTypeDesc: null | string;
  serviceHours: number;
  showUrlList: string[];
  stringHealthLevel: number;
  stringHealthLevelDesc: string;
  stringName: string;
  workOrderId: string;
}

export interface AofeiStringUpholdOverride {
  contactOwner: string;
  contactPhone: string;
  remark: string;
}

export const AOFEI_STRING_CHECK_RESULT_DESC: Record<string, string> = {
  A: '接线脱落',
  B: '污染严重',
  C: '遮挡',
  D: '设备故障',
  E: '其他（说明）',
};

const HEALTH_DESC: Record<number, string> = {
  0: '未发电',
  1: '不合格',
  2: '合格',
  3: '良好',
  4: '优秀',
};

const OWNERS = [
  { name: '苏仰金', phone: '15960466708' },
  { name: '赵丽娟', phone: '15891388831' },
  { name: '陈志强', phone: '13800138000' },
  { name: '林美玲', phone: '13912345678' },
];

const PHOTOS = [
  '/sites/aofeine/devops/alarm/photo-1.jpg',
  '/sites/aofeine/devops/alarm/photo-2.jpg',
  '/sites/aofeine/devops/alarm/photo-3.jpg',
  '/sites/aofeine/devops/alarm/photo-4.jpg',
];

const INVERTERS = [
  { name: 'NB01', sn: 'AL_X3F120KA011002', strings: ['PV2', 'PV10', 'PV18', 'PV24'] },
  { name: 'NB02', sn: 'AL_X3F120KA011003', strings: ['PV8', 'PV16', 'PV23'] },
  { name: 'NB03', sn: 'AL_X3F120KA011004', strings: ['PV6', 'PV12', 'PV16'] },
];

const itemStore = new Map<string, AofeiStringUpholdItem[]>();
const overrideStore = new Map<string, AofeiStringUpholdOverride>();

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) % 1_000_000_007;
  }
  return hash;
}

function round(value: number, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function getStringUpholdOverride(orderId: string) {
  let override = overrideStore.get(orderId);
  if (!override) {
    const seed = hashString(orderId);
    const owner = OWNERS[seed % OWNERS.length]!;
    override = {
      contactOwner: owner.name,
      contactPhone: owner.phone,
      remark: '',
    };
    overrideStore.set(orderId, override);
  }
  return override;
}

export function setStringUpholdOverride(
  orderId: string,
  patch: Partial<AofeiStringUpholdOverride>,
) {
  const override = getStringUpholdOverride(orderId);
  Object.assign(override, patch);
  return override;
}

export function getStringUpholdCapacity(orderId: string) {
  const seed = hashString(orderId);
  const installCapacity = round(220 + (seed % 400) + 0.43, 2);
  return {
    installCapacity,
    serviceHoursYear: round(700 + (seed % 260) + 0.19, 2),
    totalCapacity: Math.round(installCapacity - 1.43),
  };
}

export function getStringUpholdItems(orderId: string, completed: boolean) {
  let items = itemStore.get(orderId);
  if (!items) {
    const seed = hashString(orderId);
    let index = 0;
    items = [];
    for (const [groupIndex, inverter] of INVERTERS.entries()) {
      for (const [rowIndex, stringName] of inverter.strings.entries()) {
        const healthLevel = completed
          ? [0, 1, 1, 1, 2, 2][(index + seed) % 6]!
          : 0;
        const checkResult = completed
          ? ['A', 'B', 'C', 'D', 'E'][(index + groupIndex) % 5]!
          : null;
        const photo = PHOTOS[(index + seed) % PHOTOS.length]!;
        items.push({
          attachmentUrlList: completed ? [photo] : [],
          checkResult,
          checkResultDesc: checkResult
            ? AOFEI_STRING_CHECK_RESULT_DESC[checkResult]!
            : null,
          checkResultRemark: '',
          id: `${orderId}-${index + 1}`,
          inverterName: inverter.name,
          inverterSn: inverter.sn,
          pvType: completed ? 'NORMAL' : null,
          pvTypeDesc: completed ? '正常运维型' : null,
          serviceHours: completed ? round(0.12 * (rowIndex + 1) + (seed % 7) / 100) : 0,
          showUrlList: completed ? [photo] : [],
          stringHealthLevel: healthLevel,
          stringHealthLevelDesc: HEALTH_DESC[healthLevel]!,
          stringName,
          workOrderId: orderId,
        });
        index += 1;
      }
    }
    itemStore.set(orderId, items);
  }
  return items;
}

const STATE_DESC: Record<string, string> = {
  Complete: '已完成',
  PendingAudit: '待审核',
  Processing: '处理中',
  Unstarted: '未开始',
};

const AUDIT_DESC: Record<string, string> = {
  NotAudit: '未审核',
  NotPass: '审核驳回',
  Pass: '审核通过',
};

/** 组装组串维护单详情（订单字段 + 异常组串列表） */
export function buildStringUpholdDetail(row: AofeiWorkOrderRow) {
  const override = getStringUpholdOverride(row.id);
  const capacity = getStringUpholdCapacity(row.id);
  const completed = ['Complete', 'PendingAudit'].includes(row.workOrderState);
  const reportDate = String(row.createdDate ?? '').slice(0, 10);

  return {
    ...row,
    ...capacity,
    appointTime: row.createdDate,
    contactOwner: override.contactOwner,
    contactPhone: override.contactPhone,
    data: getStringUpholdItems(row.id, completed),
    gridConnectionDate: '2024-12-16 00:00:00',
    remark: override.remark,
    reportEndTime: reportDate,
    reportStartTime: reportDate,
    workOrderAuditDesc: AUDIT_DESC[row.workOrderAudit] ?? '',
    workOrderStateDesc: STATE_DESC[row.workOrderState] ?? row.workOrderState,
  };
}

