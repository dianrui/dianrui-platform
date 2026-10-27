# 光伏营账平台复刻说明

参考站点：<https://public.aofeine.com/PowerStation/powerStationList>

按 Vben Admin + Ant Design Vue 重建，保留目标平台的菜单结构、页面信息架构、真实文案与首屏数据；配色、圆角、间距按 Vben 风格统一，不逐像素复刻目标站的深色侧边栏。

> 当前项目已合并「光伏运维平台」，两平台共用本项目基础设施，业务代码按 `charging` / `oam` 分开维护。登录、目录边界与路由隔离见 [docs/platforms.md](platforms.md)。

## 左侧菜单

使用目标平台账号实测后对齐，当前账号可见 15 个菜单项：

- 电站管理
  - 电站列表 `/PowerStation/powerStationList`
  - 设备列表 `/PowerStation/device`
  - 设备监测 `/PowerStation/deviceMonitor`
- 电费管理
  - 用电量确认单 `/Charge/energy`
  - 电费账单 `/Charge/billing`
  - 账龄统计 `/Charge/aging`
  - 违约金管理 `/Charge/liquidated`
  - 计费管理 `/Charge/setting`
  - 上网电量结算统计 `/Charge/ongrid`
- 统计报表
  - 发电量统计 `/Statistical/powerGeneration`
- 系统配置
  - 电价配置 `/SysConfig/electricityPrice`
  - 购电方信息 `/SysConfig/gridConnection`
- 系统管理
  - 结算组织 `/System/settlementOrgan`
  - 账号管理 `/System/account`
  - 角色管理 `/System/role`

菜单顺序、名称、层级均与线上一致。组串信息、实时监测、告警统计、工单统计、收益统计、减排统计、发电曲线、上网电价、操作日志、登录日志因当前账号无权限，已从菜单隐藏，但保留路由和页面，可直接通过 URL 访问。

## 页面清单

| 页面 | 路径 | 实现 |
| --- | --- | --- |
| 电站列表 | `/PowerStation/powerStationList` | 名称筛选 + 3 列电站卡片 + 9 条/页分页 + 查看/编辑/同步/删除 + 新建电站表单 |
| 设备列表 | `/PowerStation/device` | 6 项筛选 + 计量表/逆变器/环境监测仪页签 + 状态点 + 工具栏 + 设备表格 + 新建/编辑页 |
| 设备信息 | `/PowerStation/device/edit/:id` | 基本信息表单：设备类型、名称、电站、SN（生成）、型号、区域、表类型、采集频率、通讯/使用状态、状态 |
| 设备监测 | `/PowerStation/deviceMonitor` | 左侧电站/设备分类 + 右侧设备总览、实时/历史页签、分时电量卡片、摄像头/市电/机器人面板 |
| 用电量确认单 | `/Charge/energy` | 7 项筛选 + 状态分段 + 1084 条确认单卡片 + 查看/编辑/生成/核对/提醒/下载 + 9 条/页分页 |
| 电费账单 | `/Charge/billing` | 筛选 + 状态分段 + 25 条账单卡片（尖/峰/平/谷、实缴电费、提醒确认）+ 9 条/页分页 |
| 账龄统计 | `/Charge/aging` | 筛选 + 批量更新 + 账龄表格（操作：更新） |
| 违约金管理 | `/Charge/liquidated` | 筛选 + 违约金设置/生成违约金 + 违约金表格（查看/编辑） |
| 计费管理 | `/Charge/setting` | 筛选 + 182 条计费配置表格（操作：设置） |
| 上网电量结算统计 | `/Charge/ongrid` | 筛选 + 新建/批量确认 + 结算表格（编辑/确认） |
| 发电量统计 | `/Statistical/powerGeneration` | 电站/单位（日/月/年）/日期 + 24 小时明细表 + 柱线组合图 + 收起 + 全屏 |
| 电价配置 | `/SysConfig/electricityPrice` | 执行月份/应用区域筛选 + 两部制/单一制 + 电压等级页签 + 批量删除 + 新建/编辑 |
| 购电方信息 | `/SysConfig/gridConnection` | 电站筛选 + 购电方表格 + 新建/编辑/删除 |
| 结算组织 | `/System/settlementOrgan` | 名称筛选 + 12 条组织表格 + 新建/编辑/删除 |
| 账号管理 | `/System/account` | 用户名称/手机号码/状态/电站筛选 + 角色页签 + 新建/编辑/重置密码/删除 |
| 角色管理 | `/System/role` | 名称筛选 + 5 条角色表格 + 新建/编辑/删除 + 列设置/导出 |
| 组串信息（隐藏） | `/PowerStation/string` | 筛选 + 批量同步 + 异常组串 + 多选表格 |
| 实时监测（隐藏） | `/PowerStation/RealTimeMonitoring` | 电站/设备树 + KPI + 功率曲线 + 电量构成 + 设备信息 |
| 告警统计（隐藏） | `/Statistical/alarm` | 指标卡 + 类型柱状图 + 等级饼图 + 告警明细 |
| 工单统计（隐藏） | `/Statistical/workOrder` | 指标卡 + 类型/状态图 + 工单明细 |
| 收益统计（隐藏） | `/Statistical/earning` | 指标卡 + 收益趋势 + 收益构成 + 收益明细 |
| 减排统计（隐藏） | `/Statistical/emissionReduction` | 指标卡 + 减排趋势 + 地区分布 + 减排明细 |
| 发电曲线（隐藏） | `/Statistical/curve` | 365 天发电曲线 + 计算说明 |
| 上网电价（隐藏） | `/SysConfig/onlinePrice` | 省份/电价表格 + 新建 |
| 操作日志（隐藏） | `/System/log/action` | 操作人/IP 筛选 + 日志表格 |
| 登录日志（隐藏） | `/System/log/login` | 登录账号/IP 筛选 + 日志表格 |

## 文件结构

```
src/views/power-station/
├── list/                         # 电站列表（index.vue / station-tile.vue / seed.ts）
├── device/                       # 设备监测、实时监测、设备信息
├── charge/                       # 用电量确认单、电费账单（卡片页）
├── stat/                         # 发电量统计（power-generation.vue / power-table.vue）
├── pages/                        # 本次逐页重建的表格式页面
│   ├── device-list/              # 设备列表
│   ├── charge-aging/             # 账龄统计
│   ├── charge-liquidated/        # 违约金管理
│   ├── charge-setting/           # 计费管理
│   ├── charge-ongrid/            # 上网电量结算统计
│   ├── config-price/             # 电价配置
│   ├── config-grid/              # 购电方信息
│   ├── system-organ/             # 结算组织
│   ├── system-account/           # 账号管理
│   └── system-role/              # 角色管理
├── components/                   # 通用页面组件
│   ├── filter-bar.vue            # 查询筛选栏
│   ├── list-page-view.vue        # 表格页外壳（页签、工具栏、分页、选择）
│   ├── stat-page-view.vue        # 统计页外壳
│   ├── chart-card.vue            # ECharts 卡片
│   └── metric-card.vue           # 指标卡
├── config/                       # 隐藏页仍使用的旧配置
├── mock/common.ts                # 组织、电站、设备、用户、月份等公共 mock
├── mock/devices.ts               # 设备列表/设备信息共用设备数据
├── table-page.vue                # 隐藏表格页路由入口
└── stat-page.vue                 # 隐藏统计页路由入口
```

新增页面均为独立目录，配置、mock 数据、弹窗、校验与交互收敛在各自 `index.vue` 内，不修改共享组件；路由统一在 `src/router/routes/modules/power-station.ts` 挂载。

## 逐页重建说明

本轮以真实账号逐页截图、DOM 与接口返回为证据，重新实现 15 个可见菜单页：

- **电站列表**：182 条真实电站数据，3 列卡片，首屏 9 条与源站逐条一致；新建/编辑/详情/删除/同步可用。
- **设备列表**：补齐「计量表 / 逆变器 / 环境监测仪」页签、`状态/状态` 双列（圆点 + 使用状态）、离线/更换时间列，工具栏导出/刷新/密度/列设置可用；新建/编辑跳转设备信息页。
- **设备监测**：还原左侧电站与设备分类、右侧设备总览与分时电量、摄像头/市电/机器人面板；实时与历史页签可切换。
- **用电量确认单**：第一页 9 条按真实数据逐条复刻（清众数谷 / 山西和利科技印务，2026-05 ~ 2026-09），保留 1084 条总量与 121 页；卡片斜角状态、差异比例、核对人/时间、生成与核对流程完整。
- **电费账单**：9 条首屏数据与源站一致（尖/峰/平/谷、实缴电费），状态角标、提醒确认、查看/下载/删除可用。
- **账龄统计 / 违约金管理 / 计费管理 / 上网电量结算统计**：按源站筛选、表头、按钮、分页与操作列重建；计费管理 182 条、上网电量 16 列与批量确认/新建弹窗均可用。
- **发电量统计**：默认 2026-10-26、山西和利科技印务、24 小时数据合计 1160 kWh；浅蓝表头、横向滚动、右侧固定合计列、柱线组合图、单位切换、收起/展开、全屏均可用。
- **电价配置**：源站该账号为空表；本地按真实字段构造 38 条演示数据，保留空状态、电压页签、两部制/单一制切换、批量删除、新建/编辑。
- **购电方信息**：2 条真实电站记录，表头 9 列，新建/编辑/删除可用。
- **结算组织**：12 条组织数据，名称筛选、新建/编辑/删除、导出/列设置可用。
- **账号管理**：角色页签（系统管理员/基本角色/小程序用户/全部权限角色/仅发电量角色）、账号表格、新建/编辑/重置密码/删除可用。
- **角色管理**：5 条真实角色，名称筛选、新建/编辑/删除、列设置/导出可用。

## 实测修正记录

- 菜单顺序改为「电站管理 → 电费管理 → 统计报表 → 系统配置 → 系统管理」，并将「设备监控」更正为「设备监测」、「并网信息」更正为「购电方信息」。
- 按账号权限隐藏 10 个无权限菜单，但保留路由。
- 电站列表由早期表格改为源站的 3 列卡片 + 9 条/页分页 + 新建/编辑/详情弹窗。
- 设备列表补充页签、双状态列、设备信息页，并接入真实 24 条设备数据。
- 用电量确认单、电费账单改为源站的卡片结构：斜角状态带、字段布局、底部合计、图标操作、9 条/页分页。
- 用电量确认单第一页数据由通用 mock 改为真实 9 条（含电量、差异、生成/核对时间），并统一结算组织为山西广粤新能源有限公司。
- 设备监测改为左侧电站/设备分类、右侧指标与图表的监测布局。
- 发电量统计改为「筛选 + 24 小时明细表 + 柱线组合图」，补齐真实日数据与全屏。
- 账号管理补充角色页签、用户名称/手机号码/状态/电站筛选及线上表头。
- 电价配置改为「执行月份/应用区域 + 两部制 + 电压等级页签 + 批量删除」。
- 账龄统计操作改为「更新」，计费管理操作改为「设置」，上网电量结算统计补充「确认」操作。
- 顶部栏补充当前能源公司「山西广粤新能源有限公司」，与线上一致。

### UI 间距统一

- **筛选栏**：宽屏（≥1024px）把「重置 / 查询」固定到筛选卡右上角，不再单独占一行；筛选卡高度约 80～132px，内边距 24px、字段行距 20px，筛选项与按钮顶部对齐。
- **移动端筛选**：标签左置、控件右置，单行 32px；筛选卡内边距 16px，字段间距 14px；设备列表筛选卡约 370px、账号管理约 266px，比最初的全宽标签布局明显紧凑，同时保留可点区域。
- **列表工具栏**：刷新/密度/列设置图标与页签同一行；无页签时与批量操作按钮同一行；头部高度 48～64px，表格上方不再出现空白带。
- **表格密度**：表头与数据行上下内边距 12px，行高约 48px；分页区上下 16px。
- **表格卡内边距**：表格左右各留 16px（移动端 12px），不再贴住卡片边缘；分页区与表头保持同一左右基线。
- **页面留白**：列表页内容区宽屏 20px，筛选卡与表格卡间距 24px（移动端 20px）。
- **批量操作**：账龄统计、违约金管理、结算组织等页的左侧按钮与右侧图标同排，底部保留 12px 呼吸空间。
- **设备监测**：设备概览卡与下方实时数据卡之间增加 16px 间距；左右面板间距 20px，设备卡内边距 12/14px。
- **统计页**：发电量统计移动端页面边距改为 16px，筛选字段间距 30px→20px，按钮区上边距 52px→20px。
- 重新截取 15 个页面的桌面截图，并在 1600 / 1024 / 390 三档宽度检查无按钮重叠、无页面级横向溢出。

## 数据说明

- 全部为本地 mock，不依赖后端；页面内查询、分页、勾选、新建、编辑、删除、状态切换、导出均可直接操作。
- 真实首屏数据已逐条对齐的页面：电站列表、设备列表、用电量确认单、电费账单、发电量统计、购电方信息、结算组织、账号管理、角色管理。
- 源站为空表、本地补演示数据的页面：电价配置（已在页面研究文档中注明）。
- 各页数据与字段说明见 `docs/research/aofeine/pages/*.md`。

接入真实后端时：

1. 表格页：保留页面组件与交互，把各页 `rows` / `createRows()` 替换为接口返回，并把客户端筛选改为请求参数。
2. 卡片页：替换 `energy.vue` / `billing.vue` 内的 `buildRecords()` 数据源。
3. 统计页：替换 `power-generation.vue` 的 24 小时数组，图表继续使用 `@vben/plugins/echarts`。

## 开发与验证

```bash
pnpm dev
pnpm typecheck
pnpm build
```

当前验证地址：<http://localhost:5670/PowerStation/powerStationList>。

- `pnpm build` 通过（Vite 产物输出至 `dist/`）。
- `pnpm typecheck` 中本模块页面无错误；仓库自带 `packages/**` 存在既有 Vue 3.5 / TypeScript 6 类型告警。
- 15 个可见页面在 1600×1000 与 390×844 下逐一渲染验证：无 pageerror、无 console error、无页面级横向溢出；宽表格在自身容器内横向滚动。
- 移动端：卡片页单列、筛选纵向、表格页保留横向滚动，分页换行。

## 页面截图

### 电站列表
![电站列表](screenshots/station-list.png)

### 设备列表
![设备列表](screenshots/device-list.png)

### 设备信息
![设备信息](screenshots/device-create.png)

### 设备监测
![设备监测](screenshots/device-monitor.png)

### 用电量确认单
![用电量确认单](screenshots/charge-energy.png)

### 电费账单
![电费账单](screenshots/charge-billing.png)

### 账龄统计
![账龄统计](screenshots/charge-aging.png)

### 违约金管理
![违约金管理](screenshots/charge-liquidated.png)

### 计费管理
![计费管理](screenshots/charge-setting.png)

### 上网电量结算统计
![上网电量结算统计](screenshots/charge-ongrid.png)

### 发电量统计
![发电量统计](screenshots/stat-power.png)

### 电价配置
![电价配置](screenshots/config-price.png)

### 购电方信息
![购电方信息](screenshots/config-grid.png)

### 结算组织
![结算组织](screenshots/system-organ.png)

### 账号管理
![账号管理](screenshots/system-account.png)

### 角色管理
![角色管理](screenshots/system-role.png)
