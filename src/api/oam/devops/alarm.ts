import { requestClient } from '#/api/request';

/**
 * 告警消缺工单 API，路径与原站 gfgj.aofeine.com 保持一致。
 */

const WORK_ORDER_URL = '/aofei-work-order/v2/workOrder/getWorkOrder';
const INVERTER_ALARM_URL = '/aofei-work-order/v2/workOrder/orderInverterAlarm';

export namespace AlarmOrderApi {
  export interface Row {
    actualProcessingEndTime: string;
    actualProcessingStartTime: string;
    appointTime: string;
    auditRemark: string;
    createPerson: string;
    createdDate: string;
    id: string;
    operationMan: string;
    responsiblePerson: string;
    siteName: string;
    workOrderAudit: 'PASS' | 'PENDING_AUDIT' | 'REJECT';
    workOrderAuditDesc: string;
    workOrderName: string;
    workOrderState: 'Complete' | 'Processing' | 'Unstarted';
    workOrderStateDesc: string;
    workOrderType: string;
  }

  export interface Item {
    alarmLevel: string;
    alarmLevelDesc: string;
    alarmName: string;
    alarmType: string;
    attachmentUrlList: string[];
    checkResult: string;
    checkResultRemark: string;
    devName: string;
    id: string;
    showUrlList: string[];
    workOrderId: string;
  }

  export interface Detail extends Row {
    contactOwner: string;
    contactPhone: string;
    itemList: Item[];
    remark: string;
  }

  export interface PageParams {
    current: number;
    pageSize: number;
    operationMan?: string;
    responsiblePerson?: string;
    siteName?: string;
    workOrderAudit?: string;
    workOrderName?: string;
    workOrderState?: string;
    workOrderType?: string;
  }

  export interface PageBody {
    code: number;
    data: Row[];
    msg: string;
    success: boolean;
    total: number;
  }
}

/** 分页查询告警消缺工单（保留 total 的原始 envelope） */
export async function getAlarmOrderPage(params: AlarmOrderApi.PageParams) {
  return requestClient.get<AlarmOrderApi.PageBody>(WORK_ORDER_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 工单明细：基础信息 + 告警逆变器列表 */
export async function getAlarmOrderDetail(id: string) {
  return requestClient.get<AlarmOrderApi.Detail>(`${INVERTER_ALARM_URL}/${id}`);
}

/** 审核工单：audit='PASS' | 'REJECT' */
export async function auditAlarmOrder(data: {
  audit: 'PASS' | 'REJECT';
  auditRemark?: string;
  id: string;
}) {
  return requestClient.post<AlarmOrderApi.Detail>(
    `${INVERTER_ALARM_URL}/audit`,
    data,
  );
}
