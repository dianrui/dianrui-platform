# 电站清洗分析（OAM）

## 路由

| 源站 | 本地 |
| --- | --- |
| `https://gfgj.aofeine.com/Analysis/powerPlantCleaningAnalysis` | `/Analysis/powerPlantCleaningAnalysis` |

- 页面：`src/views/oam/analysis/cleaning/index.vue`
- 平台：光伏运维平台（`oam`）
- 路由定义：`src/router/routes/modules/oam/analysis.ts`

## 源站抓取说明

源站由 Umi/React 构建。`gfgj.aofeine.com` 的提供的账号
`13723611072` 登录后为 `charging` 平台（营账），访问该 OAM 路由会返回
403；`public.aofeine.com/user/login/oam` 同样会被后端切回 `charging`。
因此无法取得登录态截图，页面结构与样式按源站公开的页面 chunk 还原：

- `p__Analysis__powerPlantCleaningAnalysis__index.a25dcadc.async.js`（76 KB，反编译后约 2900 行）
- `p__Analysis__powerPlantCleaningAnalysis__index.22e291f4.chunk.css`
- `umi.cce97f28.css`、`layouts__index.fa4693ad.async.js`
- 页面内嵌 base64 图标与 `static/searchBg.93928744.png` 表头底图

已保存到 `.tmp/clean/src/`（临时目录，不属于交付物）。

## 页面结构

### 地区模式（默认）

左侧地区树（280px）+ 右侧内容。

- 树头：`选择地区`、导出、刷新。
- 搜索框：按地区/电站名称过滤树。
- 提示条：`建议清洗的电站数量：N 个`。
- 地区节点显示建议清洗数量（红色徽标），建议清洗的电站显示红色清洁刷图标。
- 右侧只展示「清洗建议」：不再显示汇总大卡，改为建议面板。
  - 面板头部：建议电站数量、当前筛选范围的装机容量 / 累计损失 / 平均污染度。
  - 汇总提示：预计可挽回损失电费。
  - `电站名称` 搜索、重置/查询、导出/刷新、10 行分页。
  - 仅列出系统评估建议清洗的电站；列：电站名称、所在地区、装机容量、
    电站污染度、上次清洗时间、清洗成本、预计挽回损失、操作。
  - 点击电站名称/「查看清洗建议」进入电站详情。
- 选择省/市时按地区筛选建议列表；选择具体电站进入详情。

### 电站详情模式

- 顶部日期筛选卡：日期区间（默认近一个月）、近半年、重置/查询。
- 详情卡：
  - 电站名称 + 上次清洗时间。
  - 配置条：度电单价、清洗单价 × 装机容量 = 清洗成本、累计损失电费。
  - Tabs（4 个）：
    - **清洗建议**（默认）：建议结论与优先级、当前污染度、建议清洗时间、
      上次清洗时间、清洗成本、预计挽回发电量与损失电费，以及清洗建议说明、
      跳转曲线/表格/成本配置的操作按钮。
    - **曲线**：柱状（当日损失电费 / 当日发电量）+ 污染度折线 +
      建议清洗红点 + 清洗时间 markLine + 神经网络训练期 markArea；
      右上角分段切换指标与“显值”开关。
    - **表格**：日期、装机容量、当日损失发电量、度电单价（可编辑）、
      当日损失电费、累计损失发电量、累计损失电费、电站污染度、是否建议清洗。
    - **组串**：按逆变器分组的组串污染度色块，每格显示 PV 序号和污染度。
- 度电单价/清洗成本弹窗保存后刷新详情与配置条。

## 接口

> 真实接口路径、请求参数、响应字段、历史数据口径与分析维度，见
> [power-plant-cleaning-analysis-api.md](./power-plant-cleaning-analysis-api.md)（2026-10-31 抓包验证）。

均为运维 mock（`apps/backend-mock/api/aofei-power-station/powerStationPollute/`）：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `getAreaSiteTree` | 地区-电站树，`count` 为建议清洗数量 |
| GET | `count` | 建议面板汇总（kW / kWh / 污染度比例，可按地区/关键字过滤） |
| GET | `page/area` | 清洗建议分页列表（`suggestOnly=true` 仅返回建议清洗电站） |
| GET | `page/site` | 电站逐日数据 |
| GET | `page/site/string` | 组串污染度分组 |
| GET | `getSetting` | 度电单价/清洗成本配置 |
| POST | `updateSetting` | 保存配置 |
| GET | `download/excel` | 导出清洗建议 xls（CSV 内容，UTF-8 BOM） |

数据生成在 `apps/backend-mock/utils/aofei-pages-store.ts`，包含 10 个电站、
建议清洗标记、逐日损失/污染度序列、配置和组串色块。

## 资源

| 源 | 本地 |
| --- | --- |
| 页面内嵌清洁刷 PNG | `public/oam/cleaning/clean-brush.png` |
| 页面内嵌电池图标 | `public/oam/cleaning/icon-loss.png` |
| 页面内嵌污染图标 | `public/oam/cleaning/icon-pollution.png` |
| `static/searchBg.93928744.png` | `public/oam/cleaning/table-header.png`（裁切压缩） |
| 装机容量图标 | `public/oam/cleaning/icon-capacity.svg`（按源站灰阶示意重绘） |

## 验证

- `pnpm typecheck`：本页与 mock 无新增错误（仓库其余历史类型告警仍在）。
- `pnpm build`：通过。
- Playwright（1600×1000、1440×900、1920×1080、1024×768、390×844）：
  - 地区筛选、建议列表搜索/排序/分页/导出、四个 Tab 切换均可用；指标切换与“显值”开关正常。
  - 省/市只显示清洗建议列表；具体电站显示「清洗建议 / 曲线 / 表格 / 组串」四个 Tab。
  - 度电单价、清洗成本弹窗联动计算与保存正常。
  - 1024 以下改为上下布局，移动端无横向溢出。

## 截图

![地区清洗建议](../../screenshots/cleaning-analysis.png)

![电站详情-清洗建议](../../screenshots/cleaning-analysis-detail.png)

![电站详情-曲线](../../screenshots/cleaning-analysis-curve.png)

![电站详情-表格](../../screenshots/cleaning-analysis-table.png)

![电站详情-组串](../../screenshots/cleaning-analysis-string.png)

## 交互调整（按本次需求）

- 省/市节点：右侧只展示「清洗建议」列表，不再展示汇总大卡与全量电站表。
- 具体电站：详情 Tab 调整为「清洗建议 / 曲线 / 表格 / 组串」，默认进入清洗建议。
- 源站页面 chunk 中详情只有曲线/表格/组串三个 Tab；清洗建议页签与地区建议
  面板为本次在源站结构上的扩展，数据仍复用同一套清洗分析接口。

## 已知差异

- 源站 OAM 账号不可用，无法做登录态逐像素对照；当前实现依据源站
  chunk/CSS 与本地既有 OAM 外壳还原。
- 源站使用 Ant Design ProTable 的虚拟表格、列设置和多列排序；本地使用
  Ant Design Vue Table 还原分页、单列排序与固定列。
- 图表标签在 30 天区间会较密集；源站同样开启“显值”，本地在
  `<= 900px` 时自动隐藏标签以保证移动端可读性。



