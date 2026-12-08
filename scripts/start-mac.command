#!/bin/bash
# Unseen Chorus v2 — exhibition launch (macOS). Double-click in Finder (first time: right-click › Open).
# Both windows must live in the SAME Chrome profile, or they cannot talk (BroadcastChannel / IndexedDB).
#   WORLD_X / AURA_X  left edge (px) of the projector / portrait monitor in the macOS display layout
#   SIDE              which edge of the aura screen faces the projection: right | left
#   EXTRA             extra query for both pages, e.g. "&rotate=90&cam=Logitech" or "&floor=1"
# macOS: System Settings › Desktop & Dock › "Displays have separate Spaces" must be ON.
# Exhibition layout (Hayeon, 7 Dec): the 65" World TV on the LEFT (the main display, x = 0), the 43" portrait Aurascope on the RIGHT
# (x = the World display's width in macOS points: 1920 when the 4K TV is set to "looks like 1920 × 1080"). The other way round:
#   WORLD_X=1920 AURA_X=0 SIDE=right bash scripts/start-mac.command   (by default the screens are found by themselves, see below)
cd "$(dirname "$0")/.." || exit 1
PORT=${PORT:-8000}
# (7 Dec 21:26, Hayeon: "start 열면 LG 모니터에 카메라 화면, 파나소닉 모니터에 월드 화면") screens are found by NAME first:
#   AURA_SCREEN (default "LG") → the Aurascope · WORLD_SCREEN (default "Panasonic") → the World. Without those names: the widest landscape
#   screen is the World and a portrait one the Aurascope. Coordinates are macOS points, top-left of the main screen = 0,0.
AURA_EXACT=${AURA_SCREEN:+1}; WORLD_EXACT=${WORLD_SCREEN:+1}; AURA_SCREEN=${AURA_SCREEN:-LG}; WORLD_SCREEN=${WORLD_SCREEN:-Panasonic}
SCREENS=$(osascript -l JavaScript -e 'ObjC.import("AppKit"); var s = $.NSScreen.screens, H = s.objectAtIndex(0).frame.size.height, o = [];
  for (var i = 0; i < s.count; i++){ var sc = s.objectAtIndex(i), f = sc.frame, n = ""; try { n = ObjC.unwrap(sc.localizedName) || ""; } catch (e) {}
    o.push([Math.round(f.origin.x), Math.round(H - f.origin.y - f.size.height), Math.round(f.size.width), Math.round(f.size.height), n.replace(/[|;]/g, " ")].join("|")); } o.join(";")' 2>/dev/null)
if [ -z "$WORLD_X$AURA_X" ] && [ -n "$SCREENS" ]; then
  W_POS=""; A_POS=""; best=0
  IFS=';' read -ra LIST <<< "$SCREENS"
  for sc in "${LIST[@]}"; do IFS='|' read -r x y w h n <<< "$sc"; pos="$((x + 40)),$((y + 40))"
    # (8 Dec, MacBook test: both TVs reported as "Panasonic-TV (1)/(2)") a name match counts only with the right shape: the World is
    # landscape, the Aurascope portrait — unless the name was given exactly (AURA_SCREEN / WORLD_SCREEN set by hand)
    shopt -s nocasematch
    [[ "$n" == *"$WORLD_SCREEN"* ]] && { [ "$w" -ge "$h" ] || [ -n "$WORLD_EXACT" ]; } && W_POS="$pos" && W_RECT="$x,$y,$w,$h"
    [[ "$n" == *"$AURA_SCREEN"* ]] && { [ "$h" -gt "$w" ] || [ -n "$AURA_EXACT" ]; } && A_POS="$pos" && A_RECT="$x,$y,$w,$h"
    shopt -u nocasematch; done
  if [ -z "$W_POS" ]; then for sc in "${LIST[@]}"; do IFS='|' read -r x y w h n <<< "$sc"; pos="$((x + 40)),$((y + 40))"; [ "$pos" = "$A_POS" ] && continue
      if [ "$w" -ge "$h" ] && [ "$w" -gt "$best" ]; then best=$w; W_POS="$pos"; W_RECT="$x,$y,$w,$h"; fi; done; fi
  if [ -z "$A_POS" ]; then for sc in "${LIST[@]}"; do IFS='|' read -r x y w h n <<< "$sc"; pos="$((x + 40)),$((y + 40))"; [ "$pos" = "$W_POS" ] && continue
      if [ "$h" -gt "$w" ]; then A_POS="$pos"; A_RECT="$x,$y,$w,$h"; fi; done; fi   # a portrait screen first
  if [ -z "$A_POS" ]; then for sc in "${LIST[@]}"; do IFS='|' read -r x y w h n <<< "$sc"; pos="$((x + 40)),$((y + 40))"; [ "$pos" = "$W_POS" ] && continue
      [[ "$n" == *"Built-in"* ]] && [ "${#LIST[@]}" -gt 2 ] && continue   # with two TVs plugged into a laptop, its own screen stays free
      [ -z "$A_POS" ] && A_POS="$pos" && A_RECT="$x,$y,$w,$h"; done; fi
  [ -z "$W_POS" ] && W_POS="40,40" && W_RECT="0,0,1440,900"; [ -z "$A_POS" ] && A_POS="$W_POS" && A_RECT="$W_RECT"   # one screen only: both on it (test)
  echo "Screens: ${SCREENS//;/  ·  }"
  # (Hayeon, 8 Dec 15:21) each window's sound from its own TV: the page looks for an audio output with its screen's name (js/sound-out.js)
  for sc in "${LIST[@]}"; do IFS='|' read -r x y w h n <<< "$sc"; pos="$((x + 40)),$((y + 40))"
    [ "$pos" = "$W_POS" ] && W_NAME="$n"; [ "$pos" = "$A_POS" ] && A_NAME="$n"; done
  echo "  → World at $W_POS · Aurascope at $A_POS"
else
  W_POS="${WORLD_X:-0},0"; A_POS="${AURA_X:-1920},0"; W_RECT="${WORLD_X:-0},0,1920,1080"; A_RECT="${AURA_X:-1920},0,1080,1920"
fi
SIDE=${SIDE:-$( [ "${A_POS%%,*}" -ge "${W_POS%%,*}" ] 2>/dev/null && echo left || echo right )}
EXTRA=${EXTRA:-&cam=C615&rotate=${CAM_ROTATE:-90}}   # the exhibition webcam (Logitech C615), mounted turned 90° for the portrait screen (Hayeon, 7 Dec 21:32); if it is not found, the page takes whatever camera there is
enc(){ python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$1" 2>/dev/null; }
# the sound: AURA_SOUND / WORLD_SOUND by hand (part of the TV's name, as in Sound settings), else the screen's own name; SOUND=0 = the Mac's output
WS="${WORLD_SOUND:-${W_NAME%% (*}}"; AS="${AURA_SOUND:-${A_NAME%% (*}}"
# (Hayeon, 8 Dec 17:56) a "Multi-Output Device" made in Audio MIDI Setup (both TVs ticked) can carry both screens' sound to both TVs —
# only when asked (SOUND_BOTH=1): by default each screen keeps its own TV — the world's music on the big one, the visit's on the small one (18:02)
if [ "$SOUND_BOTH" = 1 ] && [ -z "$WORLD_SOUND$AURA_SOUND" ]; then WS="Multi-Output"; AS="Multi-Output"; MULTI=1; fi
[ "$SOUND" = "0" ] && WS="" && AS=""
[[ "$WS" == *"Built-in"* ]] && WS=""; [[ "$AS" == *"Built-in"* ]] && AS=""
[ "$WS" = "$AS" ] && [ -z "$WORLD_SOUND$AURA_SOUND$MULTI" ] && WS="" && AS=""   # two TVs with the same name: can't tell them apart, use the Mac's output
W_SND=""; [ -n "$WS" ] && W_SND="&sound=$(enc "$WS")"; A_SND=""; [ -n "$AS" ] && A_SND="&sound=$(enc "$AS")"
echo "  → sound: World ${WS:-Mac output} · Aurascope ${AS:-Mac output}"
# the record service (cloud/deploy.sh writes this file, readable by this user only; it is never in git)
[ -f "$HOME/.qi-cloud.env" ] && . "$HOME/.qi-cloud.env" && export QI_CLOUD_URL QI_CLOUD_TOKEN
PROFILE="$HOME/.unseen-chorus-profile"      # keeps residents (IndexedDB) and settings between days
URL="http://127.0.0.1:$PORT"

CHROME=""
for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$HOME/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
  [ -x "$c" ] && CHROME="$c" && break
done
# (8 Dec 15:58) refresh the Desktop icons if they are there, so they never quit the person's own Chrome again
[ -f "$HOME/Desktop/氣色 START.command" ] && bash scripts/make-desktop-shortcuts.command -q 2>/dev/null
[ -z "$CHROME" ] && { echo "Google Chrome not found. Install it, then run again."; read -r; exit 1; }

# already running? (a second launch would open duplicate windows → duplicate residents)
# (QA 8 Dec) the START shortcut has just asked Chrome to quit: give it up to 12 s to close before deciding it is still running
for i in $(seq 1 24); do pgrep -f "user-data-dir=$PROFILE" >/dev/null || break; sleep .5; done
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

# (7 Dec 20:28, Mac mini: no camera picture, and only Terminal in Privacy › Camera) Chrome started from this script counts as Terminal for
# macOS, so Chrome itself never asked for the camera. `open -na` starts it as its own app: macOS asks once "Google Chrome would like to access
# the camera" — allow it — and Chrome then appears in Privacy › Camera. The page's own camera prompt is answered once in this profile and
# remembered (the auto-yes flag showed a warning bar on the screen: Hayeon, 7 Dec 21:48).
FLAGS=(--user-data-dir="$PROFILE" --autoplay-policy=no-user-gesture-required
       --no-first-run --no-default-browser-check --hide-crash-restore-bubble --noerrdialogs
       --disable-features=Translate --overscroll-history-navigation=0)
APP="${CHROME%/Contents/MacOS/Google Chrome}"
# (7 Dec 21:36, Mac mini: kiosk windows still both opened on one display) Chrome gives a second window of the same profile to the running
# browser, which ignores where it was asked to go. So: open both as plain app windows, then have macOS move each onto its own display
# (Chrome's own AppleScript, by the page's address) and make it full screen there (System Events, AXFullScreen). The first time, macOS asks
# whether Terminal (or bash) may control Chrome and "System Events" / use Accessibility: allow both. KIOSK=1 = the old way.
if [ "${KIOSK:-0}" = 1 ]; then
  open -na "$APP" --args "${FLAGS[@]}" --kiosk --window-position="$W_POS" "$URL/world.html?side=$SIDE$EXTRA$W_SND"
  sleep 3
  open -na "$APP" --args "${FLAGS[@]}" --new-window --kiosk --window-position="$A_POS" "$URL/aura.html?side=$SIDE$EXTRA$A_SND"
else
  open -na "$APP" --args "${FLAGS[@]}" --app="$URL/world.html?side=$SIDE$EXTRA$W_SND" --window-position="$W_POS" --window-size=900,600
  sleep 4
  open -na "$APP" --args "${FLAGS[@]}" --app="$URL/aura.html?side=$SIDE$EXTRA$A_SND" --window-position="$A_POS" --window-size=600,900
  sleep 4
  # (Hayeon, 8 Dec 17:08: not full screen at START) with the person's own Chrome open too, "tell application Google Chrome" spoke to theirs.
  # every Chrome window on this Mac is looked at by its title ("CLOSER — World" / "CLOSER — Aura"), whichever Chrome it belongs to
  AS="${TMPDIR:-/tmp}/qi-place.applescript"; cat > "$AS" <<'OSA'
on run argv
  -- (8 Dec 17:13) the portrait Aurascope first, then the World: the second full screen on a Mac sometimes doesn't take
  set b to my place(item 2 of argv, "Aura")
  delay 3
  set a to my place(item 1 of argv, "World")
  delay 2
  return "World " & a & " · Aura " & b & " · now: " & my check("Aura")
end run
on place(r, ttl)
  set AppleScript's text item delimiters to ","
  set p to text items of r
  set AppleScript's text item delimiters to ""
  set x to (item 1 of p) as integer
  set y to (item 2 of p) as integer
  set ww to (item 3 of p) as integer
  set hh to (item 4 of p) as integer
  tell application "System Events"
    repeat 30 times
      repeat with pr in (every process whose name is "Google Chrome")
        repeat with w2 in windows of pr
          if name of w2 starts with "CLOSER" and name of w2 contains ttl then
            try
              set value of attribute "AXFullScreen" of w2 to false
              delay 0.8
            end try
            set position of w2 to {x + 60, y + 60}
            set size of w2 to {ww - 120, hh - 120}
            delay 0.6
            -- (8 Dec 17:13: the portrait one stayed a window) ask again until macOS says it is full screen; the first may still be animating
            repeat 6 times
              set frontmost of pr to true
              perform action "AXRaise" of w2
              set value of attribute "AXFullScreen" of w2 to true
              delay 1.5
              try
                if value of attribute "AXFullScreen" of w2 is false then keystroke "f" using {command down, control down}
              end try
              delay 1.5
              try
                if value of attribute "AXFullScreen" of w2 is true then return "full screen"
              end try
            end repeat
            return "moved, NOT full screen (press Shift+Alt+F on it)"
          end if
        end repeat
      end repeat
      delay 0.5
    end repeat
  end tell
  return "NOT FOUND"
end place
on check(ttl)
  tell application "System Events"
    repeat with pr in (every process whose name is "Google Chrome")
      repeat with w2 in windows of pr
        if name of w2 starts with "CLOSER" and name of w2 contains ttl then
          try
            return ttl & " full screen " & ((value of attribute "AXFullScreen" of w2) as text) & " at " & ((item 1 of (get position of w2)) as text) & "," & ((item 2 of (get position of w2)) as text) & " size " & ((item 1 of (get size of w2)) as text) & "x" & ((item 2 of (get size of w2)) as text)
          end try
        end if
      end repeat
    end repeat
  end tell
  return ttl & " ?"
end check
OSA
  RES=$(osascript "$AS" "$W_RECT" "$A_RECT" 2>&1) || RES="$RES — could not move them: allow Terminal in Privacy › Accessibility (and Automation › System Events), then run again"
  echo "  → windows: $RES"
fi
echo "Unseen Chorus running at $URL"
echo "First run: allow Google Chrome to use the camera, and allow Terminal to control Chrome / System Events (Accessibility). Then run again."
echo "Admin: scripts/admin-mac.command"
