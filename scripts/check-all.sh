#!/bin/bash
# 氣色 — every automated check in one go (7 Dec). Run from the repo: bash scripts/check-all.sh [--e2e]
#   node unit tests · the record service (worker, stand-in, serve) · with --e2e also the whole QR loop in a browser
#   (needs Playwright's Chromium: PLAYWRIGHT_BROWSERS_PATH, or `python3 -m playwright install chromium`).
cd "$(dirname "$0")/.." || exit 1
# (QA 10 Dec) macOS has no `timeout`: every Python suite used to be reported FAIL on the exhibition Mac
TO=$(command -v timeout || command -v gtimeout || true); to(){ if [ -n "$TO" ]; then "$TO" "$@"; else shift; "$@"; fi; }
fail=0; ok(){ printf '  ok   %s\n' "$1"; }; bad(){ printf '  FAIL %s\n' "$1"; fail=1; }
echo "syntax"; jsbad=0; for f in js/*.js cloud/*.js; do cp "$f" /tmp/_chk.mjs && node --check /tmp/_chk.mjs 2>/dev/null || { bad "$f does not parse"; jsbad=1; }; done; [ $jsbad = 0 ] && ok "all js parses"
python3 -m py_compile scripts/serve.py && ok "serve.py compiles" || bad "serve.py"
echo "unit tests"; for t in tests/*.test.mjs; do node "$t" >/tmp/_t.log 2>&1 && ok "$t" || { bad "$t"; tail -5 /tmp/_t.log; }; done
echo "record service"; for t in tests/cloud_test.py tests/serve_test.py; do to 600 python3 "$t" >/tmp/_t.log 2>&1 && ok "$t" || { bad "$t"; tail -8 /tmp/_t.log; }; done
if [ "$1" = "--e2e" ]; then echo "the phone page, every state (8 Dec)"; mp=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])'); python3 tests/me-mock-cloud.py "$mp" >/dev/null 2>&1 & mpid=$!; sleep 1
  to 600 python3 tests/me-states.py "$mp" /tmp/me-states-check >/tmp/_t.log 2>&1 && grep -q "ALL PASSED" /tmp/_t.log && ok "tests/me-states.py" || { bad "tests/me-states.py"; tail -12 /tmp/_t.log; }; kill $mpid 2>/dev/null
  echo "the Aurascope in a browser (8 Dec)"; to 300 python3 tests/aura-smoke.py >/tmp/_t.log 2>&1 && grep -q "ALL PASSED" /tmp/_t.log && ok "tests/aura-smoke.py" || { bad "tests/aura-smoke.py"; tail -12 /tmp/_t.log; }
  echo "the whole QR loop"; to 600 python3 tests/qr-e2e.py /tmp/qr-e2e-check >/tmp/_t.log 2>&1 && grep -q "ALL PASSED" /tmp/_t.log && ok "tests/qr-e2e.py" || { bad "tests/qr-e2e.py"; tail -12 /tmp/_t.log; }; fi
[ $fail = 0 ] && echo "ALL CHECKS PASSED" || { echo "SOME CHECKS FAILED"; exit 1; }
