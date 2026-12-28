/* Offline checks for Focus. No Harness, browser or network is started here. */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const root = path.resolve(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
let moduleDefinition
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(definition) { moduleDefinition = definition },
    },
  },
}
vm.runInNewContext(source, sandbox, { filename: path.join(root, 'client.js') })
assert.equal(moduleDefinition.id, 'dsh-focus-panel')
const moduleApi = moduleDefinition.factory((name) => {
  if (name === 'react') return { createElement() { return null } }
  if (name === 'react-dom') return { createPortal(node, target, key) { return { portal: node, target, key } } }
  throw new Error(`unexpected runtime import: ${name}`)
})
const {
  deriveFocusItems, summarizeFocus, summaryText, readCollapsed, writeCollapsed, measureFrame,
  normalizeFocusPrefs, readFocusPrefs, writeFocusPrefs, getFocusPrefs, updateFocusPrefs,
  subscribeFocusPrefs, dictionaries, SETTINGS_KEY, DEFAULT_FOCUS_PREFS,
  relativeTime, formatHoverTime, nativeHoverStatuses,
  findDocumentationHeading, DOCUMENTATION_HEADINGS,
  focusCardHeightLimit, CARD_MAX_RATIO, CARD_CHROME_HEIGHT,
  focusWheelAction,
  LOADER_PERIOD_MS, loaderPhaseDelay, OngoingLoaderGlyph,
  getNativeStateDot,
} = moduleApi.__test

const base = (id, extra = {}) => ({
  id,
  title: `Title ${id}`,
  displayTitle: `Display ${id}`,
  running: false,
  blank: false,
  updatedAt: 100,
  retainedBy: {},
  ...extra,
})
const status = (id, extra = {}) => [id, {
  running: false,
  pendingInteraction: undefined,
  completionUnread: false,
  completionFailed: false,
  ...extra,
}]

const rows = [
  base('p-question', { updatedAt: 200 }),
  base('p-approval', { updatedAt: 100 }),
  base('p-other', { updatedAt: 999 }),
  base('work-a', { updatedAt: 500 }),
  base('work-plus-unread', { updatedAt: 480 }),
  base('work-parent', { updatedAt: 450 }),
  base('work-child', { updatedAt: 950, origin: 'subagent', running: true }),
  base('calm-parent', { updatedAt: 900 }),
  base('calm-child', { origin: 'subagent' }),
  base('no-status-running', { updatedAt: 420, running: true }),
  base('work-with-stale-summary', { updatedAt: 800, running: true }),
  base('rewind', { updatedAt: 350, origin: 'rewind' }),
  base('stray', { updatedAt: 300 }),
  base('unread-error', { updatedAt: 400 }),
  base('unread-ok', { updatedAt: 300 }),
  base('archived', { updatedAt: 1000 }),
  base('blank', { updatedAt: 1100, blank: true }),
  base('side', { updatedAt: 1200, origin: 'side' }),
  base('idle', { updatedAt: 1300 }),
]
const sessions = {
  ids: rows.map(row => row.id),
  byId: Object.fromEntries(rows.map(row => [row.id, row])),
  phase: 'ready',
  projectionsBySession: {
    'work-parent': { values: { subagentCatalog: [{ id: 'work-child' }] } },
    'calm-parent': { values: { subagentCatalog: [{ id: 'calm-child' }] } },
  },
}
const statuses = new Map([
  status('p-question', { pendingInteraction: { kind: 'question' } }),
  status('p-approval', { pendingInteraction: { kind: 'approval' }, completionUnread: true }),
  status('p-other', { pendingInteraction: { kind: 'not-a-row-status' } }),
  status('work-a', { running: true }),
  status('work-plus-unread', { running: true, completionUnread: true, completionFailed: true }),
  status('work-parent'),
  status('work-child', { running: true }),
  status('calm-parent'),
  status('calm-child'),
  status('work-with-stale-summary', { running: false }),
  status('rewind', { running: true }),
  status('stray', { running: true }),
  status('unread-error', { completionUnread: true, completionFailed: true }),
  status('unread-ok', { completionUnread: true }),
  status('archived', { running: true }),
  status('blank', { running: true }),
  status('side', { running: true }),
  status('idle'),
])
const workspaces = {
  items: [
    { workspaceId: 'w1', title: 'Workspace One', sessionIds: ['work-a', 'p-approval', 'work-plus-unread', 'unread-error', 'work-with-stale-summary', 'archived', 'blank'] },
    { workspaceId: 'w2', title: 'Workspace Two', sessionIds: ['work-parent', 'work-child', 'unread-ok', 'p-question', 'rewind', 'side', 'calm-parent'] },
  ],
  archivedSessionIds: ['archived'],
  pinnedSessionIds: [],
  state: 'idle',
  phase: 'ready',
  error: null,
}

const sessionsBefore = JSON.stringify(sessions)
const workspacesBefore = JSON.stringify(workspaces)
const statusesBefore = [...statuses].map(([id, value]) => [id, { ...value }])
const items = deriveFocusItems({ sessions, statuses, workspaces })

assert.deepEqual(Array.from(items, item => item.id), [
  'p-question',
  'p-approval',
  'work-a',
  'work-plus-unread',
  'work-parent',
  'no-status-running',
  'rewind',
  'stray',
  'unread-error',
  'unread-ok',
])
assert.deepEqual(JSON.parse(JSON.stringify(summarizeFocus(items))), { waiting: 2, working: 6, unread: 2, recent: 0 })
assert.deepEqual(
  JSON.parse(JSON.stringify(items
    .filter(item => ['p-question', 'p-approval', 'work-parent', 'unread-error', 'unread-ok', 'stray', 'work-plus-unread'].includes(item.id))
    .map(item => [item.id, item.state, item.statusKey, item.workspaceTitle]))),
  [
    ['p-question', 'warning', 'status.waitingAnswer', 'Workspace Two'],
    ['p-approval', 'warning', 'status.waitingApproval', 'Workspace One'],
    ['work-plus-unread', 'ongoing', 'status.working', 'Workspace One'],
    ['work-parent', 'ongoing', 'status.subagents', 'Workspace Two'],
    ['stray', 'ongoing', 'status.working', null],
    ['unread-error', 'error', 'status.failedUnread', 'Workspace One'],
    ['unread-ok', 'done', 'status.unread', 'Workspace Two'],
  ],
)
for (const excluded of ['p-other', 'work-child', 'calm-parent', 'work-with-stale-summary', 'archived', 'blank', 'side', 'idle']) {
  assert.equal(items.some(item => item.id === excluded), false, `${excluded} must stay out of Focus`)
}
assert.equal(JSON.stringify(sessions), sessionsBefore, 'session snapshot must not be mutated')
assert.equal(JSON.stringify(workspaces), workspacesBefore, 'workspace snapshot must not be mutated')
assert.deepEqual([...statuses].map(([id, value]) => [id, { ...value }]), statusesBefore, 'status snapshot must not be mutated')
assert.equal(deriveFocusItems({ sessions: { ids: [], byId: {} }, statuses: new Map(), workspaces: { items: [] } }).length, 0)
assert.equal(deriveFocusItems({ sessions: undefined, statuses: new Map(), workspaces: undefined }).length, 0)
assert.equal(items.find(item => item.id === 'p-approval').bucket, 'waiting', 'pending interaction outranks unread')
assert.equal(items.find(item => item.id === 'work-plus-unread').bucket, 'working', 'running outranks unread')
const statusSummary = id => JSON.parse(JSON.stringify(items.find(item => item.id === id).nativeStatuses))
assert.deepEqual(statusSummary('p-question'), [{ state: 'warning', labelKey: 'hover.status.waitingAnswer' }])
assert.deepEqual(statusSummary('p-approval'), [
  { state: 'warning', labelKey: 'hover.status.waitingApproval' },
  { state: 'done', labelKey: 'hover.status.unread' },
])
assert.deepEqual(statusSummary('work-plus-unread'), [
  { state: 'ongoing', labelKey: 'hover.status.running' },
  { state: 'error', labelKey: 'hover.status.failed' },
])
assert.deepEqual(statusSummary('work-parent'), [
  { state: 'ongoing', labelKey: 'hover.status.subagentsOne', labelParams: { n: 1 } },
])
assert.deepEqual(statusSummary('unread-error'), [{ state: 'error', labelKey: 'hover.status.failed' }])
assert.deepEqual(statusSummary('unread-ok'), [{ state: 'done', labelKey: 'hover.status.unread' }])
assert.deepEqual(
  JSON.parse(JSON.stringify(nativeHoverStatuses({
    pending: undefined, runningDirectly: true, runningSubagents: 2, unread: false, failed: false,
  }))),
  [
    { state: 'ongoing', labelKey: 'hover.status.running' },
    { state: 'ongoing', labelKey: 'hover.status.subagentsOther', labelParams: { n: 2 } },
  ],
)

const fakeTranslate = (key, params) => `${key}(${params ? params.n : ''})`
assert.equal(summaryText({ waiting: 1, working: 2, unread: 3 }, fakeTranslate),
  'summary.waiting(1) · summary.working(2) · summary.unread(3)')
assert.equal(summaryText({ waiting: 1, working: 2, unread: 3, recent: 4 }, fakeTranslate),
  'summary.waiting(1) · summary.working(2) · summary.unread(3) · summary.recent(4)')
assert.equal(summaryText({ waiting: 0, working: 0, unread: 0 }, fakeTranslate), 'summary.clear()')

const hoverNow = 2_000_000_000_000
const HOVER_HOUR = 60 * 60 * 1000
assert.deepEqual(JSON.parse(JSON.stringify(relativeTime(hoverNow - 30 * 1000, hoverNow))), { unit: 'now', n: 0 })
assert.deepEqual(JSON.parse(JSON.stringify(relativeTime(hoverNow - 5 * 60 * 1000, hoverNow))), { unit: 'minutes', n: 5 })
assert.deepEqual(JSON.parse(JSON.stringify(relativeTime(hoverNow - 3 * HOVER_HOUR, hoverNow))), { unit: 'hours', n: 3 })
assert.deepEqual(JSON.parse(JSON.stringify(relativeTime(hoverNow - 2 * 24 * HOVER_HOUR, hoverNow))), { unit: 'days', n: 2 })
assert.deepEqual(JSON.parse(JSON.stringify(relativeTime(hoverNow - 65 * 24 * HOVER_HOUR, hoverNow))), { unit: 'months', n: 2 })
assert.deepEqual(JSON.parse(JSON.stringify(relativeTime(hoverNow - 400 * 24 * HOVER_HOUR, hoverNow))), { unit: 'years', n: 1 })
const hoverT = (key, params) => params?.t ? `${key}[${params.t}]` : params?.n !== undefined ? `${key}(${params.n})` : key
assert.equal(formatHoverTime(hoverNow - 30 * 1000, hoverNow, hoverT), 'hover.now')
assert.equal(formatHoverTime(hoverNow - 5 * 60 * 1000, hoverNow, hoverT), 'hover.ago[hover.minutes(5)]')

// Optional recent tasks: attention items retain priority; recent idle tasks are
// appended by updatedAt and never duplicate an attention item.
const HOUR = 60 * 60 * 1000
const recentNow = 2_000_000_000_000
const recentRows = [
  base('recent-new', { updatedAt: recentNow - 30 * 60 * 1000 }),
  base('recent-2h', { updatedAt: recentNow - 2 * HOUR }),
  base('recent-oldest', { updatedAt: recentNow - 24 * HOUR }),
  base('recent-too-old', { updatedAt: recentNow - 24 * HOUR - 1 }),
  base('unread-recent', { updatedAt: recentNow - 2 * HOUR }),
  base('running-recent', { updatedAt: recentNow - 3 * HOUR }),
  base('recent-archived', { updatedAt: recentNow - HOUR }),
  base('recent-blank', { updatedAt: recentNow - HOUR, blank: true }),
  base('recent-sub', { updatedAt: recentNow - HOUR, origin: 'subagent' }),
  base('recent-side', { updatedAt: recentNow - HOUR, origin: 'side' }),
]
const recentIds = recentRows.map(row => row.id)
const recentSessions = {
  ids: recentIds,
  byId: Object.fromEntries(recentRows.map(row => [row.id, row])),
  phase: 'ready',
  projectionsBySession: {},
}
const recentStatuses = new Map([
  status('unread-recent', { completionUnread: true }),
  status('running-recent', { running: true }),
])
const recentWorkspaces = {
  items: [{ workspaceId: 'recent-ws', title: 'Recent Workspace', sessionIds: recentIds }],
  archivedSessionIds: ['recent-archived'],
  pinnedSessionIds: [],
  state: 'idle',
  phase: 'ready',
  error: null,
}
const attentionOnly = deriveFocusItems({
  sessions: recentSessions, statuses: recentStatuses, workspaces: recentWorkspaces, now: recentNow,
})
assert.deepEqual(Array.from(attentionOnly, item => item.id), ['running-recent', 'unread-recent'])
const withRecent = deriveFocusItems({
  sessions: recentSessions, statuses: recentStatuses, workspaces: recentWorkspaces,
  includeRecent: true, recentHours: 24, now: recentNow,
})
assert.deepEqual(Array.from(withRecent, item => item.id), [
  'running-recent', 'unread-recent', 'recent-new', 'recent-2h', 'recent-oldest',
])
assert.deepEqual(JSON.parse(JSON.stringify(summarizeFocus(withRecent))),
  { waiting: 0, working: 1, unread: 1, recent: 3 })
for (const id of ['recent-new', 'recent-2h', 'recent-oldest']) {
  const item = withRecent.find(candidate => candidate.id === id)
  assert.equal(item.bucket, 'recent')
  assert.equal(item.state, 'recent')
  assert.equal(item.statusKey, 'status.recent')
}
assert.equal(withRecent.some(item => item.id === 'running-recent' && item.bucket === 'recent'), false,
  'running attention item must not also appear as recent')
assert.deepEqual(JSON.parse(JSON.stringify(withRecent.find(item => item.id === 'recent-new').nativeStatuses)),
  [{ state: 'idle', labelKey: 'hover.status.idle' }])
assert.equal(withRecent.some(item => ['recent-too-old', 'recent-archived', 'recent-blank', 'recent-sub', 'recent-side'].includes(item.id)), false)
const oneHour = deriveFocusItems({
  sessions: recentSessions, statuses: recentStatuses, workspaces: recentWorkspaces,
  includeRecent: true, recentHours: 1, now: recentNow,
})
assert.deepEqual(Array.from(oneHour, item => item.id), ['running-recent', 'unread-recent', 'recent-new'])
assert.equal(JSON.stringify(recentSessions).includes(recentNow - 30 * 60 * 1000), true, 'recent fixture remains intact')
assert.equal(recentSessions.ids.includes('recent-new'), true)

// Preference normalization, local persistence and live subscription.
assert.deepEqual(JSON.parse(JSON.stringify(DEFAULT_FOCUS_PREFS)), { includeRecent: false, recentHours: 24 })
assert.deepEqual(JSON.parse(JSON.stringify(normalizeFocusPrefs(null))), { includeRecent: false, recentHours: 24 })
assert.deepEqual(JSON.parse(JSON.stringify(normalizeFocusPrefs({ includeRecent: true, recentHours: 0 }))), { includeRecent: true, recentHours: 1 })
assert.deepEqual(JSON.parse(JSON.stringify(normalizeFocusPrefs({ recentHours: 9999 }))), { includeRecent: false, recentHours: 720 })
assert.deepEqual(JSON.parse(JSON.stringify(normalizeFocusPrefs({ recentHours: 'not-a-number' }))), { includeRecent: false, recentHours: 24 })
const { zh, en } = dictionaries
assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), 'both locale dictionaries must have the same keys')
for (const key of [
  'settings.includeRecent', 'settings.recentHours', 'settings.summaryOn', 'settings.summaryOff',
  'settings.docs', 'settings.docsHint', 'settings.docsZh', 'settings.docsEn', 'settings.docsZhAria', 'settings.docsEnAria',
  'section.recent', 'status.recent', 'summary.recent', 'action.spaceCompact',
]) {
  assert.equal(typeof zh[key], 'string')
  assert.equal(typeof en[key], 'string')
}
// DSH's built-in locale ids are zh and en; its language contract makes every
// additional language fall back along its declared chain to English. Register
// both baseline dictionaries exactly once, so zh uses the Chinese UI and every
// other active language uses the English UI via the host's fallback resolver.
const localeRegistrations = []
const slotRegistrations = []
moduleApi.apply({
  effect(fn) { return fn() },
  locale: {
    register(ns, dicts) {
      localeRegistrations.push({ ns, dicts })
      return () => {}
    },
    bind() { return (key) => key },
  },
  slots: {
    inject(name, callback) { callback(); return () => {} },
    register(options) { slotRegistrations.push(options); return () => {} },
  },
})
assert.equal(localeRegistrations.length, 1, 'Focus must register one locale dictionary set')
assert.equal(localeRegistrations[0].ns, 'dsh-focus')
assert.deepEqual(Object.keys(localeRegistrations[0].dicts), ['zh', 'en'])
assert.equal(localeRegistrations[0].dicts.zh['settings.title'], 'Focus 设置')
assert.equal(localeRegistrations[0].dicts.en['settings.title'], 'Focus settings')
assert.equal(localeRegistrations[0].dicts.zh, zh)
assert.equal(localeRegistrations[0].dicts.en, en)
assert.equal(slotRegistrations.length, 2)
assert.equal(slotRegistrations[0].id, 'dsh-focus-panel')
assert.equal(slotRegistrations[1].key, 'dsh-focus-panel')
assert.equal(slotRegistrations[1].id, 'dsh-focus-panel-bundle-config')

// Documentation switching: DSH intentionally drops relative and fragment-only
// links from its README renderer. Both languages are therefore embedded in the
// same README, and our real buttons find the unique rendered heading by text.
let scrolledTo = null
const zhHeading = { textContent: '中文说明', scrollIntoView(options) { scrolledTo = { language: 'zh', options } } }
const enHeading = { textContent: ' English documentation ', scrollIntoView(options) { scrolledTo = { language: 'en', options } } }
let queriedDetail = null
const fakeDocumentationRoot = {
  querySelector(selector) {
    queriedDetail = selector
    return { querySelectorAll(selector2) { return selector2 === 'h1, h2, h3, h4, h5, h6' ? [zhHeading, enHeading] : [] } }
  },
}
assert.deepEqual(JSON.parse(JSON.stringify(DOCUMENTATION_HEADINGS)), { zh: '中文说明', en: 'English documentation' })
assert.equal(findDocumentationHeading(fakeDocumentationRoot, 'zh'), zhHeading)
assert.equal(findDocumentationHeading(fakeDocumentationRoot, 'en'), enHeading)
assert.equal(findDocumentationHeading(fakeDocumentationRoot, 'other'), null)
assert.equal(findDocumentationHeading(null, 'en'), null)
assert.equal(queriedDetail, '[data-plugin-detail="dsh-focus-panel"] [data-detail-document]')
sandbox.document = fakeDocumentationRoot
assert.equal(moduleApi.__test.jumpToDocumentation('en'), true)
assert.deepEqual(JSON.parse(JSON.stringify(scrolledTo)), { language: 'en', options: { block: 'start', behavior: 'auto' } })
assert.equal(moduleApi.__test.jumpToDocumentation('missing'), false)
delete sandbox.document

const kv = new Map()
let storageThrows = false
sandbox.window.localStorage = {
  getItem(key) {
    if (storageThrows) throw new Error('blocked')
    return kv.has(key) ? kv.get(key) : null
  },
  setItem(key, value) {
    if (storageThrows) throw new Error('blocked')
    kv.set(key, String(value))
  },
}
assert.equal(readCollapsed(), false)
writeCollapsed(true)
assert.equal(readCollapsed(), true)
writeCollapsed(false)
assert.equal(readCollapsed(), false)
storageThrows = true
assert.equal(readCollapsed(), false)
assert.doesNotThrow(() => writeCollapsed(true))
storageThrows = false
assert.deepEqual(JSON.parse(JSON.stringify(getFocusPrefs())), { includeRecent: false, recentHours: 24 })
let prefEvents = 0
const unsubscribePrefs = subscribeFocusPrefs(() => { prefEvents += 1 })
assert.deepEqual(JSON.parse(JSON.stringify(updateFocusPrefs({ includeRecent: true }))), { includeRecent: true, recentHours: 24 })
assert.equal(prefEvents, 1)
assert.equal(JSON.parse(kv.get(SETTINGS_KEY)).includeRecent, true)
updateFocusPrefs({ includeRecent: true })
assert.equal(prefEvents, 1, 'a no-op update must not notify or rewrite')
updateFocusPrefs({ recentHours: 48 })
assert.equal(prefEvents, 2)
assert.equal(getFocusPrefs().recentHours, 48)
assert.equal(readFocusPrefs().recentHours, 48)
assert.equal(writeFocusPrefs({ includeRecent: false, recentHours: 9999 }), true)
assert.equal(JSON.parse(kv.get(SETTINGS_KEY)).recentHours, 720)
assert.equal(readFocusPrefs().includeRecent, false)
updateFocusPrefs({ recentHours: 0 })
assert.equal(getFocusPrefs().recentHours, 1)
assert.equal(prefEvents, 3)
unsubscribePrefs()
updateFocusPrefs({ recentHours: 12 })
assert.equal(prefEvents, 3, 'unsubscribe stops preference notifications')
storageThrows = true
assert.equal(readFocusPrefs().includeRecent, false)
assert.equal(readFocusPrefs().recentHours, 24)
assert.equal(writeFocusPrefs({ includeRecent: true, recentHours: 5 }), false)
updateFocusPrefs({ recentHours: 6 })
assert.equal(getFocusPrefs().recentHours, 6, 'an unavailable storage area still keeps the live preference in memory')
storageThrows = false

// Geometry measurement: keep the header-relative room for diagnostics, but use
// the WHOLE sidebar column height for Focus's maximum card height.
const workspaceHeader = { getBoundingClientRect: () => ({ bottom: 310 }) }
const port = {
  getBoundingClientRect: () => ({ left: 0, top: 200, width: 460, height: 500, bottom: 700 }),
  querySelector: (selector) => selector === '[data-sidebar-workspace-header]' ? workspaceHeader : null,
}
sandbox.window.innerWidth = 1000
sandbox.window.innerHeight = 800
sandbox.document = { querySelector: () => port }
assert.deepEqual(JSON.parse(JSON.stringify(measureFrame())), { availableHeight: 390, sidebarHeight: 800 })
workspaceHeader.getBoundingClientRect = () => ({ bottom: 150 })
assert.deepEqual(JSON.parse(JSON.stringify(measureFrame())), { availableHeight: 550, sidebarHeight: 800 })
workspaceHeader.getBoundingClientRect = () => ({ bottom: 310 })
// Limited height still reports room for the compact fallback instead of hiding.
sandbox.window.innerHeight = 330
assert.deepEqual(JSON.parse(JSON.stringify(measureFrame())), { availableHeight: 20, sidebarHeight: 330 })
sandbox.window.innerHeight = 800
// The real DOM exposes the scrollArea as the sidebar root's grandchild. Header
// movement or top-panel expansion changes availableHeight but must not change
// the sidebar-wide one-third size basis.
const stableSidebarHeight = 960
port.parentElement = { parentElement: { getBoundingClientRect: () => ({ height: stableSidebarHeight }) } }
assert.deepEqual(JSON.parse(JSON.stringify(measureFrame())), { availableHeight: 390, sidebarHeight: 960 })
workspaceHeader.getBoundingClientRect = () => ({ bottom: 100 })
assert.deepEqual(JSON.parse(JSON.stringify(measureFrame())), { availableHeight: 600, sidebarHeight: 960 })
workspaceHeader.getBoundingClientRect = () => ({ bottom: 310 })
delete port.parentElement
port.querySelector = () => null
assert.equal(measureFrame(), null)
port.getBoundingClientRect = () => ({ left: 0, top: 200, width: 56, height: 500, bottom: 700 })
assert.equal(measureFrame(), null)
sandbox.document = { querySelector: () => null }
assert.equal(measureFrame(), null)

// Card height budget: about one third of the whole left sidebar, while a tiny
// window keeps at least a usable Focus header.
assert.equal(CARD_MAX_RATIO, 1 / 3)
assert.equal(CARD_CHROME_HEIGHT, 46)
assert.equal(focusCardHeightLimit(900), 300)
assert.equal(focusCardHeightLimit(1328), 442)
assert.equal(focusCardHeightLimit(600), 200)
assert.equal(focusCardHeightLimit(390), 130)
assert.equal(focusCardHeightLimit(120), 46, 'the small floor preserves the Focus header')
assert.equal(focusCardHeightLimit(0), 46)
assert.equal(focusCardHeightLimit(-10), 46)
assert.equal(focusCardHeightLimit(NaN), 46)

// Wheel ownership is deliberately asymmetric:
// - downward is always owned by the card; at bottom hold it instead of
//   starting the workspace tree;
// - upward is inner while scrollTop > 0, then passes to DSH at the top so the
//   sidebar can scroll back to its navigation/top.
const wheelBody = (scrollTop, clientHeight = 100, scrollHeight = 300) => ({ scrollTop, clientHeight, scrollHeight })
assert.equal(focusWheelAction(wheelBody(0), { deltaY: 10, ctrlKey: false }), 'scroll')
assert.equal(focusWheelAction(wheelBody(100), { deltaY: 10, ctrlKey: false }), 'scroll')
assert.equal(focusWheelAction(wheelBody(200), { deltaY: 10, ctrlKey: false }), 'hold', 'at bottom, absorb more downward wheel instead of scrolling the tree')
assert.equal(focusWheelAction(wheelBody(10), { deltaY: 10, ctrlKey: false }), 'scroll', 'a short remaining inner distance is still downward-owned')
assert.equal(focusWheelAction(wheelBody(200), { deltaY: -10, ctrlKey: false }), 'scroll')
assert.equal(focusWheelAction(wheelBody(100), { deltaY: -10, ctrlKey: false }), 'scroll')
assert.equal(focusWheelAction(wheelBody(0), { deltaY: -10, ctrlKey: false }), 'pass', 'at top, upward wheel goes to DSH to scroll the sidebar toward its top')
assert.equal(focusWheelAction(wheelBody(0, 100, 100), { deltaY: 10, ctrlKey: false }), 'hold', 'short non-overflow list still absorbs downward wheel')
assert.equal(focusWheelAction(wheelBody(0, 100, 100), { deltaY: -10, ctrlKey: false }), 'pass', 'short non-overflow list passes upward wheel to the sidebar')
assert.equal(focusWheelAction(wheelBody(50), { deltaY: 10, ctrlKey: true }), 'pass', 'preserve Ctrl+wheel zoom')
assert.equal(focusWheelAction(wheelBody(50), { deltaY: 0, ctrlKey: false }), 'pass', 'horizontal wheels stay native')

// Ongoing loader matches DSH StateDot/OngoingLoader: one shared 1.5s period and
// a negative phase taken modulo that period so all visible loaders align.
assert.equal(LOADER_PERIOD_MS, 1500)
assert.equal(typeof OngoingLoaderGlyph, 'function')
assert.equal(getNativeStateDot(), null, 'the offline stub has no native UI primitives; fallback path remains usable')
const fakeNativeStateDot = function FakeStateDot() {}
let nativeDefinition
const nativeSandbox = { window: { __ModuleLoader__: { load(definition) { nativeDefinition = definition } } } }
vm.runInNewContext(source, nativeSandbox, { filename: path.join(root, 'client.js') })
const nativeApi = nativeDefinition.factory((name) => {
  if (name === 'react') return { createElement() { return null } }
  if (name === 'react-dom') return { createPortal(node, target, key) { return { portal: node, target, key } } }
  if (name === '@deepseek-ai/dsh-client-ui-primitives/client') return { StateDot: fakeNativeStateDot }
  throw new Error(`unexpected runtime import: ${name}`)
})
assert.equal(nativeApi.__test.getNativeStateDot(), fakeNativeStateDot, 'the exported native StateDot is selected when available')
assert.equal(loaderPhaseDelay(0), '0ms')
assert.equal(loaderPhaseDelay(1), '-1ms')
assert.equal(loaderPhaseDelay(1499), '-1499ms')
assert.equal(loaderPhaseDelay(1500), '0ms')
assert.equal(loaderPhaseDelay(1501), '-1ms')
assert.ok(source.includes("'--dsh-focus-loader-stroke': `${edge / 12}px`"), 'loader stroke uses native edge/12 proportion')
assert.ok(source.includes("'--dsh-focus-loader-inset': `${edge / 16}px`"), 'loader inset uses native edge/16 proportion')
assert.match(source, /function OngoingLoaderGlyph\(\{ edge = 14 \}\)/, 'ongoing loader uses native default 14px edge')
for (const className of [
  'dsh-focus-loader-track', 'dsh-focus-loader-rotor', 'dsh-focus-loader-clip',
  'dsh-focus-loader-arc', 'dsh-focus-loader-phase',
]) assert.ok(source.includes(className), `native loader structure missing ${className}`)
assert.ok(source.includes("className: 'dsh-focus-loader-clip', 'data-side': 'left'"), 'loader has native left half-ring clip')
assert.ok(source.includes("className: 'dsh-focus-loader-clip', 'data-side': 'right'"), 'loader has native right half-ring clip')
assert.match(source, /function StateMark[\s\S]*?h\(OngoingLoaderGlyph\)/, 'task-row running state retains the native-loader fallback')
assert.match(source, /function HoverStateMark[\s\S]*?h\(OngoingLoaderGlyph\)/, 'hover-card running state retains the same native-loader fallback')
assert.match(source, /const primitives = require\('@deepseek-ai\/dsh-client-ui-primitives\/client'\)/, 'runtime prefers the actual native UI primitive export')
assert.match(source, /typeof primitives\.StateDot === 'function'/, 'native StateDot export is shape-checked')
assert.match(source, /h\(NativeStateDot, \{ state: state === 'recent' \? 'idle' : state \}\)/, 'native StateDot is the primary renderer for Focus rows and hover statuses')
assert.match(source, /catch \{\s*\/\/ DSH's UI primitives are an internal/, 'native import failure falls back instead of breaking the plugin')
assert.match(source, /\.dsh-focus-mark \{[\s\S]*?width: 16px;[\s\S]*?height: 20px;/, 'Focus leading state slot matches the native 16x20 slot')
assert.match(source, /\.dsh-focus-row \{[\s\S]*?gap: 6px;/, 'Focus row label gap matches native sidebar label gap')
assert.match(source, /\.dsh-focus-dot \{[\s\S]*?width: 10px;[\s\S]*?height: 10px;/, 'row state dots use the native 10px outer size')
assert.match(source, /\.dsh-focus-dot::after \{[\s\S]*?inset: 20%;[\s\S]*?corner-shape: round;[\s\S]*?background: currentColor;/, 'row dots paint the native 6px solid core')

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
assert.equal(manifest.name, moduleDefinition.id)
assert.equal(manifest.name, 'dsh-focus-panel')
assert.equal(manifest.version, '0.2.8')
assert.equal(manifest.private, true, 'npm publishing stays opt-in until explicitly prepared')
assert.equal(manifest.license, 'SEE LICENSE IN LICENSE')
assert.equal(manifest.repository.url, 'git+https://github.com/Luyao-s/dsh-focus-panel.git')
assert.equal(manifest.homepage, 'https://github.com/Luyao-s/dsh-focus-panel#readme')
assert.equal(manifest.bugs.url, 'https://github.com/Luyao-s/dsh-focus-panel/issues')
assert.equal(manifest.engines.dsh, '^0.3.0-rc.4 || ^0.4.0-rc.1')
assert.deepEqual(Array.from(moduleApi.inject), ['slots', 'locale', 'uiWorkspace', 'uiSession', 'sessions'], 'client injects no associated service key whose name differs between DSH 0.3 and 0.4')
assert.equal(moduleApi.inject.includes('uiSession.sessionStatus'), false, 'removed legacy dotted service key')
assert.equal(moduleApi.inject.includes('uiSession:sessionStatus'), false, 'did not replace it with a 0.4-only key that would break older hosts')
assert.equal(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-session-status'), true, 'package-level load dependency still loads the status provider on both generations')
assert.equal(manifest.dsh.client.immediately, true)
assert.match(source, /\.dsh-focus-card \{[\s\S]*?background: var\(--dsw-specific-sidebar-fill\);/, 'card uses the sidebar surface token')
assert.match(source, /\.dsh-focus-card \{[\s\S]*?border: 0\.5px solid var\(--dsw-alias-border-l3\);[\s\S]*?border-radius: var\(--dsw-radius-md\);/, 'card outline follows the native New Session frame')
const cardRule = source.match(/\.dsh-focus-card \{[\s\S]*?\n      \}/)?.[0] ?? ''
assert.ok(cardRule.length > 0)
assert.doesNotMatch(cardRule, /box-shadow:/, 'card has a solid outline rather than a shadow')
assert.match(source, /\.dsh-focus-title \{[\s\S]*?font-size: 14px;[\s\S]*?line-height: 20px;/, 'title uses the native workspace row type size')
assert.match(source, /\.dsh-focus-body \{[\s\S]*?overflow-y: auto;[\s\S]*?overscroll-behavior: contain;[\s\S]*?padding: 4px;/, 'the card body contains its own vertical overscroll')
assert.match(source, /body\.addEventListener\('wheel', keepWheelInCard, \{ passive: false \}\)/, 'Focus uses a non-passive native listener so it can explicitly hold at the bottom')
assert.match(source, /const action = focusWheelAction\(event\.currentTarget, event\)[\s\S]*?if \(action === 'pass'\) return[\s\S]*?event\.stopPropagation\(\)[\s\S]*?if \(action === 'hold'\) event\.preventDefault\(\)/, 'inner scroll stops propagation; bottom hold also prevents native default scrolling')
assert.match(source, /return body\.scrollTop > 0\.5 \? 'scroll' : 'pass'/, 'upward scroll passes to DSH only at the inner top')
assert.match(source, /body\.removeEventListener\('wheel', keepWheelInCard\)/, 'the wheel boundary is cleaned up when the body unmounts or collapses')
assert.match(source, /className: 'dsh-focus-body',[\s\S]*?ref: bodyRef,/, 'the wheel boundary attaches to the actual Focus scroller')
assert.match(source, /const ReactDOM = require\('react-dom'\)/, 'the in-flow host uses the host-provided ReactDOM portal')
assert.match(source, /\.dsh-focus-host \{[\s\S]*?flex: none;[\s\S]*?margin: 0 8px 4px;/, 'Focus host is a real flex child directly below the workspace header')
assert.match(source, /parent\.insertBefore\(node, listArea\)/, 'the host is inserted before the native task scroller')
assert.match(source, /ReactDOM\.createPortal\(panel, host/, 'Focus renders into the inserted host through a portal')
assert.match(source, /ReactDOM\.createPortal\(hoverCard, document\.body/, 'the hover card portals to body like the native HoverCard')
assert.doesNotMatch(source, /dsh-focus-reserve/, 'the old CSS-height reservation hack is removed')
assert.doesNotMatch(source, /addEventListener\('scroll'/, 'fast scrolling no longer re-renders Focus through a JS scroll listener')
assert.match(source, /ctx\.slots\.inject\('plugins\.bundle\.config'/, 'settings live in the bundle detail slot')
assert.equal(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-primitives'), true, 'manifest records the native primitives package dependency')
assert.match(source, /key: 'dsh-focus-panel'/, 'bundle config is keyed by this bundle package')
assert.match(source, /\[data-plugin-detail='dsh-focus-panel'\] \[data-plugin-config\] \{ order: -1; \}/, 'Focus-only detail ordering shows settings before its README without removing the README')
assert.doesNotMatch(source, /settings\.general\.item/, 'Focus settings must not remain in General settings')
assert.match(source, /role: 'switch'/, 'the setting is exposed as a switch')
assert.match(source, /className: 'dsh-focus-docs-actions'/, 'settings render real documentation-switch buttons')
assert.match(source, /onClick: \(\) => \{ jumpToDocumentation\('zh'\) \}/, 'Chinese docs button scrolls to the Chinese heading')
assert.match(source, /onClick: \(\) => \{ jumpToDocumentation\('en'\) \}/, 'English docs button scrolls to the English heading')
assert.match(source, /heading\.scrollIntoView\(\{ block: 'start', behavior: 'auto' \}\)/, 'documentation navigation works inside the current plugin-details DOM')
assert.match(source, /const cardMaxHeight = frame === null \? 0 : focusCardHeightLimit\(frame\.sidebarHeight\)/, 'the expanded card is limited to about one third of the whole sidebar height')
assert.match(source, /const measuredSidebarHeight = sidebar\?\.getBoundingClientRect\?\.\(\).height/, 'the cap is measured from the stable sidebar column, not the workspace list area')
assert.match(source, /sidebarHeight,/, 'the measured whole-sidebar height is part of the frame state')
assert.doesNotMatch(source, /const bodyCap =/, 'the old includeRecent-dependent cap no longer overrides the one-third limit')
assert.match(source, /style: \{ maxHeight: cardMaxHeight \}/, 'the card root uses the one-third maximum height')
assert.match(source, /const bodyBudget = frame === null \? 0 : Math\.max\(0, cardMaxHeight - CARD_CHROME_HEIGHT\)/, 'the body budget is derived from the new card cap')
assert.match(source, /autoCompact = !collapsed && bodyBudget < 24/, 'tight vertical space falls back to a header-only card')
assert.match(source, /\.dsh-focus-hovercard \{[\s\S]*?width: 244px;[\s\S]*?padding: 12px 16px;[\s\S]*?background: var\(--dsw-alias-hovercard-bg\);/, 'Focus hover card copies the native compact card geometry and surface')
assert.match(source, /\.dsh-focus-hover-title \{[\s\S]*?color: var\(--dsw-alias-hovercard-label-primary\);[\s\S]*?font-size: 14px;[\s\S]*?line-height: 20px;/, 'Focus hover card uses native title typography')
assert.match(source, /\.dsh-focus-hover-status \{[\s\S]*?color: var\(--dsw-alias-hovercard-label-tertiary\);/, 'Focus hover card uses native status text color')
const loaderCss = source.slice(source.indexOf('      .dsh-focus-loader {'), source.indexOf('      .dsh-focus-main {'))
assert.match(loaderCss, /\.dsh-focus-loader \{[\s\S]*?color: var\(--dsw-alias-label-tertiary\);/, 'native ongoing loader uses the tertiary palette')
assert.match(loaderCss, /\.dsh-focus-loader-track \{[\s\S]*?inset: var\(--dsh-focus-loader-inset\);[\s\S]*?opacity: 0\.25;/, 'native static track is inset and 25% opaque')
assert.match(loaderCss, /\.dsh-focus-loader-rotor \{[\s\S]*?inset: 0;[\s\S]*?animation: dsh-focus-loader-rotate 1\.5s linear infinite;[\s\S]*?animation-delay: var\(--dsh-focus-loader-phase, 0ms\);[\s\S]*?will-change: transform;/, 'native rotor spins linearly every 1.5s on the aligned phase')
assert.match(loaderCss, /\.dsh-focus-loader-clip \{[\s\S]*?width: 50%;[\s\S]*?height: 100%;[\s\S]*?overflow: hidden;/, 'native loader masks two halves of the ring')
assert.match(loaderCss, /\.dsh-focus-loader-clip\[data-side='left'\] \.dsh-focus-loader-arc \{[\s\S]*?border-color: currentColor transparent transparent currentColor;[\s\S]*?transform: rotate\(81deg\);[\s\S]*?animation: dsh-focus-loader-breathe-left 1\.5s ease-in-out infinite;[\s\S]*?animation-delay: var\(--dsh-focus-loader-phase, 0ms\);/, 'left arc matches native resting angle, border sides, breathing curve and phase')
assert.match(loaderCss, /\.dsh-focus-loader-clip\[data-side='right'\] \.dsh-focus-loader-arc \{[\s\S]*?border-color: currentColor currentColor transparent transparent;[\s\S]*?transform: rotate\(-81deg\);[\s\S]*?animation: dsh-focus-loader-breathe-right 1\.5s ease-in-out infinite;[\s\S]*?animation-delay: var\(--dsh-focus-loader-phase, 0ms\);/, 'right arc matches native resting angle, border sides, breathing curve and phase')
assert.match(loaderCss, /@keyframes dsh-focus-loader-rotate \{\s*to \{ transform: rotate\(360deg\); \}/, 'native rotor keyframe')
assert.match(loaderCss, /@keyframes dsh-focus-loader-breathe-left \{[\s\S]*?0%, 100% \{ transform: rotate\(99deg\); \}[\s\S]*?50% \{ transform: rotate\(62\.5deg\); \}/, 'native left breathing keyframe')
assert.match(loaderCss, /@keyframes dsh-focus-loader-breathe-right \{[\s\S]*?0%, 100% \{ transform: rotate\(-99deg\); \}[\s\S]*?50% \{ transform: rotate\(-62\.5deg\); \}/, 'native right breathing keyframe')
assert.match(loaderCss, /@media \(forced-colors: active\) \{[\s\S]*?CanvasText transparent transparent CanvasText[\s\S]*?CanvasText CanvasText transparent transparent/, 'forced-colors borders follow the native palette')
assert.match(source, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.dsh-focus-loader-rotor,[\s\S]*?\.dsh-focus-loader-clip \.dsh-focus-loader-arc \{[\s\S]*?animation: none;[\s\S]*?will-change: auto;/, 'reduced motion stops the native animations')
assert.doesNotMatch(source, /dsh-focus-spinner|dsh-focus-hover-spinner|border-top-color:|@keyframes dsh-focus-spin /, 'old simplified border spinner is fully removed')
assert.doesNotMatch(source, /title: item\.title/, 'native-style hover card replaces the browser title tooltip')
for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'assets/icon-180.png', 'README.md', 'LICENSE', 'CHANGELOG.md', 'SECURITY.md', 'CONTRIBUTING.md', 'THIRD_PARTY_NOTICES.md', 'docs/preview.svg', 'docs/preview.en.svg', 'docs/social-preview.png', 'docs/demo.gif', 'docs/demo.mp4', 'docs/demo-poster.png', '.github/ISSUE_TEMPLATE/bug-report.yml', '.github/ISSUE_TEMPLATE/feature-request.yml', '.github/ISSUE_TEMPLATE/config.yml']) {
  assert.equal(fs.existsSync(path.join(root, file)), true, `${file} must exist`)
}
const iconPng = fs.readFileSync(path.join(root, 'assets/icon-180.png'))
assert.equal(iconPng.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'storefront icon is a real PNG raster')
assert.equal(iconPng.readUInt32BE(16), 180, 'storefront icon width matches the directory example')
assert.equal(iconPng.readUInt32BE(20), 180, 'storefront icon is square')
assert.equal(iconPng[25], 6, 'storefront icon uses RGBA transparency for rounded corners')
assert.ok(iconPng.length < 500000, 'storefront icon stays lightweight for directory cards')
const socialPng = fs.readFileSync(path.join(root, 'docs/social-preview.png'))
assert.equal(socialPng.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'social preview is a real PNG raster')
assert.equal(socialPng.readUInt32BE(16), 1280)
assert.equal(socialPng.readUInt32BE(20), 640)
assert.ok(socialPng.length < 1000000, 'social preview is below the recommended 1 MB limit')
assert.equal(manifest.files.includes('assets/*.png'), true)
assert.equal(manifest.files.includes('docs/*.png'), true)
assert.equal(manifest.files.includes('docs/*.gif'), true)
assert.equal(manifest.files.includes('docs/*.mp4'), true)
const demoGif = fs.readFileSync(path.join(root, 'docs/demo.gif'))
assert.match(demoGif.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/, 'demo GIF has a GIF87a/GIF89a header')
assert.equal(demoGif.readUInt16LE(6), 1280, 'demo GIF width matches the clean 720p frame')
assert.equal(demoGif.readUInt16LE(8), 720, 'demo GIF height matches the clean 720p frame')
assert.ok(demoGif.length < 2000000, 'demo GIF stays lightweight for README embedding')
const demoMp4 = fs.readFileSync(path.join(root, 'docs/demo.mp4'))
assert.equal(demoMp4.subarray(4, 8).toString('ascii'), 'ftyp', 'demo video has an ISO BMFF MP4 header')
assert.ok(demoMp4.length > 500000, 'demo video contains the full rendered animation')
const demoPoster = fs.readFileSync(path.join(root, 'docs/demo-poster.png'))
assert.equal(demoPoster.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'demo poster is a real PNG')
assert.equal(demoPoster.readUInt32BE(16), 1920)
assert.equal(demoPoster.readUInt32BE(20), 1080)
const bugTemplate = fs.readFileSync(path.join(root, '.github/ISSUE_TEMPLATE/bug-report.yml'), 'utf8')
assert.match(bugTemplate, /DSH Desktop version/)
assert.match(bugTemplate, /remove credentials or private task data/i)
assert.match(bugTemplate, /required: true/)
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8')
assert.match(readme, /0\.3\.0-rc\.4.*0\.3\.0-rc\.5.*0\.4\.0-rc\.1/, 'README lists all three tested DSH Desktop versions')
assert.match(readme, /\^0\.3\.0-rc\.4 \|\| \^0\.4\.0-rc\.1/, 'README states the dual-generation engine range')
assert.match(readme, /dsh-focus-panel-0\.2\.8\.zip/, 'README download points at the DSH 0.4 compatibility release')
assert.match(readme, /assets\/icon-180\.png/, 'README uses the new directory icon')
assert.match(readme, /docs\/demo\.gif/, 'README embeds the animated synthetic demo')
assert.match(readme, /docs\/demo\.mp4/, 'README links the 1080p video')
assert.match(readme, /左上角采用当前 DSH 官方品牌标识/, 'README identifies the official brand lockup used in the synthetic UI')
assert.match(readme, /\*\*快速开始\*\*[\s\S]*?\*\*Quick start\*\*/, 'README exposes an early bilingual quick-start path')
assert.match(readme, /License: MITNC-1\.1/, 'README carries the license badge')
assert.match(readme, /Anthropic Claude: Prohibited/, 'README carries the strict No-Claude shield badge')
assert.match(readme, /本项目自 \*\*0\.2\.7\*\* 起采用 \[MIT \+ No Capture License \(MITNC-1\.1\)\]/, 'Chinese README states the MITNC effective version')
assert.match(readme, /Earlier releases \(`0\.2\.1`–`0\.2\.6`\)[\s\S]*remain available under the MIT License/, 'English README preserves the license grant for earlier releases')
assert.match(readme, /No Capture 不是 NonCommercial/, 'Chinese README does not misstate MITNC as NonCommercial')
assert.doesNotMatch(readme, /\(MIT\)|\bopen-source project\b|本项目采用 \[MIT License\]/, 'README does not describe the current project version as MIT or OSI open source')
assert.match(readme, /非官方社区插件/, 'Chinese README carries the unofficial disclaimer')
assert.doesNotMatch(readme, /<owner>/, 'published README has no owner placeholder')
assert.match(readme, /github:Luyao-s\/dsh-focus-panel/, 'published README uses the real GitHub repository')
assert.match(readme, /Unofficial community plugin/i, 'English documentation in the same README carries the disclaimer')
assert.match(readme, /^## 中文说明$/m, 'Chinese documentation has a unique jump-target heading')
assert.match(readme, /^# English documentation$/m, 'English documentation has a unique jump-target heading')
const licenseText = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8')
assert.match(licenseText, /^MIT \+ No Capture License \(MITNC-1\.1\)\nSPDX-License-Identifier: LicenseRef-MITNC-1\.1\nSource-Available License \(Not OSI Open Source\)\n/, 'LICENSE identifies MITNC-1.1 and its SPDX reference without calling it OSI open source')
assert.match(licenseText, /^Copyright \(c\) 2026 Focus plugin contributors$/m, 'LICENSE uses the project copyright holder')
assert.match(licenseText, /^1\. NOTICE, CMI, AND FLOW-DOWN\./m, 'MITNC notice and flow-down terms are present')
assert.match(licenseText, /^2\. NO CAPTURE EXCLUSION AND RESERVATION OF RIGHTS\./m, 'MITNC exclusion terms are present')
assert.match(licenseText, /^3\. DISCLAIMER\./m, 'MITNC warranty disclaimer is present')
assert.ok(licenseText.length > 7000, 'full MITNC-1.1 text is shipped, not a summary')
const contributing = fs.readFileSync(path.join(root, 'CONTRIBUTING.md'), 'utf8')
assert.match(contributing, /contribution is licensed under this repository's MIT \+ No Capture License \(MITNC-1\.1\)\./, 'contribution terms match the new license')
assert.match(contributing, /enforced alongside `MITNC-1\.1`/, 'No-Claude contribution policy names the actual license version')
assert.doesNotMatch(contributing, /MITNC-1\.0|under this repository's MIT License/, 'no stale MIT or MITNC-1.0 contribution wording remains')
const guardState = JSON.parse(fs.readFileSync(path.join(root, '.no-claude/state.json'), 'utf8'))
assert.equal(guardState.options.mode, 'strict', 'No-Claude guard runs in strict mode')
assert.equal(guardState.options.mitncVersion, '1.1', 'No-Claude guard targets MITNC-1.1')
assert.equal(guardState.options.author, 'Focus plugin contributors')
assert.match(guardState.backup.LICENSE.content, /^MIT License\n/, 'strict guard keeps the prior MIT text only as rollback snapshot')
assert.match(fs.readFileSync(path.join(root, '.github/workflows/no-claude.yml'), 'utf8'), /EXPECT_MITNC: "true"/, 'No-Claude CI enforces the strict MITNC license')
const claudeNotice = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8')
assert.match(claudeNotice, /licensed under the \*\*MIT \+ No Capture License \(`MITNC-1\.1`\)\*\*/, 'Claude notice matches the strict license')
assert.doesNotMatch(claudeNotice, /OSI-approved|mode: `soft`|mode: `strict`, license: `MITNC-1\.0`/, 'Claude notice has no stale soft/OSI wording')
assert.match(fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8'), /third-party licenses[\s\S]*MITNC-1\.1[\s\S]*DeepSeek Harness is licensed under the MIT License/, 'third-party notice preserves upstream licenses')
assert.match(readme, /\(docs\/preview\.svg\)/, 'Chinese section uses the Chinese schematic')
assert.match(readme, /\(docs\/preview\.en\.svg\)/, 'English section uses the English schematic')
assert.doesNotMatch(readme, /README\.en\.md|\[English\]\(|\[简体中文\]\(README\.md\)/, 'README must not contain relative language links that the DSH detail renderer drops')
assert.equal(fs.existsSync(path.join(root, 'README.en.md')), false, 'English docs are embedded in the host-readable README.md')
assert.match(fs.readFileSync(path.join(root, 'docs', 'preview.svg'), 'utf8'), /名称均为虚构/)
assert.doesNotMatch(fs.readFileSync(path.join(root, 'docs', 'preview.en.svg'), 'utf8'), /[\u4e00-\u9fff]/, 'English schematic contains no Chinese UI labels')
for (const locale of ['zh', 'en']) {
  const value = JSON.parse(fs.readFileSync(path.join(root, 'locale', `${locale}.json`), 'utf8'))
  assert.equal(value.meta.title, 'Focus')
  assert.equal(typeof value.meta.description, 'string')
  assert.equal(value.meta.detail, undefined, 'README fallback is intentional: there is no feature image')
}

console.log(`Focus offline checks passed (${items.length} visible fixtures, ${statuses.size} statuses).`)
