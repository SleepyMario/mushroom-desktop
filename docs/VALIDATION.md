# Initial release validation — 22 November 2026

Version: 0.1.0-alpha.1. Linux builds and isolated tests ran on VM 101.

| Check | Result |
| --- | --- |
| Ubuntu 24.04 / GNOME 46 | Both extensions activated in a real headless GNOME Shell; real GTK window maximize/unmaximize probe passed; disable/re-enable passed; no extension errors or GJS critical errors. |
| Ubuntu 26.04 / GNOME 50 | Same runtime checks passed after adapting the removed affectsInputRegion option and changed Meta.Window maximize APIs. |
| Ubuntu package installation/removal | Passed on both Ubuntu releases. Existing local extension and settings sentinels retained their hashes; activation refused when a local copy shadowed the package; no dconf profile created. |
| Gentoo ebuild | Manifest, unpack, prepare, configure, compile and installation staging passed on VM 101; Python helper shebangs adjusted by the eclass. No merge into a live desktop. |
| Source/package boundaries | Exactly two desktop extension UUIDs; only system files installed; no GDM integration installed; no private status endpoint shipped. |

The isolated shells use software rendering, independent system/session buses, a virtual monitor and disposable home directories. Missing GDM, login-session, Polkit and other desktop services produce expected environment warnings. These are not full interactive Ubuntu desktop sessions. Hardware GPU monitoring, weather, multi-monitor layouts, every panel menu, login/reboot, and combinations with Ubuntu Dock or third-party extensions still need normal user testing. GNOME 49 is supported by the original working deployment and the shared compatibility branches, but this release has not been enabled on the owner's live GNOME 49 desktop.

The existing kh desktop files and settings remain in place. Package installation on ThinkPad is deliberately separate from activation; it does not opt the user into the new desktop.

# Qylyn question-bar release validation — 29 November 2026

Version: 0.1.0-alpha.2 with Qylyn Client 0.1.1. All Linux package builds and
isolated runtime checks ran on VM 101. Client source is tagged
`qylyn-client-v0.1.1` in `SleepyMario/mushroom-overlay`.

| Check | Result |
| --- | --- |
| Ubuntu 24.04 / GNOME 46 and Ubuntu 26.04 / GNOME 50 | All three extensions activated in real headless GNOME Shell; question entry present; real GTK maximize/unmaximize and disable/re-enable checks passed. |
| Debian package installation/removal on both Ubuntu versions | Desktop and both client packages installed and removed; existing extension/settings and client config/profile/cache sentinels preserved. |
| Client unit tests | All 37 tests passed on both Ubuntu versions and Gentoo Python 3.14. Socket fixtures also passed with deliberately long temporary paths. |
| Native client handoff on both Ubuntu versions | Two real GTK/WebKit windows received exact Unicode questions once each through an isolated local backend, in one app process. No production question sent. |
| Gentoo packaging | Desktop and client unpack/build/install staging passed; client test phase passed. No packages merged into the live desktop. |
| Package boundaries | Exactly three desktop UUIDs; Qylyn 0.1.1 dependency; legacy Kylin commands and configuration locations retained. |

Ubuntu validation image IDs: 24.04
`sha256:cfa7e84502a6f85a72d5a7f48357212d305b03e0499e8a79e809e0ecc51107c9`;
26.04 `sha256:99e1370ecfee970acaa93df8f2a2b473d87a37358b22d27795c629c7e6a032ce`.
Images are disposable validation environments, not distributed products.

The headless shells use software rendering and disposable profiles. Expected
missing-session-service warnings remain; these checks do not prove every real
GPU, monitor, app-dock combination, or a production model response. GNOME 49
was not retested for this release. On KH, the new extension has been installed
and queued for the next normal login; live visibility after login remains
unverified. No desktop session, Qylyn service or tunnel was restarted.
