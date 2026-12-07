# 氣色 · 기색 · The Colour of Qi

> Everybody has their own aura. Come closer and you can see it; come together and it becomes a world.

An installation by Shim Yeon (심연) · MFA Creative Media, CityU · CMC, 10 – 18 December 2026. Until 27 Nov the title was CLOSER; before that, Unseen Chorus.
Folder and window names still say CLOSER on purpose (`scripts/start-mac.command` finds the windows by title).

*This page was brought up to date on 2 Dec 2026 (the visit redrawn: `docs/FLOW.md`); the 27 Nov section below is kept as it was. The day-by-day record is `PROCESS-LOG.md` (one folder up, in `02_design/`).*

## The four things

| Name | What it is | File |
|---|---|---|
| **Aurascope** | The portrait screen with a camera. It shows you your aura and, at the end, your Auravatar. | `aura.html` · `js/camera-new.js`, `js/camera-flow.js`, `js/camera-aura.js` |
| **Auravatar** | The figure of light your chart gives: one of ten forms, coloured by the whole chart. | `js/figure.js` |
| **World of Auravatars** | The projection. Grey people become Auravatars as visitors enter; each makes an entrance, meets others at the centre. | `world.html` · `js/world-new-world.js`, `js/roles.js` |
| **Auradex** | The phone. Before the visit: your Auravatar and your pass. After: your photo and who you met. | `me.html` (before) · `name.html`, `keep.html` (after) |

Words, in English, Korean and Chinese: `docs/GLOSSARY.md`.

## Where it stands (2 Dec)

The visit was walked through with a simulated visitor (`scripts/flow-sim.py`, `docs/TEST-CHECKLIST.md` A) and redrawn — **`docs/FLOW.md`** is now the plan:
- **One QR per visitor**, a link `page#pass~key`. A phone camera opens the visitor's own page; the Aurascope reads the pass from the same QR. A visitor who already shows a QR gets no second code at the end; anyone else gets their own link on screen.
- **The record goes to the visitor's own page.** The Aurascope hands the photo and a small record to `scripts/serve.py`, which sends them to a Cloudflare Worker (`cloud/worker.js`, deploy guide `cloud/README.md`) or keeps them in its stand-in at `/cloud`. The key (128 random bits) is the only thing that opens a record; nothing is listed; everything expires 18 Jan 2027; the local log keeps a hash of the key, never the key. admin.html: **CLOUD RECORD** switch.
- **No QR? Stand still.** A face, close enough and still for 3 s, starts a reading by the colour of the clothes. Tune on site: admin.html **STAND STILL** sliders, `aura.html?tune=1` (or `Shift+Alt+V`).
- **Two seats**: after the first QR, *Came with someone? Show their QR now* with a shrinking ring. A QR shown during someone else's reading waits its turn ("you're next").
- **The phone page is rebuilt** in three states — before, at the show (the QR first), after (photo, who you were read with, delete) — see `me.html`.
- One noun per stem on every screen (壬 *the ocean*).

Still to do by Hayeon: deploy the Worker and host `me.html` (both need her accounts), print the notice (`docs/NOTICE.md`), rehearse a real phone at the real camera, and tune *stand still* on site.

## Where it stands (27 Nov)

Decided at and after the mid-term:
- **Bright by default.** `world.html` opens on paper; `?theme=dark` is the black ground. The Aurascope was already light.
- **QR first.** Visitors make their Auravatar on their own phone and bring a **pass** — a QR that carries the chart, never the birthday. No network is needed between phone and exhibition PC. Plan: `docs/QR-FIRST.md`.
- **The venue is open**: a dark room, or the lobby with two TVs (the professor's preference).

Built and working:
- `me.html` — two lights open the page; English, 繁體, 简体, 한국어; consent before the birthday; the result as an almanac card (name and number, the moving Auravatar, three words, what you do in the world, five elements, who to look for, the Auradex with one of ten filled) ending in the pass. Type is set per language: `docs/TYPE.md`.
- The Aurascope's reveal: the aura arrives in order inside a round field around the person (own colour, light on the outline, the other energies as blur balls), a few dots of your own colour on the cheeks, the reading two thirds down the screen, then the Auravatar is born from the heart and goes toward the world. While waiting, the camera picture is shown as it is.
- The world: each newcomer's entrance shows what their stem does and the crowd answers (`js/roles.js`: 癸 darts and parts the crowd, 丙 throws beads of light to sixteen people…). `world.html?demo=30` opens with sample Auravatars.
- **The Aurascope reads a pass**: hold the phone's QR up to the camera and the person nearest to it is seated with the chart and name it carries — no space bar, no choosing, no keypad. A second pass within six seconds makes a pair. (`js/pass-reader.js`: Chrome's BarcodeDetector on macOS, `vendor/jsqr.js` elsewhere · `CameraFlow.pass` · test hook `window.__pass(text, 0.5)`.) The space bar and keypad still work.
- The pre-show film, eighth cut (`preshow.html`, `scripts/render-preshow.py`), the poster (`poster.html`), the title as a transparent logo (`logo.html`).

Not built yet:
- A rehearsal of the pass with a real phone and the real camera (distance, screen brightness, a cracked screen, two people). The reading itself is built: see below.
- The Auradex does not collect the other nine. The empty places on `me.html` are a promise.
- The printed notice for visitors; a consent line for people who come without a pass; a date on which the record is deleted.
- The world's backup still keeps each visitor's three pillars (enough to narrow a birthday to a few days). To change, or to say plainly.
- `me.html` is not on the internet yet (planned: shimhayeon.com, with a visitor count).

Never seen on real hardware since these changes: a real face at the Aurascope, a real phone on `me.html`, the exhibition PC's frame time.

## Run

```bash
python3 scripts/serve.py 8080         # in this folder
```

| Page | What |
|---|---|
| `http://localhost:8080/aura.html` | Aurascope — portrait monitor + webcam (`?sim=1&pad=1` for a simulated person and the keyboard as keypad) |
| `http://localhost:8080/world.html` | World of Auravatars — projector (`?demo=30` sample crowd · `?theme=dark` · N = a random arrival) |
| `http://localhost:8080/me.html` | the phone page before the visit |
| `http://localhost:8080/admin.html` | operator page (never shown to visitors) |
| `http://localhost:8080/preshow.html` · `poster.html` · `logo.html` | the film (click for sound), the poster, the title lockup |

Both exhibition windows must be in the **same** Chrome profile. Operator keys: `docs/OPERATOR-KEYS.md`. Running a day: `docs/OPERATIONS-NEW.md`.

## Privacy

- No video, skin tone or voice is written to disk or leaves the computer. The birthday is used to work out the chart and is not kept; with a pass it never leaves the visitor's phone.
- One photo per visitor is kept in the exhibition's record (`data/`, never in git, never reachable from phones) and can be deleted from the phone. `admin.html` can turn the keeping off.
- `data/` is not to be opened, copied or shared when working on the code.

## Documents

`docs/QR-FIRST.md` the new way in · `docs/GLOSSARY.md` the words · `docs/TYPE.md` type on the phone page · `docs/CAMERA-NEW.md`, `docs/WORLD-NEW.md` how the two screens work · `docs/CHEMISTRY-LOGIC.md` pairs · `docs/PRESHOW-CRAFT.md`, `docs/PRESHOW-STORYBOARD.md` the film · `docs/WEB-MAPPING.md` projection mapping in the browser · `VERSIONS.md` how to go back · `CLAUDE.md` working rules.

Tests: `node tests/pass.test.mjs`, `node tests/world-new.test.mjs`, and the others in `tests/`.

---

*What follows describes the build before 27 Nov (Version NEW with the keypad). The keypad way in still works beside the pass.*

## Version NEW in short (9 – 20 Nov)

- **The poster's world.** Paper `#F6F4EF`, fine soft particles, one palette for the ten spirits. Type: Instrument Serif italic for the voice, IBM Plex Mono for small labels, Inter.
- **A birthday becomes three pillars.** Year, month and day, plus the solar term of birth (`js/saju.js`). The hour is not asked. Stems are the person and what they carry: the self, one hand (month stem), the other hand (the useful element), something worn (year stem). Branches are the surroundings, and the solar term is the ground. On the camera screen the face is always clear.
- **The camera screen** asks the name and the birthday, says *stand easy, the way you feel most like yourself*, takes the photo, builds the aura, and shows the QR. Two people apart each have their own aura; when they come close, the auras connect and their meeting plays.
- **The world** (50° high angle) has a grey crowd: people without an aura yet. When a visitor enters, a grey person walks in and lights up as them, then goes to the centre to meet someone, large and on the beat. Elsewhere, meetings stay small. A queue, a lifecycle, a teaser and a hidden operator menu (Shift+Alt+O) keep it running all day: see [docs/OPERATIONS-NEW.md](docs/OPERATIONS-NEW.md).
- **Sound**: one key, one room, one pulse (`js/aura-sound.js`). The element is the material, the day branch's animal is a rhythm.
- **The phone** (`name.html`) shows the name, the photo, *you, in the world* (the avatar), a short reading of why the aura looks the way it does, *find me*, who you met at the centre, and an invitation to come back with someone.
- **The design** behind all this is in `design/version-new/`: `BRIEF-2026-11-09.md` (Hayeon's instructions and every decision), `PLAN-VERSION-NEW.md`, `PROCESS-LOG.md`, `aura-logic.html`, `moodboard.html`, `storyboard.html`, `sound-demo.html`. Settings: [docs/SETTINGS-NEW.md](docs/SETTINGS-NEW.md).

Running it is the same as Version B (below). The record and the phones work the same way, with the Version NEW additions described in *The record* and *Phones*.

---

*Version B, for reference:*

Built from Hayeon's previous versions: **CLOSER** (Step 1 look), **v0.4** (Step 1 flow and sound, Step 2 world), **v0.3** (the hand-drawn city). PLAN.md is the design; CLAUDE.md the working rules.

## Run

```bash
python3 scripts/serve.py 8080         # in this folder
```

Open in the **same** Chrome window/profile:

| Page | What |
| --- | --- |
| `http://localhost:8080/world.html` | Step 2 — projector |
| `http://localhost:8080/aura.html` | Step 1 — portrait monitor + webcam |
| `http://localhost:8080/admin.html` | operator page (never shown to visitors) |

## Exhibition

`scripts/start-mac.command` / `scripts/start-windows.bat` start a local server and both windows in kiosk mode in **one** Chrome profile (`~/.unseen-chorus-profile`, which also keeps the residents between days). They refuse to start twice, and refuse a port held by another program. `scripts/admin-mac.command` / `admin-windows.bat` open admin.html in the same profile (close it with Cmd/Ctrl+W).

- `WORLD_X` / `AURA_X`: left edge of each display; `SIDE=left|right`: which edge of the aura screen faces the projection; `EXTRA="&rotate=90&cam=Logitech&sink=USB"` for a sideways webcam, a named camera and a named speaker. Defaults (7 Dec): World on the left at x = 0, Aurascope on the right at x = 1920, `SIDE=left`.
- First run: allow the camera once in the aura window (the profile remembers it).
- macOS: System Settings › Desktop & Dock › **Displays have separate Spaces** ON. If both kiosk windows open on one screen, quit, open the aura page without `--kiosk`, drag it to the monitor, press F. Windows: Win+Shift+Arrow moves a window to the other screen. Set screen / sleep to **Never**.
- Offline: MediaPipe, its wasm, the pose model and the fonts are in `vendor/` (loaded first; CDN only as a fallback), so no internet is needed. `?model=movenet` still needs tfhub.dev, which no longer serves the model — MediaPipe is the exhibition model.
- If the camera disconnects or the GPU resets, the aura page reloads itself.

## Birthday keypad

Visitors press their birthday on one device beside the screen. Anything that types digits works; only the keys below are read, in whichever window has focus.

- **Stream Deck:** in the Elgato app, set up keys with the System → Hotkey action: `0`–`9`, plus `Backspace`, `Esc` and `L` (lunar), and label them. Leave the app running.
- **USB number pad:** works as it is. `.` clears, `/` or `*` is lunar.

`aura.html?pad=0` turns it off. Waiting times are in admin.html. Operator keys are now `alt+1`…`alt+0` to pin a spirit and `alt+backspace` to unpin.

## Phones

The reveal card shows a QR code. A phone on the **same Wi-Fi** opens `name.html`, and the typed name replaces the automatic one. If the phone can't connect, nothing breaks: the automatic name stays.

- Phones can reach only the name page and send a name; everything else answers this computer only. To close it completely: `python3 scripts/serve.py 8080 127.0.0.1`.
- Turn **VPN off** on the exhibition computer (or allow local network access in it), and allow Python if the firewall asks. The server warns about a VPN when it starts, and prints a line when a phone opens the page or sends a name. Wi-Fi that isolates devices (many guest networks) blocks phones: use a hotspot and set `?wifi=name`.
- If the wrong address appears in the QR: `UC_PHONE_IP=192.168.x.x python3 scripts/serve.py 8080`.
- Typed names are personal data: they appear on the wall and in admin exports. "Clear all residents" in admin removes them. Reset a bad name with "Reset name".
- **Version NEW:** the phone page draws the visitor's avatar and reading from what the camera tells it (the three pillars and the solar term; never the birth date), and shows who they met at the centre if the world reports it. Version B's messages are off by default (`MESSAGES` in name.html).

## The record

The server writes the exhibition's record as it happens to `data/<day>/`: `visitors.csv`, `summary.json`, `photos/`, `visitors.jsonl`. admin.html shows the numbers. `data/` is not in git.

**Version NEW** adds two columns, the solar term of birth and the element balance, and keeps the world's operator backups in `data/<day>/backups/`. The three pillars are kept only with `UC_KEEP_PILLARS=1` or the admin switch: together they point back to one birth date. The birth date itself is never kept.

For a second copy, start the server with a USB drive or synced folder:

`UC_BACKUP_DIR=/Volumes/USB/unseen-chorus python3 scripts/serve.py 8080`

`UC_DATA=/some/folder` moves the main copy. Photos stop being kept when under 2 GB of disk is free. Tell visitors photos are kept: in the exhibition text and on the phone page. Delete the folder when the agreed period ends.

## Speech model

Only for `?voice=1`. The speech model is not in git. Once, while online: `sh scripts/get-speech-model.sh`. Allow the microphone once on the aura screen, as with the camera; a Mac or PC with a GPU reads a sentence in about 1.3 s, and without one the piece may be too slow to wait for. It fills `vendor/`, and copying the folder carries it to the exhibition PC. Without it the piece runs on colour alone.

## Without a camera

| URL | |
| --- | --- |
| `aura.html?sim=1&stem=壬` | one virtual visitor wearing 壬水's colours |
| `aura.html?sim=2&a=丙&b=甲` | a chosen pair, side by side (see their relation) |
| `aura.html?sim=4&soak=1&debug` | four visitors who come and go by themselves (8-hour test) |
| `world.html?demo=1` | simulated arrivals every 9–15 s |
| `world.html?wallsim=1` | mouse in the bottom strip = someone at the wall. Stand still 3 s = your character comes · `space` = hands up · `w` = a second visitor (both hands up = chorus) |
| `aura.html?sim=2&a=丙&b=甲&pad=1&debug` | the birthday keypad: the keyboard is the keypad |
| `aura.html?sim=2&a=丙&b=甲&voice=1&debug` | the spoken birthday option: `b` or `window.__aura.hear('March 12 1995')` stands in for speech |
| `aura.html?sim=1&stem=庚&accent=1` | a grey shirt with a coloured band: the accent colour names the spirit |

Sim controls: mouse = visitor 1, drag the others, `space` = hands up, `s` = smile, `+` / `-` = people, mouse leaving the window = visitor 1 leaves.

## Options

| aura.html | |
| --- | --- |
| `?rotate=90` / `-90` | webcam mounted sideways for the portrait monitor |
| `?mirror=0` | no mirror |
| `?model=movenet` | MoveNet instead of MediaPipe (to compare) |
| `?stem=壬` | pin every visitor to one spirit |
| `?side=left` | the projection is on the left |
| `?gl=1` | the earlier fire-like particle layer, to compare |
| `?soft=0` | the earlier warm glow instead of the swaying blur |
| `?cam=Logitech` | pick the webcam by name (when a floor camera is also plugged in) |
| `?sink=USB` | send this screen's sound to a named speaker (also on world.html) |
| `?bench=1` (with `sim`) | fps for 1–4 people |
| `?fps=0` | remove the 60 fps cap (also on world.html) |
| `?namelang=ko` | automatic names in Korean (also on world.html) |
| `?wifi=GalleryGuest` | tell visitors which Wi-Fi to join for the name QR |
| `?names=0` | no QR and no typed names (also on world.html) |
| `?pad=0` | no birthday keypad: the colour reading alone, at once |
| `?voice=1` | spoken birthdays with the microphone and face model (off by default, needs the speech model) |
| `?smile=1` | the smile score alone, so a smiling visitor's character walks smiling |

| world.html | |
| --- | --- |
| `?max=300` | walking residents before the oldest become stars |
| `?night=0` | the chorus without the fall to night |
| `?wall=1` | camera above the wall looking at visitors (`&wallcam=1` index, `&walllabel=name`, `&wallmirror=0`) |
| `?side=left` | arrivals come in from the left |
| `?floor=1` | floor camera (`&floorcam=1` index, `&floorlabel=name`, `&floormirror`) |
| `?bench=1` | PLAN §8-1 table: fps with 0–400 residents (nothing saved) |

Keys (operator): `D` debug panel · `F` fullscreen · aura `alt+1`–`alt+9`,`alt+0` pin 甲木…癸水, `alt+Backspace` unpin · world `A` admin panel, `C` chorus now.

## Files

| | |
| --- | --- |
| `aura.html` | Step 1: camera, CLOSER aura, reveal card, connections, send |
| `world.html` | Step 2: the city, arrivals, residents, chorus, stars, floor sensing |
| `admin.html` | residents, export, settings, checks |
| `auras.html` | all 10 auras side by side |
| `js/aura-soft.js` | the swaying blur and the ten floating motifs |
| `effects.html` | all 15 relation effects, on loop |
| `js/relation-art.js` | the 15 drawn effects, shared by both screens |
| `name.html` · `js/stories.js` | the visitor's phone page: who they are, photo, enter, live status, find me, message, name |
| `js/birthday.js` · `js/keypad.js` | birthday → day stem, and the keypad's rules |
| `js/voice.js` · `js/speech-worker.js` | optional spoken birthday, on this computer |
| `js/names.js` · `js/qr.js` | name rules and QR codes, no internet needed |
| `js/traits.js` | movement and colour → automatic name, colour words, why this spirit |
| `js/lifecycle.js` | stages of a resident, stars, who gets a voice |
| `js/world-city.js` | the town, baked once in black ink: modern Seoul, river, bridges, hills |
| `js/world-social.js` | encounters, waking the grey |
| `js/world-spirits.js` | what each of the ten spirits does in the city |
| `js/world-chorus.js` | the song of the city, about 15 s |
| `js/world-audio.js` | the world's sound, element timbres |
| `js/wall.js` | people in front of the projection |
| `js/smile.js` | smile score and whose mouth moved |
| `js/hand.js` | hand-drawn primitives from v0.3 |
| `js/elements.js` | the ten spirits, colours, motion, notes, lines, `relation(a, b)` |
| `js/vision.js` | pose + per-person masks + tracking + clothing-colour vote, sim people |
| `js/aura-gl.js` | the earlier GPU particles, off unless `?gl=1` |
| `js/audio.js` | Web Audio from v0.4: one timbre per element, C pentatonic |
| `js/channel.js` | link between the windows + arrival message |
| `js/store.js` | IndexedDB residents |
| `js/floor.js` | floor camera presence |
| `js/settings.js` | operator settings |
| `vendor/` | local MediaPipe, pose model and fonts (offline) |
| `scripts/` | kiosk launch and admin launchers |
| `tests/*.test.mjs` · `tests/serve_test.py` | `for f in tests/*.test.mjs; do node $f; done; python3 tests/serve_test.py` |

## Privacy

No video, skin tone or voice is written to disk or leaves this computer. A birthday is never kept: it is gone once the spirit is worked out. Messages between visitors stay in the server's memory with its last 500 events, are never written to disk, and are gone when the server stops. The photo at the click stays in memory for 15 minutes for the visitor's phone under an unguessable code, and a copy goes to the record unless turned off in admin.html. The phone page says so, and its delete button removes both. With `?voice=1`, speech becomes text on this computer and the sound is dropped. A name is kept only if the visitor types one. To leave skin out of the colour vote, each frame compares clothing pixels with the visitor's own face colour in memory; that value is thrown away straight after. Only the spirit, clothing and hair colour values, one movement word (waving, quiet…), body ratio, a random seed, the time, a pair id and who met whom cross between the windows and into storage. With the optional `?smile=1`, a face crop stays in memory for one model call and only "smiled or not" is kept.

## Measured (this Mac, Chrome, 120 Hz)

M1 Pro, 16 GB, with a 60 fps cap on a 120 Hz screen: world 1920×1080, 600 people with 40 residents, about 0.9 CPU core, the same at the peak of the first, longer chorus. Aura sim, 2 people, about 0.4 core (no pose model in the sim). Without the cap the same pages use about twice as much. A real camera adds the pose model, not yet measured. Re-measure on the exhibition PC with `?bench=1`.
