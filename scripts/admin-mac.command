#!/bin/bash
# Opens admin.html inside the exhibition Chrome profile (so it sees the residents and reaches both screens).
# Close it with Cmd+W — not Cmd+Q, which would quit the show.
PORT=${PORT:-8000}
PROFILE="$HOME/.unseen-chorus-profile"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -x "$CHROME" ] || CHROME="$HOME/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --user-data-dir="$PROFILE" --new-window "http://127.0.0.1:$PORT/admin.html" &
