# Security and compatibility notes

## Reporting

Please report a security or privacy issue through this repository's **Security → Report a vulnerability** private channel, or open a minimal public issue without sensitive details and ask the maintainer how to contact you.

Do **not** include real session contents, personal paths, access tokens, cookies, API keys, or private attachments in a public issue. Use synthetic data and redact logs.

## Privacy properties of this plugin

- Client-only UI extension. No host HTTP route, tool, service, background worker, or scheduled task.
- No network requests, telemetry, analytics, or remote fonts; no credential or environment-variable reads.
- Reads only the DSH client snapshots listed in [README.md](README.md) (task titles, `cwd`, timestamps, workspace names/IDs, and session status).
- Does not read session message bodies or logs and does not write Session/Workspace data.
- On explicit click of a Focus hover card only, writes the displayed task title to the system clipboard.
- Persists UI preferences only in local browser storage (`dsh-focus.collapsed.v1`, `dsh-focus.prefs.v2`).
- Inserts and removes its own DOM host. It wraps native task rows with menu/trigger props in order to reuse the native context menu; it does not replace the official workspace tree.

## Compatibility and untrusted UI

This is an unofficial project and not supported by DeepSeek. It has been tested on DSH `0.3.0-rc.4`, `0.3.0-rc.5`, and `0.4.0-rc.1`, and depends on their client internals, including `window.__ModuleLoader__`, slot APIs, React/ReactDOM host modules, and `data-sidebar-*` markers. The plugin uses only the shared slot hooks and DOM markers that remain present across these versions; it deliberately does not inject the associated Session status service key that changed between 0.3 and 0.4. Other versions are unverified, and a DSH update can break Focus or change the expected DOM structure.

If Focus does not appear after an upgrade, first check the DSH and plugin versions, then disable it and report the version and sanitized symptoms. Never attach your full profile, database, session logs, or credentials. For code review, the entry point is `client.js`; no install/build scripts are invoked by this package.
