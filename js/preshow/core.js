// CLOSER → 氣色 pre-show · the shared kit: cast, jelly motion, drawing, words, camera, the lens. The acts (act-a.js, act-b.js, act-c.js) import from here.
// Rules of the house: docs/PRESHOW-CRAFT.md. Everything is a pure function of t (window.renderPre(t)); nothing reads the clock.
import { figureOf, figureSprite, crowdSprite } from '../figure.js';
import { SAJU } from '../saju.js';
import { rng, css } from '../aura-art.js';
export const QS = new URLSearchParams(location.search), NAME = QS.get('name') || 'AURASCOPE';
export const W = 1920, H = 1080, cv = document.getElementById('c'), g = cv.getContext('2d'), TAU = Math.PI * 2, PAPER = '#F4EFE6', NIGHT = '#040508';
export const cl = k => Math.max(0, Math.min(1, k)), ez = k => { k = cl(k); return k * k * (3 - 2 * k); }, seg = (t, a, b) => ez((t - a) / (b - a)), lin = (t, a, b) => cl((t - a) / (b - a));
export const back = k => { k = cl(k); const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };            // overshoots, then settles
export const elastic = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * Math.sin((k * 8 - .75) * TAU / 3.2) * -1 * 1 + 0 * k;  // a spring from 0 to 1
export const spring = k => k <= 0 ? 0 : 1 - Math.exp(-6 * k) * Math.cos(k * 15);
export const hsl = (c, a = 1) => `hsla(${Math.round(c[0])},${Math.round(c[1])}%,${Math.round(c[2])}%,${a})`;
// ── the cast: real charts, so each figure is the one the work draws ──
export const chartFor = (want, k) => { for (let d = 1; d < 500; d++) { const c = SAJU.chart(1970 + (d * 7 + k * 3) % 35, 1 + (d * 5 + k) % 12, 1 + (d + k * 2) % 27); if (c.pillars.day[0] === want) return { year: c.pillars.year, month: c.pillars.month, day: c.pillars.day, term: c.term, useful: c.useful, strong: c.strong, balance: c.balance }; } };
export const STEMS = '甲乙丙丁戊己庚辛壬癸', FIG = [...STEMS].map((s, i) => figureOf({ stem: s, chart: chartFor(s, i) }, 11 + i * 7)), // (27 Nov 02:27, Hayeon: "아우라 살짝 잘려보이거나 깨져보이거나 해상도 낮아보이는 부분") every sprite gets a roomier box (BOX) so no halo meets an edge, and is painted
  // at the size of its closest shot (QOF: sprite pixels per unit — the leads 4, the close-up cast 3, the rest 2) so it is never stretched
  BOX = { w: 430, h: 480, footY: 395, S: 150 }, QOF = [4, 2, 4, 3, 3, 2, 3, 3, 4, 2], SPR = FIG.map((F, i) => figureSprite(F, QOF[i], { sp: BOX })),
  GREY = FIG.map((F, i) => figureSprite(F, Math.min(3, QOF[i]), { sp: BOX, flat: true, core: 0, flatCol: 'hsl(226,22%,24%)' })), SLIM = [0, 1, 2, 3].map(i => crowdSprite(i, 4, true));
export const TREE = 0, SUN = 2, CANDLE = 3, MOUNT = 4, ROCK = 6, JEWEL = 7, SEA = 8;

// ── jelly motion ──
/** one jump starting at t0: → { y (0…h), sy } ; before and after: rest */
export function jump(t, t0, dur = .8, h = 120, power = 1) { const p = (t - t0) / dur; if (p <= 0 || p > 1.9) return { y: 0, sy: 1, air: 0 };
  if (p < .2) return { y: 0, sy: 1 - .32 * power * ez(p / .2), air: 0 };                                           // anticipation: squash
  if (p < .78) { const q = (p - .2) / .58; return { y: h * 4 * q * (1 - q), sy: 1 + .26 * power * Math.abs(Math.cos(Math.PI * q)), air: q }; }   // launch stretch · arc · stretch again
  const q = (p - .78) / .5; return { y: 0, sy: 1 - .36 * power * Math.exp(-4.2 * q) * Math.cos(q * 13), air: 1 }; }   // landing squash, then the wobble
/** many jumps: js = [[t0, dur, h, power?, x0?, x1?]…] → { y, sy, x } (x moves only in the air) */
export function jumps(t, js, x = 0) { let y = 0, sy = 1; for (const [t0, dur, h, power = 1, x0, x1] of js) { const j = jump(t, t0, dur, h, power); y += j.y; sy *= j.sy;
    if (x1 !== undefined) { if (t >= t0 + dur * .78) x = x1; else if (t > t0 + dur * .2) x = x0 + (x1 - x0) * ez(j.air); else if (t >= t0) x = x0; } } return { y, sy, x }; }
export const idle = (t, ph = 0) => 1 + .028 * Math.sin(t * 3.1 + ph);
export const pop = (t, t0, d = .55) => t < t0 ? 0 : spring((t - t0) / d);

// ── drawing ──
export function disc(x, y, r, c0, c1, a) { if (a <= .003 || r <= 1) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); g.scale(1, .34); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hsl([c0[0], c0[1], 94], .95)); q.addColorStop(.3, hsl(c0, .85)); q.addColorStop(.72, hsl(c1, .55)); q.addColorStop(.9, hsl(c1, .12)); q.addColorStop(1, hsl(c1, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
export function ring(x, y, r, c, a, lw = 3) { if (a <= .003 || r <= 0) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); g.scale(1, .34); g.strokeStyle = hsl(c); g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.restore(); }
export function ripples(x, y, r0, r1, c, a, t, ph) { for (let k = 0; k < 2; k++) { const u = ((t * .3 + ph + k / 2) % 1); ring(x, y, r0 + (r1 - r0) * u, c, a * Math.sin(u * Math.PI) * .8, 2.2); } }
export const mote = (c, x, y, r, a) => { if (a <= .01 || r <= .2) return; const q = g.createRadialGradient(x, y, 0, x, y, r * 3); q.addColorStop(0, hsl([c[0], c[1], 92], cl(a))); q.addColorStop(.4, hsl(c, cl(a) * .6)); q.addColorStop(1, hsl(c, 0)); g.fillStyle = q; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); };
export function sprite(sp, x, y, h, a, rot = 0, sx = 1, sy = 1) { if (a <= .003 || h <= 1) return; g.save(); g.globalAlpha *= cl(a); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); const k = h / 190; g.drawImage(sp.c, -sp.w / 2 * k, -sp.footY * k, sp.w * k, sp.h * k); g.restore(); }
/** a character. o: { k (cast index), x, y (feet), h (height), m: { y, sy } from jumps, rot, lit 0…1, drain 0…1 (colour leaves from the feet up), scale, grey: 'same' | slim index, spot 0…1, t, ph } */
export function char(o) { const F = FIG[o.k], sc = o.scale ?? 1; if (sc <= .01) return; const m = o.m || { y: 0, sy: 1 }, sy = m.sy * idle(o.t, o.ph || 0), sx = 1 / Math.sqrt(sy), h = o.h * sc, lit = o.lit ?? 1, fy = o.y - m.y, spot = (o.spot ?? lit) * sc;
  const shade = 1 - cl(m.y / (o.h * 1.2)) * .5;   // the pool of light shrinks while they are in the air
  disc(o.x, o.y, h * .78 * shade, F.pool[0], F.pool[1], .95 * spot * (1 - (o.drain || 0))); ripples(o.x, o.y, h * .2, h * 1.15, [F.pool[0][0], 70, 88], .55 * spot * (1 - (o.drain || 0)), o.t, o.ph || 0);
  if (lit < 1 || o.drain) { const gs = o.grey === undefined || o.grey === 'same' ? GREY[o.k] : SLIM[o.grey]; disc(o.x, o.y - h * .03, h * .46, [42, 14, 78], [224, 30, 46], .38 * (1 - lit + (o.drain || 0)) * (o.dim ?? 1));
    if (o.drain) { g.save(); g.beginPath(); g.rect(o.x - h, fy - h * 1.75 * o.drain * sy, h * 2, h * 2); g.clip(); sprite(gs, o.x, fy, h, 1, o.rot || 0, sx, sy); g.restore(); }
    else sprite(gs, o.x, fy, h * (o.grey === undefined || o.grey === 'same' ? 1 : .95), (1 - lit) * (o.dim ?? 1), o.rot || 0, sx, sy); }
  if (lit > 0) { if (o.drain) { g.save(); g.beginPath(); g.rect(o.x - h, fy - h * 3, h * 2, h * 3 - h * 1.75 * o.drain * sy); g.clip(); sprite(SPR[o.k], o.x, fy, h, lit, o.rot || 0, sx, sy); g.restore(); } else sprite(SPR[o.k], o.x, fy, h, lit, o.rot || 0, sx, sy); }
  return { x: o.x, y: fy, top: fy - h * 1.35 * sy, core: fy - h * .62 * sy, h }; }
export function burst(c, c2, x, y, t, t0, n = 34, R = 420, seed = 3) { const k = (t - t0) / .9; if (k <= 0 || k >= 1) return; const r = rng(seed), e = 1 - Math.pow(1 - k, 3); for (let i = 0; i < n; i++) { const an = r() * TAU, d = R * (.35 + r() * .65) * e; mote(i % 3 ? c : c2, x + Math.cos(an) * d, y + Math.sin(an) * d * .8 + 120 * k * k, 4 + r() * 8, (1 - k) * 1.2); } }
// words that pop in one by one, each with its own little bounce; they drop out the same way
export function say(lines, t, t0, t1, y, size = 66, o = {}) { if (t < t0 || t > t1 + .5) return; g.save(); g.fillStyle = o.col || PAPER; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(2,3,6,.9)'; g.shadowBlur = 22; g.font = `${o.font || 'italic'} ${size}px ${o.face || '"Instrument Serif", "Qi Title", Georgia, serif'}`; if (o.sp) g.letterSpacing = o.sp + 'px';
  let n = 0; lines.forEach((line, li) => { const ws = line.split(' '), sw = g.measureText(' ').width, tw = ws.reduce((s, w) => s + g.measureText(w).width, 0) + sw * (ws.length - 1); let x = (o.cx ?? W / 2) - tw / 2;
    for (const w of ws) { const ww = g.measureText(w).width, a0 = t0 + n * (o.step ?? .085), k = pop(t, a0, .5), out = ez((t - t1 - n * .02) / .28), s = k * (1 - out); n++;
      if (s > .01) { g.save(); g.translate(x + ww / 2, y + li * size * 1.2 + out * 30); g.scale(s > 1 ? 1 + (s - 1) * .7 : s, s); g.globalAlpha = cl(k * 2) * (1 - out); g.fillText(w, -ww / 2, 0); g.restore(); } x += ww + sw; } }); g.restore(); }
export let grainC = null; export function grain(a) { if (!grainC) { grainC = document.createElement('canvas'); grainC.width = grainC.height = 256; const x = grainC.getContext('2d'), d = x.createImageData(256, 256), r = rng(9); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - .5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); } g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(grainC, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
// the camera: keys [t0, t1, cx, cy, zoom, ease?] — from the state before to this one between t0 and t1 ('back' overshoots: a snap zoom)
export function cam(t, keys) { let c = { x: keys[0][2], y: keys[0][3], z: keys[0][4] }; for (const [t0, t1, x, y, z, e = 'back'] of keys) { if (t >= t1) { c = { x, y, z }; continue; } if (t > t0) { const k = (t - t0) / (t1 - t0), kp = ez(k), kz = e === 'back' ? back(k) : ez(k); c = { x: c.x + (x - c.x) * kp, y: c.y + (y - c.y) * kp, z: c.z + (z - c.z) * kz }; } break; } return c; }
export const look = c => { g.translate(W / 2, H / 2); g.scale(c.z, c.z); g.translate(-c.x, -c.y); };
export function floor(c1, a) { if (a <= 0) return; const q = g.createRadialGradient(W / 2, H * .72, 0, W / 2, H * .72, W * .7); q.addColorStop(0, `rgba(${c1},${.5 * a})`); q.addColorStop(1, `rgba(${c1},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
export function streaks(a, dir = 1) { if (a <= .01) return; const r = rng(31); g.save(); g.globalAlpha = a; g.strokeStyle = PAPER; for (let i = 0; i < 26; i++) { const y = r() * H, x = r() * W, l = 200 + r() * 700; g.lineWidth = 1 + r() * 3; g.globalAlpha = a * (.2 + r() * .5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * dir, y); g.stroke(); } g.restore(); }

export const LINES = {
  a1: ['Everybody is born', 'with an aura.'], a2: ['A colour of your own,', 'set on the day you were born.'], a3: ['Somewhere along the way,', 'we stopped seeing it.'], a4: ['氣色 The Colour of Qi', 'is an installation that shows it to you again.'],
  b1: ['The Aurascope: a mirror, a camera, a keypad.'], c1: ['Step up.'], c2: ['Type in your birthday.'], c3: ['You are Wood —', 'a great tree.'], c4: ['Your Auravatar:', 'your aura, given a shape.'],
  d1: ['Bring someone with you,'], d2: ['and it shows what you are', 'to each other.'], e1: ['Come closer.'],
};
export const DUR = 66;
export function ringWipe(k, cx, cy, draw) { if (k <= 0) return; if (k >= 1) { draw(); return; } const r = Math.hypot(W, H) * .62 * (k >= 1 ? 1 : back(k) * .98); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip(); draw(); g.restore(); if (k < 1) { g.save(); g.strokeStyle = PAPER; g.lineWidth = 10 * (1 - k); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.restore(); } }
// ── the lens (27 Nov 05:36, Hayeon: "훨씬 정교하고 한 프레임 한 프레임이 밀도 있게"): every frame ends here — bloom, a vignette, grain ──
let bloomC = null;
export function post(t, o = {}) { const A = { bloom: .3, vignette: .42, grain: .11, ...o };
  if (A.bloom > 0) { if (!bloomC) { bloomC = document.createElement('canvas'); bloomC.width = W / 4; bloomC.height = H / 4; } const b = bloomC.getContext('2d'); b.globalCompositeOperation = 'copy'; b.filter = 'blur(7px) brightness(1.15) contrast(1.35)'; b.drawImage(cv, 0, 0, W / 4, H / 4); b.filter = 'none';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = A.bloom; g.drawImage(bloomC, 0, 0, W, H); g.restore(); }
  if (A.vignette > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const q = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, `rgba(0,0,0,${A.vignette})`); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); }
  grain(A.grain); }
