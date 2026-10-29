# 电站信息（运维平台 /PowerStation/powerStation/edit/:id）复刻记录

源站：`https://gfgj.aofeine.com/PowerStation/powerStation/edit/:id`（详情为同一页面，history state `type:'look'`）
本地路由：`/PowerStation/powerStation/edit/:id`（详情带 `?mode=look`）
页面文件：`src/views/oam/powerstation/station/edit.vue`
原站 chunk：`p__PowerStation__powerStation__edit__index.f1c46338.async.js`

## 1. 字段与接口映射

详情/编辑共用一套表单，数据来自 `GET power_station/selectById/{id}`：

| 字段 | 接口字段 | 控件 | 说明 |
|---|---|---|---|
| 能源公司 | `settlementorganizationname` | 只读输入框 | 仅编辑/详情显示，新建不显示（与源站一致） |
| 电站名称 | `name` | 输入框 | 必填 |
| 电站类型 | `powerstationtype` | 单选：集中式 `Centralization` / 分布式 `Distributed` | 与源站 Radio.Group 一致 |
| 所在地区 | `provincecitydistrict` | 输入框 | 接口值如 `安徽省-安庆市-怀宁县` |
| 负责人 | `chargeperson` | 输入框 | |
| 手机号码 | `phone` | 输入框 | |
| 业主名 | `contactOwner` | 输入框 | 列表接口不返回，仅详情返回 |
| 业主电话 | `contactPhone` | 输入框 | 列表接口不返回，仅详情返回 |
| 装机容量 | `installcapacity` | 数字输入框，后缀 `kwp` | |
| 投资总额 | `investmentTotal` | 数字输入框，后缀 `元` | |
| 建站时间 | `builddate` | 日期选择 | |
| 发电模式 | `powergenerationmode` | 下拉 | `UserInternet` → 自发自用余电上网 |
| 电站类别 | `powerstationcategory` | 下拉，选项来自 `power_station/powerstationcategory` | 值为类别 uuid，空值显示「请选择」 |
| 并网点电压 | `gridsupplypointvoltage` | 下拉：220V/380V/10kV/35kV/100kV | 接口存 `_380V`，页面展示 `380V` |
| 经度 / 纬度 | `longitude` / `latitude` | 数字输入框（6 位小数） | |
| 详细地址 | `address` | 多行文本，独占整行 | |

布局：`grid-cols-1 md:grid-cols-2 xl:grid-cols-4`，与源站 `colProps:{xl:6,md:12}`（4 列/2 列）一致。

## 2. 真实数据核对（安徽安庆市国建悦美光伏电站）

`selectById/236720457429461667` 返回：

- `settlementorganizationname`：安庆奥飞新能源有限公司
- `contactOwner`：阮卫华；`contactPhone`：15855543584
- `installcapacity`：892.2；`investmentTotal`：3392017.89
- `builddate`：2023-09-26；`powerstationtype`：Distributed
- `gridsupplypointvoltage`：`_380V`；`powerstationcategory`：null（页面显示「请选择」）

详情页 17 个输入框全部禁用并正确回显；编辑页可编辑（能源公司保持只读）。

## 3. 验证

- 详情：`/PowerStation/powerStation/edit/236720457429461667?mode=look`，截图 `shots/station-edit-detail.png`
- 编辑：同一路径不带 `mode`，`保存 / 返回` 按钮可见，控制台无报错
- 保存未在真实数据上执行（避免改动生产数据），提交体字段与上表一致
