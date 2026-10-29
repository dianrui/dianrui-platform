# 奥飞新能源 · 光伏运维平台（OAM）接口分析报告

> 目标站点：<https://gfgj.aofeine.com>
> 分析账号：`13723611072`（角色：运维经理 / 租户：广东奥飞新能源有限公司）
> 分析方式：前端打包产物静态抽取 + 登录后逐页真实流量抓取（只读，未触发任何写操作）
> 分析时间：2026-10-29

---

## 0. 结论速览

| 项 | 结论 |
|---|---|
| 接口总数 | **371 个**（含 64 个带路径参数的接口） |
| 实测调用 | **97 个**（91 个成功、6 个返回 425 无权限） |
| 权限模型 | 接口级鉴权，无权限返回 `425 对不起,您没有权限`（HTTP 仍为 200） |
| 网关形态 | 单一域名 + `/api/{微服务名}/...` 前缀路由 |
| 鉴权方式 | 登录换 `accessToken`，之后每个请求带 `authorization: <token>`（裸 GUID，无 `Bearer`） |
| 登录接口 | `POST /auth-server/doLogin`（**不在 `/api` 下**） |
| 统一信封 | `{ code, success, msg, total, data }`，HTTP 状态码几乎恒为 200 |
| 分页 | `current` / `pageSize`，总数在信封 `total` |
| 有效期 | `expiresIn = 86400`（24h），无 refresh token，过期重登 |

**接入可行性**：纯 HTTP 即可完成登录与全部数据读取，无需浏览器/验证码/签名。适合做服务端对接。

---

## 1. 平台画像

- **产品名**：光伏智能管家 / 光伏运维平台（OAM，`PMMS_PLATFORM = oam`）
- **前端**：UmiJS 4 + Ant Design Pro（React），多平台入口 `/user/login/:platform`（`oam` 运维、`charging` 充电、`rent` 租赁…）
- **后端**：Spring Boot / Spring Cloud（错误信息里可见 `com.aofei.constant.*`、`io.swagger.annotations`），按业务拆微服务，网关用服务名前缀路由
- **API 域名**：`gfgj.aofeine.com`；`www.aofeine.com/rootapi/`、`www.aofeine.cn/api/` 实测为**同一套网关**的别名，可互换
- **账号体系**：一个账号可属于多个租户/平台，token 与平台绑定；本次账号仅开通 `oam`

> **与营帐平台的关系**：`public.aofeine.com`（光伏营帐/计费，登录 `platform=charging`）与本平台共用同一套 `auth-server` 认证和 `/api/aofei-*` 微服务，差异只在启用的菜单与账号权限。仓库内已有营帐平台分析见 [`charging/README.md`](./charging/README.md)，两套文档的接口可以互相印证。
>
> 本文清单是从**运维平台前端产物**里抽出的全量接口（含部分未对当前账号开放的计费/租赁/财务模块），因此数量多于「运维平台实际可见菜单」。

---

## 2. 入口与域名

| 用途 | 地址 |
|---|---|
| 运维平台登录 | `https://gfgj.aofeine.com/user/login/oam` |
| 登录后首页 | `/PowerStation/platformHomepage` |
| 接口基址 | `https://gfgj.aofeine.com`（`/api/...`、`/auth-server/...`） |
| 备用基址 | `https://www.aofeine.com/rootapi/`、`https://www.aofeine.cn/api/` |
| 微信扫码登录 | `open.weixin.qq.com` + 本地 `localhost.weixin.qq.com:13xxx/14xxx/api/check-login` 轮询（浏览器方案，服务端对接可忽略） |

---

## 3. 鉴权（接入核心）

### 3.1 登录

```http
POST /auth-server/doLogin HTTP/1.1
Host: gfgj.aofeine.com
Content-Type: application/json

{"username":"13723611072","password":"<PASSWORD>","loginType":"sys","platform":"oam"}
```

响应：

```json
{
  "code": 200, "success": true, "msg": "ok", "total": null,
  "data": {
    "serverIp": "gfgj.aofeine.com",
    "ip": "https://www.aofeine.com/rootapi/",
    "port": 6009,
    "accessToken": "b21ebcaf-180d-40b0-91a4-c4ef106d140a",
    "expiresIn": 86400,
    "active": true,
    "isFirstLogin": false
  }
}
```

- `accessToken` 是 **GUID 字符串**，有效期 24h
- 前端把它写进 `localStorage.PMMS_WEB_TOKEN`，把平台写进 `localStorage.PMMS_PLATFORM`
- `data.ip` / `data.port` 是服务端回传的备用接入信息（老网关）

### 3.2 调用业务接口

```http
GET /api/aofei-manager/loginUser/getLoginDetail HTTP/1.1
Host: gfgj.aofeine.com
authorization: b21ebcaf-180d-40b0-91a4-c4ef106d140a
```

要点：

- 头名是小写 `authorization`，值**直接是 token**，不要加 `Bearer `
- 无 Cookie 依赖；无签名、无时间戳、无 nonce
- 文件下载走 `?token=<token>` 查询参数（见 §4.5）

### 3.3 鉴权失败与登出

| 场景 | 返回 |
|---|---|
| 未带 / 无效 token | `{"code":401,"success":true,"msg":"NotLogin","data":null}`（HTTP 200） |
| 无该功能权限 | `{"code":425,"success":false,"msg":"对不起,您没有权限"}` |
| 参数错误 | `{"code":-1,"success":false,"msg":"参数有误","data":[{field,message}]}` |
| 登出 | `POST /auth-server/doLogout`，header 带 token，返回 `code:200`；**调用后 token 立即失效** |

> 注意 `code:401` 时 `success` 仍是 `true`，判断登录态请以 `code` 为准。

### 3.4 找回密码 / 微信登录（同属 auth-server）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/auth-server/VerificationCode/sendCodeForResetPassword` | 发送重置密码验证码 |
| POST | `/auth-server/resetpassword` | 重置密码 |
| POST | `/auth-server/weXinLogin` | 微信登录换 token |
| POST | `/auth-server/weXinPlatform/getAccessToken/{code}` | 微信开放平台 code 换 token |

---

## 4. 通用约定

### 4.1 统一响应信封

```json
{ "code": 200, "success": true, "msg": "ok", "total": null, "data": {} }
```

| 字段 | 含义 |
|---|---|
| `code` | 业务码：`200` 成功、`401` 未登录、`425` 无权限、`-1` 参数错误 |
| `success` | 布尔，**不可靠**（401 时为 true） |
| `msg` | 提示文案 |
| `total` | 分页总数，非分页接口为 `null` |
| `data` | 业务数据，可能是对象、数组或 `null` |

### 4.2 分页

- 请求：`current`（页码，从 1 开始）+ `pageSize`
- GET 放在 query，POST 放在 body
- 响应：`total` 为总条数，`data` 为当前页数组

```http
GET /api/aofei-power-station/PowerStation/device_management/page?current=1&pageSize=10&title=
→ {"code":200,"total":2872,"data":[{...}]}
```

### 4.3 方法约定

- **查询/列表**：多为 `GET` + query
- **复杂查询、统计、导出、批量操作**：`POST` + JSON body
- 同一个“查询”在不同服务里风格不统一，以清单中的方法为准

### 4.4 时间与编码

- 日期：`yyyy-MM-dd`；月份：`yyyy-MM` 或 `yyyy-MM-01`
- 时间戳：`yyyy-MM-dd HH:mm:ss`
- 数字型指标（发电量、容量）常以**字符串**返回，接入时需自行转 `decimal`
- 编码 UTF-8；路径里的中文/文件名会 URL 编码

### 4.5 文件下载 / 上传

- 下载：`GET /api/aofei-system/download/{yyyy-MM}/{type}/{filename}?token=<token>`，返回二进制（`image/jpeg`、`application/pdf` 等）
- 业务导出：`.../getBillsPdf/{id}`、`.../getOrderPdf/{id}`、`.../getRentFile/{id}` 等（见清单，多为 POST/GET 返回流）
- 上传：`.../uploadFile`、`.../parse/csv` 等，`multipart/form-data`

---

## 5. 接口全景（按微服务）

| 微服务前缀 | 业务域 | 接口数 | 已实测 |
|---|---|---:|---:|
| `aofei-power-station` | 电站、设备、组串、实时监测、发电计划 | 89 | 32 |
| `aofei-energy-benefits` | 收益、电量确认、结算、账单、并网 | 66 | 6 |
| `aofei-system` | 账户/角色/组织/字典/日志/文件 | 51 | 16 |
| `aofei-work-order` | 工单、消缺、巡检、组串维护、时间线 | 34 | 5 |
| `aofei-system-setting` | 电价、并网、结算主体、周期、账单模板 | 28 | 3 |
| `aofei-diagnostic-analysis` | 清洗分析、组串健康、报告、区域分析 | 18 | 4 |
| `aofei-statistic` | 发电量、告警、工单、收益、曲线、减排 | 18 | 6 |
| `aofei-charg` | 租赁配置、租金账单 | 16 | 0 |
| `aofei-online-monitor` | 设备实时数据、能量流、天气预测 | 15 | 11 |
| `aofei-clean-drone` | 无人机航线/视频、清洗 | 13 | 3 |
| `aofei-alarm` | 故障类型、告警分级、映射 | 11 | 4 |
| `auth-server` | 登录/登出/微信/找回密码 | 6 | 2 |
| `aofei-weather` | 天气、AI 发电建议 | 3 | 2 |
| `aofei-manager` | 登录态、菜单树 | 2 | 2 |
| `aofei-bank` | 银行流水 | 1 | 1 |
| **合计** | | **371** | **97** |

完整逐条清单见 [`inventory.md`](./inventory.md)，机器可读见 [`endpoints.json`](./endpoints.json) / [`endpoints.csv`](./endpoints.csv)，可直接导入的集合见 [`postman_collection.json`](./postman_collection.json)。

> 说明：`aofei-charg`（租赁）、`aofei-bank`（银行流水）、`aofei-energy-benefits` 的账单/结算部分，以及 `aofei-system-setting` 的电价/结算主体，属于**营帐平台**的业务面；`gfgj` 部署里保留了这些路由与接口声明，但当前 `oam` 账号无权限（页面 403 / 接口 425）。做运维平台接入时可以只关注第 6 节列出的链路。

---

## 6. 关键业务链路（均已实测）

### 6.1 登录后首屏

```
POST /auth-server/doLogin                       → accessToken
GET  /api/aofei-manager/loginUser/getLoginDetail → 用户、租户、角色
GET  /api/aofei-manager/loginUser/getAllMenuList → 菜单树（含权限）
GET  /api/aofei-power-station/powerStationProductionPlanning/statistics
GET  /api/aofei-power-station/powerStationProductionPlanning/progress?accuracy=MONTH&month=2026-10-01
GET  /api/aofei-power-station/powerStationProductionPlanning/progress/operationManager?...
```

首屏 KPI 返回：

```json
{"code":200,"success":true,"msg":"ok","total":null,"data":{
  "stationNum":333,"installcapacity":"334134.63","energyKwh":"338302618.49",
  "energyKwhAsOfToday":"286838422.31","energyKwhMonth":"29027364.12",
  "progressAsOfToday":"0.9857","progressMonthAsOfToday":"0.9853"}}
```

### 6.2 电站 / 设备 / 组串

| 能力 | 接口 |
|---|---|
| 电站分页 | `GET /api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage?current&pageSize` |
| 电站树（按区域） | `GET /api/aofei-power-station/PowerStation/power_station/getPowerStationTree?areaLevel` |
| 电站详情 | `GET .../power_station/selectById/{id}`、`GET .../getStationByUuid/{uuid}` |
| 设备分页 | `GET /api/aofei-power-station/PowerStation/device_management/page?current&pageSize&title` |
| 设备型号字典 | `GET .../device_management/dynamictype` |
| 组串健康批次 | `GET .../string_management/getStringHealthBatchList` |
| 组串分析列表 | `GET .../string_management/v2/getPowerStationStringAnalysisList?siteUuid&stringHealthBatchId&stringHealthLevelList` |

### 6.3 实时监测

| 能力 | 接口 |
|---|---|
| 电站设备树 | `GET .../power_station/getPowerStationDeviceTree?areaLevel&query` |
| 站点设备列表 | `GET .../power_station/getSiteTreeDeviceList?siteUuid` |
| 设备实时数据 | `POST /api/aofei-online-monitor/app/power_device/getRealTimeDev` body `{devSN}` |
| 设备实时状态 | `GET /api/aofei-online-monitor/onLine_monitor/PhotovoltaicDevice/getRealTimeStatus/{sn}?sn=` |
| 组串/电表实时 | `GET /api/aofei-online-monitor/app/power_device/getRealTimeGaugeTable?devSN` |
| 能量流 | `POST /api/aofei-online-monitor/app/power_station/getEnergyFlowData` body `{stationUUID}` |
| 实时功率 | `GET /api/aofei-statistic/Statistic/PowerGeneration/v2/getRealTimePower` |
| 发电预测 | `POST /api/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi` body `{lat,lng,day}` |

### 6.4 告警与工单

| 能力 | 接口 |
|---|---|
| 告警故障类型分页 | `GET /api/aofei-alarm/fault/type/page?current&pageSize` |
| 告警映射分页 | `GET /api/aofei-alarm/fault/type/mapping/page?current&pageSize` |
| 告警转工单分页 | `GET /api/aofei-alarm/fault/message/orderPage?current&pageSize&status&ordered` |
| 告警计数 | `POST /api/aofei-alarm/Alarm/countAlarmFault` |
| 工单分页 | `GET /api/aofei-work-order/v2/workOrder/getWorkOrder?current&pageSize&workOrderType` |
| 工单时间线 | `GET /api/aofei-work-order/v2/workOrder/timeLine/site?siteUuid&date&current&pageSize` |
| 责任人/运维人 | `GET .../getResponsiblePerson?regionId`、`GET .../getOperationMan` |

> `workOrderType` 是 Java 枚举（如 `ALARM_LOSS_ORDER`、`INSPECTION_ORDER`、`STRING_UPHOLD_ORDER`），传错会返回 `code:-1` 并附带 Java 转换异常详情。

### 6.5 统计报表

| 能力 | 接口 |
|---|---|
| 发电量统计 | `GET .../PowerGeneration/getPowerGeneration?granularity&startTime&endTime&powerstationuuidlist`（`granularity=day\|month\|year`，`powerstationuuidlist` 为逗号分隔 uuid，缺电站时 500；返回 `data:[{dph,dphVo:[{date,powerstationname,time,dph}]}]`） |
| 发电量历史 | `GET /api/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory?dateTime&powerstationuuid&granularity` |
| 全站发电量 | `GET .../PowerGeneration/getAllPowerGenerationHistory?dateTime&granularity` |
| 月度电量 | `GET .../PowerGeneration/getEnergyMonth?date` |
| 减排统计 | `GET .../Statistic/EmissionReduction/getEmissionReduction?current&pageSize&granularity&startTime&endTime&district` |
| 地区列表 | `GET .../Statistic/EmissionReduction/getDistrict` |

### 6.6 组织 / 账号 / 字典

| 能力 | 接口 |
|---|---|
| 组织分页 | `GET /api/aofei-system/organization/selectOrganization?current&pageSize` |
| 账号分页 | `GET /api/aofei-system/accountManager/selectAccount?current&pageSize&roleId` |
| 角色列表 | `GET /api/aofei-system/accountManager/selectAllRole`、`GET .../role/selectRole` |
| 字典项 | `GET /api/aofei-system/system/dict/getKey/{code}`，如 `alarm_level`、`pv_type`、`roof_structure` |
| 字典树 | `GET .../system/dict/getKeyTreeByLevel?level&needValue&needChildren&code` |
| 操作日志 | `GET /api/aofei-system/log/selectLog?current&pageSize` |
| 登录日志 | `GET /api/aofei-system/loginLog/selectLoginLog?current&pageSize` |

---

## 7. 接入建议

### 7.1 最小接入流程

```text
1. POST /auth-server/doLogin            → 取 data.accessToken（缓存 24h）
2. 所有业务请求带 header: authorization = token
3. 遇 code=401 → 重新登录并重试一次
4. 遇 code=425 → 该账号无权限，不要重试
5. 分页接口统一带 current/pageSize，读 total
```

### 7.2 可直接运行的示例

```bash
# 1) 登录
TOKEN=$(curl -s -X POST 'https://gfgj.aofeine.com/auth-server/doLogin' \
  -H 'Content-Type: application/json' \
  -d '{"username":"13723611072","password":"<PASSWORD>","loginType":"sys","platform":"oam"}' \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).data.accessToken))")

# 2) 调业务接口
curl -s 'https://gfgj.aofeine.com/api/aofei-power-station/powerStationProductionPlanning/statistics' \
  -H "authorization: $TOKEN"
```

```js
// Node 18+ / fetch
const BASE = 'https://gfgj.aofeine.com';
async function login() {
  const r = await fetch(`${BASE}/auth-server/doLogin`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: '13723611072', password: process.env.AOFEI_PWD, loginType: 'sys', platform: 'oam' }),
  }).then(r => r.json());
  if (r.code !== 200) throw new Error(r.msg);
  return r.data.accessToken; // 24h
}

async function api(token, path, { method = 'GET', body, query } = {}) {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(query || {})) url.searchParams.set(k, v);
  const res = await fetch(url, {
    method,
    headers: { authorization: token, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(r => r.json());
  if (res.code === 401) throw new Error('TOKEN_EXPIRED');
  if (res.code === 425) throw new Error('NO_PERMISSION');
  if (res.code !== 200) throw new Error(`${res.code}: ${res.msg}`);
  return res;
}

const token = await login();
const kpi = await api(token, '/api/aofei-power-station/powerStationProductionPlanning/statistics');
console.log(kpi.data); // { stationNum, energyKwh, ... }
```

### 7.3 工程化注意事项

| 事项 | 建议 |
|---|---|
| token 存储 | 集中缓存（Redis/内存），按 `platform` 维度隔离；过期前 5~10 分钟主动重登 |
| 并发登录 | 同一账号多次登录会各自生成 token，互不踢下线（实测可行），但建议复用单例 |
| 账号权限 | 当前账号只有 `oam`，无 `charging/rent/finance/sysconfig` 权限（页面 403、接口 425），这些模块接入需另配权限 |
| 限流 | 平台无公开限流说明；轮询类接口（实时监测）建议 ≥10s 间隔 |
| 时间参数 | 一律按 `yyyy-MM-dd` / `yyyy-MM` 传，月份接口用 `month=2026-10-01` |
| 数值类型 | 电量/容量为字符串，需 decimal 解析，避免精度丢失 |
| 错误处理 | 以 `code` 判断，不要看 HTTP 状态（基本恒 200） |
| 域名容灾 | `gfgj.aofeine.com` / `www.aofeine.com/rootapi` / `www.aofeine.cn/api` 三套可切换 |
| 合规 | 该平台无公开 API 文档与授权协议，正式商用前建议与平台方确认授权与稳定性 SLA |

---

## 8. 覆盖度与风险

**已覆盖**

- 全部 94 个可访问前端路由（含 403 页）逐页抓包
- 完整前端 JS 产物静态抽取（109 个路由 chunk + 主包），拿到客户端声明的全部 371 个接口
- 登录/登出/失效/无权限/参数错误的真实响应

**未覆盖 / 需注意**

1. **写操作接口未实测**（新增、编辑、删除、审批、导出、上传）——为避免污染生产数据，只做了静态识别，参数名未知，接入前需逐个验证。
2. **权限受限模块**：`aofei-charg`（租赁，页面 403，接口未触发）、`aofei-energy-benefits` 中 4 个、`aofei-system-setting` 中 2 个返回 425，需要平台方开通权限后才能验证。
3. **参数名是抓包推断**，不是官方契约；部分字段可能必填但未出现在样例里。
4. **移动端 / 小程序** 可能还有独立接口（部分路径带 `/app/` 前缀，已包含在清单内），未单独验证。
5. 平台**无 OpenAPI/Swagger 文档**（`/doc.html`、`/v3/api-docs` 均回落到 SPA 首页）。

---

## 9. 本目录产物

| 文件 | 内容 |
|---|---|
| [`README.md`](./README.md) | 本报告：平台画像、鉴权、约定、链路、接入建议 |
| [`inventory.md`](./inventory.md) | 371 个接口逐条清单（方法/路径/说明/传参/读写/页面/实测状态） |
| [`endpoints.csv`](./endpoints.csv) | 同上，Excel 可直接打开的表格 |
| [`endpoints.json`](./endpoints.json) | 结构化接口数据（含请求/响应样例、抓包路径、返回码） |
| [`aofeine-oam.openapi.json`](./aofeine-oam.openapi.json) | OpenAPI 3.0，可导入 Apifox / Postman / Swagger UI |
| [`postman_collection.json`](./postman_collection.json) | Postman 集合：内置登录请求，token 自动写入集变量 |
| [`route-api-map.md`](./route-api-map.md) | 前端页面 ↔ 接口调用映射（94 个路由，含 403/404 标注） |

> 说明：本次仅产出分析文档，未修改仓库内任何业务代码。

