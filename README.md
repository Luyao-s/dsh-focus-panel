# Focus · dsh-focus-panel

<!-- no-claude-badge:start -->
[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-dc2626.svg)](./LICENSE) [![Anthropic Claude: Prohibited](https://img.shields.io/badge/Anthropic_Claude-Prohibited-111827.svg)](./CLAUDE.md)
<!-- no-claude-badge:end -->

<p align="center">
  <img src="assets/icon-180.png" width="112" height="112" alt="Focus icon：四角聚焦框、浅灰任务卡片与橙色关注点">
</p>

**18 秒动态演示 · 全合成示意 · 循环播放**

![Focus 动态演示：展开 Focus、悬浮查看原生风格卡片并打开会话、一键折叠；全部任务名和内容均为虚构](docs/demo.gif)

*18 秒全合成动画，无真实屏幕录制、无音频；左上角采用当前 DSH 官方品牌标识，任务名称、目录、状态内容均为虚构。[观看或下载 1080p 短视频（MP4）](https://github.com/Luyao-s/dsh-focus-panel/blob/main/docs/demo.mp4) · [查看 1920×1080 海报](https://github.com/Luyao-s/dsh-focus-panel/blob/main/docs/demo-poster.png)*

**中文说明**（完整 English documentation 在下文；也可用上方「说明文档」按钮跳转）

## 中文说明

一个面向 **DeepSeek Harness（DSH）** 的非官方侧栏 Focus 面板：把正在工作、等待你处理或结果尚未查看的任务，集中显示在「工作区」标题栏正下方；也可选择显示最近使用过的任务。

> **⚠️ 非官方社区插件，不是 DeepSeek 官方发布，也不受 DeepSeek 支持或背书。**
>
> 插件使用 DSH 客户端内部钩子与 DOM 标记，不是稳定的公开接口。已在 **DSH Desktop `0.3.0-rc.4`、`0.3.0-rc.5` 与 `0.4.0-rc.1`** 上实测通过，并保留前两个版本的兼容路径；其他版本，尤其是尚未验证的后续版本，可能不兼容。软件按 **“AS IS”** 提供，不附带任何明示或默示担保；安装、使用或修改前请阅读 [免责声明](#免责声明与兼容性边界) 与 [安全说明](SECURITY.md)。使用风险由你自行承担。

> **快速开始**：在 [Releases](https://github.com/Luyao-s/dsh-focus-panel/releases/tag/v0.2.8) 下载 `dsh-focus-panel-0.2.8.zip` 并解压，然后在 DSH 的 **插件 → 添加插件** 选择解压目录。也可以用 CLI：`dsh plugin --profile desktop add github:Luyao-s/dsh-focus-panel`。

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
- **卡片内滚动与约 1/3 高度上限**：展开后的 Focus 最大高度约为**整个左侧栏总高的 `1/3`**（极小窗口仍至少保留 Focus 标题）。高度取稳定的侧栏列，不会因左侧栏上部内容的展开、隐藏或滚动而变大变小。任务多时只在卡片任务区内出现滚动条；任务区还有滚动余量时，滚轮只滚动这些任务。向**下**滚到卡片最底后，继续在卡片内向下滚仍不会启动外层工作区树；向**上**滚到卡片最顶后，继续向上滚会交回侧栏，继续滚到左侧栏顶部。
- **原生样式悬浮卡**：Focus 行的悬浮卡使用原生 compact HoverCard 风格的深色卡片，显示完整标题、目录、相对时间与原生口径的状态列表；移入可继续阅读，点击可复制标题。不再使用浏览器 `title` 气泡。
- **原生交互**：点任务调用 `uiWorkspace.openSession` 打开会话；右键（或聚焦后 `Shift+F10`）使用 DSH 原生会话菜单；不复制、不接管原树。
- **界面语言跟随 DSH**：界面文字走 DSH 的 locale 服务；中文 DSH 显示中文，英文或其他语言环境通过 DSH 的语言回退链显示英文。插件不自行保存语言偏好；本页同时提供完整中文与英文说明，可用上方「说明文档」按钮跳转。

## 安装

要求：**DeepSeek Harness Desktop `0.3.0-rc.4`、`0.3.0-rc.5` 或 `0.4.0-rc.1`**（这三个版本已实测；其他版本未验证）。插件清单中的 `engines.dsh` 范围为 `^0.3.0-rc.4 || ^0.4.0-rc.1`，同时覆盖旧版 rc.4/rc.5 与新版 0.4.0-rc.1。纯客户端插件，无构建步骤、无第三方运行时依赖、无安装脚本。

### 从 GitHub 安装

可以从 GitHub 安装。使用 DSH CLI：

```sh
dsh plugin --profile desktop add github:Luyao-s/dsh-focus-panel
```

或在 DSH 的 **插件 → 添加插件** 中粘贴仓库地址：

```text
https://github.com/Luyao-s/dsh-focus-panel
```

### 从 Release 或本地目录安装

下载 Releases 中的 `dsh-focus-panel-0.2.8.zip` 并解压，在 DSH 的 **插件 → 添加插件** 选择解压后的 `dsh-focus-panel` 目录；也可以直接选择本地 Git checkout。

安装后在插件页确认 **Focus** 已启用。安装、卸载不需要修改 Session、Workspace 数据库或手动编辑 profile 文件。

## 使用

### 面板与操作

- Focus 位于侧栏「工作区」标题栏下方、原生任务列表上方，紧贴标题栏，不遮挡它。
- 滚动原生任务列表时，标题栏与 Focus 固定可见，只有列表行在下面滚动。
- 点 Focus 标题可折叠或展开；窄轨侧栏不显示 Focus。
- 点任务打开原 Session；未读任务被打开后从 Focus 消失，是 DSH 原生“打开即确认阅读”的结果。
- 行首状态遵循 DSH 语义：琥珀色等你处理、转圈表示进行中、红色未读失败、绿色未读结果、灰色近期使用。
- 运行标记优先直接使用 DSH 已加载的原生 `StateDot`（`@deepseek-ai/dsh-client-ui-primitives/client`）：实际原生 `ongoing` 加载器为 14px 三级灰圆环、25% 透明静态轨道、两段被裁切的半环弧交替呼吸，同时整体转子以 `1.5s linear infinite` 旋转；两段弧为 `1.5s ease-in-out infinite`，共享帧对齐的负延迟。DSH 更新动画或配色时插件直接跟随。另配套原生的 `16×20` 行首状态槽与 `6px` 间距；`prefers-reduced-motion` 与强制颜色模式由原生组件处理。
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
- 正常运行时直接 `require` DSH 共享基线的 `@deepseek-ai/dsh-client-ui-primitives/client`，使用其导出的真实 `StateDot`；该模块本来就为原生 UI 加载，不新增网络包。作为防御性回退，插件仍保留独立复刻的 `OngoingLoader` DOM/CSS（`edge / 12` 描边、`edge / 16` 内缩、`0.25` 轨道、两段 `clip`、1.5s 旋转/呼吸 keyframes、帧对齐负延迟）；若未来宿主移除或改名该导出，绘制仍保持一致而插件不会整体加载失败。
- `useFocusFrame` 量整个左侧栏列高（不是 Workspace 标题下方剩余高度）并取约 `1/3` 作为卡片最大高度，同时用可得高度做紧凑降级；不监听 scroll；样式令牌来自 DSH 主题变量。卡片任务区用 `wheel` 监听统一接管向下滚：内层还能滚时保留浏览器原生滚动，到底后 `preventDefault()` 并配合 `overscroll-behavior: contain` 留在卡片，不再触发 DSH 的侧栏滚轮转交。向上滚仅当内层还能上移时停止传播；到顶后放行给 DSH，让侧栏继续滚向顶部。Ctrl+滚轮与零增量/横向滚轮放行。
- 依赖的 `data-sidebar-workspace-header`、`data-sidebar-list-area`、`data-sidebar-scrollport`、`.root` 的 flex 结构及若干客户端 hook 均可能随 DSH 更新改变。升级后若失效，请先读 [SECURITY.md](SECURITY.md) 的兼容性/反馈说明并附版本信息。
- 设置区使用 `plugins.bundle.config` keyed slot；一条只作用于本包详情页的 CSS `order` 把配置排在 README 之前，不修改其他插件页面。
- **未验证**：暗色主题视觉、真实重启后的偏好持久化、极小窗口自动紧凑的截图、点击悬浮卡复制后的真实剪贴板结果；离线测试覆盖了相应代码路径与约束。

## 免责声明与兼容性边界

本项目是独立的社区项目，**与 DeepSeek 官方无隶属、合作、赞助或背书关系**；“DeepSeek”“DeepSeek Harness”等名称仅用于说明兼容对象。项目不包含官方源代码副本，只在独立实现中参考了公开可见的原生视觉与交互行为。

DSH 的客户端插件机制、模块表、React 组件内部结构、DOM 标记和状态语义并非冻结的公开 API，可能在任意更新中变化。本插件已测试范围仅限项目声明的当前版本；除适用法律强制要求外，作者和贡献者不对数据丢失、界面异常、会话状态变化或兼容性中断承担责任。请自行审查代码、备份重要数据，并在可控环境中试用。

本 README 中的示意图使用虚构名称，不是实际截图或真实用户数据。请不要在 issue、PR 或讨论中粘贴真实会话正文、个人目录、访问令牌、cookie 或附件；只提供必要的脱敏日志。

完整条款见 [LICENSE](LICENSE)（MITNC-1.1，自 0.2.7 起生效；源码可获取许可，不是 OSI 开源许可）。安全与漏洞报告方式见 [SECURITY.md](SECURITY.md)。

## 许可证与参考

本项目自 **0.2.7** 起采用 [MIT + No Capture License (MITNC-1.1)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)。早期版本（`0.2.1`–`0.2.6`）及已经发布的旧包继续按原 MIT License 提供，不追溯改约；已有 tag 和历史 Release 保持不变。MITNC-1.1 是 source-available（源码可获取）许可，不是 OSI 认可的开源许可；其中 **No Capture 不是 NonCommercial**，未落入该许可定义的 Excluded Party 的个人、组织和商业使用仍被允许。第三方参考和许可说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

致谢（仅作研究与行为参考，不是官方合作方，也不表示它们为本项目背书）：`feifandiv/dsh-unread-badge`、`zba0326/dsh-fold-panel-list`、`momoqiqi-qwq/dsh-session-top-new-plus`、`wunengbiao/dsh-plugin-chat`，以及 DeepSeek Harness 公开客户端界面。

---

# English documentation

An unofficial sidebar Focus panel for **DeepSeek Harness (DSH)**: it gathers sessions that are working, waiting for you, or have results you have not reviewed, directly below the Workspace toolbar. It can also optionally show recently used tasks.

> **⚠️ Unofficial community plugin. Not a DeepSeek release and not supported or endorsed by DeepSeek.**
>
> The plugin relies on DSH client internals and DOM markers rather than a frozen public API. It has been tested on **DSH Desktop `0.3.0-rc.4`, `0.3.0-rc.5`, and `0.4.0-rc.1`**, with compatibility paths retained for the two earlier releases; other versions, especially unverified future releases, may not work. The software is provided **“AS IS”**, without warranties of any kind. Read the [disclaimer and compatibility boundaries](#disclaimer-and-compatibility-boundaries) and [SECURITY.md](SECURITY.md) before installing, using, or modifying it. You use it at your own risk.

> **Quick start**: download `dsh-focus-panel-0.2.8.zip` from [Releases](https://github.com/Luyao-s/dsh-focus-panel/releases/tag/v0.2.8), extract it, then choose the extracted folder in DSH's **Plugins → Add plugin**. Or run `dsh plugin --profile desktop add github:Luyao-s/dsh-focus-panel`.

![Sanitized schematic preview: Focus below the Workspace toolbar with a fictional hover card on the right](docs/preview.en.svg)

*This is a schematic illustration with fictional names, not an actual screenshot. It does not represent real sessions, directories, or data.*

## Features

- **In-place sidebar overview**: sits directly below the Workspace toolbar and above the native task list. It adds no separate page and does not replace the original workspace tree.
- **Synchronized with native layout**: Focus renders through a React portal into a real flex-flow host between the header and the native task scroller. Scrolling is handled by browser layout, not by a fixed overlay chasing the header every frame.
- **Foldable**: clicking the Focus header folds only its own task list. The manual collapsed preference is remembered.
- **Three automatic attention groups**:
  - **Waiting for you**: approvals, plan reviews, and questions;
  - **Working**: running sessions, including sessions with active subagents;
  - **Needs review**: unread completions; failed completions are marked separately in red.
- **Optional recent tasks**: enable “Also show recently used tasks” at the top of the plugin details page to list other ordinary tasks updated within the last N hours. Disabled by default; N defaults to `24` and accepts `1–720` hours.
- **Usable in tight space**: on very short windows Focus temporarily hides the task list but keeps its header, count, and summary. It restores automatically when space returns without changing the manual fold preference.
- **In-card scrolling and a ~1/3 height cap**: the expanded Focus card is at most about `1/3` of the **whole left sidebar height** (a tiny window still keeps at least the Focus header). The cap is measured from the stable sidebar column, so expanding, collapsing or scrolling upper sidebar content does not make the card grow or shrink. With many tasks, a scrollbar appears only inside the card's task list. While the list has room, a wheel over the card scrolls those tasks. Downward is owned by the card all the way: after reaching its bottom, further downward wheels inside the card do not start the outer workspace tree. Upward stays inner until the list reaches its top; further upward wheels then pass to DSH and continue toward the top of the left sidebar.
- **Native-style hover card**: Focus rows show a dark compact HoverCard-style card with the full title, directory, relative time, and native-semantics status list. Move into the card to keep reading; click to copy the title. No browser `title` tooltip is used.
- **Native interaction**: clicking a task calls `uiWorkspace.openSession`; right-click (or `Shift+F10` after focusing) uses DSH's own session menu. The native tree is neither copied nor taken over.
- **UI language follows DSH**: visible text goes through DSH's locale service. A Chinese DSH gets the Chinese UI; English and other language environments resolve to English through DSH's language fallback chain. The plugin stores no language preference of its own. This same page includes both the complete Chinese and English documentation; use the Documentation buttons above to jump between them.

## Installation

Requires **DeepSeek Harness Desktop `0.3.0-rc.4`, `0.3.0-rc.5`, or `0.4.0-rc.1`** (all three tested; other versions are unverified). The manifest's `engines.dsh` range is `^0.3.0-rc.4 || ^0.4.0-rc.1`, covering both earlier rc releases and the current 0.4 line. This is a client-only plugin with no build step, no third-party runtime dependencies, and no install scripts.

### From GitHub

Use the DSH CLI to install from GitHub:

```sh
dsh plugin --profile desktop add github:Luyao-s/dsh-focus-panel
```

Or open **Plugins → Add plugin** in DSH and use the repository URL:

```text
https://github.com/Luyao-s/dsh-focus-panel
```

### From a Release or a local checkout

Download and extract `dsh-focus-panel-0.2.8.zip` from Releases, then choose the extracted `dsh-focus-panel` directory in **Plugins → Add plugin**. You can also select a local Git checkout.

Confirm that **Focus** is enabled on the Plugins page. Installing or removing it does not require editing Session or Workspace databases or hand-editing profile files.

## Usage

### Panel and controls

- Focus sits directly below the Workspace toolbar and above the native task list, flush with the header and not covering it.
- Scrolling the native task list keeps the toolbar and Focus visible while only the list rows scroll below.
- Click the Focus header to fold or expand it. A rail-width sidebar hides Focus.
- Clicking a task opens its original Session. An unread task disappearing after opening it is DSH's native “opening confirms reading” behavior.
- Leading status marks follow DSH semantics: amber for waiting for you, a spinner for working, red for an unread failure, green for an unread result, and gray for recent mode.
- Status marks prefer DSH's already-loaded native `StateDot` from `@deepseek-ai/dsh-client-ui-primitives/client`. Its actual `ongoing` loader is a 14px tertiary-grey ring with a 25%-opacity static track, two clipped half-ring arcs breathing open and closed while the rotor spins in `1.5s linear infinite`; arcs use `1.5s ease-in-out infinite` with a shared frame-aligned negative delay. If DSH changes the animation or palette, Focus follows it directly. The leading state slot is the native `16×20` with a `6px` gap; `prefers-reduced-motion` and forced-colors are handled by the native component.
- Hovering a task row for about 0.8 seconds shows the native-style card. Moving into the card keeps it open; leaving closes it after about 0.2 seconds. Click the card, or focus it and press Enter/Space, to copy the title.

### Which sessions appear

| Group | DSH fact used |
| --- | --- |
| Waiting for you | `pendingInteraction.kind` is `approval`, `plan-review`, or `question` |
| Working | `running`, or at least one active non-idle subagent |
| Needs review | `completionUnread`; `completionFailed` is shown as an error |
| Recent (optional) | Not in the groups above, and `SessionSummary.updatedAt` falls inside the last N hours |

Order: waiting for you → working → unread failure → unread success → recent; newest first within each group. Each task appears only once, and attention items always precede recent items.

Excluded from Focus: archived tasks, blank new-session placeholders, `subagent` sessions, `side` chats, unknown `pendingInteraction` kinds, and ordinary idle tasks outside an enabled recent window.

### Settings

At the top of **Plugins → Focus → details**, the **Focus settings** section provides:

- **Also show recently used tasks** — off by default; when off, only attention items are shown.
- **Recent range** — editable only when the switch is on; hours from `1–720`, default `24`.

Changes apply immediately and are stored in the current browser profile under `localStorage['dsh-focus.prefs.v2']`. The full README remains visible after the settings. Focus does not place its settings in General settings or write DSH configuration files.

## Privacy and permissions

This is a read-only local UI plugin:

- **Reads**: `useSessions` fields for title, directory, `origin`, `blank`, `running`, `updatedAt`, plus `subagentCatalog`; `useWorkspaces` titles, ownership, and archived sets; and `useSessionStatus` fields `running`, `pendingInteraction`, `completionUnread`, and `completionFailed`.
- **Writes**: only local UI preferences `localStorage['dsh-focus.collapsed.v1']` and `localStorage['dsh-focus.prefs.v2']`, plus its own `div.dsh-focus-host` and styles while mounted, both cleaned up on unmount.
- **No network, telemetry, credential or environment-variable reads, session message-body or log reads, or Session-log writes.** It registers no Host route, tool, service, or background process.
- **Clipboard**: writes the task title only when you explicitly click the hover card (or press Enter/Space on it). It does not access the clipboard otherwise.
- **No task mutation**: it does not change workspace ownership, pins, archives, order, or titles, and does not set read state itself. The context menu comes from DSH's native Session menu; Focus keeps no copy of its commands.

## Development and tests

No dependency installation is needed. The source is a hand-written DSH client module (`window.__ModuleLoader__.load`) that uses host-provided `react` and `react-dom`; it does not import private Harness UI component sources.

```sh
node --check client.js
node tests/focus.test.cjs
```

You can also run `npm test`, which runs the same Node tests; this repository installs no dependencies. `tests/focus.test.cjs` loads the real `client.js` through Node's `assert` and `vm`, covering attention/recent selection, preferences, native HoverCard statuses and time buckets, the portal flex-flow insertion, the absence of a JS scroll listener, and the bilingual baseline dictionaries.

Repository layout:

```text
dsh-focus-panel/
├── client.js              # Client: snapshot reads, Focus derivation, UI, native menu
├── index.js               # Empty Host entry
├── cordis.patch.yml       # DSH bundle registration
├── package.json
├── locale/{zh,en}.json
├── icon.svg
├── docs/preview.svg       # Sanitized schematic with fictional names
├── tests/focus.test.cjs
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── THIRD_PARTY_NOTICES.md
└── LICENSE
```

### Implementation and compatibility notes

- The `shell.overlay` entry hosts the component lifecycle, but paints no fixed card there. A `ReactDOM.createPortal` renders into an owned flex host inserted between `[data-sidebar-workspace-header]` and `[data-sidebar-list-area]`, inside the wide `[data-sidebar-scrollport]`.
- A `MutationObserver` reinserts the owned host if a re-render removes it; unmount removes it. Official headers, workspace tree rows, and menus are not replaced.
- At runtime Focus directly `require`s DSH's shared-baseline `@deepseek-ai/dsh-client-ui-primitives/client` and renders its actual exported `StateDot`. That module is already loaded for the native UI, so this adds no network bundle. As a defensive fallback Focus retains an independent copy of the `OngoingLoader` DOM/CSS (`edge / 12` stroke, `edge / 16` inset, `0.25` track, two clipped half-rings, 1.5s rotate/breathe keyframes and a frame-aligned negative delay); if a future host removes or renames that export, the marker still renders and the whole plugin does not fail to load.
- `useFocusFrame` measures the whole sidebar column height (not the remaining room below the Workspace toolbar) for the ~`1/3` card cap, plus available height for compact fallback; it does not listen to scroll. Colors come from DSH theme variables. The card's task area uses a non-passive native wheel listener with asymmetric rules: downward wheels remain owned by Focus; at the bottom it calls `preventDefault()` and `overscroll-behavior: contain` stops native remainder chaining, so the workspace tree never starts. Upward wheels stop propagation only while the inner list can move up; at its top they pass to DSH so the sidebar continues scrolling toward the top. Ctrl+wheel and zero-delta/horizontal wheels pass untouched.
- The dependency on `data-sidebar-workspace-header`, `data-sidebar-list-area`, `data-sidebar-scrollport`, the `.root` flex structure, and several Client hooks may change with DSH updates. If Focus stops working after an upgrade, read the compatibility notes in [SECURITY.md](SECURITY.md) and report the version with sanitized symptoms.
- Settings use the keyed `plugins.bundle.config` slot. One CSS `order` scoped only to this package's details page puts the settings before the README without touching other plugin pages.
- **Not visually verified**: dark theme appearance, preference persistence after a real app restart, a screenshot of auto-compact at an extremely small window height, and the real clipboard result after clicking the hover card. Offline tests cover the corresponding code paths and constraints.

## Disclaimer and compatibility boundaries

This is an independent community project with **no affiliation, partnership, sponsorship, or endorsement relationship with DeepSeek**. Names such as “DeepSeek” and “DeepSeek Harness” identify the compatibility target only. The project bundles no official source code; its independent implementation refers to publicly visible native visual and interaction behavior.

DSH's Client plugin machinery, module table, React internals, DOM markers, and status semantics are not a frozen public API and may change in any update. The only tested scope is the version declared by the project. To the maximum extent permitted by applicable law, authors and contributors accept no liability for data loss, UI defects, session-state changes, or compatibility breakage. Review the code, back up important data, and try it in a controlled environment.

Names in this README's illustration are fictional; it is not a real screenshot or real user data. Do not paste real session content, personal paths, access tokens, cookies, or attachments into issues, PRs, or discussions. Share only the minimum sanitized logs needed to reproduce a problem.

The complete license terms are in [LICENSE](LICENSE) (MITNC-1.1, effective from v0.2.7; source-available, not OSI open source). See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License and references

From **v0.2.7**, this project is licensed under the [MIT + No Capture License (MITNC-1.1)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE). Earlier releases (`0.2.1`–`0.2.6`) and previously published packages remain available under the MIT License; their grants are not retroactively changed, and existing tags and releases are left in place. MITNC-1.1 is a source-available license, not an OSI-approved open-source license; **“No Capture” is not a NonCommercial restriction**, and individuals, organizations, and commercial uses outside its defined Excluded Parties remain permitted. Third-party references and license notes are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Acknowledgements — used only for research and behavioral reference, not official partners and not endorsing this project: `feifandiv/dsh-unread-badge`, `zba0326/dsh-fold-panel-list`, `momoqiqi-qwq/dsh-session-top-new-plus`, `wunengbiao/dsh-plugin-chat`, and the publicly visible DeepSeek Harness client UI.
