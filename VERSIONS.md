# Versions

## How to go back to Version B

Version NEW lives on branch `version-new`. Version B is unchanged on branch `version-b` (and on GitHub).

```bash
git checkout version-b      # Version B
git checkout version-new    # back to Version NEW
```

Both keep their residents per address (port) and their own world snapshot key (`closer.world.v2` is Version NEW's). To compare, run them on different ports from two copies of the folder.

## Version NEW (9 Nov 2026 onward)

Hayeon rebuilt the piece in the poster's aesthetic. Everything that was decided, and why, is in `design/version-new/BRIEF-2026-11-09.md` and `design/version-new/PROCESS-LOG.md`. The plan is `design/version-new/PLAN-VERSION-NEW.md`.

**What changed**
- **Look**: paper ground `#F6F4EF`, fine soft particles only, the ten-spirit palette, Instrument Serif italic + IBM Plex Mono + Inter. The fonts are in `vendor/fonts/`.
- **Chart**: a birthday gives three pillars (year, month, day) and the solar term (`js/saju.js`, tests in `tests/saju.test.mjs`). The hour is not asked. The birth date never leaves the camera window.
- **Camera**: the visitor enters a name and a birthday, stands easy, and has a photo taken. The aura builds around them: the season ground, the branches as surroundings, the self behind the head, the month stem and the useful element in the hands, the year stem worn. The face is always clear. Two people apart each have their own aura; close together, the auras connect.
- **World**: a 50° high angle. A grey crowd stands for "not yet". An arrival lights up a grey person, the newcomer goes to the centre stage, and a FIFO queue waits below it. Meetings are clear (who fed whom, who won, the same element). There are also a lifecycle, a teaser, the operator menu (Shift+Alt+O), a watchdog and snapshots.
- **Sound**: `js/aura-sound.js` (Tone.js in `vendor/Tone.js`). The element sets the material, 五音 the pitch, yin/yang the register, and the day branch's animal the rhythm.
- **Phone** (`name.html`): name, photo, avatar (`js/avatar.js`), a reading (`js/reading.js`), find me, who you met, an invitation to come back with someone. Version B's messages are off by default.
- **Server** (`scripts/serve.py`): the record adds the solar term and the element balance. The three pillars are kept only with `UC_KEEP_PILLARS=1` or the admin switch. A `/api/backup` route stores the world's operator backups in `data/<day>/backups/`, and phones may load the new page files.
- **Admin**: a *Version NEW · World & centre stage* section (`settings.vnew`, docs/SETTINGS-NEW.md).
- **Operations**: docs/OPERATIONS-NEW.md.


## How to go back to Version A

Version A is kept in three places. Nothing in Version B changes them.

| Where | What |
| --- | --- |
| Git tag `version-a` (commit 74cfbf3) and branch `main` | `git checkout main` in this folder; `git checkout version-b` returns here |
| Folder `~/Downloads/unseen-chorus-v2-versionA` | a full copy, runs by itself |
| GitHub | tag `version-a`, branch `main` (shimyawn/unseen-chorus-v2) |

To compare them side by side, run them on different ports:

```bash
cd ~/Downloads/unseen-chorus-v2-versionA && python3 -m http.server 8081
```

Earlier states of Version B are kept as tags: `git checkout version-b1` (first build), `git checkout version-b2` (before the aura and card redesign).

Residents are saved per address (port). Keep A and B on different ports: A would drop B's extra fields if it saved over them. Settings are already separate.

## Version B, eighteenth pass: the camera with real people

**The bug: no effects on a real camera.** Hayeon saw no light, card or objects, alone or in a pair. The cause was a change in the previous pass: it entered someone after 1 s out of sight, while tracking still held them for up to 2.5 s. A real camera loses people for that long all the time. Found again, the same person was "already entered", so they stood there with nothing on screen for as long as they stayed. The simulation never loses anyone, so it passed. Reproduced by feeding a photo through the real pose model as a fake camera, and fixed by:

- Removing the 1 s entry. Tracking decides who has gone, as before.
- Letting go of whoever has entered (`forgetNow`): as soon as they're out of sight, or after 15 s if they stay. Seen again, they're read as someone new.

**Effects at close range.** Someone close to the camera has shoulders wider than the room for effects, and a body below the frame, so some effects left the screen (丙's suns: 0 of 3 visible, now 3 of 3). Effects now go by the visible body. On a real camera the soft glow is laid over itself once (`glowGain`), since a lit room swallows light that looks fine on the dark simulation.

**Two people, one keypad.** The slots stay as they are, one row. A plain "Your turn" sits above the head of whoever is being asked, left first, and nothing above the other. Pressing a date shows their spirit above their head and blooms their aura, and the turn moves on. The click waits until everyone here is decided (`clickReady`), so two people get one 3-2-1 and one picture.

**A hug** (`CONFIG.hug`). Very close, their relation's picture plays again at once. The camera often loses one person behind the other, so anyone in a hug is held for up to 8 s instead of being sent to the world. If they really have gone, they enter after that.

## Version B, seventeenth pass: Seoul, in the same ink

Hayeon loved the drawing style and asked to keep it, with today's Seoul as its subject: apartments, parks, Yeouido-like buildings, cafes and shops, and no landmark such as Namsan Tower.

**The style is saved.** Tag `ink-style-1` (commit 3e41fff, pushed) and `reference/ink-style-approved.jpg`. The line primitives, the viewpoint, the light, the paper, the pigment and the arrival did not change.

**The city** (`js/world-city.js`). Every building is now a box from one high slanting view (`box`), with its rooftop ruled by hand (`ruled`).

- Apartment slabs with balconies, stair cores, a block number, and cars and pines in front.
- An office quarter by the river: glass towers on podiums, some stepped, with a helipad or machine room. They rise over the street behind, which is what makes them tall.
- Low streets: brick villas with washing and water tanks, shop buildings with a sign on every floor, cafes with glass fronts and tables.
- Markets are now shop rows with stalls, a food truck and plastic stools. Parks have groves, playgrounds, pergolas and benches. Plazas have a fountain or a subway entrance.
- Streets have lane paint, boulevards with double lines and trees, zebra crossings, signals, bus stops and parked cars. Bridges are straight road decks on concrete piers. Under the hills there is a far skyline.

`planTown` decides the zones, and only parks, plazas and the front of markets can be wandered in (`block.open`). Baked in about 0.1 s at 1080p, with about 2,300 lit windows for the chorus night.

**Camera, walking away.** "Come closer" came before "Your aura is joining the world", because the person was out of sight at once and tracking waits up to 2.5 s to call someone gone. Now "Walk this way" stays until they enter (`goingNow`), so the goodbye always comes first and Come closer rises through it.

## Version B, sixteenth pass: a town in ink

Hayeon: the last pass lost the city, and an arrival darkened the whole room. The town should be a detailed black-and-white comic that is beautiful as a painting, and colour should only be added on top, by auras, residents' movement effects, relation effects and meeting effects.

**Rules, from looking at the paintings** (detail images of 清明上河圖 on Wikimedia Commons, the 8-panel 태평성시도 on Google Arts & Culture, Bruegel's Netherlandish Proverbs on Wikimedia Commons):

| Seen in | What it does | Rule here |
| --- | --- | --- |
| 清明上河圖 | Roofs are the darkest masses and they are ruled line by line. The ground and water stay almost bare. | Tone comes from how close the lines are. Roofs are ruled tile by tile, streets and squares are bare paper. |
| 清明上河圖 | No vanishing point: buildings are drawn from one high slanting view, and long diagonals carry the eye. | One parallel view, every building slants the same way, light from the upper left. A river and wires give the long diagonals. |
| 청명상하도, 태평성시도 | A brush line has pressure. | Lines start thin, swell and lift off (`brush`), and long lines lift and land (`longBrush`). |
| 태평성시도 | Black pine clumps punctuate the town, and quarters of houses alternate with open ground. | Pines are the blacks and stand in groves. A slow field decides dense quarters and open ones. |
| Bruegel | A high horizon turns the panel into a stage, and red and blue hold the colour. | Far hills sit under the top edge. Ink has no colour at all, so colour is reserved for people. |
| All three | Small things reward a long look. | Washing lines, water tanks, carts, stalls, parasols, boats, reeds, willows, a well, signs no one can read. |

**The town** (`js/world-city.js`). Baked once, in about 0.1 s at 1080p. Streets and walking are unchanged. A river now crosses the street grid, and wherever a street meets it there is a bridge, so walkers already cross on them. People only wander in the open ground of parks, plazas and the front of markets (`block.open`). The crowd is back to 480 at most, as ink figures in white cloth or spotted black, a little smaller against the houses.

**Colour.** The tint fields are gone. Each resident has a pool of their spirit's pigment under them, multiplied, so the ink shows through (`drawPigment`). Walking leaves soft touches of it that fade over a few minutes (`PAINT`). Meeting blooms are stronger.

**Arrival.** Nothing dims any more: the arrival spotlight and the dim under the comets are removed. Round a newcomer the ink falls back towards paper and a large wash of their pigment opens, with the rays and rings. The whole room stays as bright as before. The chorus keeps its night, by design.

Measured in the pane at 3200×1800 with 480 figures and 20–27 residents: about 119 frames per second of drawing work, using a timer because the pane slows its own animation. Not yet seen on the real projector, where fine lines and pale pigment need checking.

## Version B, fifteenth pass: one painting

The world was busy. The city now recedes into bone-coloured planes and a thin ink line: no lane dashes, crosswalks, metro signs, windows, signboards, market awnings or benches by day, and fewer trees. Under everything are four large blurred fields in earth pigments (indigo, vermilion, ochre, celadon), always there and deeper as the city wakes. The grey crowd went from up to 600 to up to 340 figures and its colours are quieter, so each figure reads as a mark. The lit lines along the streets are gone: residents leave a touch of pigment off the path now and then, which soaks in, and 癸's wake closes behind it. Relation pictures lost their white disc. Critic's frame for this direction: the crowd painting (清明上河圖, 太平城市圖, Bruegel) and 氣韻生動.

## Version B, fourteenth pass: a full room, and a record for the artist

**Stability.** Every phone poll made a new connection, and in a crowd some connections stalled for up to 8 s or failed. Phones now keep one connection open (HTTP/1.1). Screens send phones' news as one batch every 0.3 s. Phones poll out of step, back off after a failure and slow down when nothing is live. Reports from the world take turns (80 a second) and the wall is limited to 6 message notes and 12 dancers at once, while phones still get everything. The server turns away connections past 500 instead of slowing everyone, and on a Mac the launcher restarts it if it stops.

Measured through localhost, with phones opening the page, fetching a photo, polling, dancing, naming and messaging: 150 phones 0.6 ms median, 3 ms worst. 450 phones 0.5 ms median, 174 ms worst, no failures. World 60 fps with 150 live residents under load, measured before the connection change. A real gallery is limited first by its Wi-Fi access point, which this doesn't test.

Phones or browsers closing a connection used to print long error traces in the server window, which looked like a failure and wasn't. They are silent now, and the log only speaks up for real faults or when connections are turned away. admin.html shows connections in use and how many were turned away.

**The record.** `data/<day>/`: `visitors.csv` (one row a visitor), `summary.json`, `photos/`, `visitors.jsonl` (written as it happens, so a crash loses nothing). `UC_BACKUP_DIR` writes a second copy. admin.html shows today's numbers and elements, per day, with a CSV download. Hayeon chose to keep all photos, told in the exhibition text and on the phone page, where delete removes the kept copy too.

## Version B, thirteenth pass: smooth, clear faces, five ways of moving

**Stutter.** The pose model blocks the page while it runs, and it ran every frame. Now 15 times a second, with clothes read 5 times a second, the camera canvas at 1× (a 720p webcam gains nothing at retina), words and positions updated 15 times a second instead of forcing layout every frame, and the glow repainted less. If a frame's work still takes over 13 ms the page settles at a steady 30 fps. The debug panel shows work per frame.

**Faces.** Light is erased from every face on the glow layer, objects fade as they near a face, and relation pictures sit below faces, wait out the count and stay out of the photo. The bright cloud between two people is smaller and dimmer.

**Motion.** Each stem has its own gesture and path (`GESTURE`, `thing.path` in `js/aura-soft.js`): 甲 limbs grow up and out, 乙 vines climb and petals spiral, 丙 long rays breathe, 丁 flames lick and the light trembles, 戊 ridges bank up almost still, 己 dust and seeds cross sideways, 庚 still then one quick stroke with coins that step and flip, 辛 points of colour flash where they stand, 壬 ribbons sweep with waves orbiting, 癸 rain falls and rings open.

**QR.** No white square: dark round modules on a pale tile of the spirit's own colour, with its edge melting into light. Machine-read with a QR reader.

**Phone.** Name, photo, then story. A Talk section holds the name others see and messages: to everyone or to whoever you just met. Messages to everyone are limited to one every 3 s across the whole gallery.

**Server.** The connection queue was the default 5, which refused connections when many phones asked at once. Now 256. Measured on this Mac through localhost, polling like the phone page: 100 phones 1.6 ms median, 300 phones 1.6 ms median with slow moments up to 0.6 s, 600 phones starts failing.

## Version B, twelfth pass: the phone tells you who you are

Hayeon tested the QR on a real phone with the VPN off, and it worked. Then:

**Phone page.** No birthday field. It opens with the spirit in large hanja and a short image of who you are (`js/stories.js`), saying whether it came from a birthday or from clothes, and who feeds you and who keeps you in shape. Then Save photo and Enter the world now. In the world: a status line and a feed of what the avatar is doing (You met a great tree! You give it your energy. The tree drinks the water.), Find me, which is a dance with the name showing, and a short message to whoever it last met.

**Messages.** Up to 24 characters, through the same word filter as names. Only to someone met, one per 6 s, shown as a paper note over them for 6 s and on their phone if they have one. Never written to disk.

**Entering.** Enter now works at once, and however someone entered, the camera drops all light and words for them even if they stay in frame, shows the joining words into Come closer, and reads nobody new for 6 s (`returnSec`). People already being read carry on.

**3-2-1.** The click now takes 3 s: big numbers, a rising bell on each, a ring closing round the face every second.

## Version B, eleventh pass: into the picture

The title and the counters are gone from the wall (`H` shows them to the operator), which also removes the only words the chorus had around it. Arrivals no longer have a notice across the top: a small paper note on the same line as the speech bubbles sits above the newcomer, with the name in handwriting. Relation pictures now play without words (`?words=1` brings them back). The sentences still appear on the camera screen and the phone, and they say what happens: The tree drinks the water, Metal prunes the tree, instead of You keep each other balanced (`GEUK_TEXT`).

## Version B, tenth pass: the birthday prompt never hides

The slots only appeared after a key was accepted, so nobody could tell a keypad was wanted. Now "Enter your birthday, or stand still" and YYYY MM DD show the whole time someone is being asked, with a thin bar for the time left. Two bugs could also make digits seem to do nothing: a first key other than 1 or 2 was silently refused, so 95… showed nothing (now 95 is 1995 and 03 is 2003, and refused keys say why), and any moment the camera lost someone erased what they had typed (now only going idle clears it). Asking time went from 6 s to 8 s, to give people time to reach the keypad. When someone walks away, Your aura is joining the world melts over about 4.6 s while Come closer fades in from 1.5 s, so the two overlap.

## Version B, ninth pass: no more black labels in the city

Names were black boxes on everyone. Now a name is handwriting in the spirit's colour with a paper edge and a wavy underline, and it only appears for a moment: 9 s on arrival or a birthday change, 8 s when named, during a dance, or 8 s when the phone's Show my name on the wall button is pressed. At all other times the city has no labels. Relation words use the same handwriting, and the arrival notice moved onto paper with an ink line, like the corner panels. The operator's list in admin.html still has every name.

## Version B, eighth pass: words on the picture, small things in the city

**Camera screen.** No boxes. Nobody here: "Come closer, alone or with a friend", large in the middle, breathing slowly. Someone detected: "Stand still, or enter your birthday", large at the bottom. Then Hold still with a count, the reveal, and "Walk this way → to enter the world". Once they have walked off it goes back to Come closer. A keypad date appears in the same place at the same size. A soft shade at the bottom keeps words readable. The top status bar now shows only with the debug panel.

**Reveal.** The paper card covered faces. Now it is words low on the screen: hanja, You are, spirit, walking name, one line, the reason, and the QR on a small paper tile, since it needs that to scan. If a face comes down to the words, only the essentials stay (`compact`). The 오방색 stripe and element percentages are gone from it. Tags above heads appear only to say whose turn it is. The relation text lost its box too.

**World.** The figures' own effects are about 60% of their size (`SPIRIT_FX.drawScale`), with marks, ground halos and motes reduced to match. The relation picture went from about 240 px to 130 px at 1080p (`SOCIAL.artK`), with thinner light lines and smaller labels. How far a spirit reaches other people changed less, so more people carry colour. Name labels are about a fifth smaller. The arrival aura stays strong on purpose.

## Version B, seventh pass: straight to the walk, and a way of being for each spirit

**After the click.** The prompt to enter a birthday kept showing after the click, which was confusing, and the wave stage wasn't needed. Now the captions run one at a time: ENTER YOUR BIRTHDAY OR JUST WAIT → the spirit → Hold still → Walk away to enter the world. The click ends everything before it. The arrow is open from the click, and leaving the frame sends them at once, with no 5-second rule. Their card and QR go with them. Pressing the keypad later still corrects a birthday, but nothing asks for it. Raising hands still rings and grows the aura.

**Neutral shimmer.** Everyone the camera can see shines in pearl light with small stars until their own spirit takes over (`SPIRITS.neutral`).

**Ten ways of being in the world** (`js/world-spirits.js`, `SPIRIT_WALK`):

| | |
| --- | --- |
| 甲 | walks straight, stops to plant saplings that stay as marks |
| 乙 | winds along with vines round the body, leaving vines and flowers |
| 丙 | a pool of warm light and turning rays; whoever it passes takes colour |
| 丁 | carries a flame and hands small flames to passers-by, which burn on for a while |
| 戊 | slow; stands with a ridge behind it, and people nearby stop and lean in |
| 己 | throws seeds that land as flowers and sprouts |
| 庚 | marches fast and straight, striking sparks; a glint crosses the shoulders |
| 辛 | stars turn round it; it stops to flash, and things close by glint |
| 壬 | rolls slowly with rings of water and a broad wash; the street takes colour |
| 癸 | surfs on a wave, weaving and leaning, leaving its own wake; the crowd ahead steps aside |

Only the 40 newest residents draw effects. Older ones keep the walk and act a quarter as often. Budgets: 160 particles, 50 touched passers-by, 1.6 marks and 0.9 notes a second. Everyone rests during the chorus, a meeting, a dance and their arrival.

## Version B, sixth pass: a keypad in the gallery

Hayeon: better than taking out a phone. Any device that types digits (a Stream Deck with keys set to send 0–9, or a USB number pad) enters the birthday, in whichever window has focus. The screen shows 8 slots, the time left as a thin bar and Solar or Lunar. A key that can't be right is refused with a shake and a low note, and a month or day that can only be one digit gets its zero. Backspace steps back, Esc clears, L is lunar. At 8 digits the spirit is decided, the digits vanish and only the spirit is named. No press for 6 s: the colour reading. Two people are asked in turn, the next with 3 s unless someone just used the keypad. Pressing later corrects the last person, and reaches the world if they have already gone. The phone keeps its birthday field for corrections. The operator's pin keys moved to alt+digit. `?pad=0` turns the keypad off.

## Version B, fifth pass: the birthday moves to the phone

Hayeon tried speaking a birthday: recognition wasn't dependable, and it wasn't clear whether it was still listening. So the phone page now has year, month, day and a lunar checkbox. The phone works out the day stem (`birthFromParts`) and sends only the stem, so the date never leaves it. The spirit changes on the camera screen with a new photo, or in the world with the arrival aura, and a birthday sent just before landing waits for the character. Typed names stay, automatic names are made again. Nothing waits for voice any more: the colour reading ends at 1.6 s, then the countdown and click. Voice and the face model are off; `aura.html?voice=1` brings back everything in the section below. The speech model is only needed for that.

## Version B, fourth pass: birthday, the click and the phone

**Spoken birthday.** A face appears, the colour reading starts, and the screen says SAY YOUR BIRTHDAY LOUDLY OR JUST SMILE. In English, Mandarin or Cantonese, a spoken date sets the spirit to that day's stem, whatever the clothes say, even after the reveal. Half a date gets a question ("March 12 — and the year?"). Lunar birthdays (農曆) are moved to the solar day. It runs on this computer (`js/voice.js`, `js/speech-worker.js`, Whisper in `vendor/models/onnx-community/`, not in git: `sh scripts/get-speech-model.sh`). `js/birthday.js` uses the same day formula as lunar-javascript (6tail), checked against published pillars in `tests/birthday.test.mjs`. Lunar dates follow the Chinese calendar, which differs from Korea's on some days.

**Two people.** Each mouth's movement is measured during a sentence (`js/smile.js`). A clear winner gets the date; otherwise it is the next person from the left, and with everyone done it corrects whoever spoke last.

**The click.** Spirit decided → aura blooms with HOLD STILL · n → shutter sound and flash → photo → "You are…" card and QR. Timings are sliders. `autoSendSec` sends them even if they stay.

**The phone page** (`name.html`). Photo with aura (save or delete, gone after 15 minutes), name, enter now, live view of the avatar (who it is with now and the relation, recent meetings, for `liveSec`, default 5 minutes) and a dance button. Load is bounded: a phone asks every 2.5 s only while its page is visible, the world reports only for phones that are asking and only on change, one dance per 9 s per avatar, photos at most 60 in memory.

**Colours.** Wood and Water hardly appeared. Now 오방색: green through blue → Wood, black, navy, charcoal → Water, a small logo no longer renames black clothes, and Wood and Water count ×1.2 when the vote is close.

**Arrival.** No crowd gathers any more. For 9 s the city dims round the newcomer and their aura opens wide with rays and rings; nobody meets them until it ends. (`social.welcome` is kept but not called.)

**Admin.** Flow timings, voice sensitivity with a live meter, pose confidence, keypoint settings, every colour threshold, element weights, a live per-person reading, and Back to defaults. All apply without a reload.

## Version B, third pass: the aura and the card

| Note | What changed | Where |
| --- | --- | --- |
| The aura looks too much like fire | The particle streaks are off. A blur now follows the body's outline, sways in a slow wave and swells gently. Objects float up, turn and fade | `js/aura-soft.js` |
| Research the ten kinds | Each spirit has its own colours, sway, reach and motif: pine sprig 甲, plum blossom 乙, the round sun 丙, silk lantern and stars 丁, five peaks 戊, dandelion seed 己, shiny coin 庚, cut jewel 辛, scallop waves 壬, dewdrops 癸. All ten are on `auras.html` | `SPIRITS` |
| A prettier, cleaner Korean card | Hanji paper, vertical hanja in ink, one red seal, a stripe of 오방색 showing the elements' shares. Head tags, relation box and caption match | `aura.html` |
| More detail and shimmer on the floating objects | All ten redrawn as small illustrations, and each object now has its own light: a halo that breathes, a bright copy that swells, a band of light that crosses it, small stars | `SHAPES`, `spriteFor` |
| The QR stands out too much | Ink on the paper with no white box, 82 px, and it fades in 3.5 s after the reveal | `drawQR` |

`?gl=1` brings back the particle layer and `?soft=0` the earlier warm glow, for comparison. The new blur first ran at 3 fps at a device pixel ratio of 2; on its own half-size canvas it holds 60.

## Version B, second pass (Hayeon's notes after trying it)

| Note | What changed | Where |
| --- | --- | --- |
| The show is too long, the synth sounds bad, the start is confusing | About 15 s instead of 50. The city dims in 1 s. No more synth choir: one short tune of 16 beats played by the five sounds visitors carry (flute, bell, pad, bowl, pluck). Measured: everyday about 0.036, the song peaks at about 0.09 | `SONG` in `js/world-chorus.js` |
| Characters meeting and relating doesn't really work | Measured first: 8 characters, about 45 s, 12 meetings, only 1 between two characters; some walked off screen. They now walk toward each other and meet halfway, newest first, and stay on screen | `findEachOther` in `js/world-social.js` |
| Effects should be precise illustrations, different per element, clear like game effects, 1–3 s, on both screens | 15 drawn animations, 2.6 s: 5 feeding, 5 overcoming, 5 same-kind. Every pair of spirits resolves to one. On the aura screen they sit above the particles. All are on `effects.html` | `js/relation-art.js` |
| New characters too much bigger than the crowd | 1.5× → 1.2× → 1× (was 2.5× → 1.6× → 1×) | `LIFECYCLE` |
| Newcomers should do something fun right away | Land with a hop and their own gesture, look left and right with a "?", neighbours come over, wave and react, the newcomer turns and waves back, then they sing. Hand-drawn reaction bubbles, no words | `welcome`, `drawEmotes` |
| Skin tone pushes readings to Earth and Fire | Skin leaves the vote: the visitor's own face colour gives a tight test, a general range is the fallback. Room light is balanced from the background. Used in memory for that one calculation; never stored or sent | `isSkinPixel`, `whiteBalanceGains` in `js/vision.js` |
| Clearer yin and yang | One rule for all elements: 진하면 陽, 연하면 陰. Lightness 60+ or dusty (saturation under 28, lightness 45+) is Yin. So burgundy and purple are now 丙, pink and peach 丁; black and navy are 壬, sky blue and slate 癸; light grey is 辛. The card says "a deep colour" or "a pale colour" | `isYin`, `classifyPixel`, `reads` in `js/elements.js` |
| Name input | Automatic names are now images: what you did + your spirit + the season or place your clothes suggest (`Waving Sun of Summer`, `?namelang=ko`: 여름의 손 흔드는 태양). Optional: a QR on the reveal card opens a phone page; the typed name replaces the automatic one, also after the character has landed, and the character reacts. Insults are refused, and the operator can reset a name in admin | `autoName`, `js/names.js`, `js/qr.js`, `name.html`, `scripts/serve.py` |
| (found while testing) old files kept running | `http.server` let the browser reuse old modules. `scripts/serve.py` sends no-store, and the launch scripts use it. After updating from an older server, press Cmd+Shift+R once | `scripts/serve.py` |

The sections below describe the first build; where they differ, the table above wins.

## Version B: what changed, and why

The art style did not change: same hand-drawn city, same figures, same line, same black-box labels. These are changes to function and idea.

### 1. "That's me!"

| Change | Why | Where |
| --- | --- | --- |
| The character wears your real clothing colour, with your second colour as an accent and your hair colour if seen | A gave every visitor of one spirit the same pastel. Colour is what people and their friends recognise first | `vision.js`, `channel.js`, `residentLook` in `world.html` |
| It repeats what you did: waved, raised hands, moved a lot, stayed quiet. This sets its gesture, speed, bounce and pauses | A's look was random. Cause and effect is what makes it feel like you | `traits.js`, `applyMotion` |
| A name with no typing: `丁火 Waving Candle`, No.37 today. It changes on the card as you move | `14:32` was not a name. Typing blocks the queue, and voice input would leave the machine | `traits.js`, card and tags |
| It lands on the side you walk in from, not anywhere along the wall | So you are looking at the right place | `startShow` |
| Your spirit keeps its own timbre and notes in the world | In A the sound was chosen from the shirt hue and random numbers | `world-audio.js`, `synthNote` in `audio.js` |
| The card says why: "Read from the red in your black clothes" | "Why am I rain?" had no answer | `readingReason` |
| A strong colour on colourless clothes names the spirit, and the ratio stays true | Black, grey and white clothes would put most winter visitors in two or three spirits | `readWithAccent` in `vision.js` |
| Larger name tags and banner, scaled to the screen | About 2 cm tall on a 2.5 m wall in A | `world.html` |
| Bug fix: a new arrival always gets a voice | A went silent after 12 residents | `pickVoices` |
| Bug fix: the glow round the head fades out | A commented-out line left a hard disc | `drawWarmAura` |

### 2. The way to the world

The arrow does not appear at detection: leaving within 5 s of the reveal means you are not sent, so it would send people away too early. It fills up during those 5 s, then flows toward the projection carrying your own aura's particles. A floor line in the room is still recommended, because the screen is behind you once you turn. `drawArrow` in `aura.html`.

### 3. Interaction at the wall

`?wall=1`: a camera above the wall. Step closer and people nearby turn and take colour. Stand still for 3 s and the recent resident dressed most like you walks over and does their gesture. Raise your hands and that area sings. Two people with hands up start the chorus. `?floor=1` still works with position only. `?wallsim=1` tests it without a camera. `wall.js`, `updateFloor`.

### 4. Harmony at every scale

| Scale | What | Where |
| --- | --- | --- |
| Encounter, about 10 s | Two people very close are joined by a line of light and act out their relation | `world-social.js` |
| Welcome ring, every arrival, about 14 s | Neighbours gather, answer your song one by one, and a wave of colour goes out | `world-social.js` |
| Grand chorus, every 5 min, about 50 s, no words | hush → five entries → all together → release | `world-chorus.js` |

In the chorus the city falls to night, because light needs dark: the glows of A barely showed on pale paper. It uses the same drawing, with lit windows. Turn it off with `?night=0` or in admin. The sound is a sung choir: one vowel per element, voiced as stacked fifths (C G D A E, the pentatonic itself). Level measured on the outgoing signal: everyday about 0.03, hush 0.005, entries 0.02 → 0.12, all together about 0.15. In A the final chord was softer than the notes before it. The centre sentence is gone. Today's meetings light up as a web at the peak.

### 5. Newcomers and the crowd

| Stage | When | Looks |
| --- | --- | --- |
| Arrival | first 2 minutes, always | 2.5×, halo, large name |
| Settled | newest 20 | 1.6×, halo, small name for 10 min |
| Citizen | the rest | crowd size, keeps colour and voice |
| Star | beyond 300 | rises together as the chorus ends |

A comet lands on a grey person who becomes the visitor, so there is no "NPC vs added" difference and the population stays the same. Grey now means "not seen yet"; over the exhibition the city fills with colour. The crowd has hidden spirits, so it can welcome and meet from the very first visitor, and a resident passing grey people wakes them for a moment. `lifecycle.js`, `addResident`.

### 6. Personal movement and encounters

Speed, bounce and pauses come from how you moved. Six acts: UNION (a third colour blooms), BOND (something is given and a small mark stays on the pavement: flower, sprout, gem, puddle, embers, chips), SPARK (bump, sparks, both hurry off), NOURISH (light flows, the receiver grows), BALANCE (circle each other), KIN (walk on together).

### Also

- Both pages cap at 60 fps (`?fps=0` removes it). On a 120 Hz screen this halves the load and the heat.
- New world code lives in its own modules; `tests/traits.test.mjs` and `tests/world.test.mjs` are new.

## Not changed, on purpose (art style)

- The black-box look of labels and banners
- The city and figure drawing
- The small particle aura on residents (A's 9 motes, 5 elements rather than 10 stems)

## Not verified yet

- A real Stream Deck or number pad: only the keyboard was tested
- Two kiosk windows on a real exhibition PC, with focus moving between them

- Real webcam: colour reading under gallery light, and the movement thresholds (`TRAITS_CONFIG`), which are tuned on simulated figures only
- Wall camera in the room: the projection lights visitors unevenly, so pose detection may struggle
- Two pose models at once (aura + wall) on the exhibition PC
- How the choir and everything else actually sound. Levels were measured; nobody has listened
- With ?voice=1 only, the face model (smile, and whose mouth moved): it has never run on a real face, and its load is not measured
- With ?voice=1 only, a real room: Hayeon's own try did not work dependably, and the cause was not diagnosed
- This phone page on a real phone. Hayeon tested the earlier one with the VPN off and it worked; the live view, messages and story are new since then
- Phones on gallery Wi-Fi: it worked on Hayeon's own network with the VPN off. Gallery or guest Wi-Fi that isolates devices from each other will block it; a hotspot from the exhibition computer or phone is the fallback
- Skin exclusion and white balance on a real camera and real skin tones: only tested on sample colour values and simulated figures
