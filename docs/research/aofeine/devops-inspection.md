# 巡检工单（/DevOps/workOrder/INSPECTION_ORDER）克隆记录

## 一、源信息

- 源页面 URL：<https://gfgj.aofeine.com/DevOps/workOrder/INSPECTION_ORDER>（光伏运维平台）
- 本地页面：`src/views/oam/devops/work-order/index.vue`（运维平台）
- 本地路由：`/DevOps/workOrder/INSPECTION_ORDER`
- 弹窗组件：
  - 查看：`src/views/oam/devops/work-order/components/inspection-view-modal.vue`
  - 编辑：`src/views/oam/devops/work-order/components/inspection-edit-modal.vue`
  - 导出：`src/views/oam/devops/work-order/components/inspection-export-modal.vue`
  - 转派 / 延期 / 取消 / 审核：`index.vue` 内联 Modal
- 枚举与字典：`src/views/oam/devops/work-order/work-order-meta.ts`
- 截图证据：`docs/research/aofeine/devops-inspection/shots/`

## 二、列表

筛选区（源站 → 本地一致）：名称、电站、巡检类型、工单状态、审核状态、重置、查询。

表格列：名称、电站、工单类型、巡检类型、开始/完成时间（只显示日期）、工作负责人、接单人、工单状态（彩色圆点）、审核状态、创建时间、创建人、操作（固定右侧）。

操作列按源站顺序：**查看 / 编辑 / 转派 / 延期 / 取消 / 导出**；源站仅在未完成工单上显示编辑、转派、延期、取消，本地沿用该规则（`workOrderState !== 'Complete'`），已完成工单只有查看、导出。取消为红色文字。

## 三、新建巡检单（Drawer）

来源页：`/DevOps/workOrderNew/addInspection`（源站为独立页面，本地改为右侧 Drawer）。

- 基础信息（3 列）：工作负责人\*（选择电站后可选）、巡检类型\*、屋顶结构、接单人\*、关联工单、摘要（跨 2 列）、摘要附件。
- 选择电站：省份/电站树 + 查询 + 「批量」开关（批量时可多选）。
- 选择巡检项目：未选巡检类型时提示“请先选择巡检类型”；选择后按类型给出项目树，支持查询与全选：
  - 电站巡检：光伏逆变器检查、光伏组件检查、桥架外观检查、光伏并网柜检查、直/交流电缆检查、mc4接头检查
  - 协查：其他、漏水、功率因素、并网柜跳闸、逆变器跳闸、通讯棒更换、业主拆装厂房、四可设备安装/调试
  - 电站清洗：需要清洗；抄表器/漏水/功率因数/厂房拆装/数据补采：同名单项
- 提交校验：工作负责人、巡检类型、接单人必填，电站与巡检项目至少一项。
- 提交生成工单名 `巡检单-{省份}-{yyyyMMddHHmmss}`，写入 `inspectionType`、`operationMan` 与展开后的 `itemList`。

## 四、弹窗内容（参考源站详情 / 编辑页）

### 查看巡检单

来源页：`/DevOps/workOrderNew/inspectionDetail/:id`（源站为独立页面，本地改为弹窗）。

- 基础信息（3 列）：电站名称、工作负责人、业主名、业主电话、屋顶结构、派单时间、完成时间、巡检类型、工单状态、工单类型、接单人、延期时间、摘要；有延期原因时追加一行。
- 巡检项目列表：序号、巡检项目（`checkType`）、检查范围（`checkItem`）、备注、检查结果/修复（正常绿 / 异常红）、附件。
- 备注：只读 TextArea，`0 / 255` 计数。

### 编辑巡检单

来源页：`/DevOps/workOrderNew/inspectionEdit/:id`。

- 基础信息：电站名称、工作负责人、屋顶结构、派单时间、完成时间、巡检类型、工单状态、摘要只读；**业主名、业主电话可编辑**。
- 巡检项目列表：每行可改「检查结果/修复」（正常 / 异常，异常时追加填写异常原因）并上传附件；巡检项目、检查范围、备注只读。
- 备注：TextArea，限 255 字，`show-count`。
- 提交调用 `saveWorkOrder`，落库业主信息、备注与 `itemList`。

### 转派工单

- 摘要：工单名称、电站、当前负责人。
- 表单：工作负责人、接单人（均为源站人员下拉，必填），提交调用 `appointWorkOrder`。

### 延期

- 延期时间：日期区间（开始 → 结束，必填，开始须早于结束）。
- 延期原因：TextArea，限 200 字，`show-count`，必填。
- 提交调用 `extension`，写入 `extensionStartTime / extensionEndTime / extensionRemark`。

### 取消

源站为 Popconfirm「提示 / 请确认是否取消！」；按需求改为弹窗确认，确认调用 `deleteWorkOrder`，成功后列表移除该工单。

### 导出

源站为「确认导出吗？」并下载工单 PDF；本地改为弹窗：展示工单名称、电站、巡检类型、状态与格式（PDF），确认后按详情数据离屏渲染并调用 `html2canvas + jsPDF` 生成 `{工单名称}.pdf`，失败时回退为 CSV。

## 五、接口（与原站路径一致）

| 用途 | 源站接口 | 本地 Mock |
| --- | --- | --- |
| 列表 | `POST /aofei-work-order/v2/workOrder/getWorkOrder` | `getWorkOrder.post.ts`（新增 `inspectionType` 过滤） |
| 详情 | `GET /aofei-work-order/v2/workOrder/{id}` | `[id].get.ts` |
| 保存 | `POST /aofei-work-order/v2/workOrder/save` | `save.post.ts`（支持业主信息、备注、itemList） |
| 转派 | `POST /aofei-work-order/v2/workOrder/appointWorkOrder` | `appointWorkOrder.post.ts` |
| 延期 | `POST /aofei-work-order/v2/workOrder/extension` | `extension.post.ts` |
| 取消 | `POST /aofei-work-order/v2/workOrder/deleteWorkOrder` | `deleteWorkOrder.post.ts` |
| 人员 | `GET .../getResponsiblePerson`、`GET .../getOperationMan` | 同名文件 |

巡检类型与检查结果字典对齐源站 `order_inspection_item`、`order_inspection_item_check_result`；巡检单 mock 数据补充 `inspectionType`、`contactOwner`、`contactPhone`、`appointTime`、`roofStructure`、`remarkPrompt`、`remark`、`itemList`。

## 六、验证

- 浏览器（1600×1000、1280×800、768×900）：查看、编辑（含检查结果与备注保存）、转派、延期、取消、导出均可用；无控制台报错、无 4xx/5xx。
- 新建巡检单：未选电站时工作负责人禁用；选择巡检类型后巡检项目按类型展开并可查询/全选；未填必填项提交会被拦截；提交后列表首行出现 `巡检单-浙江省-20261028221023`，查看弹窗的巡检类型与 6 条巡检项目与所选一致。
- 编辑保存后重新打开查看弹窗可见业主名 / 电话 / 检查结果 / 备注更新；转派后负责人、接单人更新；延期后查看弹窗显示延期时间与原因；取消后列表行数减一；导出下载 `巡检单-XXX.pdf`。
- 未覆盖：源站「转派」依赖区域人员接口（`regionId`），本地 Mock 返回全量人员；附件上传仅保留文件名，不落存储。
