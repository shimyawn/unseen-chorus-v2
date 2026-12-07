# Handoff — the record service is live (7 Dec, for the camera session)

The record service (cloud/worker.js on Cloudflare) is deployed and the phone page already reads it.
The camera does not talk to Cloudflare itself: it posts to scripts/serve.py, which queues and forwards. Nothing in
js/camera-new.js has to change for this; what is left is configuration on the exhibition Mac and one real test.

## What is live
- Address: `https://qi-record.shimyeon.workers.dev` (bucket `qi-record`, APAC, 31-day lifecycle rule, hourly sweep).
- `js/qi-config.js` → `QI_DEFAULTS.cloud` is set to it (phones read records and photos from there).
- The write token exists only on Hayeon's Mac, in `~/.qi-cloud.env` (mode 600): `QI_CLOUD_URL=…` and `QI_CLOUD_TOKEN=…`.
  Never print it, commit it, or paste it in chat. If the exhibition runs on another Mac, copy that file there by AirDrop/USB.
- `scripts/start-mac.command` sources `~/.qi-cloud.env` before starting serve.py (commit 380c3c7). Pull first.
- Checked from outside: unknown key → 404 with CORS for the page, wrong token → 401, other origin → 403.

## The path a visit takes (unchanged API)
camera-new.js `cloudPhoto()` / `sendRecord` → `POST /api/cloud/photo|record?k=<key>&v=<visit>[&hold=1]` on serve.py (this
computer only) → `data/cloud-queue/` → `PUT https://…/r/<key>[/photo]?v=<visit>` with the token. Retries while offline.
serve.py also polls `GET /deleted` every 10 min (QI_DELETED_POLL) and deletes its local copy of a visitor's photo.

Worker changes today (no API change, for awareness):
- `cloud/worker.js` now holds only the handler; rules and helpers moved to `cloud/record-lib.js` (the Workers runtime refused
  a main module that exports constants).
- `k/<sha256(key)>` marks a written key; a read of any other key answers 404 after one HEAD (guessing costs nothing).
  The mark leaves with the record (Delete, expired hold, expiry, after the last day).

## To do in the camera session
1. On the exhibition Mac: `git pull`, then start with `scripts/start-mac.command` (it reads `~/.qi-cloud.env`).
   Without the file, serve.py runs its local stand-in and nothing leaves the computer — check which mode you are in:
   `curl -s http://127.0.0.1:8000/api/cloud/status` → `"mode": "cloud"`, `"enabled": true`, `lastError`/`urlError` empty, `queue` 0
   (after a visit `sent` goes up). `"mode": "stand-in"` means the env file was not read.
   admin.html → CLOUD RECORD shows the same (and its on/off switch).
2. One real visit with a phone QR: show the QR to the Aurascope, let it take the photo, then on the phone (mobile data, not
   the venue Wi-Fi, to be sure it reads Cloudflare) the photo appears within a few seconds on me.html.
   Also: a visitor without their own QR (held upload) → scan the on-screen QR within 30 min → the record appears.
   And: Delete on the phone → within ~10 min `localDeleted` in the status goes up (the Mac's copy is gone), and a re-sent upload is dropped (410).
3. Pull the plug test: Wi-Fi off during a visit → status shows queued items → Wi-Fi on → they go out, the phone shows them.
4. Automated check against the real service (uses a throwaway key and deletes it):
   `set -a; . ~/.qi-cloud.env; set +a; python3 tests/cloud-live.py` → ALL PASSED.
   Without the env it runs the same Worker locally in Cloudflare's runtime (`npx wrangler dev`).
5. `bash scripts/check-all.sh` stays green (worker.test.mjs now also checks that guessing never lists the bucket).

## Rules that still hold
Birthday never stored or sent; the key never shown as text; no video or face data stored; visitor data (data/) is never
opened, copied or committed; only QI0 passes are kept by the Worker; Hayeon pushes or approves pushes; commits as
Shim Hayeon <hayeonhayeon0@gmail.com>.
