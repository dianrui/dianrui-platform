# 光伏营帐平台（public.aofeine.com）接口清单
> 本文档由原站前端 Umi 产物（`umi.42d124f1.js` + 62 个异步 chunk）静态逆向提取，并用真实账号 `13632465318` 登录后抽样验证。
> 抓取时间：2026-10-29；共提取 **267** 个接口（营帐 176 个 / 运维 83 个 / 公共 8 个）。
> 接口路径逐字保留原站写法，包含原站的空段与大小写（如 `/api/aofei-system//organization/getRegionTree`）。

## 一、接入说明

### 1.1 域名与基础路径
| 项 | 值 |
| --- | --- |
| 站点 | `https://public.aofeine.com` |
| 业务接口前缀 | `/api` （网关，登录后所有业务请求均以此为前缀） |
| 认证接口前缀 | `/auth-server` （不带 `/api`） |
| 上游服务 | 登录返回 `ip: https://public.aofeine.com/rootapi/`，`port: 7109`，网关按服务名路由 |

### 1.2 登录（已验证）
```http
POST /auth-server/doLogin
Content-Type: application/json

{"username":"13632465318","password":"13632465318","loginType":"sys","platform":"charging"}
```

- `platform` 取值为 `charging`（光伏营帐平台）或 `oam`（光伏运维平台）；登录页按 URL `/user/login/:platform` 传入，`charging` 以外均按营帐处理。
- 实测响应：
```json
{"code":200,"success":true,"msg":"ok","total":null,"data":{"serverIp":"public.aofeine.com","ip":"https://public.aofeine.com/rootapi/","port":7109,"accessToken":"<uuid>","expiresIn":86400,"active":true,"isFirstLogin":true}}
```
- `accessToken` 是 UUID，有效期 86400 秒（24h）。前端同时把它写入 `localStorage.PMMS_WEB_TOKEN`。
- 其他认证接口：`POST /auth-server/doLogout`、`POST /auth-server/resetpassword`、`POST /auth-server/VerificationCode/sendCodeForResetPassword`、`POST /auth-server/weXinLogin`、`POST /auth-server/weXinPlatform/getAccessToken/{code}`。

### 1.3 请求头（已验证）
| Header | 值 | 说明 |
| --- | --- | --- |
| `Authorization` | `<accessToken>` | **裸 token，不加 `Bearer ` 前缀**（前端拦截器直接赋值） |
| `Accept-Language` | `zh-CN` / `en-US` | 可选 |
| `Content-Type` | `application/json` | POST 请求体 |

### 1.4 统一响应结构（已验证）
```json
{"code":200,"success":true,"msg":"ok","total":182,"data":[]}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `code` | number | 200 成功；401 未登录/登录异常；425 无操作权限 |
| `success` | boolean | 业务是否成功 |
| `msg` | string | 提示信息 |
| `total` | number\|null | 分页总条数 |
| `data` | any | 业务数据，可能是对象、数组或分页数组 |

分页请求统一用 `current`（页码，从 1 开始）与 `pageSize`；响应 `data` 为数组，总数在 `total`。

### 1.5 错误码
| code / msg | 含义 | 处理 |
| --- | --- | --- |
| `401` + `NotLogin`/`unauthorized` | 未登录或 token 失效 | 跳转登录页 |
| `401` + `Account abnormality` | 账户异常 | 提示 |
| `401` + `Login exception` | 登录异常（账号/密码或 platform 不匹配） | 提示 |
| `425` | 无操作权限 | 提示「您没有操作权限」 |
| HTTP 405 | 方法不匹配（GET/POST 用错） | 按本文档方法调用 |
| HTTP 500 | 参数缺失或服务异常 | 检查必填参数 |

### 1.6 平台与菜单
菜单由 `GET /api/aofei-manager/loginUser/getAllMenuList` 返回（按登录账号权限过滤），营帐平台可见模块为：电站、计费(Charge)、监控、统计、系统配置(SysConfig)、系统管理(System)。

| 菜单 | 路由前缀 | 说明 |
| --- | --- | --- |
| 电站 | `/PowerStation` | 电站列表/设备/华为电站/设备监控 |
| 计费 | `/Charge` | 计费设置、电量确认、账单、账龄、结算、并网 |
| 监控 | `/Monitor` | 设备监控 |
| 统计 | `/Statistical` | 发电统计（营帐） |
| 系统配置 | `/SysConfig` | 电价、并网点、上网电价 |
| 系统管理 | `/System` | 结算组织、账号、角色、数据字典、日志 |

### 1.7 文件说明
| 文件 | 内容 |
| --- | --- |
| `README.md`（本文件） | 接入说明 + 全量接口目录 |
| `endpoints.csv` | 全量接口表格（Excel 可直接打开） |
| `endpoints.json` | 全量接口机器可读清单（含平台、模块、读写、页面归属） |
| `openapi.json` | OpenAPI 3.1 描述，可导入 Apifox/Postman/Swagger |
| `postman_collection.json` | Postman 集合，含登录换取 token 的脚本 |
| `extra-newer-build.md` | 新版前端（gfgj）额外声明的 136 个接口差集，含租赁(`aofei-charg`) 16 个 |

### 1.8 快速开始（curl）
```bash
# 1) 登录拿 token
TOKEN=$(curl -s https://public.aofeine.com/auth-server/doLogin \
  -H 'Content-Type: application/json' \
  -d '{"username":"13632465318","password":"13632465318","loginType":"sys","platform":"charging"}' \
  | python -c 'import sys,json;print(json.load(sys.stdin)["data"]["accessToken"])')

# 2) 调业务接口（Authorization 直接放 token）
curl https://public.aofeine.com/api/aofei-power-station/PowerStation/power_station/page?current=1\&pageSize=10 \
  -H "Authorization: $TOKEN"
```

## 二、营帐平台接口

### 电站与设备（`/api/aofei-power-station`，38 个）

#### 华为设备
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-power-station/PowerStation/huawei_device/addDevices` | 华为设备 · 新增 | query | 写 | 华为电站 / 华为设备 |
| 2 | `POST` | `/api/aofei-power-station/PowerStation/huawei_device/addStations` | 华为设备 · 新增 | query | 写 | 华为电站 / 华为设备 |
| 3 | `GET` | `/api/aofei-power-station/PowerStation/huawei_device/getAllStation` | 华为设备 · 获取 | query | 读 | 华为电站 / 华为设备 |
| 4 | `GET` | `/api/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice` | 华为设备 · 获取 | query | 读 | 华为电站 / 华为设备 |
| 5 | `GET` | `/api/aofei-power-station/PowerStation/huawei_device/getHuaWeiStation` | 华为设备 · 获取 | query | 读 | 华为电站 / 华为设备 |
| 6 | `POST` | `/api/aofei-power-station/PowerStation/huawei_device/syncDeviceSn` | 华为设备 · 同步设备SN | query | 写 | 华为电站 / 华为设备 |

#### 清洁分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/powerStationPollute/getAreaSiteTree` | 清洁分析 · 获取 | query | 读 | 电站清洁分析（运维） |

#### 清洗记录
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/PowerStation/cleanHistory/page` | 清洗记录 · 分页列表 | query | 读 | 设备监控 · 清洗记录 |
| 2 | `POST` | `/api/aofei-power-station/PowerStation/cleanHistory/update` | 清洗记录 · 更新 | query | 写 | 设备监控 · 清洗记录 |

#### 电站管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-power-station/PowerStation/power_station/Add` | 电站管理 · 新增 | query | 写 | 电站列表 / 电站新建·编辑 |
| 2 | `POST` | `/api/aofei-power-station/PowerStation/power_station/deleteById/{id}` | 电站管理 · 删除 | path | 写 | 电站列表 / 电站新建·编辑 |
| 3 | `GET` | `/api/aofei-power-station/PowerStation/power_station/getAreaTreePowerStationList` | 电站管理 · 获取 | query | 读 | 电站列表 / 电站新建·编辑 |
| 4 | `GET` | `/api/aofei-power-station/PowerStation/power_station/getPowerStationDeviceTree` | 电站管理 · 获取 | query | 读 | 电站列表 / 电站新建·编辑 |
| 5 | `GET` | `/api/aofei-power-station/PowerStation/power_station/getPowerStationTree` | 电站管理 · 获取 | query | 读 | 电站列表 / 电站新建·编辑 |
| 6 | `GET` | `/api/aofei-power-station/PowerStation/power_station/getSiteTreeDeviceList` | 电站管理 · 获取 | query | 读 | 电站列表 / 电站新建·编辑 |
| 7 | `GET` | `/api/aofei-power-station/PowerStation/power_station/listQueryByProvince/{province}` | 电站管理 · 按省份查询 | path | 读 | 电站列表 / 电站新建·编辑 |
| 8 | `GET` | `/api/aofei-power-station/PowerStation/power_station/page` | 电站管理 · 分页列表 | query | 读 | 电站列表 / 电站新建·编辑 |
| 9 | `GET` | `/api/aofei-power-station/PowerStation/power_station/powerstationcategory` | 电站管理 · 电站分类 | query | 读 | 电站列表 / 电站新建·编辑 |
| 10 | `GET` | `/api/aofei-power-station/PowerStation/power_station/selectById/{id}` | 电站管理 · 按ID查询详情 | path | 读 | 电站列表 / 电站新建·编辑 |
| 11 | `GET` | `/api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganization` | 电站管理 · 按组织查询电站 | query | 读 | 电站列表 / 电站新建·编辑 |
| 12 | `POST` | `/api/aofei-power-station/PowerStation/power_station/selectPowerStationByOrganizations` | 电站管理 · 按组织查询电站 | query | 读 | 电站列表 / 电站新建·编辑 |
| 13 | `POST` | `/api/aofei-power-station/PowerStation/power_station/update` | 电站管理 · 更新 | query | 写 | 电站列表 / 电站新建·编辑 |
| 14 | `GET` | `/api/aofei-power-station/PowerStation/power_station/v2/getAreaTreePowerStationList` | 电站管理 · 获取 | query | 读 | 电站列表 / 电站新建·编辑 |
| 15 | `GET` | `/api/aofei-power-station/PowerStation/power_station/v3/getAreaTreePowerStationList` | 电站管理 · 获取 | query | 读 | 电站列表 / 电站新建·编辑 |

#### 组串管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-power-station/PowerStation/string_management/batchSetInverterStringConfig` | 组串管理 · 批量设置组串配置 | body | 写 | 组串管理（运维） |
| 2 | `POST` | `/api/aofei-power-station/PowerStation/string_management/getBatchStringConfigByFunsionSolar` | 组串管理 · 获取 | query | 读 | 组串管理（运维） |
| 3 | `GET` | `/api/aofei-power-station/PowerStation/string_management/v2/getStringConfig` | 组串管理 · 获取 | query | 读 | 组串管理（运维） |
| 4 | `POST` | `/api/aofei-power-station/PowerStation/string_management/v2/setStringConfig` | 组串管理 · 设置 | body | 写 | 组串管理（运维） |

#### 设备管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-power-station/PowerStation/device_management/Add` | 设备管理 · 新增 | body | 写 | 设备列表 / 设备新建·编辑 |
| 2 | `POST` | `/api/aofei-power-station/PowerStation/device_management/add/value` | 设备管理 · 新增属性值 | body | 写 | 设备列表 / 设备新建·编辑 |
| 3 | `POST` | `/api/aofei-power-station/PowerStation/device_management/deleteById/{id}` | 设备管理 · 删除 | path | 写 | 设备列表 / 设备新建·编辑 |
| 4 | `GET` | `/api/aofei-power-station/PowerStation/device_management/dynamictype` | 设备管理 · 动态类型 | query | 读 | 设备列表 / 设备新建·编辑 |
| 5 | `GET` | `/api/aofei-power-station/PowerStation/device_management/hardwaremodel/{name}` | 设备管理 · 硬件型号 | path | 读 | 设备列表 / 设备新建·编辑 |
| 6 | `GET` | `/api/aofei-power-station/PowerStation/device_management/page` | 设备管理 · 分页列表 | query | 读 | 设备列表 / 设备新建·编辑 |
| 7 | `GET` | `/api/aofei-power-station/PowerStation/device_management/selectById/{id}` | 设备管理 · 按ID查询详情 | path | 读 | 设备列表 / 设备新建·编辑 |
| 8 | `POST` | `/api/aofei-power-station/PowerStation/device_management/syncHistoryData` | 设备管理 · 同步历史数据 | query | 写 | 设备列表 / 设备新建·编辑 |
| 9 | `POST` | `/api/aofei-power-station/PowerStation/device_management/update` | 设备管理 · 更新 | body | 写 | 设备列表 / 设备新建·编辑 |
| 10 | `POST` | `/api/aofei-power-station/PowerStation/device_management/update/value` | 设备管理 · 更新属性值 | body | 写 | 设备列表 / 设备新建·编辑 |

### 电量与账单（`/api/aofei-energy-benefits`，51 个）

#### 并网管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/gridConnection/deleteGridConnection/{id}` | 并网管理 · 删除 | path | 写 | 计费 · 并网管理 |
| 2 | `GET` | `/api/aofei-energy-benefits/gridConnection/getOrganizaionName/{uuid}` | 并网管理 · 获取 | path | 读 | 计费 · 并网管理 |
| 3 | `POST` | `/api/aofei-energy-benefits/gridConnection/insertGridConnection` | 并网管理 · 新增 | body | 写 | 计费 · 并网管理 |
| 4 | `GET` | `/api/aofei-energy-benefits/gridConnection/selectGridConnection` | 并网管理 · 查询并网信息 | query | 读 | 计费 · 并网管理 |
| 5 | `POST` | `/api/aofei-energy-benefits/gridConnection/updateGridConnection` | 并网管理 · 更新 | body | 写 | 计费 · 并网管理 |

#### 并网结算单
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/gridConnectionStatement/SaveGridConnectionStatement` | 并网结算单 · 保存并网结算单 | body | 写 | 计费 · 并网管理（结算单） |
| 2 | `GET` | `/api/aofei-energy-benefits/gridConnectionStatement/calculateElectricityCharge` | 并网结算单 · 计算 | query | 读 | 计费 · 并网管理（结算单） |
| 3 | `POST` | `/api/aofei-energy-benefits/gridConnectionStatement/confirmedStatus/{id}` | 并网结算单 · 确认状态 | path | 写 | 计费 · 并网管理（结算单） |
| 4 | `POST` | `/api/aofei-energy-benefits/gridConnectionStatement/deleteGridConnectionStatement/{id}` | 并网结算单 · 删除 | path | 写 | 计费 · 并网管理（结算单） |
| 5 | `GET` | `/api/aofei-energy-benefits/gridConnectionStatement/generateGridConnectionStatement` | 并网结算单 · 生成并网结算单 | query | 写 | 计费 · 并网管理（结算单） |
| 6 | `GET` | `/api/aofei-energy-benefits/gridConnectionStatement/selectGridConnectionStatement` | 并网结算单 · 查询并网信息 | query | 读 | 计费 · 并网管理（结算单） |
| 7 | `POST` | `/api/aofei-energy-benefits/gridConnectionStatement/updateBatchConfirmedStatus` | 并网结算单 · 批量确认状态 | query | 写 | 计费 · 并网管理（结算单） |
| 8 | `POST` | `/api/aofei-energy-benefits/gridConnectionStatement/updateGridConnectionStatement` | 并网结算单 · 更新 | body | 写 | 计费 · 并网管理（结算单） |

#### 开票管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/exportInvoice/exportInvoiceExcel` | 开票管理 · 导出开票Excel | body | 读 | 计费 · 账龄统计（收票） |
| 2 | `POST` | `/api/aofei-energy-benefits/exportInvoice/insert` | 开票管理 · 新增 | body | 写 | 计费 · 账龄统计（收票） |
| 3 | `POST` | `/api/aofei-energy-benefits/exportInvoice/listQuery` | 开票管理 · 列表查询 | body | 读 | 计费 · 账龄统计（收票） |

#### 电量确认
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/energyConfirmation/checkingEnergy/{id}` | 电量确认 · 电量核算 | path | 写 | 计费 · 电量确认 |
| 2 | `POST` | `/api/aofei-energy-benefits/energyConfirmation/deleteEnergy/{id}` | 电量确认 · 删除 | path | 写 | 计费 · 电量确认 |
| 3 | `POST` | `/api/aofei-energy-benefits/energyConfirmation/generatingEnergy` | 电量确认 · 生成电量 | body | 写 | 计费 · 电量确认 |
| 4 | `GET` | `/api/aofei-energy-benefits/energyConfirmation/getBillsPdf/{id}` | 电量确认 · 下载账单PDF | path | 读 | 计费 · 电量确认 |
| 5 | `GET` | `/api/aofei-energy-benefits/energyConfirmation/selectEnergyById/{id}` | 电量确认 · 按ID查询电量 | query | 读 | 计费 · 电量确认 |
| 6 | `POST` | `/api/aofei-energy-benefits/energyConfirmation/selectEnergyConfirmation` | 电量确认 · 查询电量确认 | body | 写 | 计费 · 电量确认 |
| 7 | `GET` | `/api/aofei-energy-benefits/energyConfirmation/showGaugeEnergy` | 电量确认 · 展示 | query | 读 | 计费 · 电量确认 |
| 8 | `POST` | `/api/aofei-energy-benefits/energyConfirmation/updateGaugeEnergy` | 电量确认 · 更新 | body | 写 | 计费 · 电量确认 |

#### 结算管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/energyBenefits/liquidated/insert` | 结算管理 · 新增 | body | 写 | 计费 · 结算管理 |
| 2 | `GET` | `/api/aofei-energy-benefits/energyBenefits/liquidated/listQuery` | 结算管理 · 列表查询 | query | 读 | 计费 · 结算管理 |
| 3 | `POST` | `/api/aofei-energy-benefits/energyBenefits/liquidated/update` | 结算管理 · 更新 | body | 写 | 计费 · 结算管理 |
| 4 | `POST` | `/api/aofei-energy-benefits/energyBenefits/liquidated/update_clearLiquidated/{id}` | 结算管理 · 更新 | path | 写 | 计费 · 结算管理 |

#### 结算设置
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-energy-benefits/energyBenefits/liquidatedSetting/listQuery` | 结算设置 · 列表查询 | query | 读 | 计费 · 结算管理（设置） |
| 2 | `POST` | `/api/aofei-energy-benefits/energyBenefits/liquidatedSetting/update_list` | 结算设置 · 更新 | body | 写 | 计费 · 结算管理（设置） |

#### 账单管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/billing/billPush` | 账单管理 · 账单推送 | body | 写 | 计费 · 账单管理 |
| 2 | `POST` | `/api/aofei-energy-benefits/billing/billReSign` | 账单管理 · 账单重签 | body | 写 | 计费 · 账单管理 |
| 3 | `POST` | `/api/aofei-energy-benefits/billing/deleteBillsById/{id}` | 账单管理 · 删除 | path | 写 | 计费 · 账单管理 |
| 4 | `POST` | `/api/aofei-energy-benefits/billing/energySaving` | 账单管理 · 节能收益 | body | 读 | 计费 · 账单管理 |
| 5 | `POST` | `/api/aofei-energy-benefits/billing/generateBills` | 账单管理 · 生成账单 | body | 写 | 计费 · 账单管理 |
| 6 | `GET` | `/api/aofei-energy-benefits/billing/getBillsPdf/{id}` | 账单管理 · 下载账单PDF | path | 读 | 计费 · 账单管理 |
| 7 | `POST` | `/api/aofei-energy-benefits/billing/getPriceConfiguration` | 账单管理 · 获取电价配置 | body | 读 | 计费 · 账单管理 |
| 8 | `GET` | `/api/aofei-energy-benefits/billing/listQuery/{uuid}` | 账单管理 · 列表查询 | path | 读 | 计费 · 账单管理 |
| 9 | `POST` | `/api/aofei-energy-benefits/billing/selectBilling` | 账单管理 · 查询账单列表 | body | 读 | 计费 · 账单管理 |
| 10 | `GET` | `/api/aofei-energy-benefits/billing/selectBillingById/{id}` | 账单管理 · 按ID查询账单 | path | 读 | 计费 · 账单管理 |
| 11 | `POST` | `/api/aofei-energy-benefits/billing/selectRejectBillVO` | 账单管理 · 查询驳回账单 | query | 读 | 计费 · 账单管理 |
| 12 | `GET` | `/api/aofei-energy-benefits/billing/selectSite` | 账单管理 · 查询电站列表 | query | 读 | 计费 · 账单管理 |
| 13 | `POST` | `/api/aofei-energy-benefits/billing/systemConfirmBill` | 账单管理 · 系统确认账单 | body | 写 | 计费 · 账单管理 |

#### 账龄统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/delete` | 账龄统计 · 删除 | body | 写 | 计费 · 账龄统计 |
| 2 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/exportAgingExcel` | 账龄统计 · 导出账龄Excel | body | 读 | 计费 · 账龄统计 |
| 3 | `GET` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/page` | 账龄统计 · 分页列表 | query | 读 | 计费 · 账龄统计 |
| 4 | `GET` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/queryById/{id}` | 账龄统计 · 按ID查询详情 | path | 读 | 计费 · 账龄统计 |
| 5 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/update` | 账龄统计 · 更新 | body | 写 | 计费 · 账龄统计 |
| 6 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/updateBatch` | 账龄统计 · 更新 | body | 写 | 计费 · 账龄统计 |
| 7 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/updateBatchInvoice` | 账龄统计 · 更新 | body | 写 | 计费 · 账龄统计 |
| 8 | `POST` | `/api/aofei-energy-benefits/energyBenefits/aging_statistics/updateInvoice` | 账龄统计 · 更新 | body | 写 | 计费 · 账龄统计 |

### 系统设置（`/api/aofei-system-setting`，26 个）

#### 上网电价
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-system-setting/onlinePrice/deleteOnlineprice/{id}` | 上网电价 · 删除 | path | 写 | 系统配置 · 上网电价 |
| 2 | `GET` | `/api/aofei-system-setting/onlinePrice/getAllProvince` | 上网电价 · 获取 | query | 读 | 系统配置 · 上网电价 |
| 3 | `GET` | `/api/aofei-system-setting/onlinePrice/selectOnlineprice` | 上网电价 · 查询上网电价 | query | 读 | 系统配置 · 上网电价 |
| 4 | `POST` | `/api/aofei-system-setting/onlinePrice/setOnlinePrice` | 上网电价 · 设置 | body | 写 | 系统配置 · 上网电价 |
| 5 | `POST` | `/api/aofei-system-setting/onlinePrice/updateOnlinePrice` | 上网电价 · 更新 | body | 写 | 系统配置 · 上网电价 |

#### 用电类型
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-system-setting/electricityType/delete/{id}` | 用电类型 · 删除 | path | 写 | 系统配置 · 电价配置 |
| 2 | `POST` | `/api/aofei-system-setting/electricityType/insert` | 用电类型 · 新增 | body | 写 | 系统配置 · 电价配置 |
| 3 | `GET` | `/api/aofei-system-setting/electricityType/listQueryAll` | 用电类型 · 全量列表 | query | 读 | 系统配置 · 电价配置 |
| 4 | `POST` | `/api/aofei-system-setting/electricityType/update` | 用电类型 · 更新 | body | 写 | 系统配置 · 电价配置 |

#### 电价配置
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-system-setting/electricityPrice/deleteByIds` | 电价配置 · 删除 | body | 写 | 系统配置 · 电价配置 |
| 2 | `GET` | `/api/aofei-system-setting/electricityPrice/getAllCity` | 电价配置 · 获取 | query | 读 | 系统配置 · 电价配置 |
| 3 | `POST` | `/api/aofei-system-setting/electricityPrice/insertElectricityPrice` | 电价配置 · 新增 | body | 写 | 系统配置 · 电价配置 |
| 4 | `POST` | `/api/aofei-system-setting/electricityPrice/insertElectricityPriceUnique` | 电价配置 · 新增 | body | 写 | 系统配置 · 电价配置 |
| 5 | `GET` | `/api/aofei-system-setting/electricityPrice/queryElectricityPriceUniqueBySiteUuidAndMonth` | 电价配置 · 查询 | query | 读 | 系统配置 · 电价配置 |
| 6 | `GET` | `/api/aofei-system-setting/electricityPrice/selectElectricityPrice` | 电价配置 · 查询电价 | query | 读 | 系统配置 · 电价配置 |
| 7 | `GET` | `/api/aofei-system-setting/electricityPrice/selectElectricityPriceById/{id}` | 电价配置 · 按ID查询电价 | path | 读 | 系统配置 · 电价配置 |
| 8 | `POST` | `/api/aofei-system-setting/electricityPrice/updateElectricityPriceById` | 电价配置 · 更新 | body | 写 | 系统配置 · 电价配置 |
| 9 | `POST` | `/api/aofei-system-setting/electricityPrice/updateElectricityPriceUniqueById` | 电价配置 · 更新 | body | 写 | 系统配置 · 电价配置 |

#### 电站渠道
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-system-setting/PowerStationChannel/delete/{ids}` | 电站渠道 · 删除 | path | 写 | 计费设置 · 渠道 |
| 2 | `POST` | `/api/aofei-system-setting/PowerStationChannel/insert` | 电站渠道 · 新增 | query | 写 | 计费设置 · 渠道 |
| 3 | `GET` | `/api/aofei-system-setting/PowerStationChannel/listQuery` | 电站渠道 · 列表查询 | query | 读 | 计费设置 · 渠道 |
| 4 | `POST` | `/api/aofei-system-setting/PowerStationChannel/update` | 电站渠道 · 更新 | query | 写 | 计费设置 · 渠道 |

#### 计费设置
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system-setting/charging/selectAllSettlementOrgan` | 计费设置 · 查询全部结算组织 | query | 读 | 计费设置 |
| 2 | `GET` | `/api/aofei-system-setting/charging/selectCharging` | 计费设置 · 查询计费设置 | query | 写 | 计费设置 |
| 3 | `GET` | `/api/aofei-system-setting/charging/selectChargingById/{id}` | 计费设置 · 按ID查询计费设置 | path | 写 | 计费设置 |
| 4 | `POST` | `/api/aofei-system-setting/charging/updateCharging` | 计费设置 · 更新 | body | 写 | 计费设置 |

### 系统管理（`/api/aofei-system`，46 个）

#### 操作日志
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system/log/selectLog` | 操作日志 · 查询操作日志 | query | 读 | 系统管理 · 操作日志 |

#### 数据字典
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system/dict/selectDictInfoByCatKey` | 数据字典 · 按分类查询字典 | query | 读 | 系统管理 · 数据字典 |
| 2 | `POST` | `/api/aofei-system/system/dict/createKey` | 数据字典 · 新增 | body | 写 | 系统管理 · 数据字典 |
| 3 | `POST` | `/api/aofei-system/system/dict/createValue` | 数据字典 · 新增 | body | 写 | 系统管理 · 数据字典 |
| 4 | `POST` | `/api/aofei-system/system/dict/deleteKey` | 数据字典 · 删除 | body | 写 | 系统管理 · 数据字典 |
| 5 | `POST` | `/api/aofei-system/system/dict/deleteValue` | 数据字典 · 删除 | body | 写 | 系统管理 · 数据字典 |
| 6 | `GET` | `/api/aofei-system/system/dict/getKey` | 数据字典 · 获取 | query | 读 | 系统管理 · 数据字典 |
| 7 | `GET` | `/api/aofei-system/system/dict/getKey/{code}` | 数据字典 · 获取 | path | 读 | 系统管理 · 数据字典 |
| 8 | `GET` | `/api/aofei-system/system/dict/getKeyTree/{code}` | 数据字典 · 获取 | path | 读 | 系统管理 · 数据字典 |
| 9 | `GET` | `/api/aofei-system/system/dict/getValue` | 数据字典 · 获取 | query | 读 | 系统管理 · 数据字典 |
| 10 | `POST` | `/api/aofei-system/system/dict/updateKey` | 数据字典 · 更新 | body | 写 | 系统管理 · 数据字典 |
| 11 | `POST` | `/api/aofei-system/system/dict/updateValue` | 数据字典 · 更新 | body | 写 | 系统管理 · 数据字典 |
| 12 | `POST` | `/api/aofei-system/system/dict/updateValue/default` | 数据字典 · 更新 | body | 写 | 系统管理 · 数据字典 |

#### 登录日志
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system/loginLog/selectLoginLog` | 登录日志 · 查询操作日志 | query | 读 | 系统管理 · 登录日志 |

#### 组织/租户
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system//organization/getRegionTree` | 组织/租户 · 获取 | query | 读 | 系统管理 · 组织 |
| 2 | `POST` | `/api/aofei-system/organization/disabledTenant/{id}` | 组织/租户 · 停用 | path | 写 | 系统管理 · 组织 |
| 3 | `GET` | `/api/aofei-system/organization/getAllCity` | 组织/租户 · 获取 | query | 读 | 系统管理 · 组织 |
| 4 | `GET` | `/api/aofei-system/organization/getPackage` | 组织/租户 · 获取套餐 | query | 读 | 系统管理 · 组织 |
| 5 | `POST` | `/api/aofei-system/organization/insertOrganization` | 组织/租户 · 新增 | body | 写 | 系统管理 · 组织 |
| 6 | `GET` | `/api/aofei-system/organization/selectOrganization` | 组织/租户 · 查询结算组织 | query | 读 | 系统管理 · 组织 |
| 7 | `GET` | `/api/aofei-system/organization/selectTenantById/{id}` | 组织/租户 · 按ID查询租户详情 | path | 读 | 系统管理 · 组织 |
| 8 | `POST` | `/api/aofei-system/organization/updateTenant` | 组织/租户 · 更新 | body | 写 | 系统管理 · 组织 |

#### 结算组织
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-system/SettlementOrgan/deleteByIds/{ids}` | 结算组织 · 删除 | path | 写 | 系统管理 · 结算组织 |
| 2 | `POST` | `/api/aofei-system/SettlementOrgan/insertOrgan` | 结算组织 · 新增 | query | 写 | 系统管理 · 结算组织 |
| 3 | `GET` | `/api/aofei-system/SettlementOrgan/selectOrgan` | 结算组织 · 查询结算组织 | query | 读 | 系统管理 · 结算组织 |
| 4 | `POST` | `/api/aofei-system/SettlementOrgan/updateOrganName` | 结算组织 · 更新 | query | 写 | 系统管理 · 结算组织 |

#### 菜单权限
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system/menu/getMenuForTree` | 菜单权限 · 获取 | query | 读 | 全局 · 菜单 |

#### 角色管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-system/role/deleteRole/{ids}` | 角色管理 · 删除 | path | 写 | 系统管理 · 角色 |
| 2 | `GET` | `/api/aofei-system/role/getCurrentUserAllRoleNameList/` | 角色管理 · 获取当前用户角色名 | query | 读 | 系统管理 · 角色 |
| 3 | `POST` | `/api/aofei-system/role/insertRole` | 角色管理 · 新增 | query | 写 | 系统管理 · 角色 |
| 4 | `GET` | `/api/aofei-system/role/selectRole` | 角色管理 · 查询角色列表 | query | 读 | 系统管理 · 角色 |
| 5 | `GET` | `/api/aofei-system/role/selectRoleInfoById/{id}` | 角色管理 · 按ID查询角色详情 | path | 读 | 系统管理 · 角色 |
| 6 | `POST` | `/api/aofei-system/role/updateRole` | 角色管理 · 更新 | query | 写 | 系统管理 · 角色 |

#### 账号管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-system/accountManager/dataEcho/{id}` | 账号管理 · 数据分析 | path | 读 | 系统管理 · 账号 |
| 2 | `POST` | `/api/aofei-system/accountManager/deleteById/{id}` | 账号管理 · 删除 | path | 写 | 系统管理 · 账号 |
| 3 | `GET` | `/api/aofei-system/accountManager/duplicateQuery` | 账号管理 · 重复校验 | query | 写 | 系统管理 · 账号 |
| 4 | `POST` | `/api/aofei-system/accountManager/initAccount` | 账号管理 · 初始化账号 | body | 写 | 系统管理 · 账号 |
| 5 | `POST` | `/api/aofei-system/accountManager/insertAccount` | 账号管理 · 新增 | body | 写 | 系统管理 · 账号 |
| 6 | `POST` | `/api/aofei-system/accountManager/resetPassword/{id}` | 账号管理 · 重置密码 | path | 写 | 系统管理 · 账号 |
| 7 | `GET` | `/api/aofei-system/accountManager/selectAccount` | 账号管理 · 查询账号列表 | query | 读 | 系统管理 · 账号 |
| 8 | `GET` | `/api/aofei-system/accountManager/selectAllRole` | 账号管理 · 查询全部角色 | query | 读 | 系统管理 · 账号 |
| 9 | `GET` | `/api/aofei-system/accountManager/selectAllSite` | 账号管理 · 查询全部电站 | query | 读 | 系统管理 · 账号 |
| 10 | `POST` | `/api/aofei-system/accountManager/updateAccount` | 账号管理 · 更新 | body | 写 | 系统管理 · 账号 |
| 11 | `POST` | `/api/aofei-system/accountManager/updatePassword` | 账号管理 · 更新 | body | 写 | 系统管理 · 账号 |
| 12 | `POST` | `/api/aofei-system/accountManager/v2/insertAccount` | 账号管理 · 新增 | body | 写 | 系统管理 · 账号 |
| 13 | `POST` | `/api/aofei-system/accountManager/v2/updateAccount` | 账号管理 · 更新 | body | 写 | 系统管理 · 账号 |

### 在线监控（`/api/aofei-online-monitor`，8 个）

#### 在线监控
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getForecastForApi` | 在线监控 · 获取 | body | 读 | 监控 · 设备实时数据 |
| 2 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationList` | 在线监控 · 获取 | query | 读 | 监控 · 设备实时数据 |
| 3 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getPowerStationPage` | 在线监控 · 获取 | query | 读 | 监控 · 设备实时数据 |
| 4 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getSiteDetailInfo` | 在线监控 · 获取 | query | 读 | 监控 · 设备实时数据 |
| 5 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationByUuid/{uuid}` | 在线监控 · 获取 | path | 读 | 监控 · 设备实时数据 |
| 6 | `GET` | `/api/aofei-online-monitor/onLine_monitor/PowerStation/getStationNumberByProvince` | 在线监控 · 获取 | query | 读 | 监控 · 设备实时数据 |

#### 移动端接口
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-online-monitor/app/power_device/getDeviceByIot/{id}` | 移动端接口 · 获取 | path | 读 | 监控 · 移动端 |
| 2 | `POST` | `/api/aofei-online-monitor/app/power_station/getEnergyFlowData` | 移动端接口 · 获取 | body | 读 | 监控 · 移动端 |

### 统计报表（`/api/aofei-statistic`，1 个）

#### 发电统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-statistic/Statistic/PowerGeneration/getPowerGenerationHistory` | 发电统计 · 获取 | query | 读 | 统计 · 发电统计 |

### 银行流水（`/api/aofei-bank`，3 个）

#### 银行流水
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-bank/bankTrade/exportBankTradeExcel` | 银行流水 · 导出银行流水Excel | body | 读 | 计费 · 账龄统计（银行流水） |
| 2 | `POST` | `/api/aofei-bank/bankTrade/insert` | 银行流水 · 新增 | body | 写 | 计费 · 账龄统计（银行流水） |
| 3 | `POST` | `/api/aofei-bank/bankTrade/listQuery` | 银行流水 · 列表查询 | body | 读 | 计费 · 账龄统计（银行流水） |

### 诊断分析（`/api/aofei-diagnostic-analysis`，3 个）

#### 区域分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-diagnostic-analysis/areaAnalysis/data` | 区域分析 · 数据分析 | query | 读 | 分析 · 区域（运维） |

#### 逆变器分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfInverter` | 逆变器分析 · 数据分析 | query | 读 | 分析 · 逆变器（运维） |
| 2 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPowerOfPowerStation` | 逆变器分析 · 数据分析 | query | 读 | 分析 · 逆变器（运维） |

## 三、公共接口（登录 / 菜单）

### 登录与菜单（`/api/aofei-manager`，2 个）

#### 登录用户
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-manager/loginUser/getAllMenuList` | 登录用户 · 获取全部菜单 | query | 读 | 登录 / 全局 |
| 2 | `GET` | `/api/aofei-manager/loginUser/getLoginDetail` | 登录用户 · 获取登录用户信息 | query | 读 | 登录 / 全局 |

### 认证（`/auth-server`，6 个）

#### 认证
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/auth-server/VerificationCode/sendCodeForResetPassword` | 发送重置密码验证码 | body | — | 登录 / 找回密码 |
| 2 | `POST` | `/auth-server/doLogin` | 账号密码登录 | body | — | 登录 / 找回密码 |
| 3 | `POST` | `/auth-server/doLogout` | 退出登录 | body | — | 登录 / 找回密码 |
| 4 | `POST` | `/auth-server/resetpassword` | 重置密码 | body | — | 登录 / 找回密码 |
| 5 | `POST` | `/auth-server/weXinLogin` | 微信登录 | body | — | 登录 / 找回密码 |
| 6 | `POST` | `/auth-server/weXinPlatform/getAccessToken/{code}` | 微信平台换取 accessToken | body | — | 登录 / 找回密码 |

## 四、附录：运维平台接口

### 电站与设备（`/api/aofei-power-station`，22 个）

#### 健康度
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/PowerStation/health/area/countByRegion` | 健康度 · 统计 | query | 读 | 区域分析（运维） |
| 2 | `GET` | `/api/aofei-power-station/PowerStation/health/area/getTreeByPowerStation` | 健康度 · 获取 | query | 读 | 区域分析（运维） |
| 3 | `GET` | `/api/aofei-power-station/PowerStation/health/area/page` | 健康度 · 分页列表 | query | 读 | 区域分析（运维） |

#### 清洁分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/powerStationPollute/count` | 清洁分析 · 统计 | query | 读 | 电站清洁分析（运维） |
| 2 | `GET` | `/api/aofei-power-station/powerStationPollute/download/excel` | 清洁分析 · 导出Excel | query | 读 | 电站清洁分析（运维） |
| 3 | `GET` | `/api/aofei-power-station/powerStationPollute/getSetting` | 清洁分析 · 获取设置 | query | 写 | 电站清洁分析（运维） |
| 4 | `GET` | `/api/aofei-power-station/powerStationPollute/page/area` | 清洁分析 · 区域分页 | query | 读 | 电站清洁分析（运维） |
| 5 | `GET` | `/api/aofei-power-station/powerStationPollute/page/site` | 清洁分析 · 电站分页 | query | 读 | 电站清洁分析（运维） |
| 6 | `GET` | `/api/aofei-power-station/powerStationPollute/page/site/string` | 清洁分析 · 组串 | query | 读 | 电站清洁分析（运维） |
| 7 | `POST` | `/api/aofei-power-station/powerStationPollute/updateSetting` | 清洁分析 · 更新 | body | 写 | 电站清洁分析（运维） |

#### 生产计划
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/list/responsiblePerson` | 生产计划 · 负责人列表 | query | 读 | 统计 · 生产计划 |
| 2 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/pageTarget` | 生产计划 · 目标分页查询 | query | 读 | 统计 · 生产计划 |
| 3 | `GET` | `/api/aofei-power-station/powerStationProductionPlanning/pageTarget/export` | 生产计划 · 导出 | query | 读 | 统计 · 生产计划 |

#### 组串明细
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/PowerStation/StringDetail/getDeviceList` | 组串明细 · 获取 | query | 读 | 设备详情 · 组串明细 |
| 2 | `GET` | `/api/aofei-power-station/PowerStation/StringDetail/getStringDetail` | 组串明细 · 获取 | query | 读 | 设备详情 · 组串明细 |
| 3 | `POST` | `/api/aofei-power-station/PowerStation/StringDetail/updateStringDetail` | 组串明细 · 更新 | query | 写 | 设备详情 · 组串明细 |
| 4 | `POST` | `/api/aofei-power-station/PowerStation/StringDetail/v2/deleteStringDetail/{id}` | 组串明细 · 删除 | path | 写 | 设备详情 · 组串明细 |
| 5 | `GET` | `/api/aofei-power-station/PowerStation/StringDetail/v2/getStringDetailList` | 组串明细 · 获取 | query | 读 | 设备详情 · 组串明细 |

#### 组串管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-power-station/PowerStation/string_management/configError` | 组串管理 · 配置错误 | query | 读 | 组串管理（运维） |
| 2 | `GET` | `/api/aofei-power-station/PowerStation/string_management/configError/export` | 组串管理 · 导出 | query | 读 | 组串管理（运维） |
| 3 | `GET` | `/api/aofei-power-station/PowerStation/string_management/getGlobalStringAnalysisCount` | 组串管理 · 获取 | query | 读 | 组串管理（运维） |
| 4 | `GET` | `/api/aofei-power-station/PowerStation/string_management/v2/getPowerStationStringAnalysisList` | 组串管理 · 获取 | query | 读 | 组串管理（运维） |

### 电量与账单（`/api/aofei-energy-benefits`，2 个）

#### 文件管理
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-energy-benefits/file_manager/batchUploadWorkOrder` | 文件管理 · 批量创建 | body | 写 | 计费 · 账单附件 |
| 2 | `POST` | `/api/aofei-energy-benefits/file_manager/previewFile` | 文件管理 · 预览文件 | body | 读 | 计费 · 账单附件 |

### 统计报表（`/api/aofei-statistic`，5 个）

#### 减排统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-statistic/Statistic/EmissionReduction/getEmissionReduction` | 减排统计 · 获取 | query | 读 | 统计 · 减排（运维） |

#### 发电统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-statistic/Statistic/PowerGeneration/curve` | 发电统计 · 曲线数据 | body | 读 | 统计 · 发电统计 |

#### 告警统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-statistic/Statistic/Alarm/GetAlarmInfo` | 告警统计 · 查询告警信息 | query | 读 | 统计 · 告警（运维） |

#### 工单统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-statistic/Statistic/WorkOrder/GetWorkOrderStatistic` | 工单统计 · 查询工单统计 | query | 读 | 统计 · 工单（运维） |

#### 收益统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-statistic/Statistic/Earning/getEarning` | 收益统计 · 获取 | query | 读 | 统计 · 收益（运维） |

### 诊断分析（`/api/aofei-diagnostic-analysis`，13 个）

#### 电站分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-diagnostic-analysis/PowerStationAnalysis/data_Inverter` | 电站分析 · 数据分析 | query | 读 | 分析 · 电站（运维） |
| 2 | `GET` | `/api/aofei-diagnostic-analysis/PowerStationAnalysis/data_powerStation` | 电站分析 · 数据分析 | query | 读 | 分析 · 电站（运维） |
| 3 | `GET` | `/api/aofei-diagnostic-analysis/PowerStationAnalysis/v2/getUnusualString` | 电站分析 · 获取 | query | 读 | 分析 · 电站（运维） |

#### 组串分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-diagnostic-analysis//StringAnalysis/getFullServiceHours` | 组串分析 · 获取 | query | 读 | 分析 · 组串（运维） |

#### 组串异常报告
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-diagnostic-analysis/stringAnomalyReport/downloadReport` | 组串异常报告 · 下载报告 | body | 读 | 分析 · 组串异常报告（运维） |
| 2 | `GET` | `/api/aofei-diagnostic-analysis/stringAnomalyReport/getRegularReport` | 组串异常报告 · 获取 | query | 读 | 分析 · 组串异常报告（运维） |
| 3 | `GET` | `/api/aofei-diagnostic-analysis/stringAnomalyReport/getStringAnomalyPage` | 组串异常报告 · 获取 | query | 读 | 分析 · 组串异常报告（运维） |
| 4 | `GET` | `/api/aofei-diagnostic-analysis/stringAnomalyReport/getStringAnomalyPageByRegularId/{id}` | 组串异常报告 · 获取 | query | 读 | 分析 · 组串异常报告（运维） |
| 5 | `GET` | `/api/aofei-diagnostic-analysis/stringAnomalyReport/selectExceptionStringDetail` | 组串异常报告 · 查询异常组串详情 | query | 读 | 分析 · 组串异常报告（运维） |

#### 逆变器分析
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_GeneratedPower` | 逆变器分析 · 数据分析 | query | 读 | 分析 · 逆变器（运维） |
| 2 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_PowerRatio` | 逆变器分析 · 数据分析 | query | 读 | 分析 · 逆变器（运维） |
| 3 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_StringCurrentDispersion` | 逆变器分析 · 数据分析 | query | 读 | 分析 · 逆变器（运维） |
| 4 | `GET` | `/api/aofei-diagnostic-analysis/InverterAnalysis/data_TransferEfficiency` | 逆变器分析 · 数据分析 | query | 读 | 分析 · 逆变器（运维） |

### 工单管理（`/api/aofei-work-order`，33 个）

#### 工单
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-work-order/v2/workOrder/appointWorkOrder` | 工单 · 指派 | body | 写 | 运维 · 工单 |
| 2 | `POST` | `/api/aofei-work-order/v2/workOrder/deleteWorkOrder` | 工单 · 删除 | body | 写 | 运维 · 工单 |
| 3 | `POST` | `/api/aofei-work-order/v2/workOrder/extension` | 工单 · 延期 | body | 写 | 运维 · 工单 |
| 4 | `GET` | `/api/aofei-work-order/v2/workOrder/getOperationMan` | 工单 · 获取 | query | 读 | 运维 · 工单 |
| 5 | `GET` | `/api/aofei-work-order/v2/workOrder/getResponsiblePerson` | 工单 · 获取 | query | 读 | 运维 · 工单 |
| 6 | `GET` | `/api/aofei-work-order/v2/workOrder/getWorkOrder` | 工单 · 获取 | query | 读 | 运维 · 工单 |
| 7 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInspection/{id}` | 工单 · 按ID操作 | path | 读 | 运维 · 工单 |
| 8 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInspection/audit` | 工单 · 审核 | body | 写 | 运维 · 工单 |
| 9 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInspection/create` | 工单 · 新增 | body | 写 | 运维 · 工单 |
| 10 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInspection/create/batch` | 工单 · 批量创建 | body | 写 | 运维 · 工单 |
| 11 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInspection/update` | 工单 · 更新 | body | 写 | 运维 · 工单 |
| 12 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/audit` | 工单 · 审核 | body | 写 | 运维 · 工单 |
| 13 | `POST` | `/api/aofei-work-order/v2/workOrder/orderInverterAlarm/update` | 工单 · 更新 | body | 写 | 运维 · 工单 |
| 14 | `GET` | `/api/aofei-work-order/v2/workOrder/orderStringUphold/{id}` | 工单 · 按ID操作 | path | 读 | 运维 · 工单 |
| 15 | `POST` | `/api/aofei-work-order/v2/workOrder/orderStringUphold/audit` | 工单 · 审核 | body | 写 | 运维 · 工单 |
| 16 | `POST` | `/api/aofei-work-order/v2/workOrder/orderStringUphold/update` | 工单 · 更新 | body | 写 | 运维 · 工单 |
| 17 | `POST` | `/api/aofei-work-order/v2/workOrder/updateWorkOrderState/complete` | 工单 · 完成 | body | 写 | 运维 · 工单 |
| 18 | `POST` | `/api/aofei-work-order/v2/workOrder/uploadFile` | 工单 · 上传文件 | body | 写 | 运维 · 工单 |

#### 工单统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/add` | 工单统计 · 新增 | query | 写 | 统计 · 工单（运维） |
| 2 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/add_diagnostic` | 工单统计 · 新增 | body | 写 | 统计 · 工单（运维） |
| 3 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/delete` | 工单统计 · 删除 | body | 写 | 统计 · 工单（运维） |
| 4 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/endWorkOrder` | 工单统计 · 结束 | body | 写 | 统计 · 工单（运维） |
| 5 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/list` | 工单统计 · 列表查询 | query | 读 | 统计 · 工单（运维） |
| 6 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/listRecord` | 工单统计 · 记录列表 | query | 读 | 统计 · 工单（运维） |
| 7 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/list_UserId` | 工单统计 · 当前用户列表 | query | 读 | 统计 · 工单（运维） |
| 8 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/list_workOrderRecord` | 工单统计 · 工单记录列表 | query | 读 | 统计 · 工单（运维） |
| 9 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/queryByIdWithFile` | 工单统计 · 按ID查询详情(含附件) | query | 读 | 统计 · 工单（运维） |
| 10 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/query_circulation` | 工单统计 · 查询 | query | 读 | 统计 · 工单（运维） |
| 11 | `GET` | `/api/aofei-work-order/WorkOrder/workOrder/query_permission` | 工单统计 · 查询 | query | 读 | 统计 · 工单（运维） |
| 12 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/update` | 工单统计 · 更新 | query | 写 | 统计 · 工单（运维） |
| 13 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/update_acceptance` | 工单统计 · 更新 | body | 写 | 统计 · 工单（运维） |
| 14 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/update_cancel/{id}` | 工单统计 · 更新 | path | 写 | 统计 · 工单（运维） |
| 15 | `POST` | `/api/aofei-work-order/WorkOrder/workOrder/update_circulation` | 工单统计 · 更新 | body | 写 | 统计 · 工单（运维） |

### 告警管理（`/api/aofei-alarm`，8 个）

#### 告警统计
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-alarm/Alarm/page` | 告警统计 · 分页列表 | body | 读 | 统计 · 告警（运维） |

#### 故障分类
| # | 方法 | 路径 | 说明 | 传参 | 读写 | 主要页面 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST` | `/api/aofei-alarm/fault/type/delete` | 故障分类 · 删除 | body | 写 | 告警分类（运维） |
| 2 | `POST` | `/api/aofei-alarm/fault/type/mapping/delete` | 故障分类 · 删除 | body | 写 | 告警分类（运维） |
| 3 | `GET` | `/api/aofei-alarm/fault/type/mapping/page` | 故障分类 · 分页列表 | query | 读 | 告警分类（运维） |
| 4 | `POST` | `/api/aofei-alarm/fault/type/mapping/parse/csv` | 故障分类 · CSV导入 | body | 写 | 告警分类（运维） |
| 5 | `POST` | `/api/aofei-alarm/fault/type/mapping/update` | 故障分类 · 更新 | body | 写 | 告警分类（运维） |
| 6 | `GET` | `/api/aofei-alarm/fault/type/page` | 故障分类 · 分页列表 | query | 读 | 告警分类（运维） |
| 7 | `POST` | `/api/aofei-alarm/fault/type/update` | 故障分类 · 更新 | body | 写 | 告警分类（运维） |

## 五、统计
| 平台 | 接口数 |
| --- | --- |
| 营帐 | 176 |
| 公共 | 8 |
| 运维 | 83 |
| **合计** | **267** |

按服务分布：
| 服务 | 中文 | 接口数 |
| --- | --- | --- |
| `aofei-power-station` | 电站与设备 | 60 |
| `aofei-energy-benefits` | 电量与账单 | 53 |
| `aofei-system` | 系统管理 | 46 |
| `aofei-work-order` | 工单管理 | 33 |
| `aofei-system-setting` | 系统设置 | 26 |
| `aofei-diagnostic-analysis` | 诊断分析 | 16 |
| `aofei-online-monitor` | 在线监控 | 8 |
| `aofei-alarm` | 告警管理 | 8 |
| `aofei-statistic` | 统计报表 | 6 |
| `auth-server` | 认证 | 6 |
| `aofei-bank` | 银行流水 | 3 |
| `aofei-manager` | 登录与菜单 | 2 |

> **关于新版前端**：`gfgj.aofeine.com` 与本站在同一后端，但前端产物更新，额外声明了 136 个接口（含租赁计费 `aofei-charg` 16 个、开票预览/上传等）。差集清单见 [`extra-newer-build.md`](./extra-newer-build.md)，如需接入请先按该文件逐条验证权限。

## 六、抓取与验证方法
1. 抓取 `https://public.aofeine.com/`，解析 `umi.42d124f1.js` 中的 webpack chunk map，得到 62 个页面 chunk 的 `<name>.<hash>.async.js` 文件名并全部下载。
2. 对每个 chunk 用「字符串字面量 + 紧随其后的 `method:"X"`」匹配请求定义：原站所有请求均写成 `request("/api/...",{method:"GET|POST", ...})`，方法关键字平均距 URL 结尾 7 个字符，最大 18 个字符，因此方法判定可靠。
3. 用 `username/password + platform=charging` 真实登录取得 token，并做两轮实测：
   - 对 **60** 个「营帐 + GET + 无路径参数」接口逐一发起 GET：**36** 个直接返回 `code=200`，**17** 个因缺少必填查询参数返回 500，**0** 个返回 405，说明 GET 方法标注无误。
   - 对 9 个查询类接口用 POST 反证：`selectBilling`、`selectEnergyConfirmation` 返回 200；`selectRole`、`selectAccount`、`selectOrgan`、`getKey`、`getMenuForTree`、`aging_statistics/page`、`selectCharging` 返回 405，与其 GET 标注一致。
4. 未对写接口（新增/更新/删除/审核/推送等）发起真实调用，避免污染账号数据；读写属性已在表中标注。
