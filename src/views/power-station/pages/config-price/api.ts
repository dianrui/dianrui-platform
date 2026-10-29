/**
 * 电价维护数据适配层
 *
 * 真实接口（营帐平台 /api/aofei-system-setting）：
 * - 电价：electricityPrice/selectElectricityPrice、selectElectricityPriceById/{id}、
 *         insertElectricityPrice、updateElectricityPriceById、deleteByIds
 * - 电价类型：electricityType/listQueryAll、insert、update、delete/{id}
 * - 区域：electricityPrice/getAllCity
 *
 * 原站请求参数：current / pageSize / electricityType / startTime / endTime / provinceCityNames；
 * 提交字段：name / month / electricityType / additionalFees / whetherToExecute /
 *           tipConfig / peakConfig / flatConfig / valleyConfig / regionUuids；
 * 删除字段：{ ids } 逗号拼接字符串。
 */
import {
  electricityPriceDeleteByIds,
  electricityPriceGetAllCity,
  electricityPriceInsertElectricityPrice,
  electricityPriceSelectElectricityPrice,
  electricityPriceSelectElectricityPriceById,
  electricityPriceUpdateElectricityPriceById,
  electricityTypeDelete,
  electricityTypeInsert,
  electricityTypeListQueryAll,
  electricityTypeUpdate,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

/** 源站表头的两级分类 */
export type PriceCategory = 'BINARY_SYSTEM_KILO_VOLT' | 'UNITARY_SYSTEM_KILO_VOLT';

/** 电价类型（页签） */
export interface PriceTypeConfig {
  category: PriceCategory;
  /** 接口主键，删除/更新类型时使用 */
  id: string;
  name: string;
  sort: number;
  uuid: string;
}

/** 列表行 */
export interface PriceRow {
  /** 政府性基金及附加费用（元/kWh） */
  additionalFees: number;
  /** 应用区域展示文案，多个区域用顿号分隔 */
  area: string;
  category: PriceCategory;
  /** 电价类型 uuid */
  electricityType: string;
  /** 平值电价（元/kWh） */
  flatConfig: number | null;
  /** 电价记录 id */
  id: string;
  /** 执行月份 YYYY-MM */
  month: string;
  name: string;
  /** 峰值电价（元/kWh） */
  peakConfig: number | null;
  /** 已选区域 uuid */
  regionUuids: string[];
  /** 尖值电价（元/kWh） */
  tipConfig: number | null;
  updateTime: string;
  /** 谷值电价（元/kWh） */
  valleyConfig: number | null;
  /** 是否执行尖峰电价 */
  whetherToExecute: '否' | '是';
}

/** 区域树节点（ant-design-vue Tree） */
export interface RegionTreeNode {
  children?: RegionTreeNode[];
  /** 区域 uuid */
  key: string;
  title: string;
}

/** 区域树扁平信息，用于回填勾选、生成电价名称 */
export interface RegionOption {
  /** 所属市，用于自动生成电价名称 */
  cityTitle?: string;
  /** 区/县名称，选中区县时用于自动生成电价名称 */
  districtTitle?: string;
  /** 完整区域名称，如 山西省太原市迎泽区 */
  fullName: string;
  hasChildren: boolean;
  /** 节点 key，即区域 uuid */
  key: string;
  /** 1 省、2 市、3 区/县 */
  level: number;
  /** 所有上级节点 key */
  parentKeys: string[];
  title: string;
}

export interface PriceQuery {
  area?: string;
  current: number;
  /** 电价类型 uuid */
  electricityType?: string;
  /** 执行月份 YYYY-MM */
  month?: string;
  pageSize: number;
}

function toNumber(value: any, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * 只读接口偶发 500（上游 aofei-system-setting 服务短时不可达），
 * 读请求做一次短延迟重试，避免整页空数据。
 */
async function withRetry<T>(
  task: () => Promise<T>,
  times = 2,
  delay = 500,
): Promise<T> {
  let lastError: unknown;
  for (let index = 0; index < times; index += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (index < times - 1) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

/** 价格：数字兜底 null（空值展示为「-」） */
function toPriceOrNull(value: any): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/** 月份统一为 YYYY-MM */
function normalizeMonth(value: any): string {
  const text = String(value ?? '').trim();
  if (!text) {
    return '';
  }
  const matched = /^(\d{4})[-/]?(\d{1,2})/.exec(text);
  if (!matched) {
    return text.slice(0, 7);
  }
  return `${matched[1]}-${String(matched[2]).padStart(2, '0')}`;
}

/** 时间统一为 YYYY-MM-DD HH:mm:ss（缺省时原样返回） */
function normalizeTime(value: any): string {
  const text = String(value ?? '').trim();
  return text.replace('T', ' ').slice(0, 19);
}

/** 尖峰电价：兼容 boolean / 'true' / 1 / 是 等写法 */
function toYesNo(value: any): '否' | '是' {
  if (value === true || value === 1) {
    return '是';
  }
  const text = String(value ?? '').trim().toLowerCase();
  return ['1', 'true', 'y', 'yes', '是'].includes(text) ? '是' : '否';
}

function toYesNoValue(value: any): boolean {
  return toYesNo(value) === '是';
}

/** 区域展示文案：兼容字符串 / 数组 */
function normalizeArea(value: any, regionUuids: string[], nameMap: Map<string, string>) {
  if (Array.isArray(value)) {
    const text = value.filter(Boolean).join('、');
    if (text) {
      return text;
    }
  }
  const text = String(value ?? '').trim();
  if (text) {
    return text;
  }
  return regionUuids
    .map((uuid) => nameMap.get(uuid) ?? '')
    .filter(Boolean)
    .join('、');
}

/** 接口行 -> 页面行模型 */
export function mapPrice(
  raw: any,
  types: PriceTypeConfig[],
  nameMap: Map<string, string>,
): PriceRow {
  const electricityType = String(raw?.electricityType ?? raw?.electricitytype ?? '');
  const category =
    types.find((item) => item.uuid === electricityType)?.category ??
    (String(raw?.category ?? '') === 'UNITARY_SYSTEM_KILO_VOLT'
      ? 'UNITARY_SYSTEM_KILO_VOLT'
      : 'BINARY_SYSTEM_KILO_VOLT');
  const regionUuids = Array.isArray(raw?.regionUuids)
    ? raw.regionUuids.map((item: any) => String(item))
    : Array.isArray(raw?.uuid)
      ? raw.uuid.map((item: any) => String(item))
      : [];

  return {
    additionalFees: toNumber(raw?.additionalFees),
    area: normalizeArea(raw?.provinceCityNames, regionUuids, nameMap),
    category,
    electricityType,
    flatConfig: toPriceOrNull(raw?.flatConfig),
    id: String(raw?.id ?? ''),
    month: normalizeMonth(raw?.month),
    name: String(raw?.name ?? ''),
    peakConfig: toPriceOrNull(raw?.peakConfig),
    regionUuids,
    tipConfig: toPriceOrNull(raw?.tipConfig),
    updateTime: normalizeTime(raw?.changeddate ?? raw?.updateTime ?? raw?.createddate),
    valleyConfig: toPriceOrNull(raw?.valleyConfig),
    whetherToExecute: toYesNo(raw?.whetherToExecute),
  };
}

/** 页面模型 -> 接口提交体 */
export function toPricePayload(row: Partial<PriceRow>) {
  return {
    additionalFees: toNumber(row.additionalFees),
    electricityType: row.electricityType ?? '',
    flatConfig: toPriceOrNull(row.flatConfig),
    month: row.month ?? '',
    name: (row.name ?? '').trim(),
    peakConfig: toPriceOrNull(row.peakConfig),
    regionUuids: row.regionUuids ?? [],
    tipConfig: toPriceOrNull(row.tipConfig),
    valleyConfig: toPriceOrNull(row.valleyConfig),
    whetherToExecute: toYesNoValue(row.whetherToExecute),
  };
}

/** 分页查询电价 */
export async function queryPrices(
  params: PriceQuery,
  types: PriceTypeConfig[],
  nameMap: Map<string, string>,
): Promise<{ items: PriceRow[]; total: number }> {
  const query: Record<string, any> = {
    current: params.current,
    pageSize: params.pageSize,
  };
  if (params.electricityType) {
    query.electricityType = params.electricityType;
  }
  if (params.month) {
    // 源站按月区间查询，页面只有单月筛选
    query.startTime = params.month;
    query.endTime = params.month;
  }
  if (params.area) {
    query.provinceCityNames = params.area;
  }

  const result = await withRetry(() =>
    fetchPage<PriceRow>(
      electricityPriceSelectElectricityPrice,
      query,
      (raw) => mapPrice(raw, types, nameMap),
    ),
  );
  return result;
}

/** 按 id 查询电价详情（编辑回填区域用） */
export async function fetchPriceDetail(
  id: string,
  types: PriceTypeConfig[],
  nameMap: Map<string, string>,
): Promise<null | PriceRow> {
  const data: any = await electricityPriceSelectElectricityPriceById(id, {}, {});
  if (!data) {
    return null;
  }
  return mapPrice(data, types, nameMap);
}

/** 新增电价 */
export async function createPrice(row: Partial<PriceRow>) {
  return electricityPriceInsertElectricityPrice(toPricePayload(row), {}, {});
}

/** 更新电价 */
export async function updatePrice(id: string, row: Partial<PriceRow>) {
  return electricityPriceUpdateElectricityPriceById(
    { ...toPricePayload(row), id },
    {},
    {},
  );
}

/** 删除电价（源站把 id 逗号拼接后放在 ids 里） */
export async function deletePrices(ids: string[]) {
  const valid = ids.filter(Boolean);
  if (valid.length === 0) {
    return null;
  }
  return electricityPriceDeleteByIds({ ids: valid.join(',') }, {}, {});
}

/* -------------------------------- 电价类型 -------------------------------- */

/** 全量电价类型（接口按分类过滤也可，这里一次取全量后按分类分组） */
export async function fetchPriceTypes(
  category?: PriceCategory,
): Promise<PriceTypeConfig[]> {
  const params: Record<string, any> = {};
  if (category) {
    params.electricityType = category;
  }
  const data: any = await withRetry(() =>
    electricityTypeListQueryAll(params, {}),
  );
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows
    .map((raw) => ({
      category: (String(raw?.electricityType ?? '') === 'UNITARY_SYSTEM_KILO_VOLT'
        ? 'UNITARY_SYSTEM_KILO_VOLT'
        : 'BINARY_SYSTEM_KILO_VOLT') as PriceCategory,
      id: String(raw?.id ?? ''),
      name: String(raw?.name ?? ''),
      sort: toNumber(raw?.sort, 1),
      uuid: String(raw?.uuid ?? ''),
    }))
    .filter((item) => item.uuid && item.name);
}

/** 新增电价类型 */
export async function createPriceType(input: {
  category: PriceCategory;
  name: string;
  sort: number;
}) {
  return electricityTypeInsert(
    {
      electricityType: input.category,
      name: input.name,
      sort: input.sort,
    },
    {},
    {},
  );
}

/** 更新电价类型 */
export async function updatePriceType(input: PriceTypeConfig) {
  return electricityTypeUpdate(
    {
      electricityType: input.category,
      id: input.id,
      name: input.name,
      sort: input.sort,
      uuid: input.uuid,
    },
    {},
    {},
  );
}

/** 删除电价类型 */
export async function removePriceType(id: string) {
  return electricityTypeDelete(id, {}, {}, {});
}

/* --------------------------------- 区域树 --------------------------------- */

function childrenOf(node: any): any[] {
  return Array.isArray(node?.children) ? node.children : [];
}

/**
 * 区域树：getAllCity 返回省 -> 市 -> 区县 三级，
 * 该账号下区县层为空字符串（未配置），因此实际渲染为省 / 市两级。
 */
export async function fetchRegionTree(): Promise<{
  nameMap: Map<string, string>;
  options: RegionOption[];
  tree: RegionTreeNode[];
}> {
  const data: any = await withRetry(() => electricityPriceGetAllCity({}, {}));
  const provinces: any[] = Array.isArray(data) ? data : [];

  const options: RegionOption[] = [];
  const nameMap = new Map<string, string>();
  const tree: RegionTreeNode[] = [];

  function build(
    nodes: any[],
    parentKeys: string[],
    level: number,
    parentName: string,
    cityTitle?: string,
  ): RegionTreeNode[] {
    return nodes
      .filter((node) => node && node.uuid)
      .map((node) => {
        const key = String(node.uuid);
        const title = String(node.regionname ?? '').trim();
        const fullName = `${parentName}${title}`;
        const children = childrenOf(node);
        const nodeChildren =
          level < 3 && children.length > 0
            ? build(
                children,
                [...parentKeys, key],
                level + 1,
                fullName,
                level === 2 ? title : cityTitle,
              )
            : [];

        nameMap.set(key, fullName);
        options.push({
          cityTitle,
          districtTitle: level === 3 ? title : undefined,
          fullName,
          hasChildren: nodeChildren.length > 0,
          key,
          level,
          parentKeys,
          title,
        });

        return {
          children: nodeChildren.length > 0 ? nodeChildren : undefined,
          key,
          title,
        };
      });
  }

  tree.push(...build(provinces, [], 1, ''));

  return { nameMap, options, tree };
}

/** 一次取全部（导出用） */
export async function queryAllPrices(
  params: Omit<PriceQuery, 'current' | 'pageSize'>,
  types: PriceTypeConfig[],
  nameMap: Map<string, string>,
) {
  return queryPrices({ ...params, current: 1, pageSize: 1000 }, types, nameMap);
}

