#!/bin/bash
# Unseen Chorus v2 — exhibition launch (macOS). Double-click in Finder (first time: right-click › Open).
# Both windows must live in the SAME Chrome profile, or they cannot talk (BroadcastChannel / IndexedDB).
#   WORLD_X / AURA_X  left edge (px) of the projector / portrait monitor in the macOS display layout
#   SIDE              which edge of the aura screen faces the projection: right | left
#   EXTRA             extra query for both pages, e.g. "&rotate=90&cam=Logitech" or "&floor=1"
# macOS: System Settings › Desktop & Dock › "Displays have separate Spaces" must be ON.
# Exhibition layout (Hayeon, 7 Dec): the 65" World TV on the LEFT (the main display, x = 0), the 43" portrait Aurascope on the RIGHT
# (x = the World display's width in macOS points: 1920 when the 4K TV is set to "looks like 1920 × 1080"). The other way round:
#   WORLD_X=1920 AURA_X=0 SIDE=right bash scripts/start-mac.command
cd "$(dirname "$0")/.." || exit 1
PORT=${PORT:-8000}
WORLD_X=${WORLD_X:-0}
AURA_X=${AURA_X:-1920}
SIDE=${SIDE:-left}
EXTRA=${EXTRA:-}
# the record service (cloud/deploy.sh writes this file, readable by this user only; it is never in git)
[ -f "$HOME/.qi-cloud.env" ] && . "$HOME/.qi-cloud.env" && export QI_CLOUD_URL QI_CLOUD_TOKEN
PROFILE="$HOME/.unseen-chorus-profile"      # keeps residents (IndexedDB) and settings between days
URL="http://127.0.0.1:$PORT"

CHROME=""
for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$HOME/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
  [ -x "$c" ] && CHROME="$c" && break
done
[ -z "$CHROME" ] && { echo "Google Chrome not found. Install it, then run again."; read -r; exit 1; }

# already running? (a second launch would open duplicate windows → duplicate residents)
if pgrep -f "user-data-dir=$PROFILE" >/dev/null; then
  echo "Unseen Chorus is already running. Quit that Chrome (Cmd+Q) first, then run again."; read -r; exit 1
fi

# the server: reuse ours, refuse someone else's on the same port
if lsof -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  if ! curl -fs "$URL/world.html" | grep -qE "(Unseen Chorus|CLOSER) — World"; then
    echo "Port $PORT is used by another program. Close it, or run with PORT=8001 (residents are kept per port)."; read -r; exit 1
  fi
else
  # if the server ever stops, it comes back by itself within a second
  nohup bash -c "while true; do python3 scripts/serve.py $PORT; sleep 1; done" >/tmp/unseen-chorus-server.log 2>&1 &
  for _ in $(seq 1 50); do curl -fs "$URL/world.html" >/dev/null && break; sleep 0.2; done
fi

caffeinate -dimsu &                          # no display sleep during the show

FLAGS=(--user-data-dir="$PROFILE" --autoplay-policy=no-user-gesture-required
       --no-first-run --no-default-browser-check --hide-crash-restore-bubble --noerrdialogs
       --disable-features=Translate --overscroll-history-navigation=0)
"$CHROME" "${FLAGS[@]}" --kiosk --window-position="$WORLD_X,0" "$URL/world.html?side=$SIDE$EXTRA" &
sleep 2
"$CHROME" "${FLAGS[@]}" --new-window --kiosk --window-position="$AURA_X,0" "$URL/aura.html?side=$SIDE$EXTRA" &
echo "Unseen Chorus running at $URL"
echo "First run: allow the camera once in the aura window. If both windows open on one screen, see README › Exhibition."
echo "Admin: scripts/admin-mac.command"
