# Pre-show — the craft brief (27 Nov 2026)

Hayeon, 05:36: "티저도 디벨롭해줘 — 훨씬 정교하고 한 프레임 한 프레임이 밀도 있게."
This is the standard every shot is held to. It collects what the research on code-made animation agrees on, fitted to this film.

## The film
- 66 s, 1920 × 1080, 30 fps. `preshow.html` + `js/preshow/core.js` (shared kit) + `act-a.js` (0–23 s) · `act-b.js` (23–51 s) · `act-c.js` (51–66 s).
- Title: 氣色 · 기색 · The Colour of Qi. The instrument: the Aurascope. The figures: Auravatars (the work's own, `js/figure.js`).
- Story: born with an aura → we lost it (form and all: dark human silhouettes trudging) → the Aurascope → alone: "You are Wood" → together → three quick pairs → the world → Come closer.
- 氣 first meant steam and breath: something unseen made visible for a moment. Use that: breath, vapour, gathering (聚) and dispersing (散) are this film's native motions.

## The render contract (never break)
1. Every pixel is a pure function of `t`: `window.renderPre(t)`. No clock, no `Math.random()` (use `rng(seed)`), no state carried between frames.
2. Timings of every action that makes a sound are fixed — see `scripts/preshow-sound.py` (jumps, landings, bursts, scans, the crash, the gulp, the shockwave) and the narration times in `NARRATION`. Add around them; do not move them.
3. Each act edits only its own file. `core.js` is shared: add helpers in your own act file instead. If you truly need a change in core, make it additive (a new exported function or an optional argument) and say so in your report.
4. No plain fades between shots. No black bars. Captions stay legible (never across a face or the instrument's edge).
5. A frame must draw in well under 200 ms on this machine, or the film cannot be rendered.

## What "dense" means here
A paused frame at any half second should hold as a finished image. In each shot, check for all of these:
- **Depth in three planes.** Foreground (out-of-focus motes, a soft shape passing close to the lens), the action, and a background that is somewhere (a floor that catches light, far figures, haze). Parallax between them when the camera moves.
- **Light that behaves.** Every Auravatar lights the floor and its neighbours in its own colour; a glow on the ground under a jump shrinks and sharpens on landing; rim light on whatever stands near a light.
- **Follow-through and overlapping action.** The body arrives, then the head, then the trailing drops, arms and tongues, each a few frames late. Nothing stops all at once.
- **Secondary action.** Blinks of the heart-light, a glance (lean) before a move, a breath between jumps (4 s in, out), a small recoil in the bystanders when something lands.
- **Arcs, anticipation, smears.** Fast moves travel on arcs, start with a counter-move, and on the fastest two frames stretch into a smear instead of teleporting.
- **Contact.** Landings raise a ring of dust and a flash on the floor; a squash spreads the pool of light; a take-off leaves a puff.
- **Atmosphere.** Vapour rising from the figures (it is 氣), slow dust in the light, a faint haze that thickens with distance.
- **Staging.** One thing to look at per shot; everything else is quieter, darker or softer. Use depth of field (blurred copies) to say where to look.
- **Type as a character.** Words arrive with weight, sit on a baseline grid, and leave on the cut.

## The lens
`post(t, { bloom, vignette, grain })` in core ends every frame. Tune it per shot from `preshow.html` if a shot needs it; say so in your report.

## How to work
- Block → refine → polish. Before polishing, print stills for the whole range of your act every 0.5 s and look at them as a contact sheet; fix the emptiest frames first.
- Verify with stills (the film is rendered headlessly): `python3 scripts/serve.py <port>` in the same shell command as a Playwright script that opens `preshow.html?still=1`, waits for `window.ready`, calls `window.renderPre(t)` and screenshots `#c`. Look at the images you make.
- Leave a short comment at each new device saying what it is for. Keep the house style of the code (compact, commented where a decision was made).
