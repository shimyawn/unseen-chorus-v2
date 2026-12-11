# The Auraverse — phones walk in one garden (11 Dec 2026)

Hayeon, 11 Dec: "폰QR로 접속한 사람들은 메타버스 세계관으로 앞뒤로 돌아다니면서 서로 궁합 확인하고 자기에게 부여된 스킬로 사람들 서로 힐링시켜주고 다니는 그런 기능 … 디플로이까진 하지 말고 바로 구축 시작해봐."

**Status: built on branch `auraverse`, merged into `version-new` on 12 Dec (it replaced the earlier polling plaza), tested locally, NOT deployed.** The live
Auradex shows no way in until `QI_DEFAULTS.plaza` (js/qi-config.js) holds a `wss://` address.

## What a visitor does
1. On their Auradex (me.html, the Aura tab) a block under the QR: *Everyone who came today is in one garden… — Walk in the Auraverse →*.
   It opens `plaza.html#<their pass>`. The pass stays on the phone, as in the QR.
2. They arrive near the middle of a paper garden (the World's look: paper `#F6F4EF`, the Auravatar from js/figure.js, a pool of light
   under each person, the floor shortened as at 50°). Everyone in the room is there, with their name.
3. **Walk:** tap the ground. **Look:** tap someone → a card: their spirit (stem + element, e.g. 癸水), what the two of you are
   (js/chemistry.js + js/figure.js `interactionOf`, the same words as the Auradex), what your gift does for them, and a question
   to ask if you meet (js/gifts.js).
4. **Give:** each person's skill is their element's gift — Wood *growth*, Fire *joy*, Earth *steadiness*, Metal *clarity*,
   Water *rest* (docs/CHEMISTRY-LOGIC.md §1). Stand close (the dashed ring) and press *Give rest*. Motes arc from you to them,
   their light rises, and their phone says *Mina gave you rest* with a question to carry (*How do you rest when you are truly tired?*).
5. **Light:** everyone arrives at 30. Gifts and the five **groves** raise it. A grove (the Grove, the Hearth, the Field, the Stones, the Pond)
   fills you slowly only if your chart lacks its element or asks for it (用神), and only up to 60: the rest only other people can give.
   At 100 you are **in full bloom**: a burst everyone sees, and *4 people brought you here*.

6. **Two views** (12 Dec: *"만나면 줌인하되 기본 이동시에는 맵뷰/하이앵글뷰로 전지적시점처럼"*): walking, the camera is high and far,
   a map of about 1400 floor units across seen almost from above (figures drawn larger than life so they stay readable), with faint
   paths between the groves. Stand still next to someone (or let them, or a spirit, walk up to you) and the camera comes down close
   (about 440 across, ~50°) on the two of you, and their card opens. Tapping someone far away opens their card and walks you to them;
   the camera comes down when you arrive. Tap the ground to walk on: the map comes back. Close a card and no card opens by itself
   until you walk again (or 25 s), so you can stand in a crowd and talk. A small *Close up / Map* button switches by hand.
7. **Spirits** (12 Dec: *"NPC도 좀 넣어주면 좋겠고"*): five NPCs, one per grove — Sprout 乙木 (the Grove), Ember 丁火 (the Hearth),
   Loam 己土 (the Field), Chime 辛金 (the Stones), Mist 癸水 (the Pond); KO 새싹, 불씨, 흙, 방울, 안개. They wander near home, walk up to
   visitors within 520 units of their grove, give their gift with one spoken line (*Rest. Nothing to hurry for.*), and have the same
   card as a person (chemistry, gift, question). They give more slowly (every 8 s, the same person every 45 s) and only up to 80:
   full bloom still needs people. Their own light fades back to 35 unless people give to them: what each asks for (用神) is the
   element that feeds theirs, so tending a spirit is something to do together. They do not count as people or take a place in a room,
   and they stand still when nobody is there.
8. **Words** (12 Dec: *"접속한 모든 사람이 볼 수 있는 채팅"*): a line at the bottom, *Say something to everyone…*. A line goes to everyone
   in the room: a bubble over the speaker's head for 7 s and a log of the last four lines (gone after 30 s). On anyone's card,
   *Hide their words* hides that person's words on this phone only.

Only healing. Nothing harms, nobody loses, there is no ranking. A gift is never refused for being the "wrong" element: it is only smaller.

## How strong a gift is (cloud/plaza-lib.js `giftOf`, first match)
| Kind | When (giver A → receiver B) | B gains |
|---|---|---|
| needed | A's element is B's useful element (用神) | +18 |
| union | A and B are a 天干合 pair | +12, A too |
| feeds | A's element feeds B's (生) | +12 |
| missing | B's chart holds none of A's element | +10 |
| same | the same element (比和) | +8, A too |
| shapes | A's element shapes B's (剋) | +6 |
| gentle | anything else | +5 |

The giver always gets +2 (giving warms you too). Limits: one gift every 5 s; the same person again after 40 s; within 170 floor units.

## Privacy
- What leaves the phone: the **name** (cleaned, ≤ 12), the **three stems** (day, month, year), the **useful stem**, strong/gentle,
  and **which of the five elements the chart holds (yes/no)**. Never the branches, the solar term, the pass, the key or the birthday:
  stems alone do not point back to a date (the record's own rule keeps the pillars out for the same reason).
- Words (since 12 Dec): one chat line goes to everyone in the same room and is not stored or logged anywhere — no history, so a phone
  that comes in later sees nothing said before. At most 80 characters, one line every 3 s. The server masks links, web addresses,
  e-mail addresses, @handles and phone-like numbers (7+ digits) as `···`, and a few strong swear words (EN/KO) as dots; a line that
  is nothing but a mask is dropped. Each phone can hide one person's words. This is a light filter, not moderation: someone on site
  should know the garden has open words (see "To open it").
- Nothing is stored. A room lives in a Durable Object's memory and is empty when the last phone leaves. Workers logs are off.
  No address is read or kept. A phone silent for 5 minutes is let go.
- Only the page's own site can open a socket (`QI_ORIGIN`); `PLAZA_DEV=1` lets localhost in for tests and is "0" in the config.

## Load
- 40 people per room, 12 rooms (480 at once). A full room answers `full`; the phone tries the next one.
- Messages are small: walking sends one `go` per tap (the target), and every phone walks the same path itself, so nothing is sent per frame.
  In the crowd test a phone received ~16 KB over its whole visit.
- At most 12 messages a second from one phone; more are dropped. Spirits add a `go` every 6–22 s each and a gift now and then.

## Files
| File | What |
|---|---|
| `cloud/plaza-lib.js` | the room's rules, no network: join, the look, walking, gifts, groves, bloom, limits. Shared by the page (`giftOf`) |
| `cloud/plaza-worker.js` | the Worker + the `Plaza` Durable Object (one per room); `/plaza?room=N` (WebSocket), `/health` |
| `cloud/plaza.wrangler.toml` | a separate Worker, `qi-plaza`: no R2, no secrets, `PLAZA_DEV = "0"` |
| `plaza.html` | the phone page: canvas garden, card, gifts, toasts; EN and KO (中文 falls back to English for its own few lines; the chemistry and gift texts are in 中文) |
| `me.html` | the way in (Aura tab), only when `QI_DEFAULTS.plaza` is set (or `?plaza=` on localhost) |
| `js/qi-config.js` | `QI_DEFAULTS.plaza: ''` — closed |
| `tests/plaza-lib.test.mjs` | the rules (in `scripts/check-all.sh` with the other unit tests) |
| `tests/plaza-crowd.mjs` | 60 phones against a running server: rooms, a gift at both ends, a bloom, leaving, the wrong site refused |
| `tests/plaza-bots.mjs` | wandering visitors who give and talk now and then, to see the garden alive |

## Try it on this Mac (nothing goes online)
```
cd ~/Downloads/CLOSER/01_code_version-new/cloud && npx wrangler dev -c plaza.wrangler.toml --var PLAZA_DEV:1 --port 8791
cd ~/Downloads/CLOSER/01_code_version-new && python3 scripts/serve.py 8093       # or python3 -m http.server 8093 --bind 127.0.0.1
node tests/plaza-bots.mjs ws://127.0.0.1:8791 8 900        # optional: eight wandering visitors
```
(`scripts/serve.py` serves the page the way the exhibition computer does: `plaza.html` and `cloud/plaza-lib.js` are on its phone allowlist.
The room server is a WebSocket Worker, so a venue without internet would need `wrangler dev` running on the computer and `?plaza=ws://<its LAN address>:8791` —
the page accepts that only from a private address; the normal way in is the deployed `wss://` address in `QI_DEFAULTS.plaza`.)
- The page's own lines are in EN · KO · 繁體 · 简体 (the Auradex's `qi-lang`); the chemistry, gift and scene texts are en / ko / zh.
Open `http://localhost:8093/plaza.html?plaza=ws://127.0.0.1:8791&demo=丙&u=壬&name=Me` (or the Auradex:
`http://localhost:8093/me.html?plaza=ws://127.0.0.1:8791#<a pass>` → Aura tab → *Walk in the Auraverse*).

## To open it (only when Hayeon decides)
1. `cd cloud && npx wrangler deploy -c plaza.wrangler.toml` (Durable Objects on the free plan use `new_sqlite_classes`, as configured).
2. Put `wss://qi-plaza.<account>.workers.dev` in `QI_DEFAULTS.plaza` (js/qi-config.js), merge into `version-new`, and push `main`
   (GitHub Pages). Until then the live Auradex is unchanged.
3. The notice (docs/NOTICE.md and the page) should add one line: in the Auraverse others see your name, your spirit and what you say;
   nothing is kept. With open words, decide who watches the garden during opening hours (a phone in the room is enough) — or switch
   words off before opening if that is not wanted.

## Not done yet / open
- The projected World does not show the garden's gifts. A natural next step: a gift in the Auraverse sends a faint stream between the two
  Auravatars on the wall (the World already shows *find me* from phones).
- People pass through each other; the garden has no objects beyond the five groves and the drawn paths.
- Bubbles of people standing close can overlap. No way yet to report someone to the room's host, and no switch to turn words off
  without a code change.
- A native read of the Korean and the Chinese (the page's own lines were written by Claude, 12 Dec).
- Sound is off on the phone (the World's sound engine could give each gift its relation's shape).
- A real test on phones over mobile data, and on the venue Wi-Fi.
