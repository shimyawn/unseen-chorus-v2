# World · Version NEW

`world.html` is now the Version NEW paper world, ported from `design/version-new/world-proto.html` (v2). The spec is `BRIEF-2026-11-09.md`, sections B3, B4 and C, in `design/version-new/`. Version B's ink city is still there: `world.html?v=b` redirects to `world-b.html`, which is unchanged.

## What changed from Version B
- **Ground.** Paper `#F6F4EF` replaces the ink city of Seoul. The view is a high oblique (50°, parallel projection), and the colour comes only from people.
- **People.**
  - A **grey crowd** with no aura walks on and off the edges.
  - A visitor is **one grey person who walks in from the bottom edge, lights up for 3 s and takes their aura**, as in Version B's "becomes a grey person". After that they are an aura character:
    - body form = day stem (FORM), with a one-piece wrap patterned by the year element in the month colour;
    - an element face (`drawElementFace`);
    - the month stem as a small familiar beside them, the useful element as a satellite.
  - The in-season tier (旺 / 相) decides how strongly the self's colour shows.
- **Meetings.**
  - One meeting at a time plays large at the **centre stage**, on the line that crosses the wall.
  - Newcomers have priority and come in arrival order (FIFO), waiting on an arc below the stage. With no newcomer, the stage takes two aura-holders near the centre.
  - The first visitor, with nobody to meet, gets a **solo moment**.
  - Elsewhere, overlapping discs show only a faint overlap.
  - Relations are drawn so they can be read:
    - 生: a stream from giver to receiver, and the receiver blooms;
    - 剋: the winner grows and wraps the loser, who shrinks, pales and bows;
    - 比和: the two pulse in step, with one shared ring;
    - 合: the overlap turns the merged colour;
    - 沖: sparks, and they spring apart.
- **Lifecycle.** Aura-holders have a lifetime (25 min) and a cap (60). Past either, the oldest one who is wandering walks out of the nearest edge and is removed. Never one on stage or waiting. Version B's stars are not used.
- **Teaser** (replaces the grand chorus and the title card):
  - 10 s in three parts. Everyone, grey people included, briefly wears a random aura like the poster. Then every aura fades away. Then everything returns.
  - The words, in order: *CLOSER — everybody has their own aura* → *Everyone carries an aura. Most of us never see it.* → *Find the camera. Tell it your birthday. Walk in.* (+ dates, SHIM YEON 심연).
  - It plays only when the queue is empty, the stage is idle and at least 5 min have passed since the last one, or from the operator menu. Nothing interacts while it plays. Arrivals are held and enter after it.
- **No HUD and no words on the wall** except the newcomer's handwritten name (≈7 s), "find me", and the teaser.

## Modules
| File | What |
| --- | --- |
| `js/world-new-art.js` | Palette, soft sprites (hardness ≤ .3), `drawElementFace` (shared with the camera), body forms, patterns, `bodyBitmap` (one cached bitmap per person). Pure drawing. |
| `js/world-new-world.js` | `createWorld({ SAJU, sound, storage, onEvent })`: state, step (fixed 1/30 s), stage and queue, lifecycle, teaser, drawing of the scene, snapshot data. No DOM except canvases, so the simulation runs in node (`tests/world-new.test.mjs`). |
| `js/world-new-ops.js` | The page: channel from the camera, phone relay, admin channel, operator menu, storage, sound adapter, the live loop with watchdog and LOD, deterministic exports (`window.renderKV`). |
| `world.html` | Shell: canvas, operator overlay, `vendor/Tone.js`, `startWorld()`. |
| `world-b.html` | Version B, unchanged. |

## State machines
**Person.**
- grey: `enter` → `wander` → `leave` → gone.
- arrival: `enterNew` (walking in from the bottom) → `convert` (3 s light-up) → `queue` / `go` → `wait` (on the arc) → `go` (to the stage) → `stage` → `exit` → `wander` → `leave` → gone.

**Stage.** `idle` → `gather` (≤ 8 s) → `meet` | `solo` → `part` (1.4 s) → `idle`.
- **Newcomer meetings:** 12 s, or 8 s when 2 or more are waiting.
- **Crowd meetings:** 10 s, cut short (≥ 2 s) as soon as a newcomer is waiting.
- **Partner:** the aura-holder nearest the centre who has not met this person and has not been on the stage in the last 30 s. If nobody fits, the 30 s rule relaxes to 8 s. If still nobody, a solo moment.
- **Queue cap:** with 6 or more waiting, the head of the queue gets a short 4 s solo instead of a meeting, so the queue cannot run away.

**Tempo.** Stage events are quantised to the sound engine's beat (66 BPM): a snap in with a small overshoot, accents on each beat, outer → inner → extras. Wandering stays slow.

## CFG (js/world-new-world.js) and overrides
| Setting | Default |
| --- | --- |
| grey crowd | `greyMin 34` · `greyMax 62` · `totalCap 120` |
| aura-holders | `auraCap 60` · `lifetime 1500` s · `leaveEvery 2` s |
| stage | `meet 12` · `meetBusy 8` · `queueBusy 2` · `queueCap 6` · `solo 7` · `soloShort 4` · `crowdMeet 10` · `idleWait 3` · `partnerCooldown 30` |
| teaser | `teaserLen 10` · `teaserGap 300` · `teaserQuiet 20` |
| snapshot | `snapshotEvery 3` s |

CFG holds the defaults. On load, and at once on admin's `{type:'config', settings}`, `world.applyVnew(settings.vnew)` maps `js/settings.js`'s `vnew` block over them (docs/SETTINGS-NEW.md). Invalid or missing values keep the default. `?cap=N` overrides the cap for testing.

| `settings.vnew` | CFG |
| --- | --- |
| `auraCap`, `totalCap`, `greyMin`, `greyMax`, `queueCap` | same names |
| `lifetimeMin` | `lifetime` = min × 60 |
| `meetSec` · `meetBusySec` · `crowdMeetSec` · `idleWaitSec` | `meet` · `meetBusy` · `crowdMeet` · `idleWait` |
| `teaserEveryMin` | `teaserGap` = min × 60 |
| `teaserQuietSec` | `teaserQuiet` |
| `soundVolume` | Tone.js master volume (falls back to `worldVolume`) |

## Keys and flags
| Key or flag | What it does |
| --- | --- |
| Shift+Alt+O, or hold ` for 3 s | Operator menu |
| 1 (in the menu) | Reset to 0 visitors (press twice within 3 s; clears the snapshot) |
| 2 (in the menu) | Back up: downloads JSON and POSTs it to `/api/backup`. Names, codes, three pillars, term, useful element, created time. No birthdays. |
| 3 (in the menu) | Play teaser |
| status (in the menu) | fps, frame ms, LOD, grey and aura counts, queue, held, stage, teaser, uptime, errors |
| D | Debug panel |
| S | Sound on/off (`js/aura-sound.js`; starts only after this key) |
| N | Test arrival with a random chart |
| `?debug=1` | Debug panel on from the start |
| `?fresh=1` | Ignore the snapshot and start empty |
| `?script=1` | Scripted demo for exports |
| `?fps=0` | No 60 fps cap |
| `?names=0` | No phone relay |
| `?v=b` | Version B city |

## Messages handled
- **`unseen-chorus`** (from aura.html): `{type:'enter', v:'new', id, name, code, no, chart:{year, month, day, term, useful, strong, balance} | null, stem, pairId, …}` (see `enterMessage` in `js/channel.js`).
  - Duplicate ids are ignored.
  - `chart: null` + `stem` → a self only (stem-only path).
  - Version B `{type:'arrival', id, stem, name, code}` is accepted as stem-only.
  - Also `{type:'find', id}` and `{type:'name', id, name}`.
- **Phones (through `scripts/serve.py`, `followNames`).**
  - `name` → rename and show the note.
  - `dance` → "find me": the avatar bounces with its name for ~6 s.
  - `say` → ignored (messages are off in Version NEW, BRIEF B6).
- **Reports to phones** (`tellPhone` → `/api/state` → name.html's `/api/me`, as in Version B):
  - `{state:'world', v:'new', stem, hanja, spirit, name, liveUntil, now:{title}, feed:[], dancing, arriving, onStage, chorus, waiting, teaser, met, lastMet, chart}`;
  - `met`: newest first, at most 5: `[{ name, stem, chart (pillars + term + useful, or null), outer, inner, extra (SAJU.meet output), me: 'A'|'B', at }]`;
  - `waiting`: true while the avatar waits on the arc below the stage;
  - `teaser`: true while the teaser plays;
  - `lastMet`: the short form `{ name, stem, noun, relation }`;
  - sent on arrival, when the meeting starts, after parting (with `met` updated), when waiting starts or ends, when the teaser starts or ends (to every phone still live), and once a second while the phone is watching and live (`settings.liveSec`, 300 s);
  - `met` is kept in the world snapshot (`metList`), so a reload doesn't lose it.
- **`unseen-chorus-admin`.** `hide {id}` → that person walks out · `clear` → reset · `chorus` / `teaser` → play the teaser · `simulate` → a test arrival · `config {settings}`.

## Snapshot (localStorage `closer.world.new`)
- Saved every 3 s: `{v:3, savedAt, t, seen[≤800 ids], people:[{id, name, code, no, chart, created, age, x, y, gifts, met, seed, wide, tall}], queue, arriving}`. A reload restores the aura-holders, the queue and anyone still arriving. No birthdays; the chart holds the three pillars (see open issues).

## Stability
- **Simulation.** Fixed 30 Hz simulation step, drawing capped at 60 fps.
- **Speed.** One cached bitmap per body, a spatial grid for small meetings, bounded sprite and colour caches. Caches are pruned when someone leaves.
- **Level of detail.** Steps up above 13 ms per frame and back down below 7 ms.
- **Watchdog.** A frame error is logged and the last snapshot restored. Three errors within 10 s free the stage only.
- **Arrivals.** Ids are deduped, and arrivals during the teaser are held, not lost.
- **Tests.** `tests/world-new.test.mjs` runs the simulation in node:
  - FIFO order of 5 arrivals in 20 s
  - dedupe and the Version B arrival
  - first-visitor solo
  - snapshot round trip with no birthdays
  - teaser hold
  - find-me and rename by phone code
  - lifecycle over the cap

## Measured (headless Chrome, software rendering, 1920×1080)
- 113 people (67 with auras): draw ≈ 4.8 ms per frame at LOD 0, 60 fps with the page in front.
- Restore after reload: 67 aura-holders and the queue came back.
- The phone dance went through `serve.py` (`/api/phone`) and the avatar danced.
- Six visitors: each phone's `/api/me` showed its `met` entry after parting (e.g. 丁 · 生 · B, with chart). `waiting` was true for those on the arc, and `teaser` was true while it played.
- No page errors. The one 404 in the log is a missing favicon.

## 4K pass (7 Dec 2026)
Hayeon asked for a 4K screen made of fine dots, with deep colour and nothing whitish. At 12:38 she added: auras are orbs of light in 丹靑 pigments, not threads.
- **Sprites at the size they are shown.** Figures of light and crowd figures are painted at the size they appear on the panel (`q` in quarter steps, from `RS`), so nothing is magnified.
  - Each figure has `figureSprite(F, q, { fine: true })` (js/figure.js `o.fine`): a halftone of 1–2 device px dots in the element's pattern (木 upright, 火 chevrons, 土 level bands, 金 rings, 水 waves), plus a hairline contour in the self's deepest colour.
  - The phone and camera don't pass `fine`, so their figures are unchanged.
- **The grey crowd ("not yet")** is a stippled ink figure (`inkCrowdSprite` in world-new-art.js). It stands on a small ink shadow with one hairline ripple, with no pale disc. The dark theme keeps its dusk silhouettes.
- **Discs are aura orbs.** Each avatar's disc is the aura its colour flows from: the day stem's colour at the core, the month stem's colour as the ring, a soft edge and a small light heart (13:03). From a distance it is a smooth glow; up close it is a halftone of fine dots. The colours are deepened (L 36–56) and the centre is never paper white.
  - Size buckets are 128, 256 and 512 px.
  - At most two new orbs or teaser sprites are built per frame (`W.figBudget`).
- **Ripples** are hairline strokes at device pixels, replacing the 128 px ring bitmaps that a 4K panel magnified up to 6×.
- **Depth behind each figure.** Over the field, a pool of the self's deepest colour (`VIVID` at L 24) is multiplied in behind the body, on top of the floor discs, so a figure of light always stands on depth.
- **Field colours.** `VIVID` (world-new-art.js) holds the ten spirits in 丹靑 pigments: deep green, jade, clean red, vermilion, earth yellow, ochre, slate, peony, cobalt and ink. They colour the pools behind the figures. `fieldSources` is unchanged; the ground now belongs to js/aura-ink.js.
- **The teaser.** The grey crowd also wears figures of light. These are shared sprites, one per stem and size, made ahead in quiet frames. The teaser's words are light type over a deep, multiplied glow instead of a paper glow.
- **CPU.** In headless software rendering, `drawScene` without the field takes ≈2.3 ms at 3840×2160, so the CPU cost of these changes is small. Copying the field canvas dominates headless timings, and that copy runs on the GPU on the exhibition Mac.
- js/qi-field.js is left as it was: the main session is replacing it with an orb renderer.

## What remains
- **The real teaser film**, if one is made: the drawn teaser can play it instead (`drawTeaser`).
- **Privacy, for Hayeon**: the snapshot and backup keep the three pillars, which together point back to one birthday. The alternative is to keep only the day pillar + term + useful element + the colours the drawing needs.
- **Collisions.** Wandering people can pass through each other (no avoidance besides the stage).
- **Clock.** After a restore the world clock starts again at 0 (ages are kept).
- **IndexedDB** (`js/store.js`) is not used; localStorage is enough for ≤ 120 people.
