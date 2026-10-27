# 光伏营账平台页面克隆子任务说明

## 必读技能

阅读并遵循：

`D:\projects\aofeine\.opcteam\skills\clone-website\SKILL.md`

技能中的 `src/app/`、`src/components/sites/` 是通用模板路径，本项目使用 Vben 结构，请遵循当前项目路径。

## 项目

- 工作目录：`D:\projects\aofeine-yz`
- Vue 3 + Vben Admin + Ant Design Vue
- 页面目录：`src/views/power-station/`
- 真实源站：`https://public.aofeine.com`

## 真实页面证据

- 已登录态：`.tmp/aofeine-auth.json`（不要输出 token、账号、密码）
- 已抓取桌面/移动证据：`.tmp/research/<slug>-desktop.png`、`-mobile.png`、`-desktop.json`、`-mobile.json`
- 重新抓取命令（工作目录根）：

```bash
node .tmp/automation/audit.mjs <slug> <path>
```

例如：

```bash
node .tmp/automation/audit.mjs charge-aging /Charge/aging
```

- 如需要真实图片资源，可下载到 `public/sites/aofeine/assets/<slug>/`，代码用 `/sites/aofeine/assets/<slug>/...` 引用。不要下载不需要的资源。

## 写入范围（硬约束）

只允许写：

1. 分配给你的页面文件（以及该页面同目录下的子组件）
2. `docs/research/aofeine/pages/<slug>.md`
3. `public/sites/aofeine/assets/<slug>/`

禁止修改：

- `src/router/**`
- `src/layouts/**`
- `src/preferences.ts`
- `src/views/power-station/components/**`
- `src/views/power-station/config/**`
- `src/views/power-station/mock/common.ts`
- `package.json`、`pnpm-lock.yaml`、`vite.config.ts`
- 其他页面文件

不要运行 `pnpm install`、`pnpm build`、`pnpm typecheck`。

## 组件规则

- 使用 Vue 3 `<script setup lang="ts">`。
- 使用 Vben 组件与 Ant Design Vue 组件，不引入新依赖。
- 图标使用 `@vben/icons` 中已导出的 lucide 组件（Eye/Download/Trash2/RefreshCw/Settings/Search/Maximize2 等）或 antdv 图标；不要使用运行时 `IconifyIcon`。
- 表格型页面优先复用 `src/views/power-station/components/list-page-view.vue` 和 `components/types.ts` 的 `ListPageConfig`；在页面文件内定义局部 config 和 mock 数据。
- 视觉遵循当前 Vben 风格；内容、字段、列、操作、空状态、分页、弹窗行为贴近真实页面。
- 查询/重置、页签、分页、页大小、新建/编辑/删除/确认/查看等主要交互要可用（可用本地 mock + antdv Modal/Drawer）。
- 桌面 1600px、移动 390px 页面不能横向溢出；表格自身可横向滚动。

## 交付文档

`docs/research/aofeine/pages/<slug>.md` 记录：

- 源 URL
- 桌面/移动截图路径
- 页面结构、筛选、表头、操作
- 资产映射（或 none）
- 与旧实现的差异
- 仍存在的 gap

## 返回

完成后在最终回复中给出一段简短结果：slug、目标文件、完成内容、仍未完成的点。
