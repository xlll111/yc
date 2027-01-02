# AGENTS.md — 项目快速理解指南

> 面向 AI 协作者的项目地图。阅读本文后应能定位任何功能对应的页面、状态、接口与样式文件，并了解项目约定与坑点。
> 本文档只描述现状，不改变代码行为；如代码与本文冲突，以代码为准。

## 1. 项目定位

**YCMAIN（yc）** 是一个基于 **Vue 3 + TypeScript + Vite** 的 Web 前端，主要服务于一套“设备/教室电脑管控”系统：

- **配套客户端**：Windows 端客户端程序（仓库外），上报心跳、执行管控指令（联网控制、U 盘管控、系统限制、快捷指令、DNS 记录、截屏等）。
- **控制台**：本前端负责用户登录/个人中心、客户端列表与单机管理（总览、设置、快捷指令、实时操控、联网授权、白名单、U 盘记录、DNS 记录）、全局设置、周报。
- **其他模块**：云盘（`/cloud`）、慧云云盘镜像（`/shxzhy_drive`）、慧云账号登录（`/login/shxzhy`）、OAuth 授权页（`/oauth/authorize`）、VitePress 文档站（`docs/`）。

后端不在本仓库，前端通过两组 HTTP API 访问：

| 封装 | 默认 baseURL（可被环境变量覆盖） | 用途 |
| --- | --- | --- |
| `src/utils/request.ts` | `VITE_API_BASE_URL0` 或 `https://yc-server-v.xlll.dpdns.org` | 主业务后端（用户、客户端、云盘、周报、慧云云盘镜像等） |
| `src/utils/request1.ts` | `VITE_API_FILE_URL0` 或 `https://class.xlll.dpdns.org` | 截屏文件服务（`/api/get_screenshots`） |

## 2. 技术栈与工程约定

- 框架：Vue 3（`<script setup>` 为主，少量 Options API）、Vue Router 5、Pinia 3
- 构建：Vite 5、`@vitejs/plugin-vue`、`vite-plugin-vue-devtools`
- UI/样式：手写组件 + CSS（大量 scoped 样式）、Tailwind CSS v4（`@tailwindcss/vite`，仅 `src/styles/tailwind.css` 引入，周报页大量使用）、Sass（由 Vite `additionalData` 自动注入 `variables/mixins/common/reset`）
- 组件库：Element Plus（按需局部引入，主要用 `ElMessage`、`el-input`、`el-button`、`el-checkbox` 等）
- 图表：ECharts 6 + vue-echarts（周报页）
- 日期：dayjs（`main.ts` 中注册 utc/timezone 插件，统一按 `Asia/Shanghai` 展示）；另外 `package.json` 未显式声明 dayjs 依赖（由依赖树带入）
- 代码规范：Prettier（无分号、单引号、宽度 100）、oxlint + ESLint、vue-tsc 类型检查
- 别名：`@` → `src/`
- 语言：界面与注释均为简体中文；无 i18n

### 常用命令

```bash
npm run dev          # 开发服务器（需 certs/ 证书，见下）
npm run docs:dev     # VitePress 文档站（默认 5174）
npm run build        # 并行 type-check + vite build
npm run lint         # oxlint --fix + eslint --fix
npm run format       # prettier 格式化 src/
```

**开发注意**：

- `vite.config.ts` 的 `server` 强制使用 HTTPS，读取 `./certs/local.yc.xlll.dpdns.org.pem` 与 `...-key.pem`，host 固定为 `local.yc.xlll.dpdns.org`，端口 5173。`certs/` 是本地私有目录（被 git 忽略），缺失时 `npm run dev` 会直接报错。
- `/docs` 由 Vite 代理到 `http://localhost:5174`（VitePress dev 端口），因此需先启动 `npm run dev`，再启动 `npm run docs:dev`，且 VitePress 配置 `base: '/docs/'`。
- 环境变量在 `.env.local`（不入库/不要提交），仅使用键名：`VITE_API_BASE_URL0`、`VITE_API_FILE_URL0`、`VITE_ZXHY`。**不要读取或输出真实值。**
- `VITE_ZXHY=true` 时：路由改用 hash 模式，构建 `base` 改为 `/s/ycw`（推测用于某类子路径/内嵌部署）。

## 3. 目录结构

```
yc/
├─ src/
│  ├─ main.ts                 # 应用入口：Pinia、Router、全局 $filters、样式入口
│  ├─ App.vue                 # 全局骨架：TopBar + router-view + 全局 Spinner；启动时拉取用户信息并预加载首页
│  ├─ router/index.ts         # 全部路由、鉴权守卫、全局 loading
│  ├─ api/                    # 接口定义（按域拆分）
│  │  ├─ user.ts              # 用户/认证/OAuth/慧云登录/全局设置
│  │  ├─ clients.ts           # 客户端管理/快捷指令/实时操控/周报
│  │  ├─ admin.ts             # 管理员接口：GET /admin/logs 日志查询（仅 role=99）
│  │  └─ flie.ts              # 截屏接口（文件名拼写如此，勿改引用）
│  ├─ stores/                 # Pinia
│  │  ├─ userStore.ts         # 用户、token、角色、权限、登录/注册/慧云/设置/OAuth
│  │  ├─ clientStore.ts       # 当前选中客户端 + 该客户端全部数据与操作
│  │  ├─ cloudStore.ts        # 云盘：目录导航/列表/上传引擎/权限缓存（较大，TS）
│  │  ├─ loading.ts           # 全局 loading 遮罩
│  │  ├─ AsyncState.ts        # defineAsyncState：把 null/哨兵值包装成 {data, loaded, error}
│  │  └─ counter.ts           # 模板遗留，未被引用
│  ├─ composables/            # 组合式函数
│  │  ├─ cloudHelpers.ts      # 云盘格式化/截断/mtime 兜底/simpleUuid
│  │  ├─ useFileActions.ts    # 云盘文件/文件夹动作统一入口
│  │  ├─ useFileDownload.ts   # 云盘下载（meta → 临时 url → blob）
│  │  ├─ useUploadQueue.ts    # 云盘上传队列 UI 封装
│  │  ├─ useFileIcon.ts       # 本地文件图标判定
│  │  └─ useMiddleEllipsis.js # UUID 中间省略 composable（客户端头部展示）
│  ├─ components/             # 全局/业务组件
│  │  ├─ TopBar.vue           # 全站顶栏（导航、换源、用户菜单、移动端菜单）
│  │  ├─ SideBar.vue          # 控制台侧边栏（菜单定义在组件内）
│  │  ├─ Spinner.vue / LoadingState.vue / ToggleSwitch.vue / DatePicker.vue
│  │  ├─ FileIcon.vue / blank.vue / icons/
│  │  └─ cloud/               # 云盘专用组件（弹窗、工具栏、文件表、目录树、上传面板、协作者等）
│  ├─ views/                  # 页面级组件（见第 4 节路由表）
│  │  ├─ client/              # 单客户端管理各 Tab
│  │  ├─ cloud/CloudPage.vue  # 云盘页
│  │  ├─ weekly-report/       # 周报渲染（容器 + components + composables + utils）
│  │  └─ weekly-report-console/WeeklyReportPanel.vue  # 控制台内周报入口
│  ├─ styles/                 # tokens.css（全局设计令牌）、tailwind.css、SCSS 变量/mixin/reset/common
│  ├─ constants/fileIcons.js  # 文件扩展名 → 图标映射
│  ├─ types/router.d.ts       # 路由 meta 类型扩展
│  └─ utils/                  # request.ts、request1.ts、dateFilters.ts、redirect.ts、preferences.ts
├─ docs/                      # VitePress 用户文档（不是本前端源码文档）
│  ├─ .vitepress/config.js    # 文档站配置（base /docs/，侧边栏）
│  ├─ guide/、spe/、index.md
├─ public/、certs/（本地）、scripts/mock-media（素材）
├─ vercel.json                # 重写规则 + 安全响应头/CSP
├─ vite.config.ts             # HTTPS dev server、代理 /docs、SCSS 注入、Tailwind
├─ tsconfig*.json / eslint.config.ts / .oxlintrc.json / .prettierrc.json
└─ README.md                  # 简介与命令（较简略）
```

**类型化程度**：`api/`、`stores/userStore|clientStore|cloudStore`、`weekly-report/**`、`components/cloud/**`、`CloudPage.vue` 使用 TS；多数 `views/*.vue` 与 `client/*` 仍为 JS（`<script setup>` 无 lang）。

## 4. 路由与页面模块

路由集中在 `src/router/index.ts`，全部异步 import；`meta.title` 用于 `document.title`，`meta.requiresAuth` 为数字权限等级。

### 4.1 路由表

| 路径 | name | 页面 | 说明 |
| --- | --- | --- | --- |
| `/` | Home | `views/Home.vue` | 产品官网落地页（特性、轮播、“开始使用”跳下载） |
| `/login` | Login | `views/Login.vue` | 账号密码登录；支持 `?redirect=`，可跳转慧云登录 |
| `/login/shxzhy` | ShxzhyLogin | `views/ShxzhyLogin.vue` | 行知·慧云账号登录（服务端校验、未绑定时弹窗设置 YC 账号并 `sha256` 密码、图形验证码、服务连通状态探测、回退普通登录） |
| `/register` | Register | `views/Register.vue` | 注册（用户名/密码/邮箱） |
| `/oauth/authorize` | OAuthAuthorize | `views/Authorize.vue` | OAuth2 授权确认（client_id/redirect_uri/state/scope/PKCE），未登录跳登录带 redirect |
| `/dash` | Dash | `views/Dash.vue`（含 `SideBar`） | 控制台外壳，`requiresAuth: 2`；默认重定向 `/dash/clients` |
| `/dash/clients` | clients | `views/ClientsList.vue` | 客户端卡片列表（在线状态按 lastSeen、排序、进入详情） |
| `/dash/client` | client | `views/Client.vue`（需已选客户端，否则回列表） | 单客户端容器，子路由见下 |
| `/dash/client/overview` | overview | `client/Overview.vue` | 客户端信息、在线状态、版本检查、备注编辑、联网授权状态摘要、快捷入口 |
| `/dash/client/setting` | setting | `client/Setting.vue` | 安全策略开关：安全控制（全局联网控制、宵禁 18:30–7:15、U 盘管控、禁用热点）、禁用系统应用（任务管理器/系统设置/控制面板）、应用限制（禁用 QQ 娱乐） |
| `/dash/client/quick_command` | quick_command | `client/QuickCommand.vue` | 按分类展示服务端下发的快捷指令，可执行/取消（`cat_system` 不显示取消），二次确认 |
| `/dash/client/realtime_control` | realtime_control | `client/RealtimeControl.vue` | 实时操控：查询可启动应用/运行中进程（异步 requestId + 轮询）、启动/关闭应用、批量键击事件（单次 ≤64） |
| `/dash/client/authorize_net` | authorize_net | `client/NetAuth.vue` | 联网授权管理：设置/取消限时联网授权（预设时长） |
| `/dash/client/net_whitelist` | net_whitelist | `client/WhiteList.vue` | 应用白名单增删（不受联网控制影响） |
| `/dash/client/udisk_records` | udisk_records | `client/UDiskAllow.vue` | U 盘插入记录列表、允许/拒绝使用、展开目录文件 |
| `/dash/client/url_records` | url_records | `client/DnsUrl.vue` | DNS/URL 访问记录：按日筛选、仅告警过滤、按小时分组、无限滚动分页、告警项查询截屏 |
| `/dash/global_settings` | GlobalSetting | `views/GlobalSetting.vue` | 全局设置：钉钉文件推送开关与推送客户端多选 |
| `/dash/global_settings/weekly_report` | GlobalWeeklyReport | `weekly-report-console/WeeklyReportPanel.vue` | 控制台内周报：选客户端+周次，复用 `weekly-report/index.vue` |
| `/dash/admin/logs` | AdminLogs | `views/admin/AdminLogs.vue` | 管理员日志查询（`requiresAuth: 99`，仅 `role=99` 可见/可访问）：多条件筛选、游标分页加载、展开详情/堆栈/extra、复制与按字段下钻；`/dash/admin` 重定向到此 |
| `/about` | About | `views/AboutView.vue` | 关于页 |
| `/user` | User | `views/User.vue` | 个人中心：修改用户名/邮箱/密码、邮箱验证、慧云认证、钉钉绑定与文件推送配置等 |
| `/cloud` | Cloud | `views/cloud/CloudPage.vue` | 云盘，`requiresAuth: 0`（仅需登录） |
| `/weekly_report` | WeeklyClientReport | `views/weekly-report/index.vue` | 独立周报页（无顶栏，`body.wr-standalone`），参数来自 props 或 query `uuid/week/token` |
| `/email_verify` | EmailVerify | `views/EmailVerify.vue` | 邮箱验证链接落地（读取 `?token=`） |
| `/shxzhy_drive` | ShxzhyDrive | `views/ShxzhyDrive.vue` | 慧云云盘镜像（班级维度、搜索、树/列表、下载），`requiresAuth: 1` |
| `/docs` | Docs | 重定向到 `/docs` | 实际由 VitePress 静态文档提供服务 |
| `/d` | Doc | 重定向到蓝奏云下载链接 | 客户端下载入口 |
| 其他 | E404 | `views/E404.vue` | 404 |
| `/dash/**` 未匹配 | DashBlank | `components/blank.vue` | 空白占位 |
| `/dash/client/**` 未匹配 | ClientBlank | `components/blank.vue` | 空白占位 |

> `views/client/model.vue` 是模板/占位页，未挂路由也未被引用，可视为遗留。
> 控制台侧边栏菜单定义在 `src/components/SideBar.vue` 的 `menuItems`，`navigateTo` 会自动拼 `/dash` 前缀；`activeLink` 由 `route.path.replace('/dash','')` 计算。

### 4.2 路由守卫与鉴权

`router.beforeEach`（`index.ts` 末尾，历史注释含被禁用的旧版守卫）：

0. **已登录访问登录/注册页（`meta.guestOnly: true`）**：`/login`、`/login/shxzhy`、`/register` 带此标记。已登录时先补拉 `userStore.fetchUserInfo()`（去重），拿到用户信息就 `router.resolve(resolvePostLoginTarget(to.query.redirect, role))` 并以 `{ replace: true }` 跳转（登录页组件不会挂载）；拉不到用户信息则放行到登录页，让用户重新登录。
1. 读取 `to.meta.requiresAuth`（`/user`、`/oauth/authorize`、`/cloud` 为 `0`，`/dash` 为 `2`，`/shxzhy_drive` 为 `1`）：
   - 未登录（`userStore.getIsLoggedIn` 为假）→ `ElMessage.error('请先登录')`，跳 `/login?redirect=to.fullPath`。
   - `requiresAuth > 0` 时调用 `userStore.checkUserRole(requiredRole)`（未取到 userInfo 会先 `fetchUserInfo()`；判断 `role >= requiredRole`）。
   - `checkUserRole` 抛异常时 `try/catch` 兜底：提示「无法验证登录状态」并 `return false` 中止导航（不跳登录页，避免与 `guestOnly` 跳转互踢）。
   - 不通过只提示一次：`role < 1` 提示「请先完成用户验证后再访问该页面」并送 `/user`；`role >= 1` 提示「您当前账号无权访问该页面」并留在原页（`return false`）。
2. 设置 `document.title`。
3. 延迟 400ms 显示全局 loading（`useLoadingStore`），`afterEach` 清除并隐藏。

角色推测：0=普通用户，1=已认证用户，2=管理员（控制台要求 2，慧云云盘镜像要求 1，个人中心/登录即可）。

**登录后落地与回跳**（`utils/redirect.ts`）：
- `safeRedirect(raw)`：仅接受站内单值路径（以 `/` 开头、非 `//`、非 `/\`、非 `/login*` 或 `/register`）。
- `homeForRole(role)`：`role >= 2 → /dash`，否则 `/user`。
- `resolvePostLoginTarget(rawRedirect, role)`：优先合法 `redirect`，否则角色默认页。登录页成功跳转、`guestOnly` 守卫、注册页透传、`TopBar` 登录链接、401 拦截器都围绕它工作。
- 登录方式切换（`Login` ↔ `ShxzhyLogin`）与注册跳转统一 `replace` 并透传 `redirect`。

### 4.3 全局入口与布局

- `main.ts`：注册 Pinia、Router；`app.provide('$filters', filters)`，提供 `formatDateTime`（转 `Asia/Shanghai`）、`isoToTimestamp`、`utcToLocalDate`。模板里常用 `$filters.formatDateTime(...)`（部分组件通过 `inject('$filters')`）。
- `App.vue`：`<TopBar />` + `<router-view />` + 全局 `<Spinner>`（由 `loadingStore` 控制）；`onMounted` 若有 token 无 userInfo 自动拉取，并顺序预加载 Home/Login/About/Dash/Blank/E404。
- `TopBar.vue`：桌面/移动导航（首页、文档、控制台、关于、个人中心、换源下拉），登录态显示用户名与退出；`/dash` 与 `/weekly_report` 等页面可通过 CSS 隐藏/调整顶栏（周报独立页用 `body.wr-standalone`）。

## 5. 状态管理（Pinia）

### 5.1 `useUserStore`（`stores/userStore.ts`）

- State：`token`（初始化自 `localStorage.access_token`）、`userInfo`、`globalSettings`、`isLoggedIn`
- Getters：`getUserInfo`、`getToken`、`getGlobalSettings`（AsyncState 包装）、`getIsLoggedIn`、`getUserRole`、`getUserPermissions`、`hasPermission`、`hasAnyPermission`
- 关键 Actions：
  - `login(params)`：密码先 `SHA-256` 哈希为 `passwordhash` → `POST /auth/login`（`withCredentials`、`silent`）→ 保存 token 到 localStorage 与 state；失败时**抛出带中文消息的 Error**（不再返回 `false`）
  - `register`：同样哈希后 `POST /auth/register`（`silent`），失败同样 throw
  - `logout`：`POST /auth/logout` 后在 `finally` 中清空本地状态（弱网/接口失败也能完成登出）
  - `fetchUserInfo`：`GET /user/get_user_info_by_token`，带 **in-flight Promise 去重**（并发调用复用同一请求）
  - `checkUserRole(role)`：必要时拉取用户信息后比较 `role`
  - `refreshToken`：`POST /auth/refresh`（cookie），更新 token
  - `updateUserName/updateEmail/updateUserPassword`、`sendEmailVerification`、`emailVerify`
  - 慧云：`shxzhyVerify`（已登录用户校验慧云）、`fetchShxzhyStatus`（接口失败返回 `null`，用于区分「无法确认」与「确认不可用」）、`shxzhyLogin`（仅 `success && token && userInfo` 三者齐全才写入登录态，否则归一化为 `success:false` + `details`）
  - 钉钉：`fetchDingtalkVerificationToken`、`fetchGlobalSettings`、`fetchDingtalkFileTransferClients`、`updateUerGlobalSettings`
  - `oauthAuthorize`：`POST /auth/oauth/authorize` 返回 `redirect_url`
- 认证错误消息工具：`getAuthErrorMessage(error, fallback)`（`response.data.detail`（含 422 数组）→ `response.data.message` → 拦截器业务错误 message → 网络异常 → 兜底文案），供登录/注册页面统一展示。
- `UserInfo` 字段：`id/username/email/emailVerified/avatar?/role/dingtalkBind/permissions?`

### 5.2 `useClientStore`（`stores/clientStore.ts`）

全局只保存“当前选中的客户端”上下文，切换由 `setCurrentClient(uuid)` 触发并重置缓存、并发拉取信息/设置/记录/U 盘记录；`Client.vue` 负责拦截无选中客户端的情况。

- State：`currentClientUuid`、`currentClientInfo`、`currentClientSettings`、`currentClientRecords`、`currentClientWhiteList`、`currentUDiskList`、`currentUDiskRecords`、`currentDNSUrlRecords`（按 `YYYY-MM-DD` 分桶的缓存）
- AsyncState Getters：`getCurrentClientInfo/Settings/Records/WhiteList/UDiskList/UDiskRecords`，以及 `getCurrentDNSUrlRecords`
- 领域操作：
  - 客户端：`fetchClients`、`fetchClientByUUID`、`updateClientNote`
  - 设置：`fetchClientSettings`、`updateClientSettings`、`updateClientNetAllowedUntil`、`clearClientNetAllowedUntil`
  - 白名单：`fetchClientWhiteList`、`addAppToWhiteList`、`removeAppFromWhiteList`
  - U 盘：`fetchUDiskList`、`allowUDisk`、`denyUDisk`、`fetchUDiskRecords`
  - DNS：`fetchDNSUrlRecords(time, page, pageSize, detection?)`（按天累积，page=1 或首次时重置当日缓存；返回当页用于判断 hasMore）
  - 截屏：`fetchScreenshots(time)`（走 `fileApi`/`request1`）
  - 快捷指令：`fetchQuickCommands`、`executeQuickCommand`、`cancelQuickCommand`
  - 实时操控：`requestAppList(type)`、`pollAppListResult(requestId)`、`launchApp`、`killApp`、`sendKeyEvents`（含 `KEY_EVENTS_MAX=64` 校验与 `ClientApiError` 业务错误类）
  - 在线判断：`currentClientOnline()` 以 `lastSeen` 距今 < 120s 为在线
- 失败兜底约定：错误数据写入哨兵（`uuid:'error'`、`id:-1`、首项 `id:-1`），配合 `AsyncState` 判定异常。

### 5.3 `defineAsyncState`（`stores/AsyncState.ts`）

把 `ref` 包装为 `{ data, loaded, error }`：
- `loaded`：值非 `null`
- `error`：按 type 检查哨兵 —— `uuid`: `v.uuid==='error'`；`object`: `v.id===-1`；`list`: `v[0]?.id===-1`
- 页面统一用 `LoadingState` 组件消费这些状态并展示重试/空态；新写异步数据页面建议沿用此模式。

### 5.4 `useCloudStore`（`stores/cloudStore.ts`，约 840 行）

云盘单页应用的核心，职责：

- `ApiBase = '/api/cloud'`（文件内标了 `TODO: 待后端确认`）
- 目录导航：`currentFolderId`、`breadcrumb`、`enterFolder/goRoot/goToBreadcrumbIndex/navigateTo`
- 列表/排序/搜索/视图模式：`folders/files/visibleFolders/visibleFiles`、`setSort/setKeyword/setViewMode`（持久化 `yc_cloud_view_mode`）
- 目录树缓存：`treeCache`、`loadTreeNode`、`toggleTreeExpand`、`openTreeRoot`
- 文件/文件夹 CRUD：`createFolder/renameFolder/deleteFolder/renameFile/deleteFile/fetchFileDetail`
- 上传引擎：分片上传（并发 2、单分片重试 2、最大 8GB）、初始化/分片/状态轮询/完成/取消；会话持久化到 `localStorage(yc_cloud_upload_sessions)`，刷新后可恢复续传；`enqueueUpload/resumeUpload/retryUpload/cancelUpload/removeUpload/stopAllPolling`
- 权限：位掩码 `CLOUD_PERM`（READ=1/WRITE=2/DELETE=4/SHARE=8/MANAGE=16）、`parsePermissionBits`、`loadPermissions/grantPermission/revokePermission/transferOwnership`
- 文件内大量 `TODO` 注释提示响应字段与后端待对齐，修改接口字段时优先集中在此 store 与 `useFileDownload.ts`。

### 5.5 `useLoadingStore`

`isLoading` + `loadingText`，仅由路由守卫驱动显示，`Spinner` 在 `App.vue` 顶层渲染。

## 6. API 层与后端契约

### 6.1 请求封装（`utils/request.ts`）

- axios 实例：baseURL=`VITE_API_BASE_URL0`（默认 `https://yc-server-v.xlll.dpdns.org`），超时 30s，JSON。
- 请求拦截：自动加 `Authorization: Bearer <token>`；GET 追加 `_t` 防缓存。
- `RequestConfig` 支持 `silent?: boolean`：静默请求不弹全局错误提示（响应体非成功码、HTTP 400/403/404/422/500/网络错误等均受控），由页面统一提示；认证类接口（`/auth/login`、`/auth/register`、`/auth/shxzhy_login`）均传 `silent: true`。
- 响应拦截：约定响应体 `{ code, data, message, success }`：
  - `code === 200 || 0` → 直接 resolve `data`
  - `code === 401` → `userStore.logout()` 并 reject（`silent` 请求不登出、不提示）
  - `code === 403` → 提示无权限并 reject（`silent` 不提示）
  - `code === 429` → 也 resolve `data`（特殊兼容）
  - 其他 → `ElMessage.error(message)`（`silent` 不提示）并 reject
- HTTP 401：
  - 认证三接口（`/auth/login`、`/auth/register`、`/auth/shxzhy_login`）直接 `Promise.reject(error)`，不 refresh、不登出、不跳转（注意必须是 reject：写成 `return` 会把拒绝吞成 resolved(undefined) 并丢服务端 `detail`）。
  - `detail === '用户名或密码错误'` 同样直接 reject；`silent` 请求也直接 reject。
  - 其余情况尝试 `userStore.refreshToken()`，成功后带新 token 重放原请求返回 `result.data.data`；失败则提示「登录已过期，请重新登录」、登出并 `router.push({ path: '/login', query: { redirect: 当前 fullPath } })`（当前已在 `/login`、`/login/shxzhy`、`/register` 时跳过，基于 `router.currentRoute` 判断，不再用 `window.location.pathname`）。
- 其他 HTTP 状态统一映射中文提示（400/403/404/422/500/网络异常）。
- `safeMessage.error` 统一带 `grouping: true`，同名错误合并显示。
- 方法：`get/post/put/patch/delete/upload/download`，以及 `authget/authpost/authput/authpatch/authdelete`（无 token 直接 reject `未登录`）。
- 提示使用 `safeMessage`（动态 import Element Plus，延迟到微任务避免组件未挂载报错）。
- `request1.ts` 类似但 baseURL 为文件服务，响应拦截固定返回 `{ success, screenshots, warn_time }`（截图接口专用），401 跳转逻辑同 `request.ts`。

### 6.2 接口清单

**用户/认证（`api/user.ts`，`userApi`）**
- `POST /auth/login`、`POST /auth/logout`、`POST /auth/register`、`POST /auth/refresh`（均带 cookie）
- `GET /user/get_user_info_by_token`（显式传 token）
- `POST /user/update_user_info`、`POST /user/change_password`
- `POST /user/send_email_verification`、`POST /user/verify_email`
- `POST /user/shxzhy_verify`、`GET /auth/shxzhy_status`、`POST /auth/shxzhy_login`
- `GET /user/get_dingtalk_verification_token`、`GET /user/get_global_settings`、`GET /user/get_dingtalk_file_transfer_clients`、`POST /user/update_global_settings`
- `POST /auth/oauth/authorize`

**客户端（`api/clients.ts`，`clientApi`；多数接口通过 `?uuid=` 指定客户端）**
- `GET /clients/get_clients`、`GET /clients/get_client`
- `POST /clients/update_client_note`
- `GET/POST /clients/get_client_settings`、`/clients/update_client_settings`
- `GET /clients/get_client_record`
- `POST /clients/update_client_net_allowed_until`
- `GET /clients/get_whitelist`、`POST /clients/add_app_to_whitelist`、`POST /clients/remove_app_from_whitelist`
- `GET /clients/get_udisk_list`、`POST /clients/allow_udisk`、`POST /clients/deny_udisk`、`GET /clients/get_udisk_record`
- `GET /clients/get_dns_url_records`（`uuid/startTime/endTime/page/pageSize/detection`）
- `GET /clients/get_weekly_client_report`（`uuid/week`，header 显式传 token，支持 `AbortSignal`）
- 快捷指令：`GET /clients/get_quick_commands`、`POST /clients/command/{commandId}/execute`、`POST /clients/command/{commandId}/cancel`
- 实时操控：`POST /clients/app/query`、`GET /clients/app/query/result`、`POST /clients/app/launch`、`POST /clients/app/kill`、`POST /clients/key/events`

**截屏（`api/flie.ts`，`fileApi` → `request1`）**
- `GET /api/get_screenshots?uuid=&warn_time=`

**管理员（`api/admin.ts`，`adminApi`，仅 `role=99`）**
- `GET /admin/logs`（query 全部可选：`level/category/event/outcome/reason/request_id/user_id/client_uuid/fingerprint/path/since/until/before_id/limit`，返回 `{ items, count, has_more, next_before_id, filters }`；游标分页用 `before_id = next_before_id`；`request.ts` 自动注入 Bearer token）
- 侧边栏「管理员」分组仅当 `userStore.getUserRole >= 99` 时显示（`SideBar.vue` 的 `adminOnly` 菜单项）

**云盘（直接写在 `cloudStore.ts` / `useFileDownload.ts`，前缀 `/api/cloud`）**
- 文件夹：`GET/POST /api/cloud/folders`、`PATCH/DELETE /api/cloud/folders/{id}`
- 文件：`PATCH/DELETE /api/cloud/files/{id}`、`GET /api/cloud/files/{id}`
- 上传：`POST /api/cloud/upload/init`、`POST /api/cloud/upload/{sessionId}/chunk`、`GET /api/cloud/upload/{sessionId}/status`、`POST /api/cloud/upload/{sessionId}/complete`、`DELETE /api/cloud/upload/{sessionId}`
- 权限：`GET/POST /api/cloud/permissions/{resourceType}/{resourceId}`、`DELETE .../{permId}`、`POST .../transfer`
- 下载：`GET /api/cloud/download/{id}/meta`、`GET /api/cloud/download/{id}/url`（拿到 url+headers 后 fetch blob）

**慧云云盘镜像（`views/ShxzhyDrive.vue` 内直接调用 `request`）**
- `GET /api/files/classes`、`GET /api/files`、`GET /api/files/tree`、`GET /api/files/scan-status/latest`、`GET /api/files/{id}`、`GET /api/files/{id}/download-url`

## 7. 核心业务模块细节

### 7.1 客户端管理数据模型（`clientStore.ts`）

- `clientInfo`：`uuid, ipAddress?, hostname?, osInfo?, lastSeen?, note?, version?`
- `clientSettings`：`id?, netAllowedUntil(null|ISO), netControlEnabled, netPeriodEnabled, usbControlEnabled, disableTaskManager, disableSystemSettings, disableControlPanel, disableHotspot, disableQqEntertainment`
- `clientWhiteListItem`：`{ id, appName }`
- `clientUDisk`：`{ id, volName, usbId, allowed, lastTime }`；`clientUDiskRecord` 另有 `uuid/time`
- `clientDnsUrlRecord`：`{ id, url, time, detection }`
- 实时操控类型：`AppQueryResponse { requestId, expiresAt }`、`AppQueryResultResponse { status: pending|ready|failed, apps: AppInfo[] }`、`AppInfo { appId?, name, execPath?, icon?, pid? }`、`AppLaunchRequest/AppKillRequest`、`KeyEvent { action, key, code, keyCode, modifiers }`

### 7.2 周报（`views/weekly-report/`）

流程：`index.vue` 接收 `uuid/week/token`（props 优先，其次 route.query）→ `useWeeklyReport` 调 `clientApi.getWeeklyClientReport` → `utils/aggregator.ts` 纯函数聚合 → 子组件渲染。

- 竞态控制：每次请求独立 `AbortController`，新请求前 abort 旧请求，被中断请求静默退出。
- 容错：6 个聚合模块（心跳、USB 会话、DNS 主域名、敏感 USB、DNS 时序、文件传输）用 `Promise.allSettled` 独立降级，各有默认空值。
- 组件：`ReportHeader`（周切换/客户端信息/打印导出）、`KpiCards`、`OnlineTrendChart`、`ActiveHeatmap`、`UsbTopChart`、`RiskListTable`、`DnsDailyChart`、`DnsHeatmap`、`DnsRiskHeatmap`；图表基于 VueECharts，样式大量使用 Tailwind 和 `--wr-*` CSS 变量。
- 打印导出：`window.print()`，依赖打印媒体查询与 `beforeprint` 展开全量表格。
- 工具：`utils/aggregator.ts`（聚合与类型定义）、`utils/sanitizer.ts`、`utils/screenshot.ts`。
- 两种用法：独立访问 `/weekly_report?uuid=&week=&token=`（`body.wr-standalone` 隐藏顶栏）或控制台 `/dash/global_settings/weekly_report`（`WeeklyReportPanel` 用 `:key` 重建组件）。

### 7.3 云盘（`/cloud`）

- 入口 `CloudPage.vue` 组合 `CloudBreadcrumb/CloudToolbar/FileTable/FolderTree/UploadPanel/ResourceDetailModal/PromptModal/ConfirmModal` 与 `useCloudStore`。
- 弹窗类：`BaseModal` 为基座，派生 `ConfirmModal/PromptModal/AddCollaboratorModal/TransferOwnerModal`；协作者面板 `CollaboratorPanel`。
- 文件图标：`components/cloud/FileIcon.vue`（TS），与 `components/FileIcon.vue`（JS）并存，注意别改错。
- 上传支持整页拖拽与按钮选择；上传任务面板独立浮层；不可分片/秒传等细节在 store 中。

### 7.4 慧云登录与慧云云盘镜像

- `ShxzhyLogin.vue`：进入即探测 `/auth/shxzhy_status`，状态机 `checking / online / offline / unknown`：
  - `fetchShxzhyStatus` 返回 `null`（接口失败/网络异常）→ `unknown`（提示「无法确认慧云服务状态」，只有「重新检测」）；返回 `{available:false}` → `offline`（服务端确认不可用，提供「重新检测 / 退回 YC 账号登录」）；`available:true` → `online`。
  - 首次失败（offline/unknown）后 3 秒静默重试一次（`autoRetried` 标志，恢复在线即取消定时器，组件卸载清理）。
  - 表单字段级校验（账号/密码/验证码）、错误聚焦与清除；记住我状态用 `utils/preferences.ts` 持久化。
  - 验证码（无独立刷新接口，方案 B）：服务端在需要时随失败响应下发 `data.captcha_id/captcha_image_base64`；验证码错误且响应未下发新验证码时，前端清空 id/图片/输入并提示「请再次点击登录获取新验证码」，再次提交由服务端重新下发；输入框有 `aria-describedby="captcha-hint"`。
  - 成功判定与 store 对齐（store 归一化，不会假成功），成功后 `resolvePostLoginTarget` 跳转，无 500ms 延迟。
- `ShxzhyDrive.vue`：班级下拉（`/api/files/classes`，含自然排序）、关键词搜索、列表/树视图、扫描状态与最近检查时间、文件详情、下载（`download-url`）。只读镜像定位。

### 7.5 个人中心（`User.vue`）

- 顶部展示用户名/邮箱/验证状态；操作项含修改用户名、邮箱、密码、发送验证邮件、慧云认证（验证码）、钉钉绑定（获取 `dingtalk_verification_token` 生成绑定命令/教程）、全局文件推送相关。
- 加载失败态：`onMounted` 若尚未有 userInfo 主动 `fetchUserInfo()`（复用 store 去重），失败显示「用户信息加载失败」+「重试」按钮，不再永远转圈。
- 模态框统一在 `handleModalConfirm` 中分发到对应 store action；慧云验证成功后会 `refreshToken()` + `fetchUserInfo()`。
- `Authorize.vue`：OAuth 授权确认页，四态——
  - `!paramsValid`（`client_id`/`redirect_uri`/`state`/`code_challenge`/`nonce` 需为非空单值字符串，且 `redirect_uri` 为合法 http/https 地址）→ 参数错误卡片（仅「返回首页」，不弹 toast、不发请求）。
  - 用户信息加载失败 → 失败卡片（「重新加载」/「重新登录」`/login?redirect=当前完整地址`）。
  - 加载中 → `LoadingState`；正常 → 授权卡片。
  - 登录态已由守卫 `requiresAuth: 0` 统一拦截，页面内不再手写登录跳转。同意调用 `userStore.oauthAuthorize` 并跳 `redirect_url`，拒绝跳 `redirect_uri?error=access_denied&state=...`。

## 8. 样式与 UI 约定

- 全局设计令牌在 `src/styles/tokens.css`（`:root` 下 `--primary/--text/--border/--bg-*/--success/--danger/--radius-*` 以及周报命名空间 `--wr-*`），**不要在组件里重复定义 `:root`**。
- `main.ts` 引入 `tokens.css` 与 `tailwind.css`（`@import 'tailwindcss'`）。Vite 对所有 `<style lang="scss">` 自动注入 `variables/mixins/common/reset`，因此 SCSS 里可直接用变量与 mixin。
- `src/styles/index.scss` 是 SCSS 汇总入口（当前 `main.ts` 未直接引入，由 Vite additionalData 间接使用；新增全局样式时留意两条路径）。
- Tailwind 仅用于部分页面（尤其周报），大面积仍是手写 scoped CSS；样式类名多为 BEM/语义化命名。
- 复用组件：`Spinner`（多种 size/inline/text）、`LoadingState`（loading/error/empty 三态 + retry 事件）、`ToggleSwitch`、`DatePicker`（自研，非 Element Plus 的）、`FileIcon`。
- 组件内大量使用 `ElMessage`，按需引入方式为 `import { ElMessage } from 'element-plus'` + `import 'element-plus/es/components/message/style/css'`。

## 9. 构建、部署与安全配置

- `vercel.json`：
  - 重写：`/docs/(.*)` 保留；其余全部回退 `/index.html`（SPA history 模式）。
  - 安全头：全局 CSP 仅允许 `'self'` 脚本、`connect-src` 仅 `yc-server-v.xlll.dpdns.org` 与 `class.xlll.dpdns.org`、`img-src` 额外允许 `class.xlll.dpdns.org`；另有 HSTS、X-Frame-Options DENY、Permissions-Policy、nosniff、Referrer-Policy。
  - `/docs/:path*` 单独覆盖 CSP（因为 VitePress 需要 inline script/style）。
  - **新增外部域名/脚本源/图片源时，必须同步修改 CSP，否则线上会被拦截。**
- 换源线索：`TopBar` 提供 Github / Cloudflare / Vercel / EdgeOne 四个部署地址；git 历史显示使用 Cloudflare Pages 时也需注意安全头配置。
- `docs:build` 输出到 `dist/docs`（相对 `dist/`）。
- `npm run build` = `type-check` + `build-only` 并行（`npm-run-all2`），类型检查不过不会产出。

## 10. 已知问题、遗留与易踩坑

1. **开发环境强依赖 HTTPS 证书**：`certs/` 不在仓库内，缺证书 `vite` 无法启动；如需本地起服务需自备证书或临时调整配置（不要提交证书）。
2. **`router/index.ts` 含大量注释掉的历史守卫与 query 重写逻辑**：修改鉴权时只改当前生效的 `router.beforeEach`（约 365 行起），不要被注释代码误导；`isSameQuery` 目前仅被注释代码引用。
3. **`/docs` 路由**：SPA 路由里 `beforeEnter` 直接 `window.location.replace('/docs')`，开发时由 Vite 代理到 5174，生产时由 Vercel 静态目录提供；导航链接混用 `<a href="/docs">` 与 `router.push('/docs/')`。
4. **`request.ts` 的 429 行为**：`code===429` 时直接 resolve `data`（包括可能的错误体），业务侧需注意；HTTP 401 的 token 刷新重放依赖 `result.data.data` 的响应结构。
5. **`userStore.logout` 已改为 `finally` 清本地状态**（弱网/接口失败也能登出）；不要再把清理放回 `try` 内，否则 `guestOnly` 判断与 401 跳转会拿到脏登录态。
6. **`AsyncState` 依赖哨兵值约定**：列表/对象请求失败时 store 必须写入 `id:-1`/`uuid:'error'`，否则页面会误判为加载成功或 `data` 为空导致模板报错；新增数据源请遵循。
7. **类型混合**：`views/*.vue` 多为 JS（无类型），`clientStore`/`api` 是 TS，跨边界传参靠约定；`User.vue`、`ShxzhyDrive.vue`、`DnsUrl.vue` 等单文件 1000+ 行，改动前先定位功能段。
8. **重复/未用文件**：`stores/counter.ts`、`views/client/model.vue`、两个 `FileIcon.vue`、`components/icons/*`、`composables/useMiddleEllipsis.js`（在用）需区分；`api/flie.ts` 文件名拼写错误但被引用，勿擅自重命名。
9. **云盘模块有大量 `TODO`**：`cloudStore.ts` 顶部与各接口处的字段名/响应结构尚待后端确认，属于半成品/联调态；修改时集中处理 API 适配层。
10. **环境变量**：`.env.local` 仅本地存在，CI/部署需配置 `VITE_API_BASE_URL0`、`VITE_API_FILE_URL0`（以及可选的 `VITE_ZXHY`）；不要把真实配置写入文档或提交到仓库。
11. **`package.json` 依赖与代码不完全对齐**：源码 import 了 `dayjs` 但未在 `dependencies` 中列出（依赖传递可用）；`vue-router@5`、`typescript@6` 等版本较新，升级需谨慎。
12. **无测试套件**：仓库内没有单元测试/E2E 配置，验证以 `npm run type-check`、`npm run lint` 和手动页面检查为主；`.workbuddy/e2e/` 下有基于 Playwright 的有头验收脚本（`round12.py`、`round3.py`~`round6.py`，仅 mock 认证接口）。
13. **`shxzhy` 相关内容较多**：慧云登录/认证/云盘镜像共享“慧云”术语，搜索时可用 `shxzhy` 或 `慧云` 定位。
14. **样式自动注入**：在 `<style lang="scss">` 中可直接用变量；但普通 `<style>` 或 TS 文件里不生效，需显式引用。
15. **慧云验证码没有独立刷新接口**：只能随 `/auth/shxzhy_login` 的失败响应被动下发；「换一张」采用方案 B（失败时清空旧验证码，重新提交触发服务端下发新图）。若后端未来提供刷新接口，只需改 `ShxzhyLogin.vue` 的验证码获取分支。
16. **`axios` 拦截器里不要用 `return` 代替 `Promise.reject`**：会把拒绝吞成 `resolved(undefined)`，调用方拿不到 `error.response.data.detail`，页面只能落回通用文案（4xx 业务错误统一用 `Promise.reject(error)`）。
17. **`VITE_ZXHY=true`（hash 模式）即将废弃**：新代码不要依赖 `window.location.pathname` 判断路由，统一用 `router.currentRoute`；相关分支可在清理时一并删除。
18. **登录/注册表单的可访问性**：密码可见性按钮已可 Tab 聚焦（带 `aria-label`/`aria-pressed`），自定义复选框有 `:focus-visible` 焦点环，验证码提示通过 `aria-describedby` 关联；新增表单控件请沿用同一套约定。

## 11. 常见修改入口速查

| 需求 | 优先查看/修改 |
| --- | --- |
| 新增页面 | `src/router/index.ts` + `src/views/...` + 如需菜单改 `components/SideBar.vue` |
| 新增/修改接口 | 对应 `src/api/*.ts`，并在对应 store/页面调用；统一走 `utils/request.ts` |
| 登录/权限/角色 | `stores/userStore.ts`、`router/index.ts` 守卫、`Login.vue`/`ShxzhyLogin.vue` |
| 登录回跳/落地页/redirect 校验 | `src/utils/redirect.ts`（`safeRedirect` / `homeForRole` / `resolvePostLoginTarget`） |
| 登录表单偏好（记住我） | `src/utils/preferences.ts`、`Login.vue` / `ShxzhyLogin.vue` |
| 客户端设置项/管控开关 | `stores/clientStore.ts` 类型 + `views/client/Setting.vue` + `api/clients.ts` |
| DNS 记录/截屏 | `views/client/DnsUrl.vue`、`clientStore.fetchDNSUrlRecords`、`api/clients.ts`、`api/flie.ts` |
| 实时操控 | `views/client/RealtimeControl.vue`、`clientStore` 实时操控段、`api/clients.ts` |
| 周报指标/图表 | `views/weekly-report/utils/aggregator.ts`（指标计算）、`components/*`（展示）、`useWeeklyReport.ts`（取数） |
| 云盘 | `stores/cloudStore.ts`、`composables/useFile*.ts`、`components/cloud/*`、`views/cloud/CloudPage.vue` |
| 全局设置/钉钉推送 | `views/GlobalSetting.vue`、`userStore` 中 globalSettings 系列、`api/user.ts` |
| 设计变量/主题 | `src/styles/tokens.css`（全局）、`src/styles/variables.scss`（SCSS 变量） |
| 部署/CSP | `vercel.json`、`vite.config.ts`、`TopBar.vue` 换源链接 |
| 用户文档 | `docs/`（VitePress 配置在 `docs/.vitepress/config.js`） |

---

维护建议：每次较大改动后，更新本文件对应章节；新增路由、Store、接口或外部域名时尤其要同步。
