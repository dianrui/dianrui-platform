import { requestClient } from '#/api/request';

/**
 * 运维（工单）管理 API，路径与 public.aofeine.com 原站保持一致
 */

const WORK_ORDER_URL = '/aofei-work-order/v2/workOrder/getWorkOrder';
const MAINTENANCE_URL = '/aofei-work-order/WorkOrder/workOrder/list';

export namespace DevOpsApi {
  /** 工单列表行 */
  export interface WorkOrderRow {
    actualProcessingEndTime: string;
    actualProcessingStartTime: string;
    createPerson: string;
    createdDate: string;
    description: string;
    id: string;
    operationMan: string;
    responsiblePerson: string;
    siteName: string;
    workOrderAudit: string;
    workOrderName: string;
    workOrderState: string;
    workOrderStepState: string;
    workOrderType: string;
    [key: string]: any;
  }

  /** 工单保存入参 */
  export interface WorkOrderPayload {
    actualProcessingEndTime?: string;
    actualProcessingStartTime?: string;
    description?: string;
    id?: string;
    operationMan?: string;
    responsiblePerson?: string;
    siteName?: string;
    workOrderName: string;
    workOrderState?: string;
    workOrderType?: string;
  }

  /** 工单分页查询参数 */
  export interface WorkOrderPageParams {
    current: number;
    pageSize: number;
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
