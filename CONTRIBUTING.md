# Contributing

Thanks for considering a contribution. Please keep changes focused and avoid broad sidebar refactors.

## Local checks

No dependency installation is required.

```sh
node --check client.js
node tests/focus.test.cjs
```

If `npm` is available, `npm test` runs the same Node test. There is no build step.

## Safety and privacy

- Use synthetic task titles, workspace names, paths, and screenshots in issues and tests. Do not attach a real DSH profile, session logs, cookies, tokens, or private screenshots.
- Keep the plugin read-only: do not add session-log writes or silently change task state. Any new external request, telemetry, permission, or credential access must be discussed in an issue first and documented in the README and SECURITY.md.
- Prefer using public client slots/hooks. Changes to DOM insertion must be minimal, idempotent, cleaned up on unload, and covered by tests.
- Update `CHANGELOG.md` and `README.md` for visible behavior or compatibility changes.

By contributing, you agree that your contribution is licensed under this repository's MIT License.
