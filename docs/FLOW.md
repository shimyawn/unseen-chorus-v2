# 氣色 · The Colour of Qi — the visit, redrawn (2 Dec 2026)

Replaces the camera-screen parts of `docs/QR-FIRST.md`. Decided by Hayeon on 2 Dec, after a simulated visit (`docs/TEST-CHECKLIST.md` A):
- **one QR** for each visitor, used everywhere;
- **the record is kept**, and it goes **to the page the visitor first got** (their own page), not to a second page;
- the **phone page is rebuilt**: before, at the show, after;
- a visitor without a pass starts by **standing still facing the screen**: a face, close enough, held for a few seconds. The numbers
  are tuned on site with sliders and an overlay (admin.html).

## 1. The visit

| | Phone (`me.html`) | Aurascope (`aura.html`) | World (`world.html`) |
|---|---|---|---|
| **Before** (banner, link shared in advance) | consent → birthday → *your Auravatar* → **your QR**, all within the first screens | — | — |
| **At the show** | opening the page shows **the QR first**, large, with "turn your brightness up" | idle: *Show your QR* — or *stand still and face the screen*; two drawn seats: ① my aura (one QR) ② our chemistry (two QRs) | — |
| | | QR read → greeting → **"Came with someone? Show theirs now"** with a ring that shrinks (`passRead`, 6 s) → pose → 3-2-1 → click | |
| | | reveal (own colour, energies) → for two: STAND CLOSER → the relation in one sentence → *walk this way* | |
| | | no-QR visitors: at the end, **their QR** on screen for a few seconds (same kind of link) | the Auravatar arrives and makes its entrance |
| **After** | the same page now shows **the photo**, the day, who they were read with and how their elements meet, and that the Auravatar entered the world. **Delete** removes it from the cloud at once. | | |

Late second QR (after the ring): *"You're next — wait for this reading to finish."* The QR is remembered for 20 s and starts the
next session when the screen returns to idle.

Total at the screen: aim ≤ 45 s solo (was 50–72 s). Reveal + big reading + card are measured on site and trimmed then.

## 2. The one QR — `js/pass.js`

```
<page>#<pass>~<key>
  page  = qiConfig().page            (js/qi-config.js; default https://shimyawn.github.io/unseen-chorus-v2/me.html — GitHub Pages, 6 Dec)
  pass  = QI1-…  (chart from a birthday, made on the phone)   or   QI0-<stem 0–9>-<name>  (clothes reading, made by the Aurascope)
  key   = 22 base64url characters = 128 random bits (newKey()), made once with the first pass and kept for good
```
- `passUrl(page, pass, key)` makes the text; `readQRText(text)` reads any of: the link, a bare pass, pass~key → `{ pass, key, P }`.
- Everything is after `#`, so the pass and the key never reach a web server log. A phone camera opens the page; the Aurascope reads
  the pass from the same QR.
- The key is the only thing that opens the visitor's record. It is never shown as text, never put in a file name, never logged.
- A visitor who adds a birthday later on their page keeps the same key.

## 3. The record in the cloud — `cloud/worker.js` (Cloudflare Worker + R2), stand-in in `scripts/serve.py`

Base `C = qiConfig().cloud` (e.g. `https://qi-record.<account>.workers.dev`; `''` = the exhibition PC's own stand-in at `/cloud`).

| Call | Who | What |
|---|---|---|
| `PUT C/r/<key>/photo` (image/jpeg, ≤ 600 KB) | exhibition PC only: `Authorization: Bearer <QI_CLOUD_TOKEN>` | the photo (stripped of metadata, ≤ 1080 px) |
| `PUT C/r/<key>` (application/json, ≤ 8 KB) | exhibition PC only (same token) | the record below |
| `GET C/r/<key>` | anyone holding the key | the record + `photo: true/false`; `404` if none |
| `GET C/r/<key>/photo` | anyone holding the key | the photo, `Cache-Control: no-store`, `X-Robots-Tag: noindex` |
| `DELETE C/r/<key>` | anyone holding the key | removes photo and record at once |

Record (v1):
```json
{ "v": 1, "at": "2026-12-10T14:03:00+08:00", "stem": "壬", "name": "Hana", "pass": "QI1-…", "byClothes": false,
  "with": [{ "name": "Jun", "stem": "甲", "relation": "feeds" }], "entered": true, "until": "2027-01-18" }
```
- The token can only write; it cannot read or list. There is no public bucket and no listing call at all.
- A key that does not match `^[A-Za-z0-9_-]{22}$` is refused before storage is touched. Requests are rate-limited per address.
- Everything expires: `until` = last day of the show + 31 days; the Worker refuses anything past it and an R2 lifecycle rule
  deletes it. CORS allows the page's own origin only.
- No birthday and no QI1 pass (its pillars narrow to one date — security review, 2 Dec): records carry only `QI0-<stem>-<name>`. No face colour, no video.
- **Held photos:** a visitor who came without a QR has not been told on a phone. Their photo and record are sent with `hold`; the service keeps them
  for 30 minutes and only the first look from their QR claims them; otherwise they are deleted (hourly cron).
- **Delete is final:** a tombstone refuses any later write for that key; Delete removes every visit at once.
- **Every visit, one QR (6 Dec, Hayeon: "추후 촬영 사진까지 같은 QR에"):** each reading is one visit, named by the exhibition computer
  (`?v=<ms it was seated>`), stored as `r/<hash>/<visit>.json` + `p/<hash>/<visit>.jpg`. Showing the same QR again another day adds a
  visit beside the first (at most 12). A visit older than 30 minutes cannot be overwritten (a leaked QR cannot replace a photo).
  `GET C/r/<key>` answers `{ v: 2, visits: [ …record, vid, photo ], …the newest }`; `GET C/r/<key>/photo?v=<visit>`. The phone page
  lists the visits newest first, each with its photo. Tested end to end by `tests/qr-e2e.py`.
- The partner's name is written into your record only when the partner came with their own QR. A photo taken together goes to both pages.
- On the phone, the service address comes only from the code (`qiConfig({ phone: true })`), never from the link.

Exhibition PC side: the Aurascope posts to its own server (`POST /api/cloud/photo?k=…`, `POST /api/cloud/record?k=…`).
`scripts/serve.py` queues them and forwards to `QI_CLOUD_URL` with `QI_CLOUD_TOKEN` (retries while the venue's internet drops);
without those set it keeps them in its stand-in under `data/cloud/` and serves the same `/cloud/r/…` calls. The local exhibition
record (`data/<day>/`) keeps a short hash of the key, never the key. admin.html: **Cloud record on/off** (the kill switch).

## 4. Aurascope (`js/camera-new.js`, `js/camera-flow.js`)
- **Start without a QR:** a face, at least `dwellFace` of the frame wide, inside the middle `dwellZone`, moving less than
  `dwellMove` for `dwellSec` (default 3 s) → a clothes reading. Sliders in admin.html; `?tune=1` (or the T key) draws the zone, each
  face's size and its dwell ring over the picture.
- **Idle:** two drawn seats and *Show your QR · or stand still facing the screen*. No mention of the space bar (it stays an operator key).
- **Second person:** after the first QR, the seat ② lights with a shrinking ring and *Came with someone? Show theirs now*.
- **The end:** one QR — the visitor's own link. For a QR visitor it is the one they already hold, so the screen says *Your page
  will have your photo* and shows no new code; for a clothes visitor, their new link, shown ~12 s.
- Wording: one name per stem everywhere (`docs/GLOSSARY.md`); the pair sentence wraps inside the screen; text stays off the body.

## 5. Phone page (`me.html`, static, hosted for phones)
- `#<pass>~<key>` in the address or the saved pass → straight to **At the show** (the QR) or **After** (when the cloud has a record).
- **Before:** title → consent (numbered, honest about the photo) → birthday + optional name → a short reading → **your QR** in view
  without scrolling. The long card (five elements, who to look for, Auradex) moves to *More about your aura*.
- **After:** photo (save), the day and place, *read with Jun — your water feeds Jun's tree*, *your Auravatar entered the world*,
  **Delete my photo and record**, *Forget me on this phone*.
- Four languages and the type system as now (`docs/TYPE.md`).

## 6. One way through, for a QR and for standing still (2 Dec, evening)

Hayeon: "딱 얼굴 인식 되면 잠깐 기다리게 한 다음 아우라를 슈우우 하고 보여주는데 너는 어느 계절에 태어난 뭐고 … 음성+자막으로 … 너만의 아우라야
하고 보여주고. 걸어가게 하고." · "아우라가 수많은 빛의공(블러공)의 합" · "2명이 같이 섰을 때" · "QR스캔했을 때도 … 대기-신호-넘어가기".

| Step | What happens | QR | Standing still |
|---|---|---|---|
| **Wait** (idle) | SHOW YOUR QR · or stand still, facing the screen | QR read | a face close and still for 3 s, a ring fills around it |
| **Signal** (`reading`) | *Hello, Hana.* / *There you are.* (voice: "There you are.") — the second seat with its shrinking ring | 6 s; a friend shows their QR | 3 s; a friend standing still joins (half the wait), and the signal starts again for two ("There you are — both of you.") |
| **Bloom** | the aura arrives as ~64 blurred balls of light per person, flying out of the heart on curved paths and landing as the aura; a soft flash first; *YOUR AURA IS COMING* | 3.6 s (4.2 s for two) | same |
| **Blessing** (`bless`) | voice + captions, one line at a time, the line before faint above it, a dot per line | "You were born in spring, and you are a vine in blossom." (the season of the birth term) | "You carry spring in you. You are a vine in blossom." (the season of the element of the colours you wear — never "born") |
| | then: where your side of the sky is (五方) → who cheers for you (用神, or the element that feeds yours) → what keeps you → what you can do → **"This is your own aura."** | | |
| **Two** | "You, on the left —" (a label above that head, that aura brighter, the other dimmer) → their season → their power; the same for the right; then their relation ("One of you quietly feeds the other…") while a stream of both colours crosses between them; "These are your own auras — and the light between you." | | |
| **Photo** | "Let's keep it. One photo." / "One photo, together." → 3-2-1 → the photo with the aura on → Got you. | photo to their page | photo held 30 min; their QR on screen |
| **Auravatar** (7 Dec) | right after the photo (`card`): the camera picture fades to paper and **the visitor's own silhouette becomes their Auravatar** — a dense figure of fine dots in their spirit's colours that moves exactly with them (trail and scatter when they move, a quiet grid when still); their head becomes the element face the world gives them; *YOUR AURAVATAR · MOVE — IT MOVES WITH YOU*. Two people: two figures, each their own colours, and while they stand close a stream of both colours flows between their hearts, the giver's colour leading | the QR visitor's photo is already on their page | their QR stays on screen; no dots cross it |
| **Walk** | "Now, walk this way. Your aura goes first." — the dots stream out of the figure toward the world; leaving the frame sends them (with `?avatarfx=0`: the older hopping Auravatar born from the heart) | no QR at the end | their QR + *scan it first (30 min)* |

**The face in the Auravatar phase (7 Dec).** The rule so far was "no light ever crosses a face". The photo is taken before this phase and is
unchanged. In this phase the person deliberately becomes their Auravatar, so the camera picture fades to paper (`?ghost=0.1` of it stays),
a soft paper oval covers the real face, and the element face (`drawElementFace`, the same picture as on their character in the world) sits
there; the dots keep off it. So nothing is lit on a face: the face is replaced by the Auravatar's own. `?avatarface=0` keeps the head as dots.

**The empty screen (7 Dec).** With nobody in front of the camera the screen is the field of qi (`js/qi-field.js`): tens of thousands of fine
threads in the ten spirits' deep colours, and one colour (or two, *with a friend*) rising from the floor and coming closer. The moment
anyone is seen it is gone within a quarter of a second and the camera picture returns, so no coloured light sits on a face. `?field=0` turns it off.

Lines: `js/bless.js` (101 lines: 40 birth-season, 10 colour-season, 30 place/keeps/power, 5 cheering, 6 relations, 10 shared). Voice:
`scripts/bless-voice.py` → `assets/bless/*.m4a` (Kokoro bf_emma, the pre-show's voice; 1.7 MB). Captions are timed by `assets/bless/index.json`, so the
screen keeps its pace even if a sound will not play. The keypad path (operator) keeps its older steps.
