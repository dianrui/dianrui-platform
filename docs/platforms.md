# 双平台合并说明

当前项目同时承载两套业务平台，共用本项目的 Vben 基础设施、主题、适配器和通用组件，但业务代码按平台分开维护。

## 平台定义

| 平台 | 值 | 首页 | 业务范围 |
| --- | --- | --- | --- |
| 光伏营账平台 | `charging` | `/PowerStation/powerStationList` | 电站营账、电费结算、电价与系统配置 |
| 光伏运维平台 | `oam` | `/PowerStation/powerStation` | 电站看板、设备/组串监测、诊断分析、运维工单 |

## 登录

登录页 `/auth/login` 增加「登录平台」选择：

- 选择平台后才会进入对应的首页和菜单。
- 平台值保存在 `localStorage` 的 `aofeine-platform`。
- 顶部用户菜单提供「切换到光伏运维平台 / 光伏营账平台」，切换会整页刷新并重新生成对应平台路由。
- 两个平台共用账号体系；开发环境可使用演示账号 `vben / 123456`。
- 认证接口已兼容原始 `aofeine` 后端的 `code: 200` 与 Vben mock 的 `code: 0`。

## 代码边界

### 营账平台（charging）

```
src/views/power-station/          # 营账页面
src/router/routes/modules/power-station.ts
```

现有营账页面、卡片、表格壳和自定义样式保持原样。

### 运维平台（oam）

```
src/views/oam/                    # 运维页面
src/api/oam/                      # 运维接口
src/components/oam/               # 运维专用控件（table-toolbar）
src/router/routes/modules/oam/    # 运维路由
apps/backend-mock/api/aofei-*/    # 运维 mock 接口
apps/backend-mock/utils/aofei-*.ts
```

运维页面保留源项目的业务逻辑和接口路径，但复用本项目的：

- `@vben` 布局、主题、权限、i18n、请求客户端。
- `src/adapter/form`、`src/adapter/vxe-table`。
- 当前项目的 Ant Design Vue / Vben 组件风格。

没有把源项目的 `layout`、`adapter`、`preferences`、`request` 等基础设施复制进来。

### 运维表格页统一外壳

运维平台中带筛选和表格的页面统一使用：

```
src/views/oam/components/table-page-layout.vue
```

该外壳复用营账平台的视觉规则：

- 独立的白色筛选卡，24px 内边距，按钮右对齐；输入框标签在左。
- 独立表格卡，表格左右各留 16px（移动端 12px）。
- 浅蓝渐变表头、48px 左右行高、分页贴底。
- 筛选卡与表格卡间距 24px（移动端 20px）。

已接入的页面包括账号管理、角色管理、结算组织、设备列表、组串信息、工单管理、巡检记录、发电量统计、电站分析、异常组串派单。

运维平台「设备列表」的设备类型改为表格卡顶部页签（逆变器 / 计量表 / 气象站 / 市电监测 / 摄像头 / 干刷机器人），页头「新建设备」左侧新增「获取逆变器」，进入按源站 `/PowerStation/huawei/device` 克隆的三步向导（选择电站 → 获取逆变器 → 生成逆变器），详见 [research/aofeine/pages/huawei-device.md](research/aofeine/pages/huawei-device.md)。

「统计报表」下的「发电曲线」（`/Statistical/curve`）按源站重建为「选择电站（省份懒加载树，最多 10 个）+ 时间 + 查询」布局，折线图复刻 G2Plot 观感（图例、kWh 轴、每 21 个点一个数值标签），接口沿用 `getStationNumberByProvince`、`listQueryByProvince`、`PowerGeneration/curve`，详见 [research/aofeine/pages/statistical-curve.md](research/aofeine/pages/statistical-curve.md)。

「运维目标报表」（`/Statistical/operationsObjectivesReport`）与「运维目标看板」（`/Statistical/operationAndMaintenanceTargetPanel`）按源站克隆：报表为 47 列月度目标 / 完成 / 达成率明细（左右冻结列、排序、导出），看板为「整体 → 省 → 电站」折叠面板，含 12 个月目标 / 完成柱线图、环形成功率、同比与情况说明。数据来自 2026 年 333 个真实电站的月度目标种子，接口沿用源站 `powerStationProductionPlanning` 路径。细节与差距见 [research/aofeine/pages/statistical-objectives.md](research/aofeine/pages/statistical-objectives.md)。

「实时监测」（`/PowerStation/RealTimeMonitoring`）按源站重建为「省/市/电站/设备类型/设备」五级设备树 + 设备信息 + 实时数据/历史监控页签：计量表为四张电量卡，逆变器为直流表 / DC-AC 示意 / 交流表，历史监控含 13（逆变器）/ 18（计量表）项指标页签、日期查询、导出、密度与列设置、表格分页与曲线。接口沿用源站路径 `getPowerStationDeviceTree`、`getSiteTreeDeviceList`；设备型号 / 额定输出功率 / 当日有效利用时长取自 `getDeviceBySn`（设备树节点不含这些字段），历史接口返回按 `category` 分组的曲线数组，一条曲线一列。细节与差距见 [research/aofeine/pages/realtime-monitoring.md](research/aofeine/pages/realtime-monitoring.md)。

电站清洗分析因包含「地区树 + 指标卡 + 表格」的专用布局，保留页面自身布局；其表格视觉仍使用营账平台的浅蓝表头与行高。

## 路由隔离

路由顶层通过 `meta.platform` 标记所属平台：

```ts
meta: {
  platform: 'oam',
  title: '运维管理',
}
```

`src/router/guard.ts` 在生成动态路由前按当前平台过滤：

```ts
const platformRoutes = accessRoutes.filter((route) => {
  const routePlatform = route.meta?.platform;
  return !routePlatform || routePlatform === activePlatform;
});
```

因此：

- 两个平台可以保留各自原来的 URL（`/PowerStation/device`、`/System/account` 等）。
- 同一时间只会注册一个平台的同名路由，不会冲突。
- 共享的 `Profile` 等路由不带 `platform`，两个平台都可以访问。

## 开发

启动前端：

```bash
pnpm dev
```

启动本项目 mock（端口 5320）：

```bash
pnpm -C apps/backend-mock start
```

登录页选择平台后进入对应首页。运维平台的设备、工单、诊断分析页面依赖 `apps/backend-mock/api/aofei-*` 接口。

## 验证

- `pnpm typecheck`：本模块页面无错误（仓库既有 `packages/**` 类型告警除外）。
- `pnpm build`：通过。
- 已用 Playwright 验证：
  - 营账平台登录后只出现营账菜单。
  - 运维平台登录后只出现运维菜单，并可正常加载电站看板、设备、组串、实时监测、工单、诊断、统计和系统管理页面。
  - 顶部平台切换可以刷新到另一平台首页。

## 截图

### 登录选择平台

![登录选择平台](screenshots/login-platform.png)

### 光伏运维平台首页

![光伏运维平台首页](screenshots/oam-dashboard.png)

### 实时监测（运维平台）

![实时监测](screenshots/realtime-monitoring.png)

设备历史监控（逆变器，发电量三列：时间 / 累计发电量 / 当日发电量）：

![实时监测历史监控](screenshots/realtime-monitoring-history.png)

逆变器实时数据（型号、额定输出功率、20 路 PV 与 AC 三线六行）：

![逆变器实时数据](screenshots/realtime-monitoring-inverter.png)

历史曲线（发电量，400px 高、图例 + 底部滑块）：

![历史曲线](screenshots/realtime-monitoring-chart.png)

移动端：

![实时监测移动端](screenshots/realtime-monitoring-mobile.png)

### 统计报表 · 运维目标报表

![运维目标报表](screenshots/oam-objectives-report.png)

### 统计报表 · 运维目标看板

![运维目标看板](screenshots/oam-objectives-panel.png)

### 统计报表 · 发电曲线

![发电曲线](screenshots/oam-statistical-curve.png)
