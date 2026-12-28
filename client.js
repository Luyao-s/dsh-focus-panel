/**
 * Focus — a read-only task lens for the DeepSeek Harness sidebar.
 *
 * The module is a hand-written `__ModuleLoader__` client bundle, like the
 * official decoration template: it needs only the React supplied by the host,
 * has no build step and no third-party runtime dependency.
 *
 * It registers one additive `shell.overlay` occupant and never writes session,
 * workspace, archive, pin or read state. The native workspace tree stays
 * untouched beneath it. Task rows open through `uiWorkspace.openSession` and
 * bind their context menu through the host's `useContextMenu` hook, so the
 * menu is the native Session menu rather than a copy of its commands.
 */
window.__ModuleLoader__.load({
  id: 'dsh-focus-panel',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    let NativeStateDot = null
    try {
      const primitives = require('@deepseek-ai/dsh-client-ui-primitives/client')
      if (primitives && typeof primitives.StateDot === 'function') NativeStateDot = primitives.StateDot
    } catch {
      // DSH's UI primitives are an internal, non-contractual surface. If an
      // upgrade removes/renames that export, keep our faithful OngoingLoader
      // fallback below instead of failing the whole Focus plugin.
    }

    const NS = 'dsh-focus'
    const STORAGE_KEY = 'dsh-focus.collapsed.v1'
    const SETTINGS_KEY = 'dsh-focus.prefs.v2'
    const DEFAULT_FOCUS_PREFS = Object.freeze({ includeRecent: false, recentHours: 24 })
    const MIN_RECENT_HOURS = 1
    const MAX_RECENT_HOURS = 720
    const PENDING_KINDS = new Set(['approval', 'plan-review', 'question'])

    const ZH = {
      'summary.waiting': '等你处理 {n}',
      'summary.working': '进行中 {n}',
      'summary.unread': '待查看 {n}',
      'summary.recent': '近期 {n}',
      'summary.clear': '暂无关注项',
      'action.expand': '展开 Focus',
      'action.collapse': '折叠 Focus',
      'action.spaceCompact': '垂直空间不足，任务列表已暂时收起；放大窗口后会自动恢复。',
      'aria.label': 'Focus：{summary}',
      'status.waitingApproval': '等你审批',
      'status.waitingPlanReview': '等你确认计划',
      'status.waitingAnswer': '等你回答',
      'status.working': '正在工作',
      'status.subagents': '子任务运行中',
      'status.unread': '结果待查看',
      'status.failedUnread': '结果出错，待查看',
      'status.recent': '近期使用',
      'hover.status.running': '进行中',
      'hover.status.subagentsOne': '{n} 个子智能体运行中',
      'hover.status.subagentsOther': '{n} 个子智能体运行中',
      'hover.status.idle': '空闲',
      'hover.status.waitingApproval': '等待审批',
      'hover.status.planReview': '计划待审',
      'hover.status.waitingAnswer': '等待回答',
      'hover.status.unread': '未读',
      'hover.status.failed': '运行出错',
      'hover.now': '刚刚',
      'hover.ago': '{t}前',
      'hover.minutes': '{n}分钟',
      'hover.hours': '{n}小时',
      'hover.days': '{n}天',
      'hover.months': '{n}个月',
      'hover.years': '{n}年',
      'hover.copied': '已复制',
      'hover.copyAria': '复制任务标题：{title}',
      'section.recent': '近期使用 · {hours} 小时内',
      'empty': '目前没有正在工作、等待你处理或结果待查看的任务。',
      'empty.recent': '当前没有关注项，近 {hours} 小时内也没有使用过的任务。',
      'workspace.ungrouped': '未分组',
      'errors.open': '无法打开该任务，它可能已被删除。',
      'settings.title': 'Focus 设置',
      'settings.desc': '决定 Focus 除了当前的关注项，还要不要收录近期使用过的任务。更改立即生效并保存在这台电脑。',
      'settings.includeRecent': '同时显示近期使用过的任务',
      'settings.includeRecentHint': '关闭时只显示等你处理、进行中、结果待查看这几类关注项。',
      'settings.recentHours': '近期范围',
      'settings.recentHoursHint': '按 DSH 的任务更新时间计算，可填 1–720 的整数；默认 24 小时。',
      'settings.recentHoursUnit': '小时',
      'settings.summaryOn': '关注项 + 近期 {hours} 小时内使用过的任务',
      'settings.summaryOff': '只显示关注项',
      'settings.docs': '说明文档',
      'settings.docsHint': '在同一页内跳转到中文说明或 English documentation。',
      'settings.docsZh': '中文说明',
      'settings.docsEn': 'English documentation',
      'settings.docsZhAria': '跳转到中文说明',
      'settings.docsEnAria': '跳转到 English documentation',
    }

    const EN = {
      'summary.waiting': 'Waiting {n}',
      'summary.working': 'Running {n}',
      'summary.unread': 'To review {n}',
      'summary.recent': 'Recent {n}',
      'summary.clear': 'All clear',
      'action.expand': 'Expand Focus',
      'action.collapse': 'Collapse Focus',
      'action.spaceCompact': 'Not enough vertical space: the task list is temporarily folded. Enlarge the window to restore it.',
      'aria.label': 'Focus: {summary}',
      'status.waitingApproval': 'Waiting for approval',
      'status.waitingPlanReview': 'Plan needs confirmation',
      'status.waitingAnswer': 'Waiting for your answer',
      'status.working': 'Working',
      'status.subagents': 'Subagents running',
      'status.unread': 'Result to review',
      'status.failedUnread': 'Failed · review result',
      'status.recent': 'Recently used',
      'hover.status.running': 'Running',
      'hover.status.subagentsOne': '{n} subagent running',
      'hover.status.subagentsOther': '{n} subagents running',
      'hover.status.idle': 'Idle',
      'hover.status.waitingApproval': 'Waiting for approval',
      'hover.status.planReview': 'Plan awaiting review',
      'hover.status.waitingAnswer': 'Waiting for answer',
      'hover.status.unread': 'Unread',
      'hover.status.failed': 'Run failed',
      'hover.now': 'now',
      'hover.ago': '{t} ago',
      'hover.minutes': '{n}min',
      'hover.hours': '{n}h',
      'hover.days': '{n}d',
      'hover.months': '{n}mo',
      'hover.years': '{n}y',
      'hover.copied': 'Copied',
      'hover.copyAria': 'Copy task title: {title}',
      'section.recent': 'Recently used · last {hours}h',
      'empty': 'Nothing is running, waiting for you, or ready to review.',
      'empty.recent': 'No attention items, and nothing was used in the last {hours} hours.',
      'workspace.ungrouped': 'Ungrouped',
      'errors.open': 'This task could not be opened. It may have been deleted.',
      'settings.title': 'Focus settings',
      'settings.desc': 'Choose whether Focus keeps only its attention items or also includes tasks used recently. Changes apply immediately and are stored on this computer.',
      'settings.includeRecent': 'Also show recently used tasks',
      'settings.includeRecentHint': 'When off, Focus shows only waiting, running, and unread-result attention items.',
      'settings.recentHours': 'Recent range',
      'settings.recentHoursHint': 'Based on DSH task update time. Enter an integer from 1 to 720; default 24 hours.',
      'settings.recentHoursUnit': 'hours',
      'settings.summaryOn': 'Attention items + tasks used in the last {hours}h',
      'settings.summaryOff': 'Attention items only',
      'settings.docs': 'Documentation',
      'settings.docsHint': 'Jump within this page to the Chinese or English documentation.',
      'settings.docsZh': '中文说明',
      'settings.docsEn': 'English documentation',
      'settings.docsZhAria': 'Jump to the Chinese documentation',
      'settings.docsEnAria': 'Jump to the English documentation',
    }

    const css = `
      .dsh-focus-root {
        position: relative;
        z-index: 1;
        box-sizing: border-box;
        pointer-events: auto;
        width: 100%;
        color: var(--dsw-alias-label-primary);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.35;
        text-align: left;
      }
      .dsh-focus-root * { box-sizing: border-box; }
      /*
       * The host is a real flex child of WorkspaceBrowser, inserted between
       * its header and its own list scroller. Layout, scrolling and rapid wheel
       * input therefore move Focus in the same browser frame as the native
       * header and rows. React portals render Focus into this owned host node.
       */
      .dsh-focus-host {
        flex: none;
        min-width: 0;
        margin: 0 8px 4px;
      }
      .dsh-focus-card {
        overflow: hidden;
        border: 0.5px solid var(--dsw-alias-border-l3);
        border-radius: var(--dsw-radius-md);
        /* Same base surface as the native workspace tree, not a raised card. */
        background: var(--dsw-specific-sidebar-fill);
      }
      .dsh-focus-header {
        appearance: none;
        width: 100%;
        min-height: 36px;
        margin: 0;
        padding: 6px 9px 6px 11px;
        display: flex;
        align-items: center;
        gap: 6px;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .dsh-focus-header:hover {
        background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 70%, transparent);
      }
      .dsh-focus-glyph {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 18px;
        flex: none;
        color: var(--dsw-alias-brand-primary);
      }
      .dsh-focus-name {
        flex: none;
        font-weight: 600;
        letter-spacing: 0.01em;
      }
      .dsh-focus-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 9px;
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
        color: var(--dsw-alias-brand-primary);
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .dsh-focus-count[data-empty='true'] {
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-focus-summary {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        color: var(--dsw-alias-label-secondary);
        font-size: 11.5px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dsh-focus-chevron {
        flex: none;
        color: var(--dsw-alias-label-secondary);
        transition: transform 140ms ease;
      }
      .dsh-focus-header[aria-expanded='true'] .dsh-focus-chevron { transform: rotate(180deg); }
      .dsh-focus-body {
        display: flex;
        flex-direction: column;
        gap: 2px;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 4px;
        border-top: 1px solid var(--dsw-alias-border-l1);
        scrollbar-width: thin;
        scrollbar-color: var(--dsw-alias-border-l2) transparent;
      }
      .dsh-focus-row {
        appearance: none;
        display: flex;
        align-items: flex-start;
        gap: 6px;
        width: 100%;
        min-width: 0;
        margin: 0;
        padding: 6px 7px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .dsh-focus-row:hover {
        border-color: var(--dsw-alias-border-l1);
        background: var(--dsw-alias-interactive-bg-hover);
      }
      .dsh-focus-header:focus-visible,
      .dsh-focus-row:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: -2px;
      }
      .dsh-focus-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 16px;
        height: 20px;
      }
      .dsh-focus-dot {
        position: relative;
        display: inline-block;
        flex: none;
        width: 10px;
        height: 10px;
      }
      .dsh-focus-dot::after {
        content: '';
        position: absolute;
        inset: 20%;
        border-radius: 50%;
        corner-shape: round;
        background: currentColor;
      }
      .dsh-focus-dot[data-state='done'] { color: var(--dsw-alias-state-success-primary); }
      .dsh-focus-dot[data-state='warning'] { color: var(--dsw-alias-state-warn-primary); }
      .dsh-focus-dot[data-state='error'] { color: var(--dsw-alias-state-error-primary); }
      .dsh-focus-dot[data-state='recent'] { color: var(--dsw-alias-state-idle-primary); }
      /*
       * Same ongoing-loader glyph as DSH's StateDot/OngoingLoader: a quiet
       * 14px track behind a rotating glyph whose two clipped half-ring arcs
       * breathe open and closed. All three animations are 1.5s transforms on
       * compositor-driven layers; a shared negative phase aligns new loaders.
       * Edge controls the native stroke/inset proportions (edge/12, edge/16).
       */
      .dsh-focus-loader {
        position: relative;
        display: inline-block;
        flex: none;
        color: var(--dsw-alias-label-tertiary);
      }
      .dsh-focus-loader-track,
      .dsh-focus-loader-arc {
        position: absolute;
        box-sizing: border-box;
        border: var(--dsh-focus-loader-stroke) solid currentColor;
        border-radius: 50%;
        corner-shape: round;
      }
      .dsh-focus-loader-track {
        inset: var(--dsh-focus-loader-inset);
        opacity: 0.25;
      }
      .dsh-focus-loader-rotor {
        position: absolute;
        inset: 0;
        animation: dsh-focus-loader-rotate 1.5s linear infinite;
        animation-delay: var(--dsh-focus-loader-phase, 0ms);
        will-change: transform;
      }
      .dsh-focus-loader-clip {
        position: absolute;
        top: 0;
        width: 50%;
        height: 100%;
        overflow: hidden;
      }
      .dsh-focus-loader-clip[data-side='left'] { left: 0; }
      .dsh-focus-loader-clip[data-side='right'] { right: 0; }
      .dsh-focus-loader-arc {
        top: var(--dsh-focus-loader-inset);
        width: calc(200% - 2 * var(--dsh-focus-loader-inset));
        height: calc(100% - 2 * var(--dsh-focus-loader-inset));
        forced-color-adjust: none;
        will-change: transform;
      }
      .dsh-focus-loader-clip[data-side='left'] .dsh-focus-loader-arc {
        left: var(--dsh-focus-loader-inset);
        border-color: currentColor transparent transparent currentColor;
        transform: rotate(81deg);
        animation: dsh-focus-loader-breathe-left 1.5s ease-in-out infinite;
        animation-delay: var(--dsh-focus-loader-phase, 0ms);
      }
      .dsh-focus-loader-clip[data-side='right'] .dsh-focus-loader-arc {
        right: var(--dsh-focus-loader-inset);
        border-color: currentColor currentColor transparent transparent;
        transform: rotate(-81deg);
        animation: dsh-focus-loader-breathe-right 1.5s ease-in-out infinite;
        animation-delay: var(--dsh-focus-loader-phase, 0ms);
      }
      @keyframes dsh-focus-loader-rotate {
        to { transform: rotate(360deg); }
      }
      @keyframes dsh-focus-loader-breathe-left {
        0%, 100% { transform: rotate(99deg); }
        50% { transform: rotate(62.5deg); }
      }
      @keyframes dsh-focus-loader-breathe-right {
        0%, 100% { transform: rotate(-99deg); }
        50% { transform: rotate(-62.5deg); }
      }
      @media (forced-colors: active) {
        .dsh-focus-loader-clip[data-side='left'] .dsh-focus-loader-arc {
          border-color: CanvasText transparent transparent CanvasText;
        }
        .dsh-focus-loader-clip[data-side='right'] .dsh-focus-loader-arc {
          border-color: CanvasText CanvasText transparent transparent;
        }
      }
      .dsh-focus-main {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .dsh-focus-title {
        display: block;
        overflow: hidden;
        color: var(--dsw-alias-label-primary);
        font-size: 14px;
        line-height: 20px;
        font-weight: 400;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dsh-focus-meta {
        display: block;
        overflow: hidden;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dsh-focus-empty {
        padding: 7px 8px 8px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11.5px;
        line-height: 1.45;
      }
      .dsh-focus-alert { color: var(--dsw-alias-state-error-primary); }
      .dsh-focus-recent-heading {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 3px 3px 1px;
        padding: 7px 4px 3px;
        border-top: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        line-height: 16px;
      }
      /* Same compact surface and content rhythm as DSH's native Session HoverCard. */
      .dsh-focus-hovercard {
        position: fixed;
        z-index: 100;
        box-sizing: border-box;
        pointer-events: auto;
        width: 244px;
        padding: 12px 16px;
        border-radius: var(--dsw-radius-lg);
        background: var(--dsw-alias-hovercard-bg);
        box-shadow: var(--dsw-shadow-lv3);
        color: var(--dsw-alias-hovercard-label-primary);
        font-family: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: left;
        position-area: inline-end span-block-end;
        inset-block: 0 8px;
        inset-inline: var(--dsh-focus-hover-gap, 8px) 8px;
        position-try-fallbacks:
          flip-inline,
          --dsh-focus-hover-low,
          --dsh-focus-hover-low flip-inline,
          --dsh-focus-hover-below,
          --dsh-focus-hover-above,
          --dsh-focus-hover-held;
      }
      @position-try --dsh-focus-hover-low {
        position-area: inline-end span-all;
        align-self: end;
      }
      @position-try --dsh-focus-hover-below {
        position-area: block-end span-inline-end;
        inset: 8px 8px 8px 0;
      }
      @position-try --dsh-focus-hover-above {
        position-area: block-start span-inline-end;
        inset: 8px 8px 8px 0;
      }
      @position-try --dsh-focus-hover-held {
        position-area: span-all;
        justify-self: end;
        align-self: end;
      }
      .dsh-focus-hovercard[data-copyable='true'] { cursor: pointer; }
      .dsh-focus-hovercard:focus-visible {
        outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: 2px;
      }
      .dsh-focus-hover-content {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .dsh-focus-hover-title {
        color: var(--dsw-alias-hovercard-label-primary);
        font-size: 14px;
        line-height: 20px;
        overflow-wrap: break-word;
      }
      .dsh-focus-hover-path {
        color: var(--dsw-alias-hovercard-label-secondary);
        font-size: 12px;
        line-height: 16px;
        word-break: break-all;
      }
      .dsh-focus-hover-time {
        color: var(--dsw-alias-hovercard-label-secondary);
        font-size: 12px;
        line-height: 16px;
      }
      .dsh-focus-hover-status {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--dsw-alias-hovercard-label-tertiary);
        font-size: 12px;
        line-height: 20px;
      }
      .dsh-focus-hover-dot {
        position: relative;
        display: inline-block;
        flex: none;
        width: 10px;
        height: 10px;
      }
      .dsh-focus-hover-dot::after {
        content: '';
        position: absolute;
        inset: 20%;
        border-radius: 50%;
        corner-shape: round;
        background: currentColor;
      }
      .dsh-focus-hover-dot[data-state='done'] { color: var(--dsw-alias-state-success-primary); }
      .dsh-focus-hover-dot[data-state='warning'] { color: var(--dsw-alias-state-warn-primary); }
      .dsh-focus-hover-dot[data-state='error'] { color: var(--dsw-alias-state-error-primary); }
      .dsh-focus-hover-dot[data-state='idle'] { color: var(--dsw-alias-state-idle-primary); }
      .dsh-focus-hover-copied {
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--dsw-alias-hovercard-label-primary);
        font-size: 14px;
        line-height: 20px;
        text-align: center;
      }
      @media (prefers-reduced-motion: reduce) {
        .dsh-focus-loader-rotor,
        .dsh-focus-loader-clip .dsh-focus-loader-arc {
          animation: none;
          will-change: auto;
        }
        .dsh-focus-chevron { transition: none; }
      }
    `

    const settingsCss = `
      /* Focus's own bundle-detail page only: show its settings before the long README. */
      [data-plugin-detail='dsh-focus-panel'] [data-plugin-config] { order: -1; }
      .dsh-focus-settings {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 2px 0;
        color: var(--dsw-alias-label-primary);
        font-family: inherit;
      }
      .dsh-focus-settings-head {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .dsh-focus-settings-title {
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 18px;
        font-weight: 500;
      }
      .dsh-focus-settings-desc {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 17px;
      }
      .dsh-focus-settings-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        min-height: 32px;
      }
      .dsh-focus-settings-label {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .dsh-focus-settings-name {
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 18px;
      }
      .dsh-focus-settings-hint {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        line-height: 16px;
      }
      .dsh-focus-switch {
        position: relative;
        flex: none;
        width: 34px;
        height: 20px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: var(--dsw-alias-border-l2);
        cursor: pointer;
        transition: background-color 150ms ease;
      }
      .dsh-focus-switch[data-on='true'] { background: var(--dsw-alias-brand-primary); }
      .dsh-focus-switch:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .dsh-focus-knob {
        position: absolute;
        top: 2px;
        left: 2px;
        display: block;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--dsw-alias-button-elevated-fill);
        transition: transform 150ms ease;
      }
      .dsh-focus-switch[data-on='true'] .dsh-focus-knob { transform: translateX(14px); }
      .dsh-focus-hours {
        display: inline-flex;
        align-items: center;
        flex: none;
        gap: 6px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 18px;
      }
      .dsh-focus-hours-input {
        width: 68px;
        height: 30px;
        padding: 0 7px;
        border: 0.5px solid var(--dsw-alias-border-l3);
        border-radius: var(--dsw-radius-sm);
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-variant-numeric: tabular-nums;
        text-align: right;
      }
      .dsh-focus-hours-input:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 1px;
      }
      .dsh-focus-hours-input:disabled { opacity: 0.5; cursor: default; }
      .dsh-focus-docs-actions {
        display: inline-flex;
        flex: none;
        align-items: center;
        overflow: hidden;
        border: 0.5px solid var(--dsw-alias-border-l3);
        border-radius: var(--dsw-radius-sm);
        background: var(--dsw-alias-bg-base);
      }
      .dsh-focus-docs-button {
        appearance: none;
        padding: 4px 10px;
        border: 0;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 12px;
        line-height: 18px;
        cursor: pointer;
      }
      .dsh-focus-docs-button + .dsh-focus-docs-button {
        border-left: 0.5px solid var(--dsw-alias-border-l3);
      }
      .dsh-focus-docs-button:hover {
        background: var(--dsw-alias-interactive-bg-hover);
        color: var(--dsw-alias-label-primary);
      }
      .dsh-focus-docs-button:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: -2px;
      }
      @media (prefers-reduced-motion: reduce) {
        .dsh-focus-switch, .dsh-focus-knob { transition: none; }
      }
    `

    function IconFocus({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 36 36', width: size, height: size, fill: 'none',
        'aria-hidden': 'true', focusable: 'false',
      },
      h('rect', { x: 8, y: 6, width: 20, height: 24, rx: 5, fill: 'currentColor', opacity: 0.12 }),
      h('circle', { cx: 13.5, cy: 13, r: 2, fill: 'var(--dsw-alias-state-warn-primary)' }),
      h('rect', { x: 18, y: 11.4, width: 6.5, height: 3.2, rx: 1.6, fill: 'currentColor' }),
      h('rect', { x: 13.5, y: 18.3, width: 11, height: 3, rx: 1.5, fill: 'currentColor', opacity: 0.65 }),
      h('rect', { x: 13.5, y: 23.4, width: 7.5, height: 3, rx: 1.5, fill: 'currentColor', opacity: 0.4 }),
      h('path', {
        d: 'M3 11V8a3 3 0 0 1 3-3h3M27 5h3a3 3 0 0 1 3 3v3M33 25v3a3 3 0 0 1-3 3h-3M9 31H6a3 3 0 0 1-3-3v-3',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', fill: 'none',
      }))
    }

    function IconChevron({ size = 14 }) {
      return h('svg', {
        className: 'dsh-focus-chevron', viewBox: '0 0 16 16', width: size, height: size,
        fill: 'none', 'aria-hidden': 'true', focusable: 'false',
      }, h('path', {
        d: 'M4 6l4 4 4-4', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function countRunningSubagents(list, statuses, parentId) {
      const catalog = list?.projectionsBySession?.[parentId]?.values?.subagentCatalog
      if (!Array.isArray(catalog)) return 0
      let count = 0
      for (const child of catalog) {
        const childId = child && typeof child === 'object' ? child.id : undefined
        if (typeof childId !== 'string') continue
        const status = statuses?.get?.(childId)
        const childRunning = status?.running === undefined
          ? list?.byId?.[childId]?.running === true
          : status.running === true
        if (childRunning) count += 1
      }
      return count
    }

    function nativeHoverStatuses({ pending, runningDirectly, runningSubagents, unread, failed }) {
      const subagents = runningSubagents > 0
        ? {
          state: 'ongoing',
          labelKey: runningSubagents === 1 ? 'hover.status.subagentsOne' : 'hover.status.subagentsOther',
          labelParams: { n: runningSubagents },
        }
        : null
      const completion = unread
        ? { state: failed ? 'error' : 'done', labelKey: failed ? 'hover.status.failed' : 'hover.status.unread' }
        : null
      if (pending !== undefined) {
        const pendingStatus = {
          state: 'warning',
          labelKey: pending === 'approval'
            ? 'hover.status.waitingApproval'
            : pending === 'plan-review' ? 'hover.status.planReview' : 'hover.status.waitingAnswer',
        }
        return [pendingStatus, ...(subagents ? [subagents] : []), ...(completion ? [completion] : [])]
      }
      if (runningDirectly) {
        return [
          { state: 'ongoing', labelKey: 'hover.status.running' },
          ...(subagents ? [subagents] : []),
          ...(completion ? [completion] : []),
        ]
      }
      if (subagents) return [subagents, ...(completion ? [completion] : [])]
      if (completion) return [completion]
      return [{ state: 'idle', labelKey: 'hover.status.idle' }]
    }

    /**
     * Pure selector over the three native Client snapshots. Inputs are only read.
     * Ordering is attention-first (waiting → working → failed/unread → unread),
     * then in optional mode recently updated idle sessions. Subagent, side and
     * archived sessions stay out.
     */
    function deriveFocusItems({
      sessions,
      statuses,
      workspaces,
      includeRecent = false,
      recentHours = DEFAULT_FOCUS_PREFS.recentHours,
      now = Date.now(),
    }) {
      if (!sessions || !sessions.byId) return []
      const ids = Array.isArray(sessions.ids) ? sessions.ids : Object.keys(sessions.byId)
      const archived = new Set(workspaces?.archivedSessionIds ?? [])
      const workspaceBySession = new Map()
      for (const workspace of workspaces?.items ?? []) {
        for (const sessionId of workspace?.sessionIds ?? []) {
          if (!workspaceBySession.has(sessionId)) workspaceBySession.set(sessionId, workspace)
        }
      }
      const recentWindowHours = normalizeFocusPrefs({ includeRecent, recentHours }).recentHours
      const recentCutoff = now - recentWindowHours * 60 * 60 * 1000

      const items = []
      for (const id of ids) {
        const summary = sessions.byId[id]
        if (!summary || summary.id !== id) continue
        if (summary.blank === true || archived.has(id)) continue
        if (summary.origin === 'subagent' || summary.origin === 'side') continue

        const status = statuses?.get?.(id)
        const pendingKind = status?.pendingInteraction?.kind
        const pending = PENDING_KINDS.has(pendingKind) ? pendingKind : undefined
        const runningDirectly = status?.running === undefined
          ? summary.running === true
          : status.running === true
        const runningSubagents = countRunningSubagents(sessions, statuses, id)
        const unread = status?.completionUnread === true
        const failed = unread && status.completionFailed === true
        let stateInfo = null
        if (pending !== undefined) {
          stateInfo = {
            bucket: 'waiting', state: 'warning', rank: 0,
            statusKey: pending === 'approval'
              ? 'status.waitingApproval'
              : pending === 'plan-review' ? 'status.waitingPlanReview' : 'status.waitingAnswer',
          }
        } else if (runningDirectly || runningSubagents > 0) {
          stateInfo = {
            bucket: 'working', state: 'ongoing', rank: 1,
            statusKey: runningDirectly ? 'status.working' : 'status.subagents',
          }
        } else if (unread) {
          stateInfo = failed
            ? { bucket: 'unread', state: 'error', rank: 2, statusKey: 'status.failedUnread' }
            : { bucket: 'unread', state: 'done', rank: 3, statusKey: 'status.unread' }
        }
        const updatedAt = Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0
        if (stateInfo === null && includeRecent === true && updatedAt >= recentCutoff) {
          stateInfo = {
            bucket: 'recent', state: 'recent', rank: 4, statusKey: 'status.recent',
          }
        }
        if (stateInfo === null) continue

        const workspace = workspaceBySession.get(id)
        const rawTitle = typeof summary.title === 'string' ? summary.title.trim() : ''
        const visibleTitle = typeof summary.displayTitle === 'string' && summary.displayTitle.trim() !== ''
          ? summary.displayTitle
          : rawTitle || id
        items.push({
          id,
          title: visibleTitle,
          menuTitle: rawTitle || visibleTitle,
          workspaceTitle: typeof workspace?.title === 'string' && workspace.title.trim() !== ''
            ? workspace.title
            : null,
          cwd: typeof summary.cwd === 'string' && summary.cwd.trim() !== '' ? summary.cwd : null,
          updatedAt,
          nativeStatuses: nativeHoverStatuses({ pending, runningDirectly, runningSubagents, unread, failed }),
          ...stateInfo,
        })
      }
      items.sort((left, right) => (
        left.rank - right.rank
        || right.updatedAt - left.updatedAt
        || left.id.localeCompare(right.id)
      ))
      return items
    }

    function summarizeFocus(items) {
      const counts = { waiting: 0, working: 0, unread: 0, recent: 0 }
      for (const item of items) counts[item.bucket] += 1
      return counts
    }

    function summaryText(counts, t) {
      const parts = []
      if (counts.waiting > 0) parts.push(t('summary.waiting', { n: counts.waiting }))
      if (counts.working > 0) parts.push(t('summary.working', { n: counts.working }))
      if (counts.unread > 0) parts.push(t('summary.unread', { n: counts.unread }))
      if (counts.recent > 0) parts.push(t('summary.recent', { n: counts.recent }))
      return parts.length > 0 ? parts.join(' · ') : t('summary.clear')
    }

    // The native Session HoverCard uses this bucketing (relative-time.ts) and
    // the words are supplied by the locale. Keeping both lets Focus show the
    // same "now / 5min / 2h / 1d" style without importing a Harness UI package.
    function relativeTime(at, now) {
      const MIN = 60000
      const HOUR = 3600000
      const DAY = 86400000
      const diff = Math.max(0, now - at)
      if (diff < MIN) return { unit: 'now', n: 0 }
      if (diff < HOUR) return { unit: 'minutes', n: Math.floor(diff / MIN) }
      if (diff < DAY) return { unit: 'hours', n: Math.floor(diff / HOUR) }
      if (diff < 30 * DAY) return { unit: 'days', n: Math.floor(diff / DAY) }
      if (diff < 365 * DAY) return { unit: 'months', n: Math.floor(diff / (30 * DAY)) }
      return { unit: 'years', n: Math.floor(diff / (365 * DAY)) }
    }

    function formatHoverTime(at, now, t) {
      const relative = relativeTime(at, now)
      if (relative.unit === 'now') return t('hover.now')
      return t('hover.ago', { t: t(`hover.${relative.unit}`, { n: relative.n }) })
    }

    function normalizeFocusPrefs(value) {
      const raw = value !== null && typeof value === 'object' ? value : {}
      let hours = Number(raw.recentHours)
      if (!Number.isFinite(hours)) hours = DEFAULT_FOCUS_PREFS.recentHours
      hours = Math.min(MAX_RECENT_HOURS, Math.max(MIN_RECENT_HOURS, Math.round(hours)))
      return { includeRecent: raw.includeRecent === true, recentHours: hours }
    }

    function readFocusPrefs(storage) {
      try {
        const api = storage ?? window.localStorage
        const raw = api.getItem(SETTINGS_KEY)
        return normalizeFocusPrefs(raw === null || raw === undefined ? null : JSON.parse(raw))
      } catch {
        return normalizeFocusPrefs(null)
      }
    }

    function writeFocusPrefs(value, storage) {
      try {
        const api = storage ?? window.localStorage
        api.setItem(SETTINGS_KEY, JSON.stringify(normalizeFocusPrefs(value)))
        return true
      } catch {
        return false
      }
    }

    let focusPrefs = readFocusPrefs()
    const prefListeners = new Set()

    function getFocusPrefs() {
      return focusPrefs
    }

    function subscribeFocusPrefs(listener) {
      prefListeners.add(listener)
      return () => { prefListeners.delete(listener) }
    }

    function updateFocusPrefs(patch) {
      const next = normalizeFocusPrefs(Object.assign({}, focusPrefs, patch))
      if (next.includeRecent === focusPrefs.includeRecent && next.recentHours === focusPrefs.recentHours) {
        return focusPrefs
      }
      focusPrefs = next
      writeFocusPrefs(focusPrefs)
      for (const listener of [...prefListeners]) {
        try { listener() } catch { /* One settings subscriber must not break the store. */ }
      }
      return focusPrefs
    }

    function useFocusPrefs() {
      const [, setVersion] = React.useState(0)
      React.useEffect(() => subscribeFocusPrefs(() => setVersion(version => version + 1)), [])
      return focusPrefs
    }

    function readCollapsed() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === '1'
      } catch {
        return false
      }
    }

    function writeCollapsed(collapsed) {
      try {
        window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0')
      } catch {
        // A blocked storage area loses only the preference, never the live panel.
      }
    }

    function measureFrame() {
      if (typeof document === 'undefined' || typeof window === 'undefined') return null
      const scrollport = document.querySelector('[data-sidebar-scrollport]')
      if (scrollport === null) return null
      const rect = scrollport.getBoundingClientRect()
      if (!(rect.width >= 240) || !(rect.height > 0)) return null
      const header = scrollport.querySelector('[data-sidebar-workspace-header]')
      if (header === null) return null
      // Placement is now real flex flow (portal host), so geometry only feeds
      // the low-space compact fallback. Scrolling rows no longer re-renders JS.
      const top = header.getBoundingClientRect().bottom
      const bottom = Math.min(rect.bottom, window.innerHeight)
      // Use the whole sidebar column for the size budget. Its height is stable
      // while navigation/panels above Workspaces expand, collapse or scroll
      // away; scrollport/header-relative heights would change with them.
      const sidebar = scrollport.parentElement?.parentElement
      const measuredSidebarHeight = sidebar?.getBoundingClientRect?.().height
      const sidebarHeight = Number.isFinite(measuredSidebarHeight) && measuredSidebarHeight > 0
        ? Math.floor(measuredSidebarHeight)
        : Math.floor(window.innerHeight)
      return {
        availableHeight: Math.max(0, Math.floor(bottom - top)),
        sidebarHeight,
      }
    }

    // Keep the expanded card near one third of the WHOLE sidebar height.
    // The small floor preserves the Focus header when the window is extremely short.
    const CARD_MAX_RATIO = 1 / 3
    const CARD_CHROME_HEIGHT = 46
    function focusCardHeightLimit(sidebarHeight) {
      const usable = Number.isFinite(sidebarHeight) ? Math.max(0, sidebarHeight) : 0
      return Math.max(CARD_CHROME_HEIGHT, Math.floor(usable * CARD_MAX_RATIO))
    }

    function focusWheelAction(body, event) {
      if (event.ctrlKey || event.deltaY === 0) return 'pass'
      if (event.deltaY > 0) {
        // Downward stays owned by the card even at its bottom: never start the
        // workspace tree from a downward wheel inside the task list.
        return body.scrollTop + body.clientHeight < body.scrollHeight - 0.5 ? 'scroll' : 'hold'
      }
      // Upward is handed back to DSH once the card's own list is at its top,
      // so the sidebar can continue up to its navigation/top.
      return body.scrollTop > 0.5 ? 'scroll' : 'pass'
    }

    function sameFrame(left, right) {
      if (left === right) return true
      return left !== null && right !== null
        && left.availableHeight === right.availableHeight
        && left.sidebarHeight === right.sidebarHeight
    }

    function useFocusFrame() {
      const [frame, setFrame] = React.useState(null)
      React.useLayoutEffect(() => {
        let disposed = false
        let observedPort = null
        let observer = null
        const update = () => {
          if (disposed) return
          const next = measureFrame()
          setFrame(previous => sameFrame(previous, next) ? previous : next)

          if (typeof ResizeObserver === 'function') {
            const port = document.querySelector('[data-sidebar-scrollport]')
            if (port !== observedPort) {
              observer?.disconnect()
              observedPort = port
              if (observer !== null && port !== null) observer.observe(port)
            }
          }
        }
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(update)
        }
        update()
        window.addEventListener('resize', update)
        const timer = window.setInterval(update, 400)
        return () => {
          disposed = true
          window.clearInterval(timer)
          window.removeEventListener('resize', update)
          observer?.disconnect()
        }
      }, [])
      return frame
    }

    function useWorkspaceFocusHost() {
      const [host, setHost] = React.useState(null)
      React.useLayoutEffect(() => {
        let disposed = false
        let attached = false
        let scheduled = false
        const node = document.createElement('div')
        node.className = 'dsh-focus-host'
        node.setAttribute('data-dsh-focus-host', '')

        const sync = () => {
          scheduled = false
          if (disposed) return
          const scrollport = document.querySelector('[data-sidebar-scrollport]')
          if (scrollport === null) {
            if (node.parentElement !== null) node.remove()
            return
          }
          if (scrollport.getBoundingClientRect().width < 240) {
            if (node.parentElement !== null) node.remove()
            return
          }
          const header = scrollport.querySelector('[data-sidebar-workspace-header]')
          const parent = header?.parentElement
          const listArea = parent?.querySelector(':scope > [data-sidebar-list-area]')
          if (header === null || parent === undefined || listArea === null || listArea === undefined) {
            if (node.parentElement !== null) node.remove()
            return
          }
          if (node.parentElement !== parent || node.nextElementSibling !== listArea) {
            parent.insertBefore(node, listArea)
          }
          if (!attached) {
            attached = true
            setHost(node)
          }
        }
        const schedule = () => {
          if (disposed || scheduled) return
          scheduled = true
          window.setTimeout(sync, 0)
        }

        const observer = new MutationObserver(schedule)
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-sidebar-scrollport'],
        })
        window.addEventListener('resize', schedule)
        const timer = window.setInterval(schedule, 300)
        sync()
        return () => {
          disposed = true
          window.clearInterval(timer)
          window.removeEventListener('resize', schedule)
          observer.disconnect()
          node.remove()
        }
      }, [])
      return host
    }

    const LOADER_PERIOD_MS = 1500
    function loaderPhaseDelay(timelineMs) {
      return `${-(timelineMs % LOADER_PERIOD_MS)}ms`
    }

    // Independent copy of DSH StateDot's OngoingLoader DOM, sizes, palette and
    // three compositor-driven animations. The same frame-aligned negative delay
    // keeps all visible Focus loaders in phase with DSH's own ongoing loaders.
    function OngoingLoaderGlyph({ edge = 14 }) {
      const rootRef = React.useRef(null)
      React.useLayoutEffect(() => {
        const element = rootRef.current
        if (element === null) return undefined
        const write = (timelineMs) => {
          element.style.setProperty('--dsh-focus-loader-phase', loaderPhaseDelay(timelineMs))
        }
        write(performance.now())
        let frame = window.requestAnimationFrame((now) => {
          frame = 0
          write(now)
        })
        return () => {
          if (frame !== 0) window.cancelAnimationFrame(frame)
        }
      }, [])
      return h('span', {
        ref: rootRef,
        className: 'dsh-focus-loader',
        'data-state': 'ongoing',
        'aria-hidden': 'true',
        style: {
          width: edge,
          height: edge,
          '--dsh-focus-loader-stroke': `${edge / 12}px`,
          '--dsh-focus-loader-inset': `${edge / 16}px`,
        },
      },
      h('span', { className: 'dsh-focus-loader-track' }),
      h('span', { className: 'dsh-focus-loader-rotor' },
        h('span', { className: 'dsh-focus-loader-clip', 'data-side': 'left' },
          h('span', { className: 'dsh-focus-loader-arc' })),
        h('span', { className: 'dsh-focus-loader-clip', 'data-side': 'right' },
          h('span', { className: 'dsh-focus-loader-arc' }))))
    }

    function StateMark({ state }) {
      return h('span', { className: 'dsh-focus-mark', 'aria-hidden': 'true' },
        typeof NativeStateDot === 'function'
          ? h(NativeStateDot, { state: state === 'recent' ? 'idle' : state })
          : state === 'ongoing'
            ? h(OngoingLoaderGlyph)
            : h('span', { className: 'dsh-focus-dot', 'data-state': state }))
    }

    function HoverStateMark({ state }) {
      if (typeof NativeStateDot === 'function') {
        return h(NativeStateDot, { state: state === 'recent' ? 'idle' : state })
      }
      return state === 'ongoing'
        ? h(OngoingLoaderGlyph)
        : h('span', { className: 'dsh-focus-hover-dot', 'data-state': state, 'aria-hidden': 'true' })
    }

    function useRowHoverCard(enabled) {
      const [hoveredId, setHoveredId] = React.useState(null)
      const [copied, setCopied] = React.useState(false)
      const activeIdRef = React.useRef(null)
      const warmRef = React.useRef(false)
      const showTimer = React.useRef(null)
      const hideTimer = React.useRef(null)
      const copyTimer = React.useRef(null)

      const clearShow = () => {
        if (showTimer.current !== null) {
          window.clearTimeout(showTimer.current)
          showTimer.current = null
        }
      }
      const cancelHide = () => {
        if (hideTimer.current !== null) {
          window.clearTimeout(hideTimer.current)
          hideTimer.current = null
        }
      }
      const close = () => {
        clearShow()
        cancelHide()
        if (copyTimer.current !== null) {
          window.clearTimeout(copyTimer.current)
          copyTimer.current = null
        }
        activeIdRef.current = null
        warmRef.current = false
        setHoveredId(null)
        setCopied(false)
      }
      const armClose = () => {
        cancelHide()
        hideTimer.current = window.setTimeout(() => {
          hideTimer.current = null
          activeIdRef.current = null
          warmRef.current = false
          setHoveredId(null)
          setCopied(false)
        }, 200)
      }
      const show = (id) => {
        cancelHide()
        clearShow()
        if (activeIdRef.current !== id && copyTimer.current !== null) {
          window.clearTimeout(copyTimer.current)
          copyTimer.current = null
        }
        activeIdRef.current = id
        warmRef.current = true
        setCopied(false)
        setHoveredId(id)
      }

      React.useEffect(() => {
        if (!enabled) close()
      }, [enabled])
      React.useEffect(() => () => {
        if (showTimer.current !== null) window.clearTimeout(showTimer.current)
        if (hideTimer.current !== null) window.clearTimeout(hideTimer.current)
        if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
      }, [])

      const copy = (text) => {
        if (copied || !text || typeof navigator === 'undefined'
          || navigator.clipboard === undefined || typeof navigator.clipboard.writeText !== 'function') return
        try {
          Promise.resolve(navigator.clipboard.writeText(text)).then(() => {
            if (activeIdRef.current === null) return
            setCopied(true)
            copyTimer.current = window.setTimeout(() => {
              copyTimer.current = null
              setCopied(false)
            }, 1000)
          }).catch(() => {})
        } catch { /* Clipboard refusal leaves the card readable. */ }
      }

      return {
        hoveredId,
        copied,
        anchorName: (id) => `--dsh-focus-row-${String(id).replace(/[^a-zA-Z0-9_-]/g, '')}`,
        rowProps: (item) => ({
          onPointerEnter: (event) => {
            if (event.pointerType === 'touch') return
            if (event.pointerType === 'mouse' && typeof window.matchMedia === 'function'
              && !window.matchMedia('(any-hover: hover)').matches) return
            cancelHide()
            clearShow()
            if (warmRef.current) {
              show(item.id)
            } else {
              showTimer.current = window.setTimeout(() => {
                showTimer.current = null
                show(item.id)
              }, 800)
            }
          },
          onPointerLeave: () => {
            clearShow()
            if (activeIdRef.current === item.id) armClose()
          },
          onPointerDownCapture: () => { close() },
        }),
        cardProps: (item) => ({
          onClick: () => { copy(item.title) },
          onKeyDown: (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            copy(item.title)
          },
          onPointerEnter: () => { cancelHide() },
          onPointerLeave: () => { armClose() },
        }),
        close,
      }
    }

    function FocusOverlay(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const statuses = props.useSessionStatus(snapshot => snapshot)
      const sessions = props.useSessions(snapshot => snapshot)
      const workspaces = props.useWorkspaces(snapshot => snapshot)
      // The hook must be called unconditionally. If a profile lacks the menu
      // plugin, the rows keep their normal click behavior without a menu.
      const useMenu = typeof props.useContextMenu === 'function' ? props.useContextMenu : null
      const menuBindings = useMenu === null ? null : useMenu()
      const [collapsed, setCollapsed] = React.useState(readCollapsed)
      const [openError, setOpenError] = React.useState(false)
      const prefs = useFocusPrefs()
      const [now, setNow] = React.useState(() => Date.now())
      const frame = useFocusFrame()
      const host = useWorkspaceFocusHost()
      const bodyRef = React.useRef(null)

      React.useEffect(() => {
        const timer = window.setInterval(() => { setNow(Date.now()) }, 60000)
        return () => { window.clearInterval(timer) }
      }, [])
      const items = React.useMemo(
        () => deriveFocusItems({
          sessions,
          statuses,
          workspaces,
          includeRecent: prefs.includeRecent,
          recentHours: prefs.recentHours,
          now,
        }),
        [sessions, statuses, workspaces, prefs.includeRecent, prefs.recentHours, now],
      )
      const counts = summarizeFocus(items)
      const cardMaxHeight = frame === null ? 0 : focusCardHeightLimit(frame.sidebarHeight)
      const bodyBudget = frame === null ? 0 : Math.max(0, cardMaxHeight - CARD_CHROME_HEIGHT)
      const autoCompact = !collapsed && bodyBudget < 24
      const bodyVisible = !collapsed && !autoCompact
      React.useEffect(() => {
        const body = bodyRef.current
        if (body === null) return undefined
        // DSH's sidebar scroll hand-off listens for wheel events on the outer
        // viewport and redirects them to the workspace tree. Downward wheels
        // always belong to Focus: let the browser scroll the inner list while
        // it can move, and hold (preventDefault) at its bottom so the tree
        // never starts from a downward gesture inside the card. Upward wheels
        // stay inner while scrollTop > 0; at the top they bubble to DSH and
        // scroll the sidebar toward its own top. Ctrl+wheel zoom and zero
        // delta pass untouched. overscroll-behavior:contain stops native
        // remainder chaining at the bottom boundary.
        const keepWheelInCard = (event) => {
          const action = focusWheelAction(event.currentTarget, event)
          if (action === 'pass') return
          event.stopPropagation()
          if (action === 'hold') event.preventDefault()
        }
        body.addEventListener('wheel', keepWheelInCard, { passive: false })
        return () => { body.removeEventListener('wheel', keepWheelInCard) }
      }, [bodyVisible])
      const hover = useRowHoverCard(bodyVisible)
      React.useEffect(() => {
        if (hover.hoveredId !== null && !items.some(item => item.id === hover.hoveredId)) hover.close()
      }, [items, hover.hoveredId])
      if (frame === null || host === null) return null

      const summary = summaryText(counts, t)
      const toggle = () => {
        hover.close()
        setCollapsed(previous => {
          const next = !previous
          writeCollapsed(next)
          return next
        })
      }
      const open = (item) => {
        try {
          hover.close()
          const result = props.openSession(item.id)
          if (result && typeof result.then === 'function') {
            result.catch(() => { setOpenError(true) })
          }
          setOpenError(false)
        } catch {
          setOpenError(true)
        }
      }

      const makeRow = (item) => {
        let triggerProps = {}
        if (menuBindings && typeof menuBindings.getTriggerProps === 'function') {
          triggerProps = menuBindings.getTriggerProps({
            kind: 'session',
            value: { sessionId: item.id, displayTitle: item.menuTitle },
          })
        }
        const statusLabel = t(item.statusKey)
        const meta = item.workspaceTitle === null
          ? `${statusLabel} · ${t('workspace.ungrouped')}`
          : `${statusLabel} · ${item.workspaceTitle}`
        return h('button', Object.assign({
          key: item.id,
          type: 'button',
          className: 'dsh-focus-row',
          'data-focus-session': item.id,
          style: { anchorName: hover.anchorName(item.id) },
          onClick: () => { open(item) },
        }, hover.rowProps(item), triggerProps),
        h(StateMark, { key: 'mark', state: item.state }),
        h('span', { key: 'main', className: 'dsh-focus-main' },
          h('span', { className: 'dsh-focus-title' }, item.title),
          h('span', { className: 'dsh-focus-meta' }, meta)))
      }
      const attentionItems = items.filter(item => item.bucket !== 'recent')
      const recentItems = items.filter(item => item.bucket === 'recent')
      const rows = attentionItems.map(makeRow)
      if (recentItems.length > 0) {
        rows.push(h('div', { key: 'recent-heading', className: 'dsh-focus-recent-heading' },
          t('section.recent', { hours: prefs.recentHours })))
        rows.push(...recentItems.map(makeRow))
      }
      const body = bodyVisible
        ? h('div', {
          className: 'dsh-focus-body',
          ref: bodyRef,
          style: { maxHeight: bodyBudget },
        },
        rows.length > 0
          ? rows
          : h('div', { className: 'dsh-focus-empty' },
            prefs.includeRecent ? t('empty.recent', { hours: prefs.recentHours }) : t('empty')),
        openError ? h('div', { className: 'dsh-focus-empty dsh-focus-alert', role: 'alert' }, t('errors.open')) : null)
        : null

      const hoveredItem = bodyVisible && hover.hoveredId !== null
        ? items.find(item => item.id === hover.hoveredId)
        : null
      const hoverCard = hoveredItem === null ? null : h('div', Object.assign({
        key: 'hovercard',
        className: 'dsh-focus-hovercard',
        style: { positionAnchor: hover.anchorName(hoveredItem.id) },
        role: 'button',
        tabIndex: 0,
        'data-copyable': 'true',
        'aria-label': t('hover.copyAria', { title: hoveredItem.title }),
      }, hover.cardProps(hoveredItem)),
      hover.copied
        ? h('span', { className: 'dsh-focus-hover-copied', 'aria-hidden': 'true' }, t('hover.copied'))
        : h('div', { className: 'dsh-focus-hover-content' },
          h('div', { className: 'dsh-focus-hover-title' }, hoveredItem.title),
          hoveredItem.cwd === null
            ? null
            : h('div', { className: 'dsh-focus-hover-path' }, hoveredItem.cwd),
          h('div', { className: 'dsh-focus-hover-time' }, formatHoverTime(hoveredItem.updatedAt, now, t)),
          ...hoveredItem.nativeStatuses.map((status, index) => h('div', {
            key: `${status.labelKey}-${index}`,
            className: 'dsh-focus-hover-status',
          },
          h(HoverStateMark, { key: 'dot', state: status.state }),
          h('span', { key: 'label' }, t(status.labelKey, status.labelParams))))))

      const panel = h(React.Fragment, null,
        h('style', { key: 'style' }, css),
        h('section', {
          key: 'panel',
          className: 'dsh-focus-root dsh-focus-card',
          style: { maxHeight: cardMaxHeight },
          'data-dsh-focus': '',
          'aria-label': t('aria.label', { summary }),
        },
        h('button', {
          type: 'button',
          className: 'dsh-focus-header',
          'aria-expanded': bodyVisible,
          title: autoCompact ? t('action.spaceCompact') : collapsed ? t('action.expand') : t('action.collapse'),
          onClick: toggle,
        },
        h('span', { className: 'dsh-focus-glyph' }, h(IconFocus, { size: 16 })),
        h('span', { className: 'dsh-focus-name' }, 'Focus'),
        h('span', { className: 'dsh-focus-count', 'data-empty': items.length === 0 }, String(items.length)),
        h('span', { className: 'dsh-focus-summary' }, summary),
        h(IconChevron, { size: 14 })),
        body))
      return h(React.Fragment, null,
        ReactDOM.createPortal(panel, host, 'dsh-focus-panel'),
        hoverCard === null ? null : ReactDOM.createPortal(hoverCard, document.body, 'dsh-focus-hovercard'))
    }

    const DOCUMENTATION_HEADINGS = Object.freeze({
      zh: '中文说明',
      en: 'English documentation',
    })

    function findDocumentationHeading(root, language) {
      const title = DOCUMENTATION_HEADINGS[language]
      if (title === undefined || root === null || root === undefined) return null
      const detail = root.querySelector('[data-plugin-detail="dsh-focus-panel"] [data-detail-document]')
      if (detail === null || detail === undefined) return null
      for (const heading of detail.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
        if (heading.textContent.trim() === title) return heading
      }
      return null
    }

    function jumpToDocumentation(language) {
      if (typeof document === 'undefined') return false
      const heading = findDocumentationHeading(document, language)
      if (heading === null || typeof heading.scrollIntoView !== 'function') return false
      heading.scrollIntoView({ block: 'start', behavior: 'auto' })
      return true
    }

    function SettingsRow(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const prefs = useFocusPrefs()
      const [hoursDraft, setHoursDraft] = React.useState(() => String(getFocusPrefs().recentHours))
      React.useEffect(() => { setHoursDraft(String(prefs.recentHours)) }, [prefs.recentHours])
      if ((props.view ?? 'page') === 'summary') {
        return h('span', {
          className: 'dsh-focus-settings-summary',
        }, prefs.includeRecent
          ? t('settings.summaryOn', { hours: prefs.recentHours })
          : t('settings.summaryOff'))
      }

      const toggleRecent = () => {
        updateFocusPrefs({ includeRecent: !prefs.includeRecent })
      }
      const changeHours = (event) => {
        const raw = event.target.value
        setHoursDraft(raw)
        const value = Number(raw)
        if (raw.trim() !== '' && Number.isInteger(value)
          && value >= MIN_RECENT_HOURS && value <= MAX_RECENT_HOURS) {
          updateFocusPrefs({ recentHours: value })
        }
      }
      const commitHours = () => {
        let value = Number(hoursDraft)
        if (!Number.isFinite(value)) value = getFocusPrefs().recentHours
        value = Math.min(MAX_RECENT_HOURS, Math.max(MIN_RECENT_HOURS, Math.round(value)))
        updateFocusPrefs({ recentHours: value })
        setHoursDraft(String(value))
      }

      const switchRow = h('div', { className: 'dsh-focus-settings-row' },
        h('div', { className: 'dsh-focus-settings-label' },
          h('div', { className: 'dsh-focus-settings-name' }, t('settings.includeRecent')),
          h('div', { className: 'dsh-focus-settings-hint' }, t('settings.includeRecentHint'))),
        h('button', {
          type: 'button',
          role: 'switch',
          className: 'dsh-focus-switch',
          'aria-checked': prefs.includeRecent,
          'aria-label': t('settings.includeRecent'),
          'data-on': prefs.includeRecent ? 'true' : 'false',
          onClick: toggleRecent,
        }, h('span', { className: 'dsh-focus-knob' })))

      const hoursRow = h('div', { className: 'dsh-focus-settings-row' },
        h('label', { className: 'dsh-focus-settings-label', htmlFor: 'dsh-focus-hours-input' },
          h('span', { className: 'dsh-focus-settings-name' }, t('settings.recentHours')),
          h('span', { className: 'dsh-focus-settings-hint' }, t('settings.recentHoursHint'))),
        h('span', { className: 'dsh-focus-hours' },
          h('input', {
            id: 'dsh-focus-hours-input',
            className: 'dsh-focus-hours-input',
            type: 'number',
            min: MIN_RECENT_HOURS,
            max: MAX_RECENT_HOURS,
            step: 1,
            inputMode: 'numeric',
            value: hoursDraft,
            disabled: !prefs.includeRecent,
            'aria-label': t('settings.recentHours'),
            onChange: changeHours,
            onBlur: commitHours,
            onKeyDown: (event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            },
          }),
          h('span', { 'aria-hidden': 'true' }, t('settings.recentHoursUnit'))))

      const docsRow = h('div', { className: 'dsh-focus-settings-row' },
        h('div', { className: 'dsh-focus-settings-label' },
          h('div', { className: 'dsh-focus-settings-name' }, t('settings.docs')),
          h('div', { className: 'dsh-focus-settings-hint' }, t('settings.docsHint'))),
        h('div', { className: 'dsh-focus-docs-actions', role: 'group', 'aria-label': t('settings.docs') },
          h('button', {
            type: 'button',
            className: 'dsh-focus-docs-button',
            'aria-label': t('settings.docsZhAria'),
            onClick: () => { jumpToDocumentation('zh') },
          }, t('settings.docsZh')),
          h('button', {
            type: 'button',
            className: 'dsh-focus-docs-button',
            'aria-label': t('settings.docsEnAria'),
            onClick: () => { jumpToDocumentation('en') },
          }, t('settings.docsEn'))))

      return h(React.Fragment, null,
        h('style', { key: 'style' }, settingsCss),
        h('div', { key: 'settings', className: 'dsh-focus-settings' },
          h('div', { className: 'dsh-focus-settings-head' },
            h('div', { className: 'dsh-focus-settings-title' }, t('settings.title')),
            h('div', { className: 'dsh-focus-settings-desc' }, t('settings.desc'))),
          switchRow,
          hoursRow,
          docsRow))
    }

    // Read session status only through the slot's standard useSessionStatus
    // prop. Do not inject the associated sessionStatus service key here:
    // DSH 0.3.0-rc.4/rc.5 name it "uiSession.sessionStatus", while 0.4 names
    // it "uiSession:sessionStatus". Omitting that unused dependency keeps the
    // same client compatible with both service-key generations.
    const inject = ['slots', 'locale', 'uiWorkspace', 'uiSession', 'sessions']

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'dsh-focus: dictionaries')
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'dsh-focus-panel',
        order: 15,
        locale: NS,
        inject: () => ({
          t: ctx.locale.bind(NS),
          openSession: (sessionId) => { ctx.uiWorkspace.openSession(sessionId) },
        }),
      }, FocusOverlay))
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: 'dsh-focus-panel',
        id: 'dsh-focus-panel-bundle-config',
        order: 0,
        locale: NS,
        inject: () => ({ t: ctx.locale.bind(NS) }),
      }, SettingsRow))
    }

    return {
      inject,
      apply,
      __test: {
        deriveFocusItems,
        summarizeFocus,
        summaryText,
        relativeTime,
        formatHoverTime,
        nativeHoverStatuses,
        DOCUMENTATION_HEADINGS,
        LOADER_PERIOD_MS,
        loaderPhaseDelay,
        OngoingLoaderGlyph,
        getNativeStateDot: () => NativeStateDot,
        findDocumentationHeading,
        jumpToDocumentation,
        readCollapsed,
        writeCollapsed,
        measureFrame,
        focusCardHeightLimit,
        focusWheelAction,
        CARD_MAX_RATIO,
        CARD_CHROME_HEIGHT,
        normalizeFocusPrefs,
        readFocusPrefs,
        writeFocusPrefs,
        getFocusPrefs,
        updateFocusPrefs,
        subscribeFocusPrefs,
        dictionaries: { zh: ZH, en: EN },
        STORAGE_KEY,
        SETTINGS_KEY,
        DEFAULT_FOCUS_PREFS,
      },
    }
  },
})
