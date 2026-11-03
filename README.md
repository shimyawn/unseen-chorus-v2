# Unseen Chorus v2 — Aura & World

> Everyone has an aura of their own. Come closer and you can see it; come together and it becomes a world.

Two screens, one PC, one Chrome. **Step 1 · Aura** (portrait monitor + webcam): come closer, your clothes are read as one of ten spirits (天干 = five elements × yin/yang), your aura blooms around you, and standing next to someone shows what your two spirits make together. Walk away and your aura flies into **Step 2 · World** (projector): a hand-drawn city where you arrive as a resident, are welcomed, sing in the five-element chorus, and finally rise as a star.

Built from Hayeon's previous versions: **CLOSER** (Step 1 look), **v0.4** (Step 1 flow and sound, Step 2 world), **v0.3** (the hand-drawn city). PLAN.md is the design; CLAUDE.md the working rules.

## Run

```bash
python3 -m http.server 8000          # in this folder
```

Open in the **same** Chrome window/profile:

| Page | What |
| --- | --- |
| `http://localhost:8000/world.html` | Step 2 — projector |
| `http://localhost:8000/aura.html` | Step 1 — portrait monitor + webcam |
| `http://localhost:8000/admin.html` | operator page (never shown to visitors) |

Exhibition: `scripts/start-mac.command` or `scripts/start-windows.bat` start the server and both windows in kiosk mode (one Chrome profile, autoplay and camera allowed). Set `WORLD_X` / `AURA_X` to the left edge of each display, `SIDE=left|right` for which edge of the aura screen faces the projection, `EXTRA="&rotate=90"` for a sideways webcam.

## Without a camera

| URL | |
| --- | --- |
| `aura.html?sim=1&stem=壬` | one virtual visitor wearing 壬水's colours |
| `aura.html?sim=2&a=丙&b=甲` | a chosen pair, side by side (see their relation) |
| `aura.html?sim=4&soak=1&debug` | four visitors who come and go by themselves (8-hour test) |
| `world.html?demo=1` | simulated arrivals every 9–15 s |
| `world.html?floorsim=1` | mouse in the bottom strip = someone standing in front of the wall |

Sim controls: mouse = visitor 1, drag the others, `space` = hands up, `+` / `-` = people, mouse leaving the window = visitor 1 leaves.

## Options

| aura.html | |
| --- | --- |
| `?rotate=90` / `-90` | webcam mounted sideways for the portrait monitor |
| `?mirror=0` | no mirror |
| `?model=movenet` | MoveNet instead of MediaPipe (to compare) |
| `?stem=壬` | pin every visitor to one spirit |
| `?side=left` | the projection is on the left |
| `?gl=0` | hide the TouchDesigner particle layer |
| `?bench=1` (with `sim`) | fps for 1–4 people |

| world.html | |
| --- | --- |
| `?max=100` | walking residents before the oldest become stars |
| `?side=left` | arrivals come in from the left |
| `?floor=1` | floor camera (`&floorcam=1` index, `&floorlabel=name`, `&floormirror`) |
| `?bench=1` | PLAN §8-1 table: fps with 0–400 residents (nothing saved) |

Keys (operator): `D` debug panel · `F` fullscreen · aura `1`–`9`,`0` pin 甲木…癸水, `Backspace` unpin · world `A` admin panel.

## Files

| | |
| --- | --- |
| `aura.html` | Step 1: camera, CLOSER aura, reveal card, connections, send |
| `world.html` | Step 2: the city, arrivals, residents, chorus, stars, floor sensing |
| `admin.html` | residents, export, settings, checks |
| `js/elements.js` | the ten spirits, colours, motion, notes, lines, `relation(a, b)` |
| `js/vision.js` | pose + per-person masks + tracking + clothing-colour vote, sim people |
| `js/aura-gl.js` | GPU particles, feedback trails, bloom, rim light |
| `js/audio.js` | Web Audio from v0.4: one timbre per element, C pentatonic |
| `js/channel.js` | link between the windows + arrival message |
| `js/store.js` | IndexedDB residents |
| `js/floor.js` | floor camera presence |
| `js/settings.js` | operator settings |
| `tests/*.test.mjs` | `for f in tests/*.test.mjs; do node $f; done` |

## Privacy

No video, image or face is stored or sent. Only the spirit, colour values, body ratio, a random seed, the time and a pair id cross between the windows and into storage.

## Measured (this Mac, Chrome, 120 Hz)

World 2048×1536, 524 crowd: 3 / 50 / 100 / 200 residents → 120 / 120 / 119 / 98 fps. Aura sim, 4 people: 120 fps, soak min 116 fps, heap 14 MB. Re-measure on the exhibition PC with `?bench=1`.
