# Changelog

All notable changes to this project are documented here.

## 0.2.8 — 2026-12-28

- Added support for **DSH Desktop `0.4.0-rc.1`** while retaining compatibility with **`0.3.0-rc.4` and `0.3.0-rc.5`**. The manifest's `engines.dsh` is now `^0.3.0-rc.4 || ^0.4.0-rc.1`, so installation is accepted on both generations and remains restricted to the tested ranges.
- Removed the unused Cordis dependency on the associated `uiSession.sessionStatus` service key. DSH 0.3 used the dotted key while 0.4 renamed the service to `uiSession:sessionStatus` (its property access remains `ctx.uiSession.sessionStatus`). Focus already reads status-only data through the slot standard prop `useSessionStatus`, so injecting that internal key was unnecessary; dropping it avoids pinning the client to either generation's spelling and preserves rc.4/rc.5 behavior.
- Verified unchanged shared surfaces used by Focus on 0.4.0-rc.1: `shell.overlay` and keyed `plugins.bundle.config` slots and their standard hooks, `uiWorkspace.openSession`, context-menu trigger bindings, `StateDot`, and the `data-sidebar-scrollport` / `data-sidebar-workspace-header` / `data-sidebar-list-area` DOM markers. WorkspaceSnapshot retains `items[].sessionIds`, `items[].title` and `archivedSessionIds`; SessionSummary retains the fields used by the selector. No user-facing feature or visual redesign is included, and the MITNC-1.1 license + strict No-Claude guard policy are unchanged.

## 0.2.7 — 2026-12-27

- Relicensed the project's own work from MIT to the **MIT + No Capture License (`MITNC-1.1`)**, effective with `0.2.7`. Earlier releases (`0.2.1`–`0.2.6`), their tags, and already-published packages remain under the MIT License; no historical grant is withdrawn or rewritten. `MITNC-1.1` is source-available (not OSI-approved open source) and “No Capture” is not a NonCommercial restriction. The `LICENSE` is the official `the-shop/mitnc` v1.1 text with this project's copyright holder substituted.
- Upgraded the `no-claude/guard` (`no-anthropic` 1.2.1) integration from soft to strict mode for `MITNC-1.1`: `package.json` now uses `SEE LICENSE IN LICENSE`, `CONTRIBUTING.md` and `CLAUDE.md` state the strict license and contribution/allowed-tool policy, and the No-Claude workflow executes with `EXPECT_MITNC=true`. The guard state records the previous MIT license for rollback. This bump adds documentation/policy files only; runtime code and DSH compatibility are unchanged.

- Added a fully synthetic 18-second product demo in the visual language of the README schematic: problem hook, Focus expansion, native-style hover card and open-session click, one-click fold, and a call-to-action end card. No real DSH window, session, task title, directory, or recording is used; the interface carries “脱敏示意 · 非截图 · 名称均为虚构” throughout and uses the current official DSH whale / `deepseek` / `HARNESS` brand lockup for compatibility identification.
- Refined the demo's hover scene so the dark hover card opens directly beside the hovered task row at the sidebar edge, with its top aligned to that row like a native anchored popover, instead of floating in the lower-right main pane. Re-rendered the GIF, MP4, and poster; no change to duration, runtime plugin code, or compatibility range.
- Published `docs/demo.gif` (1280×720, 12 fps, 216 frames, looping), `docs/demo.mp4` (1920×1080, 24 fps, 432 frames, H.264 High/yuv420p/BT.709, 18.000 s, silent), and `docs/demo-poster.png` (1920×1080). Typography is readable in the MP4 when downscaled to 1280×720. Runtime code and compatibility range are unchanged; package `files` now includes the animation assets.

## 0.2.6 — 2026-12-26

- Verified the unchanged 0.2.5 runtime on **DSH Desktop `0.3.0-rc.5`** after updating from `0.3.0-rc.4`. Focus loaded automatically from the existing profile, showed the correct one running and two recent tasks, collapsed from 294px to a 48px header and expanded back to 294px with rows intact. The running marker still used the native `StateDot`; its pixels changed between two frames about 430ms apart while a static control region did not. The complete offline test suite passed. No runtime code changes were required for rc.5.
- Updated the README and SECURITY compatibility statements to list `0.3.0-rc.4` and `0.3.0-rc.5` as tested, and updated the README download names to `0.2.6`. The manifest keeps `engines.dsh: ^0.3.0-rc.4`, whose range already covers rc.5; other versions remain unverified.
- Added original storefront artwork for community directory discovery: a 180×180 RGBA PNG focus-reticle/task-sheet icon (inspired by the supplied small reference, redrawn at high resolution) and a 1280×640 dark social preview card. README now shows the icon and a quick-start link above the detailed documentation; both assets are included in the package file list and checked by the offline tests. No runtime code changed.

## 0.2.5 — 2026-12-26

- Replaced the simplified single-border spinner with DSH's actual exported native `StateDot` component from the already-loaded shared baseline `@deepseek-ai/dsh-client-ui-primitives/client`, so running Focus task and hover-card statuses now share native visuals, palette, phase clock and animation changes automatically. A faithful independent DOM/CSS `OngoingLoader` fallback remains if that internal export is removed or renamed, avoiding total plugin failure on a future host update.
- Matched the native leading state slot (`16×20`) and label gap (`6px`), and normalized non-running Focus dots to the native 10px outer / 6px solid core style. Hover-card dots also use the native rounded `corner-shape`.
- Added offline checks for the primary native import, the fallback loader's timing/geometry/colors/keyframes, reduced-motion behavior and the old spinner's removal.

## 0.2.4 — 2026-12-24

- Refined the wheel rule to be intentionally asymmetric. Downward wheels inside the Focus task list remain owned by Focus even after reaching its bottom: propagation stops, the bottom hold calls `preventDefault()`, and `overscroll-behavior: contain` stops native remainder chaining, so continuing to scroll down never starts the workspace tree.
- Upward wheels stay in Focus while its list can move up; once it reaches the top, the event passes to DSH's sidebar hand-off so scrolling continues toward the top of the left sidebar.
- Ctrl+wheel zoom, zero-delta/horizontal wheels and the stable one-third whole-sidebar height cap are unchanged.

## 0.2.3 — 2026-12-24

- Fixed mouse wheels over the Focus task list: the sidebar's native scroll hand-off redirects wheel events from its viewport to the workspace tree. The Focus body now uses a passive native listener to stop propagation only while its own list can still move in the wheel direction, leaving browser-native scrolling inside the card intact. At the list's boundary, or when a short list does not overflow, events pass through to the outer workspace tree so there is no wheel dead zone.
- Reduced the expanded card maximum height to about one third of the **whole left sidebar height** (measured from the stable sidebar column, so expanding, collapsing or scrolling upper sidebar content does not resize the card). A 46px header-preserving floor remains for very short windows. Task overflow scrolls inside the card.
- Added tests for directional wheel ownership (including top/bottom boundaries, short lists and Ctrl+wheel), the one-third whole-sidebar height limit, and the tiny-window header floor.

## 0.2.2 — 2026-12-23

- Fixed the dead documentation language switch inside the DSH plugin-details page. DSH deliberately drops relative and fragment-only Markdown links in its README renderer, so the Chinese and English documentation now live in the same host-rendered `README.md`.
- Added real Documentation buttons in Focus settings. They scroll within the current plugin-details page to the unique `中文说明` or `English documentation` heading; no network or external browser is needed.
- Removed the duplicated `README.en.md` and updated tests to verify a single bilingual README, both preview images, jump targets, and localized button labels.

## 0.2.1 — 2026-12-23

First public-ready release under the name `dsh-focus-panel`.

- Renamed the package and DSH row identifiers from the local prototype name to `dsh-focus-panel`.
- Foldable Focus panel inserted in the native workspace flex flow below the Workspace toolbar; native title and task list remain visible while list rows scroll.
- Automatic attention groups for pending interaction, running (including active subagents), and unread completions/failures.
- Optional recent-task section; configurable window `1–720` hours, default off / `24`.
- Settings live at the top of the plugin details page; the full README remains available below them.
- Native-style task hover card with directory, relative time, native status labels, move-to-keep-open grace period, and click-to-copy title.
- Low-space compact fallback retains the Focus header and summary.
- Chinese and English UI strings; dependency-free test suite.
- Full English README and an English version of the sanitized schematic; UI follows DSH locale (Chinese on zh, English on other active languages through the host fallback chain).

This release is an independent community project and is not affiliated with or endorsed by DeepSeek.
