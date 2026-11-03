#!/bin/bash
# Unseen Chorus v2 — exhibition launch (macOS). Double-click in Finder.
# Both windows must live in the SAME Chrome profile, or they cannot talk (BroadcastChannel).
#   WORLD_X / AURA_X  left edge (px) of the projector / portrait monitor in the macOS display layout
#   SIDE              which edge of the aura screen faces the projection: right | left
#   EXTRA             extra query for both pages, e.g. "&rotate=90" (sideways webcam) or "&floor=1"
cd "$(dirname "$0")/.." || exit 1
PORT=${PORT:-8000}
WORLD_X=${WORLD_X:-1920}
AURA_X=${AURA_X:-0}
SIDE=${SIDE:-right}
PROFILE="$HOME/.unseen-chorus-profile"      # keeps residents (IndexedDB) between days
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

if ! lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  python3 -m http.server "$PORT" >/tmp/unseen-chorus-server.log 2>&1 &
  sleep 1
fi
FLAGS=(--user-data-dir="$PROFILE" --autoplay-policy=no-user-gesture-required --use-fake-ui-for-media-stream
       --no-first-run --no-default-browser-check --disable-session-crashed-bubble --disable-infobars --noerrdialogs
       --disable-features=Translate --overscroll-history-navigation=0)
"$CHROME" "${FLAGS[@]}" --kiosk --window-position="$WORLD_X,0" "http://localhost:$PORT/world.html?side=$SIDE$EXTRA" &
sleep 2
"$CHROME" "${FLAGS[@]}" --new-window --kiosk --window-position="$AURA_X,0" "http://localhost:$PORT/aura.html?side=$SIDE$EXTRA" &
echo "Unseen Chorus running on http://localhost:$PORT  (admin: http://localhost:$PORT/admin.html)"
