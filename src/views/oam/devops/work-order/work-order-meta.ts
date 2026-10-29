/**
 * 运维工单（巡检单）展示用枚举与字典。
 * 巡检类型与原站字典 order_inspection_item 对齐。
 */

export const workOrderTypeLabel: Record<string, string> = {
  ALARM_LOSS_ORDER: '告警消缺单',
  INSPECTION_ORDER: '巡检单',
  STRING_UPHOLD_ORDER: '组串维护单',
};

export const workOrderStateLabel: Record<string, string> = {
  Complete: '已完成',
  PendingAudit: '待审核',
  Processing: '进行中',
  Unstarted: '未开始',
};

export const workOrderStateColor: Record<string, string> = {
  Complete: '#52c41a',
  PendingAudit: '#faad14',
  Processing: '#1890ff',
  Unstarted: '#8c8c8c',
};

export const workOrderAuditLabel: Record<string, string> = {
  NotAudit: '未审核',
  NotPass: '已驳回',
  Pass: '已通过',
};

export const workOrderAuditColor: Record<string, string> = {
  NotAudit: '#fa8c16',
  NotPass: '#ff4d4f',
  Pass: '#52c41a',
};

/** 巡检类型选项 */
export const inspectionTypeOptions = [
  '电站清洗',
  '协查',
  '电站巡检',
  '漏水',
  '功率因数',
  '厂房拆装',
  '数据补采',
  '抄表器',
].map((value) => ({ label: value, value }));

/** 检查结果选项 */
export const checkResultOptions = [
  { label: '正常', value: '正常' },
  { label: '异常', value: '异常' },
];

/** 屋顶结构选项 */
export const roofStructureOptions = ['彩钢瓦', '混凝土', '其他'].map((value) => ({
  label: value,
  value,
}));
