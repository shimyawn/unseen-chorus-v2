# Unseen Chorus v2 — Aura & World

> Everyone has an aura of their own. Come closer and you can see it; come together and it becomes a world.

Two screens, one PC, one Chrome. **Step 1 · Aura** (portrait monitor + webcam): come closer, your clothes are read as one of ten spirits (天干 = five elements × yin/yang), your aura blooms around you, and standing next to someone shows what your two spirits make together. An arrow fills up and shows the way; walk away and your aura flies into **Step 2 · World** (projector): a hand-drawn city where one of the grey people becomes you, in your clothes, with a name made from what you did, doing what you did. Neighbours gather and answer your song, anyone you meet is joined to you by a line of light that acts out your relation, and every few minutes the whole city falls to night for a 15-second song.

**This is Version NEW** (branch `version-new`), built on Version B. [VERSIONS.md](VERSIONS.md) says what changed and how to go back to B.

## Version NEW in short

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

- `WORLD_X` / `AURA_X`: left edge of each display; `SIDE=left|right`: which edge of the aura screen faces the projection; `EXTRA="&rotate=90&cam=Logitech&sink=USB"` for a sideways webcam, a named camera and a named speaker.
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
