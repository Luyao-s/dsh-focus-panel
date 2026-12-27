# Third-party notices and references

This project is not affiliated with, sponsored by, or endorsed by DeepSeek.

This notice does not change third-party licenses. The project's own work is licensed under the MIT + No Capture License (MITNC-1.1) from v0.2.7 onward; earlier releases remain under MIT. The components and references below keep their respective licenses.

## DeepSeek Harness public interface

DeepSeek Harness is licensed under the MIT License by its respective authors. This project is an independent client-side plugin against the installed DSH distribution. Its hover-card styling, status labels, and layout conventions were written with reference to publicly visible behavior in the DSH client. No official source package is bundled here and no DeepSeek logo or code is claimed as the project's own.

Repository: <https://github.com/deepseek-ai/deepseek-harness>

## Community references

The following projects were read as behavioral/architecture references. They are not bundled dependencies and do not endorse this project:

- <https://github.com/feifandiv/dsh-unread-badge> — additive sidebar status overview, session status priority.
- <https://github.com/zba0326/dsh-fold-panel-list> — minimal CSS/DOM adaptation when no suitable sidebar slot exists.
- <https://github.com/momoqiqi-qwq/dsh-session-top-new-plus> — `shell.overlay` + native session status overview and upgrade-risk notes.
- <https://github.com/wunengbiao/dsh-plugin-chat> — geometric placement notes; the final in-flow approach avoids fixed-position chasing.

No code from these community projects is included as a dependency. Any future copied code block must retain its upstream attribution/license here.

## Runtime dependencies

None bundled with this repository. At runtime the host provides `react` and `react-dom`; see `package.json` for the client module declaration. No fonts, art, or third-party images are bundled; `docs/preview.svg`, `icon.svg`, and the README are original schematic artwork using fictional names.
