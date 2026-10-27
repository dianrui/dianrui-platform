# 购电方信息（/SysConfig/gridConnection）复刻记录

## 源信息

- 源 URL：<https://public.aofeine.com/SysConfig/gridConnection>
- 页面标题：`购电方信息 - 光伏营账平台`
- 登录态：`.tmp/aofeine-auth.json`（Playwright 复用，不在代码或文档中输出 token / 账号 / 密码）
- 抓取证据：
  - 桌面 1600×1000：`.tmp/research/config-grid-desktop.png`、`.tmp/research/config-grid-desktop.json`
  - 移动 390×844：`.tmp/research/config-grid-mobile.png`、`.tmp/research/config-grid-mobile.json`
- 本次补充实测（2026-10-27，同一登录态直接访问）：
  - 新建/编辑弹层截图：`.tmp/research/config-grid-new-desktop.png`、`.tmp/research/config-grid-edit-desktop.png`、`.tmp/research/config-grid-new-select.png`
  - 弹层与下拉结构：`.tmp/research/config-grid-modal.json`、`.tmp/research/config-grid-options.json`
  - 结论：新建/编辑在源站是**右侧抽屉**（`ant-drawer ant-drawer-right`，宽约 800px，标题「购电方信息」，底部「取消 / 确定」），不是居中弹窗
  - 抽屉表单共 8 项，顺序为：电站（下拉，占位「请选择电站」）→ 售电方名称 → 购电方名称 → 购电方公司编码 → 购电方公司名称 → 电厂编号 → 用电户编号（以上输入框占位均为「请输入」）→ 税率（文本框，默认值 `13`），表单无必填星号
  - 编辑「清众数谷」时：电站预填 `清众数谷`，售电方名称预填 `山西广粤新能源有限公司`（列表里该列仍显示 `-`），税率预填 `13`
  - 电站下拉为虚拟列表，首屏 10 项均为真实电站：山西和利科技印务有限责任公司、洪洞新丽都装饰城光伏电站(一期)、临汾锦悦城光伏电站（2号楼）、临汾锦悦城光伏电站、临汾锦悦城光伏电站(7号楼)、洪洞新丽都(1期)增容60kW、临汾锦悦城1号楼屋顶、洪洞新丽都电站一期1-1 / 2-1 / 3-1

## 本地实现

- 路由映射：`/SysConfig/gridConnection` → `src/views/power-station/pages/config-grid/index.vue`（**新建文件**；路由目前仍指向共享 `table-page.vue`，见「仍存在的 gap」第 1 条）
- 页面文件：`src/views/power-station/pages/config-grid/index.vue`（唯一改动文件，无同目录子组件）
- 复用：`src/views/power-station/components/list-page-view.vue`（`ListPageView`）+ `components/types.ts` 的 `ListPageConfig`；页面内定义局部 `config`、mock 数据、表单与弹窗
- 资产：**none** —— 页面无图片/字体等专属静态资源，全部为 Vben / Ant Design Vue 组件与图标；未创建 `public/sites/aofeine/assets/config-grid/`
- 图标：`@vben/icons` 的 Download / RotateCw / Grip / Settings（由共享 `ListPageView` 渲染）

## 页面结构

1. **页头**：标题「购电方信息」，右上角主按钮「新建购电方信息」（primary）。
2. **筛选卡片**：单个筛选项「电站」（下拉，占位「请选择电站」），「重置 / 查询」在桌面端与筛选项同一行右对齐（源站如此），移动端独立一行右对齐。
3. **列表卡片**
   - 无内容页签（`config-grid-desktop.json` 里的 `购电方信息` 是布局页签，不是页面内页签）。
   - 工具栏：左侧无文字按钮；右侧 4 个图标（导出 / 刷新 / 切换密度 / 列设置）。
   - 表格：9 列（8 个数据列 + 固定右侧操作列），无勾选列。
   - 分页：右下角 `第 1-2 条/总共 2 条`、页码、每页条数下拉。
4. **页脚**：由 Vben 布局统一渲染 `© 2026 光伏智能管家版权所有`，页面内不重复。

## 表头与字段

| 列标题 | 字段 | 宽度 | 展示 |
| --- | --- | --- | --- |
| 电站名称 | `station` | 130 | 文本，超长省略 |
| 售电方名称 | `sellerName` | 150 | 文本，未配置显示 `-` |
| 购电方名称 | `buyerName` | 150 | 文本，未配置显示 `-` |
| 购电方公司编码 | `buyerCompanyCode` | 150 | 文本，未配置显示 `-` |
| 购电方公司名称 | `buyerCompanyName` | 150 | 文本，未配置显示 `-` |
| 电厂编号 | `plantCode` | 140 | 文本，未配置显示 `-` |
| 用电户编号 | `meterNo` | 140 | 文本，未配置显示 `-` |
| 税率 | `taxRate` | 90 | 纯文本百分比数值（源站显示 `13`，不带 `%`） |
| 操作 | — | 128（固定右侧） | 「编辑」（蓝）/「删除」（红） |

表头样式按源站还原：浅蓝渐变背景（`#d7e9ff → #e0eeff`）、表头单元格白色分隔线、表体只有横向分隔线、首尾表头单元格 8px 圆角；固定操作列为不透明白底。

## 数据（mock）

- 源站账号内**仅 2 条**购电方信息，且除电站名称与税率外全部未配置，因此页面 mock 与截图逐条一致，未额外造数：
  1. 清众数谷 / `-` / `-` / `-` / `-` / `-` / `-` / `13`
  2. 山西和利科技印务有限责任公司 / `-` / `-` / `-` / `-` / `-` / `-` / `13`
- 新增/编辑后数据写入页面内 `rows`，刷新（工具栏刷新图标）恢复初始 2 条。
- 电站下拉取源站下拉首屏的 10 个真实电站 + 列表中的「清众数谷」（共 11 项），列表与新建/编辑表单共用。
- 售电方名称预填规则按源站实测复刻：编辑时若该行「售电方名称」为空，表单预填登录机构「山西广粤新能源有限公司」；新建时为空。

## 交互

- **查询 / 重置**：共享 `FilterBar` 为输入即过滤（源站为点击「查询」才应用）；「查询」回到第 1 页，「重置」清空条件并回到第 1 页。
- **新建购电方信息**：打开 Modal（宽 `min(640px, 94vw)`，标题「新建购电方信息」），横向表单（标签在左、带冒号、标签宽 120px），税率默认 `13`；「电站」必填（空提交提示「请选择电站」），税率非空时校验为数字；「确定」写入表格首行之后并提示「购电方信息已创建」。
- **编辑**：打开同一 Modal（标题「编辑购电方信息」），预填该行数据（含售电方名称预填规则）；保存后行内立即更新并提示「购电方信息已保存」。
- **删除**：`Modal.confirm` 二次确认（标题「删除确认」，危险按钮），确认后移除该行并提示「已删除「电站」的购电方信息」；删空后表格显示「暂无数据」、分页为 `第 0-0 条/总共 0 条`。
- **刷新**：恢复初始 2 条 mock 并提示「刷新成功」。
- **导出**：按当前可见列生成带 BOM 的 CSV，文件名 `购电方信息-YYYYMMDD-HHmmss.csv`。
- **列设置**：弹窗内复选框控制 8 个数据列显隐，支持「恢复默认」，「操作」列固定不可隐藏。
- **切换密度**：沿用共享组件，在 `small` / `middle` 间切换表格密度。
- **分页 / 每页条数**：页码与 10 / 20 / 50 条每页均可用，总计文案随筛选结果变化。

## 响应式

- 1600px：筛选单行（筛选项 + 右侧按钮），9 列完整展示无需横向滚动；`document.documentElement.scrollWidth` = 1600，无页面级横向溢出。
- 390px：筛选改为「标签在上、下拉占满整行」，按钮独立一行右对齐；表格在卡片内横向滚动（`scroll.x` = 1198），`document.documentElement.scrollWidth` = 390；分页保留每页条数选择（覆盖 Ant Design 在 ≤576px 隐藏 `.ant-pagination-options` 的规则）；弹窗宽 358px，表单改为标签在上，弹窗内容区高度受 `calc(100vh - 220px)` 限制并内部滚动，使「取消 / 确定」始终可见。

## 与旧实现的差异

旧实现由 `src/views/power-station/config/table-pages.ts` 的 `SysConfigGridConnection` 配置 + 共享 `table-page.vue` 渲染，无任何交互（新建/编辑/删除均无实际行为）。新页面：

- config、mock、表单、弹窗全部收敛到 `pages/config-grid/index.vue`，未改动共享组件与 `config/table-pages.ts`。
- 数据由 7 条虚构数据（`国网江苏省电力有限公司`、`BUYER-8001`、`POWER-5001`、`USER-90001`、税率 `9%~12%`）替换为源站真实的 2 条记录（清众数谷、山西和利科技印务有限责任公司，税率 13），未配置字段显示 `-`。
- 列宽按截图重排，表头改为源站的浅蓝渐变 + 白色分隔线，操作列为固定列。
- 新建/编辑由「无」改为可用的 Modal 表单（8 项字段、校验、预填、保存）；删除增加二次确认并真实移除数据；刷新、导出、列设置、密度切换均真实生效。
- 桌面端把「重置 / 查询」放回筛选同一行（仅用本页 scoped CSS 覆盖，未改共享 `FilterBar`）。

## 仍存在的 gap

1. **路由未切换**：按要求未改 `src/router/**`，`/SysConfig/gridConnection` 仍指向 `table-page.vue`；集成时需把该路由的 `component` 换成 `#/views/power-station/pages/config-grid/index.vue`（或对应的异步导入）。
2. **弹层形态**：源站新建/编辑为右侧抽屉（宽约 800px，标题「购电方信息」）；本页按任务要求使用 antdv `Modal`（宽 640px，标题按新建/编辑区分）。字段、顺序、占位、默认值、「取消 / 确定」均与源站一致。
3. **每页条数**：源站分页无每页条数下拉，共享 `ListPageView` 固定渲染 10 / 20 / 50 条/页，未改共享组件。
4. **表格内边距**：源站表格在卡片内左右各约 50px 内缩，共享 `ListPageView` 直接铺满卡片，未改共享组件。
5. **筛选触发方式**：源站点击「查询」才应用筛选（且重置在左侧按钮组右侧同一行），本页沿用共享 `FilterBar` 的输入即过滤。
6. **下拉选项范围**：源站电站下拉是虚拟列表，仅能确认首屏 10 项；本页使用这 10 项 + 清众数谷。完整电站清单（含清众数谷为何不在下拉首屏）无法枚举。
7. **数据规模**：源站账号只有 2 条记录，本页 mock 与之相同；不额外造数以保证与截图一致，新建的行使表格出现更多数据。
8. **持久化**：所有增删改仅在前端内存中，刷新页面即恢复初始 2 条；源站为后端接口。
9. **字体/密度**：源站正文约 15–16px、行高更高，本页沿用项目 14px 与 Ant Design Vue 默认密度，因此行高比截图略紧凑。
10. **税率控件**：源站税率是普通文本输入框（无步进器），本页用 `Input` + 数字校验近似复刻，未做 0–100 上限约束。
11. **列设置/导出为本地增强**：源站工具栏图标行为未逐一实测，导出为本地 CSV 生成，列设置为本地显隐。

## 验证

- `@vue/compiler-sfc` parse + `compileScript` + `compileTemplate` 通过，无编译错误（含两个 style 块：一个 scoped、一个用于 teleport 弹窗的全局块）。
- 在既有 dev server（`http://localhost:5670`）上通过临时挂载脚本渲染页面（未改动路由）：`.tmp/automation/mount-config-grid.mjs`、`.tmp/automation/check-config-grid.mjs`
  - 桌面 1600×1000：表头 9 列与源站一致，2 行数据逐格与截图一致，`documentElement.scrollWidth` = 1600。
  - 移动 390×844：`documentElement.scrollWidth` = 390，表格自身横向滚动（tableScrollWidth 1228 / clientWidth 358），分页与弹窗正常。
  - 交互回归：空提交校验「请选择电站」、新建 8 项填写后新增行、编辑预填与保存、电站筛选（1/1 条）、重置、列设置、删除确认与移除、刷新恢复、删空后「暂无数据」均通过；浏览器控制台无报错。
  - 本地对照截图：`.tmp/research/local-config-grid-desktop.png`、`local-config-grid-created.png`、`local-config-grid-edit.png`、`local-config-grid-create.png`、`local-config-grid-filtered.png`、`local-config-grid-empty.png`、`local-config-grid-columns.png`、`local-config-grid-delete-confirm.png`、`local-config-grid-mobile.png`、`local-config-grid-mobile-edit.png`。
- 按要求未执行 `pnpm install`、`pnpm build`、`pnpm typecheck`。
