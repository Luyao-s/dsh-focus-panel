# Changelog

All notable changes to this project are documented here.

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
