# Changelog

All notable changes to this project are documented here.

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
