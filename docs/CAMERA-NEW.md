# The aura screen, Version NEW

`aura.html` now opens Version NEW by default. `aura.html?v=b` brings back Version B unchanged: its script moved verbatim to `js/aura-b.js`.

The design target is `design/version-new/camera-proto.html` and BRIEF-2026-11-09 (B1 placement, B7 effects). The camera, the reading and the phone link are still Version B's.

## Files

| File | What it is |
| --- | --- |
| `aura.html` | A small bootstrap. It loads `vendor/Tone.js` as a classic script, then imports `js/camera-new.js`, or `js/aura-b.js` when `?v=b`. Version B's DOM is kept. Under `body.vnew` its layers are hidden and one canvas, `#nw`, is drawn. |
| `js/camera-new.js` | The page controller. It wires together the camera (`vision.js`), the flow, the picture, the keyboard and keypad, the phone, the record, the photo, the QR, the sound, the pair and the world message. |
| `js/camera-flow.js` | The visitor flow as a pure state machine, with no DOM. Tested in `tests/camera-flow.test.mjs`. |
| `js/camera-aura.js` | The picture: the season veil, the layers, the halo, the hands, the meeting, the words helpers, and the pair rule (`closeness`, `nextConnected`, `PAIR`). |
| `js/camera-face.js` | `drawElementFace` and its sprites, copied from the world prototype so the camera and the world share one element face. |
| `js/aura-b.js` | Version B, as it was. |
| `js/vision.js` | One option added, `simLight`: a paper-light sim room. Nothing else changed. |

## What changed from Version B

- **Look.** Paper and ink rather than a dark mirror. The camera image is full-bleed, with words in Instrument Serif and IBM Plex Mono on a paper fade at the bottom.
- **Flow.** The name is typed on a keyboard, then the birthday goes on the keypad (Version B had the birthday only).
- **Reveal.** It happens in seven beats placed on the body:
  - the season veil behind the person, cut out by the person mask
  - 年支 above
  - 日支 on both sides
  - 月支 on the ground and in the air
  - 日干 as a halo behind the head, plus rim light along the body's edge
  - 月干 at the screen-right wrist and 用神 at the screen-left wrist (the real wrists, from pose keypoints)
  - 年干 worn at the crown
  - then the name, written in by hand
- **Two people.** Each has their own aura and season, and the veil splits softly between them. When they stand close, the auras connect and their meeting plays (see below).
- **No light on the face.** Nothing is drawn on the face ellipse or the crown of the hair (`faceK`). Particles are 1–3 px.
- **What is kept from Version B:**
  - detection, tracking and the clothes reading
  - `?sim=N`, `&pad=1`, `?cam=`, `?rotate=`, `?mirror=0`, `?model=movenet`
  - the D debug panel, the operator keys, the 60 fps cap with a drop to 30 fps when work exceeds 13 ms
  - settings and the admin channel, with live `cv` tuning
  - the phone code and QR (`drawQR`), the phone's name and Enter button
  - `tellPhone`, `recordVisit` with the B fields, the photo POST, the day number
  - the forget rule (someone who has entered and stays 15 s is read as someone new), and `returnSec`

## 7 Dec: the field of qi on the empty screen, and the Auravatar of dots

Hayeon (7 Dec): the idle screen must be graphic design + lobby LED-wall media art, sharp at 4K, rich saturated colour ("희끄무레하고
밍밍한 색채는 안된다"), fine dots only; and after the photo the visitor's own figure becomes their Auravatar and follows them precisely
(reference: people on a white LED wall as silhouettes of many small coloured marks).

| Layer | File | What it does | Off |
| --- | --- | --- | --- |
| `#qf` | the ground: `js/aura-ink.js` (`createAuraInk`, main session) when present, else `js/qi-field.js` — same API | With nobody in front of the camera (`idle`/`loop`, no body seen, no session, no exit wash) for 0.6 s, the ground fades in over 1.8 s at the panel's own pixels. 13:03 (Hayeon): nothing abstract floats for its own sake — it is fed only by aura sources (`fieldSources`): the last six visitors' auras lingering where they stood (fading to 35 % over 10 min), and the ten spirits' auras waiting along the floor; `{ x, y, r, w, stem, ring, c }`. The camera picture under it is covered by paper. Anyone seen → it is gone in 0.25 s, so no coloured light sits on a face. A CSS mask keeps it calmer behind the title and the start cue. | `?field=0` |
| `#avf` | `js/camera-avatar.js` (new) | From `card` (right after the photo) to the walk: each visitor's silhouette, from the person mask (`vision.labels`), re-drawn as fine dots (cell 8 px at 4K, dots ~2–7 px across) in their colours, born from the heart outward over 1.8 s, sitting in an **aura orb of dots** (12:53, Hayeon: the aura is an orb of light — a colour core, a ring of another colour, a soft edge; tiny dots up close, a smooth glow from afar): around each figure the dots thin from the heart to the edge (radius 0.27 of the screen height, breathing), the core in the self's colours, the ring in what feeds it (用神 for a birthday, else the stem that feeds theirs), the edge in the birth month's stem — so the colour seeps out of their own body. Colours are 丹靑 / 오방색 pigments (`PIGMENT`: deep red, cobalt, deep green, earth yellow, ink, peony pink), deep but never fluorescent. Motion: where the body has just been the dots linger as a trail that drifts up; a fast move scatters them; standing still they settle onto a quiet grid and twinkle. Two people: their own colours, and while connected (`pairState`) a stream of both colours flows between their hearts, from the giver (生/剋 `from`). On `walk` a wake of dots streams toward the world. No dots over the QR tiles or the photo. | `?avatarfx=0` (the older hopping Auravatar) |

Both canvases sit over `#nw` with `mix-blend-mode: multiply`: the words stay ink and the colour reads as pigment on paper. Both return
null without WebGL2 and the page carries on as before.

**The face (decision, 7 Dec).** The photo is taken before this phase and is unchanged. In the Auravatar phase the camera picture fades to
paper (`?ghost=` share stays, default 0.06), a soft paper oval covers the real face and the element face (`drawElementFace`, as on the
character in the world) takes its place; the dots keep off it. Nothing is lit on a face — it is replaced by the Auravatar's own.
`?avatarface=0` = dots on the head as well.

**Cost.** GPU only. JS per frame: the field ~0.1 ms, the Auravatar one 30 KB texture upload + uniforms (~0.3–0.9 ms measured headless,
where GL calls are slower than on a real GPU); the light aura (`drawLight`, the swarm) is not drawn once the Auravatar has taken over,
which saves more than the new layer costs. GPU: the field draws ~92 000 points + 2 full-screen passes; the Auravatar 3 passes, the last
one at 2160×3840 with 9 cell look-ups a pixel. The D panel shows both (`qi` line). Measure on the exhibition Mac; if needed,
`?field=0` and `?avatarfx=0` are the kill switches.

## The state machine (`js/camera-flow.js`)

```
idle ─(nobody for vnew.camTeaserIdleSec)→ loop (10 s instruction loop; anyone cuts it) → idle
idle/loop ─(a readable person, after restUntil)→ noticed 1.4 s "Hello." → mission 3.4 s "There is an aura asleep in you."
  → for each person, from the left: name (keyboard, Enter, ≤ 12; Enter alone skips; a digit skips to the birthday)
                                     → birth (YYYYMMDD on the keypad, short years: 95… = 1995; L = lunar)
       nothing typed for 16 s → 'fallback': the clothes stem (or a pinned operator stem) is used, with chart null
  → pose 2.6 s "Stand easy —" → count 3-2-1 → click 0.7 s (flash; record line 'shot')
  → reveal 9 s (8 s for two): the seven beats, then the photo (camera + aura, no words) → card 6 s (QR) → walk
after the click: leaving the frame (or the phone's button, or flow.autoSendSec) → 'send' → enter message
everyone sent → restUntil = now + flow.returnSec → cool 2 s → idle
before the click: someone gone > 1.2 s is dropped; nobody left → idle
```

## The pair

- **Connecting.** Two revealed people who have not been sent connect when the distance between their shoulder centres is below 1.35 × their mean shoulder width. They break above 1.75×; the gap between the two is the hysteresis.
- **The meeting.** `SAJU.meet(chartA, chartB)` decides it. If either person has no birthday, `SAJU.stemRelation` is used instead. It plays once between them with `AURA_SOUND.relation`, and `pairLine` writes one line.
- **Parting.** Stepping apart leaves a trace that fades over 3 s.
- **Leaving together.** If they leave while connected, or within 4 s of being connected, both enter messages carry the same `pairId`.

## Keys and URL flags

**Keys**
- Visitor:
  - letters and Enter: the name
  - digits: the birthday
  - Backspace, Esc (clear), L (lunar)
- Operator:
  - `d` toggles the debug panel
  - `m` toggles sound
  - `f` goes fullscreen
  - while a name is being typed, use alt+d, alt+m and alt+f instead
  - alt+1…alt+0 pin 甲木…癸水 for the no-birthday path; alt+Backspace unpins
- Sim:
  - the mouse moves person 1; drag the others
  - `+` / `-` add or remove people
  - space raises hands

**URL flags**
- `?v=b`: Version B
- `?sim=N&pad=1`
- `?side=left`: the world is on the left; "← Walk this way"
- `?namelang=ko`
- `?names=0`: no phone link
- `?qrlocal`: the QR points at this computer when there is no Wi-Fi address (testing only)
- `?behind=1|.5`: pin the resolution of the behind layer. The default, `auto`, halves it after 3 s of frames over 12 ms
- `?fps=0`: no cap
- `?debug`
- `?stem=壬`, `?a=丙&b=甲`: sim shirts

## What leaves this screen

- **To the world.** `channel.post(enterMessage({ id, name, code, no, chart, stem, pairId, shirt, accent, hair, motion, photo }))`. `chart` is `SAJU.chart(y, m, d)`, reduced by `enterMessage` to its pillars, term, useful, strong and balance. The date itself is dropped in the same function that computes the chart (`inputAction`).
- **To the phone.** `tellPhone(code, { state: 'here', stem, hanja, spirit, name, born, reason, chart })`, where `chart` is the same object as above.
- **To the record.** `recordVisit` lines with the event `shot` or `entered`, carrying:
  - the Version B fields
  - `term`
  - `chart`, the same object as above
  - `keepPillars`, from `settings.vnew.keepPillars` (the server keeps the pillars only when it is on)
- **Never** the birthday.
- **The photo.** It is POSTed as in Version B (`/api/photo?c=…&stem=…&keep=1`) when a phone address exists.

## Verified (Playwright, Chrome, sim)

- **Single visitor** (`?sim=1&pad=1`): name → birthday 1995-03-12 → 壬 → the full reveal → card → walk → leaving sends one enter message.
- **Two visitors** (`?sim=2&pad=1&qrlocal`): asked in turn from the left. Both revealed, each with their own season. Dragging them together connects them (Mina 壬 / Jun 戊 → 剋, "Jun's earth tames Mina's water."). Dragging them apart leaves a trace that fades. Leaving together gives both enter messages the same `pairId`.
- **Version B:** `?v=b` loads with no errors.
- **No page errors** in any run. Frames are in `out/new/build-frames/camera-*.jpg`.
- **Tests:** `tests/camera-flow.test.mjs` (9) and all other suites pass.

## What remains

- **Frame time on the real PC.** In headless Chrome with software GL at 1080×1920:
  - asking takes about 8 ms a frame
  - the reveal takes about 16 ms a frame once it auto-drops to the half-resolution behind layer and detail 0.4
  - this is the same 24 fps as Version B in the same setup

  Almost all of it is `drawImage` of the particle sprites, which a GPU does cheaply. Read the debug panel (D) on the exhibition PC. If work stays above 13 ms, start with `?behind=.5`.
- **The veil's strength** (0.16–0.62) and the halo size are as in the prototype. Hayeon should judge them on the real camera, with real skin and clothes.
- **A real camera needs a real body.** The hand positions come from wrist keypoints, with a fallback beside the hips. The face clear zone comes from `geo.face`. Both have only been checked in sim.
- **The world fork's teaser** (everyone gets a poster aura, then it clears) is not on this screen. This screen has its own instruction loop.
