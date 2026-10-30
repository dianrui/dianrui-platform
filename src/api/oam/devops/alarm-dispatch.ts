import { requestClient } from '#/api/request';

const ALARM_BASE = '/aofei-alarm';
const WORK_ORDER_BASE = '/aofei-work-order/v2/workOrder';

export namespace AlarmDispatchApi {
  export interface Item {
    alarmCause?: string;
    alarmLevel: string;
    alarmLevelDesc: string;
    category?: string;
    createdDate?: string;
    devName?: string;
    devSn?: string;
    esnCode?: string;
    id: string;
    inventoryObject?: string;
    name?: string;
    orderId?: null | string;
    raiseTime?: string;
    status?: string;
    statusDesc?: string;
    siteName?: string;
    siteNo?: string;
    siteUuid?: string;
    [key: string]: any;
  }

  export interface Site {
    countryCode?: string;
    itemList: Item[];
    regionId?: string;
    siteName: string;
    siteNo?: string;
    siteUuid: string;
  }

  export interface PageParams {
    current: number;
    keyword?: string;
    ordered?: boolean;
    pageSize: number;
    status: 'NOT_RECOVERED' | 'RECOVERED';
  }

  export interface PageBody {
    code: number;
    data: Site[];
    msg: string;
    success: boolean;
    total: number;
  }

  export interface AppointPayload {
    alarmMessageIdList?: number[];
    id?: string;
    operationManUuid: string;
    regionId: string;
    responsiblePersonUuid: string;
    siteUuid: string;
  }
}

/** 告警派单列表（按电站分组） */
export async function getAlarmDispatchPage(params: AlarmDispatchApi.PageParams) {
  return requestClient.get<AlarmDispatchApi.PageBody>(
    `${ALARM_BASE}/fault/message/orderPage`,
    {
      params,
      responseReturn: 'body',
    },
  );
}

/** 一键派单 / 单独派单 */
export async function appointAlarmDispatch(
  data: AlarmDispatchApi.AppointPayload,
) {
  return requestClient.post(`${WORK_ORDER_BASE}/appointWorkOrder`, data);
}

/** 消除整站告警 */
export async function clearSiteAlarm(siteUuid: string) {
  return requestClient.post(`${ALARM_BASE}/app/fault/message/alarmClearBySite`, {
    data: siteUuid,
  });
}

/** 消除单条告警 */
export async function clearAlarm(itemId: string) {
  return requestClient.post(`${ALARM_BASE}/app/fault/message/alarmClear`, {
    data: [itemId],
  });
}
