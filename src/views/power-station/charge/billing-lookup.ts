export interface BillingLookupRow {
  flat: number;
  peak: number;
  status: string;
  timeout: string;
  tip: number;
  total: number;
  valley: number;
}

export const BILLING_LOOKUP: Record<string, BillingLookupRow> = {
  '清众数谷|2026-09': {
    flat: 2051.07,
    peak: 1407.63,
    status: '待确认',
    timeout: '否',
    tip: 0,
    total: 4860.65,
    valley: 1401.95,
  },
  '山西和利科技印务有限责任公司|2026-09': {
    flat: 4830.84,
    peak: 5595.37,
    status: '待确认',
    timeout: '否',
    tip: 0,
    total: 9411.57,
    valley: -1014.65,
  },
  '清众数谷|2026-08': {
    flat: 2523.78,
    peak: 1745.35,
    status: '待确认',
    timeout: '否',
    tip: 68.29,
    total: 5917.64,
    valley: 1580.22,
  },
  '山西和利科技印务有限责任公司|2026-08': {
    flat: 9606.17,
    peak: 6926.09,
    status: '待确认',
    timeout: '否',
    tip: 273.02,
    total: 20814.82,
    valley: 4009.54,
  },
  '清众数谷|2026-07': {
    flat: 2739.87,
    peak: 2154.82,
    status: '待确认',
    timeout: '否',
    tip: 129.94,
    total: 6873.54,
    valley: 1848.92,
  },
  '山西和利科技印务有限责任公司|2026-07': {
    flat: 10332.34,
    peak: 8487.4,
    status: '待确认',
    timeout: '否',
    tip: 509.94,
    total: 24909.37,
    valley: 5579.69,
  },
  '山西和利科技印务有限责任公司|2026-06': {
    flat: 8343.61,
    peak: 9275.74,
    status: '待确认',
    timeout: '否',
    tip: -22.27,
    total: 18399.07,
    valley: 801.99,
  },
  '清众数谷|2026-06': {
    flat: 2710.43,
    peak: 2420.77,
    status: '待确认',
    timeout: '否',
    tip: 0,
    total: 6974.63,
    valley: 1843.43,
  },
  '山西和利科技印务有限责任公司|2026-05': {
    flat: 7263.75,
    peak: 7263,
    status: '待确认',
    timeout: '是',
    tip: 0,
    total: 12417.43,
    valley: -2109.33,
  },
};

export function findBillingLookup(station: string, month: string) {
  return BILLING_LOOKUP[`${station}|${month}`];
}
