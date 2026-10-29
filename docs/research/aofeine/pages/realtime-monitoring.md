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
- 表格：`时间` + 指标列；发电量指标为三列 `时间 / 累计发电量 / 当日发电量`。表头浅蓝 `#d7e8ff`、居中、600；数据行居中；分页 10 / 20 / 50 / 100 条每页，`第 x-y 条/总共 n 条`。
- 曲线：ECharts 折线，高 440px，图例在左上（累计发电量蓝、当日发电量绿），底部 dataZoom 滑块（细灰条，可拖拽），y 轴自适应。

## 本地实现

- 路由：`/PowerStation/RealTimeMonitoring` → `#/views/oam/powerstation/monitor/index.vue`（运维平台路由，未改动路由表）。
- 文件：
  - `src/views/oam/powerstation/monitor/index.vue`：页面骨架、左侧设备树（懒加载 + 搜索 + 刷新 + 展开路径恢复）、设备信息卡、实时/历史页签。
  - `modules/gauge-realtime.vue`：计量表 4 张电量卡与抄表时间。
  - `modules/inverter-realtime.vue`：逆变器概要、直流/交流表、DC/AC 示意与 7 项统计。
  - `modules/history.vue`：指标页签、日期查询、导出/刷新/密度/列设置、表格分页、ECharts 曲线。
  - `modules/constants.ts`：18 / 13 项指标定义、密度、状态 Tag。
- 接口层：`src/api/oam/powerstation/monitor.ts` 新增 `getPowerStationDeviceTree`、`getSiteTreeDeviceList`，历史数据复用已有的 `getHistoryDev` / `getHistoryGaugeTable`。
- Mock：新增 `apps/backend-mock/utils/aofei-realtime-store.ts` 与
  `api/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree.get.ts`、
  `.../getSiteTreeDeviceList.get.ts`；数据接本项目电站（`aofeiStations`）与监测设备（`aofeiMonitorDevices`），并为每个电站补齐 4 块计量表 + 8 台逆变器，使树结构与源站一致。
- 资产：`/sites/aofeine/assets/device-monitor/DC_AC.gif`（源站 `static/DC_AC.1789.gif`，240×64）。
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

1. **数据规模**：源站账号下有 16 个省、354 个电站；本地 mock 为项目既有 10 个电站，并按电站补齐 4 块计量表 + 8 台逆变器。电站名/设备名为本地 mock 数据，非源站 1:1。
2. **设备类型**：源站树中还存在「气象站」，本页只处理计量表与逆变器（其余类型不展示，避免出现未验证的界面）。
3. **导出格式**：源站导出 `.xls` 由后端生成；本页在前端用 HTML 表格生成同名 `.xls`，字段与表格一致。
4. **峰值数据**：源站实时值来自真实采集；本地由 mock 按 SN 生成，数值随时间小幅变化，仅用于演示。
5. **历史曲线细节**：源站图表配色/间距无法逐像素比对（canvas 渲染），本页按图例色（`#1890ff` / `#52c41a`）、400px 高度、底部滑块还原。
6. **移动端**：源站未做响应式，本页做了堆叠适配（见上）。

## 验证

- `pnpm typecheck`：本页目录（`src/views/oam/powerstation/monitor/**`、`src/api/oam/powerstation/monitor.ts`、`apps/backend-mock/utils/aofei-realtime-store.ts`）无错误。
- `pnpm build`：通过（`✓ built in 6.31s`；仓库内其他模块的既有类型告警不影响构建）。
- Playwright（本地 `http://localhost:5670`，运维平台，1600×1000 / 1024×800 / 1920×1080 / 390×844）实测：
  - 默认进入「杭州滨江屋顶分布式电站 → 01号计量表」，四张电量卡与抄表时间正常；上月与当前数值不同。
  - 展开「逆变器」并选择「01号逆变器」→ 实时数据三栏、20 路 PV、AB/BC/CA、7 项统计正常，额定输出功率与型号匹配。
  - 历史监控：13 / 18 个指标页签可切换；表格列与查询参数（`deviceParameterEnum` / `startTime=YYYY-MM-DD 00:00:00` / `endTime=YYYY-MM-DD 23:59:59`）正确；分页 10→20 条、翻页、密度（行高 46→52）、列设置隐藏时间列、导出 `导出2026-10-28.xls` 均可用。
  - 搜索「宁波」只剩对应省/市/电站；清空后恢复全量树。
  - 移动端 390：无页面级横向溢出，设备信息单列，历史页签与图表可用。
  - 全流程无 console error、无 pageerror、无 4xx 接口。
