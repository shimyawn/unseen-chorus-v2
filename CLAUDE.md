# Unseen Chorus v2 — rules for this project

Read PLAN.md before any work. It is the source of truth; this file is the short version.

## The work in one sentence
Everyone has an aura of their own. Come closer and you can see it; come together and it becomes a world.
(누구에게나 자기만의 아우라가 있다. 가까이 다가가면 보이고, 함께 모이면 하나의 세계가 된다.)
Every design decision is judged against this sentence. Before adding a feature, ask:
does it make discovering, connecting, or the harmony stronger? If not, don't add it.

## Two screens, one PC, one browser
- `aura.html`  Step 1 — portrait monitor + webcam. Mirror camera, shown CLEARLY (dark overlay ≤ 20%),
  TouchDesigner-style particle aura on top. UI = CLOSER style: solid black boxes, white type.
- `world.html` Step 2 — projector. The hand-drawn grey city from reference/v03-world-index.html.
  Keep that art style (no ctx.arc / geometric shapes for people). Visitor residents are 2–2.5× the crowd
  size and carry a small particle aura of their spirit.
- `admin.html` operations only (settings, hide residents, export log, benchmark). Never visible to visitors.
- Both visitor windows run fullscreen in the same Chrome on one PC → linked by BroadcastChannel
  ('unseen-chorus'). No server, no internet needed after first load.

## Language
- All visitor-facing UI and copy is English (aura.html, world.html). Korean copy in elements.js
  stays as data only.
- Hanja appear only when a spirit is named, always as stem + element: 丁火, 壬水 — never 丁 alone
  (`STEM[s].hanja`). Element names elsewhere (ratio bars, relations) are English: Fire, Water.

## Interaction rules
- No buttons for visitors. Come closer = read. Leave the frame (after reveal ≥ 5 s) = send to the world.
- The world is not clicked. Optional: a second camera senses where people stand in front of the projection.
- Dropped on purpose: drawing, photo upload, hug detection, per-person story bubbles, touch on the world.

## Ten spirits (天干 = five elements × yin/yang)
- Data lives in `js/elements.js` (PLAN.md §3): stem, element, yin/yang, spirit name KO/EN, colours read,
  aura motion parameters, note, reveal lines (3 variants each).
- Element from the dominant clothing colour (upper body, face excluded); yang = vivid/bright, yin = soft/deep.
- Sound: C pentatonic only. 宮=C(土) 商=D(金) 角=E(木) 徵=G(火) 羽=A(水). Yang = low octave, yin = high.
- Pair relation, first match wins: 天干合 > signature pairs (10) > 沖 > 相生 > 相剋 > 比和.
  Every one of the 55 pairs must resolve. A shared base connection line sits under every pair.

## Privacy
Never store or send video or faces. Only stem, colour values, body ratio, seed, partner id cross windows.

## Engineering
- Vanilla JS modules. Libraries via CDN only: MediaPipe Tasks Vision 0.10.14 (or MoveNet from CLOSER —
  benchmark both), Tone.js 14.8, three.js (or raw WebGL2) for the aura renderer.
- All numbers in a `CONFIG` object. `D` key = debug panel (fps, people, state).
- Test hooks: `?sim=N` (N virtual people, mouse-driven), `?stem=壬`, `?sim=2&a=丙&b=甲`, `?bench=1`.
- Limits to respect (PLAN.md §8-1): Step 1 = 1–4 people (best 2); world = ~600 crowd,
  ≤ 100 walking residents, older residents become stars in the sky. Store residents in IndexedDB.
- Work one step at a time (C0 → C9 in PLAN.md §8-3). Finish, show me, commit, then continue.
- Run locally with `python3 -m http.server 8000` (camera needs localhost or https).

## Reference files (read, don't edit)
- reference/CLOSER.html — detection + connection effect + black-box UI the professor liked
- reference/v03-world-index.html — hand-drawn city world, crowd, sound, admin panel
- reference/v03-join.html — two-window link and face-triggered colour reading
