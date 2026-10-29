import { requestClient } from '#/api/request';

/**
 * 工单时间线 API，路径与源站（gfgj.aofeine.com / public.aofeine.com）保持一致
 */

const TIMELINE_URL = '/aofei-work-order/v2/workOrder/timeLine/site';
const SITE_LIST_URL = '/aofei-system/accountManager/selectAllSite';
const DICT_TREE_URL = '/aofei-system/system/dict/getKeyTreeByLevel';

export namespace TimelineApi {
  /** 时间线上的单条工单事件 */
  export interface TimelineEvent {
    appointTime: string;
    /** 派单日期（YYYY-MM-DD），由分组日期补全 */
    date?: string;
    id: number | string;
    inspectionType?: null | string;
    inspectionTypeDesc?: null | string;
    operationMan?: string;
    overdueTime?: null | string;
    remarkPrompt?: null | string;
    responsiblePerson?: string;
    siteName?: string;
    siteUuid?: string;
    workOrderAudit: string;
    workOrderAuditDesc?: string;
    workOrderName: string;
    workOrderState: string;
    workOrderStateDesc?: string;
    workOrderType: string;
    workOrderTypeDesc?: string;
    [key: string]: any;
  }

  /** 按派单日期分组 */
  export interface TimelineGroup {
    date: string;
    events: TimelineEvent[];
  }

  /** 时间线接口原始 envelope */
  export interface TimelineBody {
    code: number;
    data: TimelineGroup[] | null;
    msg: string;
    success: boolean;
    total: number;
  }

  /** 电站下拉项 */
  export interface SiteOption {
    address?: string;
    area?: string;
    id: string;
    siteName: string;
    siteUuid: string;
  }

  /** 字典树节点（巡检项目） */
  export interface DictTreeNode {
    children?: DictTreeNode[] | null;
    code: string;
    desc: string;
    id: number;
    valueList?: null | unknown;
  }

  /** 时间线查询参数 */
  export interface TimelineParams {
    current?: number;
    /** 派单开始时间（含当天） */
    date?: string;
    pageSize?: number;
    siteUuid: string;
  }
}

/** 查询某一电站的工单时间线（返回原始 body，保留 success / total） */
export async function getWorkOrderTimeline(params: TimelineApi.TimelineParams) {
  return requestClient.get<TimelineApi.TimelineBody>(TIMELINE_URL, {
    params,
    responseReturn: 'body',
  });
}

/** 当前账号可见的全部电站 */
export async function getAllSites() {
  return requestClient.get<TimelineApi.SiteOption[]>(SITE_LIST_URL);
}

/** 巡检项目字典树（order_inspection_item） */
export async function getInspectionTypeTree() {
  return requestClient.get<TimelineApi.DictTreeNode>(DICT_TREE_URL, {
    params: {
      code: 'order_inspection_item',
      level: 2,
      needChildren: true,
      needValue: false,
    },
  });
}
