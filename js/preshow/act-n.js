// 氣色 pre-show · eighth cut (27 Nov 13:39, Hayeon): the opening is a person who has an aura and loses it; the pairs are played by the
// figures of light alone, with no comic lettering ("픽사 단편이라고 생각하고"); the moves are more than the jelly jump — morphs, dashes,
// leans, an orbit ("모핑, 슉슉, 쫀득하게"); the end pulls back until the pairs are a web of auras that change one another.
// intro(t): 0 – 23 · outro(t): 51 – DUR. Act B (the Aurascope, 23 – 51) is unchanged in between. Pure functions of t.
import { W, H, g, TAU, PAPER, NIGHT, cl, ez, seg, lin, back, spring, elastic, hsl, FIG, SPR, TREE, SUN, CANDLE, MOUNT, ROCK, JEWEL, SEA, disc, ring, ripples, mote, sprite, say, look, streaks } from './core.js';
import { rng } from '../aura-art.js';
const MONO = '"IBM Plex Mono", ui-monospace, monospace', SERIF = '"Instrument Serif", "Qi Title", Georgia, serif';
const mix = (a, b, k) => [a[0] + (((b[0] - a[0] + 540) % 360) - 180) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const P0 = k => FIG[k].pool[0], P1 = k => FIG[k].pool[1];
const decay = (t, t0, f = 14, d = 3.2) => t < t0 ? 0 : Math.exp(-(t - t0) * d) * Math.cos((t - t0) * f);   // a struck spring

// ── a person: a soft silhouette that can walk, slump, lift its head, raise a hand ──
function human(x, fy, h, o = {}) { const d = o.dir ?? 1, sl = o.sl || 0, st = o.st ?? 0, ph = o.ph || 0, col = o.col || 'hsl(226,24%,13%)', wv = o.wave || 0;
  const hipY = -h * (.485 - .025 * sl) - Math.abs(Math.sin(ph)) * h * .014 * st, lean = .05 * st + sl * .24, R = (a, l) => [Math.sin(a) * l, -Math.cos(a) * l];
  const hip = [0, hipY], s0 = R(lean, h * .31), sh = [hip[0] + s0[0], hip[1] + s0[1]], n0 = R(lean + sl * .3, h * .05), nk = [sh[0] + n0[0], sh[1] + n0[1]], h0 = R(lean + sl * .75 - (o.up || 0) * .5, h * .078), hd = [nk[0] + h0[0], nk[1] + h0[1]];
  const leg = s => { const a = Math.sin(ph) * s * .52 * st, bend = .55 * st * Math.max(0, Math.cos(ph) * s) + sl * .1, kn = [hip[0] + Math.sin(a) * h * .245, hip[1] + Math.cos(a) * h * .245], ft = [kn[0] + Math.sin(a - bend) * h * .245, kn[1] + Math.cos(a - bend) * h * .245]; return [hip, kn, ft, [ft[0] + h * .05, ft[1] + h * .004]]; };
  const arm = (s, up) => { let b = -Math.sin(ph) * s * .5 * st + sl * .16; b = b + (-2.5 + .25 * Math.sin(o.t * 9) - b) * up; const el = [sh[0] + Math.sin(b) * h * .165, sh[1] + Math.cos(b) * h * .165], b2 = b + .3 * st + .2 * (1 - up) * 0 - up * .5; return [sh, el, [el[0] + Math.sin(b2) * h * .155, el[1] + Math.cos(b2) * h * .155]]; };
  const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  g.save(); g.globalAlpha *= o.a ?? 1; g.translate(x, fy); g.scale(d, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.rim && o.rimA > .01) { g.shadowColor = hsl(o.rim, cl(o.rimA)); g.shadowBlur = h * .13; }
  const back2 = o.col2 || col;
  line(arm(-1, 0), h * .058, back2); line(leg(-1), h * .088, back2);
  line([hip, sh], h * .17, col); line([[hip[0], hip[1] + h * .02], [hip[0] + s0[0] * .25, hip[1] + s0[1] * .25]], h * .135, col);
  line([sh, nk], h * .06, col); g.fillStyle = col; g.beginPath(); g.arc(hd[0], hd[1], h * .078, 0, TAU); g.fill();
  line(leg(1), h * .092, col); line(arm(1, wv), h * .06, col);
  g.restore(); const cx = x + d * (hip[0] + s0[0] * .62), cy = fy + hip[1] + s0[1] * .62; return { cx, cy, hx: x + d * hd[0], hy: fy + hd[1] }; }
// ── an aura: slow lobes of colour around a body, vapour rising from it (氣 as breath and steam) ──
function aura(x, y, R, c0, c1, k, t, sd = 0) { if (k <= .01) return; g.save(); g.globalCompositeOperation = 'lighter';
  let q = g.createRadialGradient(x, y, 0, x, y, R * 1.7); q.addColorStop(0, hsl(c0, .34 * k)); q.addColorStop(.45, hsl(c1, .16 * k)); q.addColorStop(1, hsl(c1, 0)); g.fillStyle = q; g.fillRect(x - R * 1.7, y - R * 1.7, R * 3.4, R * 3.4);
  for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + t * .4 * (i % 2 ? 1 : -1) + sd, rr = R * (.5 + .12 * Math.sin(t * 1.3 + i * 2 + sd)) * (.55 + .45 * k), px = x + Math.cos(an) * R * .3, py = y + Math.sin(an) * R * .46 - R * .08, c = i % 2 ? c0 : c1;
    q = g.createRadialGradient(px, py, 0, px, py, rr); q.addColorStop(0, hsl([c[0], c[1], Math.min(88, c[2] + 14)], .3 * k)); q.addColorStop(.55, hsl(c, .14 * k)); q.addColorStop(1, hsl(c, 0)); g.fillStyle = q; g.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 16; i++) { const u = (t * .2 + i / 16 + sd * .137) % 1, px = x + Math.sin(i * 2.4 + sd + u * 3.2) * R * .5 * (.35 + u), py = y + R * .35 - u * R * 1.7; mote(i % 3 ? c0 : c1, px, py, 2.5 + 4 * (1 - u), k * Math.sin(u * Math.PI) * .75); }
  g.restore(); }
const label = (txt, x, y, a, o = {}) => { if (a <= .01) return; g.save(); g.globalAlpha *= cl(a); g.font = `500 ${o.size || 22}px ${MONO}`; g.letterSpacing = (o.sp ?? 6) + 'px'; g.textAlign = o.align || 'left'; g.fillStyle = o.col || PAPER; g.shadowColor = 'rgba(2,3,6,.9)'; g.shadowBlur = 14; g.fillText(txt, x, y); g.restore(); };

// ── 0 – 23 · someone is born with an aura, walks out into the world with it, and loses it along the way ──
const VKEY = [[6.0, 0], [7.0, 150], [11.0, 150], [14.0, 78], [16.4, 56], [17.4, 0]];
const scroll = t => { let s = 0; for (let i = 1; i < VKEY.length; i++) { const [a, va] = VKEY[i - 1], [b, vb] = VKEY[i]; if (t <= a) break; const e = Math.min(t, b), ve = va + (vb - va) * (e - a) / (b - a); s += (va + ve) / 2 * (e - a); } return s; };
const FY = 842, HERO = TREE;
// the others: [element figure, world x at t = 6, speed (px/s, + = the hero's way), depth 0 near … 1 far, height, when their colour goes]
const OTH = [[SUN, 380, 205, 0, 300, 12.0], [SEA, 2500, -70, 0, 285, 12.9], [MOUNT, 1500, 120, .55, 300, 11.6], [JEWEL, 3300, -95, .5, 290, 13.4], [CANDLE, 900, 175, .8, 300, 12.5], [ROCK, 2100, 60, .85, 300, 11.9], [SEA, 4300, -60, .3, 290, 14.2], [SUN, 5200, -40, .7, 300, 13.0]];
export function intro(t) {
  const s = scroll(t), lost = seg(t, 11.2, 16.2), born = t < 2.6 ? 0 : back((t - 2.6) / 1.1), lift = seg(t, 19.6, 21.2);
  const z = t < 4.9 ? 1.75 - .1 * seg(t, 0, 4.9) : t < 16.6 ? 1.65 - .65 * ez((t - 4.9) / 1.5) : 1 + .32 * seg(t, 16.6, 19.5), camX = 960 + 60 * seg(t, 16.6, 19.5), camY = t < 4.9 ? 560 : 560 - 20 * seg(t, 4.9, 6.4) + 40 * seg(t, 16.6, 19.5);
  // the far wall of lights: windows and lamps in every colour, which go the way the auras go
  g.save(); look({ x: camX, y: camY, z }); const r = rng(77); const cool = seg(t, 11, 16.5);
  { const q = g.createLinearGradient(0, FY - 40, 0, FY + 260); q.addColorStop(0, `rgba(${Math.round(30 - 14 * cool)},${Math.round(26 - 6 * cool)},${Math.round(34)},${.0})`); q.addColorStop(.12, `rgba(${Math.round(34 - 16 * cool)},${Math.round(28 - 8 * cool)},36,.9)`); q.addColorStop(1, 'rgba(6,7,12,0)'); g.fillStyle = q; g.fillRect(-600, FY - 40, 3200, 320); }
  const open = seg(t, 4.6, 7.2);
  for (let i = 0; i < 46; i++) { const dp = .25 + r() * .5, x0 = r() * 6400, y = 250 + r() * 430, rad = 14 + r() * 46, k = FIG[Math.floor(r() * 10)].pool[0], tw = .6 + .4 * Math.sin(t * (.6 + r()) + i), x = ((x0 - s * dp * .5) % 3200 + 3200) % 3200 - 640; if (open <= 0) continue;
    const c = mix(k, [224, 12, 40], cool * .92); g.globalAlpha = open * tw * (.2 - .08 * cool) * (1 - dp * .5); const q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, hsl(c, 1)); q.addColorStop(.6, hsl(c, .5)); q.addColorStop(1, hsl(c, 0)); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  g.globalAlpha = 1;
  // people, far to near; the hero is drawn in their place in the depth order
  const hx = 960, hsl0 = P0(HERO), hsl1 = P1(HERO);
  const hero = () => { const walk = cl((t - 6) / .8) * (1 - seg(t, 16.6, 17.5)), st = walk * (1 - .45 * lost), sl = -.12 * born * (1 - lost) + lost * .95 - lift * .5, ph = s / 92 * Math.PI + (t > 19.9 ? seg(t, 19.9, 21.6) * Math.PI : 0), k = born * (1 - lost), hb = Math.max(0, Math.sin((t % 1.1) / 1.1 * TAU * 2)) * (t % 1.1 < .55 ? 1 : 0);
    disc(hx, FY + 6, 330 * k, hsl0, hsl1, .75 * k); ripples(hx, FY + 6, 60, 420, [hsl0[0], 70, 88], .4 * k, t, 0);
    // what is leaving streams away behind them
    if (t > 11 && t < 18.5) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 54; i++) { const b = 11.1 + i * .1, age = t - b; if (age <= 0 || age > 2.6) continue; const u = age / 2.6, px = hx - 30 - age * (130 + (i % 5) * 26) + Math.sin(i * 1.7 + age * 2) * 30, py = FY - 190 - (i % 7) * 26 - age * (26 + (i % 4) * 16); mote(i % 3 ? hsl0 : hsl1, px, py, (5 + (i % 4) * 3) * (1 - u * .5), Math.sin(u * Math.PI) * .7 * (1 - lin(b, 15.5, 16.4))); } g.restore(); }
    aura(hx, FY - 185, 250 * (.35 + .65 * k), hsl0, hsl1, k, t, 1);
    const col = hsl(mix([150, 30, 15], [226, 22, 15], lost)), b = human(hx, FY, 330, { ph, st, sl, t, up: lift, col, col2: hsl(mix([150, 30, 11], [226, 22, 11], lost)), rim: mix(hsl0, [224, 20, 60], lost), rimA: .25 + .65 * k, wave: Math.sin(lin(t, 8.3, 9.7) * Math.PI) * (t > 8.3 && t < 9.7 ? 1 : 0) });
    // the light in the chest: a heartbeat before the aura opens, an ember after it has gone
    const em = t < 2.6 ? .5 + .5 * hb : k > .02 ? .9 * k + .1 : .22 + .3 * hb * (.6 + .4 * lift); mote(k > .3 ? [hsl0[0], 80, 78] : [36, 90, 72], b.cx, b.cy, (t < 2.6 ? 5 + 5 * hb : 5 + 9 * k + 3 * hb * (1 - k)), em); return b; };
  const list = OTH.map((o, i) => ({ o, i, dp: o[3] })).sort((a, b) => b.dp - a.dp); let hb = null, heroDrawn = false;
  for (const { o, i, dp } of list) { if (!heroDrawn && dp < .02) { hb = hero(); heroDrawn = true; }
    const [k, x6, v, , hh, tl] = o, sc = 1 - dp * .5, x = 960 + (x6 + v * (t - 6) - 960 - s) * (1 - dp * .25), y = FY - dp * 130, h = hh * sc, lo = seg(t, tl, tl + 3.2), a = open * (1 - dp * .35); if (x < -500 || x > 2420 || a <= 0) continue;
    const st = 1 - .5 * lo, ph = (x6 + v * (t - 6)) / (92 * sc) * Math.PI * Math.sign(v) * .33 * (1 + Math.abs(v) / 200) + i, kk = 1 - lo;
    g.save(); g.globalAlpha = a; disc(x, y + 5, h * 1.0 * kk, P0(k), P1(k), .7 * kk); aura(x, y - h * .56, h * .76 * (.35 + .65 * kk), P0(k), P1(k), kk * (1 - dp * .3), t, i * 3 + 2);
    human(x, y, h, { dir: Math.sign(v), ph, st, sl: lo * .85 - .1 * kk, t, col: hsl(mix([P0(k)[0], 26, 14], [226, 22, 14 + dp * 5], lo)), rim: mix(P0(k), [224, 20, 60], lo), rimA: .2 + .6 * kk, wave: i === 0 ? Math.sin(lin(t, 8.0, 9.3) * Math.PI) * (t > 8 && t < 9.3 ? 1 : 0) : 0 }); g.restore(); }
  if (!heroDrawn) hb = hero();
  // when the fire-coloured one passes, the two auras touch for a moment
  { const o = OTH[0], x = 960 + (o[1] + o[2] * (t - 6) - 960 - s), d = Math.abs(x - hx), kk = cl(1 - d / 300) * (1 - lost) * open; if (kk > .01) { g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 7; j++) { const u = j / 6; mote(mix(P0(HERO), P0(SUN), u), hx + (x - hx) * u, FY - 200 - Math.sin(u * Math.PI) * 60 - 10 * Math.sin(t * 5 + j), 9 + 6 * Math.sin(u * Math.PI), kk * .7); } g.restore(); } }
  // those who have already lost theirs: grey walkers, near and far
  const gone = seg(t, 12.4, 15.5);
  if (gone > 0) for (let i = 0; i < 12; i++) { const dp = (i * .37) % 1, dir = i % 2 ? 1 : -1, v = dir * (48 + (i % 4) * 16), x0 = 300 + i * 520, sc = 1 - dp * .5, x = ((x0 + v * (t - 12) - s * (1 - dp * .25)) % 3600 + 3600) % 3600 - 800, y = FY - dp * 130 + (dp < .1 ? 26 : 0); if (Math.abs(x - hx) < 120 && dp < .2) continue;
    human(x, y, (285 + (i % 3) * 14) * sc, { dir, ph: (x0 + v * (t - 12)) / 60 * dir + i, st: .5, sl: .8, t, col: `hsl(226,20%,${11 + dp * 7}%)`, a: gone * (.9 - dp * .35) }); }
  // near the end something stands lit, far ahead (the edge of a glass); the head comes up
  { const a = seg(t, 19.2, 20.6); if (a > 0) { const x = 1650, q = g.createLinearGradient(x - 120, 0, x + 120, 0); q.addColorStop(0, 'rgba(244,239,230,0)'); q.addColorStop(.5, `rgba(244,239,230,${.16 * a})`); q.addColorStop(1, 'rgba(244,239,230,0)'); g.fillStyle = q; g.fillRect(x - 120, 300, 240, FY - 300); g.fillStyle = `rgba(244,239,230,${.85 * a})`; g.fillRect(x - 1.5, 360, 3, FY - 372); mote([44, 60, 80], x, 360, 8, a * .8); } }
  // AURA: the word, pointed at the colour
  { const a = seg(t, 6.2, 6.7) * (1 - seg(t, 9.6, 10)); if (a > 0) { g.save(); g.globalAlpha = a; g.strokeStyle = PAPER; g.lineWidth = 1.5; const k = seg(t, 6.2, 6.8); g.beginPath(); g.moveTo(hx - 150, FY - 330); g.lineTo(hx - 150 - 150 * k, FY - 400 * (.83 + .17 * k)); g.lineTo(hx - 150 - 150 * k - 70 * k, FY - 400 * (.83 + .17 * k)); g.stroke(); g.restore(); label('AURA', hx - 384, FY - 392, a * seg(t, 6.6, 6.9), { align: 'right', size: 40, sp: 12 }); label('the colour you are born with', hx - 384, FY - 352, a * seg(t, 6.8, 7.1), { align: 'right', size: 21, sp: 3, col: 'rgba(244,239,230,.7)' }); } }
  g.restore();
  // the frame cools as the colour goes
  if (cool > 0) { g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = cool * .5; g.fillStyle = '#777'; g.fillRect(0, 0, W, H); g.restore(); }
  say(['Everybody is born', 'with an aura.'], t, .5, 4.3, 470, 78, { cx: 400 }); say(['A colour of your own,', 'set on the day you were born.'], t, 4.9, 9.6, 960, 60);
  say(['Somewhere along the way,', 'we forget it is there.'], t, 10.6, 15.6, 150, 62); say(['氣色 The Colour of Qi', 'is an installation that lets you see it again.'], t, 16.6, 22.2, 950, 58);
  if (t < .6) { g.fillStyle = `rgba(0,0,0,${1 - t / .6})`; g.fillRect(0, 0, W, H); }
  if (t > 22.72) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } }

// ── 51 – 84 · what auras do to one another, then all of them ──
const L0 = 790, R0 = 1130, SY = 760, AH = 215;
function av(k, x, y, h, o = {}) { const a = o.a ?? 1; if (a <= .01) return; const sy = (o.sy ?? 1) * (1 + .028 * Math.sin((o.t || 0) * 3.1 + (o.ph || 0))), sx = (o.sx ?? 1 / Math.sqrt(sy)) * (o.flip ?? 1), pa = (o.poolA ?? 1) * a;
  disc(x, y, h * .78 * (o.pool ?? 1), P0(k), P1(k), .9 * pa); if (!o.plain) ripples(x, y, h * .2, h * 1.15, [P0(k)[0], 70, 88], .5 * pa, o.t || 0, o.ph || 0); sprite(SPR[k], x, y - (o.lift || 0), h, a, o.rot || 0, sx, sy); }
// one figure becomes another: it sinks into a bead of light, the colour turns, and the new one springs out of it
function morph(a, b, u, x, y, h, o = {}) { if (u <= 0) return av(a, x, y, h, o); if (u >= 1) return av(b, x, y, h, o); const p = u < .5 ? u / .5 : (u - .5) / .5, c = mix(P0(a), P0(b), ez(u));
  if (u < .5) av(a, x, y, h, { ...o, sy: (o.sy ?? 1) * (1 - .62 * ez(p)), a: 1 - cl((u - .36) / .14) }); else av(b, x, y, h, { ...o, sy: (o.sy ?? 1) * (.38 + .62 * elastic(p)), a: cl((u - .5) / .12) });
  const k = Math.sin(u * Math.PI); g.save(); g.globalCompositeOperation = 'lighter'; mote(c, x, y - h * .32, h * .2 * k, k * .95); ring(x, y, h * (.3 + 1.1 * u), [c[0], 70, 86], (1 - u) * .7, 3);
  const r = rng(Math.round(x) + a * 7 + b); for (let i = 0; i < 12; i++) { const an = r() * TAU, d = h * (.2 + r() * .7) * ez(u); mote(c, x + Math.cos(an) * d, y - h * .35 + Math.sin(an) * d * .7, 3 + r() * 5, k * .8); } g.restore(); }
// a quick move with a smear: the figure stretches along the way and leaves two ghosts behind
function dash(k, x0, x1, u, y, h, o = {}) { const e = ez(u), x = x0 + (x1 - x0) * e, v = Math.sin(cl(u) * Math.PI); for (let j = 3; j >= 1; j--) av(k, x - (x1 - x0) * .09 * j * v, y, h, { ...o, a: .22 * v / j * 2, sy: 1 - .3 * v, plain: true, poolA: 0 }); av(k, x, y, h, { ...o, sy: 1 - .34 * v, rot: (o.rot || 0) + Math.sign(x1 - x0) * .16 * v }); return x; }
const thread = (x0, y0, x1, y1, c0, c1, a, t, sag = -40, n = 3, sp = 1.1) => { if (a <= .01) return; g.save(); g.globalCompositeOperation = 'lighter'; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag, q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, hsl(c0, .75 * a)); q.addColorStop(1, hsl(c1, .75 * a)); g.strokeStyle = q; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
  for (let i = 0; i < n; i++) { const u = (t * sp / n + i / n) % 1, v = i % 2 ? 1 - u : u, bx = (1 - v) * (1 - v) * x0 + 2 * (1 - v) * v * mx + v * v * x1, by = (1 - v) * (1 - v) * y0 + 2 * (1 - v) * v * my + v * v * y1; mote(mix(c0, c1, v), bx, by, 5, a * Math.sin(u * Math.PI)); } g.restore(); };
// the web: everyone, placed once
const NODES = (() => { const r = rng(2026), ns = [{ x: -85, y: 0, k: CANDLE }, { x: 85, y: 0, k: CANDLE }]; for (let R = 360; R < 5600; R += 330 + R * .02) { const n = Math.floor(TAU * R / (400 + R * .03)), o = r() * TAU; for (let i = 0; i < n; i++) { const an = o + i / n * TAU + (r() - .5) * .3, rr = R + (r() - .5) * 240; if (r() < (rr - 3000) / 2800) continue; ns.push({ x: Math.cos(an) * rr, y: Math.sin(an) * rr, k: Math.floor(r() * 10) }); } }
  ns.forEach((n, i) => { n.i = i; n.d = Math.hypot(n.x, n.y); n.ph = r() * TAU; n.per = 2.2 + r() * 1.6; n.act = Math.floor(r() * 4); n.to = []; });
  // each one is tied to its nearest two (a coarse grid keeps the search short)
  const G = 700, grid = new Map(), key = (a, b) => a + ',' + b; ns.forEach(n => { const k = key(Math.floor(n.x / G), Math.floor(n.y / G)); (grid.get(k) || grid.set(k, []).get(k)).push(n); });
  ns.forEach(n => { const c = []; const gx = Math.floor(n.x / G), gy = Math.floor(n.y / G); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of grid.get(key(gx + a, gy + b)) || []) if (m !== n) c.push([Math.hypot(m.x - n.x, m.y - n.y), m]); c.sort((p, q) => p[0] - q[0]); n.to = c.slice(0, 2).map(p => p[1]); if (n.to[0]) n.from = n.to[0]; });
  return ns; })();
// (27 Nov 13:46, Hayeon: "아우라나 스포트라이트를 더 넓게 풀어서 — 주변 애들이랑 서로 섞이고 영향 주게") each one's aura is a wide soft field, painted once per figure and laid down in light so neighbours' colours run together
const HALO = FIG.map((F, k) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), q = x.createRadialGradient(128, 128, 0, 128, 128, 128), a = P0(k), b = P1(k); q.addColorStop(0, hsl([a[0], a[1], Math.min(90, a[2] + 12)], .5)); q.addColorStop(.28, hsl(a, .3)); q.addColorStop(.62, hsl(b, .12)); q.addColorStop(1, hsl(b, 0)); x.fillStyle = q; x.fillRect(0, 0, 256, 256); return c; });
const ORDER = [...NODES].sort((a, b) => a.y - b.y), DMAX = 5600;
export const DUR2 = 86;
export function outro(t, prev) { const T = t - 51;
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);
  // the camera: level with the pair, in close to listen, then back and back until everyone is in the frame
  const zin = seg(t, 61.6, 64.2), zo = seg(t, 66.2, 76.5), z = (1.7 + .3 * zin) * Math.exp(-2.42 * zo) * (1 - .06 * seg(t, 76.5, 86)), cy = SY - 150 - 10 * zin + 150 * zo, c = { x: 960, y: cy, z };
  const P = n => ({ x: 960 + n.x, y: SY + n.y * .5 });
  // the floor: a pool of dusk that widens as the camera rises
  { const q = g.createRadialGradient(W / 2, H * .66, 0, W / 2, H * .66, W * .75); q.addColorStop(0, `rgba(40,34,70,${.5 - .2 * zo})`); q.addColorStop(.6, 'rgba(14,14,34,.3)'); q.addColorStop(1, 'rgba(4,5,8,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  { const r = rng(5); for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, tw = .5 + .5 * Math.sin(t * (.5 + r()) + i * 3); mote([220 + r() * 40, 30, 80], x, y, 1 + r() * 2.2, .25 * tw); } }
  g.save(); look(c);
  const web = seg(t, 65.6, 67), far = z < .5;
  // threads on the floor, under everyone
  const webLines = (A) => { g.save(); g.globalCompositeOperation = 'lighter'; const hw = W / 2 / z + 300, hh = H / 2 / z + 300;
    for (const n of NODES) { const ta = 66 + n.d / DMAX * 9.2, a = seg(t, ta, ta + .7); if (a <= 0) continue; const p = P(n); if (Math.abs(p.x - c.x) > hw || Math.abs(p.y - c.y) > hh) continue;
      for (const m of n.to) { if (m.i > n.i && m.to.includes(n)) continue; const q = P(m), c0 = P0(n.k), c1 = P0(m.k), u = ((t / n.per) + n.ph) % 1; g.strokeStyle = hsl(mix(c0, c1, .5), (far ? .6 : .34) * a * A); g.lineWidth = Math.max(1.6, 1.3 / z); g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 - 26, q.x, q.y); g.stroke();
        const bx = p.x + (q.x - p.x) * u, by = p.y + (q.y - p.y) * u - 26 * Math.sin(u * Math.PI) * .5; mote(mix(c0, c1, u), bx, by, Math.max(4, 2.6 / z), a * A * Math.sin(u * Math.PI) * .95); } } g.restore(); }; if (web > 0) webLines(1);
  // the wide auras: every field overlaps its neighbours'; when something arrives down a thread, the sender's colour washes over the receiver
  if (web > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const hw = W / 2 / z + 700, hh = H / 2 / z + 500;
    for (const n of NODES) { const ta = n.i < 2 ? 66 : 66 + n.d / DMAX * 9.2, a = seg(t, ta, ta + 1.2); if (a <= 0) continue; const p = P(n); if (Math.abs(p.x - c.x) > hw || Math.abs(p.y - c.y) > hh) continue;
      const u = ((t / n.per) + n.ph) % 1, bump = Math.exp(-u * 3.2), R = 470 * (1 + .14 * Math.sin(t * .9 + n.ph * 5) + .22 * bump); g.globalAlpha = a * (.4 + .14 * Math.sin(t * .7 + n.ph * 3)); g.drawImage(HALO[n.k], p.x - R, p.y - 60 - R * .62, R * 2, R * 1.24);
      if (n.from && bump > .06) { const R2 = R * (.5 + .7 * (1 - bump)); g.globalAlpha = a * bump * .8; g.drawImage(HALO[n.from.k], p.x - R2, p.y - 60 - R2 * .62, R2 * 2, R2 * 1.24); } } g.restore(); }
  // the two at the centre: three meetings, played by the figures alone
  const pair = () => {
    if (T < 3.6) {   // metal meets wood: a quick blade of light, a flinch, leaves shaken loose
      const hit = 2.02, rec = decay(T, hit, 13, 2.6), shiver = T > hit ? Math.sin((T - hit) * 62) * 9 * Math.exp(-(T - hit) * 5) : 0;
      av(TREE, L0 + shiver - 26 * cl((T - hit) * 8) * Math.exp(-(T - hit) * 1.4), SY, AH, { t, rot: -.3 * rec + .1 * seg(T, 2.7, 3.0) * (1 - seg(T, 3.3, 3.6)), sy: 1 + .1 * rec });
      if (T < 1.35) morph(SEA, JEWEL, lin(T, .45, 1.3), R0, SY, AH * .95, { t, ph: 2 });
      else if (T < 1.8) { const k = ez((T - 1.35) / .45); av(JEWEL, R0 + 46 * k, SY, AH * .95, { t, ph: 2, rot: .22 * k, sy: 1 - .22 * k }); }
      else if (T < hit) dash(JEWEL, R0 + 46, L0 + 150, (T - 1.8) / (hit - 1.8), SY, AH * .95, { t, ph: 2 });
      else { const k = cl((T - hit) / .7), x = L0 + 150 + (R0 - 30 - L0 - 150) * back(k), tease = seg(T, 2.8, 3.0) * (1 - seg(T, 3.4, 3.6)); av(JEWEL, x, SY, AH * .95, { t, ph: 2, lift: Math.sin(k * Math.PI) * 70, rot: (1 - k) * 1.2 * Math.sin(k * 9) * .5 + tease * .2 * Math.sin((T - 2.8) * 16), sy: 1 + .12 * decay(T, hit + .7, 15, 4) }); }
      if (T > hit && T < hit + 1.3) { const k = (T - hit) / 1.3, r = rng(41); g.save(); g.globalCompositeOperation = 'lighter'; mote([50, 20, 96], L0 + 96, SY - 150, 60 * (1 - k * 3), 1 - k * 3); ring(L0 + 96, SY, 60 + 420 * ez(k * 1.4), [46, 30, 92], (1 - k) * .7, 3);
        for (let i = 0; i < 22; i++) { const an = -Math.PI * (.15 + r() * .7), d = (120 + r() * 320) * (1 - Math.pow(1 - k, 2.4)), leaf = i % 2; mote(leaf ? P0(TREE) : [48, 30, 94], L0 + (leaf ? 0 : 96) + Math.cos(an) * d * (leaf ? -1 : 1) * (leaf ? .7 : 1), SY - 170 + Math.sin(an) * d * .6 + (leaf ? 260 : 120) * k * k, 3 + r() * 6, (1 - k) * 1.1); } g.restore(); }
    } else if (T < 7.2) {   // earth and water: the water rushes, the mountain leans in and holds it, and they rock together
      const m0 = lin(T, 3.6, 4.4), m1 = lin(T, 3.75, 4.55), fl = seg(T, 4.9, 5.55), held = seg(T, 5.5, 5.9), rock = held * Math.sin((T - 5.9) * 3.4) * .07 * (T > 5.9 ? 1 : 0), sx = R0 - 30 + (L0 + 176 - R0 + 30) * fl;
      morph(TREE, MOUNT, m0, L0, SY, AH * 1.05, { t, rot: .1 * held + rock - .06 * decay(T, 5.55, 12, 3), sy: 1 + .07 * held + .05 * decay(T, 5.55, 14, 3) });
      const wav = Math.sin(fl * Math.PI); morph(JEWEL, SEA, m1, sx, SY, AH * .93, { t, ph: 2, sy: 1 - .3 * wav - .1 * decay(T, 5.55, 13, 3), lift: wav * 16 * Math.abs(Math.sin(fl * 9)), rot: -.2 * wav - .1 * held + rock });
      if (fl > 0 && fl < 1) for (let j = 1; j <= 3; j++) av(SEA, sx + 60 * j * wav, SY, AH * .93, { t, a: .16 * wav / j * 2, sy: .72, plain: true, poolA: 0 });
      if (held > 0) { g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 3; j++) { const u = (T * .5 + j / 3) % 1; g.save(); g.translate((L0 + sx) / 2, SY + 4); g.scale(1, .34); g.strokeStyle = hsl(mix(P0(SEA), P0(MOUNT), u), held * Math.sin(u * Math.PI) * .6); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 150 + 190 * u, 0, TAU); g.stroke(); g.restore(); } thread(L0 + 30, SY - 130, sx - 20, SY - 120, P0(MOUNT), P0(SEA), held * .8, t, -26, 3, 1.3); g.restore(); }
    } else {   // two of the same fire: they find they move alike, circle each other, and lean in
      const m0 = lin(T, 7.2, 8.0), m1 = lin(T, 7.3, 8.1), sl = seg(T, 7.3, 8.3), near = seg(t, 61.6, 63.8), th = TAU * ez(lin(T, 9.0, 10.5)), rad = (170 - 40 * near) * (1 + .15 * Math.sin(lin(T, 9.0, 10.5) * Math.PI)), tilt = seg(T, 8.2, 8.5) * (1 - seg(T, 8.9, 9.1)) * .2 * Math.sin((T - 8.2) * 9), up = 1 + .16 * decay(T, 10.55, 13, 3.4);
      const a = { x: 960 - Math.cos(th) * rad, dz: -Math.sin(th) }, b = { x: 960 + Math.cos(th) * rad, dz: Math.sin(th) }, lx = L0 + (a.x - L0) * sl, rx = (L0 + 176) + (b.x - L0 - 176) * sl, lean = near * .15 + near * .03 * Math.sin(t * 2.2);
      const dl = () => morph(MOUNT, CANDLE, m0, lx, SY + a.dz * 26, AH * (1 + a.dz * .07), { t, rot: tilt + lean + .12 * Math.sin(th), sy: up }), dr = () => morph(SEA, CANDLE, m1, rx, SY + b.dz * 26, AH * (1 + b.dz * .07), { t, ph: 2, rot: tilt - lean + .12 * Math.sin(th), sy: up, flip: -1 });
      if (a.dz < b.dz) { dl(); dr(); } else { dr(); dl(); }
      if (T > 10.55 && T < 11.6) { const k = (T - 10.55) / 1.05, r = rng(8); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const x = (i % 2 ? lx : rx) + (r() - .5) * 90; mote(P0(CANDLE), x, SY - 240 - (80 + r() * 200) * k, 3 + r() * 5, (1 - k) * .9); } g.restore(); }
      // listening: a thread between the two hearts, and what each one gives off, in rings
      const hear = seg(t, 62.2, 63.4) * (1 - seg(t, 67.5, 69)); if (hear > 0) { thread(lx + 34, SY - 128, rx - 34, SY - 128, P0(CANDLE), P1(CANDLE), hear, t, -34, 4, 1.5); g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, d] of [[lx, 1], [rx, -1]]) for (let j = 0; j < 3; j++) { const u = (t * .55 + j / 3) % 1; g.strokeStyle = hsl([P0(CANDLE)[0], 70, 84], hear * Math.sin(u * Math.PI) * .5); g.lineWidth = 2.2; g.beginPath(); g.arc(x, SY - 128, 30 + 120 * u, d > 0 ? -.7 : Math.PI - .7, d > 0 ? .7 : Math.PI + .7); g.stroke(); } g.restore(); }
    } };
  // everyone else, far to near, the pair in its place among them
  let done = false; const hw = W / 2 / z + 260, hh = H / 2 / z + 320, small = AH * .8 * z < 30;
  for (const n of ORDER) { if (n.i < 2) { if (!done) { pair(); done = true; } continue; } if (web <= 0) continue; const ta = 66 + n.d / DMAX * 9.2, k = t < ta ? 0 : spring((t - ta) / .6); if (k <= .01) continue; const p = P(n); if (Math.abs(p.x - c.x) > hw || Math.abs(p.y - c.y) > hh) continue;
    // each is touched in turn by what comes down its thread, and answers in its own way
    const u = ((t / n.per) + n.ph) % 1, bump = Math.exp(-u * 5), tt = t + n.ph * 3; let rot = 0, sy = 1 + .1 * bump * Math.sin(u * 30), lift = 0;
    if (n.act === 0) rot = .1 * Math.sin(tt * 1.6); else if (n.act === 1) lift = 14 * Math.abs(Math.sin(tt * 1.3)); else if (n.act === 2) sy *= 1 + .06 * Math.sin(tt * 2.4); else rot = .22 * bump * Math.sin(u * 24);
    if (small) { g.save(); g.globalCompositeOperation = 'lighter'; disc(p.x, p.y, AH * .62, P0(n.k), P1(n.k), .8 * Math.min(1, k)); g.restore(); sprite(SPR[n.k], p.x, p.y - lift, AH * .8 * Math.min(1.1, k), 1, rot, 1, sy); if (bump > .2) mote(P0(n.from ? n.from.k : n.k), p.x, p.y - AH * .45, Math.max(8, 5 / z), bump * .8); }
    else { av(n.k, p.x, p.y, AH * .8 * Math.min(1.12, k), { t: tt, ph: n.ph, rot, sy, lift, plain: z < .8 }); if (bump > .2) { g.save(); g.globalCompositeOperation = 'lighter'; mote(P0(n.from ? n.from.k : n.k), p.x, p.y - AH * .45, 16, bump * .7); g.restore(); } } }
  if (!done) pair();
  if (web > 0 && z < .9) webLines(.55 * (1 - cl((z - .5) / .4)));
  g.restore();
  // the hand-over from the room of the Aurascope: a whip to the side
  if (T < .32 && prev) { const k = ez(T / .32); g.save(); g.beginPath(); g.rect(0, 0, W * (1 - k), H); g.clip(); g.translate(-W * k * .35, 0); prev(); g.restore(); streaks(Math.sin(k * Math.PI) * .8, -1); }
  // words: only what is spoken; no labels on the meetings
  say(['Some auras clash.'], t, 51.3, 54.2, 985, 62); say(['Some hold each other.'], t, 54.8, 57.8, 985, 62); say(['Some are twins.'], t, 58.4, 61.2, 985, 62);
  say(['Come closer.'], t, 61.9, 65.7, 150, 100); say(['Look at each other’s aura, and listen.'], t, 63.3, 65.7, 222, 44);
  { const a = seg(t, 66.3, 67) * (1 - seg(t, 75.6, 76.4)); if (a > 0) { const q = g.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, `rgba(4,5,8,${.86 * a})`); q.addColorStop(1, 'rgba(4,5,8,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 330); } }
  say(['Everyone has an aura of their own.'], t, 66.5, 70, 130, 60); say(['And in a world full of them,', 'we are always changing one another.'], t, 70.5, 75.6, 120, 58);
  // the last card, over the whole web
  const E = seg(t, 76, 77.2); if (E > 0) { g.fillStyle = `rgba(4,5,8,${.62 * E})`; g.fillRect(0, 0, W, H);
    const row = (name, line, y, t0) => { const a = seg(t, t0, t0 + .5) * (1 - seg(t, 80, 80.5)); if (a <= 0) return; label(name, 922, y, a, { align: 'right', size: 40, sp: 11 }); g.save(); g.globalAlpha = a; g.fillStyle = PAPER; g.fillRect(960 - 1, y - 40, 2, 54); g.font = `italic 62px ${SERIF}`; g.textAlign = 'left'; g.shadowColor = 'rgba(2,3,6,.9)'; g.shadowBlur = 18; g.fillText(line, 992, y + 4); g.restore(); };
    row('AURASCOPE', 'see your own aura', 480, 76.5); row('AURADEX', 'collect everyone else’s', 600, 77.6);
    const a = seg(t, 80.4, 81.2); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = PAPER; g.textAlign = 'center'; g.shadowColor = 'rgba(2,3,6,.9)'; g.shadowBlur = 26; g.font = '700 150px "Qi Title", serif'; g.letterSpacing = '26px'; g.fillText('氣色', 973, 500); g.letterSpacing = '0px'; g.font = `italic 50px ${SERIF}`; g.fillText('기색 · The Colour of Qi', 960, 590); g.restore();
      label('EVERYBODY HAS THEIR OWN AURA', 960, 660, a * seg(t, 80.9, 81.5), { align: 'center', size: 24, sp: 8, col: 'rgba(244,239,230,.85)' }); label('SHIM YEON 심연  ·  10 – 18 DEC 2026  ·  CMC M3301', 960, 726, a * seg(t, 81.3, 81.9), { align: 'center', size: 22, sp: 5, col: 'rgba(244,239,230,.62)' }); } }
  if (t > 85.2) { g.fillStyle = `rgba(0,0,0,${cl((t - 85.2) / .7)})`; g.fillRect(0, 0, W, H); } }
