import type { TableColumnsType } from 'ant-design-vue';

import type { ListPageConfig } from '../components/types';

import { h } from 'vue';

import { Badge, Progress, Tag } from 'ant-design-vue';

import {
  dates,
  formatMoney,
  formatNumber,
  months,
  organizationNames,
  organizationOptions,
  pick,
  provinceOptions,
  roleNames,
  stationNames,
  stationOptions,
  statusOptions,
  userNames,
} from '../mock/common';
import { deviceRows } from '../mock/devices';

const tag = (text: string, color?: string) =>
  h(Tag, { color }, () => text || '-');

const boolTag = (value: boolean) =>
  tag(value ? '是' : '否', value ? 'green' : 'default');

const progress = (value: number) =>
  h(Progress, {
    percent: value,
    size: 'small',
    status: value > 90 ? 'success' : 'normal',
  });

const stringRows = Array.from({ length: 10 }, (_, index) => ({
  id: index + 1,
  sn: `STR-${String(1001 + index)}`,
  deviceName: `${index + 1}# 组串`,
  station: pick(stationNames, index),
  stringCount: 12 + (index % 5) * 4,
  abnormal: index % 4 === 0 ? 2 : index % 3 === 0 ? 1 : 0,
  updateTime: `${dates[index % dates.length]} 09:30:00`,
}));

const agingRows = Array.from({ length: 10 }, (_, index) => {
  const receivable = 12_800 + index * 2350.5;
  const paid = index % 3 === 0 ? receivable : receivable * 0.42;
  const pending = receivable - paid;
  return {
    id: index + 1,
    organization: pick(organizationNames, index),
    station: pick(stationNames, index),
    month: pick(months, index),
    paymentStatus: index % 4 === 0 ? '已缴清' : index % 3 === 0 ? '未缴清' : '未缴费',
    invoiceStatus: index % 3 === 0 ? '已开票' : '未开票',
    receivable: formatMoney(receivable),
    paid: formatMoney(paid),
    pending: formatMoney(pending),
    aging: `${15 + index * 9} 天`,
    lastUpdate: `${dates[index % dates.length]} 16:20`,
    invoiceTime: index % 3 === 0 ? `${dates[index % dates.length]} 10:00` : '-',
  };
});

const liquidatedRows = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  organization: pick(organizationNames, index),
  station: pick(stationNames, index),
  billName: `2026年${(index % 8) + 1}月电费账单`,
  pending: formatMoney(8200 + index * 1680),
  startDate: `2026-0${(index % 8) + 1}-15`,
  days: 18 + index * 3,
  rate: '0.05%',
  isLiquidated: index % 3 === 0 ? '是' : '否',
  paymentStatus: index % 2 === 0 ? '未缴清' : '未缴费',
  amount: formatMoney(320 + index * 86.5),
}));

const settingRows = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  organization: pick(organizationNames, index),
  station: pick(stationNames, index),
  pricingMethod: index % 2 === 0 ? '按用电量计价' : '按发电量计价',
  discountMethod: index % 4 === 0 ? '无优惠' : index % 3 === 0 ? '九五折' : '九折',
  invoiceCustomer: pick(
    ['中天钢铁集团（南通）有限公司', '江苏永钢集团有限公司', '南通中集能源装备有限公司'],
    index,
  ),
  contractNo: `HT-2026-${String(1001 + index)}`,
  bankFee: index % 3 === 0,
  removeFund: index % 2 === 0,
}));

const ongridRows = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  organization: pick(organizationNames, index),
  station: pick(stationNames, index),
  month: pick(months, index),
  totalEnergy: formatNumber(128_000 + index * 12_300, 0),
  supplyEnergy: formatNumber(118_000 + index * 11_200, 0),
  diffRate: `${(1.2 + index * 0.3).toFixed(2)}%`,
  status: index % 3 === 0 ? '已确认' : '未确认',
  totalFee: formatMoney(68_000 + index * 5_600),
  netFee: formatMoney(61_000 + index * 5_100),
  ratio: 80 + (index % 5) * 10,
  currentReading: formatNumber(986_500 + index * 3_200, 0),
  previousReading: formatNumber(868_500 + index * 2_900, 0),
  plantNo: `POWER-${String(3001 + index)}`,
  buyer: pick(['国网江苏省电力有限公司', '国网浙江省电力有限公司'], index),
  seller: pick(organizationNames, index),
  remark: index % 3 === 0 ? '已核对抄表数据' : '-',
}));

const priceRows = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  name: `${pick(['两部制', '单一制'], index)}电价-${2026}-${(index % 12) + 1}`,
  month: pick(months, index),
  area: pick(['江苏省南通市', '江苏省苏州市', '江苏省无锡市', '江苏省常州市'], index),
  type: index % 2 === 0 ? '两部制' : '单一制',
  voltage: pick(['1-10千伏', '1-10千伏', '35千伏', '110千伏', '220千伏'], index),
  price: (0.48 + index * 0.015).toFixed(4),
  updateTime: `${dates[index % dates.length]} 11:20`,
}));

const onlinePriceRows = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  province: pick(['江苏省', '浙江省', '安徽省', '山东省', '上海市'], index),
  price: (0.32 + index * 0.01).toFixed(4),
  updateTime: `${dates[index % dates.length]} 09:10`,
}));

const gridRows = Array.from({ length: 7 }, (_, index) => ({
  id: index + 1,
  station: pick(stationNames, index),
  seller: pick(organizationNames, index),
  buyer: pick(['国网江苏省电力有限公司', '国网浙江省电力有限公司', '国网安徽省电力有限公司'], index),
  buyerCode: `BUYER-${String(8001 + index)}`,
  buyerName: pick(['国网江苏省电力有限公司南通供电分公司', '国网浙江省电力有限公司嘉兴供电公司'], index),
  plantNo: `POWER-${String(5001 + index)}`,
  userNo: `USER-${String(90001 + index)}`,
  taxRate: `${9 + (index % 4)}%`,
}));

const organRows = Array.from({ length: 7 }, (_, index) => ({
  id: index + 1,
  code: `ORG-${String(1001 + index)}`,
  name: pick(organizationNames, index),
  submitter: pick(userNames, index),
  taxNo: `91320000MA${String(100000 + index)}X`,
  energyCompany: pick(['奥飞新能源科技有限公司', '奥飞智慧能源有限公司'], index),
  creator: pick(userNames, index + 2),
  createTime: `2026-0${(index % 9) + 1}-1${(index % 8) + 1} 14:30`,
}));

const accountRoleNames = [
  '系统管理员',
  '基本角色',
  '小程序用户',
  '全部权限角色',
  '仅发电量角色',
];

const accountRows = accountRoleNames.map((role, index) => ({
  id: index + 1,
  tenant: '山西广粤新能源有限公司',
  fullName:
    role === '系统管理员'
      ? '山西广粤新能源有限公司'
      : pick(userNames, index + 2),
  username:
    role === '系统管理员' ? '13800138000' : `user${String(1002 + index)}`,
  phone:
    role === '系统管理员'
      ? '13800138000'
      : `138${String(10000000 + index * 137).padStart(8, '0')}`,
  role,
  state: role === '系统管理员' ? '-' : '启用',
  site: pick(stationNames, index),
  validity: role === '系统管理员' ? '长期有效' : '2026-01-01 ~ 2026-12-31',
}));

const roleRows = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  name: `${pick(roleNames, index)}${index > 4 ? 'A' : ''}`,
  description: pick(
    ['拥有平台全部菜单权限', '负责电站运营与账单管理', '负责费用结算与开票', '负责设备巡检与工单处理', '仅可查看数据'],
    index,
  ),
  createTime: `2026-0${(index % 9) + 1}-1${(index % 8) + 1} 10:00`,
}));

const actionLogRows = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  module: pick(['电站管理', '电费管理', '系统管理', '设备列表', '计费管理'], index),
  status: index % 6 === 0 ? '失败' : '成功',
  message: index % 6 === 0 ? '请求参数校验失败' : '操作成功',
  method: pick(['GET', 'POST', 'PUT', 'DELETE'], index),
  params: `{"id":${index + 1},"name":"demo"}`,
  time: `${dates[index % dates.length]} 15:${String(20 + (index % 30)).padStart(2, '0')}:00`,
  operator: pick(userNames, index),
  ip: `192.168.1.${20 + index}`,
}));

const loginLogRows = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  realName: pick(userNames, index),
  username: `user${String(1001 + index)}`,
  status: index % 7 === 0 ? '失败' : '成功',
  message: index % 7 === 0 ? '用户名或密码错误' : '登录成功',
  ip: `192.168.1.${40 + index}`,
  type: pick(['账号密码', '企业微信', '手机验证码'], index),
  time: `${dates[index % dates.length]} 08:${String(10 + (index % 40)).padStart(2, '0')}:00`,
  tenant: pick(organizationNames, index),
}));

const deviceColumns: TableColumnsType = [
  { dataIndex: 'sn', key: 'sn', title: '设备SN', width: 120, ellipsis: true },
  { dataIndex: 'name', key: 'name', title: '设备名称', width: 130, ellipsis: true },
  { dataIndex: 'station', key: 'station', title: '电站', width: 190, ellipsis: true },
  { dataIndex: 'model', key: 'model', title: '设备型号', width: 150 },
  {
    dataIndex: 'status',
    key: 'status',
    title: '状态',
    width: 90,
    customRender: ({ text }: any) =>
      h(Badge, {
        status:
          text === '在线' ? 'success' : text === '告警' ? 'warning' : 'default',
        text,
      }),
  },
  { dataIndex: 'usageStatus', key: 'usageStatus', title: '状态', width: 90 },
  { dataIndex: 'createTime', key: 'createTime', title: '创建时间', width: 130 },
  { dataIndex: 'offlineTime', key: 'offlineTime', title: '离线时间', width: 120 },
  { dataIndex: 'replaceTime', key: 'replaceTime', title: '更换时间', width: 130 },
];

const stringColumns: TableColumnsType = [
  { dataIndex: 'sn', key: 'sn', title: 'sn号', width: 160 },
  { dataIndex: 'deviceName', key: 'deviceName', title: '设备名', width: 180 },
  { dataIndex: 'station', key: 'station', title: '电站', width: 260, ellipsis: true },
  { dataIndex: 'stringCount', key: 'stringCount', title: '组串数量', width: 110 },
  {
    dataIndex: 'abnormal',
    key: 'abnormal',
    title: '异常组串',
    width: 110,
    customRender: ({ text }: any) =>
      text > 0 ? tag(String(text), 'red') : tag('0', 'green'),
  },
  { dataIndex: 'updateTime', key: 'updateTime', title: '更新时间', width: 180 },
];

const agingColumns: TableColumnsType = [
  { dataIndex: 'organization', key: 'organization', title: '结算组织', width: 160, ellipsis: true },
  { dataIndex: 'station', key: 'station', title: '电站名称', width: 180, ellipsis: true },
  { dataIndex: 'month', key: 'month', title: '统计月份', width: 90 },
  {
    dataIndex: 'paymentStatus',
    key: 'paymentStatus',
    title: '缴费状态',
    width: 90,
    customRender: ({ text }: any) =>
      tag(text, text === '已缴清' ? 'green' : text === '未缴清' ? 'orange' : 'red'),
  },
  {
    dataIndex: 'invoiceStatus',
    key: 'invoiceStatus',
    title: '开票状态',
    width: 90,
    customRender: ({ text }: any) => tag(text, text === '已开票' ? 'blue' : 'default'),
  },
  { align: 'right', dataIndex: 'receivable', key: 'receivable', title: '应收账款（元）', width: 110 },
  { align: 'right', dataIndex: 'paid', key: 'paid', title: '已缴账款（元）', width: 110 },
  { align: 'right', dataIndex: 'pending', key: 'pending', title: '待缴金额（元）', width: 110 },
  { dataIndex: 'aging', key: 'aging', title: '账龄', width: 70 },
  { dataIndex: 'lastUpdate', key: 'lastUpdate', title: '最后更新时间', width: 130 },
  { dataIndex: 'invoiceTime', key: 'invoiceTime', title: '开票时间', width: 130 },
];

const liquidatedColumns: TableColumnsType = [
  { dataIndex: 'organization', key: 'organization', title: '结算组织', width: 160, ellipsis: true },
  { dataIndex: 'station', key: 'station', title: '电站名称', width: 180, ellipsis: true },
  { dataIndex: 'billName', key: 'billName', title: '账单名称', width: 160 },
  { align: 'right', dataIndex: 'pending', key: 'pending', title: '待缴金额(元)', width: 110 },
  { dataIndex: 'startDate', key: 'startDate', title: '违约开始日期', width: 110 },
  { dataIndex: 'days', key: 'days', title: '违约天数', width: 80 },
  { dataIndex: 'rate', key: 'rate', title: '违约日利率', width: 80 },
  {
    dataIndex: 'isLiquidated',
    key: 'isLiquidated',
    title: '是否违约',
    width: 80,
    customRender: ({ text }: any) => tag(text, text === '是' ? 'red' : 'green'),
  },
  {
    dataIndex: 'paymentStatus',
    key: 'paymentStatus',
    title: '缴费状态',
    width: 90,
    customRender: ({ text }: any) => tag(text, text === '已缴清' ? 'green' : 'orange'),
  },
  { align: 'right', dataIndex: 'amount', key: 'amount', title: '违约金（元）', width: 110 },
];

const settingColumns: TableColumnsType = [
  { dataIndex: 'organization', key: 'organization', title: '结算组织', width: 160, ellipsis: true },
  { dataIndex: 'station', key: 'station', title: '电站名称', width: 190, ellipsis: true },
  { dataIndex: 'pricingMethod', key: 'pricingMethod', title: '计价方式', width: 110 },
  { dataIndex: 'discountMethod', key: 'discountMethod', title: '优惠方式', width: 90 },
  { dataIndex: 'invoiceCustomer', key: 'invoiceCustomer', title: '开票客户名称', width: 180, ellipsis: true },
  { dataIndex: 'contractNo', key: 'contractNo', title: '合同编号', width: 110 },
  {
    dataIndex: 'bankFee',
    key: 'bankFee',
    title: '是否包含银行转账手续费',
    width: 150,
    customRender: ({ text }: any) => boolTag(Boolean(text)),
  },
  {
    dataIndex: 'removeFund',
    key: 'removeFund',
    title: '是否去除政府性基金及附加费用',
    width: 170,
    customRender: ({ text }: any) => boolTag(Boolean(text)),
  },
];

const ongridColumns: TableColumnsType = [
  { dataIndex: 'station', key: 'station', title: '电站名称', width: 220, ellipsis: true },
  { dataIndex: 'month', key: 'month', title: '统计月份', width: 110 },
  { align: 'right', dataIndex: 'totalEnergy', key: 'totalEnergy', title: '合计电量', width: 120 },
  { align: 'right', dataIndex: 'supplyEnergy', key: 'supplyEnergy', title: '供电电量', width: 120 },
  { dataIndex: 'diffRate', key: 'diffRate', title: '差异比例', width: 100 },
  {
    dataIndex: 'status',
    key: 'status',
    title: '状态',
    width: 100,
    customRender: ({ text }: any) => tag(text, text === '已确认' ? 'green' : 'orange'),
  },
  { align: 'right', dataIndex: 'totalFee', key: 'totalFee', title: '合计电费', width: 120 },
  { align: 'right', dataIndex: 'netFee', key: 'netFee', title: '不含税电费', width: 120 },
  {
    dataIndex: 'ratio',
    key: 'ratio',
    title: '综合倍率',
    width: 130,
    customRender: ({ text }: any) => progress(text),
  },
  { dataIndex: 'currentReading', key: 'currentReading', title: '本期示数', width: 130 },
  { dataIndex: 'previousReading', key: 'previousReading', title: '上期示数', width: 130 },
  { dataIndex: 'plantNo', key: 'plantNo', title: '电厂编号', width: 120 },
  { dataIndex: 'buyer', key: 'buyer', title: '购电方名称', width: 220, ellipsis: true },
  { dataIndex: 'seller', key: 'seller', title: '售电方名称', width: 220, ellipsis: true },
  { dataIndex: 'remark', key: 'remark', title: '备注', width: 160 },
];

const priceColumns: TableColumnsType = [
  { dataIndex: 'name', key: 'name', title: '电价名称', width: 220 },
  { dataIndex: 'month', key: 'month', title: '执行月份', width: 140 },
  { dataIndex: 'area', key: 'area', title: '应用区域', width: 220 },
];

const onlinePriceColumns: TableColumnsType = [
  { dataIndex: 'province', key: 'province', title: '省份', width: 180 },
  { align: 'right', dataIndex: 'price', key: 'price', title: '电价', width: 160 },
  { dataIndex: 'updateTime', key: 'updateTime', title: '更新时间', width: 180 },
];

const gridColumns: TableColumnsType = [
  { dataIndex: 'station', key: 'station', title: '电站名称', width: 190, ellipsis: true },
  { dataIndex: 'seller', key: 'seller', title: '售电方名称', width: 180, ellipsis: true },
  { dataIndex: 'buyer', key: 'buyer', title: '购电方名称', width: 180, ellipsis: true },
  { dataIndex: 'buyerCode', key: 'buyerCode', title: '购电方公司编码', width: 110 },
  { dataIndex: 'buyerName', key: 'buyerName', title: '购电方公司名称', width: 200, ellipsis: true },
  { dataIndex: 'plantNo', key: 'plantNo', title: '电厂编号', width: 100 },
  { dataIndex: 'userNo', key: 'userNo', title: '用电户编号', width: 110 },
  { dataIndex: 'taxRate', key: 'taxRate', title: '税率', width: 60 },
];

const organColumns: TableColumnsType = [
  {
    align: 'center',
    key: 'index',
    title: '编号',
    width: 60,
    customRender: ({ index }: any) => index + 1,
  },
  { dataIndex: 'code', key: 'code', title: '组织编码', width: 100 },
  { dataIndex: 'name', key: 'name', title: '组织名称', width: 200, ellipsis: true },
  { dataIndex: 'submitter', key: 'submitter', title: '提交人', width: 80 },
  { dataIndex: 'taxNo', key: 'taxNo', title: '纳税人识别号', width: 180 },
  { dataIndex: 'energyCompany', key: 'energyCompany', title: '能源公司名称', width: 200, ellipsis: true },
  { dataIndex: 'creator', key: 'creator', title: '创建人', width: 80 },
  { dataIndex: 'createTime', key: 'createTime', title: '创建时间', width: 150 },
];

const accountColumns: TableColumnsType = [
  { dataIndex: 'tenant', key: 'tenant', title: '能源公司', width: 200, ellipsis: true },
  { dataIndex: 'fullName', key: 'fullName', title: '用户名称', width: 180, ellipsis: true },
  { dataIndex: 'username', key: 'username', title: '登陆账号', width: 130 },
  { dataIndex: 'phone', key: 'phone', title: '手机号码', width: 130 },
  { dataIndex: 'role', key: 'role', title: '所属角色', width: 130 },
  {
    dataIndex: 'state',
    key: 'state',
    title: '状态',
    width: 90,
    customRender: ({ text }: any) =>
      text === '启用' ? tag(text, 'green') : text,
  },
  { dataIndex: 'validity', key: 'validity', title: '账号有效期', width: 200 },
];

const roleColumns: TableColumnsType = [
  { dataIndex: 'name', key: 'name', title: '名称', width: 160 },
  { dataIndex: 'description', key: 'description', title: '描述', width: 340, ellipsis: true },
  { dataIndex: 'createTime', key: 'createTime', title: '创建时间', width: 180 },
];

const actionLogColumns: TableColumnsType = [
  { dataIndex: 'module', key: 'module', title: '操作模块', width: 120 },
  {
    dataIndex: 'status',
    key: 'status',
    title: '状态',
    width: 90,
    customRender: ({ text }: any) => tag(text, text === '成功' ? 'green' : 'red'),
  },
  { dataIndex: 'message', key: 'message', title: '提示信息', width: 180, ellipsis: true },
  { dataIndex: 'method', key: 'method', title: '请求方法', width: 100 },
  { dataIndex: 'params', key: 'params', title: '请求参数', width: 260, ellipsis: true },
  { dataIndex: 'time', key: 'time', title: '请求时间', width: 170 },
  { dataIndex: 'operator', key: 'operator', title: '操作人', width: 100 },
  { dataIndex: 'ip', key: 'ip', title: 'IP地址', width: 130 },
];

const loginLogColumns: TableColumnsType = [
  { dataIndex: 'realName', key: 'realName', title: '登录用户名', width: 110 },
  { dataIndex: 'username', key: 'username', title: '登录账号', width: 130 },
  {
    dataIndex: 'status',
    key: 'status',
    title: '登录状态',
    width: 100,
    customRender: ({ text }: any) => tag(text, text === '成功' ? 'green' : 'red'),
  },
  { dataIndex: 'message', key: 'message', title: '提示信息', width: 180, ellipsis: true },
  { dataIndex: 'ip', key: 'ip', title: '登陆IP', width: 130 },
  { dataIndex: 'type', key: 'type', title: '登陆类型', width: 120 },
  { dataIndex: 'time', key: 'time', title: '登陆时间', width: 170 },
  { dataIndex: 'tenant', key: 'tenant', title: '所属租户', width: 220, ellipsis: true },
];

export const tablePageConfigs: Record<string, ListPageConfig> = {
  PowerStationDevice: {
    title: '设备列表',
    headerActions: [{ key: 'create', label: '新建设备', type: 'primary' }],
    filters: [
      { key: 'sn', label: '设备SN' },
      { key: 'name', label: '设备名称' },
      { key: 'station', label: '电站' },
      { key: 'status', label: '状态', options: statusOptions.device, type: 'select' },
      {
        key: 'isVirtual',
        label: '是否虚拟',
        options: statusOptions.yesNo,
        type: 'select',
      },
      { key: 'area', label: '地区' },
    ],
    columns: deviceColumns,
    createPath: '/PowerStation/device/edit/0',
    editPath: '/PowerStation/device/edit/:id',
    rowActions: [
      { key: 'edit', label: '编辑' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: deviceRows,
    tabs: [
      { field: 'gaugeCategory', label: '计量表', value: '计量表' },
      { field: 'gaugeCategory', label: '逆变器', value: '逆变器' },
      { field: 'gaugeCategory', label: '环境监测仪', value: '环境监测仪' },
    ],
  },
  PowerStationString: {
    title: '组串信息',
    filters: [
      { key: 'sn', label: 'sn' },
      { fieldName: 'station', key: 'station', label: '电站', options: stationOptions, type: 'select' },
    ],
    toolbarActions: [
      { key: 'batch-sync', label: '批量同步组串配置' },
      { key: 'abnormal', label: '疑似配置异常组串', type: 'primary' },
    ],
    columns: stringColumns,
    rows: stringRows,
    selectable: true,
    scrollX: 1000,
  },
  ChargeAging: {
    title: '账龄统计',
    filters: [
      { key: 'organization', label: '结算组织', options: organizationOptions, type: 'select' },
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      { key: 'month', label: '月份', type: 'monthRange' },
      { key: 'paymentStatus', label: '状态', options: statusOptions.payment, type: 'select' },
    ],
    toolbarActions: [{ key: 'batch-update', label: '批量更新' }],
    columns: agingColumns,
    rowActions: [{ key: 'update', label: '更新' }],
    rows: agingRows,
  },
  ChargeLiquidated: {
    title: '违约金管理',
    filters: [
      { key: 'organization', label: '结算组织', options: organizationOptions, type: 'select' },
      { key: 'billName', label: '账单名称' },
      { key: 'isLiquidated', label: '是否违约', options: statusOptions.yesNo, type: 'select' },
    ],
    headerActions: [],
    toolbarActions: [
      { key: 'setting', label: '违约金设置' },
      { key: 'generate', label: '生成违约金', type: 'primary' },
    ],
    columns: liquidatedColumns,
    rowActions: [{ key: 'view', label: '查看' }],
    rows: liquidatedRows,
  },
  ChargeSetting: {
    title: '计费管理',
    filters: [
      { key: 'organization', label: '结算组织', options: organizationOptions, type: 'select' },
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      {
        key: 'pricingMethod',
        label: '计价方式',
        options: [
          { label: '按用电量计价', value: '按用电量计价' },
          { label: '按发电量计价', value: '按发电量计价' },
        ],
        type: 'select',
      },
      {
        key: 'discountMethod',
        label: '优惠方式',
        options: [
          { label: '无优惠', value: '无优惠' },
          { label: '九五折', value: '九五折' },
          { label: '九折', value: '九折' },
        ],
        type: 'select',
      },
    ],
    columns: settingColumns,
    rowActions: [{ key: 'setting', label: '设置' }],
    rows: settingRows,
  },
  ChargeOngrid: {
    title: '上网电量结算统计',
    headerActions: [{ key: 'create', label: '新建', type: 'primary' }],
    filters: [
      { key: 'organization', label: '结算组织', options: organizationOptions, type: 'select' },
      { key: 'station', label: '电站', options: stationOptions, type: 'select' },
      { key: 'month', label: '月份', type: 'monthRange' },
      { key: 'province', label: '省份', options: provinceOptions, type: 'select' },
      {
        key: 'status',
        label: '状态',
        options: [
          { label: '已确认', value: '已确认' },
          { label: '待确认', value: '待确认' },
        ],
        type: 'select',
      },
    ],
    toolbarActions: [{ key: 'batch-confirm', label: '批量确认' }],
    columns: ongridColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { key: 'confirm', label: '确认' },
    ],
    rows: ongridRows,
    scrollX: 2450,
    selectable: true,
  },
  SysConfigElectricityPrice: {
    title: '电价维护',
    headerActions: [
      { key: 'price-type', label: '电价类型管理' },
      { key: 'create', label: '新建电价', type: 'primary' },
    ],
    filters: [
      { key: 'month', label: '执行月份', type: 'monthRange' },
      { key: 'area', label: '应用区域' },
    ],
    toolbarActions: [
      { key: 'type-filter', label: '两部制' },
      { danger: true, key: 'batch-delete', label: '批量删除' },
    ],
    columns: priceColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: priceRows,
    selectable: true,
    tabs: ['1-10千伏', '110千伏', '35千伏', '220千伏'].map((value) => ({
      field: 'voltage',
      label: value,
      value,
    })),
  },
  SysConfigOnlinePrice: {
    title: '上网电价',
    headerActions: [{ key: 'create', label: '新建上网电价', type: 'primary' }],
    filters: [{ key: 'province', label: '省份', options: provinceOptions, type: 'select' }],
    columns: onlinePriceColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: onlinePriceRows,
  },
  SysConfigGridConnection: {
    title: '购电方信息',
    headerActions: [{ key: 'create', label: '新建购电方信息', type: 'primary' }],
    filters: [{ key: 'station', label: '电站', options: stationOptions, type: 'select' }],
    columns: gridColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: gridRows,
  },
  SystemSettlementOrgan: {
    title: '结算组织',
    headerActions: [{ key: 'create', label: '新建结算组织', type: 'primary' }],
    filters: [{ key: 'name', label: '组织名称' }],
    columns: organColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: organRows,
  },
  SystemAccount: {
    title: '账号管理',
    headerActions: [{ key: 'create', label: '新建账号', type: 'primary' }],
    filters: [
      { key: 'fullName', label: '用户名称' },
      { key: 'phone', label: '手机号码' },
      {
        key: 'state',
        label: '状态',
        options: [
          { label: '启用', value: '启用' },
          { label: '禁用', value: '禁用' },
        ],
        type: 'select',
      },
      { key: 'site', label: '电站', options: stationOptions, type: 'select' },
    ],
    columns: accountColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { key: 'reset-password', label: '重置密码' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: accountRows,
    tabs: accountRoleNames.map((role) => ({
      field: 'role',
      label: role,
      value: role,
    })),
  },
  SystemRole: {
    title: '角色管理',
    headerActions: [{ key: 'create', label: '新建角色', type: 'primary' }],
    filters: [{ key: 'name', label: '名称' }],
    columns: roleColumns,
    rowActions: [
      { key: 'edit', label: '编辑' },
      { danger: true, key: 'delete', label: '删除' },
    ],
    rows: roleRows,
  },
  SystemLogAction: {
    title: '操作日志',
    filters: [{ key: 'operator', label: '操作人' }, { key: 'ip', label: 'IP地址' }],
    columns: actionLogColumns,
    rows: actionLogRows,
    scrollX: 1350,
  },
  SystemLogLogin: {
    title: '登录日志',
    filters: [{ key: 'username', label: '登录账号' }, { key: 'ip', label: '登陆IP' }],
    columns: loginLogColumns,
    rows: loginLogRows,
    scrollX: 1300,
  },
};

