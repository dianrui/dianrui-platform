# 获取设备（/PowerStation/huawei/device）复刻记录

## 源信息

- 源站页面：<https://gfgj.aofeine.com/PowerStation/huawei/device>（光伏运维平台）
- 页面/页签标题：`获取设备`（菜单 key `menu.PowerStation.PowerStationHuaweiDevice`）
- 入口：运维平台「设备列表」右上角主按钮左侧的「获取逆变器」；源站点击后跳转到本页
- 抓取证据（2026-10-30）：
  - 桌面 1600×1000：`.tmp/gfgj/huawei-device/target-1600.png`、`step1-selected-1600.png`、`step2-1600.png`
  - 移动 390×844：`.tmp/gfgj/huawei-device/target-390.png`
  - DOM / 文案：`target-dom.json`、`target-text.txt`、`step2-dom.json`、`step2-text.txt`
  - 接口样本：`apis.json`、`step2-apis.json`
  - 源站页面 chunk：`.tmp/gfgj/huawei-device/page.js`、`umi.js`
- 源站实现要点（Umi + ProTable）：
  - `Steps` 三步：选择电站 → 获取逆变器 → 生成逆变器；切换步骤只改当前索引，三块内容用 `display` 切换。
  - 第 1 步表格勾选电站，`getAllStation?current=1&pageSize=999` 一次取 355 条后前端分页。
  - 第 2 步按 `stationCode=a,b` 调 `getHuaWeiDevice?current=1&pageSize=999`，勾选逆变器。
  - 第 3 步先 `addDevices` 批量建设备，再用返回的 `dynamicobjectid` 调 `device_management/add/value` 写入额定输出功率（`fieldId=217298682020626946`）。
  - 底部操作栏 `position: fixed; bottom: 0; padding: 15px 40px; border-top: 1px solid #f1f1f1`，按钮右对齐；完成后刷新设备列表页签并关闭本页签。

## 本地实现

- 路由：`/PowerStation/huawei/device` → `src/views/oam/powerstation/huawei/device/index.vue`
  （路由已存在于 `src/router/routes/modules/oam/powerstation.ts`，`hideInMenu: true`，本次未改路由）
- 页面文件：`src/views/oam/powerstation/huawei/device/index.vue`（整体重建，原 vxe-table 占位页已被替换）
- 接口：`src/api/oam/powerstation/huawei.ts`
  - `getAllHuaweiStations()` → `/aofei-power-station/PowerStation/huawei_device/getAllStation`
  - `getHuaweiInverters({ stationCode })` → `/aofei-power-station/PowerStation/huawei_device/getHuaWeiDevice`
  - `addHuaweiDevices(payload)` → `/aofei-power-station/PowerStation/huawei_device/addDevices`
  - `addHuaweiDeviceValues(values)` → `/aofei-power-station/PowerStation/device_management/add/value`
  - 均使用 `responseReturn: 'body'` 保留 `code/data/total`，与原站判断一致
- i18n：`powerstation.huawei.steps / tips / columns / prev / finish / cancelSelection`（中英文均已补齐）
- 资产：**none**（全部使用 Vben / Ant Design Vue 组件与图标）
- 复用：`@vben/common-ui` 的 `Page`、`@vben/hooks` 的 `useTabs`、antdv `Steps / Card / Alert / Table / Result / Button`

## 布局

1. **页头**：标题「获取设备」（`Page`），不重复页脚版权。
2. **步骤卡**：白色圆角卡，`Steps` 横向三步；移动端 antdv 自动切换为纵向。
3. **内容卡**（同一时间只显示一块，结构对齐源站）：
   - 第 1 步：黄色提示条「请勾选您要创建设备的电站」+ 电站表格（勾选列、电站编号、电站名称、装机容量（kwp）、详细地址、联系人、联系方式）+ 勾选汇总条「已选择 N 项 / 取消选择」+ 前端分页（10/20/50/100 条每页）。
   - 第 2 步：黄色提示条 message「已获取 N 个设备」、description「请勾选您要创建的设备」+ 逆变器表格（勾选列、所属电站、设备名称、设备SN号、额定输出功率（w））。
   - 第 3 步：`Result` 成功态「已成功创建 N 个设备」+ 已选逆变器表格（无勾选列、无分页文案差异）。
4. **底部固定操作栏**：右对齐；`上一步` 在第 2/3 步出现；主按钮依次为 `获取逆变器` / `生成逆变器` / `完成`。
   - 由于本项目布局底部有 40px 版权栏，操作栏固定在版权栏上方（`bottom: 40px`），避免遮挡/点击穿透；移动端版权栏随页面滚动，操作栏回到 `bottom: 0`。

## 字段与列

| 步骤 | 列标题 | 字段 | 说明 |
| --- | --- | --- | --- |
| 1 | 电站编号 | `siteno` | 勾选列 rowKey |
| 1 | 电站名称 | `name` | — |
| 1 | 装机容量（kwp） | `installcapacity` | 数值原样展示 |
| 1 | 详细地址 | `address` | 超长省略 |
| 1 | 联系人 | `chargeperson` | 空值显示 `-`（源站接口一般不返回该字段） |
| 1 | 联系方式 | `phone` | 空值显示 `-` |
| 2/3 | 所属电站 | `stationCode` | 用第 1 步电站 `siteno` 回查 `name`，查不到显示 `-` |
| 2/3 | 设备名称 | `devName` | — |
| 2/3 | 设备SN号 | `id` | 逆变器 ESN，同时作为生成设备的 `sn` |
| 2/3 | 额定输出功率（w） | `ratedOutputPower` | — |

## 数据与请求

- 第 1 步：`GET getAllStation?current=1&pageSize=999` → `data[]`（实测 355 条），前端分页。
- 第 2 步：`GET getHuaWeiDevice?current=1&pageSize=999&stationCode=<siteno 逗号拼接>` → `data[]`；单站可能返回 0 条。
- 第 3 步：
  - `POST addDevices` body 为数组：`{ sn, name, latitude, longitude, esncode, powerstationuuid }`（`powerstationuuid` 由 `stationCode → siteno → uuid` 回查，找不到时缺省，与源站一致）。
  - 成功后 `POST device_management/add/value`：`{ value: ratedOutputPower, fieldId: '217298682020626946', dynamicobjectid: addDevices 返回的 data[sn] }`。
  - 两个接口 `code === 200` 后才进入第 3 步；失败由请求拦截器统一提示。
- 完成：`router.push('/PowerStation/device')` 后按当前路径关闭「获取设备」页签，回到设备列表（列表重新挂载并拉取最新数据）。

## 交互

- **勾选电站/逆变器**：antdv Table `rowSelection`，跨页勾选由受控 `selectedRowKeys` 维护；顶部汇总条可「取消选择」。
- **获取逆变器**：未选电站时 `message.info('请勾选您要创建设备的电站')`，不请求；请求期间主按钮 loading，取消选择会清空。
- **生成逆变器**：未选逆变器时提示「请勾选您要创建的设备」；成功后进入第 3 步并展示已生成的设备。
- **上一步**：第 2/3 步可回退，保留已获取的逆变器与勾选。
- **完成**：回到设备列表并关闭本页签。
- **空状态**：表格「暂无数据」；移动端表格在卡片内横向滚动。

## 与源站的差异

1. **底部操作栏位置**：源站贴浏览器底边；本项目布局有 40px 版权栏，操作栏固定在其上方（移动端仍贴底），避免与布局页脚重叠导致按钮不可点击。
2. **表格渲染**：源站 ProTable 带「已选择 N 项 / 取消选择」内置条；本地用 antdv Table + 自绘同样式汇总条，视觉/文案一致。
3. **分页文案**：统一为「第 1-10 条/总共 N 条」，与源站一致；每页条数 10/20/50/100。
4. **颜色与圆角**：表头沿用本项目运维表格的浅蓝 `#d7e8ff`，卡片圆角 6px，与源站观感一致但非逐像素对齐。
5. **移动端**：源站表格在 390px 下出现文字重叠；本地为表格设置 `scroll.x`，改为卡片内横向滚动，无页面级横向溢出。

## 仍存在的 gap

1. **真实生成未在生产账号执行**：第 3 步写接口只在本地通过 Playwright 路由拦截验证请求体与状态流转，未对 `gfgj.aofeine.com` 真实写入设备。
2. **额度/权限**：源站按账号权限可能返回 425/401，本页仅依赖全局拦截器提示，未做页面级空态说明。
3. **`chargeperson`**：源站 `getAllStation` 样本未返回联系人字段，本地显示 `-`；若后端补字段可直接展示。
4. **步骤切换动画**：源站也无过渡动画，本地保持即时切换。

## 验证

- Playwright（本地 dev server `http://localhost:5666`，运维平台账号登录）：
  - 设备列表 6 个类型页签渲染、切换到「计量表」总数由 2872 → 973；
  - 「获取逆变器」跳转 `/PowerStation/huawei/device`（SPA 路由，不整页刷新）；
  - 第 1 步 355 条电站、勾选汇总「已选择 2 项」；
  - 第 2 步 `getHuaWeiDevice` 真实请求参数 `stationCode=NE%3D34192811`（单站 0 条时提示「已获取0个设备」）；
  - 第 3 步通过路由拦截验证 `addDevices` / `add/value` 请求体与「已成功创建 2 个设备」；
  - 「完成」回到 `/PowerStation/device` 且「获取设备」页签关闭；
  - 1600px / 390px 均无页面级横向溢出，控制台无报错。
- `pnpm typecheck`：本次改动文件（`src/views/oam/powerstation/huawei/device`、`src/views/oam/powerstation/device`、`src/api/oam/powerstation/huawei.ts`、locales）无新增类型错误；仓库既有 `packages/**` 错误仍存在。
- `pnpm build`：见交付说明。

## 截图

第 1 步：

![获取设备 · 选择电站](../../../screenshots/huawei-device-step1.png)

第 2 步：

![获取设备 · 获取逆变器](../../../screenshots/huawei-device-step2.png)

第 3 步：

![获取设备 · 生成逆变器](../../../screenshots/huawei-device-step3.png)

移动端：

![获取设备 · 移动端](../../../screenshots/huawei-device-mobile.png)
