#!/bin/bash
set -euo pipefail
mkdir -p /home/tester/.config/mushroom-desktop /home/tester/.local/share/gnome-shell/extensions/right-half-panel@local
printf 'preserve settings\n' > /home/tester/.config/mushroom-desktop/sentinel
printf 'preserve local extension\n' > /home/tester/.local/share/gnome-shell/extensions/right-half-panel@local/sentinel
find /home/tester -type f -exec sha256sum {} + | sort > /tmp/before.sha256
packages=(/project/dist/mushroom-desktop_*_all.deb)
if [[ -n "${QYLYN_PACKAGE_DIR:-}" ]]; then
 packages+=("$QYLYN_PACKAGE_DIR"/kylin-client_*_all.deb "$QYLYN_PACKAGE_DIR"/qylyn-client_*_all.deb)
 mkdir -p /home/tester/.config/kylin-client/profiles/test/webkit
 printf 'preserve client configuration\n' > /home/tester/.config/kylin-client/config.json
 printf 'preserve client profile\n' > /home/tester/.config/kylin-client/profiles/test/connection.json
 printf 'preserve app draft/cache\n' > /home/tester/.config/kylin-client/profiles/test/webkit/sentinel
 find /home/tester/.config/kylin-client -type f -exec sha256sum {} + | sort >> /tmp/before.sha256
fi
apt-get install -y --no-install-recommends "${packages[@]}"
if [[ -n "${QYLYN_PACKAGE_DIR:-}" ]]; then
 qylyn-client --help | grep -q -- --question-stdin
 kylin-client --help | grep -q -- --question-stdin
fi
sha256sum -c /tmp/before.sha256
! test -e /home/tester/.config/dconf/user
runuser -u tester -- /usr/bin/mushroom-desktop status
if runuser -u tester -- /usr/bin/mushroom-desktop enable; then echo 'FAIL: local-copy protection'; exit 1; fi
apt-get purge -y mushroom-desktop
if [[ -n "${QYLYN_PACKAGE_DIR:-}" ]]; then apt-get purge -y qylyn-client kylin-client; fi
sha256sum -c /tmp/before.sha256
! test -e /usr/share/gnome-shell/extensions/right-half-panel@local
! test -e /usr/share/gnome-shell/extensions/qylyn-input@mushroom-desktop
! test -e /usr/bin/mushroom-desktop
! test -e /home/tester/.config/dconf/user
printf 'PACKAGE_SMOKE_PASS\n'
