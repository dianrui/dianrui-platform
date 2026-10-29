# 电站列表（运维平台 /PowerStation/powerStation）复刻记录

源站：`https://gfgj.aofeine.com/PowerStation/powerStation`（Umi SPA，菜单名「电站列表」）
本地路由：`/PowerStation/powerStation` → `src/views/oam/powerstation/station-dashboard/index.vue`
原站 chunk：`p__PowerStation__powerStationNew__index.1e7d538f.async.js`

## 1. 页面结构

左侧「选择电站」省-市-电站树；右侧电站头部（名称 + 操作按钮 + 装机容量/负责人/电话/地址）、
能量流动图、天气预报、清洗日志、发电历史、发电功率。
源站名称右侧还有 `BIId`（如 `AF20210518-103`），本地暂未展示。

## 2. 头部「操作」下拉（线上实测 2026-10-30）

| 序 | 菜单项 | 源站行为 | 本地实现 |
|---|---|---|---|
| 1 | 详情 | 跳转 `/PowerStation/powerStation/edit/{id}`，只读 | 跳转同一路由并带 `?mode=look`，表单只读 |
| 2 | 编辑 | 跳转 `/PowerStation/powerStation/edit/{id}` | 跳转同一路由 |
| 3 | 情况说明 | 弹窗编辑污染 / 故障 / 纠纷三类说明 | 同左，见下节 |
| 4 | 同步设备名称与SN号 | `Modal.confirm` → `POST huawei_device/syncDeviceSn {siteUuid}` | 同接口，`code===200 && msg==='ok'` 判成功 |
| 5 | 同步逆变器历史数据 | 弹窗选开始/结束时间 → `POST device_management/syncHistoryData` | 复用已有 `SyncModal` → `syncStationHistoryData` |
| 6 | 删除 | `Modal.confirm`（带电站名）→ `POST power_station/deleteById/{id}` | 同接口，成功后重新拉取电站树并选中相邻电站 |

「删除」为危险项，源站与本地均显示红色。

## 3. 情况说明（siteExceptionFactor）

源站网络请求（拦截确认，未写入生产数据）：

| 用途 | 接口 |
|---|---|
| 异常类型字典 | `GET /api/aofei-system/system/dict/getKey/abnormal_type` → 污染 `POLLUTION`、故障 `FAULT`、纠纷 `CONFLICT` |
| 已保存说明 | `GET /api/aofei-power-station/siteExceptionFactor/list/{siteUuid}`（**路径参数**，不是 query） |
| 保存 | `POST /api/aofei-power-station/siteExceptionFactor/save` |

保存请求体：

```json
{
  "siteUuid": "3c52dcdf70c4455fa873b5b1351c390e",
  "items": [
    {
      "exceptionFactor": "POLLUTION",
      "exceptionFactorDesc": "污染",
      "remark": "抓包测试1",
      "siteUuid": "3c52dcdf70c4455fa873b5b1351c390e"
    }
  ]
}
```

- 只提交 `remark` 非空的行（源站实测：只填第一行时 `items` 仅含 `POLLUTION`）。
- 弹窗为 3 行表格：`问题类型 | 说明`，表头「说明」右侧有蓝色 `一键清除`（清空三个输入框）。
- 底部 `取消 / 确定`；确定成功后关闭弹窗并提示「保存成功」。

## 4. 与源站的已知差异

- 详情页使用 `?mode=look` 查询参数表达只读；源站用 history state 的 `type:'look'`，两者视觉一致。
- 清洗时间配置不再是「操作」菜单项：改为「清洗日志」表格每行的齿轮图标（与源站行内 `设置` 一致）。
- 源站清洗日志行还有「跳转到工单」图标，本地清洗日志行缺少 `workOrderId` 字段，暂未实现。

## 4.1 发电功率 · 逆变器

源站「发电功率」只有 `电站 / 逆变器` 两个页签，**右侧没有逆变器筛选**；切到「逆变器」时请求一次：

```
GET /api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter
    ?time=yyyy-MM-dd&powerStationUuid=<uuid>
```

返回该电站下**全部逆变器**的曲线（传 `inverterSn` 也不会过滤）：

```json
[{ "inverterName": "1号逆变器", "plist": [{ "time": "...", "actualPower": 0, "theoreticalPower": 0 }] }]
```

本地已按此对齐：删除右侧多选筛选，一次请求后按 `inverterName` 逐条渲染折线 + 图例。
（旧实现有三处偏差导致「逆变器不显示数据」：请求缺 `time` 参数；按 `inverterSn` 逐台请求且按扁平数组解析；
设备列表过滤用了不存在的 `deviceType` 字段——`getDeviceByStation` 实际返回中文 `title`。）

另修正：`today()` 原用 `toISOString()`（UTC），北京时间 00:00–08:00 会取到前一天，现改为本地时区日期。

## 5. 验证

- 菜单项与顺序：`详情 / 编辑 / 情况说明 / 同步设备名称与SN号 / 同步逆变器历史数据 / 删除`
- 情况说明：三行「污染 / 故障 / 纠纷」；一键清除清空成功；保存请求体与源站一致（拦截请求校验，未落库）
- 已有说明回显：江西宜春市嘉瑜兴雨具光伏电站 → 污染 `有200块组件受到严重污染`
- 保存成功路径：mock 200 后弹窗关闭并提示「保存成功」
- 清洗日志行内齿轮打开「清洗时间配置」弹窗
- 截图：`shots/station-ops-menu.png`、`shots/station-exception-modal.png`
