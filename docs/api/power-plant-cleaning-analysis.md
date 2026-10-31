# 电站清洗分析（powerPlantCleaningAnalysis）接口、数据与维度分析

> 目标页面：<https://gfgj.aofeine.com/Analysis/powerPlantCleaningAnalysis>
>
> 平台：光伏运维平台（OAM，`PMMS_PLATFORM=oam`）
>
> 分析账号：`13723611072`（运维经理 / 广东奥飞新能源有限公司）
>
> 分析时间：2026-10-31（数据为当日快照）
>
> 分析方式：登录后只读实测 + 前端 chunk 静态分析 + 逐接口样本比对（未调用任何写接口）
>
> 样本：16 个省级节点 / 354 个电站 / 238 个建议清洗电站；单站样本为「广东佛山市盛巢祥景科技光伏电站」（503.86 kW，4 台逆变器，49 条组串）

---

## 0. 结论速览

| 项 | 结论 |
|---|---|
| 页面形态 | 左侧「省-市-电站」树 + 右侧「地区清洗建议」；选中电站后进入「清洗建议 / 曲线 / 表格 / 组串」四个页签 |
| 核心接口 | **7 个只读接口**：地区树、建议清单、单站 AI 报告、地区 AI 报告、单价配置、逐日历史、组串污染度；另有 1 个写接口（保存单价/清洗成本）和 1 个导出接口 |
| 数据粒度 | 电站 **日粒度**；组串为 **查询结束日的单日快照**；AI 报告为 **按日生成的非连续快照** |
| 历史范围 | 实测该站数据从 **2026-01-01** 开始，2025 年区间返回空；明细仅当年 |
| 建议清单 | `siteUuid → "建议清洗"` 的 Map，页面用它算树徽标和「建议清洗数量」 |
| 累计口径 | `lossEnergyTotal` / `lossIncomeTotal` 正常从 **2026-01-01** 起算，但清洗事件可能触发重置（02-09 归零、07-05 未归零），口径不稳定，不能当严格「年初累计」或「自上次清洗累计」 |
| 清洗后缺口 | 每次清洗后有 **7 天明细不返回**，前端图表把这 7 天标为「神经网络训练期」 |
| 最大的坑 | 统一信封并不统一（4 种返回形态）、`siteId` 是 18 位数字（JS 精度丢失）、`suggestCount` 不可信、地区汇总 ≠ items 求和、AI 成本 ≠ 页面配置成本 |

---

## 1. 页面与数据链路

### 1.1 页面模式

**地区模式（默认）**

- 树头：导出、刷新；搜索框按地区/电站名过滤；提示条「建议清洗的电站数量：238 个」。
- 省/市节点显示建议清洗数量徽标（由建议清单在前端递归汇总，不是接口字段）。
- 右侧展示所选省/市的 AI 清洗报告：
  - 清洗结论：`建议清洗` / `暂缓清洗`（前端根据 `items.length` 生成）。
  - 6 个指标卡：预测清洗成本、清洗前/后预测满发小时数、未来 15 天增益电量/收益、预测投产比。
  - 「综合诊断概要」Markdown。
  - 「XX 电站清洗建议列表」7 列。

**电站模式**

- 顶部日期区间（默认近一个月，可选近半年，最大跨度 366 天）。
- 配置条：度电单价、清洗单价 × 装机容量 = 清洗成本、累计损失电费。
- 四个页签：
  - **清洗建议**：结论、建议清洗日期、6 个指标卡、综合诊断概要、诊断详情（Markdown）、综合评述。
  - **曲线**：柱状（当日损失电费 / 当日发电量）+ 污染度折线 + 清洗时间 markLine + 训练期 markArea。
  - **表格**：日期、装机容量、当日损失发电量、度电单价（可编辑）、当日损失电费、累计损失发电量、累计损失电费、上次清洗时间、电站污染度。
  - **组串**：按逆变器分组的组串污染度色块。

### 1.2 数据链路

```mermaid
flowchart LR
  A[地区树<br/>dayMppt/getAreaSiteTree] --> B[树结构]
  C[建议清单<br/>ai/getRecommendationsGroup] --> D[徽标 / 建议数量]
  B --> E[选择省/市]
  E --> F[地区 AI 报告<br/>ai/getReport/region]
  B --> G[选择电站]
  G --> H[单站 AI 报告<br/>ai/getReport]
  G --> I[逐日历史<br/>dayMppt/site/page]
  G --> J[单价配置<br/>powerStationPollute/getSetting]
  G --> K[组串快照<br/>dayMppt/pv/detail]
  I --> L[曲线 / 表格]
  K --> M[组串页签]
  H --> N[清洗建议页签]
  J --> O[配置条 / 单价弹窗]
```

### 1.3 调用时序

```mermaid
sequenceDiagram
  participant U as 页面
  participant P as aofei-power-station
  participant W as aofei-weather
  U->>P: GET dayMppt/getAreaSiteTree?endDate=昨天
  U->>W: GET ai/getRecommendationsGroup?date=昨天
  Note over U: 渲染树 + 建议数量（Map.size）
  U->>W: GET ai/getReport/region?province&city&date
  Note over U: 地区报告（结论/指标/概要/站点列表）
  U->>P: GET dayMppt/site/page?siteUuid&current=1&pageSize=9999&startDate&endDate
  U->>P: GET powerStationPollute/getSetting?siteUuid
  U->>P: GET dayMppt/pv/detail?siteUuid&startDate=endDate=结束日
  U->>W: GET ai/getReport?siteUuid&date
  Note over U: 单站报告 + 曲线/表格/组串/配置
```

### 1.4 接口清单

| # | 方法 | 路径 | 用途 | 触发时机 | 返回形态 |
|---|---|---|---|---|---|
| 1 | GET | `/api/aofei-power-station/dayMppt/getAreaSiteTree` | 省-市-电站树 | 页面初始化、刷新 | 信封，`data` 为数组，`msg` 为对象 |
| 2 | GET | `/api/aofei-weather/ai/getRecommendationsGroup` | 建议清洗电站清单 | 页面初始化、刷新 | **无信封**，直接 Map |
| 3 | GET | `/api/aofei-weather/ai/getReport/region` | 地区 AI 清洗报告 | 选中省/市、切换日期 | **无信封**，直接对象 |
| 4 | GET | `/api/aofei-weather/ai/getReport` | 单站 AI 清洗报告 | 选中电站、刷新 | **无信封**，直接对象 |
| 5 | GET | `/api/aofei-power-station/powerStationPollute/getSetting` | 度电单价/清洗单价 | 选中电站、保存后 | 信封，`data` 为对象 |
| 6 | GET | `/api/aofei-power-station/dayMppt/site/page` | 单站逐日历史 | 选中电站、查询/重置日期 | 信封，`data` 为数组 |
| 7 | GET | `/api/aofei-power-station/dayMppt/pv/detail` | 组串污染度快照 | 选中电站 | 信封，`data` 为逆变器分组数组 |
| 8 | POST | `/api/aofei-power-station/powerStationPollute/updateSetting` | 保存单价/清洗成本 | 配置弹窗提交 | 信封 |
| 9 | GET | `/api/aofei-power-station/powerStationPollute/download/excel` | 导出清洗分析列表 | 导出按钮 | Blob（xls/CSV） |

> 页面 chunk 里还保留了 `powerStationPollute/count`、`page/area`、`page/site`、`page/site/string` 的封装，但当前页面不调用（旧版接口，字段与新版不同），不要按它们做对接。

---

## 2. 数据模型

```mermaid
erDiagram
  REGION ||--o{ REGION : contains
  REGION ||--o{ SITE : contains
  SITE ||--o{ DAILY : has
  SITE ||--o{ INVERTER : has
  INVERTER ||--o{ PV_STRING : has
  SITE ||--|| PRICE_SETTING : config
  SITE ||--o{ SITE_REPORT : snapshot
  REGION ||--o{ REGION_REPORT : snapshot
  SITE ||--o{ RECOMMENDATION : "suggested"
```

- **REGION**：省（`uuid=19`）、市（`uuid=2273`）两级；节点 `children=null` 表示电站。
- **SITE**：电站，`uuid` 为业务主键，同时是树节点 key、接口入参、建议清单 key。
- **DAILY**：电站逐日指标，主键 `id`，唯一键 `(tenantUuid, siteUuid, date)`。
- **INVERTER / PV_STRING**：`pv/detail` 按逆变器 `sn` 分组，组内 `pvIndex`（PV1…PVn）。
- **PRICE_SETTING**：按 `siteUuid + month` 的月度配置（实测只有当前月一份）。
- **SITE_REPORT / REGION_REPORT**：按 `date` 的 AI 报告快照，非每日连续。

---

## 3. 接口明细

### 3.1 地区-电站树

```http
GET /api/aofei-power-station/dayMppt/getAreaSiteTree?endDate=2026-10-30
authorization: <accessToken>
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| endDate | 是 | `YYYY-MM-DD` | 统计截止日；页面固定传「昨天」 |

**返回**

```json
{
  "code": 200,
  "success": true,
  "msg": { "mustCount": 0, "suggestCount": 48 },
  "total": 16,
  "data": [
    {
      "id": "182958734861945119",
      "parentuuid": "0",
      "path": "0/19",
      "pathDesc": "广东省",
      "regionname": "广东省",
      "uuid": "19",
      "mustCount": 0,
      "suggestCount": 27,
      "children": [
        {
          "id": "182958734861947372",
          "parentuuid": "19",
          "path": "0/19/2273",
          "pathDesc": "广东省-潮州市",
          "regionname": "潮州市",
          "uuid": "2273",
          "mustCount": 0,
          "suggestCount": 0,
          "children": [
            {
              "id": "4de6171d-967c-420d-b988-5f39ac88974e",
              "parentuuid": "2273",
              "path": "0/19/2273/4de6171d-967c-420d-b988-5f39ac88974e",
              "pathDesc": "广东省-潮州市-广东潮州市丹美斯陶瓷光伏电站",
              "regionname": "广东潮州市丹美斯陶瓷光伏电站",
              "uuid": "4de6171d-967c-420d-b988-5f39ac88974e",
              "mustCount": 0,
              "suggestCount": 0,
              "children": null
            }
          ]
        }
      ]
    }
  ]
}
```

**字段**

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 节点内部 ID（省/市为数字串，电站为 uuid 或数字串） |
| parentuuid | string | 父节点 uuid，顶级为 `"0"` |
| path | string | 物化路径 `0/省uuid/市uuid/电站uuid` |
| pathDesc | string | 人类可读路径，`-` 分隔 |
| regionname | string | 省/市/电站名称 |
| uuid | string | 节点主键；电站 uuid 即 `siteUuid` |
| mustCount | number | 必清洗数（实测均为 0） |
| suggestCount | number | 建议清洗数（**不可信**，见 §8.6） |
| children | array \| null | 子节点；电站为 `null` |

**注意**

- `total=16` 是 **顶级省节点数**，不是电站总数。
- `msg` 是对象而不是字符串，通用信封解析器会在这里报错。
- 判断电站：`children === null` 或 `children.length === 0`。
- `suggestCount` 与建议清单严重不一致（广东省 27 vs 实际 130），页面实际用建议清单在前端递归汇总。

### 3.2 建议清洗电站清单

```http
GET /api/aofei-weather/ai/getRecommendationsGroup?date=2026-10-30
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| date | 是 | `YYYY-MM-DD` | 报告日期；页面固定传「昨天」 |

**返回（无信封，直接 Map）**

```json
{
  "1729d6c14c204e8890f1bc06c1d11bf5": "建议清洗",
  "c3b80dc4330bb2f0cf64328ab5e644b17ffc": "建议清洗",
  "8cb20245-686d-482c-b9be-6a36204ce453": "建议清洗"
}
```

**说明**

- Key = `siteUuid`，Value 实测只有 `"建议清洗"`。
- 页面用它：
  - `Object.keys(map).length` → 「建议清洗的电站数量」；
  - 电站节点命中 → 显示清洗刷图标；
  - 省/市节点 → 递归求和显示数字徽标。
- 历史快照可回溯：`date=2026-10-20` 返回 278 条，`date=2026-10-28` / `2026-10-30` 均返回 238 条，`date=2026-09-15` 返回空对象。
- 无信封，`responseReturn: 'body'` 直接拿 Map；不要套 `data`。

### 3.3 单站 AI 清洗报告

```http
GET /api/aofei-weather/ai/getReport?siteUuid=8cb20245-686d-482c-b9be-6a36204ce453&date=2026-10-30
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| siteUuid | 是 | string | 电站 uuid |
| date | 是 | `YYYY-MM-DD` | 期望报告日；不传会返回 **空 body** |

**日期语义（实测）**

| 请求 date | 响应 date | 说明 |
|---|---|---|
| 2026-09-15 | 2026-09-14 | 返回 ≤ 请求日的最近一份 |
| 2026-10-20 | 2026-10-19 | 同上 |
| 2026-10-26 | 2026-10-26 | 当日有报告 |
| 2026-10-27 | 2026-10-26 | 当日无报告，回退 |
| 2026-10-28 | 2026-10-28 | 当日有报告 |
| 2026-10-30 | 2026-10-28 | 之后无新报告，回退到最新 |
| 2026-10-31 | 2026-10-28 | 同上 |
| 空 | — | HTTP 200，body 为空 |

> 结论：AI 报告不是每日连续生成；接口返回「**≤ date 的最近一份**」，响应里的 `date` 才是实际报告日期。做缓存/展示时必须用响应 `date`，不能假设等于请求日。

**返回（无信封）**

```json
{
  "date": "2026-10-28",
  "conclusion": {
    "cleanDesc": "建议清洗",
    "remark": "近两年仅1次清洗，距今约115天，晴好日PR已降至约50%以下，未来15天以多云晴好为主，建议择晴清洗；建议频次约3-4次/年",
    "cleanDateStart": "2026-10-30",
    "cleanDateEnd": "2026-11-07",
    "cost": 3000,
    "energy": 29900,
    "serviceHours": 3.956125,
    "cleanEnergy": 33200,
    "cleanServiceHours": 4.392755,
    "profitEnergy": 3300,
    "bill": 11750.7,
    "cleanBill": 13047.6,
    "profitBill": 1296.9,
    "roi": 0.43
  },
  "generalDiagnosticOutline": "电站质量诊断：……\n\n电站污染诊断：……\n\n未来天气诊断：……\n\n电站清洗预测：……\n\n电站清洗建议：……\n\n总体评价：……",
  "diagnosisDetails": "**1. 电站基本信息**\n\n| 项目 | 内容 |\n|---|---|\n| 电站名称 | 广东佛山市盛巢祥景科技光伏电站 |\n……",
  "review": "该站发电能力与电价达标，消纳率偏低，清洗间隔过长……",
  "response": null
}
```

**`conclusion` 字段**

| 字段 | 类型 | 单位 | 说明 |
|---|---|---|---|
| cleanDesc | string | — | `建议清洗` / `无需清洗`（实测两种） |
| remark | string | — | 一句话结论，含清洗间隔、PR、天气、频次建议 |
| cleanDateStart | string | 日期 | 建议清洗窗口起；无需清洗时为空串 |
| cleanDateEnd | string | 日期 | 建议清洗窗口止；无需清洗时为空串 |
| cost | number | 元 | 预测清洗成本 |
| energy | number | kWh | **不清洗**未来 15 天预测发电量 |
| serviceHours | number | h/日 | 清洗前预测 **日均**满发小时数 |
| cleanEnergy | number | kWh | **清洗后**未来 15 天预测发电量 |
| cleanServiceHours | number | h/日 | 清洗后预测日均满发小时数 |
| profitEnergy | number | kWh | 15 天增益电量 = `cleanEnergy - energy` |
| bill | number | 元 | 不清洗 15 天电费 |
| cleanBill | number | 元 | 清洗后 15 天电费 |
| profitBill | number | 元 | 15 天增益收益 = `cleanBill - bill` |
| roi | number | — | 投产比 = `profitBill / cost`，可小于 1 |

**报告正文**

| 字段 | 类型 | 说明 |
|---|---|---|
| generalDiagnosticOutline | string | 六段式纯文本：电站质量诊断 / 电站污染诊断 / 未来天气诊断 / 电站清洗预测 / 电站清洗建议 / 总体评价；段落用 `\n\n` 分隔 |
| diagnosisDetails | string | Markdown，含基本信息表、质量诊断、污染诊断、15 天天气表、预测表、清洗建议；含 `**粗体**`、表格、列表 |
| review | string | 综合评述，一段话 |
| response | null \| string | AI 原始返回兜底；正常为 null，解析失败时可能是文本，页面在 outline 为空时按 Markdown 渲染 |

**注意**

- 无信封，直接是报告对象。
- `cost` 与页面配置的 `priceTotalClean` 可能不同：样本配置 1259.65 元，报告 3000 元（最低起步价），见 §7.3。
- 无需清洗的站也可能返回 `cost=3000`、`profitEnergy>0`、`roi<1`，不能只用 ROI 判断是否建议清洗。

### 3.4 地区 AI 清洗报告

```http
GET /api/aofei-weather/ai/getReport/region?province=广东省&city=佛山市&date=2026-10-30
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| province | 是 | string | 省级全名，如 `广东省`；来自树顶级节点 `regionname` |
| city | 否 | string | 市级全名，如 `佛山市`；省级查询不传 |
| date | 是 | `YYYY-MM-DD` | 同单站报告，返回 ≤ date 的最近快照 |

**返回（无信封）**

```json
{
  "province": "广东省",
  "city": "佛山市",
  "capacity": 10587.09,
  "date": "2026-10-28",
  "generalDiagnosticOutline": "【清洗窗口】10月29日至11月2日\n\n【未来天气诊断】……\n\n【地区清洗建议】……",
  "cost": 49085.38,
  "energy": 580107.88,
  "serviceHours": 3.6529,
  "cleanEnergy": 644330.56,
  "cleanServiceHours": 4.0573,
  "profitEnergy": 64222.68,
  "bill": 351398.9,
  "cleanBill": 388578.78,
  "profitBill": 37179.88,
  "roi": 0.76,
  "items": [
    {
      "siteId": 236720455413676072,
      "siteName": "广东佛山市晟美包装光伏电站",
      "capacity": 473,
      "cleanDesc": "建议清洗",
      "cleanDateStart": "2026-10-29",
      "cleanDateEnd": "2026-11-02",
      "cost": 3000,
      "energy": 22850,
      "serviceHours": 3.2206,
      "cleanEnergy": 25900,
      "cleanServiceHours": 3.6505,
      "profitEnergy": 3050,
      "bill": 17189,
      "cleanBill": 19485,
      "profitBill": 2296,
      "roi": 0.77
    }
  ]
}
```

**字段**

| 字段 | 类型 | 说明 |
|---|---|---|
| province / city | string \| null | 回显查询条件；省级查询 `city=null` |
| capacity | number | 装机容量合计（kW） |
| date | string | 实际报告日 |
| generalDiagnosticOutline | string | 三段式：清洗窗口 / 未来天气诊断 / 地区清洗建议 |
| cost / energy / serviceHours / cleanEnergy / cleanServiceHours / profitEnergy / bill / cleanBill / profitBill / roi | number | 与单站同口径，但为地区汇总 |
| items | array | **仅建议清洗的电站**，字段与单站 conclusion 基本一致，另有 `siteId`、`siteName`、`capacity` |

**页面如何使用（重要）**

地区接口没有 `conclusion`，页面在前端合成（来自 chunk 逻辑）：

```js
conclusion = {
  cleanDesc: items.length ? '建议清洗' : '暂缓清洗',
  remark: `${city || province}共${items.length}个电站纳入清洗建议`,
  cleanDateStart: min(items.cleanDateStart),
  cleanDateEnd: max(items.cleanDateEnd),
  cost: report.cost,
  energy: report.energy,
  cleanEnergy: report.cleanEnergy,
  serviceHours: sum(items.serviceHours),        // ← 求和，不是 report.serviceHours
  cleanServiceHours: sum(items.cleanServiceHours),
  profitEnergy: report.profitEnergy,
  bill: report.bill,
  cleanBill: report.cleanBill,
  profitBill: report.profitBill,
  roi: report.roi
}
```

因此地区页的两个「满发小时数」指标卡显示的是 **items 求和**（佛山 12 站合计 40.9507h / 45.3142h），与顶层 `report.serviceHours`（3.6529h）不是一个口径。复刻页面时必须按前端逻辑；做业务报表时建议直接用顶层字段或按容量加权。

**注意**

- `items` 不是汇总的完整明细：`capacity` 与 items 求和一致，但 `cost/energy/bill/...` 均大于 items 求和（佛山 cost 49085.38 vs 40085.38，energy 580107.88 vs 517863.49），说明汇总还包含未出现在 items 的站点或其它口径。**不要用 items 自行求和替代汇总字段。**
- `items[].siteId` 是数字（18 位），JSON 解析到 JS 会丢精度，见 §8.8。
- 顶级树节点里的「其他」不是真实省份，传 `province=其他` 大概率拿不到报告。

### 3.5 单价 / 清洗成本配置

```http
GET /api/aofei-power-station/powerStationPollute/getSetting?siteUuid=8cb20245-686d-482c-b9be-6a36204ce453
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| siteUuid | 是 | string | 电站 uuid |
| month | 否 | `YYYY-MM-DD` | 必须传 **当月 1 日**（如 `2026-10-01`）；只传 `YYYY-MM` 会被判「参数有误」 |

**返回**

```json
{
  "code": 200,
  "success": true,
  "msg": "ok",
  "total": null,
  "data": {
    "siteUuid": "8cb20245-686d-482c-b9be-6a36204ce453",
    "month": "2026-10-01",
    "priceEnergy": 0.6141,
    "priceTotalClean": 1259.65,
    "lossEnergy": null,
    "lossIncomeTotal": null,
    "lossEnergyTotal": null,
    "installCapacity": 503.86
  }
}
```

**字段**

| 字段 | 类型 | 单位 | 说明 |
|---|---|---|---|
| siteUuid | string | — | 电站 uuid |
| month | string | 月 | 配置生效月，`YYYY-MM-01` |
| priceEnergy | number | 元/kWh | 度电单价 |
| priceTotalClean | number | 元 | 清洗成本（总额） |
| lossEnergy / lossIncomeTotal / lossEnergyTotal | null | — | 实测恒为 null，保留字段 |
| installCapacity | number | kW | 装机容量 |

**注意**

- `month` 传 `2026-05-01`～`2026-10-01` 返回完全相同的一份配置，说明当前只存了一份（或按月回退到当前配置），不能当历史价格表用。
- 清洗单价由前端计算：`priceTotalClean / installCapacity`（样本 2.5 元/kW）。
- 保存接口的 `month` 要拼成 `YYYY-MM-01`，`itemList` 里带 `siteUuid`、`priceEnergy`、`priceTotalClean`。

### 3.6 单站逐日历史（核心）

```http
GET /api/aofei-power-station/dayMppt/site/page
  ?siteUuid=8cb20245-686d-482c-b9be-6a36204ce453
  &current=1
  &pageSize=9999
  &startDate=2026-09-30
  &endDate=2026-10-30
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| siteUuid | 是 | string | 电站 uuid |
| current | 是 | number | 页码；缺省会报「参数有误」 |
| pageSize | 是 | number | 页大小；页面用 `9999` 一次拉全区间 |
| startDate | 是 | `YYYY-MM-DD` | 起日（含） |
| endDate | 是 | `YYYY-MM-DD` | 止日（含）；页面默认昨天 |

**返回**

```json
{
  "code": 200,
  "success": true,
  "msg": "ok",
  "total": 31,
  "data": [
    {
      "id": "2105381027260198921",
      "tenantUuid": "901dcdc530764c528a8d0d1631c68d30",
      "siteUuid": "8cb20245-686d-482c-b9be-6a36204ce453",
      "date": "2026-09-30",
      "achievementRate": "0.9378",
      "lossEnergy": 161.11,
      "lossIncome": 98.94,
      "lossEnergyTotal": 55900.8,
      "lossIncomeTotal": 34328.67,
      "pollute": 0.0622,
      "lastCleanTime": "2026-07-05",
      "cleaned": false,
      "currentMonthCleaned": false,
      "installcapacity": "503.86000000",
      "priceEnergy": "0.6141",
      "priceTotalClean": "1259.6500",
      "energyKwh": "2429.10"
    }
  ]
}
```

**字段**

| 字段 | 类型 | 单位 | 说明 |
|---|---|---|---|
| id | string | — | 行主键 |
| tenantUuid | string | — | 租户 uuid |
| siteUuid | string | — | 电站 uuid |
| date | string | 日期 | 统计日 `YYYY-MM-DD` |
| achievementRate | string | 0–1 | 达成率 / PR；`0.9378` = 93.78% |
| lossEnergy | number | kWh | 当日损失发电量 |
| lossIncome | number | 元 | 当日损失电费 = `lossEnergy × priceEnergy` |
| lossEnergyTotal | number | kWh | 累计损失发电量（通常年初起算，清洗可能重置，见 §5.4） |
| lossIncomeTotal | number | 元 | 累计损失电费 = `lossEnergyTotal × priceEnergy` |
| pollute | number | 0–1 | 电站污染度；`0.1856` = 18.56%，**恒等于 `1 − achievementRate`**（283/283 行验证） |
| lastCleanTime | string | 日期 | **该行时点**的上次清洗时间，会随清洗事件变化 |
| cleaned | boolean | — | 当日是否清洗 |
| currentMonthCleaned | boolean | — | 实测恒为 false，语义不明，勿依赖 |
| installcapacity | string | kWp | 装机容量（BigDecimal 字符串） |
| priceEnergy | string | 元/kWh | 当日度电单价快照 |
| priceTotalClean | string | 元 | 当日清洗成本快照 |
| energyKwh | string | kWh | 当日发电量 |

**注意**

- 数值字段大量使用字符串（`installcapacity`、`priceEnergy`、`priceTotalClean`、`energyKwh`、`achievementRate`），前端需显式 `Number()`。
- 没有 `countEndTime`、`suggestCleaned` 字段（旧接口才有）；页面表格实际用 `date`。
- `total` 不是返回行数，见 §5.3。
- 缺 `current`/`pageSize` 会报参数错误；`pageSize` 太小会分页，但 `total` 语义又特殊，建议直接 `9999`。

### 3.7 组串污染度快照

```http
GET /api/aofei-power-station/dayMppt/pv/detail?siteUuid=8cb20245-686d-482c-b9be-6a36204ce453&startDate=2026-10-30&endDate=2026-10-30
```

**入参**

| 参数 | 必填 | 格式 | 说明 |
|---|---|---|---|
| siteUuid | 是 | string | 电站 uuid |
| startDate / endDate | 是 | `YYYY-MM-DD` | 页面传同一天，取当日快照 |

**返回**

```json
{
  "code": 200,
  "success": true,
  "msg": "ok",
  "total": 4,
  "data": [
    {
      "sn": "AL_X3F110L4278006",
      "name": "1号逆变器",
      "itemList": [
        {
          "id": "2116252745625300998",
          "tenantUuid": "901dcdc530764c528a8d0d1631c68d30",
          "siteUuid": "8cb20245-686d-482c-b9be-6a36204ce453",
          "sn": "AL_X3F110L4278006",
          "pvId": "1938496340415283217",
          "pvIndex": "PV18",
          "date": "2026-10-30",
          "time": "12:00:00",
          "realMaxPower": "5986.77",
          "maxPower": "7497.72",
          "coefficient": "1.0000",
          "achievementRate": "0.7985",
          "cleanType": "SUGGEST_CLEAN",
          "cleanTypeDesc": "建议清洗",
          "pollute": 0.2015
        }
      ]
    }
  ]
}
```

**字段**

| 字段 | 类型 | 单位 | 说明 |
|---|---|---|---|
| sn | string | — | 逆变器 SN，分组键 |
| name | string | — | 逆变器名称，如「1号逆变器」 |
| total | number | — | 逆变器组数（样本 4） |
| itemList[].id | string | — | 组串记录主键 |
| itemList[].pvId | string | — | 组串 ID |
| itemList[].pvIndex | string | — | 组串序号 `PV1`…`PVn` |
| itemList[].date / time | string | — | 快照日期 / 时刻（`12:00:00`） |
| itemList[].realMaxPower | string | W | 当日实际最大功率 |
| itemList[].maxPower | string | W | 理论/额定最大功率 |
| itemList[].coefficient | string | — | 修正系数，实测 `1.0000` |
| itemList[].achievementRate | string | 0–1 | 组串达成率 |
| itemList[].cleanType | string | — | `SUGGEST_CLEAN` / `WITHOUT_CLEAN` |
| itemList[].cleanTypeDesc | string | — | `建议清洗` / `无需清洗` |
| itemList[].pollute | number | 0–1 | 组串污染度，`1 − achievementRate` |

**组串清洗阈值（实测）**

- `SUGGEST_CLEAN`：`pollute ≥ 0.15`（最小 0.1543）
- `WITHOUT_CLEAN`：`pollute < 0.15`（最大 0.1493）

样本 49 条组串：36 条建议清洗、13 条无需清洗；组串污染度与电站污染度不是简单平均关系。

### 3.8 保存单价 / 清洗成本

```http
POST /api/aofei-power-station/powerStationPollute/updateSetting
Content-Type: application/json

{
  "month": "2026-10-01",
  "itemList": [
    {
      "siteUuid": "8cb20245-686d-482c-b9be-6a36204ce453",
      "priceEnergy": 0.6141,
      "priceTotalClean": 3000
    }
  ]
}
```

- 成功返回标准信封。
- 页面写入后会重新拉 `getSetting` 和 `site/page`，刷新配置条与表格。
- 清洗成本 < 3000 时前端会提示「低于最低起步价」，但接口本身不校验。
- 本次分析未调用该接口，避免污染生产数据。

### 3.9 导出与遗留接口

| 接口 | 说明 |
|---|---|
| `GET /powerStationPollute/download/excel?regionName=&suggestOnly=true` | 导出清洗分析列表，返回 Blob（内容为 CSV/UTF-8 BOM，扩展名 xls） |
| `GET /powerStationPollute/count` | 旧版地区汇总（装机/损失/平均污染度），当前页面不调用 |
| `GET /powerStationPollute/page/area` | 旧版地区/电站分页，字段与新 `dayMppt` 不同 |
| `GET /powerStationPollute/page/site` | 旧版逐日分页；当前页面已改用 `dayMppt/site/page` |
| `GET /powerStationPollute/page/site/string` | 旧版组串分页；当前页面改用 `dayMppt/pv/detail` |

---

## 4. 数据结构（TypeScript）

```ts
/** 标准信封；注意 getAreaSiteTree 的 msg 是对象，建议单站报告/建议清单无信封 */
export interface ApiEnvelope<T> {
  code: number;                 // 200 成功；401 未登录；425 无权限
  success: boolean;
  msg: string | Record<string, number>;
  total: number | null;
  data: T;
}

/** 地区-电站树节点 */
export interface AreaSiteNode {
  id: string;
  parentuuid: string;
  path: string;
  pathDesc: string;
  regionname: string;
  uuid: string;
  mustCount: number;
  suggestCount: number;
  children: AreaSiteNode[] | null;
}

/** 建议清洗清单：siteUuid -> "建议清洗" */
export type CleaningRecommendationMap = Record<string, string>;

/** 单站 AI 报告结论 */
export interface CleaningSiteConclusion {
  cleanDesc: '建议清洗' | '无需清洗' | string;
  remark: string;
  cleanDateStart: string;       // 无建议时为空串
  cleanDateEnd: string;
  cost: number;                 // 元
  energy: number;               // kWh，15 天，不清洗
  serviceHours: number;         // h/日，清洗前
  cleanEnergy: number;          // kWh，15 天，清洗后
  cleanServiceHours: number;    // h/日，清洗后
  profitEnergy: number;         // kWh，15 天增量
  bill: number;                 // 元，15 天
  cleanBill: number;            // 元，15 天
  profitBill: number;           // 元，15 天增量
  roi: number;                  // profitBill / cost
}

/** 单站 AI 报告 */
export interface CleaningSiteReport {
  date: string;                 // 实际报告日，可能早于请求 date
  conclusion: CleaningSiteConclusion;
  generalDiagnosticOutline: string;
  diagnosisDetails: string;     // Markdown
  review: string;
  response: null | string;
}

/** 地区 AI 报告条目（无 remark 字段） */
export interface CleaningRegionItem extends Omit<CleaningSiteConclusion, 'remark'> {
  siteId: number;               // 18 位数字，JS 会丢精度，建议按字符串处理
  siteName: string;
  capacity: number;             // kW
}

/** 地区 AI 报告 */
export interface CleaningRegionReport {
  province: string;
  city: string | null;
  capacity: number;
  date: string;
  generalDiagnosticOutline: string;
  cost: number;
  energy: number;
  serviceHours: number;
  cleanEnergy: number;
  cleanServiceHours: number;
  profitEnergy: number;
  bill: number;
  cleanBill: number;
  profitBill: number;
  roi: number;
  items: CleaningRegionItem[];
}

/** 单价 / 清洗成本配置 */
export interface CleaningSetting {
  siteUuid: string;
  month: string;                // YYYY-MM-01
  priceEnergy: number;          // 元/kWh
  priceTotalClean: number;      // 元
  lossEnergy: number | null;
  lossIncomeTotal: number | null;
  lossEnergyTotal: number | null;
  installCapacity: number;      // kW
}

/** 逐日历史行 */
export interface CleaningDailyRow {
  id: string;
  tenantUuid: string;
  siteUuid: string;
  date: string;                 // YYYY-MM-DD
  achievementRate: string;      // 0-1
  lossEnergy: number;           // kWh
  lossIncome: number;           // 元
  lossEnergyTotal: number;      // kWh，通常年初起算，清洗可能重置
  lossIncomeTotal: number;      // 元，通常年初起算，清洗可能重置
  pollute: number;              // 0-1
  lastCleanTime: string;        // 该行时点的上次清洗日
  cleaned: boolean;
  currentMonthCleaned: boolean;
  installcapacity: string;      // kWp，字符串
  priceEnergy: string;          // 元/kWh，字符串
  priceTotalClean: string;      // 元，字符串
  energyKwh: string;            // kWh，字符串
}

/** 组串快照 */
export interface CleaningPvGroup {
  sn: string;
  name: string;
  itemList: CleaningPvItem[];
}

export interface CleaningPvItem {
  id: string;
  tenantUuid: string;
  siteUuid: string;
  sn: string;
  pvId: string;
  pvIndex: string;              // PV1...
  date: string;
  time: string;                 // 12:00:00
  realMaxPower: string;         // W
  maxPower: string;             // W
  coefficient: string;
  achievementRate: string;      // 0-1
  cleanType: 'SUGGEST_CLEAN' | 'WITHOUT_CLEAN' | string;
  cleanTypeDesc: string;
  pollute: number;              // 0-1
}
```

---

## 5. 历史数据专题

### 5.1 范围与粒度

- **粒度**：电站 × 日，一行一天；没有小时级历史（组串是单日快照）。
- **保留范围**：样本站查询 `2025-06-01..2025-12-31` 返回 `total=0, data=[]`；`2026-01-01..2026-10-30` 有数据。可判定明细从 **2026-01-01** 起（是否为全局策略需再抽样确认）。
- **默认查询**：页面默认 `startDate = 今天-1月-1天`，`endDate = 昨天`，即约 32 天。
- **最大跨度**：日期选择器限制 366 天，且不能选未来。
- **空区间**：未来日期/无数据区间返回 `total=0` 或空 body，不报错。

### 5.2 样本站清洗事件

样本站 `8cb20245-686d-482c-b9be-6a36204ce453`（503.86 kW）在 2026 年有两次清洗：

| 清洗日 | 行 `cleaned` | `pollute` | `lossEnergyTotal` | 说明 |
|---|---|---|---|---|
| 2025-05-30 | — | — | — | 并网日，也是首条 `lastCleanTime` |
| 2026-02-09 | true | 0.22 | **328.37**（当日归零重算） | 清洗后 02-10～02-16 明细缺失 |
| 2026-07-05 | true | 0.00 | 33456.93（**未归零**） | 清洗后 07-06～07-12 明细缺失 |

`lastCleanTime` 会随日期变化，可反推清洗事件：

| 区间 | `lastCleanTime` | 行数 |
|---|---|---|
| 2026-01-01 ～ 2026-02-08 | 2025-05-30 | 38 |
| 2026-02-09 ～ 2026-07-04 | 2026-02-09 | 135 |
| 2026-07-05 ～ 2026-10-30 | 2026-07-05 | 110 |

清洗前后的原始行（样本站，2026-07-05 清洗）：

| 日期 | PR | 污染度 | 当日损失电量 kWh | 当日损失电费 元 | 累计损失电量 kWh | 上次清洗 | 清洗标记 |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | 0.8704 | 0.13 | 350.74 | 215.39 | 33393.82 | 2026-02-09 | false |
| 2026-07-03 | 0.9552 | 0.04 | 63.11 | 38.76 | 33456.93 | 2026-02-09 | false |
| 2026-07-04 | 1.0000 | 0.00 | 0.00 | 0.00 | 33456.93 | 2026-02-09 | false |
| 2026-07-05 | 1.0000 | 0.00 | 0.00 | 0.00 | 33456.93 | 2026-07-05 | **true** |
| 2026-07-06 ～ 07-12 | — | — | — | — | — | — | **明细缺失（训练期）** |
| 2026-07-13 | 0.8955 | 0.10 | 301.94 | 185.42 | 35215.60 | 2026-07-05 | false |
| 2026-07-14 | 1.0000 | 0.00 | 0.00 | 0.00 | 35215.60 | 2026-07-05 | false |

> 注意 07-05 当天 `lossEnergyTotal` 仍为 33456.93（未归零），但 02-09 当天归零；`pollute` 在 07-05 为 0，02-09 为 0.22。清洗日的累计/污染度表现不一致，见 §8.5。

> `lastCleanTime` 是「该行时点」的上次清洗日，不是电站当前值；用它计算「清洗间隔天数 = date - lastCleanTime」即可还原历史间隔。

### 5.3 `total` 与「训练期缺口」

样本站 `2026-01-01..2026-10-30`：

- 日历天数：303
- 接口 `total`：**297**（有记录天数 = 303 − 6 天完全无数据）
- 返回 `data` 行数：**283**（297 − 14 天训练期）
- 完全无数据的 6 天：`2026-01-23`、`2026-05-23`、`2026-06-02`、`2026-06-09`、`2026-06-10`、`2026-09-19`
- 被过滤的 14 天：`2026-02-10..02-16`（7 天）、`2026-07-06..07-12`（7 天）

两次清洗后各缺 7 天，正好解释 `297 − 283 = 14`。前端图表也把 `cleaned` 日到下一有数据日标为「神经网络训练期」，tooltip 文案为「清洗后神经网络训练中……数据正在训练 AI 模型」。

> 结论：**`total` = 有记录天数，不是返回行数**；清洗后 7 天为模型训练期，明细被后端过滤。分页/进度条若用 `total` 会多算训练期天数。

### 5.4 累计口径（不稳定，需谨慎）

`lossEnergyTotal` / `lossIncomeTotal` 是后端生成的累计值，实测存在 **两个重置触发点**：自然年开头、部分清洗事件。

- 2026-01-01 首行：`lossEnergyTotal = 339.27`，正好等于当日 `lossEnergy`，即从 0 起算。
- 2026-09-30：55900.80；2026-10-30：65177.74；差值 9276.94，正好等于 10-01～10-30 的 `lossEnergy` 之和（说明区间内是逐日累加）。
- `lossIncomeTotal = lossEnergyTotal × priceEnergy`（样本 65177.74 × 0.6141 ≈ 40025.61）。

清洗日是否归零 **不稳定**：

- 2026-02-09 归零（328.37 = 当日损失）。
- 2026-07-05 未归零（仍为 33456.93）。

> 因此不能把它简单定义为「年初累计」或「自上次清洗累计」：它更像一个由离线统计任务维护的计数器，清洗记录补录/回填时不一定重算。做「自上次清洗以来损失」时，不要依赖该字段归零，建议用 `date >= lastCleanTime` 自行累加 `lossEnergy`；做跨年报表时也不要直接相减。


### 5.5 历史快照（AI 报告 / 建议清单）

| 数据 | 是否可回溯 | 语义 |
|---|---|---|
| 单站 AI 报告 | 是 | 按 `date` 取 ≤ date 的最近一份，响应 `date` 为实际报告日 |
| 地区 AI 报告 | 是 | 同上 |
| 建议清单 | 是 | `date=2026-10-20` 278 条，`2026-10-28` 238 条；无快照时返回空对象 |
| 逐日指标 | 是 | 仅当年，清洗后 7 天过滤 |
| 单价配置 | 否 | 各月返回同一份，不能当价格历史 |

### 5.6 取数模板

```bash
# 1) 登录（token 24h 有效，裸 GUID，无 Bearer）
POST /auth-server/doLogin
{"username":"<user>","password":"<pwd>","loginType":"sys","platform":"oam"}
# -> data.accessToken

# 2) 树 + 建议清单
GET /api/aofei-power-station/dayMppt/getAreaSiteTree?endDate=2026-10-30
GET /api/aofei-weather/ai/getRecommendationsGroup?date=2026-10-30

# 3) 地区报告
GET /api/aofei-weather/ai/getReport/region?province=广东省&city=佛山市&date=2026-10-30

# 4) 单站：报告 + 配置 + 历史 + 组串
GET /api/aofei-weather/ai/getReport?siteUuid=<uuid>&date=2026-10-30
GET /api/aofei-power-station/powerStationPollute/getSetting?siteUuid=<uuid>
GET /api/aofei-power-station/dayMppt/site/page?siteUuid=<uuid>&current=1&pageSize=9999&startDate=2026-01-01&endDate=2026-10-30
GET /api/aofei-power-station/dayMppt/pv/detail?siteUuid=<uuid>&startDate=2026-10-30&endDate=2026-10-30
```

请求头：

```http
authorization: <accessToken>
Accept: application/json
```

### 5.7 历史分析建议

- **清洗间隔**：`date - lastCleanTime`，按行计算后可看间隔分布、超 90 天占比。
- **污染累积速率**：`pollute` 对 `date` 的斜率，或清洗后 PR 的衰减斜率。
- **清洗效果**：清洗日前后 7 天 PR / `lossEnergy` 对比；注意训练期无数据，只能比较清洗前 7 天与清洗后第 8 天起。
- **损失贡献**：`sum(lossIncome)` 按电站/地区聚合，注意累计字段是年内累计，不能跨年相加。
- **异常剔除**：`achievementRate` 可能为 0 或 >1（样本最小 0.1434、最大 1.0），极端天气日需结合天气/辐照剔除。

---

## 6. 电站清洗分析维度

### 6.1 对象维度（空间）

| 层级 | 标识 | 来源 | 可做的分析 |
|---|---|---|---|
| 省 | `regionname` / `uuid` | 树顶级 | 省级建议数量、损失/增益排行、报告 |
| 市 | `regionname` / `uuid` | 树二级 | 市级建议数量、清洗窗口 |
| 电站 | `siteUuid` | 树叶子 / 建议清单 | 单站报告、逐日趋势、ROI |
| 逆变器 | `sn` / `name` | `pv/detail` 分组 | 逆变器间污染差异 |
| 组串 | `pvIndex` | `pv/detail` 明细 | 定位污染最重的组串、指导局部清洗 |

### 6.2 时间维度

| 时间口径 | 字段/参数 | 说明 |
|---|---|---|
| 统计日 | `date` | 日粒度，历史主键 |
| 查询区间 | `startDate` / `endDate` | 最大 366 天，默认近一月 |
| 清洗日 | `cleaned` / `lastCleanTime` | 事件点 + 间隔计算 |
| 建议窗口 | `cleanDateStart` / `cleanDateEnd` | AI 给出的可作业窗口（通常未来 3–10 天） |
| 报告快照 | `report.date` | 非每日，≤ 请求日的最近一份 |
| 预测期 | 15 天 | `energy` / `cleanEnergy` / `profitEnergy` / `profitBill` 均为 15 天口径 |
| 训练期 | 清洗后 7 天 | 明细缺失，图表标注 |

### 6.3 指标维度

| 指标 | 字段 | 单位 | 口径/计算 | 用途 |
|---|---|---|---|---|
| 电站污染度 | `pollute` | 0–1 | `1 − achievementRate` | 污染程度、清洗阈值 |
| 组串污染度 | `itemList[].pollute` | 0–1 | `1 − achievementRate` | 定位污染组串 |
| 达成率/PR | `achievementRate` | 0–1 | 实际/理论 | 污染对发电的影响 |
| 当日损失电量 | `lossEnergy` | kWh | 理论 − 实际 | 当日损失 |
| 当日损失电费 | `lossIncome` | 元 | `lossEnergy × priceEnergy` | 经济损失 |
| 累计损失电量 | `lossEnergyTotal` | kWh | 系统累计（年初起算，清洗可能重置） | 长期损失 |
| 累计损失电费 | `lossIncomeTotal` | 元 | `lossEnergyTotal × priceEnergy` | 长期经济损失 |
| 当日发电量 | `energyKwh` | kWh | 实测 | 发电水平 |
| 装机容量 | `installcapacity` / `installCapacity` | kWp/kW | 电站档案 | 归一化、成本计算 |
| 度电单价 | `priceEnergy` | 元/kWh | 配置 | 损失/收益折算 |
| 清洗成本 | `priceTotalClean` / `cost` | 元 | 配置或 AI 预测 | 经济性 |
| 清洗单价 | `priceTotalClean / installCapacity` | 元/kW | 前端计算 | 成本对比 |
| 清洗前满发小时 | `serviceHours` | h/日 | `energy / (capacity × 15)` | 发电能力 |
| 清洗后满发小时 | `cleanServiceHours` | h/日 | `cleanEnergy / (capacity × 15)` | 清洗增益 |
| 15 天增益电量 | `profitEnergy` | kWh | `cleanEnergy − energy` | 增量 |
| 15 天增益收益 | `profitBill` | 元 | `cleanBill − bill` | 增量收益 |
| 投产比 | `roi` | — | `profitBill / cost` | 经济性决策 |
| 综合电价 | `bill / energy` | 元/kWh | 报告未直接给，可推导 | 校验/对比 |
| 清洗间隔 | `date − lastCleanTime` | 天 | 派生 | 是否超周期 |
| 污染增速 | `Δpollute / Δdate` | /天 | 派生 | 污染累积速度 |
| PR 衰减 | `ΔachievementRate / Δdate` | /天 | 派生 | 清洗效果评估 |

### 6.4 决策维度

| 决策 | 字段/来源 | 结构化程度 | 说明 |
|---|---|---|---|
| 是否建议清洗 | `conclusion.cleanDesc` | 结构化 | `建议清洗` / `无需清洗`；地区为前端合成 |
| 建议清洗日期 | `cleanDateStart` / `cleanDateEnd` | 结构化 | 无建议时为空串 |
| 建议说明 | `conclusion.remark` | 文本 | 间隔、PR、天气、频次 |
| 优先级 | `generalDiagnosticOutline` | **非结构化** | 「紧急 / 常规 / 暂缓」只出现在报告文本里，没有枚举字段 |
| 清洗频次 | `generalDiagnosticOutline` | **非结构化** | 「3–4 次/年」等建议，文本 |
| 清洗方式/注意事项 | `diagnosisDetails` | **非结构化** | Markdown |
| 地区清洗窗口 | 地区报告 `generalDiagnosticOutline` | **非结构化** | 【清洗窗口】段落 |
| 站点清单 | `items` | 结构化 | 仅建议清洗站点 |

> 如果下游需要「优先级」做排序/工单，建议后端补 `priority`、`cleanFrequency` 等枚举字段；当前只能解析文本，稳定性差。

### 6.5 AI 报告的诊断维度

单站报告固定六段（`generalDiagnosticOutline`）：

1. **电站质量诊断**：年满发小时数、年均消纳率、年均度电单价，对比 980h / 80% / 0.4 元标准。
2. **电站污染诊断**：清洗后 PR 衰减、污染类型（积尘/泥斑/鸟粪）、PR 损失估计、清洗间隔。
3. **未来天气诊断**：未来 15 天天气、降水、辐射、气温，给出可作业窗口。
4. **电站清洗预测**：15 天清洗前后发电量、增量、电费、成本、ROI。
5. **电站清洗建议**：窗口、频次、方式、注意事项。
6. **总体评价**：达标情况 + 运维建议。

地区报告固定三段：

1. **清洗窗口**：连续晴好日期。
2. **未来天气诊断**：区域天气。
3. **地区清洗建议**：按「紧急 / 常规 / 暂缓」分组，给站点数量、ROI 区间、PR 损失、建议。

### 6.6 维度组合示例

| 分析目标 | 维度组合 | 数据来源 |
|---|---|---|
| 哪些地区最该洗 | 省/市 × 建议数量 × 损失电费 × ROI | 树 + 建议清单 + 地区报告 |
| 全省清洗收益排行 | 电站 × `profitBill` × `roi` | `items` |
| 单站污染趋势 | 日期 × `pollute` × PR | `site/page` |
| 清洗效果验证 | 清洗事件 × 前后 7 天 PR/损失 | `site/page` + `cleaned` |
| 定位污染组串 | 逆变器 × PV × `pollute` | `pv/detail` |
| 经济性筛选 | `roi` × `cost` × 装机 | 报告 |
| 超期未洗 | `date − lastCleanTime` > 90 天 | `site/page` |
| 异常数据排查 | `achievementRate` 异常 × 缺失日 | `site/page` |

---

## 7. 计算口径（实测校验）

### 7.1 损失电费

```text
lossIncome      = lossEnergy × priceEnergy
lossIncomeTotal = lossEnergyTotal × priceEnergy
```

样本 2026-10-30：`429.61 × 0.6141 = 263.82`；`65177.74 × 0.6141 = 40025.61`。

### 7.2 满发小时

```text
serviceHours      = energy      / (capacity × 15)
cleanServiceHours = cleanEnergy / (capacity × 15)
```

样本：`29900 / (503.86 × 15) = 3.956125`；`33200 / (503.86 × 15) = 4.392755`。
地区：`580107.88 / (10587.09 × 15) = 3.6529`。

### 7.3 清洗成本

```text
cost = max(3000, 2.5 × capacity)
```

对 130 条广东地区建议站点逐条验证：

- 473 kW → `max(3000, 1182.5) = 3000`
- 1980 kW → `2.5 × 1980 = 4950`
- 12047.76 kW → `30119.39`（`2.5 × 12047.76`）
- 小站因最低价，反推单价会高于 2.5（473 kW 为 6.34 元/kW，最小容量站点最高可到 125 元/kW）。

> 页面配置的 `priceTotalClean` 也是 2.5 元/kW × 容量（样本 1259.65 = 2.5 × 503.86），但 **AI 报告额外套了 3000 元最低价**，所以配置条显示 1259.65、报告显示 3000。两个「清洗成本」不是同一个数。

### 7.4 增益与 ROI

```text
profitEnergy = cleanEnergy − energy
profitBill   = cleanBill − bill
roi          = profitBill / cost
```

样本：`33200 − 29900 = 3300`；`13047.6 − 11750.7 = 1296.9`；`1296.9 / 3000 = 0.4323 ≈ 0.43`。
地区：`64222.68 = 644330.56 − 580107.88`；`37179.88 / 49085.38 = 0.7574 ≈ 0.76`。

### 7.5 综合电价

报告不直接返回综合电价，可用 `bill / energy` 推导：

- 样本站：`11750.7 / 29900 = 0.393 元/kWh`
- 另一站：`15876 / 31500 = 0.504 元/kWh`

不同站综合电价不同，不能全站统一按一个价格折算。

### 7.6 污染度与 PR 的关系

```text
pollute = 1 − achievementRate
```

样本 283/283 行完全成立（最大误差 0）：

- 2026-01-01：PR `0.7147` → 污染度 `0.2853`
- 2026-07-02：PR `0.8704` → 污染度 `0.1296`（页面显示 0.13）
- 2026-10-30：PR `0.8144` → 污染度 `0.1856`

组串级同理：`0.7985 → 0.2015`。这说明「污染度」本质上是 **PR 损失比例**，不是独立测量的灰尘厚度；清洗分析的主线就是「PR 损失 → 损失电量 → 损失电费 → 清洗收益」。

接口返回 0–1 小数；页面统一 `×100` 后保留 0 位小数显示 `%`。

组串建议阈值：`pollute ≥ 0.15` → `SUGGEST_CLEAN`。

### 7.7 清洗间隔

```text
intervalDays = date(date) − date(lastCleanTime)
```

样本 2026-10-30：`2026-10-30 − 2026-07-05 = 117 天`；报告文案写「约 115 天」，差异来自报告生成日 2026-10-28（`115 天`）。做报表时以 `date` 字段计算为准。

---

## 8. 数据质量与接口陷阱

### 8.1 返回形态不统一

| 接口 | 形态 |
|---|---|
| `dayMppt/getAreaSiteTree` | `{code,success,msg(对象),total,data:[]}` |
| `powerStationPollute/getSetting` | `{code,success,msg,total,data:{}}` |
| `dayMppt/site/page` / `pv/detail` | `{code,success,msg,total,data:[]}` |
| `ai/getRecommendationsGroup` | 直接 Map，无信封 |
| `ai/getReport` / `ai/getReport/region` | 直接对象，无信封 |

> 不能用一个通用 `responseInterceptor` 统一解包；建议按接口区分 `responseReturn: 'body'` 或 `'data'`。`getAreaSiteTree` 的 `msg` 还会让「msg 必须是 string」的类型假设失败。

### 8.2 AI 报告日期不连续

请求 `2026-10-30` 返回 `2026-10-28`；请求 `2026-10-27` 返回 `2026-10-26`；请求空 `date` 返回空 body。页面必须用响应 `date` 展示「报告日期」，否则会出现「今天的报告」实际是两天前的。

### 8.3 `total` 不是行数

`site/page` 的 `total` = 有记录天数，`data.length` = 可用行数；清洗后 7 天训练期被过滤。分页器若按 `total` 计算会多出训练期天数；建议 `pageSize=9999` 一次拉全，按 `data.length` 判断。

### 8.4 清洗后 7 天无明细

样本两次清洗后均缺 7 天（02-10～02-16、07-06～07-12）。曲线会出现断点；表格日期不连续；计算「清洗后效果」时不能用「清洗后第 1 天」，应从第 8 天或下一有数据日开始。

### 8.5 累计字段不保证清洗归零

2026-02-09 归零、2026-07-05 未归零；`pollute` 同样一次 0.22、一次 0.00。不要用「累计字段归零」识别清洗事件，用 `cleaned=true` / `lastCleanTime` 变化。

### 8.6 `suggestCount` 不可信

广东省 `suggestCount=27`，建议清单 130 条；安徽省 `suggestCount=0`，清单 7 条；市级几乎全 0。页面实际用建议清单在前端递归汇总。对接时只信 `getRecommendationsGroup`。

### 8.7 地区汇总 ≠ items 求和

佛山：`cost` 49085.38 vs items 求和 40085.38（差 9000），`energy` 580107.88 vs 517863.49（差 62244.39），但 `capacity` 完全一致（10587.09）。
广东：`cost` 585760.81 vs 489341.70，`energy` 6633443.85 vs 5896228.79。
说明 `items` 不是汇总的完整明细（可能包含容量缺失站点或其它口径）。展示汇总用顶层字段，展示列表用 `items`，不要互相校验。

### 8.8 `siteId` 精度丢失

`items[].siteId = 236720455413676070`，JS `Number` 实际得到 `236720455413676060`：

```js
JSON.parse('{"siteId":236720455413676070}').siteId
// 236720455413676060
```

如果要把 `siteId` 回传后端或做 key，必须让后端改成字符串，或用 `json-bigint` / `BigInt` 解析。

### 8.9 数值字符串

`installcapacity`、`priceEnergy`、`priceTotalClean`、`energyKwh`、`achievementRate`、`realMaxPower`、`maxPower` 都是字符串；`pollute`、`lossEnergy` 是数字；`getSetting.installCapacity` 又是数字。类型不统一，前端需逐字段转换。

### 8.10 AI 成本 ≠ 配置成本

配置 `priceTotalClean=1259.65`，报告 `cost=3000`。页面配置条与报告指标卡会同时出现两个「清洗成本」，对外解释时需说明口径（配置成本 vs 含最低起步价的预测成本）。

### 8.11 月度配置没有历史

`getSetting` 传 5 月～10 月返回同一份；改价后旧月份不会被保留。需要价格历史只能另建表或在业务侧留痕。

### 8.12 `currentMonthCleaned` 恒 false

样本 283 行全部 false，包括两次清洗日。语义不明，勿用于「本月是否已清洗」判断。

### 8.13 日数据没有 `suggestCleaned`

旧接口 `powerStationPollute/page/site` 有 `suggestCleaned`，新接口 `dayMppt/site/page` 没有。图表里「建议清洗红点」逻辑依赖该字段，当前数据下不会出现；要标建议日需从建议清单或报告窗口推导。

### 8.14 鉴权

`POST /auth-server/doLogin` 返回 `accessToken`（裸 GUID，`expiresIn=86400`），之后请求带 `authorization: <token>`，不是 `Bearer`。过期需重登，无 refresh token。

### 8.15 未来日期

`startDate/endDate` 超过今天可能返回空 body/`total=0`，不要当异常重试。

### 8.16 地区清单只含建议站

`getReport/region.items` 只返回 `cleanDesc=建议清洗` 的站；「无需清洗」的站不在列表里。要全量电站请用树 + 逐站查询。

---

## 9. 接入建议

1. **树与建议清单一起加载**：树只提供结构，徽标/数量必须用建议清单；两者都传昨天，避免跨天不一致。
2. **建议清单做缓存**：一天一次即可；页面刷新时并行拉取，失败时降级为无徽标。
3. **AI 报告按响应 `date` 缓存**：同一报告日可复用；请求日期用「昨天」，不要用「今天」。
4. **历史一次拉全**：`current=1&pageSize=9999`，按 `data.length` 判断；日期区间最大 366 天。
5. **累计字段只做展示**：做「自上次清洗以来」统计时自行按 `lastCleanTime` 过滤累加。
6. **组串按 `cleanType` 着色**：不要用前端阈值反推，后端已给 `SUGGEST_CLEAN`/`WITHOUT_CLEAN`；`pollute` 仅用于色阶。
7. **地区页指标卡按前端口径**：满发小时是 items 求和；如果要做业务报表，改用顶层 `report.serviceHours` 或容量加权平均，并在文档中注明差异。
8. **`siteId` 用字符串**：解析 JSON 时保留原始文本，或在网关层把 `siteId` 序列化为字符串。
9. **写配置前校验最低价**：清洗成本 < 3000 时提示；写后重新拉 `getSetting` + `site/page`。
10. **错误处理**：HTTP 恒 200，业务错误看 `code`（401/425）；空 body 视为「无数据」，不是网络错误。

---

## 10. 附录

### 10.1 字段速查

| 场景 | 关键字段 |
|---|---|
| 树 | `uuid`、`regionname`、`children` |
| 建议清单 | `siteUuid`（key）、`"建议清洗"`（value） |
| 单站结论 | `cleanDesc`、`cleanDateStart/End`、`cost`、`roi` |
| 15 天预测 | `energy`、`cleanEnergy`、`profitEnergy`、`bill`、`cleanBill`、`profitBill` |
| 逐日 | `date`、`lossEnergy`、`lossIncome`、`lossEnergyTotal`、`lossIncomeTotal`、`pollute`、`cleaned`、`lastCleanTime` |
| 组串 | `sn`、`name`、`pvIndex`、`pollute`、`cleanType` |
| 配置 | `priceEnergy`、`priceTotalClean`、`installCapacity`、`month` |

### 10.2 实测样本规模

| 项 | 数值 |
|---|---|
| 省级节点 | 16（含「其他」） |
| 电站总数 | 354 |
| 建议清洗电站（2026-10-30） | 238 |
| 广东省电站 / 建议 | 156 / 130 |
| 佛山市电站 / 建议 | 15 / 12 |
| 样本站装机 | 503.86 kW |
| 样本站逆变器 / 组串 | 4 / 49 |
| 样本站历史行（2026-01-01～10-30） | 283 行 / 297 有记录天 |

### 10.3 相关文件

| 内容 | 路径 |
|---|---|
| 页面复刻实现 | [`src/views/oam/analysis/cleaning/index.vue`](../../src/views/oam/analysis/cleaning/index.vue) |
| 前端 API 封装 | [`src/api/oam/analysis/index.ts`](../../src/api/oam/analysis/index.ts) |
| 页面复刻说明 | [`docs/research/aofeine/pages/power-plant-cleaning-analysis.md`](../research/aofeine/pages/power-plant-cleaning-analysis.md) |
| 全量接口清单 | [`docs/api/inventory.md`](./inventory.md) |
| 路由-接口映射 | [`docs/api/route-api-map.md`](./route-api-map.md) |

### 10.4 复现说明

- 本文数值来自 2026-10-31 的只读抓取；生产数据每日变化，比例/条数会变，口径不变。
- 未调用 `updateSetting`，配置写入行为依据前端 chunk 与接口定义推断。
- 2025 年数据为空、7 天训练期、累计归零不稳定均基于单站样本，跨站使用前建议再抽 2–3 站验证。
