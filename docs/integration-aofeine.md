# 奥飞双平台接入说明（营帐 / 运维）

> 本文只描述**如何把本项目接到真实后端**，接口明细见 [`api/`](./api/)。
> 规则：**营帐平台用 `public.aofeine.com`，运维平台用 `gfgj.aofeine.com`**。

---

## 1. 平台 ↔ 后端对照

| 平台 | `platform` 参数 | 后端域名 | 请求前缀 | 首页 |
|---|---|---|---|---|
| 光伏营帐平台 | `charging` | `https://public.aofeine.com` | `/api`、`/auth-server` | `/PowerStation/powerStationList` |
| 光伏运维平台 | `oam` | `https://gfgj.aofeine.com` | `/oam/api`、`/oam/auth-server` | `/PowerStation/powerStation` |

浏览器里永远只看到同源地址，真实域名只出现在 dev server / 反向代理侧，因此**没有跨域问题，也不需要后端开 CORS**。

---

## 2. 请求链路

```
浏览器
  │  /api/xxx             /auth-server/xxx         （营帐）
  │  /oam/api/xxx         /oam/auth-server/xxx     （运维）
  ▼
Vite dev server（开发） 或 Nginx（生产）
  │  去掉 /oam 前缀
  ▼
https://public.aofeine.com        或        https://gfgj.aofeine.com
```

平台切换由请求拦截器完成，业务代码无感知：

```ts
// src/api/request.ts
const platformPrefix = getStoredPlatform() === 'oam' ? '/oam' : '';
const baseURL = (config.baseURL ?? '').replace(/^\/oam/, '');
config.baseURL = `${platformPrefix}${baseURL}`;
```

登录页选择平台后写入 `localStorage['aofeine-platform']`，之后所有请求（含登录本身）都按该平台走对应域名。

---

## 3. 环境变量

`.env.development`

```ini
VITE_GLOB_API_URL=/api
VITE_NITRO_MOCK=false
VITE_PROXY_TARGET=https://public.aofeine.com      # 营帐
VITE_PROXY_TARGET_OAM=https://gfgj.aofeine.com    # 运维
```

- 想回到离线 Mock：`VITE_NITRO_MOCK=true` 并重启 dev server。
- 改完 `vite.config.ts` 或 `.env` **必须重启** dev server，热更新不会重载代理配置。

---

## 4. 登录与鉴权

```http
POST /auth-server/doLogin            # 营帐：/auth-server/doLogin
POST /oam/auth-server/doLogin        # 运维：经代理后同样是原站 /auth-server/doLogin
Content-Type: application/json

{"username":"<账号>","password":"<密码>","loginType":"sys","platform":"oam"}
```

- 返回 `data.accessToken`，有效期 24h；之后每个请求带 `authorization: <token>`（**原值，不加 `Bearer`**）。
- `platform` 必须与账号开通的平台一致，否则能登录但业务接口返回 `401 NotLogin`。
- 当前两个已知账号：
  - 运维平台：`13723611072`（运维经理，租户 广东奥飞新能源）
  - 营帐平台：`13632465318`（租户 山西广粤新能源）

> 注意：同一账号在两个平台上的租户/权限可能不同，登录成功后以 `getLoginDetail` 返回的 `tenantName`、`platform` 为准。

---

## 5. 已适配的原站契约差异

克隆版最初按 Mock 写接口，接入真实后端时修正了以下差异（均已实测通过）：

| 位置 | 原实现 | 真实契约 |
|---|---|---|
| 电站列表 | `POST /power_station/page` | `GET /power_station/page?current&pageSize` |
| 电站下拉/地图点位 | `GET /powerstation_management/list`（不存在） | `GET /aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage?current&pageSize` |
| 天气预报 | `POST {siteUuid}` | `POST {lat,lng,day}` |
| 功率曲线（电站） | `{startTime,endTime,timeType}` | `{time: yyyy-MM-dd, powerStationUuid}` |
| 发电历史 | `{powerStationUuid,type}` | `{dateTime, powerstationuuid, granularity}`，返回 `itemList[]` |
| 设备监测列表 | `?powerStationUuid=` | `?StationUuid=`（首字母大写） |
| 工单分页 | `POST`，无类型 | `GET`，`workOrderType` 必填（枚举，缺省 500） |
| 区域分析分页 | `POST` | `GET` |
| 账号分页 | `POST` | `GET` |
| 个人信息 | 无 `authority` | `roles` 需包含平台代号，否则 `authority: ['oam']` 的路由全部 404 |
| 登录态 | `Bearer <token>` | `<token>` 原值 |
| 权限码 | `GET /auth/codes` | `GET /api/aofei-system/menu/getMenuForTree` 的 `permsList` |
| 鉴权失败 | 只认 HTTP 401 | 业务码 `code:401`（HTTP 仍是 200），需在拦截器里转换 |
| 清洗日志分页 | `data: []` | `data: { list, totalCount }`（分页对象） |
| 天气预报 | `{weather: '多云'}` | `{skycon:{code,value}, maxTemperature, minTemperature}` |
| 设备列表过滤 | `title: 'Inverter'` | `title: '逆变器'`（原站按中文标题过滤，英文 code 恒返回 0 条） |
| 账号列表 | 只传 `roleName` | 必须传 `roleId`，否则恒返回 0 条（前端已做 roleName→roleId 映射并默认取首个角色） |
| 电站树（选择电站） | 按 `address` 当省份 | 按 `provincecitydistrict`（省-市-区）拆成省/市两级，按拼音排序 |

---

## 6. 生产部署（Nginx）

构建产物是同源静态文件，反代两段前缀即可：

```nginx
# 运维平台
location /oam/api/ {
    proxy_pass         https://gfgj.aofeine.com/api/;
    proxy_set_header   Host gfgj.aofeine.com;
    proxy_ssl_server_name on;
}
location /oam/auth-server/ {
    proxy_pass         https://gfgj.aofeine.com/auth-server/;
    proxy_set_header   Host gfgj.aofeine.com;
    proxy_ssl_server_name on;
}

# 营帐平台
location /api/ {
    proxy_pass         https://public.aofeine.com/api/;
    proxy_set_header   Host public.aofeine.com;
    proxy_ssl_server_name on;
}
location /auth-server/ {
    proxy_pass         https://public.aofeine.com/auth-server/;
    proxy_set_header   Host public.aofeine.com;
    proxy_ssl_server_name on;
}
```

`proxy_pass` 末尾带 `/api/` 时，Nginx 会用匹配到的部分替换 URI 前缀，等价于开发环境里 `rewrite: stripOam`。

---

### 组串信息页（`/PowerStation/string`）

该页最初误用了设备管理/旧组串配置接口，导致列表只有前 100 条、展开行字段为空。
2026-10-30 已按原站 bundle 校正为 `StringDetail` 系列接口：

| 操作 | 原站接口 |
|---|---|
| 列表（服务端分页） | `GET /api/aofei-power-station/PowerStation/StringDetail/getDeviceList?current&pageSize&sn&uuid` |
| 展开组串明细 | `GET /api/aofei-power-station/PowerStation/StringDetail/v2/getStringDetailList?sn` |
| 编辑详情 | `GET /api/aofei-power-station/PowerStation/StringDetail/getStringDetail?id` |
| 保存编辑 | `POST /api/aofei-power-station/PowerStation/StringDetail/updateStringDetail` |
| 删除组串 | `POST /api/aofei-power-station/PowerStation/StringDetail/v2/deleteStringDetail/{id}` |
| 疑似配置异常 | `GET /api/aofei-power-station/PowerStation/string_management/configError?filterError=true` |
| 批量同步 | `POST /api/aofei-power-station/PowerStation/string_management/getBatchStringConfigByFunsionSolar` |

注意：`configError` 不识别 `current/pageSize`，一次返回约 2.6 万条，前端已做缓存和分页渲染。

---

## 7. 当前状态与已知缺口

已实测（运维平台，账号 `13723611072`）：

| 页面 | 状态 |
|---|---|
| 登录 → 平台首页 | ✅ 真实 token、真实租户/角色 |
| 电站列表（含天气、能量流、清洗日志） | ✅ 真实 355 座电站、当日发电量等 |
| 设备列表 | ✅ |
| 组串信息 | ✅ |
| 实时监测 | ✅ |
| 工单管理 | ✅ 真实工单（告警消缺单） |
| 诊断分析 · 电站分析 | ✅ |
| 系统管理 · 账号 | ✅ |
| 统计报表 · 发电量统计 | ✅ `GET PowerGeneration/getPowerGeneration?granularity=day|month|year&startTime&endTime&powerstationuuidlist`（参数取自原站页面产物，必须带电站 uuid，否则后端 500） |
| 写操作（新增/编辑/删除/审批/导出） | ⚠️ 未验证，建议在测试租户上逐个确认 |

> 营帐平台（`public.aofeine.com`）的页面适配由另一路并行进行，本文档只保证路由与鉴权通路；营帐侧接口明细见 [`api/charging/README.md`](./api/charging/README.md)。

---

## 8. 常见报错

| 现象 | 原因 | 处理 |
|---|---|---|
| 控制台 `VUE_ROUTER_R0010 / R0011`，附带 `{code:401,msg:"NotLogin"}` | 本地残留旧 token（换过平台、换过后端域名、或 token 已过期），而请求层只认 HTTP 401 | 已在 `request.ts` 处理：业务码 401 会清登录态并回登录页；`router/guard.ts` 也加了兜底。清一次 localStorage 即可 |
| 登录后满屏 `401 NotLogin` | 账号没开通当前平台（例如用运维账号登营帐） | 换对应平台的账号，或让管理员开通 |
| `[StorageManager] empty prefix ...` 警告 | vben 存储管理器的提示 | 无害，可忽略 |
| 接口 405 | 前端用了 POST，原站是 GET | 按 [`api/`](./api/) 里的方法调用 |
