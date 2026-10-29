# 新版前端（gfgj.aofeine.com）额外声明的接口
> `gfgj.aofeine.com` 与 `public.aofeine.com` **共用同一后端网关**（登录响应均返回 `serverIp: public.aofeine.com`、`port: 7109`），但 gfgj 的前端产物（`umi.5b18fbde.js`）比 public（`umi.42d124f1.js`）更新，额外声明了下列接口。
>
> 本文件只做差集记录，接口清单与参数取自 `docs/api/inventory.md`（运维账号实测记录）。标注「✅」表示本次用营帐账号 `13632465318` 的 token 在 public 网关实测返回 `code=200`，其余状态（404/503/500）多因缺少路径参数或该服务未在 public 网关暴露，需按实际权限再验证。
>
> 共 **136** 个，其中营帐相关服务（租赁、电量账单、系统设置、系统管理）**61** 个。

## 汇总
| 服务 | 中文 | 额外接口数 | 营帐相关 |
| --- | --- | --- | --- |
| `aofei-alarm` | 告警管理 | 4 | 否 |
| `aofei-charg` | 租赁计费 | 16 | 是 |
| `aofei-clean-drone` | 清洁与无人机 | 13 | 否 |
| `aofei-diagnostic-analysis` | 诊断分析 | 3 | 否 |
| `aofei-energy-benefits` | 电量与账单 | 24 | 是 |
| `aofei-online-monitor` | 在线监控 | 7 | 否 |
| `aofei-power-station` | 电站与设备 | 29 | 否 |
| `aofei-statistic` | 统计报表 | 12 | 否 |
| `aofei-system` | 系统管理 | 6 | 是 |
| `aofei-system-setting` | 系统设置 | 15 | 是 |
| `aofei-weather` | 天气 | 3 | 否 |
| `aofei-work-order` | 工单管理 | 4 | 否 |

## 告警管理（`aofei-alarm`，4 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-alarm/Alarm/countAlarmFault` | — | /Extend/Overview/photovoltaics3 | — |
| 2 | `POST` | `/api/aofei-alarm/app/fault/message/alarmClear` | — | — | — |
| 3 | `POST` | `/api/aofei-alarm/app/fault/message/alarmClearBySite` | — | — | — |
| 4 | `GET` | `/api/aofei-alarm/fault/message/orderPage` | current query；pageSize query；status query；ordered query | /DevOps/workOrderNew/alarmDispatch | 404 |

## 租赁计费（`aofei-charg`，16 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-charg/rent/checkRent/{id}` | — | — | — |
| 2 | `POST` | `/api/aofei-charg/rent/deleteRentById/{id}` | — | — | — |
| 3 | `POST` | `/api/aofei-charg/rent/generateRentDocument` | — | — | — |
| 4 | `POST` | `/api/aofei-charg/rent/getRentFile/{id}` | — | — | — |
| 5 | `POST` | `/api/aofei-charg/rent/miniProgramPush/{id}` | — | — | — |
| 6 | `GET` | `/api/aofei-charg/rent/selectAllConfig` | — | — | 503 |
| 7 | `GET` | `/api/aofei-charg/rent/selectNextMonthRentList` | — | — | 503 |
| 8 | `GET` | `/api/aofei-charg/rent/selectRentList` | — | — | 503 |
| 9 | `GET` | `/api/aofei-charg/rentConfiguration/getExecutionTime` | — | — | 503 |
| 10 | `POST` | `/api/aofei-charg/rentConfiguration/insertRentConfig` | — | — | — |
| 11 | `POST` | `/api/aofei-charg/rentConfiguration/rentDisable/{id}` | — | — | — |
| 12 | `GET` | `/api/aofei-charg/rentConfiguration/selectAllWxUser` | — | — | 503 |
| 13 | `GET` | `/api/aofei-charg/rentConfiguration/selectRentConfig` | — | — | 503 |
| 14 | `GET` | `/api/aofei-charg/rentConfiguration/selectRentConfigById/{id}` | — | — | 503 |
| 15 | `GET` | `/api/aofei-charg/rentConfiguration/selectRentDict` | — | — | 503 |
| 16 | `POST` | `/api/aofei-charg/rentConfiguration/updateRentConfigById` | — | — | — |

## 清洁与无人机（`aofei-clean-drone`，13 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-clean-drone/clean_drone_site_air_line/bindWayLine` | — | — | — |
| 2 | `POST` | `/api/aofei-clean-drone/clean_drone_site_air_line/delete/{id}` | — | — | — |
| 3 | `GET` | `/api/aofei-clean-drone/clean_drone_site_air_line/listQuery` | current query；pageSize query | /DevOps/drone/airLine | 503 |
| 4 | `GET` | `/api/aofei-clean-drone/clean_drone_site_air_line/wayLineControl` | — | — | 503 |
| 5 | `GET` | `/api/aofei-clean-drone/clean_drone_video_record/listQuery` | current query；pageSize query | /DevOps/drone/videoPlayback | 503 |
| 6 | `GET` | `/api/aofei-clean-drone/clean_drone_video_record/video_record` | — | — | 503 |
| 7 | `GET` | `/api/aofei-clean-drone/clean_drone_video_record/video_record_data` | — | — | 503 |
| 8 | `GET` | `/api/aofei-clean-drone/clean_drone/course_reversal/{id}` | — | — | 503 |
| 9 | `POST` | `/api/aofei-clean-drone/clean_drone/delete/{id}` | — | — | — |
| 10 | `POST` | `/api/aofei-clean-drone/clean_drone/insert` | — | — | — |
| 11 | `GET` | `/api/aofei-clean-drone/clean_drone/listQuery` | current query；pageSize query | /DevOps/drone | 503 |
| 12 | `GET` | `/api/aofei-clean-drone/clean_drone/query/{id}` | — | — | 503 |
| 13 | `POST` | `/api/aofei-clean-drone/clean_drone/update` | — | — | — |

## 诊断分析（`aofei-diagnostic-analysis`，3 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStationList` | — | — | -1 |
| 2 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_SortOfPowerStationList` | — | — | ✅ 200 |
| 3 | `GET` | `/api/aofei-diagnostic-analysis/StringAnalysis/getFullServiceHours` | — | — | ✅ 200 |

## 电量与账单（`aofei-energy-benefits`，24 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-energy-benefits/billing/checkBillStatusById/{id}` | — | — | 404 |
| 2 | `GET` | `/api/aofei-energy-benefits/billing/selectReSignBill` | — | — | 404 |
| 3 | `GET` | `/api/aofei-energy-benefits/billing/selectSystemConfirmBill` | — | — | 404 |
| 4 | `POST` | `/api/aofei-energy-benefits/energyAudit/batchCheck` | — | — | — |
| 5 | `POST` | `/api/aofei-energy-benefits/energyAudit/batchDelete` | — | — | — |
| 6 | `GET` | `/api/aofei-energy-benefits/energyAudit/selectEnergyDetail` | — | — | -1 |
| 7 | `GET` | `/api/aofei-energy-benefits/energyAudit/selectEnergyList` | current query；pageSize query；energyStatue query | /EnergyManger/energyExamine | 500 |
| 8 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/powerStationMatching` | — | — | — |
| 9 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/previewInvoice` | — | — | — |
| 10 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/uploadInvoice` | — | — | — |
| 11 | `GET` | `/api/aofei-energy-benefits/energyConfirmation/selectSite` | — | /EnergyManger/energy；/EnergyManger/energyExamine；/EnergyManger/ongrid | 404 |
| 12 | `GET` | `/api/aofei-energy-benefits/energyConfirmation/showGaugeEnergyHistory` | — | — | 404 |
| 13 | `GET` | `/api/aofei-energy-benefits/gridConnectionStatement/exportGridConnectionStatementOneMonth` | — | — | 404 |
| 14 | `POST` | `/api/aofei-energy-benefits/overseasConfirmation/generatingEnergy` | — | — | — |
| 15 | `GET` | `/api/aofei-energy-benefits/overseasConfirmation/getGaugeEnergy/{id}` | — | — | 404 |
| 16 | `POST` | `/api/aofei-energy-benefits/overseasConfirmation/selectEnergyConfirmation` | — | — | — |
| 17 | `GET` | `/api/aofei-energy-benefits/overseasConfirmation/selectSite` | current query；pageSize query | /EnergyManger/energy | 404 |
| 18 | `POST` | `/api/aofei-energy-benefits/overseasConfirmation/updateGaugeEnergy` | — | — | — |
| 19 | `GET` | `/api/aofei-energy-benefits/revenueStatistic/getRevenueByInverterPower` | — | — | 500 |
| 20 | `GET` | `/api/aofei-energy-benefits/revenueStatistic/selectSnapshotTRevenueStatisticsReportList` | — | — | 404 |
| 21 | `GET` | `/api/aofei-energy-benefits/revenueStatistic/selectTRevenueStatisticsReportList` | — | — | 425 |
| 22 | `POST` | `/api/aofei-energy-benefits/revenueStatistic/snapshotEarningsReport` | — | — | — |
| 23 | `POST` | `/api/aofei-energy-benefits/revenueStatistic/updateBatchTrevenueStatisticsReport/{id}` | — | — | — |
| 24 | `POST` | `/api/aofei-energy-benefits/revenueStatistic/updateTrevenueStatisticsReport` | — | — | — |

## 在线监控（`aofei-online-monitor`，7 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-online-monitor/app/informations/getTotalData` | — | /Extend/Overview/photovoltaics；/Extend/Overview/photovoltaics2；/Extend/Overview/photovoltaics3；/Extend/Overview/photovoltaics5 | ✅ 200 |
| 2 | `GET` | `/api/aofei-online-monitor/app/power_device/getDeviceBySn/{id}` | — | 电站管理/实时监测；/PowerStation/device | 500 |
| 3 | `GET` | `/api/aofei-online-monitor/app/power_device/getDeviceByStation` | StationUuid query | /Analysis/inverter；/PowerStation/device | 400 |
| 4 | `POST` | `/api/aofei-online-monitor/app/power_device/getRealTimeDev` | devSN body | /PowerStation/device | — |
| 5 | `GET` | `/api/aofei-online-monitor/app/power_device/getRealTimeGaugeTable` | devSN query | 电站管理/实时监测 | 400 |
| 6 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice/getRealTimeStatus/{id}` | sn query | 电站管理/实时监测；/PowerStation/device | ✅ 200 |
| 7 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/{uuid}` | — | 电站管理/电站列表 | ✅ 200 |

## 电站与设备（`aofei-power-station`，29 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/dayMppt/getAreaSiteTree` | endDate query | /Analysis/newPowerPlantCleaningAnalysis；诊断分析/电站清洗分析 | 404 |
| 2 | `GET` | `/api/aofei-power-station/dayMppt/pv/detail` | siteUuid query；startDate query；endDate query | /Analysis/newPowerPlantCleaningAnalysis；诊断分析/电站清洗分析 | 404 |
| 3 | `GET` | `/api/aofei-power-station/dayMppt/site/page` | siteUuid query；current query；pageSize query；startDate query；endDate query | /Analysis/newPowerPlantCleaningAnalysis；诊断分析/电站清洗分析 | 404 |
| 4 | `POST` | `/api/aofei-power-station/powerIndex/getPowerIndexBillDetail` | queryTime body；billStatus body；energyStatus body | /PowerStation/home | — |
| 5 | `POST` | `/api/aofei-power-station/powerIndex/getPowerIndexDetail` | — | /PowerStation/home | — |
| 6 | `POST` | `/api/aofei-power-station/powerIndex/getPowerIndexElectricityStatisticDetail` | queryYearMonth body；timeType body | /PowerStation/home | — |
| 7 | `POST` | `/api/aofei-power-station/powerIndex/getPowerIndexGaugeTableDetail` | — | /PowerStation/home | — |
| 8 | `POST` | `/api/aofei-power-station/powerIndex/getPowerIndexUnNotedDetail` | current body；pageSize body | /PowerStation/home | — |
| 9 | `POST` | `/api/aofei-power-station/PowerStation/power_station/deleteGenerationComparison/{id}` | — | — | — |
| 10 | `GET` | `/api/aofei-power-station/PowerStation/power_station/download` | — | — | 500 |
| 11 | `POST` | `/api/aofei-power-station/PowerStation/power_station/generationComparison` | — | — | — |
| 12 | `GET` | `/api/aofei-power-station/PowerStation/power_station/getGaugeInfo` | — | — | ✅ 200 |
| 13 | `POST` | `/api/aofei-power-station/PowerStation/power_station/manualGenerationComparison` | — | — | — |
| 14 | `GET` | `/api/aofei-power-station/PowerStation/power_station/selectComparison` | — | — | 500 |
| 15 | `GET` | `/api/aofei-power-station/PowerStation/power_station/showUpdateGenerationComparison` | — | — | 500 |
| 16 | `POST` | `/api/aofei-power-station/PowerStation/power_station/updateGenerationComparison` | — | — | — |
| 17 | `POST` | `/api/aofei-power-station/PowerStation/string_management/createWorkOrderStringHealth` | — | — | — |
| 18 | `GET` | `/api/aofei-power-station/PowerStation/string_management/getStringHealthBatchList` | — | 诊断分析/电站组串分析；/PowerStation/visualDisplay | ✅ 200 |
| 19 | `GET` | `/api/aofei-power-station/PowerStation/string_management/getStringHealthList` | current query；pageSize query；siteUuid query；stringHealthLevelList query；stringHealthBatchId query | /PowerStation/visualDisplay | -1 |
| 20 | `GET` | `/api/aofei-power-station/PowerStation/string_management/isLastStringHealthBatch` | stringHealthBatchId query | /PowerStation/visualDisplay | ✅ 200 |
| 21 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/operationManager/statistic` | — | — | 404 |
| 22 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/progress` | accuracy query；month query | /PowerStation/platformHomepage | -1 |
| 23 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/progress/operationManager` | accuracy query；month query | /PowerStation/platformHomepage | -1 |
| 24 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/progress/site` | — | — | -1 |
| 25 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/progress/site/export` | — | — | -1 |
| 26 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/progress/site/pv` | — | — | -1 |
| 27 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/statistics` | — | /PowerStation/platformHomepage | -1 |
| 28 | `GET` | `/api/aofei-power-station/siteExceptionFactor/list/{id}` | — | — | 404 |
| 29 | `POST` | `/api/aofei-power-station/siteExceptionFactor/save` | — | — | — |

## 统计报表（`aofei-statistic`，12 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-statistic/operationStatistics/downloadExcel` | — | — | — |
| 2 | `GET` | `/api/aofei-statistic/operationStatistics/generateStatistical` | — | — | 425 |
| 3 | `POST` | `/api/aofei-statistic/operationStatistics/refreshData` | — | — | — |
| 4 | `POST` | `/api/aofei-statistic/operationStatistics/updateRemark` | — | — | — |
| 5 | `GET` | `/api/aofei-statistic/PowerStationAssetsStatistics/listQueryAssetsStatistic` | — | — | 500 |
| 6 | `POST` | `/api/aofei-statistic/report/download` | — | — | — |
| 7 | `POST` | `/api/aofei-statistic/report/getReportData` | — | — | — |
| 8 | `GET` | `/api/aofei-statistic/Statistic/EmissionReduction/getDistrict` | — | /Analysis/report；/Analysis/string；/Statistical/emissionReduction | ✅ 200 |
| 9 | `GET` | `/api/aofei-statistic/Statistic/PowerGeneration/getAllPowerGenerationHistory` | dateTime query；granularity query | /Extend/Overview/photovoltaics；/Extend/Overview/photovoltaics3；/Extend/Overview/photovoltaics5；/PowerStation/visualDisplay | 500 |
| 10 | `GET` | `/api/aofei-statistic/Statistic/PowerGeneration/getEnergyMonth` | date query | /Extend/Overview/photovoltaics2 | 500 |
| 11 | `GET` | `/api/aofei-statistic/Statistic/PowerGeneration/getPowerGeneration` | — | — | 500 |
| 12 | `GET` | `/api/aofei-statistic/Statistic/PowerGeneration/v2/getRealTimePower` | — | /Extend/Overview/photovoltaics；/Extend/Overview/photovoltaics2；/Extend/Overview/photovoltaics3 | ✅ 200 |

## 系统管理（`aofei-system`，6 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system/download/{ym}/image/1782287512827_%E6%9E%97%E6%9D%B0%E5%9D%87.jpg` | token query | /PowerStation/platformHomepage | — |
| 2 | `GET` | `/api/aofei-system/organization/getRegionTree` | — | — | ✅ 200 |
| 3 | `GET` | `/api/aofei-system/system/dict/getKey/alarm_level` | — | /AlarmManagement/alarmClassification | ✅ 200 |
| 4 | `GET` | `/api/aofei-system/system/dict/getKey/pv_type` | — | 诊断分析/电站组串分析；电站管理/组串信息 | ✅ 200 |
| 5 | `GET` | `/api/aofei-system/system/dict/getKey/roof_structure` | — | /DevOps/workOrderNew/addInspection | ✅ 200 |
| 6 | `GET` | `/api/aofei-system/system/dict/getKeyTreeByLevel` | level query；needValue query；needChildren query；code query | 运维管理/巡检工单；/DevOps/workOrderNew/addInspection；运维管理/工单时间线 | 404 |

## 系统设置（`aofei-system-setting`，15 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system-setting/electrovalencyEitherRecord/downloadFile` | — | — | — |
| 2 | `POST` | `/api/aofei-system-setting/electrovalencyEitherRecord/editAuditInfo` | — | — | — |
| 3 | `GET` | `/api/aofei-system-setting/electrovalencyEitherRecord/electrovalencyEitherDict` | — | — | 404 |
| 4 | `GET` | `/api/aofei-system-setting/electrovalencyEitherRecord/selectAuditInfo` | — | — | 404 |
| 5 | `POST` | `/api/aofei-system-setting/electrovalencyEitherRecord/selectAuditList` | — | — | — |
| 6 | `GET` | `/api/aofei-system-setting/electrovalencyEitherRecord/selectCountWaitAudit` | — | — | — |
| 7 | `POST` | `/api/aofei-system-setting/electrovalencyEitherRecord/uploadFile` | — | — | — |
| 8 | `GET` | `/api/aofei-system-setting/overseasCharging/selectCharging` | — | — | 500 |
| 9 | `GET` | `/api/aofei-system-setting/overseasCharging/selectChargingById/{id}` | — | — | 500 |
| 10 | `POST` | `/api/aofei-system-setting/overseasCharging/updateCharging` | — | — | — |
| 11 | `POST` | `/api/aofei-system-setting/timeInterval/deleteTimeinterval/{id}` | — | — | — |
| 12 | `POST` | `/api/aofei-system-setting/timeInterval/insertTimeinterval` | — | — | — |
| 13 | `GET` | `/api/aofei-system-setting/timeInterval/selectTimeinterval` | pageSize query；current query | /EnergyManger/period | ✅ 200 |
| 14 | `GET` | `/api/aofei-system-setting/timeInterval/showInsertTimeinterval` | — | — | ✅ 200 |
| 15 | `POST` | `/api/aofei-system-setting/timeInterval/updateTimeinterval` | — | — | — |

## 天气（`aofei-weather`，3 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-weather/ai/getRecommendationsGroup` | date query | /Analysis/newPowerPlantCleaningAnalysis；诊断分析/电站清洗分析 | 404 |
| 2 | `GET` | `/api/aofei-weather/ai/getReport` | siteUuid query；date query | /Analysis/newPowerPlantCleaningAnalysis；诊断分析/电站清洗分析 | 404 |
| 3 | `GET` | `/api/aofei-weather/ai/getReport/region` | — | — | 404 |

## 工单管理（`aofei-work-order`，4 个）
| # | 方法 | 路径 | 参数 | 页面 | 实测 |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-work-order/v2/workOrder/getOrderPdf/{id}` | — | — | 404 |
| 2 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/{id}` | — | — | — |
| 3 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/create` | — | — | — |
| 4 | `GET` | `/api/aofei-work-order/v2/workOrder/timeLine/site` | siteUuid query；date query；current query；pageSize query | 运维管理/工单时间线 | 404 |
