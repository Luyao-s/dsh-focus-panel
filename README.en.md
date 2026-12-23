# Focus · dsh-focus-panel

[简体中文](README.md) | **English**

An unofficial sidebar Focus panel for **DeepSeek Harness (DSH)**: it gathers sessions that are working, waiting for you, or have results you have not reviewed, directly below the Workspace toolbar. It can also optionally show recently used tasks.

> **⚠️ Unofficial community plugin. Not a DeepSeek release and not supported or endorsed by DeepSeek.**
>
> The plugin relies on DSH client internals and DOM markers rather than a frozen public API. It has only been tested on **DSH Desktop `0.3.0-rc.4`**; other versions, especially after an upgrade, may not work. The software is provided **“AS IS”**, without warranties of any kind. Read the [disclaimer and compatibility boundaries](#disclaimer-and-compatibility-boundaries) and [SECURITY.md](SECURITY.md) before installing, using, or modifying it. You use it at your own risk.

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
- **Native-style hover card**: Focus rows show a dark compact HoverCard-style card with the full title, directory, relative time, and native-semantics status list. Move into the card to keep reading; click to copy the title. No browser `title` tooltip is used.
- **Native interaction**: clicking a task calls `uiWorkspace.openSession`; right-click (or `Shift+F10` after focusing) uses DSH's own session menu. The native tree is neither copied nor taken over.
- **UI language follows DSH**: visible text goes through DSH's locale service. A Chinese DSH gets the Chinese UI; English and other language environments resolve to English through DSH's language fallback chain. The plugin stores no language preference of its own. Full documentation is available in **[English](README.en.md)** and [简体中文](README.md).

## Installation

Requires **DeepSeek Harness Desktop `0.3.0-rc.4`** (the only version tested). This is a client-only plugin with no build step, no third-party runtime dependencies, and no install scripts.

### From GitHub

Once this repository is public, use the DSH CLI (replace `<owner>` with the GitHub account hosting the repository):

```sh
dsh plugin --profile desktop add github:<owner>/dsh-focus-panel
```

Or open **Plugins → Add plugin** in DSH and paste the repository URL:

```text
https://github.com/<owner>/dsh-focus-panel
```

### From a Release or a local checkout

Download and extract `dsh-focus-panel-0.2.1.zip` from Releases, then choose the extracted `dsh-focus-panel` directory in **Plugins → Add plugin**. You can also select a local Git checkout.

Confirm that **Focus** is enabled on the Plugins page. Installing or removing it does not require editing Session or Workspace databases or hand-editing profile files.

## Usage

### Panel and controls

- Focus sits directly below the Workspace toolbar and above the native task list, flush with the header and not covering it.
- Scrolling the native task list keeps the toolbar and Focus visible while only the list rows scroll below.
- Click the Focus header to fold or expand it. A rail-width sidebar hides Focus.
- Clicking a task opens its original Session. An unread task disappearing after opening it is DSH's native “opening confirms reading” behavior.
- Leading status marks follow DSH semantics: amber for waiting for you, a spinner for working, red for an unread failure, green for an unread result, and gray for recent mode.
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
- `useFocusFrame` only measures available height for the compact fallback; it does not listen to scroll. Colors come from DSH theme variables.
- The dependency on `data-sidebar-workspace-header`, `data-sidebar-list-area`, `data-sidebar-scrollport`, the `.root` flex structure, and several Client hooks may change with DSH updates. If Focus stops working after an upgrade, read the compatibility notes in [SECURITY.md](SECURITY.md) and report the version with sanitized symptoms.
- Settings use the keyed `plugins.bundle.config` slot. One CSS `order` scoped only to this package's details page puts the settings before the README without touching other plugin pages.
- **Not visually verified**: dark theme appearance, preference persistence after a real app restart, a screenshot of auto-compact at an extremely small window height, and the real clipboard result after clicking the hover card. Offline tests cover the corresponding code paths and constraints.

## Disclaimer and compatibility boundaries

This is an independent community open-source project with **no affiliation, partnership, sponsorship, or endorsement relationship with DeepSeek**. Names such as “DeepSeek” and “DeepSeek Harness” identify the compatibility target only. The project bundles no official source code; its independent implementation refers to publicly visible native visual and interaction behavior.

DSH's Client plugin machinery, module table, React internals, DOM markers, and status semantics are not a frozen public API and may change in any update. The only tested scope is the version declared by the project. To the maximum extent permitted by applicable law, authors and contributors accept no liability for data loss, UI defects, session-state changes, or compatibility breakage. Review the code, back up important data, and try it in a controlled environment.

Names in this README's illustration are fictional; it is not a real screenshot or real user data. Do not paste real session content, personal paths, access tokens, cookies, or attachments into issues, PRs, or discussions. Share only the minimum sanitized logs needed to reproduce a problem.

The complete license terms are in [LICENSE](LICENSE) (MIT). See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License and references

This project is licensed under the [MIT License](LICENSE). Third-party references and license notes are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Acknowledgements — used only for research and behavioral reference, not official partners and not endorsing this project: `feifandiv/dsh-unread-badge`, `zba0326/dsh-fold-panel-list`, `momoqiqi-qwq/dsh-session-top-new-plus`, `wunengbiao/dsh-plugin-chat`, and the publicly visible DeepSeek Harness client UI.
