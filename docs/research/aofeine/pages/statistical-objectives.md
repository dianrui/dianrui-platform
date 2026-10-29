# 统计报表：运维目标报表 / 运维目标看板

## 源站

- 平台：光伏运维平台 <https://gfgj.aofeine.com>（登录后进入 `/PowerStation/platformHomepage`）
- 菜单：统计报表
- 页面：
  - 运维目标报表 `/Statistical/operationsObjectivesReport/:defaultFullName`
  - 运维目标看板 `/Statistical/operationAndMaintenanceTargetPanel/:defaultFullName`
- 路由参数 `defaultFullName` 为当前登录人的姓名（源站该账号为「凌静」）。源站用它作为「运维经理」筛选的初始值；由于该账号名下没有目标数据，页面默认显示空表 / 空看板。
- 两个页面均为 2026 年目标数据，2025 及更早年份接口返回空数组。

## 证据

| 说明 | 文件 |
| --- | --- |
| 报表有数据（桌面 1600） | `.tmp/gfgj/objectives-report-data-1600.png` |
| 报表有数据（移动 390） | `.tmp/gfgj/objectives-report-data-390.png` |
| 看板有数据（桌面 1600） | `.tmp/gfgj/panel-top.png`、`panel-scroll-*.png` |
| 空状态 | `.tmp/gfgj/objectives-report-1600.png`、`objectives-panel-1600.png` |
| 接口返回 | `.tmp/gfgj/objectives-report-data-api.json`、`discover2.json` |
| 源页面样式与逻辑 | `.tmp/gfgj/src/panel.pretty.css`、`panel.pretty.js`、`report.pretty.js` |

源站两个页面用「吴浩谦」等运维经理才有数据：5 位运维经理 2026 年分别有 59 / 76 / 103 / 26 / 69 个电站（看板层级口径；报表接口对张文、谢子明各少 1 行）。

## 页面结构

### 运维目标报表

1. 筛选卡
   - 运维经理（下拉，选项来自 `responsiblePerson` 接口，默认取路由参数或第一项）
   - 电站名称（文本，模糊匹配）
   - 年（年份选择器，默认当前年份）
   - 重置 / 查询（右下角，重置为默认按钮、查询为主按钮）
2. 表格卡
   - 工具栏：左侧「导出」主按钮；右侧刷新、密度、列设置
   - 表格 47 列，全部居中、可排序；左侧冻结「运维经理」「电站名称」，右侧冻结「年累计完成率」（默认升序）
   - 列：运维经理、电站名称、装机容量(kWp)、投资总额(元)、每瓦造价(元)、并网月数、1-12 月的「目标(MWh)/完成(MWh)/达成率」、全年发电目标(MWh)、年发电累计完成(MWh)、全年满发小时目标(h)、年满发累计完成(h)、年累计完成率
   - 数值口径：电量类字段 ÷1000 后保留 2 位；达成率 = 接口 progress ×100 保留 2 位，`<100%` 红色 `#ff4d4f`、`≥100%` 绿色 `#52c41a`、等于 0 时直接显示 `0`
   - 分页：源站 `defaultPageSize: 9999`，底部显示「总共 N 条」且不显示页大小切换

### 运维目标看板

1. 筛选卡：运维经理、电站名称、统计年份、右侧「刷新」主按钮；筛选变化后 500ms 防抖自动查询
2. 概览卡：头像、姓名、「负责 N 个电站，覆盖 M 个省份」，右侧 4 项指标（装机容量 MWp、全年发电目标 MWh、全年满发小时目标 h、当前达成率）
3. 省份折叠面板：省名 + 「N 个电站」标签，右侧省份指标（装机容量、全年发电目标、全年满发小时目标、当前达成率）；默认全部展开
4. 电站卡片（每个电站一张）
   - 头部：图标、电站名、「并网 N 个月」标签；右侧装机容量 / 全年发电目标 / 全年满发小时目标
   - 12 个月柱状图（完成电量，柱宽 13、顶部圆角、浅色背景条）+ 虚线折线（目标电量），柱色 `#4EC4F3`、目标线 `#6968FD`，tooltip 展示当月目标 / 完成 / 达成率（MWh）
   - 环形成功率（直径 160，≥100% `#36CFC9`、<100% `#FE4F4F`）
   - 年发电累计、年满发累计、年累计同比（上升红色、下降绿色）
   - 情况说明（可编辑，⚠️ 标题 + 备注列表）与工单统计（告警消缺单 / 巡检单 / 组串维护单，取处理中 + 未开始）
5. 回到顶部悬浮按钮（固定右下角）

## 接口

| 接口 | 说明 |
| --- | --- |
| `GET /aofei-power-station/powerStationProductionPlanning/list/responsiblePerson?filtered=true` | 运维经理下拉 |
| `GET /aofei-power-station/powerStationProductionPlanning/pageTarget?current&pageSize&chargeperson&siteName&year` | 报表数据（返回 `total`） |
| `GET /aofei-power-station/powerStationProductionPlanning/operationManager/statistic?chargeperson&siteName&year` | 看板层级数据（整体 → 省 → 电站 → 月） |
| `POST /aofei-power-station/powerStationProductionPlanning/exception/save` | 看板「情况说明」保存（本项目新增 mock） |

源站看板接口路径中带双斜杠（`/aofei-power-station//powerStationProductionPlanning/...`），本项目统一为单斜杠。

本地实现：

- `src/api/oam/statistic/objectives.ts`
- `apps/backend-mock/utils/aofei-objectives-store.ts`（2026 年 333 个真实电站的月度目标 / 完成种子）
- `apps/backend-mock/utils/aofei-objectives.ts`（汇总、筛选、分页、情况说明内存存储）
- `apps/backend-mock/api/aofei-power-station/powerStationProductionPlanning/**`

## 资产

- 5 位运维经理头像：`public/oam/avatars/<姓名>.jpg`（取自源站，按 `fullName` 命名）
- 其余图标沿用 emoji（🏛️ / 🏭 / ⚠️）与 `@vben/icons` 的 `Download`、`RotateCw`、`Grip`、`Settings`、`Pencil`，与源站一致。

## 与源站的差异（已知）

1. 报表页顶部的页面标题（「运维目标报表」）来自本项目 `OamTablePageLayout`，源站没有该标题栏；这是运维平台其它表格页的统一外壳，保留以保持一致。
2. 导出为前端 CSV（`运维目标报表-<年>.csv`，含 BOM）；源站调用后端 `pageTarget/export` 下载 xlsx。
3. 源站报表使用虚拟滚动表格；本项目使用 Ant Design Vue Table + 计算高度的内部滚动，视觉与分页一致。
4. 看板「情况说明」编辑：源站会写入后端；本项目保存到 mock 内存（重启 mock 后重置），保存后重新拉取看板数据。
5. 移动端筛选区略作调整（标签在输入框上方、按钮右对齐），与源站移动端一致；源站在窄屏还有「展开/收起」按钮，本项目三个筛选项直接平铺。
6. 源站菜单「统计报表」共 4 项：发电量统计、发电曲线、运维目标报表、运维目标看板；「发电曲线」已单独按源站重建，见 [statistical-curve.md](statistical-curve.md)。
7. 菜单入口不带姓名时（`/Statistical/operationsObjectivesReport`），本项目默认选中第一位运维经理（吴浩谦）并展示数据；源站以登录人姓名作为默认值，凌静名下无目标数据时显示空状态。

## 仍未完成

- 报表导出格式（xlsx、含样式）未复刻。
- 情况说明为单条备注追加，源站支持「异常因素 + 备注」的结构化编辑。
