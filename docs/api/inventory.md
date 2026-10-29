# 运维平台接口清单

> 来源：`https://gfgj.aofeine.com` 前端打包产物静态抽取 + 登录后逐页流量抓取（账号 13723611072，角色：运维经理）。
>
> 共 **371** 个接口；实测调用 **97** 个（其中 91 个成功、6 个返回 425 无权限）。
>
> 未实测的接口来自前端 JS 产物（客户端已声明，但当前账号未在页面触发，多为新增/编辑/删除等交互动作）。
>
> 生成时间：2026/10/29 21:42:27

## 模块分布

| 模块 | 中文 | 接口数 | 实测 | 无权限 |
|---|---|---|---|---|
| `auth-server` | 登录鉴权服务 | 6 | 2 | 0 |
| `aofei-alarm` | 告警管理 | 11 | 4 | 0 |
| `aofei-bank` | 银行流水 | 1 | 1 | 0 |
| `aofei-charg` | 租赁 | 16 | 0 | 0 |
| `aofei-clean-drone` | 清洗与无人机 | 13 | 3 | 0 |
| `aofei-diagnostic-analysis` | 诊断分析 | 18 | 4 | 0 |
| `aofei-energy-benefits` | 收益管理 | 66 | 6 | 4 |
| `aofei-manager` | 登录与菜单 | 2 | 2 | 0 |
| `aofei-online-monitor` | 在线监测 | 15 | 11 | 0 |
| `aofei-power-station` | 电站与设备 | 89 | 32 | 0 |
| `aofei-statistic` | 统计报表 | 18 | 6 | 0 |
| `aofei-system` | 系统管理 | 51 | 16 | 0 |
| `aofei-system-setting` | 系统设置 | 28 | 3 | 2 |
| `aofei-weather` | 天气与 AI 报告 | 3 | 2 | 0 |
| `aofei-work-order` | 工单管理 | 34 | 5 | 0 |

## 登录鉴权服务（`auth-server`）

登录/登出/微信登录/找回密码（不在 /api 前缀下）

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/auth-server/weXinPlatform/getAccessToken/{code}` | 查询 | 路径参数 `path` | 读 | /user/ForgotPwd | — |
| 2 | POST | `/auth-server/weXinLogin` | 认证 | — | 读 | /user/ForgotPwd | — |
| 3 | POST | `/auth-server/VerificationCode/sendCodeForResetPassword` | 认证 | — | 读 | /user/ForgotPwd | — |
| 4 | POST | `/auth-server/resetpassword` | 认证 | — | 写 | /user/ForgotPwd | — |
| 5 | POST | `/auth-server/doLogout` | 认证 | — | 读 | 全局 | ✅ |
| 6 | POST | `/auth-server/doLogin` | 认证 | username `body`<br>password `body`<br>loginType `body`<br>platform `body` | 读 | 全局 | ✅ |

## 告警管理（`aofei-alarm`）

故障类型、告警分级、映射

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-alarm/Alarm/countAlarmFault` | 统计汇总 | — | 读 | /Extend/Overview/photovoltaics3 | ✅ |
| 2 | POST | `/api/aofei-alarm/app/fault/message/alarmClear` | 调用 | — | 读 | — | — |
| 3 | POST | `/api/aofei-alarm/app/fault/message/alarmClearBySite` | 调用 | — | 读 | — | — |
| 4 | GET | `/api/aofei-alarm/fault/message/orderPage` | 调用 | current `query`<br>pageSize `query`<br>status `query`<br>ordered `query` | 读 | /DevOps/workOrderNew/alarmDispatch | ✅ |
| 5 | POST | `/api/aofei-alarm/fault/type/delete` | 删除 | — | 写 | — | — |
| 6 | POST | `/api/aofei-alarm/fault/type/mapping/delete` | 删除 | — | 写 | — | — |
| 7 | GET | `/api/aofei-alarm/fault/type/mapping/page` | 分页查询 | current `query`<br>pageSize `query` | 读 | /AlarmManagement/alarmClassificationMapping | ✅ |
| 8 | POST | `/api/aofei-alarm/fault/type/mapping/parse/csv` | 上传/导入 | — | 写 | — | — |
| 9 | POST | `/api/aofei-alarm/fault/type/mapping/update` | 更新 | — | 写 | — | — |
| 10 | GET | `/api/aofei-alarm/fault/type/page` | 分页查询 | current `query`<br>pageSize `query` | 读 | /AlarmManagement/alarmClassification<br>/AlarmManagement/alarmClassificationMapping | ✅ |
| 11 | POST | `/api/aofei-alarm/fault/type/update` | 更新 | — | 写 | — | — |

## 银行流水（`aofei-bank`）

银行交易流水查询

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-bank/bankTrade/listQuery` | 分页查询 | current `body`<br>pageSize `body`<br>startTime `body`<br>endTime `body`<br>tradeType `body`<br>orderBy `body` | 读 | /Finance/bank | ✅ |

## 租赁（`aofei-charg`）

租金配置、账单、小程序推送

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-charg/rent/checkRent/{id}` | 审核/确认 | 路径参数 `path` | 写 | — | — |
| 2 | POST | `/api/aofei-charg/rent/deleteRentById/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 3 | POST | `/api/aofei-charg/rent/generateRentDocument` | 调用 | — | 写 | — | — |
| 4 | POST | `/api/aofei-charg/rent/getRentFile/{id}` | 导出/下载 | 路径参数 `path` | 读 | — | — |
| 5 | POST | `/api/aofei-charg/rent/miniProgramPush/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 6 | GET | `/api/aofei-charg/rent/selectAllConfig` | 查询 | — | 读 | — | — |
| 7 | GET | `/api/aofei-charg/rent/selectNextMonthRentList` | 查询 | — | 读 | — | — |
| 8 | GET | `/api/aofei-charg/rent/selectRentList` | 查询 | — | 读 | — | — |
| 9 | GET | `/api/aofei-charg/rentConfiguration/getExecutionTime` | 查询 | — | 读 | — | — |
| 10 | POST | `/api/aofei-charg/rentConfiguration/insertRentConfig` | 新增 | — | 写 | — | — |
| 11 | POST | `/api/aofei-charg/rentConfiguration/rentDisable/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 12 | GET | `/api/aofei-charg/rentConfiguration/selectAllWxUser` | 查询 | — | 读 | — | — |
| 13 | GET | `/api/aofei-charg/rentConfiguration/selectRentConfig` | 查询 | — | 读 | — | — |
| 14 | GET | `/api/aofei-charg/rentConfiguration/selectRentConfigById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 15 | GET | `/api/aofei-charg/rentConfiguration/selectRentDict` | 字典/选项 | — | 读 | — | — |
| 16 | POST | `/api/aofei-charg/rentConfiguration/updateRentConfigById` | 更新 | — | 写 | — | — |

## 清洗与无人机（`aofei-clean-drone`）

无人机航线/视频、清洗记录

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-clean-drone/clean_drone_site_air_line/bindWayLine` | 调用 | — | 写 | — | — |
| 2 | POST | `/api/aofei-clean-drone/clean_drone_site_air_line/delete/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 3 | GET | `/api/aofei-clean-drone/clean_drone_site_air_line/listQuery` | 分页查询 | current `query`<br>pageSize `query` | 读 | /DevOps/drone/airLine | ✅ |
| 4 | GET | `/api/aofei-clean-drone/clean_drone_site_air_line/wayLineControl` | 调用 | — | 读 | — | — |
| 5 | GET | `/api/aofei-clean-drone/clean_drone_video_record/listQuery` | 分页查询 | current `query`<br>pageSize `query` | 读 | /DevOps/drone/videoPlayback | ✅ |
| 6 | GET | `/api/aofei-clean-drone/clean_drone_video_record/video_record` | 调用 | — | 读 | — | — |
| 7 | GET | `/api/aofei-clean-drone/clean_drone_video_record/video_record_data` | 调用 | — | 读 | — | — |
| 8 | GET | `/api/aofei-clean-drone/clean_drone/course_reversal/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 9 | POST | `/api/aofei-clean-drone/clean_drone/delete/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 10 | POST | `/api/aofei-clean-drone/clean_drone/insert` | 新增 | — | 写 | — | — |
| 11 | GET | `/api/aofei-clean-drone/clean_drone/listQuery` | 分页查询 | current `query`<br>pageSize `query` | 读 | /DevOps/drone | ✅ |
| 12 | GET | `/api/aofei-clean-drone/clean_drone/query/{id}` | 查询 | 路径参数 `path` | 读 | — | — |
| 13 | POST | `/api/aofei-clean-drone/clean_drone/update` | 更新 | — | 写 | — | — |

## 诊断分析（`aofei-diagnostic-analysis`）

清洗分析、组串健康、报告、区域分析

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-diagnostic-analysis/areaAnalysis/data` | 调用 | powerStationUuid `query`<br>startTime `query`<br>type `query`<br>endTime `query` | 读 | 电站管理/电站列表 | ✅ |
| 2 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPower` | 调用 | sn `query`<br>time `query` | 读 | /Analysis/inverter | ✅ |
| 3 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter` | 调用 | — | 读 | — | — |
| 4 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation` | 调用 | time `query`<br>powerStationUuid `query` | 读 | 电站管理/电站列表 | ✅ |
| 5 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStationList` | 查询 | — | 读 | — | — |
| 6 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_PowerRatio` | 调用 | — | 读 | — | — |
| 7 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_SortOfPowerStationList` | 查询 | — | 读 | — | — |
| 8 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_StringCurrentDispersion` | 调用 | — | 读 | — | — |
| 9 | GET | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_TransferEfficiency` | 调用 | — | 读 | — | — |
| 10 | GET | `/api/aofei-diagnostic-analysis/PowerStationAnalysis/data_Inverter` | 调用 | — | 读 | — | — |
| 11 | GET | `/api/aofei-diagnostic-analysis/PowerStationAnalysis/data_powerStation` | 调用 | — | 读 | — | — |
| 12 | GET | `/api/aofei-diagnostic-analysis/PowerStationAnalysis/v2/getUnusualString` | 查询 | — | 读 | — | — |
| 13 | GET | `/api/aofei-diagnostic-analysis/StringAnalysis/getFullServiceHours` | 查询 | — | 读 | — | — |
| 14 | POST | `/api/aofei-diagnostic-analysis/stringAnomalyReport/downloadReport` | 导出/下载 | — | 读 | — | — |
| 15 | GET | `/api/aofei-diagnostic-analysis/stringAnomalyReport/getRegularReport` | 查询 | current `query`<br>pageSize `query` | 读 | /Analysis/report | ✅ |
| 16 | GET | `/api/aofei-diagnostic-analysis/stringAnomalyReport/getStringAnomalyPage` | 查询 | — | 读 | — | — |
| 17 | GET | `/api/aofei-diagnostic-analysis/stringAnomalyReport/getStringAnomalyPageByRegularId/{id}` | 查询 | 路径参数 `path` | 读 | — | — |
| 18 | GET | `/api/aofei-diagnostic-analysis/stringAnomalyReport/selectExceptionStringDetail` | 查询 | — | 读 | — | — |

## 收益管理（`aofei-energy-benefits`）

发电量/收益/电量对比/结算/账单

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-energy-benefits/billing/billPush` | 调用 | — | 读 | — | — |
| 2 | POST | `/api/aofei-energy-benefits/billing/billReSign` | 调用 | — | 读 | — | — |
| 3 | GET | `/api/aofei-energy-benefits/billing/checkBillStatusById/{id}` | 审核/确认 | 路径参数 `path` | 读 | — | — |
| 4 | POST | `/api/aofei-energy-benefits/billing/deleteBillsById/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 5 | POST | `/api/aofei-energy-benefits/billing/energySaving` | 调用 | — | 读 | — | — |
| 6 | POST | `/api/aofei-energy-benefits/billing/generateBills` | 调用 | — | 写 | — | — |
| 7 | GET | `/api/aofei-energy-benefits/billing/getBillsPdf/{id}` | 导出/下载 | 路径参数 `path` | 读 | — | — |
| 8 | POST | `/api/aofei-energy-benefits/billing/getPriceConfiguration` | 查询 | — | 读 | — | — |
| 9 | GET | `/api/aofei-energy-benefits/billing/listQuery/{id}` | 分页查询 | 路径参数 `path` | 读 | — | — |
| 10 | POST | `/api/aofei-energy-benefits/billing/selectBilling` | 查询 | — | 读 | — | — |
| 11 | GET | `/api/aofei-energy-benefits/billing/selectBillingById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 12 | POST | `/api/aofei-energy-benefits/billing/selectRejectBillVO` | 查询 | — | 读 | — | — |
| 13 | GET | `/api/aofei-energy-benefits/billing/selectReSignBill` | 查询 | — | 读 | — | — |
| 14 | GET | `/api/aofei-energy-benefits/billing/selectSite` | 查询 | — | 读 | — | — |
| 15 | GET | `/api/aofei-energy-benefits/billing/selectSystemConfirmBill` | 审核/确认 | — | 读 | — | — |
| 16 | POST | `/api/aofei-energy-benefits/billing/systemConfirmBill` | 审核/确认 | — | 读 | — | — |
| 17 | POST | `/api/aofei-energy-benefits/energyAudit/batchCheck` | 审核/确认 | — | 写 | — | — |
| 18 | POST | `/api/aofei-energy-benefits/energyAudit/batchDelete` | 删除 | — | 写 | — | — |
| 19 | GET | `/api/aofei-energy-benefits/energyAudit/selectEnergyDetail` | 审核/确认 | — | 读 | — | — |
| 20 | GET | `/api/aofei-energy-benefits/energyAudit/selectEnergyList` | 审核/确认 | current `query`<br>pageSize `query`<br>energyStatue `query` | 读 | /EnergyManger/energyExamine | 🚫 425 |
| 21 | POST | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/powerStationMatching` | 统计汇总 | — | 读 | — | — |
| 22 | POST | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/previewInvoice` | 统计汇总 | — | 读 | — | — |
| 23 | POST | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/uploadInvoice` | 上传/导入 | — | 写 | — | — |
| 24 | POST | `/api/aofei-energy-benefits/energyBenefits/liquidated/insert` | 新增 | — | 写 | — | — |
| 25 | GET | `/api/aofei-energy-benefits/energyBenefits/liquidated/listQuery` | 分页查询 | — | 读 | — | — |
| 26 | POST | `/api/aofei-energy-benefits/energyBenefits/liquidated/update` | 更新 | — | 写 | — | — |
| 27 | POST | `/api/aofei-energy-benefits/energyBenefits/liquidated/update_clearLiquidated/{id}` | 更新 | 路径参数 `path` | 写 | — | — |
| 28 | GET | `/api/aofei-energy-benefits/energyBenefits/liquidatedSetting/listQuery` | 分页查询 | — | 读 | — | — |
| 29 | POST | `/api/aofei-energy-benefits/energyBenefits/liquidatedSetting/update_list` | 更新 | — | 写 | — | — |
| 30 | POST | `/api/aofei-energy-benefits/energyConfirmation/checkingEnergy/{id}` | 审核/确认 | 路径参数 `path` | 写 | — | — |
| 31 | POST | `/api/aofei-energy-benefits/energyConfirmation/deleteEnergy/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 32 | POST | `/api/aofei-energy-benefits/energyConfirmation/generatingEnergy` | 审核/确认 | — | 读 | — | — |
| 33 | GET | `/api/aofei-energy-benefits/energyConfirmation/getBillsPdf/{id}` | 导出/下载 | 路径参数 `path` | 读 | — | — |
| 34 | GET | `/api/aofei-energy-benefits/energyConfirmation/selectEnergyById/{id}` | 审核/确认 | 路径参数 `path` | 读 | — | — |
| 35 | POST | `/api/aofei-energy-benefits/energyConfirmation/selectEnergyConfirmation` | 审核/确认 | current `body`<br>pageSize `body`<br>startTime `body`<br>endTime `body`<br>siteUuid `body`<br>checkStatus `body` | 读 | /EnergyManger/energy | 🚫 425 |
| 36 | GET | `/api/aofei-energy-benefits/energyConfirmation/selectSite` | 审核/确认 | — | 读 | /EnergyManger/energy<br>/EnergyManger/energyExamine<br>/EnergyManger/ongrid | ✅ |
| 37 | GET | `/api/aofei-energy-benefits/energyConfirmation/showGaugeEnergy` | 审核/确认 | — | 读 | — | — |
| 38 | GET | `/api/aofei-energy-benefits/energyConfirmation/showGaugeEnergyHistory` | 审核/确认 | — | 读 | — | — |
| 39 | POST | `/api/aofei-energy-benefits/energyConfirmation/updateGaugeEnergy` | 更新 | — | 写 | — | — |
| 40 | POST | `/api/aofei-energy-benefits/file_manager/batchUploadWorkOrder` | 上传/导入 | — | 读 | — | — |
| 41 | POST | `/api/aofei-energy-benefits/file_manager/previewFile` | 调用 | — | 读 | — | — |
| 42 | POST | `/api/aofei-energy-benefits/gridConnection/deleteGridConnection/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 43 | GET | `/api/aofei-energy-benefits/gridConnection/getOrganizaionName/{id}` | 查询 | 路径参数 `path` | 读 | — | — |
| 44 | POST | `/api/aofei-energy-benefits/gridConnection/insertGridConnection` | 新增 | — | 写 | — | — |
| 45 | GET | `/api/aofei-energy-benefits/gridConnection/selectGridConnection` | 查询 | current `query`<br>pageSize `query` | 读 | /Statistical/gridConnection | 🚫 425 |
| 46 | POST | `/api/aofei-energy-benefits/gridConnection/updateGridConnection` | 更新 | — | 写 | — | — |
| 47 | GET | `/api/aofei-energy-benefits/gridConnectionStatement/calculateElectricityCharge` | 调用 | — | 读 | — | — |
| 48 | POST | `/api/aofei-energy-benefits/gridConnectionStatement/confirmedStatus/{id}` | 审核/确认 | 路径参数 `path` | 写 | — | — |
| 49 | POST | `/api/aofei-energy-benefits/gridConnectionStatement/deleteGridConnectionStatement/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 50 | GET | `/api/aofei-energy-benefits/gridConnectionStatement/exportGridConnectionStatementOneMonth` | 导出/下载 | — | 读 | — | — |
| 51 | GET | `/api/aofei-energy-benefits/gridConnectionStatement/generateGridConnectionStatement` | 调用 | — | 读 | — | — |
| 52 | POST | `/api/aofei-energy-benefits/gridConnectionStatement/SaveGridConnectionStatement` | 新增 | — | 读 | — | — |
| 53 | GET | `/api/aofei-energy-benefits/gridConnectionStatement/selectGridConnectionStatement` | 查询 | current `query`<br>pageSize `query` | 读 | /EnergyManger/ongrid | 🚫 425 |
| 54 | POST | `/api/aofei-energy-benefits/gridConnectionStatement/updateBatchConfirmedStatus` | 更新 | — | 写 | — | — |
| 55 | POST | `/api/aofei-energy-benefits/gridConnectionStatement/updateGridConnectionStatement` | 更新 | — | 写 | — | — |
| 56 | POST | `/api/aofei-energy-benefits/overseasConfirmation/generatingEnergy` | 审核/确认 | — | 读 | — | — |
| 57 | GET | `/api/aofei-energy-benefits/overseasConfirmation/getGaugeEnergy/{id}` | 审核/确认 | 路径参数 `path` | 读 | — | — |
| 58 | POST | `/api/aofei-energy-benefits/overseasConfirmation/selectEnergyConfirmation` | 审核/确认 | — | 读 | — | — |
| 59 | GET | `/api/aofei-energy-benefits/overseasConfirmation/selectSite` | 审核/确认 | current `query`<br>pageSize `query` | 读 | /EnergyManger/energy | ✅ |
| 60 | POST | `/api/aofei-energy-benefits/overseasConfirmation/updateGaugeEnergy` | 更新 | — | 写 | — | — |
| 61 | GET | `/api/aofei-energy-benefits/revenueStatistic/getRevenueByInverterPower` | 查询 | — | 读 | — | — |
| 62 | GET | `/api/aofei-energy-benefits/revenueStatistic/selectSnapshotTRevenueStatisticsReportList` | 统计汇总 | — | 读 | — | — |
| 63 | GET | `/api/aofei-energy-benefits/revenueStatistic/selectTRevenueStatisticsReportList` | 统计汇总 | — | 读 | — | — |
| 64 | POST | `/api/aofei-energy-benefits/revenueStatistic/snapshotEarningsReport` | 调用 | — | 读 | — | — |
| 65 | POST | `/api/aofei-energy-benefits/revenueStatistic/updateBatchTrevenueStatisticsReport/{id}` | 更新 | 路径参数 `path` | 写 | — | — |
| 66 | POST | `/api/aofei-energy-benefits/revenueStatistic/updateTrevenueStatisticsReport` | 更新 | — | 写 | — | — |

## 登录与菜单（`aofei-manager`）

登录态、菜单树、用户信息

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-manager/loginUser/getAllMenuList` | 认证 | — | 读 | /AlarmManagement/<br>/AlarmManagement/alarmClassification<br>/AlarmManagement/alarmClassificationMapping<br>/Analysis/<br>诊断分析/电站组串分析<br>/Analysis/area<br>/Analysis/inverter<br>/Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析<br>/Analysis/powerstation<br>/Analysis/report<br>/Analysis/string<br>/Charge/<br>/Charge/aging<br>/Charge/billing<br>/Charge/billing/confirm<br>/Charge/billing/resign<br>/Charge/electricityPrice<br>/Charge/invoice/record<br>/Charge/invoice/upload<br>/Charge/liquidated<br>/Charge/onlinePrice<br>/Charge/payment<br>/Charge/priceChange<br>/Charge/setting<br>/Charge/setting/billTemplate<br>/DevOps/<br>/DevOps/AlarmHandling<br>/DevOps/drone<br>/DevOps/drone/airLine<br>/DevOps/drone/videoPlayback<br>/DevOps/maintenance<br>/DevOps/workOrder<br>/DevOps/workOrder/<br>运维管理/告警消缺工单<br>运维管理/巡检工单<br>运维管理/组串维护工单<br>/DevOps/workOrderNew/addInspection<br>/DevOps/workOrderNew/alarmDispatch<br>运维管理/工单时间线<br>/EnergyManger/<br>/EnergyManger/electricComparison<br>/EnergyManger/energy<br>/EnergyManger/energyExamine<br>/EnergyManger/ongrid<br>/EnergyManger/period<br>/Finance/<br>/Finance/bank<br>/Finance/electricCharge<br>/Finance/kingdee<br>/Monitor/device<br>/Monitor/powerStation<br>/PowerStation/<br>电站管理/实时监测<br>/PowerStation/device<br>电站管理/设备列表<br>/PowerStation/home<br>/PowerStation/huawei/device<br>/PowerStation/huawei/powerstation<br>/PowerStation/platformHomepage<br>电站管理/电站列表<br>/PowerStation/powerStationList<br>电站管理/组串信息<br>/PowerStation/visualDisplay<br>/Rent/<br>/Rent/list<br>/Rent/setting<br>/Statistical/<br>/Statistical/alarm<br>/Statistical/assets<br>统计报表/发电曲线<br>/Statistical/earning<br>/Statistical/emissionReduction<br>/Statistical/gridConnection<br>/Statistical/operations<br>统计报表/发电量统计<br>/Statistical/settlementOrgan<br>/Statistical/workOrder<br>/StringAnalysis/<br>/SysConfig/<br>/System/<br>/System/account<br>/System/dataDictionary<br>/System/log/action<br>/System/log/login<br>/System/organization/<br>/System/role | ✅ |
| 2 | GET | `/api/aofei-manager/loginUser/getLoginDetail` | 认证 | — | 读 | /AlarmManagement/<br>/AlarmManagement/alarmClassification<br>/AlarmManagement/alarmClassificationMapping<br>/Analysis/<br>诊断分析/电站组串分析<br>/Analysis/area<br>/Analysis/inverter<br>/Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析<br>/Analysis/powerstation<br>/Analysis/report<br>/Analysis/string<br>/Charge/<br>/Charge/aging<br>/Charge/billing<br>/Charge/billing/confirm<br>/Charge/billing/resign<br>/Charge/electricityPrice<br>/Charge/invoice/record<br>/Charge/invoice/upload<br>/Charge/liquidated<br>/Charge/onlinePrice<br>/Charge/payment<br>/Charge/priceChange<br>/Charge/setting<br>/Charge/setting/billTemplate<br>/DevOps/<br>/DevOps/AlarmHandling<br>/DevOps/drone<br>/DevOps/drone/airLine<br>/DevOps/drone/videoPlayback<br>/DevOps/maintenance<br>/DevOps/workOrder<br>/DevOps/workOrder/<br>运维管理/告警消缺工单<br>运维管理/巡检工单<br>运维管理/组串维护工单<br>/DevOps/workOrderNew/addInspection<br>/DevOps/workOrderNew/alarmDispatch<br>运维管理/工单时间线<br>/EnergyManger/<br>/EnergyManger/electricComparison<br>/EnergyManger/energy<br>/EnergyManger/energyExamine<br>/EnergyManger/ongrid<br>/EnergyManger/period<br>/Extend/<br>/Extend/Overview/photovoltaics<br>/Extend/Overview/photovoltaics2<br>/Extend/Overview/photovoltaics3<br>/Extend/Overview/photovoltaics4<br>/Extend/Overview/photovoltaics5<br>/Finance/<br>/Finance/bank<br>/Finance/electricCharge<br>/Finance/kingdee<br>/Monitor/device<br>/Monitor/powerStation<br>/PowerStation/<br>电站管理/实时监测<br>/PowerStation/device<br>电站管理/设备列表<br>/PowerStation/home<br>/PowerStation/huawei/device<br>/PowerStation/huawei/powerstation<br>/PowerStation/platformHomepage<br>电站管理/电站列表<br>/PowerStation/powerStationList<br>电站管理/组串信息<br>/PowerStation/visualDisplay<br>/Rent/<br>/Rent/list<br>/Rent/setting<br>/Statistical/<br>/Statistical/alarm<br>/Statistical/assets<br>统计报表/发电曲线<br>/Statistical/earning<br>/Statistical/emissionReduction<br>/Statistical/gridConnection<br>/Statistical/operations<br>统计报表/发电量统计<br>/Statistical/settlementOrgan<br>/Statistical/workOrder<br>/StringAnalysis/<br>/SysConfig/<br>/System/<br>/System/account<br>/System/dataDictionary<br>/System/log/action<br>/System/log/login<br>/System/organization/<br>/System/role<br>/User/transform | ✅ |

## 在线监测（`aofei-online-monitor`）

设备实时数据、能量流、天气预测

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-online-monitor/app/informations/getTotalData` | 查询 | — | 读 | /Extend/Overview/photovoltaics<br>/Extend/Overview/photovoltaics2<br>/Extend/Overview/photovoltaics3<br>/Extend/Overview/photovoltaics5 | ✅ |
| 2 | GET | `/api/aofei-online-monitor/app/power_device/getDeviceByIot/{id}` | 查询 | 路径参数 `path` | 读 | — | — |
| 3 | GET | `/api/aofei-online-monitor/app/power_device/getDeviceBySn/{id}` | 查询 | 路径参数 `path` | 读 | 电站管理/实时监测<br>/PowerStation/device | ✅ |
| 4 | GET | `/api/aofei-online-monitor/app/power_device/getDeviceByStation` | 查询 | StationUuid `query` | 读 | /Analysis/inverter<br>/PowerStation/device | ✅ |
| 5 | POST | `/api/aofei-online-monitor/app/power_device/getRealTimeDev` | 查询 | devSN `body` | 读 | /PowerStation/device | ✅ |
| 6 | GET | `/api/aofei-online-monitor/app/power_device/getRealTimeGaugeTable` | 查询 | devSN `query` | 读 | 电站管理/实时监测 | ✅ |
| 7 | POST | `/api/aofei-online-monitor/app/power_station/getEnergyFlowData` | 查询 | stationUUID `body` | 读 | 电站管理/电站列表 | ✅ |
| 8 | GET | `/api/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice/getRealTimeStatus/{id}` | 查询 | sn `query`<br>路径参数 `path` | 读 | 电站管理/实时监测<br>/PowerStation/device | ✅ |
| 9 | POST | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi` | 查询 | lat `body`<br>lng `body`<br>day `body` | 读 | 电站管理/电站列表 | ✅ |
| 10 | GET | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationList` | 查询 | — | 读 | — | — |
| 11 | GET | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage` | 查询 | current `query`<br>pageSize `query` | 读 | /Analysis/inverter<br>/Extend/Overview/photovoltaics<br>/Extend/Overview/photovoltaics3<br>/PowerStation/device | ✅ |
| 12 | GET | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getSiteDetailInfo` | 查询 | — | 读 | — | — |
| 13 | GET | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/{id}` | 查询 | 路径参数 `path` | 读 | — | — |
| 14 | GET | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/{uuid}` | 查询 | 路径参数 `path` | 读 | 电站管理/电站列表 | ✅ |
| 15 | GET | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince` | 查询 | — | 读 | /Extend/Overview/photovoltaics2<br>/Extend/Overview/photovoltaics3<br>统计报表/发电曲线 | ✅ |

## 电站与设备（`aofei-power-station`）

电站、设备、组串、实时监测、发电计划

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-power-station/dayMppt/getAreaSiteTree` | 查询 | endDate `query` | 读 | /Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析 | ✅ |
| 2 | GET | `/api/aofei-power-station/dayMppt/pv/detail` | 查询 | siteUuid `query`<br>startDate `query`<br>endDate `query` | 读 | /Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析 | ✅ |
| 3 | GET | `/api/aofei-power-station/dayMppt/site/page` | 分页查询 | siteUuid `query`<br>current `query`<br>pageSize `query`<br>startDate `query`<br>endDate `query` | 读 | /Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析 | ✅ |
| 4 | POST | `/api/aofei-power-station/powerIndex/getPowerIndexBillDetail` | 查询 | queryTime `body`<br>billStatus `body`<br>energyStatus `body` | 读 | /PowerStation/home | ✅ |
| 5 | POST | `/api/aofei-power-station/powerIndex/getPowerIndexDetail` | 查询 | — | 读 | /PowerStation/home | ✅ |
| 6 | POST | `/api/aofei-power-station/powerIndex/getPowerIndexElectricityStatisticDetail` | 查询 | queryYearMonth `body`<br>timeType `body` | 读 | /PowerStation/home | ✅ |
| 7 | POST | `/api/aofei-power-station/powerIndex/getPowerIndexGaugeTableDetail` | 查询 | — | 读 | /PowerStation/home | ✅ |
| 8 | POST | `/api/aofei-power-station/powerIndex/getPowerIndexUnNotedDetail` | 查询 | current `body`<br>pageSize `body` | 读 | /PowerStation/home | ✅ |
| 9 | GET | `/api/aofei-power-station/PowerStation/cleanHistory/page` | 分页查询 | last `query`<br>siteUuid `query`<br>current `query`<br>pageSize `query` | 读 | 电站管理/电站列表 | ✅ |
| 10 | POST | `/api/aofei-power-station/PowerStation/cleanHistory/update` | 更新 | — | 写 | — | — |
| 11 | POST | `/api/aofei-power-station/PowerStation/device_management/Add` | 新增 | — | 写 | — | — |
| 12 | POST | `/api/aofei-power-station/PowerStation/device_management/add/value` | 新增 | — | 写 | — | — |
| 13 | POST | `/api/aofei-power-station/PowerStation/device_management/deleteById/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 14 | GET | `/api/aofei-power-station/PowerStation/device_management/dynamictype` | 字典/选项 | — | 读 | /Analysis/inverter<br>/PowerStation/device<br>电站管理/设备列表 | ✅ |
| 15 | GET | `/api/aofei-power-station/PowerStation/device_management/hardwaremodel/{id}` | 字典/选项 | 路径参数 `path` | 读 | — | — |
| 16 | GET | `/api/aofei-power-station/PowerStation/device_management/page` | 分页查询 | current `query`<br>pageSize `query`<br>title `query` | 读 | 电站管理/设备列表 | ✅ |
| 17 | GET | `/api/aofei-power-station/PowerStation/device_management/selectById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 18 | POST | `/api/aofei-power-station/PowerStation/device_management/syncHistoryData` | 同步 | — | 写 | — | — |
| 19 | POST | `/api/aofei-power-station/PowerStation/device_management/update` | 更新 | — | 写 | — | — |
| 20 | POST | `/api/aofei-power-station/PowerStation/device_management/update/value` | 更新 | — | 写 | — | — |
| 21 | GET | `/api/aofei-power-station/PowerStation/health/area/countByRegion` | 统计汇总 | regionName `query`<br>yearMonth `query` | 读 | /Analysis/area | ✅ |
| 22 | GET | `/api/aofei-power-station/PowerStation/health/area/getTreeByPowerStation` | 树形数据 | areaLevel `query`<br>yearMonth `query` | 读 | /Analysis/area | ✅ |
| 23 | GET | `/api/aofei-power-station/PowerStation/health/area/page` | 分页查询 | current `query`<br>pageSize `query`<br>regionName `query` | 读 | /Analysis/area | ✅ |
| 24 | POST | `/api/aofei-power-station/PowerStation/huawei_device/addDevices` | 新增 | — | 写 | — | — |
| 25 | POST | `/api/aofei-power-station/PowerStation/huawei_device/addStations` | 新增 | — | 写 | — | — |
| 26 | GET | `/api/aofei-power-station/PowerStation/huawei_device/getAllStation` | 查询 | current `query`<br>pageSize `query` | 读 | /PowerStation/huawei/device | ✅ |
| 27 | GET | `/api/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice` | 查询 | — | 读 | — | — |
| 28 | GET | `/api/aofei-power-station/PowerStation/huawei_device/getHuaWeiStation` | 查询 | — | 读 | /PowerStation/huawei/powerstation | ✅ |
| 29 | POST | `/api/aofei-power-station/PowerStation/huawei_device/syncDeviceSn` | 同步 | — | 写 | — | — |
| 30 | POST | `/api/aofei-power-station/PowerStation/power_station/Add` | 新增 | — | 写 | — | — |
| 31 | POST | `/api/aofei-power-station/PowerStation/power_station/deleteById/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 32 | POST | `/api/aofei-power-station/PowerStation/power_station/deleteGenerationComparison/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 33 | GET | `/api/aofei-power-station/PowerStation/power_station/download` | 导出/下载 | — | 读 | — | — |
| 34 | POST | `/api/aofei-power-station/PowerStation/power_station/generationComparison` | 调用 | — | 读 | — | — |
| 35 | GET | `/api/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList` | 查询 | areaLevel `query`<br>stringHealthBatchId `query` | 读 | /DevOps/workOrderNew/addInspection<br>/PowerStation/visualDisplay | ✅ |
| 36 | GET | `/api/aofei-power-station/PowerStation/power_station/getGaugeInfo` | 查询 | — | 读 | — | — |
| 37 | GET | `/api/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree` | 查询 | areaLevel `query`<br>query `query` | 读 | 电站管理/实时监测 | ✅ |
| 38 | GET | `/api/aofei-power-station/PowerStation/power_station/getPowerStationTree` | 查询 | areaLevel `query` | 读 | 电站管理/电站列表 | ✅ |
| 39 | GET | `/api/aofei-power-station/PowerStation/power_station/getSiteTreeDeviceList` | 查询 | siteUuid `query` | 读 | 电站管理/实时监测 | ✅ |
| 40 | GET | `/api/aofei-power-station/PowerStation/power_station/listQueryByProvince/{id}` | 分页查询 | 路径参数 `path` | 读 | — | — |
| 41 | POST | `/api/aofei-power-station/PowerStation/power_station/manualGenerationComparison` | 调用 | — | 读 | — | — |
| 42 | GET | `/api/aofei-power-station/PowerStation/power_station/page` | 分页查询 | — | 读 | — | — |
| 43 | GET | `/api/aofei-power-station/PowerStation/power_station/powerstationcategory` | 调用 | — | 读 | — | — |
| 44 | GET | `/api/aofei-power-station/PowerStation/power_station/selectById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 45 | GET | `/api/aofei-power-station/PowerStation/power_station/selectComparison` | 查询 | — | 读 | — | — |
| 46 | GET | `/api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganization` | 查询 | settlementid `query` | 读 | /EnergyManger/energy | ✅ |
| 47 | POST | `/api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganizations` | 查询 | — | 读 | — | — |
| 48 | GET | `/api/aofei-power-station/PowerStation/power_station/showUpdateGenerationComparison` | 更新 | — | 读 | — | — |
| 49 | POST | `/api/aofei-power-station/PowerStation/power_station/update` | 更新 | — | 写 | — | — |
| 50 | POST | `/api/aofei-power-station/PowerStation/power_station/updateGenerationComparison` | 更新 | — | 写 | — | — |
| 51 | GET | `/api/aofei-power-station/PowerStation/power_station/v2/getAreaTreePowerStationList` | 查询 | — | 读 | — | — |
| 52 | GET | `/api/aofei-power-station/PowerStation/power_station/v3/getAreaTreePowerStationList` | 查询 | areaLevel `query`<br>stringHealthBatchId `query`<br>stringHealthLevelList `query`<br>pvTypeList `query` | 读 | 诊断分析/电站组串分析 | ✅ |
| 53 | POST | `/api/aofei-power-station/PowerStation/string_management/batchSetInverterStringConfig` | 调用 | — | 读 | — | — |
| 54 | GET | `/api/aofei-power-station/PowerStation/string_management/configError` | 调用 | — | 读 | — | — |
| 55 | GET | `/api/aofei-power-station/PowerStation/string_management/configError/export` | 导出/下载 | — | 读 | — | — |
| 56 | POST | `/api/aofei-power-station/PowerStation/string_management/createWorkOrderStringHealth` | 新增 | — | 读 | — | — |
| 57 | POST | `/api/aofei-power-station/PowerStation/string_management/getBatchStringConfigByFunsionSolar` | 查询 | — | 读 | — | — |
| 58 | GET | `/api/aofei-power-station/PowerStation/string_management/getGlobalStringAnalysisCount` | 查询 | — | 读 | — | — |
| 59 | GET | `/api/aofei-power-station/PowerStation/string_management/getStringHealthBatchList` | 查询 | — | 读 | 诊断分析/电站组串分析<br>/PowerStation/visualDisplay | ✅ |
| 60 | GET | `/api/aofei-power-station/PowerStation/string_management/getStringHealthList` | 查询 | current `query`<br>pageSize `query`<br>siteUuid `query`<br>stringHealthLevelList `query`<br>stringHealthBatchId `query` | 读 | /PowerStation/visualDisplay | ✅ |
| 61 | GET | `/api/aofei-power-station/PowerStation/string_management/isLastStringHealthBatch` | 调用 | stringHealthBatchId `query` | 读 | /PowerStation/visualDisplay | ✅ |
| 62 | GET | `/api/aofei-power-station/PowerStation/string_management/v2/getPowerStationStringAnalysisList` | 查询 | current `query`<br>pageSize `query`<br>stringHealthLevelList `query`<br>siteUuid `query`<br>stringHealthBatchId `query` | 读 | 诊断分析/电站组串分析 | ✅ |
| 63 | GET | `/api/aofei-power-station/PowerStation/string_management/v2/getStringConfig` | 查询 | — | 读 | — | — |
| 64 | POST | `/api/aofei-power-station/PowerStation/string_management/v2/setStringConfig` | 调用 | — | 读 | — | — |
| 65 | GET | `/api/aofei-power-station/PowerStation/StringDetail/getDeviceList` | 查询 | current `query`<br>pageSize `query` | 读 | 电站管理/组串信息 | ✅ |
| 66 | GET | `/api/aofei-power-station/PowerStation/StringDetail/getStringDetail` | 查询 | — | 读 | — | — |
| 67 | POST | `/api/aofei-power-station/PowerStation/StringDetail/updateStringDetail` | 更新 | — | 写 | — | — |
| 68 | POST | `/api/aofei-power-station/PowerStation/StringDetail/v2/deleteStringDetail/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 69 | GET | `/api/aofei-power-station/PowerStation/StringDetail/v2/getStringDetailList` | 查询 | — | 读 | — | — |
| 70 | GET | `/api/aofei-power-station/powerStationPollute/count` | 调用 | — | 读 | — | — |
| 71 | GET | `/api/aofei-power-station/powerStationPollute/download/excel` | 导出/下载 | — | 读 | — | — |
| 72 | GET | `/api/aofei-power-station/powerStationPollute/getAreaSiteTree` | 查询 | — | 读 | — | — |
| 73 | GET | `/api/aofei-power-station/powerStationPollute/getSetting` | 查询 | siteUuid `query` | 读 | /Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析 | ✅ |
| 74 | GET | `/api/aofei-power-station/powerStationPollute/page/area` | 调用 | — | 读 | — | — |
| 75 | GET | `/api/aofei-power-station/powerStationPollute/page/site` | 调用 | — | 读 | — | — |
| 76 | GET | `/api/aofei-power-station/powerStationPollute/page/site/string` | 调用 | — | 读 | — | — |
| 77 | POST | `/api/aofei-power-station/powerStationPollute/updateSetting` | 更新 | — | 写 | — | — |
| 78 | GET | `/api/aofei-power-station/powerStationProductionPlanning/list/responsiblePerson` | 查询 | filtered `query` | 读 | 电站管理/组串信息 | ✅ |
| 79 | GET | `/api/aofei-power-station/powerStationProductionPlanning/operationManager/statistic` | 调用 | — | 读 | — | — |
| 80 | GET | `/api/aofei-power-station/powerStationProductionPlanning/pageTarget` | 查询 | — | 读 | — | — |
| 81 | GET | `/api/aofei-power-station/powerStationProductionPlanning/pageTarget/export` | 导出/下载 | — | 读 | — | — |
| 82 | GET | `/api/aofei-power-station/powerStationProductionPlanning/progress` | 统计汇总 | accuracy `query`<br>month `query` | 读 | /PowerStation/platformHomepage | ✅ |
| 83 | GET | `/api/aofei-power-station/powerStationProductionPlanning/progress/operationManager` | 统计汇总 | accuracy `query`<br>month `query` | 读 | /PowerStation/platformHomepage | ✅ |
| 84 | GET | `/api/aofei-power-station/powerStationProductionPlanning/progress/site` | 统计汇总 | — | 读 | — | — |
| 85 | GET | `/api/aofei-power-station/powerStationProductionPlanning/progress/site/export` | 导出/下载 | — | 读 | — | — |
| 86 | GET | `/api/aofei-power-station/powerStationProductionPlanning/progress/site/pv` | 统计汇总 | — | 读 | — | — |
| 87 | GET | `/api/aofei-power-station/powerStationProductionPlanning/statistics` | 统计汇总 | — | 读 | /PowerStation/platformHomepage | ✅ |
| 88 | GET | `/api/aofei-power-station/siteExceptionFactor/list/{id}` | 查询 | 路径参数 `path` | 读 | — | — |
| 89 | POST | `/api/aofei-power-station/siteExceptionFactor/save` | 新增 | — | 写 | — | — |

## 统计报表（`aofei-statistic`）

发电量、告警、工单、收益、曲线、资产、减排

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-statistic/operationStatistics/downloadExcel` | 导出/下载 | — | 读 | — | — |
| 2 | GET | `/api/aofei-statistic/operationStatistics/generateStatistical` | 统计汇总 | — | 读 | — | — |
| 3 | POST | `/api/aofei-statistic/operationStatistics/refreshData` | 统计汇总 | — | 读 | — | — |
| 4 | POST | `/api/aofei-statistic/operationStatistics/updateRemark` | 更新 | — | 写 | — | — |
| 5 | GET | `/api/aofei-statistic/PowerStationAssetsStatistics/listQueryAssetsStatistic` | 分页查询 | — | 读 | — | — |
| 6 | POST | `/api/aofei-statistic/report/download` | 导出/下载 | — | 读 | — | — |
| 7 | POST | `/api/aofei-statistic/report/getReportData` | 查询 | — | 读 | — | — |
| 8 | GET | `/api/aofei-statistic/Statistic/Alarm/GetAlarmInfo` | 查询 | — | 读 | — | — |
| 9 | GET | `/api/aofei-statistic/Statistic/Earning/getEarning` | 查询 | — | 读 | — | — |
| 10 | GET | `/api/aofei-statistic/Statistic/EmissionReduction/getDistrict` | 查询 | — | 读 | /Analysis/report<br>/Analysis/string<br>/Statistical/emissionReduction | ✅ |
| 11 | GET | `/api/aofei-statistic/Statistic/EmissionReduction/getEmissionReduction` | 查询 | current `query`<br>pageSize `query`<br>granularity `query`<br>endTime `query`<br>startTime `query`<br>district `query` | 读 | /Statistical/emissionReduction | ✅ |
| 12 | POST | `/api/aofei-statistic/Statistic/PowerGeneration/curve` | 调用 | — | 读 | — | — |
| 13 | GET | `/api/aofei-statistic/Statistic/PowerGeneration/getAllPowerGenerationHistory` | 查询 | dateTime `query`<br>granularity `query` | 读 | /Extend/Overview/photovoltaics<br>/Extend/Overview/photovoltaics3<br>/Extend/Overview/photovoltaics5<br>/PowerStation/visualDisplay | ✅ |
| 14 | GET | `/api/aofei-statistic/Statistic/PowerGeneration/getEnergyMonth` | 查询 | date `query` | 读 | /Extend/Overview/photovoltaics2 | ✅ |
| 15 | GET | `/api/aofei-statistic/Statistic/PowerGeneration/getPowerGeneration` | 查询 | — | 读 | — | — |
| 16 | GET | `/api/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory` | 查询 | dateTime `query`<br>powerstationuuid `query`<br>granularity `query` | 读 | 电站管理/电站列表 | ✅ |
| 17 | GET | `/api/aofei-statistic/Statistic/PowerGeneration/v2/getRealTimePower` | 查询 | — | 读 | /Extend/Overview/photovoltaics<br>/Extend/Overview/photovoltaics2<br>/Extend/Overview/photovoltaics3 | ✅ |
| 18 | GET | `/api/aofei-statistic/Statistic/WorkOrder/GetWorkOrderStatistic` | 查询 | — | 读 | — | — |

## 系统管理（`aofei-system`）

账户/角色/组织/数据字典/日志/文件下载

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-system/accountManager/dataEcho/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 2 | POST | `/api/aofei-system/accountManager/deleteById/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 3 | GET | `/api/aofei-system/accountManager/duplicateQuery` | 查询 | — | 读 | — | — |
| 4 | POST | `/api/aofei-system/accountManager/initAccount` | 调用 | — | 读 | — | — |
| 5 | POST | `/api/aofei-system/accountManager/insertAccount` | 新增 | — | 写 | — | — |
| 6 | POST | `/api/aofei-system/accountManager/resetPassword/{id}` | 认证 | 路径参数 `path` | 写 | — | — |
| 7 | GET | `/api/aofei-system/accountManager/selectAccount` | 查询 | current `query`<br>pageSize `query`<br>roleId `query` | 读 | /System/account | ✅ |
| 8 | GET | `/api/aofei-system/accountManager/selectAllRole` | 查询 | — | 读 | /System/account | ✅ |
| 9 | GET | `/api/aofei-system/accountManager/selectAllSite` | 查询 | — | 读 | /Analysis/powerstation<br>/Analysis/string<br>运维管理/工单时间线<br>/Finance/bank<br>/Finance/kingdee<br>电站管理/组串信息<br>/Statistical/alarm<br>统计报表/发电曲线<br>/Statistical/earning<br>/Statistical/gridConnection<br>统计报表/发电量统计<br>/Statistical/workOrder<br>/System/account | ✅ |
| 10 | POST | `/api/aofei-system/accountManager/updateAccount` | 更新 | — | 写 | — | — |
| 11 | POST | `/api/aofei-system/accountManager/updatePassword` | 更新 | — | 写 | — | — |
| 12 | POST | `/api/aofei-system/accountManager/v2/insertAccount` | 新增 | — | 写 | — | — |
| 13 | POST | `/api/aofei-system/accountManager/v2/updateAccount` | 更新 | — | 写 | — | — |
| 14 | GET | `/api/aofei-system/dict/selectDictInfoByCatKey` | 字典/选项 | key `query` | 读 | /DevOps/maintenance | ✅ |
| 15 | GET | `/api/aofei-system/download/{ym}/image/1782287512827_%E6%9E%97%E6%9D%B0%E5%9D%87.jpg` | 导出/下载 | token `query`<br>路径参数 `path` | 读 | /PowerStation/platformHomepage | ✅ |
| 16 | GET | `/api/aofei-system/log/selectLog` | 查询 | current `query`<br>pageSize `query` | 读 | /System/log/action | ✅ |
| 17 | GET | `/api/aofei-system/loginLog/selectLoginLog` | 认证 | current `query`<br>pageSize `query` | 读 | /System/log/login | ✅ |
| 18 | GET | `/api/aofei-system/menu/getMenuForTree` | 菜单 | — | 读 | — | — |
| 19 | POST | `/api/aofei-system/organization/disabledTenant/{id}` | 调用 | 路径参数 `path` | 写 | — | — |
| 20 | GET | `/api/aofei-system/organization/getAllCity` | 查询 | — | 读 | — | — |
| 21 | GET | `/api/aofei-system/organization/getPackage` | 查询 | — | 读 | — | — |
| 22 | GET | `/api/aofei-system/organization/getRegionTree` | 查询 | — | 读 | — | — |
| 23 | POST | `/api/aofei-system/organization/insertOrganization` | 新增 | — | 写 | — | — |
| 24 | GET | `/api/aofei-system/organization/selectOrganization` | 查询 | current `query`<br>pageSize `query` | 读 | /System/organization/ | ✅ |
| 25 | GET | `/api/aofei-system/organization/selectTenantById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 26 | POST | `/api/aofei-system/organization/updateTenant` | 更新 | — | 写 | — | — |
| 27 | POST | `/api/aofei-system/role/deleteRole/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 28 | GET | `/api/aofei-system/role/getCurrentUserAllRoleNameList/{id}` | 查询 | 路径参数 `path` | 读 | 诊断分析/电站组串分析<br>/DevOps/workOrder<br>/DevOps/workOrder/<br>运维管理/告警消缺工单<br>运维管理/巡检工单<br>运维管理/组串维护工单 | ✅ |
| 29 | POST | `/api/aofei-system/role/insertRole` | 新增 | — | 写 | — | — |
| 30 | GET | `/api/aofei-system/role/selectRole` | 查询 | current `query`<br>pageSize `query` | 读 | /System/role | ✅ |
| 31 | GET | `/api/aofei-system/role/selectRoleInfoById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 32 | POST | `/api/aofei-system/role/updateRole` | 更新 | — | 写 | — | — |
| 33 | POST | `/api/aofei-system/SettlementOrgan/deleteByIds/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 34 | POST | `/api/aofei-system/SettlementOrgan/insertOrgan` | 新增 | — | 写 | — | — |
| 35 | GET | `/api/aofei-system/SettlementOrgan/selectOrgan` | 查询 | current `query`<br>pageSize `query` | 读 | /Statistical/settlementOrgan | ✅ |
| 36 | POST | `/api/aofei-system/SettlementOrgan/updateOrganName` | 更新 | — | 写 | — | — |
| 37 | POST | `/api/aofei-system/system/dict/createKey` | 新增 | — | 读 | — | — |
| 38 | POST | `/api/aofei-system/system/dict/createValue` | 新增 | — | 读 | — | — |
| 39 | POST | `/api/aofei-system/system/dict/deleteKey` | 删除 | — | 写 | — | — |
| 40 | POST | `/api/aofei-system/system/dict/deleteValue` | 删除 | — | 写 | — | — |
| 41 | GET | `/api/aofei-system/system/dict/getKey` | 字典/选项 | — | 读 | /System/dataDictionary | ✅ |
| 42 | GET | `/api/aofei-system/system/dict/getKey/{id}` | 字典/选项 | 路径参数 `path` | 读 | — | — |
| 43 | GET | `/api/aofei-system/system/dict/getKey/alarm_level` | 字典/选项 | — | 读 | /AlarmManagement/alarmClassification | ✅ |
| 44 | GET | `/api/aofei-system/system/dict/getKey/pv_type` | 字典/选项 | — | 读 | 诊断分析/电站组串分析<br>电站管理/组串信息 | ✅ |
| 45 | GET | `/api/aofei-system/system/dict/getKey/roof_structure` | 字典/选项 | — | 读 | /DevOps/workOrderNew/addInspection | ✅ |
| 46 | GET | `/api/aofei-system/system/dict/getKeyTree/{id}` | 字典/选项 | 路径参数 `path` | 读 | — | — |
| 47 | GET | `/api/aofei-system/system/dict/getKeyTreeByLevel` | 字典/选项 | level `query`<br>needValue `query`<br>needChildren `query`<br>code `query` | 读 | 运维管理/巡检工单<br>/DevOps/workOrderNew/addInspection<br>运维管理/工单时间线 | ✅ |
| 48 | GET | `/api/aofei-system/system/dict/getValue` | 字典/选项 | — | 读 | — | — |
| 49 | POST | `/api/aofei-system/system/dict/updateKey` | 更新 | — | 写 | — | — |
| 50 | POST | `/api/aofei-system/system/dict/updateValue` | 更新 | — | 写 | — | — |
| 51 | POST | `/api/aofei-system/system/dict/updateValue/default` | 更新 | — | 写 | — | — |

## 系统设置（`aofei-system-setting`）

电价、并网、结算主体、周期、账单模板审批

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-system-setting/charging/selectAllSettlementOrgan` | 查询 | — | 读 | /EnergyManger/energy<br>/EnergyManger/energyExamine<br>/EnergyManger/ongrid<br>/Finance/bank<br>/Finance/kingdee | 🚫 425 |
| 2 | GET | `/api/aofei-system-setting/charging/selectCharging` | 查询 | — | 读 | — | — |
| 3 | GET | `/api/aofei-system-setting/charging/selectChargingById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 4 | POST | `/api/aofei-system-setting/charging/updateCharging` | 更新 | — | 写 | — | — |
| 5 | GET | `/api/aofei-system-setting/electrovalencyEitherRecord/downloadFile` | 导出/下载 | — | 读 | — | — |
| 6 | POST | `/api/aofei-system-setting/electrovalencyEitherRecord/editAuditInfo` | 更新 | — | 写 | — | — |
| 7 | GET | `/api/aofei-system-setting/electrovalencyEitherRecord/electrovalencyEitherDict` | 字典/选项 | — | 读 | — | — |
| 8 | GET | `/api/aofei-system-setting/electrovalencyEitherRecord/selectAuditInfo` | 审核/确认 | — | 读 | — | — |
| 9 | POST | `/api/aofei-system-setting/electrovalencyEitherRecord/selectAuditList` | 审核/确认 | — | 写 | — | — |
| 10 | GET | `/api/aofei-system-setting/electrovalencyEitherRecord/selectCountWaitAudit` | 审核/确认 | — | 读 | — | — |
| 11 | POST | `/api/aofei-system-setting/electrovalencyEitherRecord/uploadFile` | 上传/导入 | — | 写 | — | — |
| 12 | POST | `/api/aofei-system-setting/onlinePrice/deleteOnlineprice/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 13 | GET | `/api/aofei-system-setting/onlinePrice/getAllProvince` | 查询 | — | 读 | /EnergyManger/period | 🚫 425 |
| 14 | GET | `/api/aofei-system-setting/onlinePrice/selectOnlineprice` | 查询 | — | 读 | — | — |
| 15 | POST | `/api/aofei-system-setting/onlinePrice/setOnlinePrice` | 调用 | — | 读 | — | — |
| 16 | POST | `/api/aofei-system-setting/onlinePrice/updateOnlinePrice` | 更新 | — | 写 | — | — |
| 17 | GET | `/api/aofei-system-setting/overseasCharging/selectCharging` | 查询 | — | 读 | — | — |
| 18 | GET | `/api/aofei-system-setting/overseasCharging/selectChargingById/{id}` | 按 ID 查询详情 | 路径参数 `path` | 读 | — | — |
| 19 | POST | `/api/aofei-system-setting/overseasCharging/updateCharging` | 更新 | — | 写 | — | — |
| 20 | POST | `/api/aofei-system-setting/PowerStationChannel/delete/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 21 | POST | `/api/aofei-system-setting/PowerStationChannel/insert` | 新增 | — | 写 | — | — |
| 22 | GET | `/api/aofei-system-setting/PowerStationChannel/listQuery` | 分页查询 | — | 读 | — | — |
| 23 | POST | `/api/aofei-system-setting/PowerStationChannel/update` | 更新 | — | 写 | — | — |
| 24 | POST | `/api/aofei-system-setting/timeInterval/deleteTimeinterval/{id}` | 删除 | 路径参数 `path` | 写 | — | — |
| 25 | POST | `/api/aofei-system-setting/timeInterval/insertTimeinterval` | 新增 | — | 写 | — | — |
| 26 | GET | `/api/aofei-system-setting/timeInterval/selectTimeinterval` | 查询 | pageSize `query`<br>current `query` | 读 | /EnergyManger/period | ✅ |
| 27 | GET | `/api/aofei-system-setting/timeInterval/showInsertTimeinterval` | 新增 | — | 读 | — | — |
| 28 | POST | `/api/aofei-system-setting/timeInterval/updateTimeinterval` | 更新 | — | 写 | — | — |

## 天气与 AI 报告（`aofei-weather`）

气象数据、AI 建议

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-weather/ai/getRecommendationsGroup` | 查询 | date `query` | 读 | /Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析 | ✅ |
| 2 | GET | `/api/aofei-weather/ai/getReport` | 查询 | siteUuid `query`<br>date `query` | 读 | /Analysis/newPowerPlantCleaningAnalysis<br>诊断分析/电站清洗分析 | ✅ |
| 3 | GET | `/api/aofei-weather/ai/getReport/region` | 查询 | — | 读 | — | — |

## 工单管理（`aofei-work-order`）

工单、消缺、巡检、组串维护、时间线

| # | 方法 | 路径 | 说明 | 传参 | 读写 | 页面 | 实测 |
|---|---|---|---|---|---|---|---|
| 1 | POST | `/api/aofei-work-order/v2/workOrder/appointWorkOrder` | 调用 | — | 读 | — | — |
| 2 | POST | `/api/aofei-work-order/v2/workOrder/deleteWorkOrder` | 删除 | — | 写 | — | — |
| 3 | POST | `/api/aofei-work-order/v2/workOrder/extension` | 调用 | — | 读 | — | — |
| 4 | GET | `/api/aofei-work-order/v2/workOrder/getOperationMan` | 查询 | — | 读 | /DevOps/workOrder<br>/DevOps/workOrder/<br>运维管理/告警消缺工单<br>运维管理/巡检工单<br>运维管理/组串维护工单<br>/DevOps/workOrderNew/addInspection<br>/DevOps/workOrderNew/alarmDispatch | ✅ |
| 5 | GET | `/api/aofei-work-order/v2/workOrder/getOrderPdf/{id}` | 导出/下载 | 路径参数 `path` | 读 | — | — |
| 6 | GET | `/api/aofei-work-order/v2/workOrder/getResponsiblePerson` | 查询 | regionId `query` | 读 | /PowerStation/visualDisplay | ✅ |
| 7 | GET | `/api/aofei-work-order/v2/workOrder/getWorkOrder` | 查询 | current `query`<br>pageSize `query`<br>workOrderType `query` | 读 | /DevOps/workOrder<br>/DevOps/workOrder/<br>运维管理/告警消缺工单<br>运维管理/巡检工单<br>运维管理/组串维护工单 | ✅ |
| 8 | POST | `/api/aofei-work-order/v2/workOrder/orderInspection/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 9 | POST | `/api/aofei-work-order/v2/workOrder/orderInspection/audit` | 审核/确认 | — | 写 | — | — |
| 10 | POST | `/api/aofei-work-order/v2/workOrder/orderInspection/create` | 新增 | — | 读 | — | — |
| 11 | POST | `/api/aofei-work-order/v2/workOrder/orderInspection/create/batch` | 新增 | — | 读 | — | — |
| 12 | POST | `/api/aofei-work-order/v2/workOrder/orderInspection/update` | 更新 | — | 写 | — | — |
| 13 | POST | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 14 | POST | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/audit` | 审核/确认 | — | 写 | — | — |
| 15 | POST | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/create` | 新增 | — | 读 | — | — |
| 16 | POST | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/update` | 更新 | — | 写 | — | — |
| 17 | GET | `/api/aofei-work-order/v2/workOrder/orderStringUphold/{id}` | 调用 | 路径参数 `path` | 读 | — | — |
| 18 | POST | `/api/aofei-work-order/v2/workOrder/orderStringUphold/audit` | 审核/确认 | — | 写 | — | — |
| 19 | POST | `/api/aofei-work-order/v2/workOrder/orderStringUphold/update` | 更新 | — | 写 | — | — |
| 20 | GET | `/api/aofei-work-order/v2/workOrder/timeLine/site` | 调用 | siteUuid `query`<br>date `query`<br>current `query`<br>pageSize `query` | 读 | 运维管理/工单时间线 | ✅ |
| 21 | POST | `/api/aofei-work-order/v2/workOrder/updateWorkOrderState/complete` | 更新 | — | 写 | — | — |
| 22 | POST | `/api/aofei-work-order/v2/workOrder/uploadFile` | 上传/导入 | — | 写 | — | — |
| 23 | POST | `/api/aofei-work-order/WorkOrder/workOrder/add_diagnostic` | 新增 | — | 写 | — | — |
| 24 | POST | `/api/aofei-work-order/WorkOrder/workOrder/delete` | 删除 | — | 写 | — | — |
| 25 | POST | `/api/aofei-work-order/WorkOrder/workOrder/endWorkOrder` | 调用 | — | 读 | — | — |
| 26 | GET | `/api/aofei-work-order/WorkOrder/workOrder/list` | 分页查询 | — | 读 | — | — |
| 27 | GET | `/api/aofei-work-order/WorkOrder/workOrder/list_UserId` | 查询 | — | 读 | — | — |
| 28 | GET | `/api/aofei-work-order/WorkOrder/workOrder/list_workOrderRecord` | 查询 | — | 读 | — | — |
| 29 | GET | `/api/aofei-work-order/WorkOrder/workOrder/listRecord` | 查询 | current `query`<br>pageSize `query` | 读 | /DevOps/maintenance | ✅ |
| 30 | GET | `/api/aofei-work-order/WorkOrder/workOrder/query_circulation` | 查询 | — | 读 | — | — |
| 31 | GET | `/api/aofei-work-order/WorkOrder/workOrder/query_permission` | 查询 | — | 读 | — | — |
| 32 | POST | `/api/aofei-work-order/WorkOrder/workOrder/update_acceptance` | 更新 | — | 写 | — | — |
| 33 | POST | `/api/aofei-work-order/WorkOrder/workOrder/update_cancel/{id}` | 更新 | 路径参数 `path` | 写 | — | — |
| 34 | POST | `/api/aofei-work-order/WorkOrder/workOrder/update_circulation` | 更新 | — | 写 | — | — |
