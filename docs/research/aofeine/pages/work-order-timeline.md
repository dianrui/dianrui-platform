# 工单时间线（/DevOps/workOrderTimeline）克隆记录

## 一、源信息

- 源页面 URL：<https://gfgj.aofeine.com/DevOps/workOrderTimeline>（光伏运维平台，账号需 `oam` 平台登录态）
- 页面标题：`工单时间线`
- 本地页面：`src/views/oam/devops/work-order-timeline/index.vue`（新建，slug `work-order-timeline`）
- 本地路由：`/DevOps/workOrderTimeline`（`src/router/routes/modules/oam/devops.ts`，排在“组串维护工单”之后，与源站菜单顺序一致）
- 接口封装：`src/api/oam/devops/timeline.ts`
- 文案：`src/locales/langs/{zh-CN,en-US}/devops.json` 的 `timeline` 段、`menu.json` 的 `DevOps.DevOpsWorkOrderTimeline`
- Mock：`apps/backend-mock/api/aofei-work-order/v2/workOrder/timeLine/site.get.ts`、`.../accountManager/selectAllSite.get.ts`、`.../system/dict/getKeyTreeByLevel.get.ts`
- 截图证据：`docs/research/aofeine/work-order-timeline/shots/`

## 二、页面结构

由“筛选卡 + 时间线卡”两张卡片组成，页面自身无页签、无页头按钮。

### 1. 筛选区

| 字段 | 控件 | 说明 |
| --- | --- | --- |
| `电站:` | 单选下拉（可搜索、可清空） | 选项来自 `selectAllSite`（源站 355 个电站），默认自动选中第 1 个 |
| `派单开始时间` | 日期选择器 `YYYY-MM-DD` | 默认 `dayjs().startOf('year')`，即当年 1 月 1 日；筛选口径为“派单时间 ≥ 该日期” |
| 操作 | `重 置`（默认按钮）、`查 询`（主按钮） | 右对齐，间距 8px |

源站表单列宽为 6/24（25%），标签与控件同行，操作列 `offset-6` 靠右；本地按 25% + 操作列 `margin-left:auto` 复刻，≤992px 两列、≤640px 单列。

### 2. 时间线（源站实测样式）

- 分组网格：`grid-template-columns: 88px 30px minmax(0, 1fr)`，`align-items: start`。
- 日期列（88px 内右对齐 72px）：日 `MM.DD`，`#1677ff`、16px、700；年 `YYYY`，`#999`、12px、上间距 4px。
- 轴线列（30px，内容居中）：节点圆点 10×10，`2px solid #1677ff` 描边、白底、`margin-top: 5px`；非最后一个分组时绘制竖线，`top: 18px; bottom: -18px; width: 1px; background: #d9e8ff`。
- 分组间距：`padding-bottom: 28px`（最后一组为 0）；组内卡片间距 12px。
- 卡片：`padding: 14px 72px 14px 16px`、`border: 1px solid #f0f0f0`、左侧 4px 主题色、圆角 8px、白底、`overflow: hidden`。
- 卡片标题：工单名称，15px、600、`#1f1f1f`，与右上角色带同一行，下间距 10px。
- 信息行：`flex`、`gap: 8px 28px`、`#666`，依次为 `负责人：`、`工单类型：<彩色标签>`；工单类型为“巡检单”时追加 `巡检类型：`（取巡检项目字典）。
- 摘要：`摘要：{{ 内容 }}`，`#333`；内容为空显示 `-`；超过 90 字截断为 `前 90 字...`，悬停显示完整内容（antd Tooltip）。
- 右上角色带：`110×24`、`rotate(45deg)`、`top: 8px; right: -32px`、12px 白字、行高 24px、居中。
- 底部：全部加载完为 `已加载全部 N 条`，否则为 `向下滚动加载更多`；`#999`、居中、上间距 8px。
- 空态：antd `Empty`（“暂无数据”插图）。

### 3. 颜色规则（源站 JS 中的判定逻辑，逐字复刻）

- 工单类型标签 / 卡片左边框：含“告警”`#ff4d4f`、含“巡检”`#1677ff`、含“组串”`#722ed1`，其余 `#8c8c8c`。
- 色带文案：工单状态为 `已完成` 时取审核结果（审核描述），否则取工单状态描述。
- 色带底色（按文案匹配）：
  - 含“审核通过 / 完成 / Approved / Completed” → `#52c41a`
  - 含“处理 / 进行 / Processing” → `#1677ff`
  - 含“审核不通过 / 取消 / 驳回 / 失败 / Rejected” → `#ff4d4f`
  - 含“待审核 / 延期 / 待 / 未开始 / Pending / Not started” → `#faad14`
  - 其余 → `#1677ff`

  源站数据里只观测到 `审核通过 / 待审核 / 未开始 / 处理中` 四种，`审核不通过 / 未审核` 的配色由同一套匹配规则推导（`未审核` 不命中任一关键字，落为蓝色）。

## 三、数据与交互

### 1. 接口

| 用途 | 方法/路径 | 入参 |
| --- | --- | --- |
| 时间线 | `GET /aofei-work-order/v2/workOrder/timeLine/site` | `siteUuid`、`date`、`current=1`、`pageSize=9999` |
| 电站下拉 | `GET /aofei-system/accountManager/selectAllSite` | 无 |
| 巡检项目字典 | `GET /aofei-system/system/dict/getKeyTreeByLevel` | `level=2&needValue=false&needChildren=true&code=order_inspection_item` |

时间线返回 `data: [{ date, events: [...] }]`；本地实现与源站一致：把分组拍平、按 `appointTime` 过滤 `>= date` 当天 0 点、按日期倒序，再按日期重新分组渲染。

### 2. 交互（均已实测）

- 进入页面：并行拉取电站列表与巡检字典，然后自动选中第 1 个电站查询。
- `查 询`：使用当前电站 + 日期重新请求；未选择电站时回退到第 1 个电站。
- `重 置`：清空电站、日期恢复当年 1 月 1 日并重新查询（源站行为，最终仍会选中第 1 个电站）。
- 切换电站：仅更新选中值，不自动查询（需点“查询”）。
- 滚动分页：每次渲染 8 条，`IntersectionObserver` 监听列表底部哨兵（`rootMargin: 0 0 80px`），触底追加 8 条，直到全部；页签被 keep-alive 缓存后重新进入会重绑哨兵。
- 卡片不可点击（源站同样无跳转）。

## 四、本地实现要点

- 布局复用运维平台列表页骨架 `OamTablePageLayout`（`#filters` + 卡片主体），与“告警消缺工单 / 巡检工单 / 组串维护工单”保持一致；因此卡片圆角（12px）、阴影、内容区留白沿用本地设计系统，未照搬源站 antd v5 的 6px 直角卡片。
- 页面文案全部走 `$t`，中英文键值对齐；工单类型/状态/审核状态按枚举 code 翻译，接口返回的中文描述作为兜底。
- 接口与页面解耦：`timeline.ts` 单独成文件，避免与 `devops/index.ts` 的工单 CRUD 混在一起。

## 五、差量与后续

- 字体：源站为 `MicrosoftYaHei`，本地沿用项目全局字体栈（中文实际落到系统雅黑，字形一致、字宽略有差异）。
- 源站为多页签布局（页签即页面标题），本地为 vben 页签 + 页面 H2 标题，属平台级差异。
- 未观测到的状态组合（`审核不通过`、`未审核` 色带）按源站匹配规则推导，若后续拿到真实样本需复核。
- 源站 `已加载全部 N 条` 的 `N` 为当前筛选下的总条数，本地一致。
