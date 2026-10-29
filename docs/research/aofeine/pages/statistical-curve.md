# 统计报表：发电曲线

## 源站

- 平台：光伏运维平台 <https://gfgj.aofeine.com>
- 路由：`/Statistical/curve`
- 菜单：统计报表 → 发电曲线（源站菜单第 2 项）

## 证据

| 说明 | 文件 |
| --- | --- |
| 初始状态（桌面 1600） | `.tmp/gfgj/curve-initial.png` |
| 展开省份、勾选电站 | `.tmp/gfgj/curve-checked.png`、`curve-tree-open.png` |
| 查询后曲线 | `.tmp/gfgj/curve-result.png` |
| 接口返回 | `.tmp/gfgj/curve-query-api.json` |
| 源页面逻辑与样式 | `.tmp/gfgj/src/curve.pretty.js`、`curve.pretty.css` |

源站实现要点（`p__Statistical__curve__index` chunk）：

- 左侧卡片标题「选择电站」，上方多选下拉展示已选电站，下方可勾选树（`height=600`、`showLine`）。
- 树的父节点为省份，标题形如「广东省 156」，节点 `checkable: false`；展开时才请求该省电站（懒加载）。
- 最多选择 10 个电站，超出提示「最多选择10个电站」；未选择就查询提示「请选择电站」；无数据提示「未查询到发电数据」。
- 点击叶子节点也可切换选中（`onSelect`）。
- 右侧：`时间：` + 日期选择器 + 重置 + 查询；图表 500px；底部两条 12px `#999` 提示文案。
- 查询参数：`{ date: 'YYYY-MM-DD'（默认今天）, powerStationUuids: [...] }`，POST `/aofei-statistic/Statistic/PowerGeneration/curve`。
- 返回：`data` 为每个电站一组 `{ time: 20260801, powerStationName, value }`，前端拍平后按 `time` 升序。
- 图表：多序列折线，图例在左上，Y 轴名「kWh」、轴线 `#d1d1d1`、2px；每 21 个点显示一次数值标签。

## 本地实现

| 文件 | 说明 |
| --- | --- |
| `src/views/oam/statistical/curve/index.vue` | 页面（左侧树 + 右侧图表） |
| `src/api/oam/statistic/index.ts` | `getGenerationCurve`、`getStationNumberByProvince`、`getSitesByProvince` |
| `apps/backend-mock/utils/aofei-curve.ts` | 省份统计数据、按省份取电站、365 天曲线生成 |
| `apps/backend-mock/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince.get.ts` | 省份电站数 |
| `apps/backend-mock/api/aofei-power-station/PowerStation/power_station/listQueryByProvince/[province].get.ts` | 按省取电站 |
| `apps/backend-mock/api/aofei-statistic/Statistic/PowerGeneration/curve.post.ts` | 曲线数据（兼容营账平台的 `siteNames` 入参） |

图表用 `@vben/plugins/echarts` 复刻 G2Plot 折线的观感（G2Plot 不在本项目依赖内）：图例左上、
`kWh` 轴名、每 21 个点一个数值标签、G2Plot 默认色板 `#5B8FF9 / #5AD8A6 / …`。

## 真实后端下的调整

接入 gfgj 真实后端后，针对源页面 / 初版克隆暴露的问题做了以下修正（都在 `src/views/oam/statistical/curve/index.vue`）：

1. **多选超时**：`PowerGeneration/curve` 耗时随电站数线性增长，一次提交 10 个电站实测 60s 触发网关 504，页面只剩空白。
   现改为按电站拆成单站请求、并发 3：10 个电站全部返回 200，约 10~15s 出图；个别失败时保留成功曲线并提示「N 个电站查询失败」。
2. **无数据被画成 0 线**：后端对没有发电记录的电站返回 365 个 `value: 0`（如广西百色市方圣纸业），原来是一条贴底的 0 线。
   现在这类电站不计入曲线：整批都无数据时保留坐标轴并居中显示「未查询到发电数据」+ toast；部分无数据时提示「N 个电站无发电数据，其余已展示」。
3. **初始空态**：不再是一块纯白，保留坐标轴并居中显示「请选择电站后点击查询」；省份列表加载失败时提示「省份数据加载失败，请刷新重试」。
4. **`kWh` 轴名**：改为左对齐，与源站一致；无刻度时不会被画布左边缘裁成「Wh」。

校验（2026-10-30，1600×1000 与 390×844）：初始空态、单站（广东中山市佳立精密）、10 站（广东省前 10 个）、
混合场景（广西梧州韵金有数据 + 广西百色方圣全 0）均通过，控制台无报错。

## 与源站的差异

1. 数据源为本项目 mock（8 个省份 / 11 个电站），源站为 15 个省份 / 333 个电站；树的形态、交互一致。
2. 曲线值由 mock 按「并网以来累计发电量 ÷ 365」生成：老电站起点较高、缓慢上升，新电站从低位快速上升，与源站曲线形态一致，但不是源站真实电量。
3. 日期选择器占位文案为「请选择日期」（源站为「请选择」）。
4. 图表由 ECharts 渲染，源站为 @ant-design/plots（G2Plot）；坐标轴、图例、标签位置对齐，像素级细节仍有差别（如 G2Plot 默认的轴线端点和字体）。

## 校验

- 展开省份懒加载电站、勾选 / 取消、最多 10 个限制、查询 / 重置、空数据提示均可用。
- 桌面 1600 与移动 390 无横向溢出；移动端左右卡片改为上下排列。
