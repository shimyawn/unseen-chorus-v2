#!/bin/bash
# 氣色 — puts two icons on this Mac's Desktop (Hayeon, 7 Dec 21:16: "바탕화면 바로가기로 한번에"):
#   氣色 START.command   closes the piece's own Chrome windows (never your own Chrome: 8 Dec 15:58), takes the latest code (git pull; skipped when offline), starts both screens
#   氣色 STOP.command    closes the piece's Chrome windows, the server and the keep-awake
# (8 Dec) the pull names the repository and branch, so it works on any copy (the MacBook's was cloned differently)
# Run once:  bash scripts/make-desktop-shortcuts.command   (again after moving the folder)
cd "$(dirname "$0")/.." || exit 1
ROOT="$(pwd)"; D="$HOME/Desktop"
cat > "$D/.qi-start.tmp" <<SH
#!/bin/bash
cd '$ROOT' || { echo "The piece's folder is not at $ROOT any more."; read -r; exit 1; }
pkill -f "user-data-dir=\$HOME/.unseen-chorus-profile" 2>/dev/null; sleep 2
GIT_TERMINAL_PROMPT=0 git pull --ff-only -q https://github.com/shimyawn/unseen-chorus-v2.git version-new 2>/dev/null && echo "Up to date." || echo "No update (offline, or a local change) — starting as it is."
bash scripts/start-mac.command
SH
cat > "$D/.qi-stop.tmp" <<SH
#!/bin/bash
pkill -f "user-data-dir=\$HOME/.unseen-chorus-profile" 2>/dev/null
pkill -f "while true; do python3 scripts/serve.py" 2>/dev/null; pkill -f "scripts/serve.py" 2>/dev/null; pkill caffeinate 2>/dev/null
echo "氣色 stopped."
SH
# a new file, moved into place: a START that is running right now keeps reading its old copy (8 Dec 16:38: rewriting it in place broke line 6)
chmod +x "$D/.qi-start.tmp" "$D/.qi-stop.tmp" && mv -f "$D/.qi-start.tmp" "$D/氣色 START.command" && mv -f "$D/.qi-stop.tmp" "$D/氣色 STOP.command"
[ "$1" = "-q" ] || echo "On the Desktop: 氣色 START and 氣色 STOP. Double-click to use (first time: right-click › Open)."
