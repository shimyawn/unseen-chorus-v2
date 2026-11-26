import { BOX, QOF, SPR, GREY, SLIM, CANDLE, DUR, FIG, H, JEWEL, LINES, MOUNT, NAME, NIGHT, PAPER, QS, ROCK, SEA, STEMS, SUN, TAU, TREE, W, back, burst, cam, char, chartFor, cl, cv, disc, elastic, ez, floor, g, grain, grainC, hsl, idle, jump, jumps, lin, look, mote, pop, post, ring, ringWipe, ripples, say, seg, spring, sprite, streaks } from './core.js';
import { rng, css } from '../aura-art.js';
import { figureSprite } from '../figure.js';
// (27 Nov 05:36, Hayeon: "훨씬 정교하고 한 프레임 한 프레임이 밀도 있게") act C, drawn again shot by shot. Craft brief: docs/PRESHOW-CRAFT.md.
// The faces this act sets type in are loaded before the first frame (the page only waits for four of them), so a still never falls back to another face.
await Promise.all([['700 200px Inter'], ['900 34px "Noto Serif KR"', '金木水火土'], ['500 24px "IBM Plex Mono"'], ['700 100px "Qi Title"', '氣色기색'], ['italic 150px "Instrument Serif"']].map(f => document.fonts.load(...f).catch(() => {})));

// ── small tools of this act ──
const INK = '#141824', mix = (a, b, k) => a + (b - a) * k, frac = v => v - Math.floor(v), tone = (c, ds, dl) => [c[0], Math.max(0, Math.min(96, c[1] + ds)), Math.max(4, Math.min(97, c[2] + dl))];
// a soft dot from a small bitmap painted once per colour: the vapour, dust and sparks of this act are hundreds of these, so they must cost one drawImage each
const DOTC = new Map();
function dot(c, x, y, r, a) { if (a <= .012 || r <= .3) return; const key = (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0); let d = DOTC.get(key);
  if (!d) { d = document.createElement('canvas'); d.width = d.height = 64; const x2 = d.getContext('2d'), q = x2.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, hsl([c[0], c[1], 95], 1)); q.addColorStop(.36, hsl(c, .6)); q.addColorStop(1, hsl(c, 0)); x2.fillStyle = q; x2.fillRect(0, 0, 64, 64); DOTC.set(key, d); }
  const ga = g.globalAlpha; g.globalAlpha = ga * cl(a); g.drawImage(d, x - r * 3, y - r * 3, r * 6, r * 6); g.globalAlpha = ga; }
// print halftone: one path of dots on a turned grid; fn(x, y) → 0…1 is the size of the dot there
function halftone(col, a, fn, step = 30, ang = .32) { g.save(); g.fillStyle = col; g.globalAlpha *= a; g.beginPath(); const ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(2300 / step);
  for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) { const x = W / 2 + (i * ca - j * sa) * step, y = H / 2 + (i * sa + j * ca) * step; if (x < -90 || x > W + 90 || y < -90 || y > H + 90) continue; const r = fn(x, y) * step * .66; if (r > .7) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill(); g.restore(); }
// speed lines of an impact frame: thin wedges that point at (cx, cy) and stop short of it
function zoomLines(cx, cy, n, r0, seed, col, a) { if (a <= .01) return; const r = rng(seed); g.save(); g.fillStyle = col; g.globalAlpha *= cl(a); g.beginPath();
  for (let i = 0; i < n; i++) { const an = r() * TAU, w = .004 + r() * .02, ri = r0 * (.7 + r() * 1.1), R = 2400; g.moveTo(cx + Math.cos(an) * ri, cy + Math.sin(an) * ri); g.lineTo(cx + Math.cos(an - w) * R, cy + Math.sin(an - w) * R); g.lineTo(cx + Math.cos(an + w) * R, cy + Math.sin(an + w) * R); g.closePath(); } g.fill(); g.restore(); }
function starPath(x, y, r1, r2, n, rot, seed) { const r = seed ? rng(seed) : () => .5; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = (i % 2 ? r2 : r1) * (.78 + r() * .44); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function star(x, y, r1, r2, n, rot, seed, fill, line, lw = 8) { if (r1 <= 1) return; g.save(); g.lineJoin = 'round'; starPath(x, y, r1, r2, n, rot, seed); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } g.fillStyle = fill; g.fill(); g.restore(); }
// a camera jolt: [dx, dy] that rings down after u0
const jolt = (u, u0, amp, f = 80, d = 13) => u < u0 ? [0, 0] : [amp * Math.exp(-(u - u0) * d) * Math.sin((u - u0) * f + 1), amp * .7 * Math.exp(-(u - u0) * d) * Math.cos((u - u0) * f * 1.37)];
/** a label that slams in: q = time since its hit. It arrives too big, lands, and rings. A block of ink behind it gives it weight. o: { fill, ink, skew, track, sx, sy, ghost: [[colour, dx, dy]…] } */
function slam(txt, x, y, size, rot, q, o = {}) { if (q < 0) return; const s = q < .085 ? 1 + 1.1 * (1 - ez(q / .085)) : 1 - .07 * Math.exp(-(q - .085) * 16) * Math.cos((q - .085) * 46), ink = o.ink || INK, dp = size * .075;
  g.save(); g.translate(x, y); g.rotate(rot); g.transform(1, 0, o.skew ?? -.14, 1, 0, 0); g.scale(s * (o.sx || 1), s * (o.sy || 1)); g.font = `700 ${size}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.letterSpacing = (o.track ?? -3) + 'px';
  for (const [c, dx, dy] of o.ghost || []) { g.fillStyle = c; g.fillText(txt, dx, dy); }
  g.strokeStyle = g.fillStyle = ink; g.lineWidth = size * .1; for (let d = dp; d > 0; d -= 4) g.strokeText(txt, d, d * .9);
  g.strokeText(txt, 0, 0); g.fillStyle = o.fill || PAPER; g.fillText(txt, 0, 0);
  g.globalAlpha = .5; g.strokeStyle = '#fff'; g.lineWidth = 2; g.save(); g.beginPath(); g.rect(-size * 4, -size, size * 8, size * .52); g.clip(); g.strokeText(txt, -3, -3); g.restore(); g.restore(); }
/** the small caption that names the relation: a rule, the English in mono, the hanja in serif; it is wiped in from the left. o: { align: 'right', col } */
function caption(en, hj, x, y, k, o = {}) { if (k <= 0) return; g.save(); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const fe = '500 28px "IBM Plex Mono", monospace', fh = '900 40px "Noto Serif KR", serif';
  g.font = fe; g.letterSpacing = '4px'; const we = g.measureText(en).width; g.font = fh; g.letterSpacing = '8px'; const wh = hj ? g.measureText(hj).width : 0, rule = 44, tw = rule + 18 + we + (hj ? 22 : 0) + wh, x0 = o.align === 'right' ? x - tw : x, kk = ez(k);
  g.fillStyle = o.col || INK; if (kk < 1) g.fillRect(x0 + (tw + 10) * kk, y - 30, 14, 38);
  g.beginPath(); g.rect(x0 - 4, y - 50, (tw + 10) * kk, 76); g.clip(); g.fillRect(x0, y - 11, rule, 4); g.font = fe; g.letterSpacing = '4px'; g.fillText(en, x0 + rule + 18, y); if (hj) { g.font = fh; g.letterSpacing = '8px'; g.fillText(hj, x0 + rule + 18 + we + 22, y + 4); } g.restore(); }
// the floor of a colour field: a darker slab with a lit edge, a few dry strokes, so the figures stand somewhere
function slab(feet, col, a = .13, seed = 5) { g.save(); const q = g.createLinearGradient(0, feet + 16, 0, H + 90); q.addColorStop(0, col); q.addColorStop(1, 'rgba(20,24,36,0)'); g.globalAlpha = a * 2.2; g.fillStyle = q; g.fillRect(-90, feet + 16, W + 180, H); g.globalAlpha = .4; g.fillStyle = '#fff'; g.fillRect(-90, feet + 13, W + 180, 3);
  const r = rng(seed); g.globalAlpha = a * 1.6; g.fillStyle = col; for (let i = 0; i < 26; i++) { const x = -60 + r() * (W + 60), y = feet + 40 + r() * r() * 230; g.fillRect(x, y, 30 + r() * 190, 2 + r() * 3); } g.restore(); }
function vignette(col, a) { g.save(); const q = g.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, H * 1.12); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, col); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-90, -90, W + 180, H + 180); g.restore(); }
// debris: chips thrown on arcs with gravity; they land and stay as litter. kind 0 = leaf, 1 = shard. s = seconds since the hit
function chips(x0, y0, ground, s, n, seed, cols, o = {}) { if (s <= 0) return; const r = rng(seed); g.save(); g.lineJoin = 'round';
  for (let i = 0; i < n; i++) { const an = -Math.PI / 2 + (r() - .5) * (o.fan ?? 2.5), v = (o.v0 ?? 520) + r() * (o.v1 ?? 900), vx = Math.cos(an) * v, vy = Math.sin(an) * v, G = 2600, gy = ground + r() * 70 - y0, tl = (-vy + Math.sqrt(vy * vy + 2 * G * gy)) / G, tt = Math.min(s, tl), sz = (o.size ?? 13) * (.6 + r()), sp = (r() - .5) * 26, kind = i % 2, late = r() * (o.late ?? 0);
    if (s < late) continue; const ts = Math.min(s - late, tl), x = x0 + (o.spread ?? 0) * (r() - .5) + vx * ts, y = y0 + vy * ts + .5 * G * ts * ts; if (tt < 0) continue;
    g.save(); g.translate(x, y); g.rotate(sp * ts + i); g.fillStyle = cols[i % cols.length]; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); if (kind) { g.moveTo(-sz, sz * .5); g.lineTo(sz * .2, -sz); g.lineTo(sz, sz * .6); g.closePath(); } else g.ellipse(0, 0, sz, sz * .46, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); } g.restore(); }
// little four-point sparkles that circle a dizzy head
function dizzy(x, y, rx, u, n, col, a) { if (a <= .02) return; for (let i = 0; i < n; i++) { const an = u * 16 + i / n * TAU, sx = x + Math.cos(an) * rx, sy = y + Math.sin(an) * rx * .3, k = .7 + .3 * Math.sin(an); g.save(); g.globalAlpha *= cl(a); star(sx, sy, 22 * k, 7 * k, 4, u * 9 + i, 0, col, INK, 4); g.restore(); } }
// puffs of dust that roll out along the floor from (x, y)
function puff(x, y, s, n, seed, col, dir = 0, R = 150) { if (s <= 0 || s > .6) return; const r = rng(seed), k = s / .6, e = 1 - Math.pow(1 - k, 3); g.save(); g.fillStyle = col; for (let i = 0; i < n; i++) { const d = (dir || (r() < .5 ? -1 : 1)) * R * (.3 + r() * .7) * e, rr = (10 + r() * 22) * (1 - k * .55); g.globalAlpha = .7 * (1 - k); g.beginPath(); g.arc(x + d, y - r() * 26 * e - rr * .3, rr, 0, TAU); g.fill(); } g.restore(); }

// the figures are made of light, and light is lost on a pale field: a soft shade of the field's own colour stands behind each one (a printed drop shadow)
function shade(x, y, h, c, a = .72) { g.save(); g.translate(x, y - h * .62); g.scale(1, 1.15); const q = g.createRadialGradient(0, 0, 0, 0, 0, h * .95); q.addColorStop(0, hsl(c, a)); q.addColorStop(.55, hsl(c, a * .6)); q.addColorStop(1, hsl(c, 0)); g.fillStyle = q; g.fillRect(-h, -h, h * 2, h * 2); g.restore(); }

// ═════ ACT 4b — three other pairs, fast (51 – 54.6): each on its own printed field of colour, each with its own layout ═════
// u = 0…1 over 1.2 s. The times of the hits are the sound's (scripts/preshow-sound.py): CRASH u = .358, the bonk u = .817 · GULP u = .35 – .533, the giggles .625 .708 .79 · TWINS take off at u = .05 and .5.
export function mini(u, kind) { g.save(); if (kind === 0) crash(u); else if (kind === 1) gulp(u); else twins(u); g.restore(); }

// 14a  庚金 × 甲木 (沖): the rock and the tree run at each other on a split field; the seam between the two colours takes the blow; then the rock comes down on the tree's head
function crash(u) { const FA = FIG[ROCK], FB = FIG[TREE], feet = 812, h = 320, U0 = .358, U1 = .817, q = u - U0, b = u - U1, fA = q >= 0 && q < .028, fB = q >= .028 && q < .056, fC = b >= 0 && b < .028, cx = 968, cy = feet - 215;
  const colA = tone(FA.fill.mid, 20, -15), colB = tone(FB.fill.mid, 20, -17), shA = tone(FA.me, 0, -30), shB = tone(FB.me, 0, -32), gold = [46, 100, 62], j1 = jolt(u, U0, 34), j2 = jolt(u, U1, 20); g.translate(j1[0] + j2[0], j1[1] + j2[1]);
  // the moves
  const lean = seg(u, .02, .2) * (1 - seg(u, .22, .3)), run = Math.pow(lin(u, .22, U0), 2.4), rec = q > 0 ? 1 - Math.exp(-q * 13) : 0, wob = q > 0 ? Math.exp(-q * 10) * Math.cos(q * 44) : 0, thrown = q > 0 ? Math.sin(lin(q, 0, .17) * Math.PI) : 0;
  let xa = 470 - 70 * lean + 400 * run - 150 * rec, xb = 1450 + 70 * lean - 380 * run + 170 * rec, ya = 0, ra = -.16 * lean + .24 * run * (1 - rec) - .3 * thrown, rb = .16 * lean - .24 * run * (1 - rec) + .3 * thrown, sya = 1 - .17 * run * (1 - rec) + .3 * wob, syb = sya;
  const topY = h * 1.02, cr = seg(u, .54, .62) * (1 - lin(u, .62, .66)), f1 = lin(u, .62, U1), f2 = lin(u, U1, .985); sya *= 1 - .3 * cr;
  if (u >= .62 && u < U1) { xa = mix(720, xb - 26, f1); ya = topY * f1 + 4 * 150 * f1 * (1 - f1); ra = mix(-.34, .5, ez(f1)); sya *= 1 + .16 * Math.sin(f1 * Math.PI); }
  if (b >= 0) { xa = mix(xb - 26, 790, f2); ya = topY * .62 * (1 - f2) + 4 * 210 * f2 * (1 - f2); ra = .5 * (1 - ez(f2)) - .5 * Math.sin(f2 * Math.PI); sya = u > .985 ? 1 - .3 * Math.exp(-(u - .985) * 30) : 1 + .1 * Math.sin(f2 * Math.PI);
    syb = .9 - .44 * Math.exp(-b * 11) * Math.cos(b * 38); rb = .12 * Math.exp(-b * 5) * Math.sin(b * 46); } else if (f1 > .35) { syb *= 1 + .07 * ez((f1 - .35) / .65); rb -= .07 * ez((f1 - .35) / .65); }   // the tree looks up, a moment too late
  // the field: two colours and a slanted seam that rings when they hit; halftone of each colour crosses into the other
  const seam = y => W / 2 + 10 + (540 - y) * .2 + (q > 0 ? 54 * Math.exp(-q * 9) * Math.sin(q * 58) : 0);
  if (fA) { g.fillStyle = '#FFFBEA'; g.fillRect(-90, -90, W + 180, H + 180); zoomLines(cx, cy, 80, 340, 5, INK, 1); star(cx, cy, 360, 190, 13, .2, 3, hsl(gold), INK, 12); }   // impact frame 1: ink on white, the star
  else { g.fillStyle = fC ? hsl([48, 100, 64]) : css(colA); g.fillRect(-90, -90, W + 180, H + 180); if (!fC) { g.fillStyle = css(colB); g.beginPath(); g.moveTo(seam(-90), -90); g.lineTo(W + 90, -90); g.lineTo(W + 90, H + 90); g.lineTo(seam(H + 90), H + 90); g.fill();
      halftone(css(colB), .7, (x, y) => { const d = seam(y) - x; return d > 0 ? cl(1 - d / 520) * .82 : 0; }); halftone(css(colA), .7, (x, y) => { const d = x - seam(y); return d > 0 ? cl(1 - d / 520) * .82 : 0; });
      halftone('#fff', .28, (x, y) => cl(1 - Math.hypot(x - 250, y - 120) / 700) * .5, 22, .9); }
    slab(feet, INK, .12, 5); if (fC) zoomLines(xb, feet - h * .9, 60, 250, 9, INK, .9); }
  if (!fA && !fC) { zoomLines(cx, cy, 46, 300 + 500 * lin(q, .056, .2), 5 + Math.floor(u * 36), '#fff', .8 * (q > .056 ? 1 - lin(q, .056, .2) : 0)); star(cx, cy, 300 * (1 - seg(q, .05, .2)) * (q > 0 ? 1 : 0), 150 * (1 - seg(q, .05, .2)), 13, .2 + q * 2, 3, hsl(gold), INK, 10); }
  // the run-in: streaks behind each runner, dust at the heels, a smear of ghost bodies on the fastest frames
  if (run > .02 && q < 0) { g.save(); g.strokeStyle = INK; g.lineCap = 'round'; const r = rng(21); for (let i = 0; i < 22; i++) { const left = i % 2 === 0, y = feet - 30 - r() * h * 1.15, l = (120 + r() * 420) * run, x = left ? xa - 150 - r() * 60 : xb + 150 + r() * 60; g.globalAlpha = (.25 + r() * .5) * run; g.lineWidth = 2 + r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (left ? -l : l), y); g.stroke(); } g.restore();
    for (let jn = 3; jn >= 1; jn--) { g.save(); g.globalAlpha = .34 * run / jn; char({ k: TREE, x: xb + 62 * jn * run, y: feet, h, m: { y: 0, sy: syb }, rot: rb, t: u * 3, ph: 1, spot: 0 }); char({ k: ROCK, x: xa - 62 * jn * run, y: feet, h, m: { y: 0, sy: sya }, rot: ra, t: u * 3, ph: 0, spot: 0 }); g.restore(); } }
  puff(430, feet, u - .22, 7, 3, '#fff', -1); puff(1490, feet, u - .22, 7, 4, '#fff', 1); puff(cx, feet, q, 12, 6, '#fff', 0, 330); puff(720, feet, u - .62, 6, 7, '#fff', -1, 120); puff(790, feet, u - .985, 6, 8, '#fff', 0, 120);
  shade(xb, feet, h * 1.15 * syb, shB); shade(xa, feet - ya, h, shA);
  const B = char({ k: TREE, x: xb, y: feet, h, m: { y: 0, sy: syb }, rot: rb, t: u * 3, ph: 1 });
  if (u >= .62 && u < .985) for (let jn = 2; jn >= 1; jn--) { const uu = u - .02 * jn, g1 = lin(uu, .62, U1), g2 = lin(uu, U1, .985); g.save(); g.globalAlpha = .26 / jn; char({ k: ROCK, x: uu < U1 ? mix(720, xb - 26, g1) : mix(xb - 26, 790, g2), y: feet, h, m: { y: uu < U1 ? topY * g1 + 600 * g1 * (1 - g1) : topY * .62 * (1 - g2) + 840 * g2 * (1 - g2), sy: sya }, rot: ra, t: u * 3, ph: 0, spot: 0 }); g.restore(); }   // the rock's arc leaves a smear
  const A = char({ k: ROCK, x: xa, y: feet, h, m: { y: ya, sy: sya }, rot: ra, t: u * 3, ph: 0 });
  // what flies: leaves and shards from the blow (they stay on the floor), sparks, then leaves shaken out of the crown by the bonk, and stars round a dizzy head
  chips(cx, cy, feet + 20, q * 1.2, 20, 11, [hsl(tone(FB.me, 0, -4)), hsl(tone(FA.me, -10, 22)), hsl(tone(FB.light, 0, -8)), '#fff']); burst(gold, FA.light, cx, cy, u, U0, 30, 420, 8);
  chips(xb, feet - h * .95, feet + 20, b * 1.2, 12, 17, [hsl(tone(FB.me, 0, -4)), hsl(tone(FB.light, 0, -6))], { fan: 3, v0: 260, v1: 520, spread: 200, size: 12 });
  if (b >= 0) { star(xb - 10, B.top + 40, 150 * (1 - seg(b, .03, .14)), 70 * (1 - seg(b, .03, .14)), 9, b * 3, 4, '#fff', INK, 8); dizzy(xb, B.top + 10, 150, u, 5, hsl(gold), seg(b, .05, .1)); }
  vignette('rgba(20,24,50,1)', .34);
  // type: the label fills the top and takes the blow too; the caption sits bottom left
  if (!fA) slam('CRASH!', 566, 262, 204, -.07, q - .028, { fill: PAPER }); caption('METAL CUTS WOOD', '金剋木', 112, 1008, lin(u, .1, .3));
  if (fB) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(-90, -90, W + 180, H + 180); g.restore(); } }   // impact frame 2: the same picture in negative

// 14b  戊土 × 壬水 (土剋水): the mountain breathes in, the sea's own colour field is pulled off the page with it, one gulp, a thud, three giggles and a hiccup
function gulp(u) { const FA = FIG[MOUNT], FB = FIG[SEA], feet = 836, U0 = .35, U1 = .533, b = u - U1, fT = b >= 0 && b < .028, colA = tone(FA.fill.mid, 20, -13), colB = tone(FB.fill.mid, 22, -18), shA = tone(FA.me, 0, -30), shB = tone(FB.me, 0, -30), j1 = jolt(u, U1, 30); g.translate(j1[0], j1[1]);
  const inh = seg(u, .06, .33), lunge = seg(u, U0, .46), down = seg(u, .46, U1), eat = seg(u, U0, .5), gig = jumps(u, [[.61, .075, 36], [.693, .075, 44], [.775, .075, 36]]), hic = jump(u, .86, .1, 26);
  const sa = 1 + .4 * inh - .14 * seg(u, U1, .62), xa = 690 - 46 * inh * (1 - lunge) + 250 * lunge * (1 - seg(u, .5, .64)) + 70 * seg(u, .5, .64), ra = -.15 * inh * (1 - lunge) + .34 * lunge * (1 - down) + (b > .07 ? .07 * Math.sin((u - .61) / .083 * Math.PI) * (u < .86 ? 1 : 0) : 0), ha = 360 * sa;
  const ma = { y: gig.y + hic.y + 90 * Math.sin(lin(u, U0, U1) * Math.PI), sy: (1 + .13 * inh * (1 - lunge)) * gig.sy * hic.sy * (b > 0 ? 1 - .34 * Math.exp(-b * 12) * Math.cos(b * 40) : 1) };
  const pull = seg(u, .1, U0), mouth = [xa + 40, feet - ha * .95], xb0 = 1290 - 130 * pull + (pull > 0 && eat === 0 ? 10 * Math.sin(u * 90) : 0), xb = mix(xb0, mouth[0], eat), yb = (feet - mouth[1]) * eat + 4 * 110 * eat * (1 - eat), sb = 1 - .78 * eat, ab = cl((1 - eat) / .12);
  // the field: earth everywhere; the sea's blue is a great disc around the drop that is dragged, stretched and swallowed with it
  g.fillStyle = fT ? hsl(tone(FB.me, 10, 4)) : css(colA); g.fillRect(-90, -90, W + 180, H + 180);
  if (!fT) { const fr = 700 * (1 - ez(eat)) * (1 - .12 * pull), fx = mix(1420, mouth[0], ez(eat)) - 60 * pull, fy = mix(feet - 230, mouth[1], ez(eat)); if (fr > 2) { g.save(); g.translate(fx, fy); g.rotate(-.12 * pull); g.scale(1 + .5 * pull * (1 - eat) + 1.2 * eat * (1 - eat), 1 - .1 * pull); g.fillStyle = css(colB); g.beginPath(); g.arc(0, 0, fr, 0, TAU); g.fill(); g.restore(); }
    halftone(css(colB), .75, (x, y) => { const d = Math.hypot((x - fx) / (1 + .5 * pull * (1 - eat)), y - fy) - fr; return d > 0 ? cl(1 - d / 300) * .8 * (fr > 2 ? 1 : 0) : 0; }, 30, .5);
    halftone(css(tone(colA, 16, -12)), .5, (x, y) => cl(1 - Math.hypot(x - 60, y - 1040) / 900) * .7, 26, .2); halftone('#fff', .3, (x, y) => cl(1 - Math.hypot(x - 620, y - 60) / 640) * .5, 22, .9);
    if (b > 0 && b < .3) { g.save(); g.strokeStyle = css(colB); g.globalAlpha = 1 - b / .3; g.lineWidth = 26 * (1 - b / .3); g.beginPath(); g.arc(xa, feet - 200, 200 + b * 4200, 0, TAU); g.stroke(); g.lineWidth = 8 * (1 - b / .3); g.beginPath(); g.arc(xa, feet - 200, 120 + b * 3300, 0, TAU); g.stroke(); g.restore(); } }   // the swallowed colour leaves as one ring
  else zoomLines(xa, feet - 230, 70, 380, 12, '#fff', .9);
  slab(feet, 'rgb(70,40,20)', .12, 9);
  // the breath in: dashed lines of air and drops peeled off the sea, all bending to the mouth
  if (inh > .02 && eat < 1) { g.save(); g.strokeStyle = '#fff'; g.lineCap = 'round'; const r = rng(33); for (let i = 0; i < 18; i++) { const y0 = feet - 60 - r() * 620, x0 = 1150 + r() * 800, l = 60 + r() * 130; g.setLineDash([l, 70 + r() * 160]); g.lineDashOffset = u * 2600 + r() * 400; g.lineWidth = 2 + r() * 5; g.globalAlpha = (.3 + r() * .5) * inh * (1 - eat); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mix(x0, mouth[0], .5), mix(y0, mouth[1], .5) - 120 + r() * 240, mouth[0] + 60, mouth[1] + (r() - .5) * 90); g.stroke(); } g.restore();
    const r2 = rng(34); for (let i = 0; i < 12; i++) { const s0 = .12 + r2() * .3, k = (u - s0) / .13, oy = r2() * 260; if (k <= 0 || k >= 1) continue; const e = k * k; dot(i % 2 ? FB.light : FB.me, mix(xb0 - 40, mouth[0], e), mix(feet - 60 - oy, mouth[1], e) - Math.sin(k * Math.PI) * 90, 9 + 7 * (1 - k), .95); } }
  puff(xa + 150, feet, b, 12, 13, '#fff', 0, 300); puff(1290, feet, u - .36, 6, 14, '#fff', -1, 220);
  const seaF = () => { if (ab <= 0) return; g.save(); g.globalAlpha = ab; shade(xb, feet - yb, 300 * sb, shB); char({ k: SEA, x: xb, y: feet, h: 300 * sb, m: { y: yb, sy: 1 - .2 * pull * (1 - eat) + .3 * eat * (1 - eat) }, rot: -.34 * pull - 1.1 * eat, t: u * 3, ph: 1, spot: 1 - eat }); g.restore(); };
  if (eat > .55) seaF(); shade(xa, feet - ma.y, ha * .9, shA); const A = char({ k: MOUNT, x: xa, y: feet, h: ha, m: ma, rot: ra, t: u * 3, ph: 0 }); if (eat <= .55) seaF();
  // inside: the sea still glows in the belly, and bobs with each giggle; giggle marks beside the head; one bubble and one drop come back up (it lets go)
  if (eat >= 1) { const by = A.core + 40 - gig.y * .5, pu = .8 + .2 * Math.sin(u * 50); g.save(); g.globalCompositeOperation = 'screen'; dot(FB.me, xa, by, 44 * pu, .9); dot(FB.light, xa, by, 22 * pu, .9); for (let i = 0; i < 4; i++) dot(FB.light, xa + Math.sin(u * 30 + i * 2) * 50, by + Math.cos(u * 24 + i) * 30, 9, .9); g.restore();
    for (const [gu, sd] of [[.625, -1], [.708, 1], [.79, -1]]) { const k = (u - gu) / .07; if (k < 0 || k > 1) continue; g.save(); g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; g.globalAlpha = 1 - k * k; for (let i = 0; i < 3; i++) { const an = -Math.PI / 2 + sd * (.5 + i * .34), r0 = ha * .5 + 30 + 50 * k, r1 = r0 + 46; g.beginPath(); g.moveTo(xa + Math.cos(an) * r0, A.top + 90 + Math.sin(an) * r0 * .7); g.lineTo(xa + Math.cos(an) * r1, A.top + 90 + Math.sin(an) * r1 * .7); g.stroke(); } g.restore(); }
    const hk = lin(u, .875, 1); if (u > .875) { const bx = xa + 40 + 60 * hk, byy = A.top - 10 - 250 * ez(hk); g.save(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.globalAlpha = .9; g.beginPath(); g.arc(bx, byy, 20 + 16 * hk, 0, TAU); g.stroke(); g.restore(); dot(FB.light, bx - 8, byy - 8, 6, .9);
      dot(FB.me, xa + 150 + 300 * hk, A.top + 40 - 4 * 190 * hk * (1 - hk) + 330 * hk * hk, 15, 1); } }
  chips(xa + 130, feet - 10, feet + 24, b * 1.2, 12, 23, [hsl(tone(FA.me, 0, -6)), hsl(tone(FB.light, 0, -4)), '#fff'], { fan: 2.2, v0: 300, v1: 700, size: 11, spread: 320 });
  vignette('rgba(60,30,20,1)', .3);
  // type: the label drops into the space the sea left, letter by letter, as if going down; the caption hangs under it
  const L = 'GULP!', q0 = u - .47; g.font = '700 236px Inter, sans-serif'; let lx = 1090; for (let i = 0; i < L.length; i++) { const w = g.measureText(L[i]).width; slam(L[i], lx + w / 2, 440 + i * 36 + (b > 0 ? -26 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 30 + i)) : 0), 236, .04 + i * .014, q0 - i * .022, { fill: PAPER, skew: -.1 }); lx += w + 6; }
  caption('EARTH HOLDS WATER', '土剋水', 112, 118, lin(u, .1, .3)); }

// 14c  丙火 × 丙火 (比和): one sun and its mirror image jump in step either side of a fold; rays turn behind them; the label is printed twice and falls into register on the landing
function twins(u) { const F = FIG[SUN], feet = 668, h = 300, m = jumps(u, [[.05, .42, 170], [.5, .42, 210]]), L1 = .378, L2 = .828, air = cl(m.y / 170), land = Math.max(u >= L1 ? Math.exp(-(u - L1) * 9) : 0, u >= L2 ? Math.exp(-(u - L2) * 9) : 0), clap = Math.max(0, 1 - Math.abs(u - .256) / .03, 1 - Math.abs(u - .706) / .03);
  const col = tone(F.fill.mid, 18, -12), shF = tone(F.me, 0, -26), hot = tone(F.me, 8, 4), j1 = jolt(u, L1, 16), j2 = jolt(u, L2, 22); g.translate(j1[0] + j2[0], j1[1] + j2[1]);
  // the field: turning rays from the fold, rings of halftone, two pale suns behind the two suns
  g.fillStyle = css(col); g.fillRect(-90, -90, W + 180, H + 180); g.save(); g.translate(W / 2, feet - 120); g.rotate(u * .5); g.fillStyle = css(tone(col, 10, 7)); g.globalAlpha = .55 + .4 * land; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 2400, Math.sin(a) * 2400); g.lineTo(Math.cos(a + TAU / 32) * 2400, Math.sin(a + TAU / 32) * 2400); } g.fill(); g.restore();
  halftone(css(tone(hot, 0, -6)), .5, (x, y) => { const d = Math.hypot(x - W / 2, y - (feet - 120)); return (.5 + .5 * Math.sin(d / 62 - u * 9)) * cl((d - 380) / 700) * .8; }, 28, .4); halftone('#fff', .3, (x, y) => cl(1 - Math.abs(y - 80) / 420) * cl(1 - Math.abs(x - W / 2) / 900) * .5, 22, .9);
  for (const s of [-1, 1]) { g.save(); g.globalAlpha = .5; g.fillStyle = css(tone(col, -8, 12)); g.beginPath(); g.arc(W / 2 + s * 210, feet - 190 - m.y * .35, 250 + 30 * land, 0, TAU); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([2, 16]); g.lineCap = 'round'; g.beginPath(); g.arc(W / 2 + s * 210, feet - 190 - m.y * .35, 276 + 30 * land, u * s, u * s + TAU); g.stroke(); g.restore(); }
  slab(feet, 'rgb(110,20,20)', .13, 12);
  g.save(); g.strokeStyle = INK; g.globalAlpha = .5; g.lineWidth = 3; g.setLineDash([18, 14]); g.beginPath(); g.moveTo(W / 2, -90); g.lineTo(W / 2, feet + 30); g.stroke(); g.restore();   // the fold of the mirror
  // contact: on each landing the floor flashes and dust rolls out both ways; at the top of each jump they touch and a spark jumps
  for (const [L, sd] of [[L1, 41], [L2, 43], [.134, 45], [.584, 47]]) for (const s of [-1, 1]) { puff(W / 2 + s * 200, feet, u - L, 8, sd + s, '#fff', 0, L > .2 && L !== .584 ? 230 : 110); if (L === L1 || L === L2) ring(W / 2 + s * 200, feet, 80 + (u - L) * 2600, [44, 90, 92], u >= L ? 1 - (u - L) / .16 : 0, 8); }
  const one = () => { const x = W / 2 - 200 + 44 * Math.sin(air * Math.PI / 2) * (m.y > 0 ? 1 : 0); for (let jn = 3; jn >= 1; jn--) { const mm = jumps(u - .016 * jn, [[.05, .42, 170], [.5, .42, 210]]); if (Math.abs(mm.y - m.y) < 14) continue; g.save(); g.globalAlpha = .3 / jn; char({ k: SUN, x, y: feet, h, m: mm, rot: .2 * air, t: u * 3, ph: 0, spot: 0 }); g.restore(); }
    shade(x, feet - m.y, h, shF, .55); const A = char({ k: SUN, x, y: feet, h, m, rot: .2 * Math.sin(air * Math.PI / 2) * (m.y > 0 ? 1 : 0), t: u * 3, ph: 0 });
    for (let i = 0; i < 7; i++) { const mm = jumps(u - .03 - i * .014, [[.05, .42, 170], [.5, .42, 210]]); dot(i % 2 ? F.light : [46, 100, 66], x - 70 + i * 24 + Math.sin(u * 40 + i) * 8, feet - mm.y - h * (1.42 + .05 * Math.sin(i * 2.1)) - 14 * Math.sin(u * 26 + i * 1.3), 9 - i * .5, .95); } return A; };   // tongues of flame that arrive late
  const A = one(); g.save(); g.translate(W, 0); g.scale(-1, 1); one(); g.restore();
  if (clap > 0) { zoomLines(W / 2, A.core - 30, 40, 150, 3 + Math.floor(u * 36), '#fff', .8 * clap); star(W / 2, A.core - 30, 120 * clap, 46 * clap, 8, u * 6, 0, '#fff', INK, 7); } for (const U of [.256, .706]) burst([46, 100, 66], F.light, W / 2, feet - 520, u, U, 16, 260, 5);
  chips(W / 2 - 200, feet, feet + 26, (u - L2) * 1.2, 7, 51, ['#fff', hsl(tone(hot, 0, 8))], { fan: 2.4, v0: 240, v1: 420, size: 9 }); chips(W / 2 + 200, feet, feet + 26, (u - L2) * 1.2, 7, 52, ['#fff', hsl(tone(hot, 0, 8))], { fan: 2.4, v0: 240, v1: 420, size: 9 });
  vignette('rgba(70,10,20,1)', .34);
  // type: the label under their feet, printed twice out of register (the twin), jumping with them; the caption top left
  const off = 34 * (1 - seg(u, .1, L1)) + 16 * land * (u < L1 + .2 || u > L2 ? 1 : 0), sy = u < .1 ? 1 : 1 - .14 * land * Math.cos((u - (u >= L2 ? L2 : L1)) * 50);
  slam('TWINS!', W / 2, 990 - m.y * .1, 214, 0, u - .08, { fill: PAPER, skew: 0, track: 2, sy, sx: 1 / Math.sqrt(sy), ghost: [[hsl([48, 100, 62]), -off - 10, -off * .5 - 6], [hsl(tone(F.me, 10, -14)), off + 10, off * .5 + 6]] });
  caption('THE SAME FIRE', '比和', W - 112, 118, lin(u, .12, .32), { align: 'right' }); }

// ═════ ACT 5 — the world (54.6 – 66) ═════
// A floor seen in perspective: world (x, v) with v = depth toward the lens; the hero stands at (0, 0). s = D0 / (D0 − v) is how large a thing at that depth is.
const D0 = 1400, WAVE0 = 56.12, SPEED = 1500, HJ = [[55.1, 1.3, 560, 1.25], [57.9, .8, 170], [58.8, .8, 190], [61, .8, 180], [62.4, .8, 180]], heroM = t => jumps(t, HJ);
// the shockwave: 1500 px/s as the sound has it for the first 1.2 s, then it gathers speed so that it reaches the horizon before the words come
const waveR = k => k <= 0 ? 0 : k < 1.2 ? SPEED * k : 1800 + SPEED * (k - 1.2) + 3000 * (k - 1.2) * (k - 1.2), waveT = d => d <= 1800 ? d / SPEED : 1.2 + (-SPEED + Math.sqrt(SPEED * SPEED + 12000 * (d - 1800))) / 6000;
const rW = rng(404), GJ = [57.9, 58.8, 61, 62.4], GH = [150, 170, 160, 160];
const person = (x, v, k, fg = false) => { const d = Math.hypot(x, v), at = WAVE0 + waveT(d); return { x, v, k, d, at, fg, ph: rW() * TAU, late: 0, js: null, mate: null, side: 0 }; };
const CROWD = (() => { const out = []; let n = 0;
  while (out.length < 56 && n++ < 9000) { const v = -1500 + rW() * 2060, s = D0 / (D0 - v), x = (rW() - .5) * 2 * 1900 / Math.max(.5, s); if (Math.hypot(x, v) < 340 || (v > 40 && Math.abs(x) < 300 + v * .55) || out.some(p => Math.hypot(p.x - x, (p.v - v) * 1.5) < 232)) continue; out.push(person(x, v, (out.length * 7 + 3) % 10)); }
  [[-900, 700, SEA], [-520, 760, CANDLE], [470, 720, JEWEL], [840, 690, SUN], [-1260, 640, MOUNT], [1210, 760, 1]].forEach(([x, v, k]) => out.push(person(x, v, k, true)));   // a row close to the lens, out of focus
  out.forEach((p, i) => { p.late = i === 7 || i === 23 || i === 41 ? .34 : 0; p.js = [[p.at - .16, .7, 150, 1.1], ...GJ.map((T, j) => [T + .05 + Math.min(.55, p.d / 3800) + p.late, .8, GH[j]])]; });
  let pairs = 0; for (const p of out) { if (p.mate || p.fg || pairs >= 10) continue; const o = out.find(o => o !== p && !o.mate && !o.fg && Math.abs(o.v - p.v) < 150 && Math.abs(o.x - p.x) < 330 && Math.abs(o.x - p.x) > 150); if (o) { p.mate = o; o.mate = p; p.side = Math.sign(o.x - p.x); o.side = -p.side; p.lead = true; pairs++; } }   // pairs who turn to each other
  return out.sort((a, b) => a.v - b.v); })();
const FAR = (() => { const out = []; for (let i = 0; i < 150; i++) { const s = .13 + rW() * .35, v = D0 - D0 / s, x = (rW() - .5) * 2 * 1950 / s, p = person(x, v, i % 10); p.at = WAVE0 + Math.min(waveT(p.d), 2.6 + rW() * .4); p.dl = .05 + rW() * .5; out.push(p); } return out.sort((a, b) => a.v - b.v); })();
const SKYL = Array.from({ length: 190 }, (_, i) => ({ x: rW() * 2 - 1, y: rW(), k: i % 10, ph: rW() * TAU, at: WAVE0 + 2.1 + rW() * 1.1 })), DUST = Array.from({ length: 190 }, () => ({ a: rW() * TAU, r: 120 + rW() * rW() * 3600, sz: 2.5 + rW() * 5, up: .5 + rW() }));
const AIR = Array.from({ length: 110 }, (_, i) => ({ x: rW() * 2 - 1, y: rW(), z: .3 + rW() * 1.7, k: i % 10, ph: rW() * TAU })), BOKEH = Array.from({ length: 9 }, (_, i) => ({ x: rW() * 2 - 1, y: .15 + rW() * .85, r: 46 + rW() * 90, k: (i * 3 + 2) % 10, ph: rW() * TAU, par: 1.6 + rW() * 1.6 }));
// the crowd's own bitmaps, at the size they are shown: sharp for the crowd, tiny for the far field, blurred once for the row close to the lens
const blurOf = (sp, px, q) => { const c = document.createElement('canvas'); c.width = Math.ceil(sp.w * q); c.height = Math.ceil(sp.h * q); const x = c.getContext('2d'); if (px) x.filter = `blur(${px}px)`; x.drawImage(sp.c, 0, 0, c.width, c.height); return { c, w: sp.w, h: sp.h, footY: sp.footY }; };
// …and cut down to the pixels that hold something (the boxes are roomy so that no halo is cut; most of a box is empty, and drawing emptiness sixty times a frame is what made this shot slow)
const tight = sp => { const c = sp.c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const q = c.width / sp.w, n = document.createElement('canvas'); n.width = Math.max(1, x1 - x0 + 1); n.height = Math.max(1, y1 - y0 + 1); n.getContext('2d').drawImage(c, -x0, -y0); return { c: n, ox: x0 / q - sp.w / 2, oy: y0 / q - sp.footY, cw: n.width / q, ch: n.height / q }; };
function spr(sp, x, y, h, a, rot = 0, sx = 1, sy = 1) { if (a <= .003 || h <= 1) return; const k = h / 190, ga = g.globalAlpha; g.save(); g.globalAlpha = ga * cl(a); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx * k, sy * k); g.drawImage(sp.c, sp.ox, sp.oy, sp.cw, sp.ch); g.restore(); }
const SM0 = FIG.map(F => figureSprite(F, 1.3, { sp: BOX })), SM = SM0.map(tight), TINY = SM0.map(s => tight(blurOf(s, 0, .3))), SOFT = SM0.map(s => tight(blurOf(s, 3.2, .42))), DARK = SLIM.map(s => tight(blurOf(s, 0, 1.4))), DARKT = SLIM.map(s => tight(blurOf(s, 0, .3))), DARKS = SLIM.map(s => tight(blurOf(s, 3.2, .42)));

function camW(t) { const a = cam(t, [[54.6, 54.6, 0, 855, 1.75], [55.28, 55.8, 0, 900, .85, 'ez'], [56.15, 57.6, 0, 900, .56], [57.6, 60.4, 0, 942, .62, 'ez'], [60.4, 66, 0, 970, .7, 'ez']]), f = cam(t, [[54.6, 54.6, 0, 855, 1], [55.28, 55.8, 0, 900, 1, 'ez'], [56.13, 56.95, 0, 562, 1, 'ez'], [57.6, 60.4, 0, 942, 1, 'ez'], [60.4, 66, 0, 970, 1, 'ez']]), b = cam(t, [[54.6, 54.6, 0, 0, 900], [57.6, 60.4, 0, 0, 520, 'ez'], [60.4, 66, 0, 0, 500, 'ez']]);
  const k = t - 56.11, sh = k > 0 ? Math.exp(-k * 6) : 0;   // the landing shakes the lens
  return { x: -70 * seg(t, 56.15, 57.6) + 150 * lin(t, 57.6, 66) + 14 * sh * Math.sin(k * 61), fy: f.y + 24 * sh * Math.cos(k * 53), z: a.z, hz: b.z }; }
const prj = (C, x, v) => { const s = D0 / (D0 - v); return { x: W / 2 + (x - C.x) * s * C.z, y: C.fy + C.hz * (s - 1) * C.z, s: s * C.z }; };
// a circle on the floor, as the lens sees it (the part behind the lens is left out)
function gring(C, R, n = 80) { g.beginPath(); let pen = false; for (let i = 0; i <= n; i++) { const a = i / n * TAU + .4, v = Math.sin(a) * R; if (v > 1080) { pen = false; continue; } const P = prj(C, Math.cos(a) * R, v); pen ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y); pen = true; } }

// one of the crowd: a dark silhouette until the wave reaches it; then the shade lifts off as steam, its colour gathers out of the air (聚) into the form, and it lights the floor
function one(p, C, t) { const P = prj(C, p.x, p.v), F = FIG[p.k], h = 250 * P.s; if (P.x < -h * 1.6 || P.x > W + h * 1.6 || P.y < -40 || P.y - h * 2.2 > H) return;
  const k = t - p.at, m = jumps(t, p.js), my = m.y * P.s, dir = Math.sign(-p.x) || 1, soft = p.fg;
  if (k < .2) {   // not yet found: it watches the tree go up (a lean), flinches when it lands, and sways a little
    const fl = t > 55.3 ? seg(t, 55.3, 55.7) * (1 - seg(t, 56.0, 56.2)) : 0, hit = t > 56.11 ? Math.exp(-(t - 56.11) * 5) : 0, rot = .03 * Math.sin(t * 1.3 + p.ph) + dir * .09 * fl - dir * .2 * hit * cl(1 - p.d / 2200), a = 1 - cl(k / .18), up = k > 0 ? k / .2 : 0;
    disc(P.x, P.y, h * .42, [226, 30, 70], [226, 40, 40], .16 * a); spr((soft ? DARKS : DARK)[p.k % 4], P.x, P.y - my - up * h * .5, h * .95, a, rot, 1 - .3 * up, (1 + 1.4 * up) * (1 - .12 * hit)); }
  if (k < 0) return;
  const lit = cl(k / .07), sc = .55 + .45 * spring(k / .42), turn = p.mate ? ez((t - Math.max(p.at, p.mate.at) - .9) / .7) * (1 - .5 * seg(t, 60.6, 61)) : 0, sy = m.sy * idle(t, p.ph) * (1 + .4 * Math.exp(-k * 5) * Math.cos(k * 16)), sx = 1 / Math.sqrt(sy), rot = p.side * .13 * turn + .02 * Math.sin(t * 1.7 + p.ph), shade = 1 - cl(my / (h * 1.2)) * .5, sp = (soft ? SOFT : SM)[p.k];
  g.save(); g.globalCompositeOperation = 'lighter'; dot(F.pool[0], P.x, P.y, h * .42 * shade, .1 * lit); g.restore();                                     // its light on the floor, which adds to its neighbours'
  disc(P.x, P.y, h * .66 * shade * sc, F.pool[0], F.pool[1], (soft ? .4 : .7) * lit); if (!soft) { const ru = frac(t * .3 + p.ph); ring(P.x, P.y, h * (.2 + .95 * ru), [F.pool[0][0], 70, 88], .5 * Math.sin(ru * Math.PI) * lit, 1.6); }
  spr(sp, P.x, P.y + my * .5, h * sc, .15 * lit * shade, 0, sx, -.5 * sy);                                                                                // a reflection in the floor
  if (k < .5) { dot(F.light, P.x, P.y - h * .62, h * .3 * (1 - k / .5), .9 * (1 - k / .5)); const r = rng(p.ph * 1000 + 3); for (let i = 0; i < 9; i++) { const an = r() * TAU, d = h * (.5 + r() * .9) * (1 - ez(k / (.3 + r() * .2))), up = h * (.5 + r()) * (1 - ez(k / .45)); dot(i % 3 ? F.me : F.light, P.x + Math.cos(an) * d, P.y - h * .62 - my + Math.sin(an) * d * .6 - up * .4, (3 + r() * 5) * P.s * 1.6, Math.sin(cl(k / .5) * Math.PI) * .95); } }
  spr(sp, P.x, P.y - my, h * sc, lit * (soft ? .8 : 1), rot, sx, sy);
  if (!soft) for (let i = 0; i < 2; i++) { const vu = frac(t * (.28 + i * .07) + p.ph + i * .5); dot(i ? F.light : F.me, P.x + Math.sin(vu * 5 + p.ph + i) * h * .12, P.y - my - h * (1.1 + vu * .9), (2.2 + 3 * vu) * P.s * 1.5, Math.sin(vu * Math.PI) * .55 * lit); }   // 氣: a thread of vapour off the head
  if (p.lead && turn > .02) { const Q = prj(C, p.mate.x, p.mate.v), G = FIG[p.mate.k], hq = 250 * Q.s, ax = P.x, ay = P.y - my - h * .62, bx = Q.x, by = Q.y - jumps(t, p.mate.js).y * Q.s - hq * .62; g.save(); g.globalCompositeOperation = 'lighter';   // a short line of light between two who stand close, and each tinted by the other
    for (let i = 0; i < 11; i++) { const vv = frac(i / 11 + t * .22), e = Math.sin(vv * Math.PI); dot(vv < .5 ? F.light : G.light, mix(ax, bx, vv), mix(ay, by, vv) + e * h * .16, (2 + 2.6 * e) * P.s * 1.6, .7 * turn * e); }
    dot(G.me, P.x + p.side * h * .2, P.y - h * .7, h * .16, .3 * turn); dot(F.me, Q.x - p.side * hq * .2, Q.y - hq * .7, hq * .16, .3 * turn); g.restore(); } }

export function actW(t) { if (t >= 65.8) return;   // the iris has shut
  const C = camW(t), hm = heroM(t), k = t - WAVE0, R = waveR(k), hor = C.fy - C.hz * C.z, HP = prj(C, 0, 0), TR = FIG[TREE], z = C.z, relit = seg(t, WAVE0 + .2, WAVE0 + 2.8), fl = k > -.01 ? Math.exp(-Math.max(0, k) * 7) : 0;
  // ── the far plane: a sky with the haze of everyone's colour above the horizon, and a line of tiny lights (the city of those who came before) ──
  if (hor > -40) { const q = g.createLinearGradient(0, hor - 620, 0, hor); q.addColorStop(0, 'rgba(4,5,8,0)'); q.addColorStop(.7, `rgba(20,22,58,${.35 + .3 * relit})`); q.addColorStop(1, `rgba(46,44,104,${.5 + .4 * relit})`); g.fillStyle = q; g.fillRect(0, hor - 620, W, 620);
    g.save(); g.globalCompositeOperation = 'lighter'; [[.1, SEA], [.36, SUN], [.62, TREE], [.88, JEWEL], [.5, CANDLE]].forEach(([fx, kk], i) => dot(FIG[kk].me, W * fx - C.x * .15 + 40 * Math.sin(t * .2 + i * 2), hor - 6 + 10 * Math.sin(t * .31 + i), 130 + 20 * Math.sin(t * .4 + i), (.2 + .05 * Math.sin(t * .7 + i)) * relit));   // blurred pigment fields
    for (const s of SKYL) { const on = cl((t - s.at) / .25), tw = .6 + .4 * Math.sin(t * 2.3 + s.ph), sx = W / 2 + s.x * 1500 - C.x * .1, low = s.y < .55;
      if (low) dot(on ? FIG[s.k].light : [226, 30, 62], sx, hor - 2 - s.y * 16 * z / .6, (1.6 + 2.2 * s.y) * (1 + .8 * on * Math.exp(-(t - s.at) * 4)), (.22 + .6 * on) * tw);
      else dot(FIG[s.k].light, sx * 1.1 - 90, hor - 60 - Math.pow((s.y - .55) / .45, 1.6) * 520 - (t - 58) * 3 * s.y, 1.3 + s.y, .34 * on * tw * relit); }   // and a few that have risen: the oldest become stars
    g.restore(); }
  // ── the floor: haze that thickens with distance, the flash of the landing, the lit ground inside the wave, the slow rings of the work ──
  { const q = g.createLinearGradient(0, hor, 0, hor + 620 * z + 120); q.addColorStop(0, `rgba(44,42,104,${.62 + .25 * relit})`); q.addColorStop(.22, 'rgba(22,22,58,.6)'); q.addColorStop(1, 'rgba(8,9,20,.25)'); g.fillStyle = q; g.fillRect(0, Math.max(0, hor), W, H);
    if (hor > -4) { g.fillStyle = `rgba(190,196,255,${.1 + .3 * relit})`; g.fillRect(0, hor - 1, W, 2); } }
  if (k > 0) { g.save(); if (k < 3.3) { gring(C, R); g.clip(); } g.translate(HP.x, HP.y); g.scale(1, .5); const q = g.createRadialGradient(0, 0, 0, 0, 0, 2700 * z); q.addColorStop(0, hsl(TR.pool[0], .4)); q.addColorStop(.16, 'rgba(84,72,160,.3)'); q.addColorStop(.5, 'rgba(52,50,120,.2)'); q.addColorStop(1, 'rgba(40,40,96,0)'); g.fillStyle = q; g.fillRect(-4000, -4000, 8000, 8000); g.restore(); }
  if (fl > .01) { g.save(); g.translate(HP.x, HP.y); g.scale(1, .5); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1900 * z); q.addColorStop(0, `rgba(255,255,250,${Math.min(1, fl * 1.3)})`); q.addColorStop(.3, `rgba(200,255,222,${.9 * fl})`); q.addColorStop(1, 'rgba(120,220,170,0)'); g.fillStyle = q; g.fillRect(-4000, -4000, 8000, 8000); g.restore(); }
  g.save(); g.lineWidth = 1.5; for (let j = 0; j < 9; j++) { const rr = 250 * (j + frac(t * .13)), inl = k > 0 && rr < R; g.strokeStyle = inl ? hsl([TR.pool[0][0], 50, 86], .16 * (1 - rr / 2400)) : 'rgba(150,160,230,.05)'; gring(C, rr, 64); g.stroke(); } g.restore();
  // ── the shockwave: a bright ring with coloured fringes, as if the air bent; a second, fainter ring follows it ──
  if (k > 0 && k < 3.4) { const a = Math.pow(1 - k / 3.4, .7); g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    gring(C, R); g.strokeStyle = hsl([150, 60, 66], .1 * a); g.lineWidth = 90 * z + 14; g.stroke(); g.strokeStyle = hsl([150, 70, 78], .3 * a); g.lineWidth = 26 * z + 5; g.stroke(); g.strokeStyle = `rgba(255,255,255,${.95 * a})`; g.lineWidth = 5 * z + 2; g.stroke();
    gring(C, R + 20 + 12 * k); g.strokeStyle = hsl([196, 96, 66], .55 * a); g.lineWidth = 3 * z + 1.5; g.stroke(); gring(C, R - 22 - 12 * k); g.strokeStyle = hsl([322, 96, 70], .5 * a); g.lineWidth = 3 * z + 1.5; g.stroke(); gring(C, R - 46 - 22 * k); g.strokeStyle = hsl([48, 96, 70], .3 * a); g.lineWidth = 2 * z + 1; g.stroke();
    gring(C, R * .86); g.strokeStyle = hsl([44, 60, 90], .22 * a); g.lineWidth = 2 * z + 1; g.stroke(); g.restore(); }
  // ── the far field, then the crowd and the hero from the back to the front ──
  for (const p of FAR) { const P = prj(C, p.x, p.v); if (P.x < -60 || P.x > W + 60 || P.y < -20) continue; const h = 250 * P.s, kk = t - p.at, F = FIG[p.k], m = kk > 0 ? jumps(t, [[p.at - .1, .6, 120], ...GJ.map((T, j) => [T + p.dl, .8, GH[j]])]) : { y: 0, sy: 1 };
    if (kk < .12) spr(DARKT[p.k % 4], P.x, P.y, h * .95, 1 - cl(kk / .12), 0, 1, 1 + cl(kk / .12)); if (kk < 0) continue; const on = cl(kk / .08), fla = Math.exp(-kk * 5);
    dot(F.pool[0], P.x, P.y, h * .3, .55 * on); dot(F.light, P.x, P.y - h * .6, h * .5 * fla, fla); spr(TINY[p.k], P.x, P.y - m.y * P.s, h * (.6 + .4 * spring(kk / .4)), on, 0, 1 / Math.sqrt(m.sy), m.sy); }
  let heroDrawn = false; const hero = () => { heroDrawn = true; const h = 330 * z, r = rng(77);
    const ch = seg(t, 54.75, 55.3) * (1 - seg(t, 55.34, 55.42)); if (ch > 0) for (let i = 0; i < 16; i++) { const an = r() * TAU, d = (120 + r() * 380) * z * (1 - ez((t - 54.75 - r() * .2) / .5)); if (d > 4) dot(i % 2 ? TR.light : TR.me, HP.x + Math.cos(an) * d, HP.y - h * .6 + Math.sin(an) * d * .6, (4 + r() * 5) * z, ch); }   // before the jump it draws light in
    for (let jn = 3; jn >= 1; jn--) { const mm = heroM(t - .024 * jn); if (Math.abs(mm.y - hm.y) < 22) continue; sprite(SPR[TREE], HP.x, HP.y - mm.y * z, h, .3 / jn, 0, 1 / Math.sqrt(mm.sy), mm.sy); }                                   // a smear on the fastest frames
    const vy = heroM(t + .017).y - heroM(t - .017).y; if (Math.abs(vy) > 34) { g.save(); g.strokeStyle = hsl(TR.light, .5); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const x = HP.x + (r() - .5) * h * .9, l = Math.min(420, Math.abs(vy) * (3 + r() * 5)) * z, y0 = HP.y - hm.y * z - (vy > 0 ? 0 : h * 1.2); g.lineWidth = (1 + r() * 3) * z; g.globalAlpha = .2 + r() * .5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + (vy > 0 ? l : -l)); g.stroke(); } g.restore(); }
    const col = seg(t, 57.2, 59.4); if (col > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.save(); g.translate(HP.x, HP.y - h * .5); g.scale(.3, 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, h * 2.5); q.addColorStop(0, hsl(TR.light, .3 * col)); q.addColorStop(.4, hsl(TR.light, .12 * col)); q.addColorStop(1, hsl(TR.light, 0)); g.fillStyle = q; g.fillRect(-h * 2.5, -h * 2.5, h * 5, h * 3); g.restore();
      for (let i = 0; i < 12; i++) { const vu = frac(t * (.1 + .02 * (i % 3)) + i / 12); dot(i % 2 ? TR.light : TR.me, HP.x + Math.sin(vu * 7 + i) * h * (.2 + .3 * vu), HP.y - hm.y * z - h * (1.2 + vu * 1.5), (3 + 4 * vu) * z * 1.6, .6 * Math.sin(vu * Math.PI) * col); } dot(TR.light, HP.x, HP.y - h * .6, h * .55, .16 * col); g.restore(); }   // 氣 rising from the one we followed: the eye finds the tree among the others
    const A = char({ k: TREE, x: HP.x, y: HP.y, h, m: { y: hm.y * z, sy: hm.sy }, t, ph: 0 });
    for (let i = 0; i < 10; i++) { const mm = heroM(t - .05 - i * .028), ph = i * 2.4; dot(i % 3 ? TR.light : [46, 100, 70], HP.x + Math.sin(ph + t * 2) * h * (.26 + .03 * i), HP.y - mm.y * z - h * (.5 + .08 * i) - 8 * Math.sin(t * 3 + ph), (3.5 + (i % 3)) * z * 1.5, .8 * cl(hm.y / 60 + .25)); }   // leaves of light that follow late
    for (const T of [55.36, 57.9 + .16, 58.8 + .16, 61.16, 62.56]) { const s = t - T; if (s > 0 && s < .5) { ring(HP.x, HP.y, (60 + 520 * s) * z, [TR.pool[0][0], 70, 90], 1 - s / .5, 3); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + T; dot([150, 30, 86], HP.x + Math.cos(an) * (40 + 300 * s) * z, HP.y + Math.sin(an) * (14 + 90 * s) * z - 60 * s * z, 7 * z * (1 + s), .5 * (1 - s / .5)); } } }   // each take-off leaves a puff
    for (const [T, d] of [[56.114, 1.3], [58.524, .8], [59.424, .8], [61.624, .8], [63.024, .8]]) { const s = t - T; if (s > 0 && s < .45) { ring(HP.x, HP.y, (90 + 900 * s) * z * (d > 1 ? 1.6 : 1), [44, 60, 94], (1 - s / .45) * .9, d > 1 ? 6 : 3); } }                                                    // each landing, a ring on the floor
    return A; };
  let hi = CROWD.findIndex(p => p.v > 0); if (hi < 0) hi = CROWD.length; CROWD.forEach((p, i) => { if (i === hi) hero(); one(p, C, t); }); if (!heroDrawn) hero();
  // ── what the wave lifts: dust behind the ring, sparks from the landing ──
  if (k > 0 && k < 4.4) for (const d of DUST) { const age = k - waveT(d.r); if (age <= 0 || age >= 1.1) continue; const rr = d.r + 150 * age, v = Math.sin(d.a) * rr; if (v > 1000) continue; const P = prj(C, Math.cos(d.a) * rr, v), u = age / 1.1; dot(d.sz > 5 ? TR.light : [44, 40, 88], P.x, P.y - (300 * u - 250 * u * u) * P.s * d.up, d.sz * P.s * (.7 + u), .6 * (1 - u)); }
  burst(TR.me, TR.light, HP.x, HP.y - 160 * z, t, WAVE0, 44, 560 * z, 12);
  // ── the near plane: dust in the light, and a few large soft motes that pass close to the lens (they move more than the world does) ──
  g.save(); g.globalCompositeOperation = 'screen'; for (const a of AIR) { const on = cl((t - WAVE0 - .3 - a.z * .5) / .5), x = frac((a.x * .5 + .5) + (t * .004 - C.x * .00022) * a.z) * (W + 200) - 100, y = frac(a.y - t * .006 * a.z + (C.fy - 562) * .0002 * a.z) * H; dot(on ? FIG[a.k].light : [226, 24, 70], x, y, .8 + a.z * 1.5, (.14 + .32 * on) * (.6 + .4 * Math.sin(t * 1.4 + a.ph))); }
  for (const b of BOKEH) { const on = cl((t - WAVE0 - .6 - b.par * .25) / .6), x = W / 2 + (b.x * 1250 - C.x * b.par * .9 + 60 * Math.sin(t * .16 + b.ph)) * (1 + (z - .56) * b.par * .5), y = H * b.y + (C.fy - 562) * .16 * b.par - (t - 56) * 5 * b.par; dot(on ? FIG[b.k].me : [226, 30, 56], x, y, b.r * (1 + (z - .56) * b.par * .4), .05 + .1 * on); } g.restore();
  card(t, hor); }

// ── the end card: the lens has come down to eye level, so the words stand in the sky above the horizon and the crowd is the ground under them ──
function card(t, hor) { if (t < 59.3) return; const out = ez((t - 65) / .28), y0 = hor - 620, cxm = W / 2;
  { g.save(); g.translate(cxm, y0 + 330); g.scale(1, .42); const q = g.createRadialGradient(0, 0, 0, 0, 0, 900); q.addColorStop(0, `rgba(3,4,10,${.5 * seg(t, 59.3, 60.4) * (1 - out)})`); q.addColorStop(1, 'rgba(3,4,10,0)'); g.fillStyle = q; g.fillRect(-900, -900, 1800, 1800); g.restore(); }   // the sky deepens softly behind the type (no band)
  say(LINES.e1, t, 59.4, 65, y0 + 264, 156, { step: .16 });
  // a hairline that draws itself out from the middle, with a light at its centre
  { const kr = ez((t - 60.3) / .6) * (1 - out); if (kr > 0) { g.save(); g.fillStyle = PAPER; g.globalAlpha = .6; g.fillRect(cxm - 330 * kr, y0 + 318, 660 * kr, 1.5); g.restore(); dot([44, 96, 78], cxm, y0 + 319, 5 + 6 * (1 - kr), kr); } }
  // the lockup: 氣色 large in the title serif, a thin rule, 기색 over THE COLOUR OF QI. Each glyph gathers out of vapour and lands with weight
  { g.save(); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.shadowColor = 'rgba(2,3,6,.9)'; g.shadowBlur = 20; const S = 104, fq = `700 ${S}px "Qi Title", serif`; g.font = fq; const wq = g.measureText('氣').width, gapq = 14;
    g.font = '700 44px "Qi Title", serif'; g.letterSpacing = '4px'; const wk = g.measureText('기색').width; g.font = '600 21px Inter, sans-serif'; g.letterSpacing = '7px'; const we = g.measureText('THE COLOUR OF QI').width; g.letterSpacing = '0px';
    const wl = wq * 2 + gapq, wr = Math.max(wk, we), tw = wl + 34 + 34 + wr, x0 = cxm - tw / 2, by = y0 + 442;
    ['氣', '色'].forEach((ch, i) => { const a0 = 60.6 + i * .2, q = t - a0; if (q < 0) return; const s = (q < .16 ? 1 + .9 * (1 - ez(q / .16)) : 1 - .06 * Math.exp(-(q - .16) * 9) * Math.cos((q - .16) * 30)) * (1 - out), gx = x0 + i * (wq + gapq) + wq / 2;
      const r = rng(900 + i); g.save(); g.shadowBlur = 0; g.globalCompositeOperation = 'lighter'; for (let n = 0; n < 14; n++) { const an = r() * TAU, d = (40 + r() * 150) * (1 - ez(q / (.3 + r() * .3))); if (d > 3) dot(n % 2 ? [44, 60, 88] : FIG[TREE].light, gx + Math.cos(an) * d, by - S * .4 + Math.sin(an) * d * .7, 3 + r() * 4, .8 * (1 - out)); } dot([44, 50, 90], gx, by - S * .4, 46 * Math.exp(-q * 6), Math.exp(-q * 5)); g.restore();
      g.save(); g.translate(gx, by - S * .36 + out * 30); g.scale(s, s); g.globalAlpha = cl(q / .06) * (1 - out); g.fillStyle = PAPER; g.font = fq; g.textAlign = 'center'; g.fillText(ch, 0, S * .36); g.restore(); });
    const kd = ez((t - 60.95) / .35) * (1 - out); if (kd > 0) { g.save(); g.shadowBlur = 0; g.fillStyle = PAPER; g.globalAlpha = .7; g.fillRect(x0 + wl + 34, by - 40 - 44 * kd, 1.5, 88 * kd); g.restore(); }
    const kk = pop(t, 61.0, .45) * (1 - out); if (kk > .01) { g.save(); g.translate(x0 + wl + 68, by - 44); g.scale(kk > 1 ? 1 + (kk - 1) * .6 : kk, kk); g.globalAlpha = cl(kk * 2) * (1 - out); g.fillStyle = PAPER; g.font = '700 44px "Qi Title", serif'; g.letterSpacing = '4px'; g.fillText('기색', 0, 0); g.restore(); }
    const ke = lin(t, 61.08, 61.5); if (ke > 0) { g.save(); g.fillStyle = PAPER; g.font = '600 21px Inter, sans-serif'; g.letterSpacing = '7px'; g.globalAlpha = (1 - out); const xx = x0 + wl + 68; g.beginPath(); g.rect(xx - 4, by - 30, (we + 10) * ez(ke), 40); g.clip(); g.fillText('THE COLOUR OF QI', xx, by - 2 + 12 * (1 - ez(ke))); g.restore(); }
    g.restore(); }
  say(['everybody has their own aura'], t, 61.2, 65, y0 + 500, 25, { font: '500', face: '"IBM Plex Mono", monospace', sp: 4, step: .05 });
  say(['SHIM YEON 심연  ·  10–18 DEC 2026'], t, 61.8, 65, y0 + 544, 22, { font: '500', face: '"IBM Plex Mono", "Noto Sans KR", monospace', sp: 4, step: .05, col: 'rgba(244,239,230,.86)' }); }

// where the tree's heart-light is on the screen (the closing iris lands on it) and the iris itself; preshow.html calls actW.iris(t)
actW.heart = t => { const C = camW(t), m = heroM(t); return { x: W / 2 - C.x * C.z, y: C.fy - m.y * C.z - 330 * C.z * .62 * m.sy * idle(t, 0) }; };
actW.iris = t => { if (t <= 65.1) return; const hp = actW.heart(t), k = (t - 65.1), hole = 92, shut = seg(t, 65.72, 65.8), r = (hole + (1250 - hole) * Math.pow(1 - ez(k / .46), 1.6)) * (1 - shut) + (k > .5 ? 5 * Math.sin((k - .5) * 30) * Math.exp(-(k - .5) * 8) : 0);
  const glide = ez((t - 65.76) / .22), x = mix(hp.x, W / 2, glide), y = mix(hp.y, H / 2 + 40, glide) - 26 * Math.sin(glide * Math.PI), c = [mix(FIG[TREE].light[0], 44, glide), mix(FIG[TREE].light[1], 96, glide), 78];
  g.save(); g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); if (r > .5) g.arc(hp.x, hp.y, r, 0, TAU, true); g.fill('evenodd'); if (r > 2 && shut < 1) { g.strokeStyle = PAPER; g.globalAlpha = .7 * cl(k / .2); g.lineWidth = 2 + 6 * cl(1 - k / .5); g.beginPath(); g.arc(hp.x, hp.y, r, 0, TAU); g.stroke(); } g.restore();
  const pulse = 1 + .5 * Math.exp(-Math.max(0, t - 65.75) * 9) * (t > 65.75 ? 1 : 0), a = shut * (1 - .25 * lin(t, 65.9, 66)); mote(c, x, y, 10 * pulse * a, a); mote([20, 90, 70], x, y, 32 * pulse * a, .35 * a); };   // the last light crosses to where the film's first heartbeat is: the loop closes
