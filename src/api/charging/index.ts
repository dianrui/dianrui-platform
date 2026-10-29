/**
 * 营帐平台（https://public.aofeine.com）接口客户端
 *
 * 本文件由 docs/api/charging/endpoints.json 自动生成，共 176 个接口，
 * 与接口清单 docs/api/charging/README.md 一一对应。
 *
 * 约定：
 * - requestClient 已解包统一响应，函数返回的就是原接口的 data 字段；
 * - GET 的第二个参数、POST 的 params 会作为 query string 传递；
 * - POST 的 data 为 JSON 请求体；
 * - 路径中的 {id}/{uuid} 等以函数第一个参数传入。
 */
import { requestClient } from '#/api/request';

type Payload = Record<string, any>;

// ============ 电站与设备（/api/aofei-power-station） ============
/** 华为设备 · 新增 | POST /api/aofei-power-station/PowerStation/huawei_device/addDevices */
export function huaweiDeviceAddDevices(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/huawei_device/addDevices', data ?? {}, { ...config, params });
}

/** 华为设备 · 新增 | POST /api/aofei-power-station/PowerStation/huawei_device/addStations */
export function huaweiDeviceAddStations(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/huawei_device/addStations', data ?? {}, { ...config, params });
}

/** 华为设备 · 获取 | GET /api/aofei-power-station/PowerStation/huawei_device/getAllStation */
export function huaweiDeviceGetAllStation(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/huawei_device/getAllStation', { ...config, params });
}

/** 华为设备 · 获取 | GET /api/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice */
export function huaweiDeviceGetHuaWeiDevice(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice', { ...config, params });
}

/** 华为设备 · 获取 | GET /api/aofei-power-station/PowerStation/huawei_device/getHuaWeiStation */
export function huaweiDeviceGetHuaWeiStation(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/huawei_device/getHuaWeiStation', { ...config, params });
}

/** 华为设备 · 同步设备SN | POST /api/aofei-power-station/PowerStation/huawei_device/syncDeviceSn */
export function huaweiDeviceSyncDeviceSn(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/huawei_device/syncDeviceSn', data ?? {}, { ...config, params });
}

/** 清洁分析 · 获取 | GET /api/aofei-power-station/powerStationPollute/getAreaSiteTree */
export function powerStationPolluteGetAreaSiteTree(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/powerStationPollute/getAreaSiteTree', { ...config, params });
}

/** 清洗记录 · 分页列表 | GET /api/aofei-power-station/PowerStation/cleanHistory/page */
export function cleanHistoryPage(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/cleanHistory/page', { ...config, params });
}

/** 清洗记录 · 更新 | POST /api/aofei-power-station/PowerStation/cleanHistory/update */
export function cleanHistoryUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/cleanHistory/update', data ?? {}, { ...config, params });
}

/** 电站管理 · 新增 | POST /api/aofei-power-station/PowerStation/power_station/Add */
export function powerStationAdd(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/power_station/Add', data ?? {}, { ...config, params });
}

/** 电站管理 · 删除 | POST /api/aofei-power-station/PowerStation/power_station/deleteById/ */
export function powerStationDeleteById(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-power-station/PowerStation/power_station/deleteById/${id}`, data ?? {}, { ...config, params });
}

/** 电站管理 · 获取 | GET /api/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList */
export function powerStationGetAreaTreePowerStationList(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList', { ...config, params });
}

/** 电站管理 · 获取 | GET /api/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree */
export function powerStationGetPowerStationDeviceTree(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree', { ...config, params });
}

/** 电站管理 · 获取 | GET /api/aofei-power-station/PowerStation/power_station/getPowerStationTree */
export function powerStationGetPowerStationTree(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/getPowerStationTree', { ...config, params });
}

/** 电站管理 · 获取 | GET /api/aofei-power-station/PowerStation/power_station/getSiteTreeDeviceList */
export function powerStationGetSiteTreeDeviceList(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/getSiteTreeDeviceList', { ...config, params });
}

/** 电站管理 · 按省份查询 | GET /api/aofei-power-station/PowerStation/power_station/listQueryByProvince/ */
export function powerStationListQueryByProvince(province: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-power-station/PowerStation/power_station/listQueryByProvince/${province}`, { ...config, params });
}

/** 电站管理 · 分页列表 | GET /api/aofei-power-station/PowerStation/power_station/page */
export function powerStationPage(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/page', { ...config, params });
}

/** 电站管理 · 电站分类 | GET /api/aofei-power-station/PowerStation/power_station/powerstationcategory */
export function powerstationcategory(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/powerstationcategory', { ...config, params });
}

/** 电站管理 · 按ID查询详情 | GET /api/aofei-power-station/PowerStation/power_station/selectById/ */
export function powerStationSelectById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-power-station/PowerStation/power_station/selectById/${id}`, { ...config, params });
}

/** 电站管理 · 按组织查询电站 | GET /api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganization */
export function powerStationSelectPowerStationByOrganization(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganization', { ...config, params });
}

/** 电站管理 · 按组织查询电站 | POST /api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganizations */
export function powerStationSelectPowerStationByOrganizations(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganizations', data ?? {}, { ...config, params });
}

/** 电站管理 · 更新 | POST /api/aofei-power-station/PowerStation/power_station/update */
export function powerStationUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/power_station/update', data ?? {}, { ...config, params });
}

/** 电站管理 · 获取 | GET /api/aofei-power-station/PowerStation/power_station/v2/getAreaTreePowerStationList */
export function powerStationGetAreaTreePowerStationList2(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/v2/getAreaTreePowerStationList', { ...config, params });
}

/** 电站管理 · 获取 | GET /api/aofei-power-station/PowerStation/power_station/v3/getAreaTreePowerStationList */
export function powerStationGetAreaTreePowerStationList3(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/power_station/v3/getAreaTreePowerStationList', { ...config, params });
}

/** 组串管理 · 批量设置组串配置 | POST /api/aofei-power-station/PowerStation/string_management/batchSetInverterStringConfig */
export function stringManagementBatchSetInverterStringConfig(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/string_management/batchSetInverterStringConfig', data ?? {}, { ...config, params });
}

/** 组串管理 · 获取 | POST /api/aofei-power-station/PowerStation/string_management/getBatchStringConfigByFunsionSolar */
export function stringManagementGetBatchStringConfigByFunsionSolar(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/string_management/getBatchStringConfigByFunsionSolar', data ?? {}, { ...config, params });
}

/** 组串管理 · 获取 | GET /api/aofei-power-station/PowerStation/string_management/v2/getStringConfig */
export function stringManagementGetStringConfig(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/string_management/v2/getStringConfig', { ...config, params });
}

/** 组串管理 · 设置 | POST /api/aofei-power-station/PowerStation/string_management/v2/setStringConfig */
export function stringManagementSetStringConfig(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/string_management/v2/setStringConfig', data ?? {}, { ...config, params });
}

/** 设备管理 · 新增 | POST /api/aofei-power-station/PowerStation/device_management/Add */
export function deviceManagementAdd(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/device_management/Add', data ?? {}, { ...config, params });
}

/** 设备管理 · 新增属性值 | POST /api/aofei-power-station/PowerStation/device_management/add/value */
export function deviceManagementAddValue(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/device_management/add/value', data ?? {}, { ...config, params });
}

/** 设备管理 · 删除 | POST /api/aofei-power-station/PowerStation/device_management/deleteById/ */
export function deviceManagementDeleteById(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-power-station/PowerStation/device_management/deleteById/${id}`, data ?? {}, { ...config, params });
}

/** 设备管理 · 动态类型 | GET /api/aofei-power-station/PowerStation/device_management/dynamictype */
export function deviceManagementDynamictype(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/device_management/dynamictype', { ...config, params });
}

/** 设备管理 · 硬件型号 | GET /api/aofei-power-station/PowerStation/device_management/hardwaremodel/ */
export function deviceManagementHardwaremodel(name: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-power-station/PowerStation/device_management/hardwaremodel/${name}`, { ...config, params });
}

/** 设备管理 · 分页列表 | GET /api/aofei-power-station/PowerStation/device_management/page */
export function deviceManagementPage(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-power-station/PowerStation/device_management/page', { ...config, params });
}

/** 设备管理 · 按ID查询详情 | GET /api/aofei-power-station/PowerStation/device_management/selectById/ */
export function deviceManagementSelectById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-power-station/PowerStation/device_management/selectById/${id}`, { ...config, params });
}

/** 设备管理 · 同步历史数据 | POST /api/aofei-power-station/PowerStation/device_management/syncHistoryData */
export function deviceManagementSyncHistoryData(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/device_management/syncHistoryData', data ?? {}, { ...config, params });
}

/** 设备管理 · 更新 | POST /api/aofei-power-station/PowerStation/device_management/update */
export function deviceManagementUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/device_management/update', data ?? {}, { ...config, params });
}

/** 设备管理 · 更新属性值 | POST /api/aofei-power-station/PowerStation/device_management/update/value */
export function deviceManagementUpdateValue(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-power-station/PowerStation/device_management/update/value', data ?? {}, { ...config, params });
}


// ============ 电量与账单（/api/aofei-energy-benefits） ============
/** 并网管理 · 删除 | POST /api/aofei-energy-benefits/gridConnection/deleteGridConnection/ */
export function gridConnectionDeleteGridConnection(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/gridConnection/deleteGridConnection/${id}`, data ?? {}, { ...config, params });
}

/** 并网管理 · 获取 | GET /api/aofei-energy-benefits/gridConnection/getOrganizaionName/ */
export function gridConnectionGetOrganizaionName(uuid: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/gridConnection/getOrganizaionName/${uuid}`, { ...config, params });
}

/** 并网管理 · 新增 | POST /api/aofei-energy-benefits/gridConnection/insertGridConnection */
export function gridConnectionInsertGridConnection(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/gridConnection/insertGridConnection', data ?? {}, { ...config, params });
}

/** 并网管理 · 查询并网信息 | GET /api/aofei-energy-benefits/gridConnection/selectGridConnection */
export function gridConnectionSelectGridConnection(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/gridConnection/selectGridConnection', { ...config, params });
}

/** 并网管理 · 更新 | POST /api/aofei-energy-benefits/gridConnection/updateGridConnection */
export function gridConnectionUpdateGridConnection(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/gridConnection/updateGridConnection', data ?? {}, { ...config, params });
}

/** 并网结算单 · 保存并网结算单 | POST /api/aofei-energy-benefits/gridConnectionStatement/SaveGridConnectionStatement */
export function gridConnectionStatementSaveGridConnectionStatement(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/gridConnectionStatement/SaveGridConnectionStatement', data ?? {}, { ...config, params });
}

/** 并网结算单 · 计算 | GET /api/aofei-energy-benefits/gridConnectionStatement/calculateElectricityCharge */
export function gridConnectionStatementCalculateElectricityCharge(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/gridConnectionStatement/calculateElectricityCharge', { ...config, params });
}

/** 并网结算单 · 确认状态 | POST /api/aofei-energy-benefits/gridConnectionStatement/confirmedStatus/ */
export function gridConnectionStatementConfirmedStatus(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/gridConnectionStatement/confirmedStatus/${id}`, data ?? {}, { ...config, params });
}

/** 并网结算单 · 删除 | POST /api/aofei-energy-benefits/gridConnectionStatement/deleteGridConnectionStatement/ */
export function gridConnectionStatementDeleteGridConnectionStatement(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/gridConnectionStatement/deleteGridConnectionStatement/${id}`, data ?? {}, { ...config, params });
}

/** 并网结算单 · 生成并网结算单 | GET /api/aofei-energy-benefits/gridConnectionStatement/generateGridConnectionStatement */
export function gridConnectionStatementGenerateGridConnectionStatement(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/gridConnectionStatement/generateGridConnectionStatement', { ...config, params });
}

/** 并网结算单 · 查询并网信息 | GET /api/aofei-energy-benefits/gridConnectionStatement/selectGridConnectionStatement */
export function gridConnectionStatementSelectGridConnectionStatement(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/gridConnectionStatement/selectGridConnectionStatement', { ...config, params });
}

/** 并网结算单 · 批量确认状态 | POST /api/aofei-energy-benefits/gridConnectionStatement/updateBatchConfirmedStatus */
export function gridConnectionStatementUpdateBatchConfirmedStatus(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/gridConnectionStatement/updateBatchConfirmedStatus', data ?? {}, { ...config, params });
}

/** 并网结算单 · 更新 | POST /api/aofei-energy-benefits/gridConnectionStatement/updateGridConnectionStatement */
export function gridConnectionStatementUpdateGridConnectionStatement(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/gridConnectionStatement/updateGridConnectionStatement', data ?? {}, { ...config, params });
}

/** 开票管理 · 导出开票Excel | POST /api/aofei-energy-benefits/exportInvoice/exportInvoiceExcel */
export function exportInvoiceExcel(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/exportInvoice/exportInvoiceExcel', data ?? {}, { ...config, params });
}

/** 开票管理 · 新增 | POST /api/aofei-energy-benefits/exportInvoice/insert */
export function exportInvoiceInsert(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/exportInvoice/insert', data ?? {}, { ...config, params });
}

/** 开票管理 · 列表查询 | POST /api/aofei-energy-benefits/exportInvoice/listQuery */
export function exportInvoiceListQuery(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/exportInvoice/listQuery', data ?? {}, { ...config, params });
}

/** 电量确认 · 电量核算 | POST /api/aofei-energy-benefits/energyConfirmation/checkingEnergy/ */
export function energyConfirmationCheckingEnergy(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/energyConfirmation/checkingEnergy/${id}`, data ?? {}, { ...config, params });
}

/** 电量确认 · 删除 | POST /api/aofei-energy-benefits/energyConfirmation/deleteEnergy/ */
export function energyConfirmationDeleteEnergy(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/energyConfirmation/deleteEnergy/${id}`, data ?? {}, { ...config, params });
}

/** 电量确认 · 生成电量 | POST /api/aofei-energy-benefits/energyConfirmation/generatingEnergy */
export function energyConfirmationGeneratingEnergy(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyConfirmation/generatingEnergy', data ?? {}, { ...config, params });
}

/** 电量确认 · 下载账单PDF | GET /api/aofei-energy-benefits/energyConfirmation/getBillsPdf/ */
export function energyConfirmationGetBillsPdf(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/energyConfirmation/getBillsPdf/${id}`, { ...config, params });
}

/** 电量确认 · 按ID查询电量 | GET /api/aofei-energy-benefits/energyConfirmation/selectEnergyById/ */
export function energyConfirmationSelectEnergyById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/energyConfirmation/selectEnergyById/${id}`, { ...config, params });
}

/** 电量确认 · 查询电量确认 | POST /api/aofei-energy-benefits/energyConfirmation/selectEnergyConfirmation */
export function energyConfirmationSelectEnergyConfirmation(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyConfirmation/selectEnergyConfirmation', data ?? {}, { ...config, params });
}

/** 电量确认 · 展示 | GET /api/aofei-energy-benefits/energyConfirmation/showGaugeEnergy */
export function energyConfirmationShowGaugeEnergy(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/energyConfirmation/showGaugeEnergy', { ...config, params });
}

/** 电量确认 · 更新 | POST /api/aofei-energy-benefits/energyConfirmation/updateGaugeEnergy */
export function energyConfirmationUpdateGaugeEnergy(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyConfirmation/updateGaugeEnergy', data ?? {}, { ...config, params });
}

/** 结算管理 · 新增 | POST /api/aofei-energy-benefits/energyBenefits/liquidated/insert */
export function liquidatedInsert(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/liquidated/insert', data ?? {}, { ...config, params });
}

/** 结算管理 · 列表查询 | GET /api/aofei-energy-benefits/energyBenefits/liquidated/listQuery */
export function liquidatedListQuery(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/energyBenefits/liquidated/listQuery', { ...config, params });
}

/** 结算管理 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/liquidated/update */
export function liquidatedUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/liquidated/update', data ?? {}, { ...config, params });
}

/** 结算管理 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/liquidated/update_clearLiquidated/ */
export function liquidatedUpdateClearLiquidated(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/energyBenefits/liquidated/update_clearLiquidated/${id}`, data ?? {}, { ...config, params });
}

/** 结算设置 · 列表查询 | GET /api/aofei-energy-benefits/energyBenefits/liquidatedSetting/listQuery */
export function liquidatedSettingListQuery(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/energyBenefits/liquidatedSetting/listQuery', { ...config, params });
}

/** 结算设置 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/liquidatedSetting/update_list */
export function liquidatedSettingUpdateList(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/liquidatedSetting/update_list', data ?? {}, { ...config, params });
}

/** 账单管理 · 账单推送 | POST /api/aofei-energy-benefits/billing/billPush */
export function billingBillPush(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/billPush', data ?? {}, { ...config, params });
}

/** 账单管理 · 账单重签 | POST /api/aofei-energy-benefits/billing/billReSign */
export function billingBillReSign(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/billReSign', data ?? {}, { ...config, params });
}

/** 账单管理 · 删除 | POST /api/aofei-energy-benefits/billing/deleteBillsById/ */
export function billingDeleteBillsById(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-energy-benefits/billing/deleteBillsById/${id}`, data ?? {}, { ...config, params });
}

/** 账单管理 · 节能收益 | POST /api/aofei-energy-benefits/billing/energySaving */
export function billingEnergySaving(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/energySaving', data ?? {}, { ...config, params });
}

/** 账单管理 · 生成账单 | POST /api/aofei-energy-benefits/billing/generateBills */
export function billingGenerateBills(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/generateBills', data ?? {}, { ...config, params });
}

/** 账单管理 · 下载账单PDF | GET /api/aofei-energy-benefits/billing/getBillsPdf/ */
export function billingGetBillsPdf(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/billing/getBillsPdf/${id}`, { ...config, params });
}

/** 账单管理 · 获取电价配置 | POST /api/aofei-energy-benefits/billing/getPriceConfiguration */
export function billingGetPriceConfiguration(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/getPriceConfiguration', data ?? {}, { ...config, params });
}

/** 账单管理 · 列表查询 | GET /api/aofei-energy-benefits/billing/listQuery/ */
export function billingListQuery(uuid: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/billing/listQuery/${uuid}`, { ...config, params });
}

/** 账单管理 · 查询账单列表 | POST /api/aofei-energy-benefits/billing/selectBilling */
export function billingSelectBilling(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/selectBilling', data ?? {}, { ...config, params });
}

/** 账单管理 · 按ID查询账单 | GET /api/aofei-energy-benefits/billing/selectBillingById/ */
export function billingSelectBillingById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/billing/selectBillingById/${id}`, { ...config, params });
}

/** 账单管理 · 查询驳回账单 | POST /api/aofei-energy-benefits/billing/selectRejectBillVO */
export function billingSelectRejectBillVO(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/selectRejectBillVO', data ?? {}, { ...config, params });
}

/** 账单管理 · 查询电站列表 | GET /api/aofei-energy-benefits/billing/selectSite */
export function billingSelectSite(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/billing/selectSite', { ...config, params });
}

/** 账单管理 · 系统确认账单 | POST /api/aofei-energy-benefits/billing/systemConfirmBill */
export function billingSystemConfirmBill(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/billing/systemConfirmBill', data ?? {}, { ...config, params });
}

/** 账龄统计 · 删除 | POST /api/aofei-energy-benefits/energyBenefits/aging_statistics/delete */
export function agingStatisticsDelete(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/delete', data ?? {}, { ...config, params });
}

/** 账龄统计 · 导出账龄Excel | POST /api/aofei-energy-benefits/energyBenefits/aging_statistics/exportAgingExcel */
export function agingStatisticsExportAgingExcel(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/exportAgingExcel', data ?? {}, { ...config, params });
}

/** 账龄统计 · 分页列表 | GET /api/aofei-energy-benefits/energyBenefits/aging_statistics/page */
export function agingStatisticsPage(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/page', { ...config, params });
}

/** 账龄统计 · 按ID查询详情 | GET /api/aofei-energy-benefits/energyBenefits/aging_statistics/queryById/ */
export function agingStatisticsQueryById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-energy-benefits/energyBenefits/aging_statistics/queryById/${id}`, { ...config, params });
}

/** 账龄统计 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/aging_statistics/update */
export function agingStatisticsUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/update', data ?? {}, { ...config, params });
}

/** 账龄统计 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/aging_statistics/updateBatch */
export function agingStatisticsUpdateBatch(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/updateBatch', data ?? {}, { ...config, params });
}

/** 账龄统计 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/aging_statistics/updateBatchInvoice */
export function agingStatisticsUpdateBatchInvoice(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/updateBatchInvoice', data ?? {}, { ...config, params });
}

/** 账龄统计 · 更新 | POST /api/aofei-energy-benefits/energyBenefits/aging_statistics/updateInvoice */
export function agingStatisticsUpdateInvoice(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-energy-benefits/energyBenefits/aging_statistics/updateInvoice', data ?? {}, { ...config, params });
}


// ============ 系统设置（/api/aofei-system-setting） ============
/** 上网电价 · 删除 | POST /api/aofei-system-setting/onlinePrice/deleteOnlineprice/ */
export function onlinePriceDeleteOnlineprice(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system-setting/onlinePrice/deleteOnlineprice/${id}`, data ?? {}, { ...config, params });
}

/** 上网电价 · 获取 | GET /api/aofei-system-setting/onlinePrice/getAllProvince */
export function onlinePriceGetAllProvince(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/onlinePrice/getAllProvince', { ...config, params });
}

/** 上网电价 · 查询上网电价 | GET /api/aofei-system-setting/onlinePrice/selectOnlineprice */
export function onlinePriceSelectOnlineprice(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/onlinePrice/selectOnlineprice', { ...config, params });
}

/** 上网电价 · 设置 | POST /api/aofei-system-setting/onlinePrice/setOnlinePrice */
export function onlinePriceSetOnlinePrice(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/onlinePrice/setOnlinePrice', data ?? {}, { ...config, params });
}

/** 上网电价 · 更新 | POST /api/aofei-system-setting/onlinePrice/updateOnlinePrice */
export function onlinePriceUpdateOnlinePrice(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/onlinePrice/updateOnlinePrice', data ?? {}, { ...config, params });
}

/** 用电类型 · 删除 | POST /api/aofei-system-setting/electricityType/delete/ */
export function electricityTypeDelete(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system-setting/electricityType/delete/${id}`, data ?? {}, { ...config, params });
}

/** 用电类型 · 新增 | POST /api/aofei-system-setting/electricityType/insert */
export function electricityTypeInsert(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityType/insert', data ?? {}, { ...config, params });
}

/** 用电类型 · 全量列表 | GET /api/aofei-system-setting/electricityType/listQueryAll */
export function electricityTypeListQueryAll(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/electricityType/listQueryAll', { ...config, params });
}

/** 用电类型 · 更新 | POST /api/aofei-system-setting/electricityType/update */
export function electricityTypeUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityType/update', data ?? {}, { ...config, params });
}

/** 电价配置 · 删除 | POST /api/aofei-system-setting/electricityPrice/deleteByIds */
export function electricityPriceDeleteByIds(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityPrice/deleteByIds', data ?? {}, { ...config, params });
}

/** 电价配置 · 获取 | GET /api/aofei-system-setting/electricityPrice/getAllCity */
export function electricityPriceGetAllCity(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/electricityPrice/getAllCity', { ...config, params });
}

/** 电价配置 · 新增 | POST /api/aofei-system-setting/electricityPrice/insertElectricityPrice */
export function electricityPriceInsertElectricityPrice(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityPrice/insertElectricityPrice', data ?? {}, { ...config, params });
}

/** 电价配置 · 新增 | POST /api/aofei-system-setting/electricityPrice/insertElectricityPriceUnique */
export function electricityPriceInsertElectricityPriceUnique(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityPrice/insertElectricityPriceUnique', data ?? {}, { ...config, params });
}

/** 电价配置 · 查询 | GET /api/aofei-system-setting/electricityPrice/queryElectricityPriceUniqueBySiteUuidAndMonth */
export function electricityPriceQueryElectricityPriceUniqueBySiteUuidAndMonth(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/electricityPrice/queryElectricityPriceUniqueBySiteUuidAndMonth', { ...config, params });
}

/** 电价配置 · 查询电价 | GET /api/aofei-system-setting/electricityPrice/selectElectricityPrice */
export function electricityPriceSelectElectricityPrice(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/electricityPrice/selectElectricityPrice', { ...config, params });
}

/** 电价配置 · 按ID查询电价 | GET /api/aofei-system-setting/electricityPrice/selectElectricityPriceById/ */
export function electricityPriceSelectElectricityPriceById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system-setting/electricityPrice/selectElectricityPriceById/${id}`, { ...config, params });
}

/** 电价配置 · 更新 | POST /api/aofei-system-setting/electricityPrice/updateElectricityPriceById */
export function electricityPriceUpdateElectricityPriceById(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityPrice/updateElectricityPriceById', data ?? {}, { ...config, params });
}

/** 电价配置 · 更新 | POST /api/aofei-system-setting/electricityPrice/updateElectricityPriceUniqueById */
export function electricityPriceUpdateElectricityPriceUniqueById(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/electricityPrice/updateElectricityPriceUniqueById', data ?? {}, { ...config, params });
}

/** 电站渠道 · 删除 | POST /api/aofei-system-setting/PowerStationChannel/delete/ */
export function powerStationChannelDelete(ids: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system-setting/PowerStationChannel/delete/${ids}`, data ?? {}, { ...config, params });
}

/** 电站渠道 · 新增 | POST /api/aofei-system-setting/PowerStationChannel/insert */
export function powerStationChannelInsert(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/PowerStationChannel/insert', data ?? {}, { ...config, params });
}

/** 电站渠道 · 列表查询 | GET /api/aofei-system-setting/PowerStationChannel/listQuery */
export function powerStationChannelListQuery(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/PowerStationChannel/listQuery', { ...config, params });
}

/** 电站渠道 · 更新 | POST /api/aofei-system-setting/PowerStationChannel/update */
export function powerStationChannelUpdate(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/PowerStationChannel/update', data ?? {}, { ...config, params });
}

/** 计费设置 · 查询全部结算组织 | GET /api/aofei-system-setting/charging/selectAllSettlementOrgan */
export function chargingSelectAllSettlementOrgan(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/charging/selectAllSettlementOrgan', { ...config, params });
}

/** 计费设置 · 查询计费设置 | GET /api/aofei-system-setting/charging/selectCharging */
export function chargingSelectCharging(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system-setting/charging/selectCharging', { ...config, params });
}

/** 计费设置 · 按ID查询计费设置 | GET /api/aofei-system-setting/charging/selectChargingById/ */
export function chargingSelectChargingById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system-setting/charging/selectChargingById/${id}`, { ...config, params });
}

/** 计费设置 · 更新 | POST /api/aofei-system-setting/charging/updateCharging */
export function chargingUpdateCharging(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system-setting/charging/updateCharging', data ?? {}, { ...config, params });
}


// ============ 系统管理（/api/aofei-system） ============
/** 操作日志 · 查询操作日志 | GET /api/aofei-system/log/selectLog */
export function logSelectLog(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/log/selectLog', { ...config, params });
}

/** 数据字典 · 按分类查询字典 | GET /api/aofei-system/dict/selectDictInfoByCatKey */
export function dictSelectDictInfoByCatKey(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/dict/selectDictInfoByCatKey', { ...config, params });
}

/** 数据字典 · 新增 | POST /api/aofei-system/system/dict/createKey */
export function systemCreateKey(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/createKey', data ?? {}, { ...config, params });
}

/** 数据字典 · 新增 | POST /api/aofei-system/system/dict/createValue */
export function systemCreateValue(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/createValue', data ?? {}, { ...config, params });
}

/** 数据字典 · 删除 | POST /api/aofei-system/system/dict/deleteKey */
export function systemDeleteKey(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/deleteKey', data ?? {}, { ...config, params });
}

/** 数据字典 · 删除 | POST /api/aofei-system/system/dict/deleteValue */
export function systemDeleteValue(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/deleteValue', data ?? {}, { ...config, params });
}

/** 数据字典 · 获取 | GET /api/aofei-system/system/dict/getKey */
export function systemGetKey(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/system/dict/getKey', { ...config, params });
}

/** 数据字典 · 获取 | GET /api/aofei-system/system/dict/getKey/ */
export function systemGetKey2(code: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system/system/dict/getKey/${code}`, { ...config, params });
}

/** 数据字典 · 获取 | GET /api/aofei-system/system/dict/getKeyTree/ */
export function systemGetKeyTree(code: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system/system/dict/getKeyTree/${code}`, { ...config, params });
}

/** 数据字典 · 获取 | GET /api/aofei-system/system/dict/getValue */
export function systemGetValue(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/system/dict/getValue', { ...config, params });
}

/** 数据字典 · 更新 | POST /api/aofei-system/system/dict/updateKey */
export function systemUpdateKey(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/updateKey', data ?? {}, { ...config, params });
}

/** 数据字典 · 更新 | POST /api/aofei-system/system/dict/updateValue */
export function systemUpdateValue(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/updateValue', data ?? {}, { ...config, params });
}

/** 数据字典 · 更新 | POST /api/aofei-system/system/dict/updateValue/default */
export function systemUpdateValueDefault(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/system/dict/updateValue/default', data ?? {}, { ...config, params });
}

/** 登录日志 · 查询操作日志 | GET /api/aofei-system/loginLog/selectLoginLog */
export function loginLogSelectLoginLog(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/loginLog/selectLoginLog', { ...config, params });
}

/** 组织/租户 · 获取 | GET /api/aofei-system//organization/getRegionTree */
export function organizationGetRegionTree(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system//organization/getRegionTree', { ...config, params });
}

/** 组织/租户 · 停用 | POST /api/aofei-system/organization/disabledTenant/ */
export function organizationDisabledTenant(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system/organization/disabledTenant/${id}`, data ?? {}, { ...config, params });
}

/** 组织/租户 · 获取 | GET /api/aofei-system/organization/getAllCity */
export function organizationGetAllCity(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/organization/getAllCity', { ...config, params });
}

/** 组织/租户 · 获取套餐 | GET /api/aofei-system/organization/getPackage */
export function organizationGetPackage(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/organization/getPackage', { ...config, params });
}

/** 组织/租户 · 新增 | POST /api/aofei-system/organization/insertOrganization */
export function organizationInsertOrganization(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/organization/insertOrganization', data ?? {}, { ...config, params });
}

/** 组织/租户 · 查询结算组织 | GET /api/aofei-system/organization/selectOrganization */
export function organizationSelectOrganization(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/organization/selectOrganization', { ...config, params });
}

/** 组织/租户 · 按ID查询租户详情 | GET /api/aofei-system/organization/selectTenantById/ */
export function organizationSelectTenantById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system/organization/selectTenantById/${id}`, { ...config, params });
}

/** 组织/租户 · 更新 | POST /api/aofei-system/organization/updateTenant */
export function organizationUpdateTenant(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/organization/updateTenant', data ?? {}, { ...config, params });
}

/** 结算组织 · 删除 | POST /api/aofei-system/SettlementOrgan/deleteByIds/ */
export function settlementOrganDeleteByIds(ids: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system/SettlementOrgan/deleteByIds/${ids}`, data ?? {}, { ...config, params });
}

/** 结算组织 · 新增 | POST /api/aofei-system/SettlementOrgan/insertOrgan */
export function settlementOrganInsertOrgan(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/SettlementOrgan/insertOrgan', data ?? {}, { ...config, params });
}

/** 结算组织 · 查询结算组织 | GET /api/aofei-system/SettlementOrgan/selectOrgan */
export function settlementOrganSelectOrgan(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/SettlementOrgan/selectOrgan', { ...config, params });
}

/** 结算组织 · 更新 | POST /api/aofei-system/SettlementOrgan/updateOrganName */
export function settlementOrganUpdateOrganName(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/SettlementOrgan/updateOrganName', data ?? {}, { ...config, params });
}

/** 菜单权限 · 获取 | GET /api/aofei-system/menu/getMenuForTree */
export function menuGetMenuForTree(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/menu/getMenuForTree', { ...config, params });
}

/** 角色管理 · 删除 | POST /api/aofei-system/role/deleteRole/ */
export function roleDeleteRole(ids: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system/role/deleteRole/${ids}`, data ?? {}, { ...config, params });
}

/** 角色管理 · 获取当前用户角色名 | GET /api/aofei-system/role/getCurrentUserAllRoleNameList/ */
export function roleGetCurrentUserAllRoleNameList(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/role/getCurrentUserAllRoleNameList/', { ...config, params });
}

/** 角色管理 · 新增 | POST /api/aofei-system/role/insertRole */
export function roleInsertRole(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/role/insertRole', data ?? {}, { ...config, params });
}

/** 角色管理 · 查询角色列表 | GET /api/aofei-system/role/selectRole */
export function roleSelectRole(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/role/selectRole', { ...config, params });
}

/** 角色管理 · 按ID查询角色详情 | GET /api/aofei-system/role/selectRoleInfoById/ */
export function roleSelectRoleInfoById(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system/role/selectRoleInfoById/${id}`, { ...config, params });
}

/** 角色管理 · 更新 | POST /api/aofei-system/role/updateRole */
export function roleUpdateRole(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/role/updateRole', data ?? {}, { ...config, params });
}

/** 账号管理 · 数据分析 | GET /api/aofei-system/accountManager/dataEcho/ */
export function accountManagerDataEcho(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-system/accountManager/dataEcho/${id}`, { ...config, params });
}

/** 账号管理 · 删除 | POST /api/aofei-system/accountManager/deleteById/ */
export function accountManagerDeleteById(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system/accountManager/deleteById/${id}`, data ?? {}, { ...config, params });
}

/** 账号管理 · 重复校验 | GET /api/aofei-system/accountManager/duplicateQuery */
export function accountManagerDuplicateQuery(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/accountManager/duplicateQuery', { ...config, params });
}

/** 账号管理 · 初始化账号 | POST /api/aofei-system/accountManager/initAccount */
export function accountManagerInitAccount(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/accountManager/initAccount', data ?? {}, { ...config, params });
}

/** 账号管理 · 新增 | POST /api/aofei-system/accountManager/insertAccount */
export function accountManagerInsertAccount(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/accountManager/insertAccount', data ?? {}, { ...config, params });
}

/** 账号管理 · 重置密码 | POST /api/aofei-system/accountManager/resetPassword/ */
export function accountManagerResetPassword(id: string, data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>(`/aofei-system/accountManager/resetPassword/${id}`, data ?? {}, { ...config, params });
}

/** 账号管理 · 查询账号列表 | GET /api/aofei-system/accountManager/selectAccount */
export function accountManagerSelectAccount(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/accountManager/selectAccount', { ...config, params });
}

/** 账号管理 · 查询全部角色 | GET /api/aofei-system/accountManager/selectAllRole */
export function accountManagerSelectAllRole(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/accountManager/selectAllRole', { ...config, params });
}

/** 账号管理 · 查询全部电站 | GET /api/aofei-system/accountManager/selectAllSite */
export function accountManagerSelectAllSite(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-system/accountManager/selectAllSite', { ...config, params });
}

/** 账号管理 · 更新 | POST /api/aofei-system/accountManager/updateAccount */
export function accountManagerUpdateAccount(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/accountManager/updateAccount', data ?? {}, { ...config, params });
}

/** 账号管理 · 更新 | POST /api/aofei-system/accountManager/updatePassword */
export function accountManagerUpdatePassword(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/accountManager/updatePassword', data ?? {}, { ...config, params });
}

/** 账号管理 · 新增 | POST /api/aofei-system/accountManager/v2/insertAccount */
export function accountManagerInsertAccount2(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/accountManager/v2/insertAccount', data ?? {}, { ...config, params });
}

/** 账号管理 · 更新 | POST /api/aofei-system/accountManager/v2/updateAccount */
export function accountManagerUpdateAccount2(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-system/accountManager/v2/updateAccount', data ?? {}, { ...config, params });
}


// ============ 在线监控（/api/aofei-online-monitor） ============
/** 在线监控 · 获取 | POST /api/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi */
export function onLineMonitorGetForecastForApi(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi', data ?? {}, { ...config, params });
}

/** 在线监控 · 获取 | GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationList */
export function onLineMonitorGetPowerStationList(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationList', { ...config, params });
}

/** 在线监控 · 获取 | GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage */
export function onLineMonitorGetPowerStationPage(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage', { ...config, params });
}

/** 在线监控 · 获取 | GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getSiteDetailInfo */
export function onLineMonitorGetSiteDetailInfo(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-online-monitor/onLine_monitor/PowerStation/getSiteDetailInfo', { ...config, params });
}

/** 在线监控 · 获取 | GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/ */
export function onLineMonitorGetStationByUuid(uuid: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/${uuid}`, { ...config, params });
}

/** 在线监控 · 获取 | GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince */
export function onLineMonitorGetStationNumberByProvince(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince', { ...config, params });
}

/** 移动端接口 · 获取 | GET /api/aofei-online-monitor/app/power_device/getDeviceByIot/ */
export function appGetDeviceByIot(id: string, params?: Payload, config?: Payload) {
  return requestClient.get<any>(`/aofei-online-monitor/app/power_device/getDeviceByIot/${id}`, { ...config, params });
}

/** 移动端接口 · 获取 | POST /api/aofei-online-monitor/app/power_station/getEnergyFlowData */
export function appGetEnergyFlowData(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-online-monitor/app/power_station/getEnergyFlowData', data ?? {}, { ...config, params });
}


// ============ 统计报表（/api/aofei-statistic） ============
/** 发电统计 · 获取 | GET /api/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory */
export function powerGenerationGetPowerGenerationHistory(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory', { ...config, params });
}


// ============ 银行流水（/api/aofei-bank） ============
/** 银行流水 · 导出银行流水Excel | POST /api/aofei-bank/bankTrade/exportBankTradeExcel */
export function bankTradeExportBankTradeExcel(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-bank/bankTrade/exportBankTradeExcel', data ?? {}, { ...config, params });
}

/** 银行流水 · 新增 | POST /api/aofei-bank/bankTrade/insert */
export function bankTradeInsert(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-bank/bankTrade/insert', data ?? {}, { ...config, params });
}

/** 银行流水 · 列表查询 | POST /api/aofei-bank/bankTrade/listQuery */
export function bankTradeListQuery(data?: Payload, params?: Payload, config?: Payload) {
  return requestClient.post<any>('/aofei-bank/bankTrade/listQuery', data ?? {}, { ...config, params });
}


// ============ 诊断分析（/api/aofei-diagnostic-analysis） ============
/** 区域分析 · 数据分析 | GET /api/aofei-diagnostic-analysis/areaAnalysis/data */
export function areaAnalysisData(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-diagnostic-analysis/areaAnalysis/data', { ...config, params });
}

/** 逆变器分析 · 数据分析 | GET /api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter */
export function inverterAnalysisDataGeneratedPowerOfInverter(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter', { ...config, params });
}

/** 逆变器分析 · 数据分析 | GET /api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation */
export function inverterAnalysisDataGeneratedPowerOfPowerStation(params?: Payload, config?: Payload) {
  return requestClient.get<any>('/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation', { ...config, params });
}

