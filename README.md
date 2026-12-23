# Focus · dsh-focus-panel

**简体中文** | [English](README.en.md)

一个面向 **DeepSeek Harness（DSH）** 的非官方侧栏 Focus 面板：把正在工作、等待你处理或结果尚未查看的任务，集中显示在「工作区」标题栏正下方；也可选择显示最近使用过的任务。

> **⚠️ 非官方社区插件，不是 DeepSeek 官方发布，也不受 DeepSeek 支持或背书。**
>
> 插件使用 DSH 客户端内部钩子与 DOM 标记，不是稳定的公开接口。当前只在 **DSH Desktop `0.3.0-rc.4`** 上实测；其他版本，尤其是升级后的版本，可能不兼容。软件按 **“AS IS”** 提供，不附带任何明示或默示担保；安装、使用或修改前请阅读 [免责声明](#免责声明与兼容性边界) 与 [安全说明](SECURITY.md)。使用风险由你自行承担。

![脱敏示意预览：Focus 在工作区标题下方，右侧为虚构任务的悬浮卡示意](docs/preview.svg)

*以上是用虚构名称绘制的说明性示意，不是实际截图，也不代表真实会话、目录或数据。*

## 功能

- **在侧栏原位聚合**：直接放在「工作区」标题栏正下方、原生任务列表上方，不另开页面，也不替换原工作区树。
- **与原生布局同步**：Focus 通过 React portal 渲染进一个真正的 flex 流宿主，位于标题栏和任务列表滚动区之间；滚动由浏览器布局处理，不靠 JS 逐帧追赶固定浮层。
- **可折叠**：点击 Focus 标题只收起它自己的任务列表；手动折叠偏好会记住。
- **自动关注三类任务**：
  - **等你处理**：审批、计划审阅、回答提问；
  - **进行中**：正在运行，或仍有运行中的子代理；
  - **待查看**：有未读完成结果；失败结果单独标红。
- **可选近期任务**：可在插件详情顶部开启「同时显示近期使用过的任务」，把最近 N 小时内更新过的其他普通任务单独列出；默认关闭，N 默认 `24`，可填 `1–720` 小时。
- **空间不足仍可用**：窗口太矮时自动暂时收起任务列表，但保留 Focus 标题、总数和摘要；空间恢复后自动展开，不改变手动折叠偏好。
- **原生样式悬浮卡**：Focus 行的悬浮卡使用原生 compact HoverCard 风格的深色卡片，显示完整标题、目录、相对时间与原生口径的状态列表；移入可继续阅读，点击可复制标题。不再使用浏览器 `title` 气泡。
- **原生交互**：点任务调用 `uiWorkspace.openSession` 打开会话；右键（或聚焦后 `Shift+F10`）使用 DSH 原生会话菜单；不复制、不接管原树。
- **界面语言跟随 DSH**：界面文字走 DSH 的 locale 服务；中文 DSH 显示中文，英文或其他语言环境通过 DSH 的语言回退链显示英文。插件不自行保存语言偏好；详细说明提供[中文](README.md)与[英文](README.en.md)两个完整版本。

## 安装

要求：**DeepSeek Harness Desktop `0.3.0-rc.4`**（仅此版本实测）。纯客户端插件，无构建步骤、无第三方运行时依赖、无安装脚本。

### 从 GitHub 安装

公开托管后，可用 DSH CLI（把 `<owner>` 换成仓库所属 GitHub 用户）：

```sh
dsh plugin --profile desktop add github:<owner>/dsh-focus-panel
```

或在 DSH 的 **插件 → 添加插件** 中粘贴仓库地址：

```text
https://github.com/<owner>/dsh-focus-panel
```

### 从 Release 或本地目录安装

下载 Releases 中的 `dsh-focus-panel-0.2.1.zip` 并解压，在 DSH 的 **插件 → 添加插件** 选择解压后的 `dsh-focus-panel` 目录；也可以直接选择本地 Git checkout。

安装后在插件页确认 **Focus** 已启用。安装、卸载不需要修改 Session、Workspace 数据库或手动编辑 profile 文件。

## 使用

### 面板与操作

- Focus 位于侧栏「工作区」标题栏下方、原生任务列表上方，紧贴标题栏，不遮挡它。
- 滚动原生任务列表时，标题栏与 Focus 固定可见，只有列表行在下面滚动。
- 点 Focus 标题可折叠或展开；窄轨侧栏不显示 Focus。
- 点任务打开原 Session；未读任务被打开后从 Focus 消失，是 DSH 原生“打开即确认阅读”的结果。
- 行首状态遵循 DSH 语义：琥珀色等你处理、转圈表示进行中、红色未读失败、绿色未读结果、灰色近期使用。
- 鼠标在任务行停留约 0.8 秒出现原生样式悬浮卡；移入卡片保持，离开约 0.2 秒关闭；点击卡片或聚焦后按 Enter/Space 可复制标题。

### 哪些任务会进入

| 分组 | 采用的 DSH 原生信息 |
| --- | --- |
| 等你处理 | `pendingInteraction.kind` 为 `approval`、`plan-review` 或 `question` |
| 进行中 | `running`，或存在运行中的非空闲子代理 |
| 待查看 | `completionUnread`；`completionFailed` 显示为出错 |
| 近期使用（可选） | 不属于以上关注项，且 `SessionSummary.updatedAt` 在最近 N 小时内 |

排序为：等你处理 → 进行中 → 未读失败 → 未读成功 → 近期；同组按最近更新优先。同一任务只显示一次；关注项始终在近期之前。

不进入 Focus：归档任务、空白新会话占位、`subagent` 子会话、`side` 侧聊、未知 `pendingInteraction` 类型，以及近期模式未开启或超出时间窗口的普通空闲任务。

### 设置

在 **插件 → Focus → 详情页顶部** 的 **Focus 设置** 中：

- **同时显示近期使用过的任务**：默认关闭；关闭时只显示关注项。
- **近期范围**：开启后可编辑，单位小时，范围 `1–720`，默认 `24`。

设置立即生效，保存在当前浏览器 profile 的 `localStorage['dsh-focus.prefs.v2']`。完整 README 仍显示在设置之后；没有把设置塞进「通用设置」，也不写 DSH 配置文件。

## 隐私与权限

这是只读的本地 UI 插件：

- **读取**：`useSessions` 的标题、目录、`origin`、`blank`、`running`、`updatedAt` 及 `subagentCatalog`；`useWorkspaces` 的标题、归属和归档集合；`useSessionStatus` 的 `running`、`pendingInteraction`、`completionUnread`、`completionFailed`。
- **写入**：仅本地 UI 偏好 `localStorage['dsh-focus.collapsed.v1']` 与 `localStorage['dsh-focus.prefs.v2']`；挂载期间创建自己的 `div.dsh-focus-host` 与样式，卸载时清理。
- **不联网、不遥测、不读取凭据/环境变量、不读取会话正文、不写 Session 日志**。没有 Host 路由、工具、服务或后台进程。
- **剪贴板**：只在你明确点击悬浮卡（或对其按 Enter/Space）时写入任务标题；未点击不访问剪贴板。
- **不修改任务**：不改工作区归属、置顶、归档、顺序或标题；不自行改已读状态。右键菜单来自当前 DSH 的原生 Session 菜单，Focus 不维护命令副本。

## 开发与测试

无需安装依赖。源码是手写的 DSH 客户端模块（`window.__ModuleLoader__.load`），宿主提供的模块表中使用 `react` 与 `react-dom`；不导入 Harness 的私有 UI 组件源码。

```sh
node --check client.js
node tests/focus.test.cjs
```

也可以运行 `npm test`（仅执行同一 Node 测试；本仓库没有安装依赖）。`tests/focus.test.cjs` 用 Node 内置 `assert` 与 `vm` 加载真实 `client.js`，覆盖关注项/近期筛选、偏好、原生 HoverCard 状态与时间、portal 流式插入和无滚动监听等约束。

仓库结构：

```text
dsh-focus-panel/
├── client.js              # 客户端：读取快照、派生 Focus、UI 与原生菜单适配
├── index.js               # Host 空入口
├── cordis.patch.yml       # DSH bundle 注册
├── package.json
├── locale/{zh,en}.json
├── icon.svg
├── docs/preview.svg       # 纯虚构的脱敏示意预览
├── tests/focus.test.cjs
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── THIRD_PARTY_NOTICES.md
└── LICENSE
```

### 实现与兼容性边界

- UI 通过 `shell.overlay` 条目承载生命周期，但不向该层绘制固定卡片；实际使用 `ReactDOM.createPortal` 渲染到自己的 flex 宿主。宿主插在 `[data-sidebar-workspace-header]` 与 `[data-sidebar-list-area]` 之间，放在 `[data-sidebar-scrollport]` 的宽侧栏中。
- 通过 `MutationObserver` 在宿主被重新渲染移走时插回自己的宿主；卸载时移除。未替换官方标题栏、工作区树、任务行或菜单。
- `useFocusFrame` 只量可用高度用于紧凑降级，不监听 scroll；样式令牌来自 DSH 主题变量。
- 依赖的 `data-sidebar-workspace-header`、`data-sidebar-list-area`、`data-sidebar-scrollport`、`.root` 的 flex 结构及若干客户端 hook 均可能随 DSH 更新改变。升级后若失效，请先读 [SECURITY.md](SECURITY.md) 的兼容性/反馈说明并附版本信息。
- 设置区使用 `plugins.bundle.config` keyed slot；一条只作用于本包详情页的 CSS `order` 把配置排在 README 之前，不修改其他插件页面。
- **未验证**：暗色主题视觉、真实重启后的偏好持久化、极小窗口自动紧凑的截图、点击悬浮卡复制后的真实剪贴板结果；离线测试覆盖了相应代码路径与约束。

## 免责声明与兼容性边界

本项目是独立的社区开源项目，**与 DeepSeek 官方无隶属、合作、赞助或背书关系**；“DeepSeek”“DeepSeek Harness”等名称仅用于说明兼容对象。项目不包含官方源代码副本，只在独立实现中参考了公开可见的原生视觉与交互行为。

DSH 的客户端插件机制、模块表、React 组件内部结构、DOM 标记和状态语义并非冻结的公开 API，可能在任意更新中变化。本插件已测试范围仅限项目声明的当前版本；除适用法律强制要求外，作者和贡献者不对数据丢失、界面异常、会话状态变化或兼容性中断承担责任。请自行审查代码、备份重要数据，并在可控环境中试用。

本 README 中的示意图使用虚构名称，不是实际截图或真实用户数据。请不要在 issue、PR 或讨论中粘贴真实会话正文、个人目录、访问令牌、cookie 或附件；只提供必要的脱敏日志。

完整条款见 [LICENSE](LICENSE)（MIT）。安全与漏洞报告方式见 [SECURITY.md](SECURITY.md)。

## 许可证与参考

本项目采用 [MIT License](LICENSE)。第三方参考和许可说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

致谢（仅作研究与行为参考，不是官方合作方，也不表示它们为本项目背书）：`feifandiv/dsh-unread-badge`、`zba0326/dsh-fold-panel-list`、`momoqiqi-qwq/dsh-session-top-new-plus`、`wunengbiao/dsh-plugin-chat`，以及 DeepSeek Harness 公开客户端界面。
