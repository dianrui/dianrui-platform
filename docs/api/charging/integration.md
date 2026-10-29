# 营帐平台前端接入说明

> 目标：把 `aofeine-yz` 从本地 seed/mock 数据切换为 `https://public.aofeine.com` 的真实营帐接口。
> 接口清单见 [`README.md`](./README.md)，机器可读清单见 [`endpoints.json`](./endpoints.json)。

## 一、架构

```
浏览器 ──/api/*──────────► Vite dev proxy ──► https://public.aofeine.com/api/*
        ──/auth-server/*─► Vite dev proxy ──► https://public.aofeine.com/auth-server/*
```

| 项 | 说明 |
| --- | --- |
| 代理 | `vite.config.ts`：`/api`、`/auth-server` → `VITE_PROXY_TARGET`（默认 `https://public.aofeine.com`） |
| Mock | `.env.development` 中 `VITE_NITRO_MOCK=false`，Nitro Mock 不再拦截 |
| 接口前缀 | `VITE_GLOB_API_URL=/api`（生产环境由 Nginx 反代同名路径） |
| 鉴权 | `Authorization: <accessToken>`，**不带 `Bearer`**（`src/api/request.ts` 的 `formatToken`） |
| 认证客户端 | `authRequestClient`（baseURL 为空），用于 `/auth-server/doLogin|doLogout` |
| 响应解包 | 统一响应 `{code,success,msg,total,data}`，默认返回 `data`；需要 `total` 时传 `{ responseReturn: 'body' }` |

## 二、登录链路

1. 登录页选择平台（`charging` / `oam`），提交手机号 + 密码；
2. `loginApi` → `POST /auth-server/doLogin`，body `{username,password,loginType:'sys',platform}`；
3. 拿到 `accessToken`（24h）写入 access store；
4. 并行拉取 `getLoginDetail`（用户信息）与 `getMenuForTree`（权限码）；
5. 退出调用 `POST /auth-server/doLogout`，服务端立即失效 token（已实测）。

## 三、接口客户端

`src/api/charging/index.ts` 由 `docs/api/charging/endpoints.json` 自动生成，共 **176** 个函数：

- 命名：模块 + 动作，如 `powerStationPage`、`billingSelectBilling`、`agingStatisticsPage`；
- GET：`fn(params?, config?)`；POST：`fn(data?, params?, config?)`；
- 路径参数（`{id}`/`{uuid}`）作为第一个入参：`fn(id, ...)`；
- 分页统一走 `src/api/charging/helpers.ts` 的 `fetchPage(fetcher, params, mapper)`，返回 `{items,total}`。

## 四、页面接入状态

> 以下均为 2026-10-29 用账号 `13632465318` 在浏览器里真实登录后逐页核对的结果。

| 页面 | 路由 | 状态 | 真实数据量 | 主要接口 |
| --- | --- | --- | --- | --- |
| 电站列表 | `/PowerStation/powerStationList` | ✅ 已接 | 182 条 | `power_station/page|Add|update|deleteById`、`huawei_device/syncDeviceSn` |
| 设备列表 | `/PowerStation/device` | ✅ 已接 | 计量表 4 / 逆变器 1040 | `device_management/page|deleteById` |
| 设备新建/编辑 | `/PowerStation/device/edit/:id` | ✅ 已接（编辑） | 详情 + 变比动态属性 | `device_management/selectById|update|add|update/value|add/value` |
| 设备监测 | `/PowerStation/deviceMonitor` | ✅ 已接（实时） | 57 台设备（示例电站） | `getPowerStationList`、`getDeviceByStation`、`getRealTimeGaugeTable`、`getRealTimeDev` |
| 电费账单 | `/Charge/billing` | ✅ 已接 | 25 条 | `billing/selectBilling|selectBillingById|generateBills|billPush|billReSign|systemConfirmBill|deleteBillsById|getBillsPdf` |
| 用电量确认单 | `/Charge/energy` | ✅ 已接 | 1084 条 | `energyConfirmation/selectEnergyConfirmation|selectEnergyById|generatingEnergy|updateGaugeEnergy|checkingEnergy|deleteEnergy|showGaugeEnergy` |
| 账龄统计 | `/Charge/aging` | ✅ 已接 | 26 条 | `aging_statistics/page|update|updateBatch|exportAgingExcel` |
| 违约金管理 | `/Charge/liquidated` | ✅ 已接 | 0 条（未生成） | `liquidated/listQuery|insert|update|update_clearLiquidated`、`liquidatedSetting/*` |
| 上网电量结算 | `/Charge/ongrid` | ✅ 已接 | 1 条 | `gridConnectionStatement/select|generate|Save|update|confirmedStatus|updateBatchConfirmedStatus` |
| 电价配置 | `/SysConfig/electricityPrice` | ✅ 已接 | 0 条（账号无数据） | `electricityPrice/*`、`electricityType/*` |
| 购电方信息 | `/SysConfig/gridConnection` | ✅ 已接 | 2 条 | `gridConnection/select|insert|update|delete|getOrganizaionName` |
| 账号管理 | `/System/account` | ✅ 已接 | 系统管理员 1 / 基本角色 2 / 全部权限 2 / 仅发电量 1 | `accountManager/selectAccount(roleId 必填)|dataEcho|insert|update|deleteById|resetPassword|duplicateQuery` |
| 角色管理 | `/System/role` | ✅ 已接 | 5 条 | `role/selectRole|selectRoleInfoById|insertRole|updateRole|deleteRole` |
| 结算组织 | `/System/settlementOrgan` | ✅ 已接 | 1 条 | `SettlementOrgan/selectOrgan|insertOrgan|updateOrganName|deleteByIds` |
| 计费管理 | `/Charge/setting` | ✅ 已接 | 182 条（当前账号多数字段为空） | `charging/selectCharging|selectChargingById|updateCharging|selectAllSettlementOrgan` |
| 上网电价 | `/SysConfig/onlinePrice` | ✅ 已接 | 0 条（账号无数据） | `onlinePrice/selectOnlineprice|deleteOnlineprice|getAllProvince` |
| 发电量统计 | `/Statistical/powerGeneration` | ✅ 已接（月/年） | 月 31 天、年 12 个月 | `getPowerGenerationHistory`；`granularity=day` 后端返回 `data:null`，日视图暂无数据 |
| 操作日志 | `/System/log/action` | ✅ 已接 | 12 万+ 条 | `log/selectLog` |
| 登录日志 | `/System/log/login` | ✅ 已接 | 5 条 | `loginLog/selectLoginLog` |
| 组串信息 | 隐藏菜单 | ⚠️ 仍为本地 | — | 配置驱动表格页，尚未服务端分页 |
| 设备监测·历史监控 | `/PowerStation/deviceMonitor` 历史页签 | ✅ 已接 | 160 个点/日（逆变器） | `getHistoryGaugeTable|getHistoryDev`（`deviceParameterEnum` 大写枚举） |

## 五、后端现状（2026-10-29 实测）

| 服务 | 状态 |
| --- | --- |
| `aofei-system-setting` 的 `charging/*`、`onlinePrice/*` | 已恢复；期间偶发 500，页面请求失败会提示并保留空列表 |
| `aofei-bank` | 503，`Unable to find instance` |
| `aofei-account-manager` 账号列表 | 必须带 `roleId`，否则 `total=0` |
| `statistic/PowerGeneration/getPowerGenerationHistory` | `day` 粒度返回 null，`month/year` 正常 |
| 其余营帐服务 | 正常 |

## 六、本地运行

```bash
pnpm dev        # http://127.0.0.1:5666
# 登录：13632465318 / 13632465318，平台选「光伏营账平台」
```

生产部署需在 Nginx 增加：

```nginx
location /api/         { proxy_pass https://public.aofeine.com/api/; }
location /auth-server/ { proxy_pass https://public.aofeine.com/auth-server/; }
```

## 七、技术债 / 后续建议

1. `pages/charge-aging/server-list-page.vue` 与 `components/server-list-page.vue` 是同一套服务端分页壳的两个变体（history 原因），后续可合并。
2. 共享组件 `components/list-page-view.vue` 仍是纯前端过滤/切片，尚未升级为服务端分页模式。
3. 各页面 `api.ts` 里的字段映射与枚举转换建议逐步沉淀为 `src/api/charging/mappers.ts`。
4. 写接口（新增/编辑/删除/审核/确认）均按源站 chunk 中的真实 payload 构造，但因避免污染账号数据，未做真实写入验证，上线前建议用测试租户逐条回归。




