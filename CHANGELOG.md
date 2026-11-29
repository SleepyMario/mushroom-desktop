# Changelog

## 0.1.0-alpha.2 — 2026-11-29

- Add a separate optional Ask Qylyn component that fills the gap between the
  Mushroom weather tile and app dock, matching their height and available width.
- Enter or the send button opens the question in the native Qylyn app. The Q
  icon opens the app without submitting. There is no browser mode.
- Preserve the input on launcher failure and existing drafts/replies by opening
  each question in a fresh app window.
- Include the component in explicit activation, staging and shell-smoke checks.
- Recommend Qylyn Client 0.1.1 on Ubuntu; Gentoo's default `qylyn` USE flag
  selects the compatible client dependency.

### Companion Qylyn Client 0.1.1

- Add `--question-stdin` and private local socket handoff to one native app
  process. Questions are not placed on command lines or the clipboard.
- Use a separate stable desktop-bar WebKit profile with the same configured
  service/archive, avoiding contention with existing app drafts.
- Use the Qylyn Q icon and move less-used header controls into an overflow menu
  so app windows can shrink without clipping controls.
- Preserve legacy Kylin commands, package identity and configuration locations.

Package installation does not enable extensions, alter user settings or restart
GNOME/apps. GNOME may require a normal logout/login to discover a newly installed
extension. Keep an existing local extension copy until deliberately migrating it.
