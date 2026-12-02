# QR first — the new way in (plan, 27 Nov)

After the mid-term (27 Nov): most of the room preferred entering by QR beforehand over typing on a keypad; a classmate asked how consent and
sensitive data are handled. Hayeon: go QR-first; a website where a birthday gives you your Auravatar, shared before the show and on a
banner at the venue; a detailed notice for visitors; the camera screen's UX changes with it.

**Superseded on 2 Dec by `docs/FLOW.md`** (one QR as a link, the record to the visitor's page, start by standing still). Kept as the record of the 27 Nov plan.

Status (27 Nov, evening): **steps 1–3 are built** — `me.html` makes a pass; the Aurascope reads it from the camera picture (`js/pass-reader.js`) and seats the person (`CameraFlow.pass`); two passes make a pair; the space bar and keypad remain. Option A of §2 was chosen. Tested with a simulated person and a QR drawn on a canvas, **not yet with a real phone held up to the real camera**. Steps 4–5 (notice, pillars in the backup, retention, rehearsal) are open.

## 1. The visit, in the new order

1. **Before, on the phone** (banner QR at the venue, or a link shared in advance). A page asks for a birthday and shows the visitor
   their Auravatar: the figure of light, its name, the short reading. Consent is asked here, before anything is entered. The page then
   shows **a pass**: a QR on the phone's own screen.
2. **At the Aurascope.** The screen shows the camera picture and one line: *Show your pass to the camera.* The visitor holds the phone
   up. The Aurascope reads the pass, greets them by the name they chose, and asks them to lower the phone and stand easy.
3. **The reading, as now:** pose, 3-2-1, the click, the aura arriving piece by piece, the Auravatar born from the heart.
4. **Into the world, as now:** the Auravatar hops toward the world's side; the visitor follows it.
5. **After, on the phone:** the same page becomes the Auradex — the photo, who the Auravatar met, the ones collected.

Two people: both show their passes, one after the other; the Aurascope reads the pair.
No phone, or no wish to give a birthday: stand still for a few seconds and the clothes are read, as now. No keypad on the stand.

## 2. How the phone and the Aurascope find each other — the open decision

**A. The pass carries the chart (recommended).** The phone page works out the chart by itself (js/saju.js runs in the browser) and
draws a QR that holds the day stem, the three pillars, the season and the chosen name. The Aurascope's own camera reads the QR
(BarcodeDetector in Chrome on macOS; a vendored reader as the fallback on Windows). Nothing travels over a network.
- The page can be hosted anywhere and shared weeks before; it needs no connection to the exhibition PC.
- It works in a lobby where campus Wi-Fi keeps phones from reaching the PC.
- The birthday never leaves the phone. The Aurascope receives the pillars only, in memory.
- Cost: the visitor has to hold a phone up to the camera for a second or two; a cracked or dim screen may need a second try.

**B. The pass is a number; the PC looks it up.** The phone sends the birthday to the exhibition PC (scripts/serve.py) and gets a
short code; the visitor types or shows the code.
- Needs every phone to reach the PC: its own router at the venue, and no sharing in advance.
- The birthday crosses the network and sits on the PC until used.

After the visit, the photo and the live status still need the phone to reach the PC (as today). With A this stays optional: the
Aurascope shows the photo's QR as it does now, for those on the venue's network.

## 3. What changes on the camera screen (js/camera-new.js, js/camera-flow.js)

| Now | QR first |
|---|---|
| idle: PRESS SPACE BAR TO START | idle: the camera picture, *Show your pass to the camera* · small: *no pass? scan the banner, or just stand still* |
| choose: 1 my aura / 2 our chemistry | gone: one pass = my aura, two passes within a few seconds = our chemistry |
| name → birthday on the keypad | gone: both come from the pass |
| reading the birthday (4.6 s) | kept, shorter: *Got you, ⟨name⟩* and the three steps |
| pose · 3-2-1 · click · photo | kept |
| reveal · reading band · card · walk | kept (27 Nov version: round aura, energies in order, Auravatar born) |

New state `pass` in the flow: a QR seen in the frame is matched to the nearest face below it; the seat is made with the chart from
the pass; a second pass within `pairWindow` (6 s) joins the session. Space bar and the keypad stay as operator fallbacks (`?pad=1`).

## 4. The phone page (new: `me.html`, static)

- Screen 1: the title, one sentence on what this is, the notice in short (§5) and **I agree / No thanks**.
- Screen 2: birthday (year, month, day wheels; nothing else asked). Optional name; an automatic one otherwise.
- Screen 3: the Auravatar, its name, the two-line reading, the five-element bar. Below it: **Your pass** (the QR), *show this to the
  Aurascope at CMC, 10–18 Dec*. Save-to-photos for the card.
- The page keeps the chart in the phone's own storage so the pass is there when they arrive. A *forget me* button clears it.
- At the venue, after the visit, the same page shows the Auradex when it can reach the exhibition PC.

Reuses: js/saju.js, js/figure.js, js/card.js, js/poems.js, js/quest.js, js/qr.js, vendor/fonts.

## 5. Consent, the notice and the record

To state on the phone page (before the birthday), on a printed notice beside the Aurascope, and in the exhibition text:
- A camera is running here. Its picture is shown on the screen and is not recorded.
- If you take part, one photo is taken at the click. It is kept in the exhibition's record on this computer, and you can delete it
  from your phone at any time. *(Hayeon's decision of November; admin.html can turn the keeping off.)*
- Your birthday is used to work out your chart and is not stored.
- Kept in the record: the photo, the name you chose, your spirit, the colour of your clothes, a word for how you moved, the time.
- Nothing is sent to the internet. The record is deleted on ⟨date to be set⟩.
- Who to ask: ⟨contact⟩.

To fix in the code so the notice is true:
1. **Pillars.** The world's snapshot and backup keep each visitor's three pillars so the figure can be redrawn; three pillars narrow a
   birthday to a few days in sixty years. Keep the day stem, the season and the five-element balance instead (enough to redraw), or
   state plainly that the chart is kept.
2. **A consent step** before the click when someone comes without a pass (the clothes reading): one line on the screen, and stepping
   away is saying no.
3. **Retention.** A date after which `data/` is deleted, written in the notice and in docs/OPERATIONS-NEW.md.
4. **Bystanders in a lobby.** A sign at the edge of the camera's view; nobody is read or photographed unless they show a pass or
   stand still in front of the screen.

## 6. Order of work

1. `me.html`: birthday → Auravatar → pass (works on its own; can be shared at once).
2. The Aurascope reads a pass: QR in the camera picture → seat with a chart (Mac first, then the Windows fallback).
3. Flow: the `pass` state, pair by two passes, idle words; keypad and space bar behind `?pad=1`.
4. The notice (screen, print, exhibition text); the pillar change; retention.
5. Rehearsal with two phones, a dim screen, a cracked screen, sunglasses, a lobby's light.
