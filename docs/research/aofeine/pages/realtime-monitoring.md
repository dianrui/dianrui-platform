# 实时监测（/PowerStation/RealTimeMonitoring）复刻记录

## 源信息

- 源站页面：<https://gfgj.aofeine.com/PowerStation/RealTimeMonitoring>
- 页面标题：`实时监测`（营账平台同源页面，运维平台菜单同名）
- 登录态：Playwright 直连源站，账号/token 只用于抓取，未写入代码与文档
- 采集时间：2026-10-28
- 源站证据：
  - 计量表实时：![源站计量表实时](shots/source-gauge-1600.png)
  - 计量表历史：![源站计量表历史](shots/source-gauge-history-1600.png)
  - 逆变器实时：![源站逆变器实时](shots/source-inverter-1600.png)
  - 移动端（源站未适配，右侧内容被裁切）：![源站移动端](shots/source-mobile-390.png)
- 源站接口（抓包确认）：
  - `GET /api/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree?areaLevel=2&query=`：省 → 市 → 电站 三级树，`query` 支持按电站名过滤。
  - `GET /api/aofei-power-station/PowerStation/power_station/getSiteTreeDeviceList?siteUuid=`：电站下的设备类型分组（计量表 / 逆变器 / 气象站），分组带 `deviceCount / normalDeviceCount / alarmDeviceCount / offlineDeviceCount`。
  - `GET /api/aofei-online-monitor/app/power_device/getDeviceBySn/{sn}`：设备头部信息（`name / sn / model / value / effective / alarmstate`）。
  - `GET /api/aofei-online-monitor/app/power_device/getRealTimeGaugeTable?devSN=`：计量表实时电量，`energy` 内为 `lm 前缀（上月） / 无前缀（当前） × Plus/Minus × topPh/peakPh/flatPh/valleyPh/ph`。
  - `POST /api/aofei-online-monitor/app/power_device/getHistoryGaugeTable`，body `{sn,startTime,endTime,deviceParameterEnum}`；逆变器为 `getHistoryDev`。
  - `GET /api/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice/getRealTimeStatus/{sn}`。

## 布局（桌面 1600×1000）

整体为「页面留白 16px 8px 16px 16px → 左侧固定 330px 设备树 + 右侧内容」。

1. **左侧「选择设备」卡（330px）**
   - 白底、`border-radius: 8px`、`padding: 24px`、`box-shadow: 0 4px 8px rgb(0 0 0 / 10%)`。
   - 头部：`选择设备`（18px / 600）+ 右侧蓝色 reload 图标按钮。
   - 搜索框：高 32px、圆角 6px、占位符「请输入电站名称或设备SN」、右侧放大镜；输入即请求 `getPowerStationDeviceTree?query=`（源站按输入节流请求，本页 300ms 防抖）。
   - 树：`show-line`，行高 24px、行距 4px、字号 14px；节点层级为 省 → 市 → 电站 → 设备类型（计量表 / 逆变器）→ 设备；选中设备浅蓝底 `#e6f4ff`；点击电站 / 类型节点即展开或收起；电站节点首次展开时才请求 `getSiteTreeDeviceList`。
2. **右侧设备信息卡**
   - 白底、`border-radius: 6px`、`padding: 16px`，无阴影。
   - 标题：设备名（18px / 600）+ 状态 Tag（正常 / 告警 / 离线）。
   - `Descriptions`：设备SN、设备型号；逆变器额外展示「额定输出功率（数值 + W）」与「当日有效利用时长」。
3. **右侧监控卡**
   - 白底、`border-radius: 6px`、`margin-top: 16px`、`box-shadow: 0 4px 8px rgb(0 0 0 / 10%)`。
   - 页签：`实时数据` / `历史监控`（仅计量表、逆变器有历史页签），字号 14px，蓝色下划线。
   - 内容区内边距左右各 16px，底部 16px。

## 实时数据

### 计量表（4 张电量卡）

- 右上角「抄表时间：YYYY-MM-DD HH:mm:ss」（16px / 600，右对齐，padding 10px，下边距 8px）。
- 卡片容器：`background: #f5f5f5`、`border-radius: 10px`、`padding: 15px`、`gap: 16px`，四张卡等宽（1600 下约 226px）。
- 单卡：白底、`border: 1px solid rgb(5 5 5 / 6%)`、`border-radius: 6px`；卡头 `padding: 16px 24px 15px`、标题 16px / 500、下边框 `#f1f1f1`；卡身 `padding: 16px`。
- 卡片标题与字段：

| 卡片 | 字段（从上到下） | 取值 |
| --- | --- | --- |
| 上月正向 | 尖 / 峰 / 平 / 谷 / 有功总电量 | `lmTopPhPlus / lmPeakPhPlus / lmFlatPhPlus / lmValleyPhPlus / lmPhPlus` |
| 上月反向 | 同上 | `lm*PhMinus` |
| 当前正向 | 同上 | `topPhPlus / peakPhPlus / flatPhPlus / valleyPhPlus / phPlus` |
| 当前反向 | 同上 | `*PhMinus` |

- 行：`display: flex; justify-content: space-between; padding: 12px 0`，左标签 14px，右侧数值 16px + 单位 `kWh`（12px、`#999`，与数值间距 5px）；最后一行「有功总电量」数值 20px、加粗。

### 逆变器

- 概要行（左对齐、间距约 64px）：`转换效率：x%`、`机身温度：x°C`、`设备状态：xxx`。
- 三栏（`grid`：左表 / 中示意 / 右表）：
  - 直流表：表头 `直流 / 电压 / 电流`（浅蓝 `#d7e8ff`、居中、600），20 行 `PV1`～`PV20`，首列蓝色 `#1677ff`，数值 `#595959`。
  - 中间：`DC_AC.gif`（240×64）+ 7 项统计（直流总功率 W、总有功功率 W、总无功功率 kvar、输出功率因数、电网频率 Hz、累计发电量 kWh、当日发电量 kWh），标签灰色、数值右对齐。
  - 交流表：表头 `交流 / 电压 / 电流`，6 行：`AB / BC / CA`（仅电压，电流显示 `-`）、`A / B / C`（电压 + 电流）。

## 历史监控

- 指标页签（横向可滚动，超出后显示 `...`）：计量表 18 项、逆变器 13 项，文案与顺序对齐源站 chunk 语言包：

  - 计量表：上1月反向有功尖电量、上1月反向有功谷电量、上1月反向有功平电量、上1月反向有功峰电量、上1月正向有功尖电量、上1月正向有功谷电量、上1月正向有功平电量、上1月正向有功峰电量、反向总有功电能、正向总有功电能、当前正向有功峰电量、当前反向有功峰电量、当前正向有功平电量、当前反向有功平电量、当前正向有功谷电量、当前反向有功谷电量、当前正向有功尖峰电量、当前反向有功尖峰电量。
  - 逆变器：发电量、直流电压、直流电流、直流总功率、交流电压、交流电流、输出有功功率、交流侧无功功率、功率因数、频率、转换效率、温度、设备状态。

- 工具栏：日期区间（默认最近 24 小时，显示 `YYYY-MM-DD`）+「查 询」；右侧 4 个图标：导出、刷新、密度、列设置。
  - 密度：宽松 / 中等 / 紧凑，切换表格行高。
  - 列设置：`列展示` + `重置`，可分别隐藏时间列与数值列。
  - 导出：下载 `导出YYYY-MM-DD.xls`（HTML 表格，Excel 可直接打开）。
- 表格：`时间` + 指标列；多曲线指标（如「直流电压」）是**一条曲线一列**（`直流电压1 … 直流电压30`），按时间合并成行；单/双曲线指标（发电量）列为 `时间 / 累计发电量 / 当日发电量`。表头浅蓝 `#d7e8ff`、居中、600；时间列居中、数值列左对齐；分页 10 / 20 / 50 / 100 条每页，`第 x-y 条/总共 n 条`。
- 曲线：Ant Design Charts（G2Plot）Line，画布 948×400，图例在左上，底部 slider 滑块，y 轴自适应；容器为 `padding:16px; border:1px solid #f0f0f0; border-radius:8px`。
- **接口返回结构**（`getHistoryDev` / `getHistoryGaugeTable`）：

  ```json
  [{ "category": "直流电压1", "echartVOList": [{ "data": 0, "time": "2026-10-29 02:00:36" }] }]
  ```

  即按 `category` 分组的**多曲线数组**，不是扁平的 `{ time, value }` 列表。

## 本地实现

- 路由：`/PowerStation/RealTimeMonitoring` → `#/views/oam/powerstation/monitor/index.vue`（运维平台路由，未改动路由表）。
- 文件：
  - `src/views/oam/powerstation/monitor/index.vue`：页面骨架、左侧设备树（懒加载 + 搜索 + 刷新 + 展开路径恢复）、设备信息卡、实时/历史页签。
  - `modules/gauge-realtime.vue`：计量表 4 张电量卡与抄表时间。
  - `modules/inverter-realtime.vue`：逆变器概要、直流/交流表、DC/AC 示意与 7 项统计。
  - `modules/history.vue`：指标页签、日期查询、导出/刷新/密度/列设置、表格分页、ECharts 曲线。
  - `modules/constants.ts`：18 / 13 项指标定义、密度、状态 Tag。
- 接口层：`src/api/oam/powerstation/monitor.ts` 提供 `getPowerStationDeviceTree`、`getSiteTreeDeviceList`、`getMonitorDeviceBySn`（设备头部型号/额定功率/有效利用时长）、`getRealTimeDev`、`getHistoryDev` / `getHistoryGaugeTable`；历史接口的返回类型为 `MonitorApi.HistorySeries[]`。
- 账号/环境：`.env.development` 中 `VITE_NITRO_MOCK=false`，页面直连运维平台后端（`https://gfgj.aofeine.com`，经 Vite `/oam` 代理），不再使用 mock 数据。
- 资产：`/sites/aofeine/assets/device-monitor/DC_AC.gif`（源站 `static/DC_AC.186db78f.gif`，240×64，字节一致）。
- 复用：`@vben/common-ui` 的 `Page`、`@vben/plugins/echarts` 的 `EchartsUI/useEcharts`、`@vben/icons` 的 lucide 图标、Ant Design Vue 的 Tree / Descriptions / Tabs / Table / Dropdown / Popover 等；未修改共享组件或主题。

## 交互

- **展开电站**：点击电站或设备类型节点展开/收起；电站首次展开请求设备分组，缓存后再次展开不再请求。
- **选择设备**：点击设备叶子节点 → 右侧设备信息与实时数据联动，页签回到「实时数据」（同一设备重复点击不重置页签）。
- **搜索**：输入电站名 / 市名 / 省名，300ms 防抖后按 `query` 重新请求树并自动展开省、市层级；清空后恢复全量树。
- **刷新**：清空设备分组缓存，重新拉取树，并恢复当前设备与其展开路径。
- **实时刷新**：实时数据每 5 分钟重新拉取一次（与原站轮询一致）。
- **历史监控**：切换指标立即按当前设备与区间查询；「查 询」以所选日期的 `00:00:00 ~ 23:59:59` 重新查询；刷新图标重查；导出下载 xls；密度与列设置即时生效；分页/每页条数可用。

## 响应式

- 1600×1000：左栏 330px + 右栏自适应；四张电量卡一行；逆变器三栏并排；无横向溢出。
- 1024×800：左栏收窄到 280px，设备信息 `Descriptions` 两列，工具栏图标换行后仍右对齐；页面无横向溢出。
- 1920×1080：四张电量卡等宽铺满，历史表格时间列 45%、指标列 55%。
- 390×844：上下堆叠（设备树卡 320px 高，可滚动）→ 设备信息单列 → 监控卡；表格行内信息不截断；`documentElement.scrollWidth = 390`，无页面级横向溢出。

> 源站在 390 宽度下并不响应式：设备树卡固定 330px，右侧内容被裁切到视口外。本页按 Vben 版式改为堆叠布局，桌面端保持与源站一致的尺寸与层级。

## 与旧实现的差异

改造前的 `monitor/index.vue` 是「电站下拉 + 设备下拉 + 逆变器自绘 SVG + 指标卡」的示例页，与源站差异较大。本次改造：

- 用**省 / 市 / 电站 / 设备类型 / 设备**五级设备树替换电站下拉，支持搜索、懒加载、点击节点展开、恢复展开路径。
- 计量表实时数据由「表格」改为源站的**四张电量卡**（上月正向/反向、当前正向/反向 × 尖峰平谷 + 有功总电量），并补上抄表时间。
- 逆变器实时数据改为源站的**直流表 + DC/AC 示意 + 交流表**布局，补齐 20 路 PV 与 AB/BC/CA 行。
- 历史监控由「下拉选择指标 + 单曲线」改为源站的**指标页签 + 日期查询 + 导出/刷新/密度/列设置 + 表格分页 + 曲线**；计量表指标由 12 项补齐到 18 项。
- 设备信息改为源站的 `Descriptions` 头部（设备SN / 设备型号 / 额定输出功率 / 当日有效利用时长），状态用 Tag。
- 数据从「客户端按电站列表拼树」改为**服务端接口 + mock**（`getPowerStationDeviceTree` / `getSiteTreeDeviceList`），与源站接口契约一致。

## 仍存在的 gap

1. **设备类型**：源站树中还存在「气象站」，本页只处理计量表与逆变器（其余类型不展示，避免出现未验证的界面）。
2. **导出格式**：源站导出 `.xls` 由前端把表格 DOM 转成 HTML 表格；本页同样在前端生成同名 `.xls`，字段与表格一致（多曲线指标导出全部曲线列）。
3. **历史曲线实现**：源站用 Ant Design Charts（G2Plot）Line + slider；本页用 ECharts 折线 + dataZoom 滑块还原，配色取 G2Plot 默认色板（`#5B8FF9` / `#5AD8A6` …），图例、坐标轴文案与高度一致，栅格/间距无法逐像素比对。
4. **多曲线列宽**：源站 30 条曲线时把列挤到 30px，表头文字竖排；本页改为固定列宽 + 横向滚动，保证表头可读（有意偏离源站）。
5. **移动端**：源站未做响应式，本页做了堆叠适配（见上）。

## 修复记录（2026-10-30）

针对「运维平台 / 实时监测」页的回归问题，对照源站 chunk（`p__PowerStation__RealTimeMonitoring__index.*.async.js`）与真实接口响应逐项修复：

1. **设备型号不显示（`-`）**
   - 原因：设备树叶子节点（`getSiteTreeDeviceList`）只返回 `sn / regionname / typeName / alarmState`，没有 `model / value / effective`；卡片直接读叶子字段，所以型号恒为 `-`、额定功率恒为 `0W`。
   - 修复：选中设备时按 `sn` 请求 `getDeviceBySn`，用返回的 `model / value / effective / alarmstate` 渲染头部；额定输出功率按原站拼成 `value + "W"`。切换设备时同步刷新，失败时回落 `-`。
   - 状态 Tag 同步原站规则：`Offline` → 离线（红），其余 → 正常（绿）。

2. **逆变器实时数据字段错位**
   - 直流 20 路：`dcVoltage["1"…"20"]` → `dcVoltage.u1…u20`、`dcCurrent.i1…i20`（并对 `pvNU / pvNI` 做兜底）。
   - 转换效率：顶层 `tf` → `transFactor.tf`（保留顶层兜底）。
   - 总有功功率：原站直接用 `power.p`，不再 ×1000。
   - 0 值不追加单位（原站 `u ? 'V' : ''`），避免出现 `0V / 0A`。
   - 布局改为原站结构：`Descriptions(column=4)` 概要行 + 300px 直流表 / 240px DC-AC 示意 / 300px 交流表（`space-around`，窄屏收窄、≤1100px 堆叠）。

3. **历史监控没有数据**
   - 原因：接口返回 `[{ category, echartVOList: [{ data, time }] }]` 多曲线结构，旧代码按 `[{ time, value }]` 使用，`time`/`value` 都是 `undefined`，表格空白、曲线无点。
   - 修复：接口类型改为 `HistorySeries[]`；按 `category` 生成表格列（`时间` + 每条曲线一列），按 `time` 合并行；曲线按 `category` 生成多条 series，图例/滑块/400px 高度对齐源站。
   - 同步修正共用该接口的「设备监测」历史页（用 `flattenHistorySeries` 拍平为单曲线）。

4. **背景卡片统一（表格 + 图表 / 实时数据）**
   - 需求：总表与逆变器的历史监控里，表格和图表要用同一个背景卡片；实时数据也要用同一个背景卡片。
   - 实现：抽出与计量表实时数据一致的「灰底卡片」（`#f5f5f5`、`border-radius: 10px`、`padding: 15px`、内部 `gap: 16px`）：
     - 实时数据（逆变器）：直流表 / DC-AC 示意 / 交流表三张白色卡片放在同一张灰底卡片上（`.inverter-bg`）。
     - 历史监控：表格（白色卡片）与曲线（白色卡片）放在同一张灰底卡片上（`.history-bg`），两者间距 16px。
     - 计量表实时数据的四张电量卡本就使用该灰底卡片，因此两个设备类型、两个页签视觉完全一致。
   - 内部白色卡片统一为 `background:#fff; border:1px solid rgb(5 5 5 / 6%); border-radius:6px`，与计量表卡片一致。

## 验证

- `pnpm typecheck`：本次改动文件（`src/api/oam/powerstation/monitor.ts`、`src/views/oam/powerstation/monitor/**`、`src/views/oam/powerstation/device-monitor/modules/history.vue`）无错误。
- `pnpm build`：通过。
- Playwright（本地 `http://127.0.0.1:5666`，运维平台，1600×1000 / 1280×900 / 390×844，真实后端）实测：
  - 首屏进入「安徽安庆市国建悦美光伏电站 → AF01001410（计量表）」：型号 `移轩红外抄表`、SN 正确。
  - 展开「逆变器 → 1号逆变器」：型号 `AF华为协议API`、额定 `100000W`、有效利用时长 `2.19`；概要 `转换效率 0% / 机身温度 30°C / 设备状态 40960`；20 路 PV、AB/BC/CA、7 项统计与源站一致。
  - 历史监控：发电量 → `时间 / 累计发电量 / 当日发电量`，行数 300+ 且有值；直流电压 → `时间 + 直流电压1…30`，横向滚动、表头可读，曲线 30 条且白天 600~700V；设备状态/温度等单曲线指标正常。
  - 列设置隐藏时间列、重置、密度、导出 `导出YYYY-MM-DD.xls`、分页（10/20/50/100）均可用；「更多」下拉可切到溢出的指标。
  - 1280 / 390：无页面级横向溢出，逆变器三栏收窄（1280）或堆叠（390），设备信息 2 / 1 列。
  - 全流程无 console error、无 pageerror。
