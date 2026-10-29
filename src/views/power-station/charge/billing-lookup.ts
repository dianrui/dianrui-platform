/**
 * 账单 / 用电量确认单 本地缓存匹配辅助
 *
 * 详情页优先按 id 拉真实接口，sessionStorage 仅作为列表页跳转时的兜底数据。
 */
export interface StoredRecord {
  id?: string;
  month?: string;
  monthValue?: string;
  station?: string;
  [key: string]: any;
}

export function findBillRecord(
  records: StoredRecord[],
  station: string,
  month: string,
): StoredRecord | undefined {
  return records.find(
    (item) => item?.station === station && item?.month === month,
  );
}

export function findEnergyRecord(
  records: StoredRecord[],
  station: string,
  monthValue: string,
): StoredRecord | undefined {
  return records.find(
    (item) => item?.station === station && item?.monthValue === monthValue,
  );
}
