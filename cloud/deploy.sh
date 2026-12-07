#!/bin/bash
# 氣色 — the record service in one go (7 Dec, Hayeon: "백엔드 구축도 시작하고"). cloud/README.md steps 5–10, from Terminal on the Mac:
#   bash cloud/deploy.sh
# Before it: a Cloudflare account with R2 turned on (README steps 1–2). It logs in (a browser window asks you to allow Wrangler),
# makes the bucket if it is missing, makes a new write token, deploys the Worker, checks it answers, and writes its address into
# js/qi-config.js. The token is printed once for the exhibition Mac's start script and written to no file in the repo.
set -euo pipefail
cd "$(dirname "$0")"
say(){ printf '\n\033[1m%s\033[0m\n' "$1"; }

say "1/6  Cloudflare login"
npx --yes wrangler@4 whoami 2>/dev/null | grep -q "You are logged in" || npx --yes wrangler@4 login

say "2/6  the private bucket qi-record"
if npx --yes wrangler@4 r2 bucket list 2>/dev/null | grep -qw "qi-record"; then echo "  already there"
else npx --yes wrangler@4 r2 bucket create qi-record --location apac; fi   # near the visitors (Hong Kong)
# the bucket forgets by itself 31 days after each upload (README step 4)
npx --yes wrangler@4 r2 bucket lifecycle add qi-record "after the show" --expire-days 31 </dev/null 2>/dev/null || echo "  (add the 31-day lifecycle rule in the dashboard: README step 4)"

say "3/6  deploy"
OUT=$(npx --yes wrangler@4 deploy 2>&1 | tee /dev/stderr)
URL=$(printf '%s' "$OUT" | grep -Eo 'https://qi-record\.[a-z0-9-]+\.workers\.dev' | head -1)
[ -n "$URL" ] || { echo "Could not read the Worker's address above. Copy it by hand into js/qi-config.js (cloud: '…')."; exit 1; }

say "4/6  a new write token (only the exhibition computer knows it; never printed)"
TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
printf '%s' "$TOKEN" | npx --yes wrangler@4 secret put QI_CLOUD_TOKEN >/dev/null
( umask 077; printf 'QI_CLOUD_URL=%s\nQI_CLOUD_TOKEN=%s\n' "$URL" "$TOKEN" > "$HOME/.qi-cloud.env" )
echo "  saved to ~/.qi-cloud.env (this user only); scripts/start-mac.command reads it"
sleep 5   # a new secret takes a few seconds to reach every Cloudflare location

say "5/6  check it answers"
# a new workers.dev name needs a few minutes for its certificate (7 Dec: the first run stopped here)
code=000
for i in $(seq 1 20); do
  code=$(curl -s -o /dev/null --max-time 10 -w '%{http_code}' "$URL/r/AAAAAAAAAAAAAAAAAAAAAA" || true)
  [ "$code" = "404" ] && break; echo "  waiting for the address to come up ($i/20)…"; sleep 30
done
[ "$code" = "404" ] && echo "  ok — an unknown key answers 404, as it should" || echo "  unexpected answer $code (README: Try it once)"
echo "  a whole visit, end to end (a throwaway key, deleted afterwards):"
QI_CLOUD_URL="$URL" QI_CLOUD_TOKEN="$TOKEN" python3 ../tests/cloud-live.py | sed 's/^/  /' || echo "  the end-to-end visit failed — see above"

say "6/6  tell the phones"
sed -i.bak -E "s#cloud: '[^']*'#cloud: '$URL'#" ../js/qi-config.js && rm -f ../js/qi-config.js.bak
grep -n "QI_DEFAULTS" ../js/qi-config.js | head -1

cat <<EOF

Done.
  • ~/.qi-cloud.env holds the address and the token; scripts/start-mac.command reads it. If the exhibition runs on another
    Mac, copy that file to the same place there (AirDrop / USB — never through git or chat).
  • Commit js/qi-config.js and push (or tell Claude the address and it will).
EOF
