# 告警消缺工单（DevOps / ALARM_LOSS_ORDER）克隆说明

## 源站与本地路由

| 源站 | 本地 | 页面文件 |
| --- | --- | --- |
| `https://gfgj.aofeine.com/DevOps/workOrder/ALARM_LOSS_ORDER` | `/DevOps/workOrder/ALARM_LOSS_ORDER` | `src/views/oam/devops/work-order/alarm/list.vue` |
| `https://gfgj.aofeine.com/DevOps/workOrderNew/alarmDetail/:id` | `/DevOps/workOrderNew/alarmDetail/:id` | `src/views/oam/devops/work-order/alarm/detail.vue`（`mode="view"`） |
| `https://gfgj.aofeine.com/DevOps/workOrderNew/alarmAudit/:id` | `/DevOps/workOrderNew/alarmAudit/:id` | `src/views/oam/devops/work-order/alarm/detail.vue`（`mode="audit"`） |

源站登录：`https://gfgj.aofeine.com/user/login/oam`（光伏运维平台，非营账平台登录页）。

本地登录：`vben / 123456`（Mock 用户，角色 `oam`，进入运维平台）。若当前停留在营账平台，需要把
`localStorage` 的 `aofeine-platform` 设为 `oam` 或使用平台切换。

## 页面结构（对齐源站）

### 列表 `/DevOps/workOrder/ALARM_LOSS_ORDER`

- 背景 `#f0f2f5`，内容左右内边距与源站一致（卡片宽 1360 @1600）。
- 筛选卡片：白底、圆角 6、阴影 `0 4px 8px rgba(0,0,0,.1)`，24px 内边距。
  - 字段：名称、电站、工作负责人、接单人（输入框，占位「请输入」）；工单状态（未开始/处理中/已完成）、审核状态（待审核/通过/不通过），占位「请选择」。
  - 操作为「重 置」「查 询」，桌面端固定在第二行右侧；窄屏自动换行。
- 工具栏：左侧「一键派单」主按钮；右侧依次为全屏、刷新、密度、列设置。
- 表格（12 列，总宽 1590，横向滚动 + 右侧固定操作列 270）：
  名称 220 / 电站 200 / 工单类型 100 / 开始时间 100 / 完成时间 100 / 工作负责人 100 /
  接单人 100 / 工单状态 100 / 审核状态 100 / 创建时间 100 / 创建人 100 / 操作 270。
  - 表头：高 47，14px/600，背景取自源站 `searchBg` 图片中段（`#d7e9ff` 纹理），单元格 1px `#f0f0f0` 分隔线。
  - 行高 47，状态用 `Badge` 圆点（已完成绿、处理中蓝、未开始灰；通过绿、待审核橙、不通过红）。
  - 操作列：`查看`；当审核状态为 `PENDING_AUDIT` 时追加 `审核`。存在审核备注时显示信息图标，点击弹窗查看。
  - 分页：`第 1-10 条/总共 96 条`，页码、`10 条/页` 切换（10/20/50/100）。

### 查看 `/DevOps/workOrderNew/alarmDetail/:id`

卡片顺序与源站一致，卡片间距 16、圆角 6、内边距 16：

1. 基础信息：3 列（电站名称、业主名、业主电话），第二行派单时间 + 完成时间（跨 2 列）。
2. 审核信息：审核状态（审核通过/审核不通过/待审核）、审核备注（空显示 `-`）。
3. 告警逆变器列表：序号 60 / 逆变器名称 270 / 告警类型 164 / 告警级别 164 /
   检查结果/修复 160 / 附件 自适应；网格边框；连续相同逆变器名称纵向合并（rowspan）；
   告警级别为红色胶囊（紧急），附件为 100×100 白框缩略图（内嵌 82×82，可点击预览）。
4. 下一步建议：只读文本域，`0 / 255` 计数。

### 审核 `/DevOps/workOrderNew/alarmAudit/:id`

1. 基础信息（同上）。
2. 告警逆变器列表（同上）。
3. 下一步建议（只读，`0 / 255`）。
4. 审核信息：必填「审核状态」单选（通过 / 不通过），「审核备注」文本域（0 / 200）。
5. 底部吸附提交栏（白底渐变），右下「提 交」。

交互：

- 未选择审核状态提交：行内提示「请输入审核状态」，并 toast「请填写审核信息」。
- 提交成功：toast「提交成功」，返回列表并刷新（Mock 数据即时变为通过/不通过）。
- 提交失败：toast「提交失败！」。
- 详情加载失败：toast「工单加载失败」，未知 id 返回「工单不存在」并跳回列表。

## 接口映射（与源站一致）

| 用途 | 方法/路径 | Mock |
| --- | --- | --- |
| 分页 | `GET /aofei-work-order/v2/workOrder/getWorkOrder`（`workOrderType=ALARM_LOSS_ORDER`） | `apps/backend-mock/api/aofei-work-order/v2/workOrder/getWorkOrder.get.ts` |
| 明细 | `GET /aofei-work-order/v2/workOrder/orderInverterAlarm/:id` | `.../orderInverterAlarm/[id].get.ts` |
| 审核 | `POST /aofei-work-order/v2/workOrder/orderInverterAlarm/audit`，body `{ id, audit: 'PASS' \| 'REJECT', auditRemark }` | `.../orderInverterAlarm/audit.post.ts` |

Mock 数据：

- `apps/backend-mock/utils/data/aofei-alarm-orders.ts`：抓取的 96 条真实工单（精简字段）+ 两个真实工单的逆变器明细。
- `apps/backend-mock/utils/aofei-alarm-store.ts`：筛选、分页、明细补齐（未抓取明细的工单按 id 稳定生成 2~5 条记录）、审核写回（内存态，重启 dev 恢复）。

## 资产

| 源 | 本地 |
| --- | --- |
| `https://gfgj.aofeine.com/static/searchBg.93928744.png` | `public/sites/aofeine/devops/alarm/search-bg.jpg`（截取中段 47px） |
| 工单附件 `yunwei.aofeine.com/workOrder/...` | `public/sites/aofeine/devops/alarm/photo-1..4.jpg` |

## 证据

- 源站截图：`shots/list-1600.png`、`list-1366.png`、`list-1920.png`、`list-390.png`、`view-1600.png`、`audit-1600.png`、`audit-filled.png`、`dispatch-1600.png`
- 本地截图：`shots/local-list-1600.png`、`local-view-1600.png`、`local-audit-1600.png`、`local-list-390.png`
- 对比图：`shots/compare-list.png`、`shots/compare-audit.png`
- 原始数据与 DOM/样式测量：`data/list.json`、`data/inverter-alarm.json`、`data/audit-payload.json`、`data/detail-styles*.json`、`data/chunk-*.js`

## 与源站仍存在的差异

1. 外层框架使用本项目的 Vben 布局（浅色侧边栏/顶栏、Vben 多页签），源站为深色 Ant Design Pro 布局；页面内容区已按源站尺寸与配色重建。
2. 页签标题只显示「查看工单 / 审核工单」，源站页签会带上工单名称。
3. 「一键派单」以及编辑、完成、流转、延期、取消等操作不在本次「查看 + 审核」范围内：
   - 一键派单按钮跳转源站真实派单页（新窗口）；
   - 演示数据全部为「已完成」状态，列表中不会出现上述其他操作入口（与源站第一页一致）。
4. 审核备注的展开在源站为带文本框的弹窗，这里使用 `Modal.info` 展示备注文本。
5. 表头纹理取自源站背景图片中段并横向平铺，肉眼接近但非像素级一致；字体沿用项目默认系统字体。

## 校验

- `pnpm build` 通过（2026-10-28）。
- 本地 1600/1366/1920/390 四档截图无横向溢出；表格在容器内横向滚动。
- 交互实测：筛选/重置/翻页/页大小、列设置显隐、密度切换、全屏、查看详情（含 31 条明细与合并单元格）、审核校验与提交回写。
