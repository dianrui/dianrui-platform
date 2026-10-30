import { requestClient } from '#/api/request';

/**
 * 运维（工单）管理 API，路径与 public.aofeine.com 原站保持一致
 */

const WORK_ORDER_URL = '/aofei-work-order/v2/workOrder/getWorkOrder';
const MAINTENANCE_URL = '/aofei-work-order/WorkOrder/workOrder/listRecord';
const WORK_ORDER_DETAIL_URL = '/aofei-work-order/v2/workOrder';

export namespace DevOpsApi {
  /** 巡检项目（巡检单详情） */
  export interface InspectionItem {
    attachmentUrlList?: string[];
    /** 检查结果：正常 / 异常 */
    checkResult?: null | string;
    /** 检查结果编码：normal / exception */
    checkResultCode?: null | string;
    checkResultRemark?: null | string;
    /** 检查范围（具体巡检项） */
    checkItem?: string;
    /** 巡检项目（巡检类型） */
    checkType?: string;
    id: string;
    remark?: string;
    showUrlList?: string[];
    [key: string]: any;
  }

  /** 工单列表行 */
  export interface WorkOrderRow {
    actualProcessingEndTime: string;
    actualProcessingStartTime: string;
    /** 派单时间 */
    appointTime?: string;
    /** 业主名 */
    contactOwner?: string;
    /** 业主电话 */
    contactPhone?: string;
    createPerson: string;
    createdDate: string;
    description: string;
    /** 延期结束时间 */
    extensionEndTime?: string;
    /** 延期原因 */
    extensionRemark?: string;
    /** 延期开始时间 */
    extensionStartTime?: string;
    id: string;
    /** 巡检类型 */
    inspectionType?: string;
    /** 巡检项目列表 */
    itemList?: InspectionItem[];
    operationMan: string;
    /** 业主（联系人）电话 */
    phone?: string;
    /** 区域 id */
    regionId?: number;
    /** 备注 */
    remark?: string;
    /** 摘要 */
    remarkPrompt?: string;
    responsiblePerson: string;
    /** 屋顶结构 */
    roofStructure?: null | string;
    siteName: string;
    workOrderAudit: string;
    workOrderName: string;
    workOrderState: string;
    workOrderStepState: string;
    workOrderType: string;
    [key: string]: any;
  }

  /** 运维人员（工作负责人 / 接单人） */
  export interface WorkOrderPerson {
    fullName: string;
    uuid: string;
    [key: string]: any;
  }

  /** 组串维护单 - 异常组串行 */
  export interface StringUpholdItem {
    /** 运维可行性 */
    pvType?: null | string;
    pvTypeDesc?: null | string;
    /** 附件相对地址 */
    attachmentUrlList?: string[];
    /** 检查结果 A-E */
    checkResult?: null | string;
    checkResultDesc?: null | string;
    checkResultRemark?: string;
    id: string;
    inverterName: string;
    inverterSn: string;
    serviceHours: number;
    /** 附件预览地址 */
    showUrlList?: string[];
    /** 组串健康度 0-4 */
    stringHealthLevel: number;
    stringHealthLevelDesc?: string;
    stringName: string;
    [key: string]: any;
  }

  /** 组串维护单详情 */
  export interface StringUpholdDetail extends WorkOrderRow {
    /** 异常组串列表 */
    data: StringUpholdItem[];
    /** 并网日期 */
    gridConnectionDate?: string;
    /** 装机容量 */
    installCapacity?: number;
    /** 报告结束时间 */
    reportEndTime?: string;
    /** 报告开始时间 */
    reportStartTime?: string;
    /** 年满发小时 */
    serviceHoursYear?: number;
    /** 组串容量 */
    totalCapacity?: number;
  }

  /** 组串维护单保存入参 */
  export interface StringUpholdUpdatePayload {
    contactOwner?: string;
    contactPhone?: string;
    id: string;
    list: Array<{
      attachmentUrlList: string[];
      checkResult?: null | string;
      checkResultRemark?: string;
      id: string;
    }>;
    remark?: string;
  }

  /** 转派工单入参 */
  export interface WorkOrderAppointPayload {
    id: string;
    /** 接单人 uuid */
    operationManUuid?: string;
    /** 工作负责人 uuid */
    userUuid?: string;
  }

  /** 延期工单入参 */
  export interface WorkOrderExtensionPayload {
    extensionEndTime: string;
    extensionRemark: string;
    extensionStartTime: string;
    id: string;
  }

  /** 工单保存入参 */
  export interface WorkOrderPayload {
    actualProcessingEndTime?: string;
    actualProcessingStartTime?: string;
    /** 业主名 */
    contactOwner?: string;
    /** 业主电话 */
    contactPhone?: string;
    description?: string;
    id?: string;
    /** 巡检类型 */
    inspectionType?: string;
    /** 巡检项目列表 */
    itemList?: InspectionItem[];
    operationMan?: string;
    /** 备注 */
    remark?: string;
    /** 摘要 */
    remarkPrompt?: string;
    responsiblePerson?: string;
    /** 屋顶结构 */
    roofStructure?: null | string;
    siteName?: string;
    workOrderName: string;
    workOrderState?: string;
    workOrderType?: string;
  }

  /** 工单分页查询参数 */
  export interface WorkOrderPageParams {
    current: number;
    pageSize: number;
    inspectionType?: string;
    siteName?: string;
    workOrderAudit?: string;
    workOrderName?: string;
    workOrderState?: string;
    workOrderType?: string;
  }

  /** 工单分页响应（原始 envelope） */
  export interface WorkOrderPageBody {
    code: number;
    data: WorkOrderRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 巡检记录列表行 */
  export interface MaintenanceRow {
    chargePerson: string;
    completeTime: string;
    createPerson: string;
    createdDate: string;
    name: string;
    number: string;
    siteNames: string;
    startTime: string;
    workOrderState: string;
    workOrderTypeUuid: string;
    [key: string]: any;
  }

  /** 巡检记录分页查询参数 */
  export interface MaintenancePageParams {
    current: number;
    pageSize: number;
    name?: string;
    number?: string;
    workOrderState?: string;
  }

  /** 巡检记录分页响应（原始 envelope） */
  export interface MaintenancePageBody {
    code: number;
    data: MaintenanceRow[];
    msg: string;
    success: boolean;
    total: number;
  }

  /** 巡检单检查项保存入参（原站 OrderInspectionUpdateDTO 的 itemList 元素） */
  export interface InspectionUpdateItem {
    /** 附件相对地址（保持详情里返回的值） */
    attachmentUrlList?: string[];
    /** 检查结果字典 id：正常 1 / 异常 2 */
    checkResultId?: null | number;
    /** 异常原因，仅检查结果为异常时提交 */
    checkResultRemark?: string;
    id: string;
  }

  /** 巡检单保存入参（POST /orderInspection/update） */
  export interface InspectionOrderUpdatePayload {
    cleanTimeEnd?: null | string;
    /** 清洗开始时间，仅电站清洗类型使用 */
    cleanTimeStart?: null | string;
    contactOwner?: string;
    contactPhone?: string;
    id: string;
    itemList: InspectionUpdateItem[];
    remark?: string;
  }

  /** 巡检单审核入参（POST /orderInspection/audit） */
  export interface InspectionOrderAuditPayload {
    /** PASS 通过 / NOT_PASS 不通过 */
    audit: 'NOT_PASS' | 'PASS';
    /** 审核备注，不通过时必填 */
    auditRemark?: string;
    id: string;
  }

  /** 巡检单新建入参（POST /orderInspection/create） */
  export interface InspectionOrderCreatePayload {
    /** 自定义检查范围：巡检类型 id → 检查范围名称列表（漏水 / 厂房拆装） */
    addItemMap?: Record<string, string[]>;
    attachmentUrlList?: string[];
    /** 巡检类型 dict code，如 assist_in_investigation */
    inspectionType: string;
    /** 巡检项目 dict id 列表 */
    itemIdList?: string[];
    /** 关联工单 */
    lnkWorkOrderId?: null | string;
    /** 接单人 uuid */
    operationManUuid: string;
    /** 省份区域 id（电站节点的 parentuuid） */
    regionId: string;
    /** 摘要 */
    remarkPrompt?: string;
    /** 工作负责人 uuid */
    responsiblePersonUuid: string;
    /** 屋顶结构 dict id */
    roofStructureId?: null | string;
    siteName: string;
    siteUuid: string;
    /** 批量新建时的其余电站 uuid */
    siteUuidList?: string[];
  }

  /** 字典值 */
  export interface DictValue {
    code: string;
    desc: string;
    id: number;
    remark?: null | string;
  }

  /** 字典 key（含字典值 / 子节点） */
  export interface DictKey {
    children?: DictNode[];
    code: string;
    desc: string;
    id: number | string;
    parentId?: number | string;
    valueList?: DictValue[] | null;
  }

  /** 字典树节点 */
  export interface DictNode {
    children?: DictNode[] | null;
    code: string;
    desc: string;
    id: number | string;
    valueList?: DictValue[] | null;
  }
}

/** 分页查询工单列表（返回原始 body，保留 total） */
export async function getWorkOrderPage(params: DevOpsApi.WorkOrderPageParams) {
  // 原站：GET + query（POST 会 405）；workOrderType 是枚举且必填，缺省会 500
  return requestClient.get<DevOpsApi.WorkOrderPageBody>(WORK_ORDER_URL, {
    params: { ...params, workOrderType: params.workOrderType || 'ALARM_LOSS_ORDER' },
    responseReturn: 'body',
  });
}

/** 分页查询巡检记录列表（返回原始 body，保留 total） */
export async function getMaintenancePage(
  params: DevOpsApi.MaintenancePageParams,
) {
  // 原站为 GET，POST 会 405
  return requestClient.get<DevOpsApi.MaintenancePageBody>(MAINTENANCE_URL, {
    params,
    responseReturn: 'body',
  });
}

/**
 * 详情接口路径段
 *
 * 原站没有通用的 GET /v2/workOrder/{id}（会 404），详情按工单类型拆分：
 *  - 巡检单     GET /v2/workOrder/orderInspection/{id}
 *  - 告警消缺单 GET /v2/workOrder/orderInverterAlarm/{id}
 *  - 组串维护单 GET /v2/workOrder/orderStringUphold/{id}
 */
const DETAIL_SEGMENT: Record<string, string> = {
  ALARM_LOSS_ORDER: 'orderInverterAlarm',
  INSPECTION_ORDER: 'orderInspection',
  STRING_UPHOLD_ORDER: 'orderStringUphold',
};

/** 工单类型对应的详情路径段 */
export function getDetailSegment(workOrderType?: null | string) {
  return DETAIL_SEGMENT[String(workOrderType ?? '')] ?? '';
}

/** 工单详情（必须传工单类型，因为原站按类型分接口） */
export async function getWorkOrderDetail(
  id: string,
  workOrderType?: null | string,
) {
  const segment = getDetailSegment(workOrderType);
  if (!segment) {
    throw new Error(`未知的工单类型：${workOrderType ?? '(空)'}`);
  }
  return requestClient.get<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/${segment}/${id}`,
  );
}

/** 巡检单详情 */
export async function getInspectionOrderDetail(id: string) {
  return requestClient.get<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/orderInspection/${id}`,
  );
}

/**
 * 新增/更新工单
 *
 * @deprecated 原站没有 `/v2/workOrder/save`（会 404）。请按工单类型改用
 * `updateInspectionOrder` / `updateStringUphold` 等具体接口；本函数仅保留给
 * 尚未接通的通用编辑页。
 */
export async function saveWorkOrder(data: DevOpsApi.WorkOrderPayload) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/save`,
    data,
  );
}

/**
 * 审核工单
 *
 * @deprecated 原站没有 `/v2/workOrder/audit`（会 404）。请改用
 * `auditInspectionOrder` / `auditStringUphold` / `auditAlarmOrder`。
 */
export async function auditWorkOrder(data: { audit: string; id: string }) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/audit`,
    data,
  );
}

/** 完成工单 */
export async function completeWorkOrder(id: string) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/updateWorkOrderState/complete`,
    { data: id },
  );
}

/** 转派工单（重新指派工作负责人 / 接单人） */
export async function appointWorkOrder(
  data: DevOpsApi.WorkOrderAppointPayload,
) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/appointWorkOrder`,
    data,
  );
}

/** 延期工单 */
export async function extendWorkOrder(
  data: DevOpsApi.WorkOrderExtensionPayload,
) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/extension`,
    data,
  );
}

/** 取消工单（原站入参是 { data: id }，不是 { id }） */
export async function cancelWorkOrder(id: string) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/deleteWorkOrder`,
    { data: id },
  );
}

/** 工作负责人选项 */
export async function getResponsiblePersonList(
  regionId?: string,
  siteUuid?: string,
) {
  return requestClient.get<DevOpsApi.WorkOrderPerson[]>(
    `${WORK_ORDER_DETAIL_URL}/getResponsiblePerson`,
    {
      params: {
        ...(regionId ? { regionId } : {}),
        ...(siteUuid ? { siteUuid } : {}),
      },
    },
  );
}

/** 接单人选项 */
export async function getOperationManList() {
  return requestClient.get<DevOpsApi.WorkOrderPerson[]>(
    `${WORK_ORDER_DETAIL_URL}/getOperationMan`,
  );
}

/** 组串维护单详情（含异常组串列表） */
export async function getStringUpholdDetail(id: string) {
  return requestClient.get<DevOpsApi.StringUpholdDetail>(
    `${WORK_ORDER_DETAIL_URL}/orderStringUphold/${id}`,
  );
}

/** 保存组串维护单（业主信息、检查结果、附件、下一步建议） */
export async function updateStringUphold(
  data: DevOpsApi.StringUpholdUpdatePayload,
) {
  return requestClient.post<DevOpsApi.StringUpholdDetail>(
    `${WORK_ORDER_DETAIL_URL}/orderStringUphold/update`,
    data,
  );
}

/* -------------------------------------------------------------------------- */
/* 巡检单：保存 / 审核 / 新建（原站 /v2/workOrder/save 等通用路径并不存在）    */
/* -------------------------------------------------------------------------- */

/** 保存巡检单：业主信息、检查结果、附件、备注（POST /orderInspection/update） */
export async function updateInspectionOrder(
  data: DevOpsApi.InspectionOrderUpdatePayload,
) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/orderInspection/update`,
    data,
  );
}

/** 审核巡检单（POST /orderInspection/audit，audit 取值 PASS / NOT_PASS） */
export async function auditInspectionOrder(
  data: DevOpsApi.InspectionOrderAuditPayload,
) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/orderInspection/audit`,
    data,
  );
}

/** 审核组串维护单（POST /orderStringUphold/audit） */
export async function auditStringUphold(data: {
  audit: 'NOT_PASS' | 'PASS';
  auditRemark?: string;
  id: string;
}) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/orderStringUphold/audit`,
    data,
  );
}

/** 新建巡检单（POST /orderInspection/create） */
export async function createInspectionOrder(
  data: DevOpsApi.InspectionOrderCreatePayload,
) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/orderInspection/create`,
    data,
  );
}

/** 批量新建巡检单（POST /orderInspection/create/batch） */
export async function createBatchInspectionOrder(
  data: DevOpsApi.InspectionOrderCreatePayload,
) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/orderInspection/create/batch`,
    data,
  );
}

/* -------------------------------------------------------------------------- */
/* 巡检单相关字典（巡检类型 / 巡检项目 / 检查结果 / 屋顶结构）                 */
/* -------------------------------------------------------------------------- */

const DICT_URL = '/aofei-system/system/dict';

/** 巡检类型树（order_inspection_item 的一级节点） */
export async function getInspectionTypeTree() {
  return requestClient.get<DevOpsApi.DictNode>(
    `${DICT_URL}/getKeyTreeByLevel`,
    {
      params: {
        code: 'order_inspection_item',
        level: 2,
        needChildren: true,
        needValue: false,
      },
    },
  );
}

/**
 * 指定巡检类型下的巡检项目
 * 电站巡检的项目在 children 里，其余类型在 valueList 里；
 * 漏水 / 厂房拆装没有预置项目，由用户自定义检查范围。
 */
export async function getInspectionTypeItems(code: string) {
  return requestClient.get<DevOpsApi.DictKey>(
    `${DICT_URL}/getKeyTree/${encodeURIComponent(code)}`,
  );
}

/** 检查结果字典（order_inspection_item_check_result：normal / exception） */
export async function getInspectionCheckResultDict() {
  return requestClient.get<DevOpsApi.DictKey>(
    `${DICT_URL}/getKey/order_inspection_item_check_result`,
  );
}

/** 屋顶结构字典（roof_structure） */
export async function getRoofStructureDict() {
  return requestClient.get<DevOpsApi.DictKey>(
    `${DICT_URL}/getKey/roof_structure`,
  );
}

