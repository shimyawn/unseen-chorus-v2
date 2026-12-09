# Unseen Chorus v2 — rules for this project

**Title (27 Nov): 氣色 · 기색 · The Colour of Qi — everybody has their own aura.** (was CLOSER.) The tools: Aurascope (the camera screen), Auravatar (the figure of light), Auradex (the phone page), World of Auravatars (the projection). The window titles of aura.html and world.html stay "CLOSER — …" because scripts/start-mac.command finds the windows by them.

Current build: **Version NEW** (branch version-new), built on Version B. VERSIONS.md lists what changed and how to go back to B (branch version-b).

Read PLAN.md before any work. It is the source of truth; this file is the short version.

## The work in one sentence
Everyone has an aura of their own. Come closer and you can see it; come together and it becomes a world.
(누구에게나 자기만의 아우라가 있다. 가까이 다가가면 보이고, 함께 모이면 하나의 세계가 된다.)
Every design decision is judged against this sentence. Before adding a feature, ask:
does it make discovering, connecting, or the harmony stronger? If not, don't add it.

## Version NEW — read this first (9 Nov 2026 onward)
Version NEW rebuilds the piece in the poster's aesthetic. Where it differs from the Version B rules below, **Version NEW wins**.
The design lives in `design/version-new/`. `BRIEF-2026-11-09.md` holds Hayeon's instructions and every decision taken for her: read it before changing anything. Also there: `PLAN-VERSION-NEW.md` (steps N0–N7), `PROCESS-LOG.md` (history and prompts), `aura-logic.html` (chart and meeting logic with diagrams), `moodboard.html`, `storyboard.html` (camera flow), `sound-demo.html`, and the prototypes `world-proto.html` and `camera-proto.html`.
- **Look**: paper `#F6F4EF`, ink `#141824`, the ten-spirit palette (moodboard `STEMS[].p`). Fine, soft particles only (sprite hardness ≤ 0.3, 1–3 px on the camera at 1080×1920); nothing obviously large and no hard circles. Type: Gowun Batang 700 (the voice, a neat brush-drawn 명조; 9 Dec — it replaced Instrument Serif italic, whose name in the code now points at it, vendor/fonts/fonts.css), IBM Plex Mono (small labels), Inter. The camera and the world share the same dot, palette and element face, so a visitor recognises themselves.
- **Chart**: three pillars only — year, month, day — and the solar term (`js/saju.js`: `SAJU.chart(y, m, d)`, `SAJU.meet(A, B)`). The hour is not asked. The birth date never leaves aura.html; the `enter` message (`js/channel.js enterMessage`) carries the pillars, never the date.
- **Placement** (one person): stems are the person and what they carry: 日干 the self (the aura, a form behind the body; in the world, the character's face), 月干 in one hand (what they show), 用神 in the other hand (what they need), 年干 worn. Branches are the surroundings: 年支 above, 日支 both sides (its hidden stems in the chest), 月支 the ground and the air. The solar term is the ground of the whole frame. **Nothing crosses the face or the pretty parts of the hair on camera.**
- **In season (得令)**: if the month is the self's own element, the self's colour wins (crown, aura, floor); if the month feeds it, it shows clearly; otherwise it is quiet and the season leads.
- **Camera flow** (`storyboard.html`): Come closer → mission ("There is an aura asleep in you.") → name (keyboard, optional) → birthday YYYY MM DD (keypad) → "Stand easy — the way you feel most like yourself." → 3-2-1 → photo → the reveal builds → card + QR → walk → next. Two people: apart, each their own aura; close, the auras connect and `SAJU.meet` plays; apart again, a trace remains (the CLOSER embrace).
- **World**: a 50° high oblique view, parallel projection (淸明上河圖). People are aura characters: the body is the day stem's form, the face is the element. A grey crowd stands for "not yet". An arrival turns a grey person into the newcomer, who goes straight to the **centre stage** and meets the nearest aura-holder. With no newcomer, the two nearest the centre meet. Meetings elsewhere stay faint. The stage is faster and punchier than wandering. Meetings must read clearly: 生 who fed whom, 剋 who won, 比和 the same.
- **Running all day**: a FIFO queue (places taken at arrival, never lost, de-duplicated, held during the teaser) · a lifecycle (lifetime + cap, the oldest walk out of the nearest edge) · a teaser only in quiet moments (everyone wears a random aura, like the poster → all fade → back, with a short description, the slogan and an invitation) · the hidden operator menu **Shift+Alt+O** (reset to 0, back up, teaser, status) · a watchdog and snapshots. Settings are `settings.vnew` (docs/SETTINGS-NEW.md); day-of steps are in docs/OPERATIONS-NEW.md.
- **Sound** (`js/aura-sound.js`, Tone.js in `vendor/Tone.js`): one key (C pentatonic), one room, one pulse (66 BPM). The element is the material (Wood a wooden mallet, Fire a warm bell, Earth felt, Metal glass, Water a dew drop), 五音 the pitch, yin/yang the register, the day branch's animal a rhythm — never an animal voice. Warm, a little cute, never a mobile game. Only the centre stage plays fully.
- **Phone** (`name.html`): name → photo → avatar (`js/avatar.js`) → reading (`js/reading.js`) → find me → who you met → "Bring someone. Stand together at the camera." Physical meetings at the camera matter more than anything on the phone. Version B's messages are off.
- **Record**: the day stem, the element balance and the solar term. The three pillars only with `UC_KEEP_PILLARS=1` or the admin switch, because together they point back to one date. Never the birth date. World backups go to `data/<day>/backups/` (`/api/backup`).
- **Web vs TouchDesigner**: stay on the web. If the camera screen can't hold its budget on the exhibition PC (`?bench=1`), move only the camera drawing to TouchDesigner, sending the same `enter` message (BRIEF B8).
- **Version NEW files**: `js/saju.js`, `js/aura-sound.js`, `js/reading.js`, `js/avatar.js`, `docs/*-NEW.md`, the camera modules (`js/camera-*.js`), the world modules (`js/world-new-*.js`), tests `tests/saju.test.mjs` and `tests/reading.test.mjs`.

## Two screens, one PC, one browser (Version B — the drawing and flow are replaced in Version NEW, see above)
- `aura.html`  Step 1 — portrait monitor + webcam. Built on CLOSER (the professor preferred it):
  clear mirror camera (dark overlay ≤ 20%). The aura (js/aura-soft.js): a swaying blur that follows the body and
  one Korean motif per spirit floating up and fading; Hayeon found the particle streaks too fire-like, so aura-gl.js
  is off (?gl=1 to compare). Everything on this screen is words on the picture, large, with no boxes, and stays clear of faces:
  Come closer (breathing, nobody here) → Enter your birthday, or stand still, with YYYY MM DD slots always showing → Hold still → the reveal → Walk this way. Only the QR keeps a pale tile in the spirit's colour, to scan. No light or object ever crosses a face (SoftAura.draw). Each stem moves its own way (GESTURE, thing.path).
  The goal is a refined experience; Hayeon directs and trims it step by step.
- `world.html` Step 2 — projector. The town is a black-and-white ink drawing of today's Seoul (js/world-city.js): apartment estates, an office quarter by the river, low streets of shops and cafes, parks, road bridges, far hills, spotted black pines. No old tile or thatch houses, and no landmark anyone could name. Hayeon approved this hand and it must not be lost: tag ink-style-1, reference/ink-style-approved.jpg; change the subject, not the line. Colour comes only from residents: pigment multiplied over the ink (drawPigment), their spirits' movement effects, relation and meeting effects. Nothing may darken the room when someone arrives. Aesthetic rules and their sources are in VERSIONS.md, sixteenth pass. Lineage: 清明上河圖, 太平城市圖, Bruegel; 氣韻生動. The hand-drawn city from reference/v03-world-index.html.
  Each of the ten spirits has its own way of being there (js/world-spirits.js): 癸 surfs and the crowd parts, 丙 shines, 丁 hands out flames… Effects stay small (SPIRIT_FX.drawScale, SOCIAL.artK): many small marks make the city sweet and colourful. No black labels in the city: a name is handwriting that shows for a few seconds only (arrival, named, dancing, or the phone's button). Walking into the picture matters most: no title or counters on the wall (H for the operator), relation pictures carry no words (?words=1), an arrival is a hand-drawn note above the newcomer.
  Keep that art style (no ctx.arc / geometric shapes for people). Version B: a visitor turns one ink figure
  into themselves (real clothing colour, their movement, an automatic name), starts at 1.5× size with a small
  particle aura, settles to 1.2× and then to crowd size while keeping colour and voice. See VERSIONS.md.
- `admin.html` operations only (settings, hide residents, export log, benchmark). Never visible to visitors.
- Both visitor windows run fullscreen in the same Chrome on one PC → linked by BroadcastChannel
  ('unseen-chorus'). scripts/serve.py is needed for phones. No internet needed.

## Language
- All visitor-facing UI and copy is English (aura.html, world.html). Korean copy in elements.js
  stays as data only.
- Hanja appear only when a spirit is named, always as stem + element: 丁火, 壬水 — never 丁 alone
  (`STEM[s].hanja`). Element names elsewhere (ratio bars, relations) are English: Fire, Water.

## Interaction rules
- Visitors have one physical object: a birthday keypad (js/keypad.js), a Stream Deck sending digits or a USB number pad. Come closer = a neutral shimmer on everyone, and Enter your birthday, or stand still, with 8 slots on the screen. Short years work: 950312 is 1995-03-12. Then 3-2-1 with numbers and notes, a click, the card and a QR. Two people are asked in turn, from the left.
- The QR opens name.html on their phone: who they are told as an image (물상, js/stories.js, from their birthday or their clothes), save the photo, enter the world at once, find themselves by dancing, a live status of what their avatar is doing (for a few minutes), a short message to everyone or to whoever it last met, and their name. Order: name, photo, story, then the rest. A birthday is entered only on the keypad. All optional. After the click the only instruction is to walk: leaving the frame sends them, and their card and QR go with them. Waiting long enough or the phone's button sends them too. Once entered they get no light or words even if they stay, and nobody new is read for a few seconds while the screen returns to Come closer.
- A birthday always decides the spirit (its day stem, 日干, js/birthday.js), on the screen or in the world. Hayeon tried speaking it and it wasn't dependable, so voice is off; aura.html?voice=1 brings back the microphone, SAY YOUR BIRTHDAY LOUDLY OR JUST SMILE and the two-speaker logic.
- The world is not clicked. Optional: a camera above the wall (?wall=1) or on the floor (?floor=1) senses people
  in front of the projection: step closer = colour wakes, stand still = your character comes, hands up = the area sings,
  two people with hands up = the chorus.
- Automatic names are images from clothing colour, movement and spirit (traits.js). English by default, ?namelang=ko.
- Dropped on purpose: drawing, photo upload, hug detection, per-person story bubbles, touch on the world.

## Ten spirits (天干 = five elements × yin/yang)
- Data lives in `js/elements.js` (PLAN.md §3): stem, element, yin/yang, spirit name KO/EN, colours read,
  aura motion parameters, note, reveal lines (3 variants each).
- With no birthday, the element comes from the dominant clothing colour (upper body, face and skin excluded), following 오방색: blue and green = Wood (靑), black, navy and charcoal = Water (黑). One rule: 진하면 陽, 연하면 陰. Thresholds and element weights are live sliders in admin.html.
- Sound: C pentatonic only. 宮=C(土) 商=D(金) 角=E(木) 徵=G(火) 羽=A(水). Yang = low octave, yin = high.
- Pair relation, first match wins: 天干合 > signature pairs (10) > 沖 > 相生 > 相剋 > 比和.
  Every one of the 55 pairs must resolve. A shared base connection line sits under every pair.

## Privacy and the record
Version NEW: as below, plus the solar term and the element balance in the record. The three pillars are kept only when switched on, and the birth date never (see the Version NEW section).
Face memory (Hayeon, 9 Dec 09:00–09:06): a visitor's face (QR or stand-still) is kept as an embedding (numbers, never a picture) in the exhibition browser's localStorage for a year, for the exhibition and research, to recognise them and give them the same aura when they return (a face alone picks its spirit from the embedding) (js/face-id.js); told in the exhibition text and on the phone page only, the screens stay clean; never sent; ?facemem=0 turns it off.
No video, skin tone or voice is written to disk or leaves this computer (the face colour is used in memory only, to leave skin out of the vote). A birthday is never kept: it is gone once the stem is worked out.
Photos on this computer (9 Dec, told on the phone page me.html n7): a birthday visitor's photo is kept until 10 Dec 2027 (QI_ARCHIVE_UNTIL), the others until 18 Jan 2027 (QI_UNTIL); only for the artist's research and the exhibition's promotion, never passed to another organisation, sold or traded; Delete removes it. Hayeon decided the exhibition's record keeps a copy of every photo, told to visitors in the exhibition text and on the phone page, and the phone's delete button removes it. admin.html can turn this off.
scripts/serve.py writes data/<day>/ as things happen (visitors.jsonl, visitors.csv, summary.json, photos/): spirit, birthday or clothes, name, movement word, clothing colour, entered, scanned. Message text is never kept, only how many. data/ is never in git and phones can't reach it. UC_DATA moves it, UC_BACKUP_DIR adds a second copy.

## Engineering
- Vanilla JS modules. Libraries via CDN only: MediaPipe Tasks Vision 0.10.14 (or MoveNet from CLOSER —
  benchmark both), Tone.js 14.8, three.js (or raw WebGL2) for the aura renderer.
- All numbers in a `CONFIG` object. `D` key = debug panel (fps, people, state).
- Operator keys on aura.html: alt+1…alt+0 pin a spirit, alt+backspace unpins. Plain digits are the visitors' keypad.
- Version NEW operator keys, both windows: Shift+Alt+T/L/R/F/X/A/N/C/H (js/operator-keys.js, manual docs/OPERATOR-KEYS.md). R and C never touch data/ on the server.
- Test hooks: `?sim=N` (N virtual people, mouse-driven; `&pad=1` makes the keyboard the keypad), `?stem=壬`, `?sim=2&a=丙&b=甲`, `?bench=1`.
- Limits to respect: Step 1 = 1–4 people (best 2); world = up to 340 people at rest, kept few so it reads as one painting (residents are converted crowd),
  ≤ 300 walking residents, older residents become stars as the chorus ends. Store residents in IndexedDB.
- Both pages cap at 60 fps (?fps=0 removes it): on a 120 Hz screen this halves the load.
- A full room: scripts/serve.py keeps connections open (HTTP/1.1), the record is written by one thread, screens send phone news in batches, phones poll out of step and back off. tests/serve_test.py covers the record. Measured 450 simulated phones with no failures.
- aura.html: the pose model blocks the page, so it runs at most 15 times a second (admin.html). The canvas stays at 1×. Keep work per frame under 13 ms, shown in the debug panel; above that it drops to 30 fps.
- Work one step at a time (C0 → C9 in PLAN.md §8-3). Finish, verify, commit + push, then go straight on to
  the next step without waiting for approval — Hayeon reviews the finished build and directs changes after.
- Run locally with `python3 scripts/serve.py 8080` (no browser cache; camera needs localhost or https).

## Previous versions (Hayeon's own work — develop from them)
These are not outside references: they are earlier versions of this piece. Carry their code
forward into the v2 files (port, adapt, keep a short source comment) instead of rewriting from
scratch. Keep the originals unchanged in reference/ so the history stays readable.
- reference/CLOSER.html — Step 1 base: detection, warm aura, embrace connection, synth loop, black-box UI
- reference/v03-world-index.html — Step 2 base: hand-drawn city world, crowd, sound, admin panel
- reference/v03-join.html — two-window link and face-triggered colour reading
