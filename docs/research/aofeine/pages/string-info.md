# 组串信息页（/PowerStation/string）复刻记录

源站：`https://gfgj.aofeine.com/PowerStation/string`（Umi SPA）
本地路由：`/PowerStation/string`；编辑页 `/PowerStation/string/edit/:id`

## 1. 数据源（从原站 chunk 反查）

原站 chunk：`p__PowerStation__string__index.389bcfb1.async.js`

| 区域 | 接口 |
|---|---|
| 主列表 | `GET /api/aofei-power-station/PowerStation/StringDetail/getDeviceList` |
| 展开行 | `GET /api/aofei-power-station/PowerStation/StringDetail/v2/getStringDetailList?sn=` |
| 编辑详情 | `GET /api/aofei-power-station/PowerStation/StringDetail/getStringDetail?id=` |
| 保存 | `POST /api/aofei-power-station/PowerStation/StringDetail/updateStringDetail` |
| 删除 | `POST /api/aofei-power-station/PowerStation/StringDetail/v2/deleteStringDetail/{id}` |
| 批量同步 | `POST /api/aofei-power-station/PowerStation/string_management/getBatchStringConfigByFunsionSolar` |
| 疑似异常 | `GET /api/aofei-power-station/PowerStation/string_management/configError` |

主列表参数：`current`、`pageSize`、`sn`（精确匹配）、`uuid`（电站 uuid）。
`configError` 不识别分页参数，`filterError=true` 时一次返回 26,475 条。

## 2. 字段

主列表：`sn`、`deviceName`、`siteName`。

展开行：

`pvIndex`、`moduleQuantity`、`maxModulePower`、`stringCapacity`、
`moduleOpenCircuitVoltage`、`moduleShortCircuitCurrent`、
`optimalModuleOperatingVoltage`、`optimalModuleOperatingCurrent`。

编辑页另含 `id/id2`、`moduleType`、组件厂家/型号、温度系数、衰减率等字段。

## 3. 修复前后

| 项 | 修复前 | 修复后 |
|---|---|---|
| 主列表接口 | `device_management/page?title=逆变器` | `StringDetail/getDeviceList` |
| 总数 | 前端只取前 100 条，显示“总共 100 条” | 服务端分页，显示“总共 2872 条” |
| 首行 | `1000000033830768`（设备管理顺序） | `1000000033737261`（与原站一致） |
| 展开行 | `string_management/v2/getStringConfig`，字段名不对，基本全空 | `v2/getStringDetailList?sn=`，12 条组串明细与原站一致 |
| 疑似异常 | 前端用前 8 台设备伪造，`current` 恒为 0 | `configError` 真实 26,475 条 |
| 编辑 | 页内 Modal，字段不完整 | 跳转 `/PowerStation/string/edit/:id`，读写 `StringDetail` |
| 批量同步 | `setTimeout` 假提示 | 真实 `getBatchStringConfigByFunsionSolar` |

## 4. 截图

- `shots/source-string-info-1600.png` / `shots/local-string-info-1600.png`
- `shots/source-string-info-expanded-1600.png` / `shots/local-string-info-expanded-1600.png`
- `shots/source-string-info-390.png` / `shots/local-string-info-390.png`

## 5. 已知差异

- 本地应用外壳有顶栏、页签、面包屑，内容整体比原站低约 50px，10 行列表时分页位于首屏下方，需向下滚动。
- “疑似配置异常组串”弹窗使用同一份 `configError` 全量数据，但改为 10 条/页的前端分页；原站是虚拟滚动无分页。首行、排序、总数一致。
- 本地字体继承应用 16px，原站表格为 14px；表格列宽和行高随之略有差异。
