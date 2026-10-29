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
  NOT_PASS: '未通过',
  PASS: '已通过',
  PENDING_AUDIT: '待审核',
};

export const workOrderAuditColor: Record<string, string> = {
  NOT_PASS: '#ff4d4f',
  PASS: '#52c41a',
  PENDING_AUDIT: '#fa8c16',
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

/** 检查结果选项（对应字典 order_inspection_item_check_result 的 code） */
export const checkResultOptions = [
  { label: '正常', value: 'normal' },
  { label: '异常', value: 'exception' },
];

/** 屋顶结构选项 */
export const roofStructureOptions = ['彩钢瓦', '混凝土', '其他'].map((value) => ({
  label: value,
  value,
}));
