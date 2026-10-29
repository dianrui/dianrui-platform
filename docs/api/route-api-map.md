# 页面 ↔ 接口映射（实测）

> 每个前端路由加载时实际发出的接口（已排除每次导航都会调用的 `getLoginDetail` / `getAllMenuList`）。

| 页面 | 状态 | 接口 |
|---|---|---|
| `/AlarmManagement/` | 仅全局调用 | — |
| `/AlarmManagement/alarmClassification` | 正常 | `GET /api/aofei-system/system/dict/getKey/alarm_level`<br>`GET /api/aofei-alarm/fault/type/page` |
| `/AlarmManagement/alarmClassificationMapping` | 正常 | `GET /api/aofei-alarm/fault/type/mapping/page`<br>`GET /api/aofei-alarm/fault/type/page` |
| `/Analysis/` | 仅全局调用 | — |
| `/Analysis/StringHealth` | 正常（本地页面，原站无此路由） | `GET /api/aofei-power-station/PowerStation/string_management/getStringHealthBatchList`<br>`GET /api/aofei-power-station/PowerStation/power_station/page`<br>`GET /api/aofei-power-station/PowerStation/string_management/getStringHealthList`（`stringHealthLevelList` 必传，缺省 500） |
| `/Analysis/StringInverterAnalysis` | 正常 | `GET /api/aofei-power-station/PowerStation/string_management/getStringHealthBatchList`<br>`GET /api/aofei-system/role/getCurrentUserAllRoleNameList/{id}`<br>`GET /api/aofei-system/system/dict/getKey/pv_type`<br>`GET /api/aofei-power-station/PowerStation/power_station/v3/getAreaTreePowerStationList`<br>`GET /api/aofei-power-station/PowerStation/string_management/v2/getPowerStationStringAnalysisList` |
| `/Analysis/area` | 正常 | `GET /api/aofei-power-station/PowerStation/health/area/countByRegion`<br>`GET /api/aofei-power-station/PowerStation/health/area/page`<br>`GET /api/aofei-power-station/PowerStation/health/area/getTreeByPowerStation` |
| `/Analysis/inverter` | 正常 | `GET /api/aofei-power-station/PowerStation/device_management/dynamictype`<br>`GET /api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPower`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage`<br>`GET /api/aofei-online-monitor/app/power_device/getDeviceByStation` |
| `/Analysis/newPowerPlantCleaningAnalysis` | 正常 | `GET /api/aofei-power-station/dayMppt/getAreaSiteTree`<br>`GET /api/aofei-weather/ai/getRecommendationsGroup`<br>`GET /api/aofei-power-station/powerStationPollute/getSetting`<br>`GET /api/aofei-weather/ai/getReport`<br>`GET /api/aofei-power-station/dayMppt/site/page`<br>`GET /api/aofei-power-station/dayMppt/pv/detail` |
| `/Analysis/powerPlantCleaningAnalysis` | 正常 | `GET /api/aofei-power-station/dayMppt/getAreaSiteTree`<br>`GET /api/aofei-weather/ai/getRecommendationsGroup`<br>`GET /api/aofei-weather/ai/getReport`<br>`GET /api/aofei-power-station/powerStationPollute/getSetting`<br>`GET /api/aofei-power-station/dayMppt/site/page`<br>`GET /api/aofei-power-station/dayMppt/pv/detail` |
| `/Analysis/powerstation` | 正常 | `GET /api/aofei-system/accountManager/selectAllSite` |
| `/Analysis/report` | 正常 | `GET /api/aofei-statistic/Statistic/EmissionReduction/getDistrict`<br>`GET /api/aofei-diagnostic-analysis/stringAnomalyReport/getRegularReport` |
| `/Analysis/string` | 正常 | `GET /api/aofei-statistic/Statistic/EmissionReduction/getDistrict`<br>`GET /api/aofei-system/accountManager/selectAllSite` |
| `/Charge/` | 403 无权限 | — |
| `/Charge/aging` | 403 无权限 | — |
| `/Charge/billing` | 403 无权限 | — |
| `/Charge/billing/confirm` | 403 无权限 | — |
| `/Charge/billing/resign` | 403 无权限 | — |
| `/Charge/electricityPrice` | 403 无权限 | — |
| `/Charge/invoice/record` | 403 无权限 | — |
| `/Charge/invoice/upload` | 403 无权限 | — |
| `/Charge/liquidated` | 403 无权限 | — |
| `/Charge/onlinePrice` | 403 无权限 | — |
| `/Charge/payment` | 403 无权限 | — |
| `/Charge/priceChange` | 403 无权限 | — |
| `/Charge/setting` | 403 无权限 | — |
| `/Charge/setting/billTemplate` | 403 无权限 | — |
| `/DevOps/` | 仅全局调用 | — |
| `/DevOps/AlarmHandling` | 404 路由不存在 | — |
| `/DevOps/drone` | 正常 | `GET /api/aofei-clean-drone/clean_drone/listQuery` |
| `/DevOps/drone/airLine` | 正常 | `GET /api/aofei-clean-drone/clean_drone_site_air_line/listQuery` |
| `/DevOps/drone/videoPlayback` | 正常 | `GET /api/aofei-clean-drone/clean_drone_video_record/listQuery` |
| `/DevOps/maintenance` | 正常 | `GET /api/aofei-system/dict/selectDictInfoByCatKey`<br>`GET /api/aofei-work-order/WorkOrder/workOrder/listRecord` |
| `/DevOps/workOrder` | 正常 | `GET /api/aofei-system/role/getCurrentUserAllRoleNameList/{id}`<br>`GET /api/aofei-work-order/v2/workOrder/getWorkOrder`<br>`GET /api/aofei-work-order/v2/workOrder/getOperationMan` |
| `/DevOps/workOrder/` | 正常 | `GET /api/aofei-system/role/getCurrentUserAllRoleNameList/{id}`<br>`GET /api/aofei-work-order/v2/workOrder/getWorkOrder`<br>`GET /api/aofei-work-order/v2/workOrder/getOperationMan` |
| `/DevOps/workOrder/ALARM_LOSS_ORDER` | 正常 | `GET /api/aofei-system/role/getCurrentUserAllRoleNameList/{id}`<br>`GET /api/aofei-work-order/v2/workOrder/getWorkOrder`<br>`GET /api/aofei-work-order/v2/workOrder/getOperationMan` |
| `/DevOps/workOrder/INSPECTION_ORDER` | 正常 | `GET /api/aofei-system/role/getCurrentUserAllRoleNameList/{id}`<br>`GET /api/aofei-system/system/dict/getKeyTreeByLevel`<br>`GET /api/aofei-work-order/v2/workOrder/getWorkOrder`<br>`GET /api/aofei-work-order/v2/workOrder/getOperationMan` |
| `/DevOps/workOrder/STRING_UPHOLD_ORDER` | 正常 | `GET /api/aofei-system/role/getCurrentUserAllRoleNameList/{id}`<br>`GET /api/aofei-work-order/v2/workOrder/getOperationMan`<br>`GET /api/aofei-work-order/v2/workOrder/getWorkOrder` |
| `/DevOps/workOrderNew/addInspection` | 正常 | `GET /api/aofei-system/system/dict/getKey/roof_structure`<br>`GET /api/aofei-system/system/dict/getKeyTreeByLevel`<br>`GET /api/aofei-work-order/v2/workOrder/getOperationMan`<br>`GET /api/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList` |
| `/DevOps/workOrderNew/alarmDispatch` | 正常 | `GET /api/aofei-work-order/v2/workOrder/getOperationMan`<br>`GET /api/aofei-alarm/fault/message/orderPage` |
| `/DevOps/workOrderTimeline` | 正常 | `GET /api/aofei-system/system/dict/getKeyTreeByLevel`<br>`GET /api/aofei-system/accountManager/selectAllSite`<br>`GET /api/aofei-work-order/v2/workOrder/timeLine/site` |
| `/EnergyManger/` | 仅全局调用 | — |
| `/EnergyManger/electricComparison` | 403 无权限 | — |
| `/EnergyManger/energy` | 正常 | `GET /api/aofei-system-setting/charging/selectAllSettlementOrgan`<br>`GET /api/aofei-energy-benefits/overseasConfirmation/selectSite`<br>`GET /api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganization`<br>`GET /api/aofei-energy-benefits/energyConfirmation/selectSite`<br>`POST /api/aofei-energy-benefits/energyConfirmation/selectEnergyConfirmation` |
| `/EnergyManger/energyExamine` | 正常 | `GET /api/aofei-system-setting/charging/selectAllSettlementOrgan`<br>`GET /api/aofei-energy-benefits/energyAudit/selectEnergyList`<br>`GET /api/aofei-energy-benefits/energyConfirmation/selectSite` |
| `/EnergyManger/ongrid` | 正常 | `GET /api/aofei-system-setting/charging/selectAllSettlementOrgan`<br>`GET /api/aofei-energy-benefits/gridConnectionStatement/selectGridConnectionStatement`<br>`GET /api/aofei-energy-benefits/energyConfirmation/selectSite` |
| `/EnergyManger/period` | 正常 | `GET /api/aofei-system-setting/onlinePrice/getAllProvince`<br>`GET /api/aofei-system-setting/timeInterval/selectTimeinterval` |
| `/Extend/` | 仅全局调用 | — |
| `/Extend/Overview/photovoltaics` | 正常 | `GET /api/aofei-statistic/Statistic/PowerGeneration/getAllPowerGenerationHistory`<br>`GET /api/aofei-online-monitor/app/informations/getTotalData`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage`<br>`GET /api/aofei-statistic/Statistic/PowerGeneration/v2/getRealTimePower` |
| `/Extend/Overview/photovoltaics2` | 正常 | `GET /api/aofei-statistic/Statistic/PowerGeneration/getEnergyMonth`<br>`GET /api/aofei-online-monitor/app/informations/getTotalData`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince`<br>`GET /api/aofei-statistic/Statistic/PowerGeneration/v2/getRealTimePower` |
| `/Extend/Overview/photovoltaics3` | 正常 | `POST /api/aofei-alarm/Alarm/countAlarmFault`<br>`GET /api/aofei-statistic/Statistic/PowerGeneration/getAllPowerGenerationHistory`<br>`GET /api/aofei-online-monitor/app/informations/getTotalData`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage`<br>`GET /api/aofei-statistic/Statistic/PowerGeneration/v2/getRealTimePower` |
| `/Extend/Overview/photovoltaics4` | 仅全局调用 | — |
| `/Extend/Overview/photovoltaics5` | 正常 | `GET /api/aofei-statistic/Statistic/PowerGeneration/getAllPowerGenerationHistory`<br>`GET /api/aofei-online-monitor/app/informations/getTotalData` |
| `/Finance/` | 仅全局调用 | — |
| `/Finance/bank` | 正常 | `GET /api/aofei-system-setting/charging/selectAllSettlementOrgan`<br>`GET /api/aofei-system/accountManager/selectAllSite`<br>`POST /api/aofei-bank/bankTrade/listQuery` |
| `/Finance/electricCharge` | 403 无权限 | — |
| `/Finance/kingdee` | 正常 | `GET /api/aofei-system-setting/charging/selectAllSettlementOrgan`<br>`GET /api/aofei-system/accountManager/selectAllSite` |
| `/Monitor/device` | 404 路由不存在 | — |
| `/Monitor/powerStation` | 404 路由不存在 | — |
| `/PowerStation/` | 仅全局调用 | — |
| `/PowerStation/RealTimeMonitoring` | 正常 | `GET /api/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree`<br>`GET /api/aofei-power-station/PowerStation/power_station/getSiteTreeDeviceList`<br>`GET /api/aofei-online-monitor/app/power_device/getDeviceBySn/{id}`<br>`GET /api/aofei-online-monitor/app/power_device/getRealTimeGaugeTable`<br>`GET /api/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice/getRealTimeStatus/{id}` |
| `/PowerStation/device` | 正常 | `GET /api/aofei-power-station/PowerStation/device_management/dynamictype`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage`<br>`GET /api/aofei-online-monitor/app/power_device/getDeviceByStation`<br>`GET /api/aofei-online-monitor/app/power_device/getDeviceBySn/{id}`<br>`GET /api/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice/getRealTimeStatus/{id}`<br>`POST /api/aofei-online-monitor/app/power_device/getRealTimeDev` |
| `/PowerStation/deviceList` | 正常 | `GET /api/aofei-power-station/PowerStation/device_management/dynamictype`<br>`GET /api/aofei-power-station/PowerStation/device_management/page` |
| `/PowerStation/home` | 正常 | `POST /api/aofei-power-station/powerIndex/getPowerIndexBillDetail`<br>`POST /api/aofei-power-station/powerIndex/getPowerIndexElectricityStatisticDetail`<br>`POST /api/aofei-power-station/powerIndex/getPowerIndexGaugeTableDetail`<br>`POST /api/aofei-power-station/powerIndex/getPowerIndexDetail`<br>`POST /api/aofei-power-station/powerIndex/getPowerIndexUnNotedDetail` |
| `/PowerStation/huawei/device` | 正常 | `GET /api/aofei-power-station/PowerStation/huawei_device/getAllStation` |
| `/PowerStation/huawei/powerstation` | 正常 | `GET /api/aofei-power-station/PowerStation/huawei_device/getHuaWeiStation` |
| `/PowerStation/platformHomepage` | 正常 | `GET /api/aofei-power-station/powerStationProductionPlanning/progress`<br>`GET /api/aofei-power-station/powerStationProductionPlanning/progress/operationManager`<br>`GET /api/aofei-power-station/powerStationProductionPlanning/statistics`<br>`GET /api/aofei-system/download/{ym}/image/1782287512827_%E6%9E%97%E6%9D%B0%E5%9D%87.jpg` |
| `/PowerStation/powerStation` | 正常 | `GET /api/aofei-power-station/PowerStation/power_station/getPowerStationTree`<br>`POST /api/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/{uuid}`<br>`GET /api/aofei-power-station/PowerStation/cleanHistory/page`<br>`GET /api/aofei-diagnostic-analysis/areaAnalysis/data`<br>`GET /api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation`<br>`POST /api/aofei-online-monitor/app/power_station/getEnergyFlowData`<br>`GET /api/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory` |
| `/PowerStation/powerStationList` | 403 无权限 | — |
| `/PowerStation/string` | 正常 | `GET /api/aofei-system/system/dict/getKey/pv_type`<br>`GET /api/aofei-power-station/PowerStation/StringDetail/getDeviceList`<br>`GET /api/aofei-power-station/powerStationProductionPlanning/list/responsiblePerson`<br>`GET /api/aofei-system/accountManager/selectAllSite` |
| `/PowerStation/visualDisplay` | 正常 | `GET /api/aofei-power-station/PowerStation/string_management/getStringHealthBatchList`<br>`GET /api/aofei-statistic/Statistic/PowerGeneration/getAllPowerGenerationHistory`<br>`GET /api/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList`<br>`GET /api/aofei-work-order/v2/workOrder/getResponsiblePerson`<br>`GET /api/aofei-power-station/PowerStation/string_management/isLastStringHealthBatch`<br>`GET /api/aofei-power-station/PowerStation/string_management/getStringHealthList` |
| `/Rent/` | 403 无权限 | — |
| `/Rent/list` | 403 无权限 | — |
| `/Rent/setting` | 403 无权限 | — |
| `/Statistical/` | 仅全局调用 | — |
| `/Statistical/alarm` | 正常 | `GET /api/aofei-system/accountManager/selectAllSite` |
| `/Statistical/assets` | 403 无权限 | — |
| `/Statistical/curve` | 正常 | `GET /api/aofei-system/accountManager/selectAllSite`<br>`GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince` |
| `/Statistical/earning` | 正常 | `GET /api/aofei-system/accountManager/selectAllSite` |
| `/Statistical/emissionReduction` | 正常 | `GET /api/aofei-statistic/Statistic/EmissionReduction/getDistrict`<br>`GET /api/aofei-statistic/Statistic/EmissionReduction/getEmissionReduction` |
| `/Statistical/gridConnection` | 正常 | `GET /api/aofei-energy-benefits/gridConnection/selectGridConnection`<br>`GET /api/aofei-system/accountManager/selectAllSite` |
| `/Statistical/operations` | 403 无权限 | — |
| `/Statistical/powerGeneration` | 正常 | `GET /api/aofei-system/accountManager/selectAllSite` |
| `/Statistical/settlementOrgan` | 正常 | `GET /api/aofei-system/SettlementOrgan/selectOrgan` |
| `/Statistical/workOrder` | 正常 | `GET /api/aofei-system/accountManager/selectAllSite` |
| `/StringAnalysis/` | 404 路由不存在 | — |
| `/SysConfig/` | 403 无权限 | — |
| `/System/` | 仅全局调用 | — |
| `/System/account` | 正常 | `GET /api/aofei-system/accountManager/selectAllRole`<br>`GET /api/aofei-system/accountManager/selectAccount`<br>`GET /api/aofei-system/accountManager/selectAllSite` |
| `/System/dataDictionary` | 正常 | `GET /api/aofei-system/system/dict/getKey` |
| `/System/log/action` | 正常 | `GET /api/aofei-system/log/selectLog` |
| `/System/log/login` | 正常 | `GET /api/aofei-system/loginLog/selectLoginLog` |
| `/System/organization/` | 正常 | `GET /api/aofei-system/organization/selectOrganization` |
| `/System/role` | 正常 | `GET /api/aofei-system/role/selectRole` |
| `/User/transform` | 仅全局调用 | — |
