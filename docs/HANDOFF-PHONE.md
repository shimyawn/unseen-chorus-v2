# Handoff — the visitor's phone page (me.html) and its record service

Written 7 Dec 2026 so that another session can carry on the phone page's UI/UX and backend while the main session works on the
piece itself (the Aurascope and the World). Read this, then `docs/FLOW.md` §3–§6 and `cloud/README.md`.

## What it is, in one paragraph
One page, `me.html`, in three states. **Before** the visit: consent → birthday → an Auravatar → the visitor's one QR. **At the
show**: the QR first, shown to the Aurascope's camera. **After**: "My visit" — every photo taken with that QR, newest first.
The QR is `<page>#<pass>~<key>`: the pass (`QI1-…` from a birthday, `QI0-<stem>-<name>` from clothes) and a 128-bit key that
names the visitor's record. The key is never shown as text. The birthday never leaves the phone.

## Where it lives
- **Live**: https://shimyawn.github.io/unseen-chorus-v2/me.html — GitHub Pages from `main` of `shimyawn/unseen-chorus-v2`
  (public since 7 Dec). A push to `main` deploys in about a minute. `version-new` is the working branch; keep `main` equal to it.
- `js/qi-config.js` — `QI_DEFAULTS.page` (what the QR opens) and `QI_DEFAULTS.cloud` (the record service; **still ''**).
  The phone page ignores `?cloud=` on purpose (security review, 2 Dec).
- Hayeon's portfolio `shimhayeon.com` is on Vercel (not reachable from Claude). To serve the page at `shimhayeon.com/qi`,
  add a rewrite there and change `QI_DEFAULTS.page` — keep the address short: a longer address makes a denser QR.

## Files
| File | What |
|---|---|
| `me.html` | the whole page: markup, CSS (type spec in `docs/TYPE.md`), copy in EN / 繁 / 简 / KO, logic. Test hook `window.__me` |
| `js/pass.js` | `passUrl`, `readQRText`, `newKey`, clothes passes, name cleaning |
| `js/me-qr.js`, `js/qr-link.js` | QR drawing (vendored qrcode-generator, error correction **L** since 6 Dec — keeps version 5) |
| `js/saju.js`, `js/figure.js`, `js/roles.js` | the chart and the Auravatar drawn in the browser |
| `js/record-cloud.js` | the exhibition computer → record (sendRecord / sendPhoto with `{ hold, vid }`) |
| `cloud/worker.js`, `cloud/wrangler.toml`, `cloud/README.md` | the record service (Cloudflare Worker + R2), deploy guide |
| `scripts/serve.py` | the exhibition computer: a queue to the Worker, a stand-in at `/cloud/r/` for offline tests, local photo deletion |

## The record (6 Dec)
- One key keeps every visit made with that QR: `r/<sha256(key)>/<visit>.json` + `p/<hash>/<visit>.jpg`, at most 12 visits.
  A visit is named by the exhibition computer (`?v=<ms seated>`). A visit older than 30 min cannot be overwritten.
- `GET /r/<key>` → `{ v: 2, visits: [record + vid + photo], …the newest }`; `GET /r/<key>/photo?v=<visit>`;
  `DELETE /r/<key>` removes every visit and leaves a tombstone. Held uploads for screen-QR visitors are claimed on first GET
  within 30 min. Everything expires 18 Jan 2027 (HK). PC write token is write-only; no listing.

## Tests (all pass on 6–7 Dec)
- `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/qr-e2e.py /tmp/qr-e2e` — the whole loop: phone QR → simulated
  webcam view decoded by the camera's own reader → seated → photo on the same page → a second visit the next day → a still
  visitor's screen QR scanned off the monitor → delete. Prints ALL PASSED.
- `python3 tests/me-mock-cloud.py 8095 & python3 tests/me-render.py 8095 /tmp/me-renders` — 4 languages × sizes, overflow, QR size.
- `node tests/worker.test.mjs` (19), `python3 tests/cloud_test.py` (24), `python3 tests/serve_test.py` (9).

## Open work for the phone session
1. **Deploy the Worker** (Hayeon's Cloudflare account, `cloud/README.md`), put its address in `QI_DEFAULTS.cloud`, set
   `QI_ORIGIN` (now `https://shimyawn.github.io`), give the exhibition Mac `QI_CLOUD_URL` + `QI_CLOUD_TOKEN`. Until then
   "My visit" says *Your photo will appear here once the record service is connected*.
2. **UI/UX polish** — Hayeon wants the page fully reconsidered. Keep Look B "almanac card" (paper `#F6F4EF`, ink `#141824`,
   EB Garamond / Gowun Batang / Noto Serif HK·SC, Courier Prime captions, thin rules) unless she redirects. Multi-visit
   list (6 Dec) is functional, not yet designed. Consider: the photo as a keepsake card to save/share, the Auradex, 磁场 for
   the chemistry copy in Chinese (her question on 5 Dec; not yet decided).
3. **Avatar-in-QR** (decided as the realistic first step, 6 Dec): the Auravatar large in the middle of the QR, the QR drawn as
   the card's pattern. Needs a higher error-correction level for the covered centre — re-run `tests/qr-e2e.py` and keep 30 cm.
4. **Check-in + avatar matching** (the "magic" option, designed 6 Dec, not built). Phone presses *I'm here*; the pass and key go
   to the Worker **encrypted to the exhibition Mac's public key** (WebCrypto; the public key baked into the page, the private
   key only on the Mac, never in git); the Worker assigns a signature (two colours + a slow breathing rhythm, **≤ 1.2 Hz, smooth,
   no saturated red — photosensitivity**); the phone shows its Auravatar breathing in that signature; the camera samples the
   region near each wrist for 1.5 s and matches against the 1–8 waiting check-ins; on a match the phone gets *Found you* and
   a "Not me" button that cancels the visit and its photo. Lobby entries live 2 minutes, in memory, never logged, no IPs; the
   lobby list needs the Mac's token. Fallback: the small QR stays on the phone screen. Estimate 2–3 days.
5. Notice copy (`docs/NOTICE.md`) contact line is still blank; native review of KO / ZH copy.

## Rules that do not change
Birthday never stored or sent; the key never shown as text; no video or face data stored; visitor data (`data/`) is never
opened, copied or committed; Hayeon pushes or approves pushes; commits as `Shim Hayeon <hayeonhayeon0@gmail.com>`;
docs and code comments in English, replies to Hayeon in Korean.
