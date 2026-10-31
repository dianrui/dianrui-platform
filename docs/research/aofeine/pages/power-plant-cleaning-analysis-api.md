# 电站清洗分析（/Analysis/powerPlantCleaningAnalysis）接口 · 数据 · 维度分析

> 分析对象：`https://gfgj.aofeine.com/Analysis/powerPlantCleaningAnalysis`
> 采集时间：2026-10-31（真实登录态 token 直连源站 API，样本落盘在 `.tmp/clean/live-*.json`）
> 样本电站：`8cb20245-686d-482c-b9be-6a36204ce453`（广东佛山市，503.86 kWp）
> 相关实现：[power-plant-cleaning-analysis.md](./power-plant-cleaning-analysis.md)（页面结构与本地复刻）

---

## 1. 结论摘要

- 页面所有数据来自 **power-station（清洗计算）+ weather-ai（清洗建议报告）** 两个服务，**没有独立的"清洗分析汇总接口"**：地区树、建议清单、逐日明细分别由 3 个接口提供。
- 核心指标只有一条主链：**PR（achievementRate）→ 污染度 pollute = 1 − PR → 损失电量 lossEnergy → 损失电费 lossIncome（× 度电单价）→ 累计 → 清洗成本 / 挽回电费 / 投产比**。
- 历史数据是**逐日**的，保留期从 **2026-01-01** 起（2025 年区间查询 `total=0`），单站 10 个月约 283 行；累计字段是**自上次清洗起**的累计，清洗后重置。
- "是否建议清洗"不是前端算的，也不是单一阈值：由 `aofei-weather/ai/getRecommendationsGroup` 给出站点清单，`ai/getReport` 给出理由文本（天气窗口、PR 衰减、清洗间隔、经济性）。

---

## 2. 数据链路（页面加载顺序）

```
① getAreaSiteTree?endDate            → 省 / 市 / 电站 三级树 + 各节点 suggestCount
② getRecommendationsGroup?date        → {siteUuid: "建议清洗"} 清单（238 条）
③ page/area?regionName&date           → 建议列表（表格行，含 pollute / loss* / suggestCleaned）
④ getSetting?siteUuid[&month]         → 度电单价 priceEnergy、清洗单价 priceTotalClean
⑤ dayMppt/site/page?siteUuid&startDate&endDate → 逐日历史（曲线 + 表格页签的真实数据源）
⑥ dayMppt/pv/detail?siteUuid&startDate&endDate → 组串级污染度（按逆变器分组）
⑦ ai/getReport?siteUuid&date          → 单站清洗建议（结论 + 诊断正文 + 综合评述）
⑧ ai/getReport/region?province&city&date → 地区清洗建议（汇总 + 逐站清单）
⑨ download/excel?regionName&suggestOnly → 导出（实际是 CSV + BOM）
```

---

## 3. 接口清单

统一前缀 `https://gfgj.aofeine.com/api`；只有 `updateSetting` 是 `POST`，其余全是 `GET`（导出也是 GET 拿 blob）。

| # | 方法 | 路径 | 关键参数 | 返回 | 页面用途 |
|---|---|---|---|---|---|
| 1 | GET | `/aofei-power-station/powerStationPollute/getAreaSiteTree` | `endDate=yyyy-MM-dd` | 树节点数组 | 左侧地区树、节点徽标 |
| 2 | GET | `/aofei-weather/ai/getRecommendationsGroup` | `date` | `{siteUuid: "建议清洗"}` | 建议标记、提示条数量 |
| 3 | GET | `/aofei-power-station/powerStationPollute/count` | `regionName` / `keyword` / `date` | 汇总对象 | 汇总卡（**实测恒为 null**，见 §7） |
| 4 | GET | `/aofei-power-station/powerStationPollute/page/area` | `current`、`pageSize`、`regionName`、`date` | 分页行 | 建议清洗列表 |
| 5 | GET | `/aofei-power-station/powerStationPollute/page/site` | `current`、`pageSize`、`siteUuid`、`startTime`、`endTime` | 分页行 | 源站声明但**实测恒空**（已被 #6 取代） |
| 6 | GET | `/aofei-power-station/dayMppt/site/page` | `siteUuid`、`current`、`pageSize`、`startDate`、`endDate` | 分页行 | **曲线/表格主数据源** |
| 7 | GET | `/aofei-power-station/powerStationPollute/getSetting` | `siteUuid`、`month=yyyy-MM-dd` | 价格配置 | 配置条（度电单价/清洗成本） |
| 8 | POST | `/aofei-power-station/powerStationPollute/updateSetting` | body `{month, itemList:[{siteUuid,priceEnergy,priceTotalClean}]}` | - | 保存价格配置 |
| 9 | GET | `/aofei-power-station/powerStationPollute/page/site/string` | `siteUuid`、时间区间 | 按逆变器分组的组串污染度 | 组串页签（源站调用） |
| 10 | GET | `/aofei-power-station/dayMppt/pv/detail` | `siteUuid`、`startDate`、`endDate` | 组串明细（含 `cleanType`） | 组串页签（落地实现） |
| 11 | GET | `/aofei-power-station/powerStationPollute/download/excel` | `regionName`、`suggestOnly` | `blob`（CSV） | 导出 |
| 12 | GET | `/aofei-weather/ai/getReport` | `siteUuid`、`date` | 单站报告对象 | 「清洗建议」页签 |
| 13 | GET | `/aofei-weather/ai/getReport/region` | `province`、`city`（可省）、`date` | 地区报告对象 | 地区建议面板 |

> 源站页面 chunk（`p__Analysis__powerPlantCleaningAnalysis__index`）里实际声明的清洗接口是 `powerStationPollute/{getAreaSiteTree,page/area,page/site,count,getSetting,updateSetting,page/site/string,download/excel}` 共 8 个；`dayMppt/*` 与 `ai/*` 是同一页面在运行期发出的请求（已用 token 逐个验证）。

---

## 4. 数据结构

### 4.1 统一响应信封

```json
{ "code": 200, "success": true, "msg": "ok", "total": 297, "data": [ ... ] }
```

- 分页接口的 `total` 在**顶层**，`data` 直接是数组（不是 `{list,total}`）。
- 业务失败时 `code != 200`、`data: null`（例如缺参数返回 `code=-1`「参数有误」）。

### 4.2 地区树 `getAreaSiteTree`

三级：省 → 市 → 电站；节点字段一致。

```json
{
  "id": "3c52dcdf70c4455fa873b5b1351c390e",
  "parentuuid": "1188",
  "path": "0/12/1188/3c52dcdf70c4455fa873b5b1351c390e",
  "pathDesc": "安徽省-安庆市-安徽安庆市国建悦美光伏电站",
  "regionname": "安徽安庆市国建悦美光伏电站",
  "uuid": "3c52dcdf70c4455fa873b5b1351c390e",
  "children": null,
  "mustCount": 0,
  "suggestCount": 0
}
```

| 字段 | 说明 |
|---|---|
| `uuid` / `id` | 电站节点二者相同，即 `siteUuid` |
| `parentuuid` | 父节点 uuid，省节点为 `"0"` |
| `path` | `0/省/市/电站` 路径，用于判层级 |
| `pathDesc` | 全路径中文名（`-` 分隔） |
| `regionname` | 本级名称 |
| `children` | 子节点数组；**叶子为 `null`，部分节点是空格串**（`"    "`），需 `Array.isArray` + 去空格判断 |
| `mustCount` | 必须清洗数（样本恒为 0） |
| `suggestCount` | 建议清洗数（省/市节点有值） |

实测规模（`powerStationPollute/getAreaSiteTree`）：`data` 16 个顶级节点（省 + 「其他」），但信封 `total=19`（计数与实际节点数不一致）；子节点内联在 `children` 里。
另有等价接口 `dayMppt/getAreaSiteTree`（同样 `endDate`），返回同样的省-市-站结构，`msg` 才是 `{"mustCount":0,"suggestCount":48}`。

### 4.3 建议清洗清单 `getRecommendationsGroup`

不是信封结构，直接是 map，**value 固定为中文「建议清洗」**：

```json
{ "1729d6c14c204e8890f1bc06c1d11bf5": "建议清洗", "20f40a1a-ac41-4915-a562-8878d749850d": "建议清洗" }
```

- 键是 `siteUuid`（有的带连字符、有的是 32 位裸 hex，两种格式混用）。
- 样本 238 条；与树的 `suggestCount`（合计 48）**口径不同**，UI 以清单为准。

### 4.4 建议列表行 `page/area`

```json
{
  "id": "1420501",
  "siteUuid": "4514f84d-315c-4d85-808a-c05d107f91f4",
  "siteName": "广东中山市福溢家具五期光伏电站",
  "provincecitydistrict": "广东省-中山市-板芙镇",
  "countStartTime": "2026-05-31",
  "countEndTime": "2026-06-07",
  "health": 6.1784,
  "trend": 8517.9603,
  "pollute": 0.0,
  "lossEnergy": "0.00",
  "lossIncome": "0.00",
  "lossEnergyTotal": "0.00",
  "lossIncomeTotal": "0.00",
  "lastCleanTime": null,
  "dateCleaned": null,
  "currentMonthCleaned": null,
  "installcapacity": "1428.3900",
  "priceEnergy": "0.7567",
  "priceTotalClean": "3570.9750",
  "suggestCleaned": "false",
  "energyKwh": null
}
```

- **数值字段是字符串**（`"0.00"`、`"1428.3900"`），前端必须 `Number()`。
- `suggestCleaned` 是字符串 `"true"/"false"`，不是布尔。
- `health`（健康度评分）、`trend`（趋势值）只在列表口径出现，逐日口径没有。
- `countStartTime/countEndTime` 是该行的统计周期（这里是一周批次，不是单日）。
- 实测 **必须带 `regionName`**（省或市），只带 `date` 返回 `total=0`；`广东省` 一次返回 `total=148`。

### 4.5 逐日历史行 `dayMppt/site/page`（核心）

```json
{
  "id": "2060285242872582189",
  "tenantUuid": "901dcdc530764c528a8d0d1631c68d30",
  "siteUuid": "8cb20245-686d-482c-b9be-6a36204ce453",
  "date": "2026-01-01",
  "achievementRate": "0.7147",
  "lossEnergy": 339.27,
  "lossIncome": 208.35,
  "lossEnergyTotal": 339.27,
  "lossIncomeTotal": 208.35,
  "pollute": 0.2853,
  "lastCleanTime": "2025-05-30",
  "cleaned": false,
  "currentMonthCleaned": false,
  "installcapacity": "503.86000000",
  "priceEnergy": "0.6141",
  "priceTotalClean": "1259.6500",
  "energyKwh": "849.90"
}
```

| 字段 | 类型 | 含义 |
|---|---|---|
| `date` | string | 统计日（`yyyy-MM-dd`），逐日一行 |
| `achievementRate` | string | 当日 PR / 达成率（实际 ÷ 理论） |
| `pollute` | number | 污染度，**= 1 − achievementRate**（283/283 行验证通过） |
| `lossEnergy` | number | 当日损失发电量 kWh |
| `lossIncome` | number | 当日损失电费 元，**= lossEnergy × priceEnergy**（283/283 验证） |
| `lossEnergyTotal` / `lossIncomeTotal` | number | **自上次清洗起**的累计损失：清洗日附近会重置（2026-02-09 由 20449.62 归零为 328.37）；07-05 清洗当天未立即归零，次日继续累加 |
| `energyKwh` | string | 当日发电量 kWh |
| `installcapacity` | string | 装机容量 kW（逐行重复，不是每天变化） |
| `priceEnergy` | string | 度电单价 元/kWh（按 `month` 取配置，逐行重复） |
| `priceTotalClean` | string | 清洗单价（原值，计算时按 `/1000` 折算到元/kW） |
| `cleaned` | boolean | 当日是否有清洗动作（整段历史仅 2 天为 true） |
| `currentMonthCleaned` | boolean | 当月是否已清洗 |
| `lastCleanTime` | string | 该日对应的"上次清洗日"，随清洗日期分段变化 |

### 4.6 价格配置 `getSetting` / `updateSetting`

```json
{
  "siteUuid": "8cb20245-686d-482c-b9be-6a36204ce453",
  "month": "2026-10-01",
  "priceEnergy": 0.6141,
  "priceTotalClean": 1259.6500,
  "lossEnergy": null,
  "lossIncomeTotal": null,
  "lossEnergyTotal": null,
  "installCapacity": 503.86000000
}
```

- `month` 是 `java.time.LocalDate`，**必须 `yyyy-MM-dd`**，只传 `yyyy-MM` 会判「参数有误」。
- 按月一条记录（样本 2026-05 ~ 2026-10 各一条），可回溯历史电价。
- `updateSetting` body：`{ "month": "2026-10-01", "itemList": [{ "siteUuid", "priceEnergy", "priceTotalClean" }] }`，支持批量。

### 4.7 组串污染度

**按逆变器分组（`dayMppt/pv/detail`）**：

```json
[
  {
    "sn": "AL_X3F110L4278006",
    "name": "1号逆变器",
    "itemList": [
      {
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
```

- 分组键是逆变器 `sn`，组内按污染度降序；样本 4 台逆变器 / 49 个组串。
- `cleanType`：`SUGGEST_CLEAN`（建议清洗）/ `WITHOUT_CLEAN`（无需清洗），`cleanTypeDesc` 为中文。
- `pollute` 与 `achievementRate` 同样是 1 − PR 关系；组串级没有 `lossEnergy`。

**`page/site/string`（源站组串页签）** 结构更简，只有 `{name, sn, itemList:[{pvIndex, pollute, stringPolluteLevel, stringHealthScore, id}]}`。

### 4.8 单站 AI 报告 `ai/getReport`

```json
{
  "date": "2026-10-28",
  "conclusion": {
    "cleanDesc": "建议清洗",
    "remark": "近两年仅1次清洗，距今约115天……建议频次约3-4次/年",
    "cleanDateStart": "2026-10-30",
    "cleanDateEnd": "2026-11-07",
    "cost": 3000.0,
    "energy": 29900.0,
    "serviceHours": 3.956125,
    "cleanEnergy": 33200.0,
    "cleanServiceHours": 4.392755,
    "profitEnergy": 3300.0,
    "bill": 11750.7,
    "cleanBill": 13047.6,
    "profitBill": 1296.9,
    "roi": 0.43
  },
  "generalDiagnosticOutline": "【清洗窗口】……【未来天气诊断】……【电站清洗建议】……",
  "diagnosisDetails": "电站质量诊断 / 电站污染诊断 / 未来天气诊断 / 电站清洗预测 / 总体评价（长文本，约 2.9k 字）",
  "review": "一句话总评",
  "response": { }
}
```

### 4.9 地区 AI 报告 `ai/getReport/region`

```json
{
  "province": "广东省",
  "city": "佛山市",
  "date": "2026-10-28",
  "capacity": 10587.09,
  "energy": 580107.88,
  "cleanEnergy": 644330.56,
  "serviceHours": 3.6529,
  "cleanServiceHours": 4.0573,
  "profitEnergy": 64222.68,
  "cost": 49085.38,
  "bill": 351398.9,
  "cleanBill": 388578.78,
  "profitBill": 37179.88,
  "roi": 0.76,
  "generalDiagnosticOutline": "【清洗窗口】……【地区清洗建议】……",
  "items": [ { "siteId": 236720455413676072, "siteName": "…", "capacity": 473.0, "cleanDesc": "建议清洗", "cleanDateStart": "2026-10-29", "cleanDateEnd": "2026-11-02", "cost": 3000.0, "energy": 22850.0, "serviceHours": 3.2206, "cleanEnergy": 25900.0, "cleanServiceHours": 3.6505, "profitEnergy": 3050.0, "bill": 17189.0, "cleanBill": 19485.0, "profitBill": 2296.0, "roi": 0.77 } ]
}
```

- `items` 里的 `siteId` 是**数字**（不是 uuid），与树/列表的 `siteUuid` 不能直接 join。
- `cleanDesc` 有「建议清洗 / 暂缓清洗 / 紧急清洗」等取值（出现在正文与 items 中）。

---

## 5. 历史数据口径

| 项 | 结论 |
|---|---|
| 粒度 | 电站 × 日（一行一天），另有 7 天批次口径（`page/area` 的 `countStartTime/countEndTime`） |
| 区间参数 | `startDate` / `endDate`（`yyyy-MM-dd`，闭区间） |
| 保留期 | 实测 **2026-01-01 起**；查 2025-06 ~ 2025-12 返回空数组，即便电站 2025-05 已并网 |
| 单站体量 | 2026-01-01 ~ 2026-10-30 共 303 天，返回 **283 行**，`total=297`，缺 20 天 |
| 缺失形态 | 连续多天整段缺失（例：02-10~02-16、07-06~07-12），恰好都在**清洗日之后**，怀疑清洗停机或采集中断 |
| 累计字段 | `lossEnergyTotal` / `lossIncomeTotal` 是**自上次清洗起**的累计，清洗后重置（2026-02-09 从 20449.62 → 328.37）；且因缺失日期的损失也计入累计，**按行求和 ≠ 累计值**（02-09~07-05 行求和 31642.51，实际累计 33456.93） |
| 清洗标记 | `cleaned` 只在真正有清洗动作的当天为 `true`（样本 2 天：2026-02-09、2026-07-05）；`lastCleanTime` 随日期分段（2025-05-30 → 2026-02-09 → 2026-07-05） |
| 分页 | `current` / `pageSize` **必填**，缺省返回 `code=-1`；`pageSize=9999` 可一次拉全量 |

样本电站（503.86 kWp，广东佛山）实测汇总：

- 累计损失（自 2026-07-05 上次清洗起）：**65,177.74 kWh / 40,025.61 元**（截至 2026-10-30）
- 区间发电量合计：469,766.2 kWh
- 污染度：均值 0.1476，最低 0，最高 **0.8566**（2026-01-29，PR 仅 0.1434，属于异常低值）
- 度电单价 0.6141 元/kWh，清洗单价 1259.65（折算 1.26 元/kW）

---

## 6. 分析维度

### 6.1 指标体系

| 维度 | 指标 | 字段 | 口径 / 公式 |
|---|---|---|---|
| 污染 | 污染度 | `pollute` | `1 − achievementRate`（验证 283/283 行） |
| 电性能 | PR / 达成率 | `achievementRate` | 当日实际 ÷ 理论发电 |
| 电量 | 当日损失发电量 | `lossEnergy` | kWh |
| 电量 | 累计损失发电量 | `lossEnergyTotal` | 自上次清洗起累计，清洗后重置 |
| 电量 | 当日发电量 | `energyKwh` | kWh |
| 经济 | 度电单价 | `priceEnergy` | 元/kWh，按月配置（可回溯历史电价） |
| 经济 | 当日损失电费 | `lossIncome` | `lossEnergy × priceEnergy`（验证 283/283 行） |
| 经济 | 累计损失电费 | `lossIncomeTotal` | 自上次清洗起累计，清洗后重置 |
| 经济 | 清洗单价 | `priceTotalClean` | 原值 /1000 ≈ 元/kW |
| 经济 | 清洗成本 | `cost` | `installcapacity × priceTotalClean / 1000`，不足 3000 元按起步价 3000 计（样本中 473 kW 站、8cb20245 均为 3000，口径推自样本） |
| 效益 | 预计挽回发电量 | `profitEnergy` | `cleanEnergy − energy`（15 天窗口） |
| 效益 | 预计挽回电费 | `profitBill` | `cleanBill − bill` |
| 效益 | 投产比 | `roi` | `profitBill / cost`（验证：37179.88 / 49085.38 = 0.757 → 0.76） |
| 时间 | 清洗间隔 | `lastCleanTime`、`date` | 当前日距上次清洗天数（报告里写成"距今约 115 天"） |
| 空间 | 省 / 市 / 站 | `provincecitydistrict`、树 `path` | 三级下钻，地区级可聚合 |
| 组串 | 单串污染度 | `pollute`、`cleanType` | 逆变器 → PV 串，定位局部积尘/遮挡 |
| 气象 | 清洗窗口 | `generalDiagnosticOutline` | 未来 15 天天气、辐射、降水、气温 |
| 设备质量 | 满发小时 / 消纳率 / 消纳电价 | 报告正文 | 年满发 1111.79h、消纳率 36.43%、消纳电价 0.49 元/kWh 等，用于排除"设备问题"误判 |

### 6.2 统计窗口：15 天

报告里的 `serviceHours`（等效利用小时）恒等于：

```
serviceHours = energy / (capacity × 15)
```

验证：580107.88 / (10587.09 × 15) = 3.6529 ✓；单站 33200 / (503.86 × 15) = 4.3927，与 `cleanServiceHours` 4.392755 一致。

即 **AI 报告的一切电量/电费/成本比较都是"未来 15 天"口径**，不是月或年，前端展示时必须带这个前提。

### 6.3 建议清洗的判定链路

1. 后端按站计算逐日 PR 与污染度，按清洗间隔、污染程度、经济性打标；
2. `getRecommendationsGroup` 输出"建议清洗"站点集合（238 站）；
3. `ai/getReport` / `getReport/region` 生成结论与理由（天气窗口、PR 损失区间、投产比、是否紧急）；
4. 前端只做展示与筛选，不再二次判定。

结论字段体现的判定逻辑（来自真实报告文本）：

- 经济性：`roi < 1` 仍可能建议清洗（如 0.43），理由转为"减少热斑风险 / 设备保护"；
- 间隔：超过 90 天视为具备清洗需求（样本 115 天）；
- 窗口：优先"连续晴好、无降水"的 3~7 天；
- 分级：`紧急清洗`（投产比 > 1 且 PR 损失 > 10%）/ `常规清洗` / `暂缓清洗`（投产比约 0.24、成本触起步价、增量电费不足）。

---

## 7. 已知坑与限制

1. **`count` 接口恒返回 `data:null`**：带 `regionName` / `keyword` / `siteUuid` / 空参四组均验证为 null。源站页面虽声明了该接口，汇总卡实际需由 `page/area` 结果本地聚合兜底。
2. **`powerStationPollute/page/site` 恒返回空数组**：`siteUuid` + `startTime/endTime`、`month` 三种参数组合均为 `total=0`，页面实际改用 `dayMppt/site/page`。
3. **`month` 必须是 `yyyy-MM-dd`**：传 `yyyy-MM` 会 `code=-1`「参数有误」。
4. **`dayMppt/site/page` 的 `current`/`pageSize` 必填**，缺省直接报错；`pageSize` 上限未验证，`9999` 可用。
5. **`total` ≠ 实际行数**：297 vs 283，差值是缺失日期，翻页逻辑不能拿 `total` 当行数。
6. **树的 `children` 脏数据**：叶子为 `null`，部分节点为空格串；`children.Count` 在 PowerShell 下会把空格串当字符数，前端要判数组。
7. **`suggestCount` 与建议清单不一致**：树合计 48，清单 238，树徽标只作趋势参考。
8. **数值多为字符串**：`page/area` 的 `lossEnergy`、`installcapacity` 等是字符串；`dayMppt/site/page` 的 `achievementRate`、`energyKwh` 也是字符串，只有 `pollute`/`loss*` 是 number。
9. **导出是伪 Excel**：`download/excel` 返回 CSV 文本（UTF-8 BOM），Content-Type 却是 xls。
10. **账号平台限制**：`13723611072` 登录 `platform=charging`，直接访问该 OAM 路由 403；但带 token 调 `/api/aofei-power-station/...` 与 `/api/aofei-weather/...` 只读可用，写接口（`updateSetting`）未验证。
11. **地区报告聚合差异**：佛山市 `cost=49085.38`，而 `items` 合计 `40085.38`，差 9000（恰为 3 个起步价），聚合口径与明细不完全一致，展示时建议以 `items` 求和为准。

---

## 8. 复现命令

```powershell
$TOKEN = '<登录后 authorization 头里的 token>'
$H = @('-H', "authorization: $TOKEN", '-H', 'Accept: application/json',
       '-H', 'Origin: https://gfgj.aofeine.com',
       '-H', 'Referer: https://gfgj.aofeine.com/Analysis/powerPlantCleaningAnalysis')
$API = 'https://gfgj.aofeine.com/api'
$SITE = '8cb20245-686d-482c-b9be-6a36204ce453'

curl.exe -4 -sS -m 60 @H "$API/aofei-power-station/dayMppt/getAreaSiteTree?endDate=2026-10-30"
curl.exe -4 -sS -m 60 @H "$API/aofei-weather/ai/getRecommendationsGroup?date=2026-10-30"
curl.exe -4 -sS -m 60 @H "$API/aofei-power-station/powerStationPollute/page/area?current=1&pageSize=50&regionName=%E5%B9%BF%E4%B8%9C%E7%9C%81&date=2026-10-30"
curl.exe -4 -sS -m 90 @H "$API/aofei-power-station/dayMppt/site/page?siteUuid=$SITE&current=1&pageSize=9999&startDate=2025-05-01&endDate=2026-10-30"
curl.exe -4 -sS -m 60 @H "$API/aofei-power-station/powerStationPollute/getSetting?siteUuid=$SITE&month=2026-10-01"
curl.exe -4 -sS -m 90 @H "$API/aofei-power-station/dayMppt/pv/detail?siteUuid=$SITE&startDate=2026-10-30&endDate=2026-10-30"
curl.exe -4 -sS -m 90 @H "$API/aofei-weather/ai/getReport?siteUuid=$SITE&date=2026-10-30"
curl.exe -4 -sS -m 90 @H "$API/aofei-weather/ai/getReport/region?province=%E5%B9%BF%E4%B8%9C%E7%9C%81&city=%E4%BD%9B%E5%B1%B1%E5%B8%82&date=2026-10-30"
```

## 9. 样本文件索引（`.tmp/clean/`）

| 文件 | 内容 |
|---|---|
| `live-tree.json` | 地区树（`dayMppt/getAreaSiteTree`），16 省 / 86 市 / 354 站 |
| `live-recommend.json` | 建议清洗清单，238 条 |
| `live-daily-all.json` | 单站全量逐日历史，283 行（`total=297`） |
| `live-daily-long.json` | 单站近半年逐日历史 |
| `live-daily-2025.json` | 2025 年区间，`total=0` 空结果（验证保留期） |
| `live-pv.json` | 组串污染度，4 台逆变器 / 49 串 |
| `live-report.json` | 单站 AI 报告（含 2.9k 字诊断正文） |
| `live-region-report.json` | 佛山市地区报告，12 站 |
| `live-region-gd.json` | 广东省地区报告，130 站 |
| `live-setting.json` / `live-setting-2026-*.json` | 价格配置（当前 + 6 个月历史） |
| `verify-*.json` | 本次复核 `count` / `page/area` 的响应 |

> 以上文件为抓包样本，均含真实业务数据，**仅用于分析，不入库、不提交**（`.tmp/` 已在忽略列表）。
