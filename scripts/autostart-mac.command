#!/bin/bash
# 氣色 — start the piece by itself when this Mac logs in (macOS). Double-click once (first time: right-click › Open), or:
#   bash scripts/autostart-mac.command          turn it on
#   bash scripts/autostart-mac.command off      turn it off
# It installs a LaunchAgent that waits 25 s after login (displays and Wi-Fi come up) and then runs scripts/start-mac.command with the
# layout given here (WORLD_X, AURA_X, SIDE, PORT, EXTRA are remembered from the environment of this call).
# For a power cut to bring the piece back with nobody there, two macOS settings are also needed (this script cannot set them):
#   System Settings › Users & Groups › Automatically log in as › this user
#   System Settings › Energy › Start up automatically after a power failure
cd "$(dirname "$0")/.." || exit 1
ROOT="$(pwd)"; LABEL="com.shimyeon.qi"; PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
if [ "$1" = "off" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null; rm -f "$PLIST"; echo "Autostart is off."; exit 0
fi
ENVS=""; for v in WORLD_X AURA_X SIDE PORT EXTRA; do [ -n "${!v}" ] && ENVS="$ENVS $v='${!v}'"; done
ENVS=$(printf '%s' "$ENVS" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g')   # (QA 8 Dec) EXTRA holds '&': escape it for the plist (XML)
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>-c</string>
    <string>sleep 25; cd '$ROOT' &amp;&amp; $ENVS bash scripts/start-mac.command &lt; /dev/null</string></array>
  <key>RunAtLoad</key><true/>
  <key>AbandonProcessGroup</key><true/>
  <key>StandardOutPath</key><string>/tmp/qi-autostart.log</string>
  <key>StandardErrorPath</key><string>/tmp/qi-autostart.log</string>
</dict></plist>
PL
echo "Autostart is on: the piece starts 25 s after this user logs in."
echo "  folder: $ROOT"
[ -n "$ENVS" ] && echo "  layout:$ENVS"
echo "Also set, once:  Users & Groups › Automatically log in  ·  Energy › Start up automatically after a power failure"
echo "Test: restart the Mac. If macOS asks whether bash may use this folder, allow it. Log: /tmp/qi-autostart.log"
