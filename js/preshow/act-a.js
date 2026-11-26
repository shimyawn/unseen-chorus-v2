import { BOX, QOF, SPR, GREY, SLIM, CANDLE, DUR, FIG, H, JEWEL, LINES, MOUNT, NAME, NIGHT, PAPER, QS, ROCK, SEA, STEMS, SUN, TAU, TREE, W, back, burst, cam, char, chartFor, cl, cv, disc, elastic, ez, floor, g, grain, grainC, hsl, idle, jump, jumps, lin, look, mote, pop, post, ring, ringWipe, ripples, say, seg, spring, sprite, streaks } from './core.js';
import { rng, css } from '../aura-art.js';
// ═════ ACT 1 · 2 — born with it, and losing it (0 – 23) · one world, a camera that moves ═════
// (27 Nov 05:36, Hayeon: "훨씬 정교하고 한 프레임 한 프레임이 밀도 있게") every shot now has three planes — out-of-focus motes close to the lens, the action,
// a floor and a horizon that are somewhere — and the things between them: light spilling on the floor, reflections, 氣 rising as vapour, dust at every contact.
// Everything is still a pure function of t; every time that makes a sound (scripts/preshow-sound.py) is where it was.
const rA = rng(77), CAST_A = [{ k: SUN, x: 0, y: 0 }, { k: TREE, x: -330, y: 40 }, { k: SEA, x: 320, y: 50 }, { k: JEWEL, x: 440, y: -170 }]
  .concat(Array.from({ length: 13 }, (_, i) => { const an = i / 13 * TAU + .4, R = 620 + (i % 3) * 190; return { k: [1, 3, 4, 5, 6, 9, 0, 8, 7, 2, 5, 3, 1][i], x: Math.cos(an) * R * 1.25, y: Math.sin(an) * R * .5 + 20 }; }));
CAST_A.forEach((p, i) => { p.ph = rA() * TAU; p.i = i; p.d = Math.hypot(p.x, p.y * 2); p.an = Math.atan2(p.y, p.x); });
const candle = CAST_A.findIndex((p, i) => i > 3 && p.k === CANDLE), HH = 250, mix = (a, b, k) => a + (b - a) * k, bump = (t, a, b, e = .15) => seg(t, a, a + e) * (1 - seg(t, b - e, b));
const hb = t => Math.max(0, Math.sin((t % 1.1) / 1.1 * TAU * 2)) * (t % 1.1 < .55 ? 1 : 0);   // the heartbeat of the opening (preshow.html): two beats, a rest
// each figure's score, worked out once: when it is born, its jumps (the times the sound plays), when its light goes out
for (const p of CAST_A) { const i = p.i, hero = i === 0; p.F = FIG[p.k]; p.t0 = hero ? 2.75 : i < 4 ? 4.5 + i * .28 : 8.7 + (i - 4) * .11; p.js = []; p.x0 = p.x;
  if (hero) p.js.push([3.5, .8, 150], [6.3, .75, 130], [7.15, .75, 150], [10.1, .8, 170], [11.5, .8, 170], [13.8, .8, 70, .7], [14.9, .8, 34, .5], [15.9, .8, 12, .35]);
  else if (i < 4) { const from = p.x + Math.sign(p.x || 1) * 620; p.js.push([p.t0, .62, 110, 1, from, from + (p.x - from) * .5], [p.t0 + .6, .62, 120, 1, from + (p.x - from) * .5, p.x], [6.3 + i * .0, .75, 130], [7.15, .75, 150], [10.1 + p.d / 2400, .8, 150], [11.5 + p.d / 2400, .8, 150]); p.x0 = from; }
  else p.js.push([10.1 + p.d / 2400, .8, 150], [11.5 + p.d / 2400, .8, 150]);
  p.off = hero ? 15.2 : i === candle ? 21.75 : 18.7 + (p.d / 1500) * 1.5 + (i % 3) * .08; p.gone = hero ? 17.4 : p.off + .22; p.dir = i % 2 ? 1 : -1; }
// secondary action: when a neighbour lands, the ones standing by give a little (a dip and a lean away), a few frames late. [time, away, strength]
for (const p of CAST_A) { p.fl = []; for (const q of CAST_A) { const D = Math.hypot(p.x - q.x, (p.y - q.y) * 2); if (q === p || D > 540) continue;
  for (const J of q.js) { const tl = J[0] + J[1] * .78; if (tl < p.t0 + .4 || p.js.some(K => Math.abs(tl - (K[0] + K[1] * .5)) < .75)) continue; p.fl.push([tl + .03 + D / 2600, Math.sign(p.x - q.x) || 1, (J[3] ?? 1) * Math.sqrt(J[2] / 150) * (1 - D / 540)]); } } }
// out-of-focus copies of every sprite (made once): depth of field says where to look in the close-ups
const soft = (sp, px) => { const c = document.createElement('canvas'); c.width = sp.w; c.height = sp.h; const x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(sp.c, 0, 0, sp.w, sp.h); return { ...sp, c }; };
const BL = SPR.map(s => soft(s, 9)), BS = SLIM.map(s => soft(s, 8)), S1 = SLIM.map(s => soft(s, 0));   // S1: the slim shape at one pixel per unit, the mask for the rim light
let RIM = null;   // a scratch canvas for the rim light (redrawn in full each time it is used: nothing is kept between frames)

/** where a figure is and how it holds itself at time t — the fixed score, plus breath, glances, flinches and leans */
function motion(p, t) { const i = p.i, hero = i === 0, m = jumps(t, p.js, p.x0), born = i < 4 && !hero ? cl((t - p.t0) * 20) : pop(t, p.t0, .6);
  // losing it: the hero drains from the feet up; the others go out like dominoes, the candle last
  let lit = 1, drain = 0, rot = 0, sag = 1;
  if (hero) { drain = seg(t, 15.2, 17.4); sag = 1 - .14 * seg(t, 15.6, 17.6); rot = .07 * seg(t, 16, 17.6); if (drain >= 1) { lit = 0; drain = 0; } }
  else { const off = p.off; lit = 1 - lin(t, off, off + .22); sag = 1 - .3 * Math.max(0, Math.sin(lin(t, off - .05, off + .5) * Math.PI)) - .08 * seg(t, off, off + .6);
    if (i === candle) rot = .16 * (seg(t, 20.5, 20.75) - 2 * seg(t, 20.95, 21.25) + seg(t, 21.4, 21.6)); }
  const dim = 1 - .55 * seg(t, 21.9, 22.5), live = lit * (1 - (hero ? seg(t, 15.2, 17.4) : 0));
  let sy = m.sy * sag * (1 + .02 * Math.sin(t * TAU / 4 + p.ph) * live);                                             // a breath: four seconds in and out
  for (const [te, away, k] of p.fl) { const u = t - te; if (u > 0 && u < 1.2) { const e = Math.exp(-5 * u) * k * live; sy *= 1 - .08 * e * Math.cos(u * 15); rot += away * .07 * e * Math.sin(u * 13 + .6); } }   // the bystanders' flinch
  if (i > 0 && i < 4) { const td = -Math.sign(p.x); for (const J of p.js.slice(0, 2)) { const pj = (t - J[0]) / J[1]; if (pj > .2 && pj < .78) rot += td * .15 * Math.sin((pj - .2) / .58 * Math.PI); else if (pj >= .78 && pj < 1.9) rot -= td * .08 * Math.exp(-4 * (pj - .78)) * Math.cos((pj - .78) * 9); }   // leaning into the way in, and swinging back on landing
    if (i < 3) rot += td * .07 * seg(t, 16.1, 16.9) * (1 - seg(t, 18.2, 18.7)); }                                     // the two beside the hero lean in as its colour goes
  if (hero) rot += -.07 * bump(t, 4.55, 5.02) + .07 * bump(t, 5.05, 5.8) - .05 * bump(t, 9, 9.7, .25) + .05 * bump(t, 9.5, 10.05, .2);   // a glance at whoever is arriving
  if (i > 3) rot += Math.sign(-p.x) * .05 * bump(t, p.t0 + .5, 10.0, .3);                                             // the new ones look toward the middle
  // (27 Nov 03:29, Hayeon: "아우라를 잃었을 때는 형태까지도 인간형태로 바뀌어서 흑색 인간실루엣들이 힘없이 걸어다니는") without the aura even the form goes:
  // what is left is a dark, slender human shape that trudges off — small slow steps, leaning into the walk, never a jump
  const wk = Math.max(0, t - p.gone - .25), dir = p.dir, go = ez(wk / .8); let x = m.x, wm = { y: m.y, sy };
  if (wk > 0) { x += dir * 34 * (wk - .4 * go); wm = { y: Math.abs(Math.sin(wk * 2.3 + p.ph)) * 5 * go, sy: sy * (1 - .04 * go) }; rot = rot * (1 - go) + dir * .07 * go + Math.sin(wk * 2.3 + p.ph) * .02 * go; }
  return { x, m: wm, rot, lit, drain, born, dim, live, wk, go }; }

// ── small things drawn many times ──
/** light spilled on the floor (drawn with 'lighter', so neighbours' colours mix where they overlap) */
function spill(x, y, r, c, a) { if (a <= .004) return; g.save(); g.translate(x, y); g.scale(1, .42); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hsl(c, a)); q.addColorStop(.35, hsl(c, a * .45)); q.addColorStop(1, hsl(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
/** one thread of vapour, rooted at (x, y) and rising len: it widens and thins as it goes (氣 was first steam and breath) */
function wisp(x, y, len, sway, c, a, lw, t, ph) { if (a <= .012 || len < 2) return; const q = g.createLinearGradient(0, y, 0, y - len); q.addColorStop(0, hsl(c, 0)); q.addColorStop(.3, hsl(c, cl(a))); q.addColorStop(.7, hsl(c, cl(a) * .55)); q.addColorStop(1, hsl(c, 0)); g.strokeStyle = q; g.lineCap = 'round'; g.lineJoin = 'round';
  const P = []; for (let s = 0; s <= 9; s++) { const k = s / 9; P.push([x + Math.sin(k * 3.2 + t * 1.1 + ph) * sway * k + Math.sin(k * 7 + ph * 2 - t * .7) * sway * .35 * k, y - len * k]); }
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let s = 1; s < 9; s++) g.quadraticCurveTo(P[s][0], P[s][1], (P[s][0] + P[s + 1][0]) / 2, (P[s][1] + P[s + 1][1]) / 2); g.lineTo(P[9][0], P[9][1]);
  g.globalAlpha = .3; g.lineWidth = lw * 4; g.stroke(); g.globalAlpha = .8; g.lineWidth = lw; g.stroke(); g.globalAlpha = 1; }
/** 散: the colour leaves as vapour — n motes born between tb0 and tb1 somewhere up the body (yAt: 0 feet … 1 head), rising, spreading, paling */
function san(F, x, feet, h, t, tb0, tb1, n, seed, yAt, a0 = 1, tails = true) { if (t < tb0 || t > tb1 + 2.5) return; const r = rng(seed);
  for (let i = 0; i < n; i++) { const tb = tb0 + (i + r()) / n * (tb1 - tb0), life = 1.2 + r() * 1.1, rx = r() - .5, rs = r(), age = t - tb; if (age <= 0 || age >= life) continue;
    const u = age / life, yf = yAt(tb, rs), px = x + rx * h * .6 * (1 - .45 * yf) + Math.sin(age * 2.6 + rs * 9) * 16 * (.4 + u * 2) + rx * 80 * u, py = feet - h * 1.3 * yf - (70 * age + 46 * age * age) * (.6 + rs * .8);
    const c = i % 3 === 0 ? F.light : i % 3 === 1 ? F.me : F.pool[0], al = a0 * Math.min(1, age * 7) * Math.pow(1 - u, 1.3);
    mote([c[0], c[1] * (1 - .6 * u), c[2] + (90 - c[2]) * u * .5], px, py, (2.2 + rs * 3) * (1 + 2 * u) * h / 250, al * .42);
    if (tails && i % 3 === 0) wisp(px, py + 8, 46 + 70 * u, 14, [c[0], c[1] * (1 - .7 * u), 80], al * .4, 2, t, rs * 20); } }
/** dust at a contact: a low ring of soft puffs that roll outward along the floor and lift a little */
function dust(x, y, t, t0, n, R, col, a, seed, life = .75) { const u = (t - t0) / life; if (u <= 0 || u >= 1) return; const r = rng(seed), e = 1 - Math.pow(1 - u, 2.6);
  for (let i = 0; i < n; i++) { const an = (i + r() * .8) / n * TAU, d = R * (.3 + .7 * e) * (.7 + r() * .5), s = r(); mote(col, x + Math.cos(an) * d, y + Math.sin(an) * d * .34 - (8 + 30 * s) * u, (7 + 12 * s) * (.5 + u), a * (1 - u) * (1 - u) * (.5 + s * .5) * Math.min(1, u * 12)); } }
/** rim light: a dark figure standing near lit ones catches their colours along the edge that faces them (the shape minus itself shifted away from the light) */
function rim(sp, x, fy, h, rot, sx, sy, lights, clipTop) { if (!RIM) RIM = document.createElement('canvas'); if (RIM.width !== sp.w || RIM.height !== sp.h) { RIM.width = sp.w; RIM.height = sp.h; } const rc = RIM.getContext('2d'), k = h / 190;
  for (const [side, c, a] of lights) { if (a <= .02) continue; rc.globalCompositeOperation = 'copy'; rc.drawImage(sp.c, 0, 0, sp.w, sp.h); rc.globalCompositeOperation = 'destination-out'; if (side) { rc.drawImage(sp.c, -side * 3, 1, sp.w, sp.h); rc.drawImage(sp.c, -side * 6, 1, sp.w, sp.h); } else { rc.drawImage(sp.c, 0, 3, sp.w, sp.h); rc.drawImage(sp.c, 0, 6, sp.w, sp.h); } rc.globalCompositeOperation = 'source-in'; rc.fillStyle = hsl(c); rc.fillRect(0, 0, sp.w, sp.h);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = cl(a); if (clipTop !== undefined) { g.beginPath(); g.rect(x - h, clipTop, h * 2, h * 2); g.clip(); } g.translate(x, fy); g.rotate(rot); g.scale(sx, sy); g.drawImage(RIM, -sp.w / 2 * k, -sp.footY * k, sp.w * k, sp.h * k); g.restore(); } }
/** a disc of light out of focus, close to the lens */
function bokeh(x, y, r, col, a) { if (a <= .004 || x < -r || x > W + r || y < -r || y > H + r) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, hsl(col, a * .7)); q.addColorStop(.78, hsl(col, a)); q.addColorStop(.92, hsl(col, a * 1.5)); q.addColorStop(1, hsl(col, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }

// ── before anyone is there (0 – 2.6): 聚 — motes of every colour drift in and condense on the heartbeat ──
function gather(t) { const CX = W / 2, CY = H / 2 + 40, b = hb(t), r = rng(41), on = cl(.2 + t * 1.6);
  let q = g.createRadialGradient(CX, CY, 0, CX, CY, 420 + 80 * b); q.addColorStop(0, hsl([30, 80, 52], (.10 + .12 * b) * on)); q.addColorStop(.4, hsl([300, 40, 30], (.05 + .04 * b) * on)); q.addColorStop(1, hsl([262, 40, 20], 0)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 6; k++) { const tb = Math.floor(k / 2) * 1.1 + (k % 2) * .28, u = (t - tb) / 1.5; if (u > 0 && u < 1) ring(CX, CY + 150, 30 + 620 * (1 - Math.pow(1 - u, 2)), [34, 70, 80], (1 - u) * (1 - u) * (k % 2 ? .22 : .4), 2.5); }   // each beat spreads over a floor we cannot see yet
  disc(CX, CY + 150, 150 + 40 * b, [34, 90, 70], [18, 80, 50], (.12 + .2 * b) * on);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 110; i++) { const R0 = 260 + r() * 900, a0 = r() * TAU, ta = 1.35 + r() * 1.3, sz = 1.6 + r() * 3.4, c = FIG[i % 10].light, tw = r() * TAU;
    const at = tt => { const k = cl(tt / ta), rr = R0 * Math.pow(1 - ez(k), 1.25), an = a0 + (1 - rr / R0) * 2.4 + tt * .12; return [CX + Math.cos(an) * rr, CY + Math.sin(an) * rr * .72, rr]; }, [x, y, rr] = at(t); if (rr < 3) continue;
    const near = 1 - rr / R0, al = on * (.22 + .7 * near) * (.7 + .3 * Math.sin(t * 3 + tw)) * (1 + .6 * b); mote([c[0], c[1], c[2]], x, y, sz * (1 + near), al);
    if (i % 2 === 0) { const [x1, y1] = at(t - .16); g.strokeStyle = hsl([c[0], c[1], 80], al * .5); g.lineWidth = sz * .7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y); g.stroke(); } }
  for (let j = 0; j < 5; j++) { const T = 1.7 + r() * .8, u = (t / T + r()) % 1; wisp(CX + (r() - .5) * 26, CY - 8 - u * 120, 70 + 90 * u, 16, [40, 80, 84], .5 * Math.sin(u * Math.PI) * on, 2, t, j * 3); }
  g.restore(); }

// ── the far plane: a horizon, haze banks along it, and the small lights of others far away (they go out too) ──
function backdrop(t, c, cold, glow) { const zb = Math.pow(c.z, .4), hy = H / 2 + (-330 - c.y * .25) * zb, hx = W / 2 - c.x * .25 * zb, hue = mix(262, 214, cold), sat = mix(36, 18, cold), r = rng(53);
  let q = g.createLinearGradient(0, hy - 460 * zb, 0, hy); q.addColorStop(0, `hsla(${hue},${sat}%,12%,0)`); q.addColorStop(1, `hsla(${hue},${sat}%,${mix(21, 16, cold)}%,${.6 * glow})`); g.fillStyle = q; g.fillRect(0, hy - 460 * zb, W, 460 * zb);
  q = g.createLinearGradient(0, hy, 0, hy + 760 * zb); q.addColorStop(0, `hsla(${hue},${sat}%,${mix(21, 16, cold)}%,${.6 * glow})`); q.addColorStop(.12, `hsla(${hue},${sat}%,13%,${.42 * glow})`); q.addColorStop(1, `hsla(${hue},${sat}%,8%,0)`); g.fillStyle = q; g.fillRect(0, hy, W, 760 * zb);
  for (let i = 0; i < 7; i++) { const x = hx + ((r() * 2 - 1) * 1500 + t * (5 + 9 * r()) * (i % 2 ? 1 : -1)) * zb, y = hy - (10 + r() * 90) * zb, rx = (360 + r() * 520) * zb, ry = (40 + r() * 70) * zb; g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const b = g.createRadialGradient(0, 0, 0, 0, 0, rx); b.addColorStop(0, `hsla(${hue + 14 * (r() - .5)},${sat}%,${mix(34, 26, cold)}%,${.13 * glow})`); b.addColorStop(1, `hsla(${hue},${sat}%,20%,0)`); g.fillStyle = b; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
  for (let i = 0; i < 46; i++) { const x = hx + (r() * 2 - 1) * 1750 * zb, y = hy + (r() - .3) * 50 * zb, ton = 2.9 + r() * 5.6, toff = 18.8 + r() * 2.6, s = r(), a = cl(pop(t, ton, .5)) * (1 - lin(t, toff, toff + .16)) * (.55 + .45 * Math.sin(t * (1 + s * 2) + s * 9));
    mote(FIG[i % 10].light, x, y, (2.2 + s * 3) * zb, .42 * a); } }

// ── the near plane: big soft discs drifting past the lens (they move more than the action when the camera does), and fine dust in the air ──
function lens(t, c, cold, glow) { const zf = .8 * Math.pow(c.z, 1.2), r = rng(67);
  for (let i = 0; i < 26; i++) { const X = (r() * 2 - 1) * 1500 + Math.sin(t * .13 + r() * 9) * 110 + t * (4 + 8 * r()) * (i % 2 ? 1 : -1), Y = -820 + r() * 1300 - t * (3 + 6 * r()), s = r(), col = FIG[i % 10].light, x = W / 2 + (X - c.x) * zf, y = H / 2 + (Y - c.y) * zf, R = (34 + 80 * s) * Math.pow(zf, .6);
    bokeh(x, y, R, [col[0], col[1] * (1 - .7 * cold), mix(64, 30, cold)], (.03 + .04 * s) * glow * (1 - .8 * cold));
    if (cold > .05) { const q = g.createRadialGradient(x, y, 0, x, y, R * 1.3); q.addColorStop(0, `rgba(3,5,10,${.34 * cold * (.4 + .6 * s)})`); q.addColorStop(1, 'rgba(3,5,10,0)'); g.fillStyle = q; g.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6); } } }                                      // when the colour has gone they pass as dark shapes
function air(t, cold, lights) { const r = rng(91);   // (world space) specks that catch whatever light is near them
  for (let i = 0; i < 90; i++) { const x = (r() * 2 - 1) * 1250 + Math.sin(t * .4 + r() * 9) * 26, y0 = -560 + r() * 1000, s = r(), y = y0 - ((t * (7 + 12 * s)) % 160) + 80; let best = 0, col = [220, 20, 70];
    for (const L of lights) { const k = L.a * cl(1 - Math.hypot(x - L.x, (y - L.y + 120) * 1.2) / 520); if (k > best) { best = k; col = L.c; } }
    const a = (.1 + .8 * best) * (.5 + .5 * Math.sin(t * (1.5 + s * 2) + s * 20)); if (a > .03) mote([col[0], col[1] * .7, 84], x, y, 1.4 + s * 2.2, a * (1 - .5 * cold)); } }

export function actA(t) {
  if (t < 2.6) return gather(t);
  const c = cam(t, [[0, 0, 0, -140, 2.2], [4.2, 5, 0, -120, 1.45], [8.5, 9.2, 0, -100, .66], [13, 13.5, 0, -250, 1.8], [17.9, 18.6, 0, 100, .6], [20.2, 20.9, CAST_A[candle].x, CAST_A[candle].y - 120, 1.9]]);
  // the camera is held by a hand: a slow drift (this is what gives the planes their parallax), a creep toward the subject, and a small jolt when the hero or the whole crowd lands
  c.x += (22 * Math.sin(t * .31) + 9 * Math.sin(t * .83 + 1)) / Math.sqrt(c.z); c.y += 8 * Math.sin(t * .27 + 2) / Math.sqrt(c.z); c.z *= 1 + .022 * Math.sin(t * .21 + .5) + .05 * seg(t, 13.5, 17.9) * (t < 17.9 ? 1 : 0) + .04 * lin(t, 20.9, 22.72);
  for (const [tl, k] of [[4.124, 1], [6.885, .7], [7.735, .9], [10.724, 1], [10.9, .6], [12.124, 1], [12.3, .6], [14.424, .45]]) { const u = t - tl; if (u > 0 && u < .5) c.y -= 7 * k * Math.exp(-9 * u) * Math.cos(u * 40) / c.z; }
  const cold = .5 * seg(t, 15.2, 17.4) + .5 * seg(t, 18.7, 21.4), glow = seg(t, 2.6, 4.4) * (1 - .25 * cold), dof = seg(c.z, 1.5, 1.8), foc = t > 19 ? CAST_A[candle] : CAST_A[0];
  const st = CAST_A.map(p => motion(p, t)), order = [...CAST_A].sort((a, b) => a.y - b.y);
  const lights = CAST_A.map((p, i) => ({ x: st[i].x, y: p.y, c: p.F.light, a: st[i].live * cl(st[i].born), i })).filter(L => L.a > .02);
  const seen = (x, y) => Math.abs(x - c.x) * c.z < W / 2 + 340 * c.z && (y - c.y) * c.z > -H / 2 - 160 * c.z && (y - c.y) * c.z < H / 2 + 420 * c.z;   // nothing is drawn for a figure wholly outside the frame
  backdrop(t, c, cold, glow);
  floor(`${Math.round(mix(60, 34, cold))},${Math.round(mix(50, 46, cold))},${Math.round(mix(90, 66, cold))}`, .5 * seg(t, 3, 5) * (1 - .5 * cold));
  g.save(); look(c);
  // ── the floor: every lit figure spills its colour (they overlap and mix), is mirrored faintly, and marks its contacts ──
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const p of order) { const s = st[p.i], F = p.F; if (s.born <= .01 || !seen(s.x, p.y)) continue; const up = cl(s.m.y / 300), a = s.live * cl(s.born);
    let flash = 0; for (const J of p.js) { const u = (t - J[0] - J[1] * .78) / .3; if (u > 0 && u < 1) flash += (1 - u) * (J[3] ?? 1) * Math.min(1, J[2] / 110); }
    spill(s.x, p.y, HH * (2.5 - 1.1 * up) * (1 + .25 * flash), [F.light[0], 72, 56], a * (.15 + .09 * dof + .22 * flash) * (1 - .35 * up));
    sprite(BL[p.k], s.x, p.y + 10 + s.m.y * .42, HH * s.born, .17 * a * (1 - .5 * up), -s.rot, 1, -.42 * s.m.sy); }                    // the reflection: drops away as the figure rises
  g.restore();
  for (const p of order) { const s = st[p.i], F = p.F, pc = [F.pool[0][0], 46, 88], dc = [F.pool[0][0], 22, 80], hero = p.i === 0;
    if (hero) { const u = (t - 2.75) / .9; if (u > 0 && u < 1) { ring(0, 0, 60 + 520 * (1 - Math.pow(1 - u, 3)), [44, 90, 86], (1 - u) * .8, 5 * (1 - u) + 1); ring(0, 0, 30 + 330 * (1 - Math.pow(1 - u, 3)), [20, 90, 80], (1 - u) * .5, 2); } }   // born: a ring runs out over the floor
    else if (p.i > 3) { const u = (t - p.t0) / .6; if (u > 0 && u < 1) ring(p.x, p.y, 40 + 250 * (1 - Math.pow(1 - u, 3)), pc, (1 - u) * .7, 3); }                // each pop-in sends one too
    for (const J of p.js) { const [t0, dur, h, pw = 1, x0, x1] = J, tl = t0 + dur * .78, tk = t0 + dur * .2, xl = x1 ?? p.x, xk = x0 ?? p.x, k = pw * Math.min(1.1, .35 + h / 170), u = (t - tl) / .55;
      if (u > 0 && u < 1) { const e = 1 - Math.pow(1 - u, 3); ring(xl, p.y, HH * (.3 + 1.05 * e), pc, (1 - u) * (1 - u) * .7 * k, 3.2 * (1 - u) + .8); ring(xl, p.y, HH * (.2 + .7 * e), pc, (1 - u) * .35 * k, 1.5); if (u < .4) disc(xl, p.y, HH * (.7 + .9 * u), F.pool[0], F.pool[1], (1 - u / .4) * .55 * k); }   // landing: the pool flashes and a ring runs out
      dust(xl, p.y, t, tl, 9, HH * .95 * k, dc, .34 * k, p.i * 17 + Math.round(t0 * 10)); dust(xk, p.y, t, tk, 5, HH * .4, dc, .26 * k, p.i * 13 + Math.round(t0 * 10) + 3, .45); }             // dust on landing, a puff on take-off
    if (s.wk > 0) { for (let n = Math.max(0, Math.floor((s.wk * 2.3 + p.ph) / Math.PI) - 1); n <= (s.wk * 2.3 + p.ph) / Math.PI; n++) { const ws = (n * Math.PI - p.ph) / 2.3; if (ws > 0) dust(p.x + p.dir * 34 * (ws - .4 * ez(ws / .8)), p.y, t, p.gone + .25 + ws, 3, 30, [220, 14, 62], .2 * s.dim, p.i + n * 5, .8); } } }   // the trudge scuffs a little grey dust at each step
  // ── the figures, far to near, with haze laid in between (it thickens with distance) ──
  const veil = a => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, `hsla(${mix(256, 216, cold)},${mix(30, 18, cold)}%,7%,${a})`); q.addColorStop(.75, `hsla(${mix(256, 216, cold)},30%,6%,${a * .25})`); q.addColorStop(1, 'hsla(250,30%,6%,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); };
  let band = 0;
  for (const p of order) { const i = p.i, s = st[i], F = p.F, hero = i === 0; if (s.born <= .01) continue;
    while (band < 2 && p.y > [foc.y - 130, foc.y + 150][band]) { veil(band ? .1 * (1 - dof) : .14 + .5 * dof); band++; }
    if (!seen(s.x, p.y)) continue;
    const f = dof * cl((Math.abs(p.y - foc.y) + Math.abs(s.x - foc.x) * .25 - 60) / 260), h = HH * s.born, sy = s.m.sy * idle(t, p.ph), sx = 1 / Math.sqrt(sy), fy = p.y - s.m.y;
    // a smear on the fastest frames of a jump: two ghosts trailing along the arc
    if (s.lit > 0 && !s.drain && f < .5) { const q = motion(p, t - .03), dy = s.m.y - q.m.y, dx = s.x - q.x, v = Math.hypot(dx, dy); if (v > 9) for (const [k, a] of [[1.5, .12], [.75, .26]]) sprite(SPR[p.k], s.x - dx * k, fy + dy * k, h, a * cl((v - 9) / 8), s.rot, sx * (1 - .03 * k), sy * (1 + .05 * k)); }
    let at = null; const o = { k: p.k, x: s.x, y: p.y, h: HH, m: s.m, rot: s.rot, lit: s.lit, drain: s.drain, scale: s.born, t, ph: p.ph, dim: s.dim, grey: i % 4 };
    if (f < .9) { g.save(); g.globalAlpha = 1 - f; at = char(o); g.restore(); }
    if (f > .02) { const a = (f < .9 ? f : 1) * (1 - .62 * f), shade = 1 - cl(s.m.y / (HH * 1.2)) * .5; disc(s.x, p.y, h * .9 * shade, F.pool[0], F.pool[1], .8 * s.lit * a); sprite(BL[p.k], s.x, fy, h, s.lit * a, s.rot, sx, sy); sprite(BS[i % 4], s.x, fy, h * .95, (1 - s.lit) * s.dim * a, s.rot, sx, sy); }
    // rim light on the dark ones, from whoever still shines nearby
    if (s.lit < 1 || s.drain > 0) { const near = lights.filter(L => L.i !== i).map(L => ({ L, k: L.a * cl(1 - Math.hypot(L.x - s.x, (L.y - p.y) * 2) / 760) })).filter(e => e.k > .03).sort((a, b) => b.k - a.k).slice(0, 2);
      rim(f > .5 ? BS[i % 4] : S1[i % 4], s.x, fy, h * (s.drain ? 1 : .95), s.rot, sx, sy, near.map(e => [Math.sign(e.L.x - s.x) || 1, [e.L.c[0], 80, 66], Math.min(.42, e.k * .9) * s.dim * (1 - .5 * f)]).concat([[0, [214, 30, 70], .2 * (s.drain ? 1 : 1 - s.lit) * s.dim * (1 - .4 * f)]]), s.drain ? fy - h * 1.75 * s.drain * sy : undefined); }
    // the heart-light keeps the beat of the opening; it fades as the drain passes it
    if (s.live > .02 && f < .7) { const b = hb(t + (hero ? 0 : p.ph)), cy = hero && t < 3.1 ? mix(-122, fy - h * .62 * sy, seg(t, 2.75, 3.05)) : fy - h * .62 * sy, a = (hero ? 1 - seg(s.drain, .22, .36) : .7 * s.lit) * (1 - f);
      g.save(); g.globalCompositeOperation = 'lighter'; mote([44, 96, 78], s.x, cy, (hero ? 9 : 6) * (.6 + .9 * b) * (hero && t < 3.1 ? 1 : s.born), (.35 + .6 * b) * a); g.restore(); } }
  // ── 氣 as vapour: threads rising from everyone who is lit; when the aura is lost, the colour itself leaves this way (散) ──
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const p of order) { const i = p.i, s = st[i], F = p.F, hero = i === 0, h = HH * cl(s.born), fy = p.y - s.m.y, f = dof * cl((Math.abs(p.y - foc.y) + Math.abs(s.x - foc.x) * .25 - 60) / 260), r = rng(i * 31 + 5);
    if (!seen(s.x, p.y)) continue;
    const vig = s.live * cl(s.born) * (1 - .6 * f) * (hero ? 1 - .55 * seg(t, 13.5, 15.2) : 1) * (1 - .5 * seg(t, 17.9, 18.6) * (hero ? 0 : 1) * 0);
    if (vig > .02) for (let j = 0; j < (i < 4 ? 6 : 4); j++) { const T = 2.2 + r() * 1.6, u = (t / T + r()) % 1, x0 = s.x + (r() - .5) * h * .5, yb = .5 + r() * .75; wisp(x0, fy - h * yb * s.m.sy - u * h * .7, h * (.22 + .34 * u), h * .075, [F.light[0], F.light[1] * .8, 80], .42 * Math.sin(u * Math.PI) * vig, 1.8, t, i * 5 + j * 2.3); }
    if (hero && s.drain > 0) { const yl = fy - HH * 1.75 * s.drain * s.m.sy * idle(t, p.ph), e = Math.sin(Math.min(1, s.drain * 1.3) * Math.PI) ** .5; g.save(); g.translate(s.x, yl); g.scale(1, .16); const q = g.createRadialGradient(0, 0, 0, 0, 0, HH * .42); q.addColorStop(0, hsl([40, 95, 86], .8 * e)); q.addColorStop(.4, hsl(F.light, .4 * e)); q.addColorStop(1, hsl(F.light, 0)); g.fillStyle = q; g.fillRect(-HH, -HH, HH * 2, HH * 2); g.restore(); }
    if (hero) san(F, s.x, p.y, HH, t, 15.2, 17.4, 84, 301, tb => Math.min(1, 1.75 * seg(tb, 15.2, 17.4) / 1.3));
    else { san(F, p.x, p.y, HH, t, p.off - .04, p.off + .3, i === candle ? 34 : 16, 400 + i * 7, (tb, rs) => .15 + rs * .85, 1 - .4 * f, i === candle);
      for (let j = 0; j < 3; j++) { const a = t - p.off - j * .12; if (a > 0 && a < 2.2) wisp(p.x + (j - 1) * 22, p.y - HH * (.5 + .3 * j) - 60 * a, 80 + 150 * ez(a / 1.2), 24, [F.light[0], F.light[1] * (1 - .6 * a / 2.2), 78], .5 * Math.sin(Math.min(1, a / 2.2) * Math.PI) ** .7 * (1 - .4 * f), 2.2, t, i + j * 4); }   // the colour goes up in three long threads
      if (i === candle && t > 21.75) { const a = t - 21.75; wisp(p.x + 4, p.y - HH * 1.15, 330 * ez(a / .9), 30, [215, 18, 74], .6 * (1 - .5 * lin(a, .5, 1)), 2.6, t, 2); wisp(p.x - 8, p.y - HH * 1.0, 220 * ez(a / 1.1), 22, [215, 14, 66], .35, 2, t, 7); } } }   // the candle leaves a thread of smoke
  air(t, cold, lights);
  g.restore();
  g.restore();
  lens(t, c, cold, glow);
  // the loss must feel cold: the whole frame gives up some of its saturation and takes a grey-blue cast
  if (cold > .01) { g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = .3 * cold; g.fillStyle = 'hsl(0,0%,50%)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .22 * cold; g.fillStyle = 'hsl(214,55%,46%)'; g.fillRect(0, 0, W, H); g.restore(); }
}
