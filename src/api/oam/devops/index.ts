import { requestClient } from '#/api/request';

/**
 * 运维（工单）管理 API，路径与 public.aofeine.com 原站保持一致
 */

const WORK_ORDER_URL = '/aofei-work-order/v2/workOrder/getWorkOrder';
const MAINTENANCE_URL = '/aofei-work-order/WorkOrder/workOrder/list';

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
}

/** 分页查询工单列表（返回原始 body，保留 total） */
export async function getWorkOrderPage(params: DevOpsApi.WorkOrderPageParams) {
  return requestClient.post<DevOpsApi.WorkOrderPageBody>(
    WORK_ORDER_URL,
    params,
    { responseReturn: 'body' },
  );
}

/** 分页查询巡检记录列表（返回原始 body，保留 total） */
export async function getMaintenancePage(
  params: DevOpsApi.MaintenancePageParams,
) {
  return requestClient.post<DevOpsApi.MaintenancePageBody>(
    MAINTENANCE_URL,
    params,
    { responseReturn: 'body' },
  );
}

const WORK_ORDER_DETAIL_URL = '/aofei-work-order/v2/workOrder';

/** 工单详情 */
export async function getWorkOrderDetail(id: string) {
  return requestClient.get<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/${id}`,
  );
}

/** 新增/更新工单 */
export async function saveWorkOrder(data: DevOpsApi.WorkOrderPayload) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/save`,
    data,
  );
}

/** 审核工单（audit: Pass | Reject） */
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

/** 取消工单 */
export async function cancelWorkOrder(id: string) {
  return requestClient.post<DevOpsApi.WorkOrderRow>(
    `${WORK_ORDER_DETAIL_URL}/deleteWorkOrder`,
    { id },
  );
}

/** 工作负责人选项 */
export async function getResponsiblePersonList(regionId?: string) {
  return requestClient.get<DevOpsApi.WorkOrderPerson[]>(
    `${WORK_ORDER_DETAIL_URL}/getResponsiblePerson`,
    { params: regionId ? { regionId } : {} },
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

