// CLOSER — Version NEW: each visitor's aura as an artwork of its own (Hayeon, 13 Nov: "각자 사주에 따라 개인화된 아트 … 경우의 수 다양하게,
// 아트도 디테일하게. 인간 모양일 필요 없어"). Not a person: the image their day stem is, in the season they were born in.
//
//   日干 (10)  the motif: a tree, a flowering vine, the sun, a constellation of flames, ridges of mountain, a field in rows,
//              a cluster of iron crystals, a cut jewel, the sea, rain. Yang draws it bold, yin draws it fine.
//   月支 (12)  the season the motif lives in (bare branches and snow, blossom, harvest, ice …) and the light and the ground of the sheet
//   節氣 (24)  the colours of that light (the camera's season grounds, js/camera-aura.js TERM)
//   年支        what drifts in the sky above it          日支  what circles it
//   月干        a small sign of what you show, low left    用神  a small light of what you need, high right
//   balance    the five elements as a line of colour at the foot, like a signature
// Everything is soft points and a thin ink line on the poster's paper. js/poems.js says in words what this draws.
// pairArt(): two motifs side by side, and what their day stems do: 合 a third image is born between them, 生 a stream from one to the other,
// 剋 one holds the other in its colour, 沖 they recoil and spark, 比和 they breathe as one.
import { ST, TERM } from './camera-aura.js';
import { SAJU } from './saju.js';
import { monthIndex, seasonOf, tierOf } from './poems.js';

export const PW = 1000, PH = 1414;
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const lt = (c, d) => [c[0], c[1], Math.min(95, c[2] + d)], dk = (c, d) => [c[0], c[1], Math.max(8, c[2] - d)];
function rgbOf([h, s, l]) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; }
function hslOf([r, g, b]) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [Math.round(h), Math.round(s * 100), Math.round(l * 100)]; }
// colours mix as paint does (in RGB), so orange and blue make a soft grey-brown, never a magenta
const mix = (a, b, k) => { const x = rgbOf(a), y = rgbOf(b); return hslOf([x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]); };
export const css = (c, a = 1) => hsl(c[0], c[1], c[2], a);
const SNOW = [212, 30, 95], FROST = [200, 40, 88], PAPER = [246, 244, 239], GREY = [[220, 8, 72], [220, 6, 84], [216, 10, 58]];
const MAIN_OF_EL = { wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' }, ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// the dark theme (19 Nov): a black ground, the colours at full strength (name.html / keep.html ?theme=dark, or the switch in the ··· sheet)
let DARK = false;
export const isDark = () => DARK;
export function setTheme(t) { DARK = t === 'dark'; cache.clear(); grain = null; }
function vivid(c) { if (!DARK) return c; const [h, s, l] = c; if (s < 14) return [h, s, Math.round(l * .8)]; return [h, Math.min(100, Math.round(s * 1.15 + 20)), Math.round(Math.min(80, 42 + l * .42))]; }
export function rng(seed) { let s = Math.max(1, Math.floor(Math.abs(seed)) % 2147483646); return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ───────── soft points and ink ─────────
const cache = new Map();
function sprite(c, hard) { const key = c[0] * 1e7 + c[1] * 1e4 + c[2] * 10 + Math.round(hard * 9); let s = cache.get(key); if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 48; const g = s.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24); c = vivid(c);
  gr.addColorStop(0, hsl(c[0], c[1], c[2], 1)); gr.addColorStop(clamp(hard, .02, .9), hsl(c[0], c[1], c[2], .85)); gr.addColorStop(1, hsl(c[0], c[1], c[2], 0));
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48); if (cache.size > 2500) cache.clear(); cache.set(key, s); return s; }
const q = c => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])];
function dot(g, c, x, y, r, a = 1, hard = .3) { if (a <= .006 || r <= .05) return; const k = g.globalAlpha; g.globalAlpha = k * Math.min(1, a); g.drawImage(sprite(q(c), hard), x - r, y - r, 2 * r, 2 * r); g.globalAlpha = k; }
const INK_K = .35;   // (Hayeon 14:21: more abstract) the ink is a faint pencil line under the colour, never a drawing
function ink(g, c, a, w) { g.strokeStyle = DARK ? hsl(c[0], Math.min(90, c[1] + 20), Math.min(80, c[2] + 18), a * INK_K * 1.3) : hsl(c[0], Math.min(55, c[1]), Math.max(16, c[2] - 34), a * INK_K); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; }
function seg(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function dotted(g, c, x1, y1, x2, y2, gap, r, a, hard = .35) { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / gap)); for (let i = 0; i <= n; i++) { const k = i / n; dot(g, c, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, r, a, hard); } }
function star(g, c, x, y, r, a) { if (a < .02) return; ink(g, lt(c, 40), a, Math.max(.6, r * .08)); seg(g, x - r, y, x + r, y); seg(g, x, y - r, x, y + r); dot(g, lt(c, 30), x, y, r * .5, a, .4); }
function flake(g, x, y, r, a, rot = 0) { if (a < .02) return; ink(g, [210, 30, 88], a, Math.max(.5, r * .09)); for (let k = 0; k < 6; k++) { const an = rot + k * Math.PI / 3, ex = x + Math.cos(an) * r, ey = y + Math.sin(an) * r; seg(g, x, y, ex, ey);
  const mx = x + Math.cos(an) * r * .55, my = y + Math.sin(an) * r * .55; seg(g, mx, my, mx + Math.cos(an + .7) * r * .3, my + Math.sin(an + .7) * r * .3); seg(g, mx, my, mx + Math.cos(an - .7) * r * .3, my + Math.sin(an - .7) * r * .3); } dot(g, SNOW, x, y, r * .6, a * .5, .2); }

// ───────── a person's colours ─────────
const hid = b => (SAJU.HIDDEN[b] || []).map(s => ST[s]);
export function personOf(who) {
  const stem = who && ST[who.stem] ? who.stem : null, c = who && who.chart || null;
  if (!stem) return null;
  const p = ST[stem], mi = monthIndex(c), season = seasonOf(c), tier = tierOf(stem, c), ti = c && c.term != null ? (Number.isInteger(c.term) ? c.term : c.term.i) : (mi != null ? mi * 2 + 1 : null);
  const sea = Number.isInteger(ti) && TERM[ti] ? TERM[ti] : [lt(p[1], 6), lt(p[0], 14)];
  const full = !!(c && c.year && c.year[1] && c.day && c.day[1] && c.month && c.month[1]);
  const mb = c && c.month && c.month[1] ? c.month[1] : null;
  const above = full ? hid(c.year[1]) : c && c.year && ST[c.year[0]] ? [ST[c.year[0]]] : [p];
  const around = full ? hid(c.day[1]) : [p];
  const ground = mb ? hid(mb) : [ST[(c && c.floor) || stem]];
  let bal = c && c.balance ? ELS.map(e => c.balance[e] || 0) : null;
  if (!bal) { bal = ELS.map(() => 0); for (const s of [stem, c && c.month && c.month[0], c && c.year && c.year[0]]) if (ST[s]) bal[ELS.indexOf(SAJU.stemEl(s))] += 1; if (mb) for (const h of SAJU.HIDDEN[mb]) bal[ELS.indexOf(SAJU.stemEl(h))] += .5; }
  const vv = c => [c[0], Math.min(95, c[1] + 12), c[2]];
  return { stem, el: SAJU.stemEl(stem), yang: SAJU.stemYang(stem), pal: { m: vv(p[0]), l: vv(p[1]), d: vv(p[2]) }, season, tier: tier == null ? 1 : tier, sea, above, around, ground,
    fill: fillOf(sea, p),
    show: c && c.month && ST[c.month[0]] ? c.month[0] : null, need: c && ST[c.useful] ? c.useful : null, bal, strong: !!(c && c.strong) };
}
// the whole sheet in the person's colour (Hayeon 14:22: "배경색도 싹 채워주는"): the season's light above, its ground below, their own light at the centre
// (14:25: "각자의 컬러감이 더 진하고 차이 크게 쨍하게 — 그래야 만났을 때 느낌이 확 사니까") — the field is the person's own day-stem colour,
// saturated, with only a touch of their season in it: two people side by side read as two clearly different colours.
function fillOf(sea, p) { const S2 = (c, ds, l) => [c[0], Math.min(92, c[1] + ds), l];
  if (DARK) return { top: [p[1][0], 40, 3], mid: [p[0][0], 50, 6], bot: [p[0][0], 40, 2], dark: true };   // near-black, only a breath of their colour
  return { top: mix(S2(p[1], 22, 78), S2(sea[1], 10, 80), .18), mid: S2(p[1], 26, 84), bot: mix(S2(p[0], 26, 66), S2(sea[0], 10, 70), .15) }; }
const tint = (pal, col, k) => k <= .01 || !col ? pal : { m: mix(pal.m, col, k), l: mix(pal.l, lt(col, 10), k), d: mix(pal.d, dk(col, 6), k) };

// ═════════ the ten motifs ═════════
// Each is built once (seeded) and drawn in its own unit space: centre (0, 0), about ±1 wide, +y down. draw(g, t, X, Y, S, pal)
const M = {};

M.tree = (o, r) => {   // 甲 — a great tree
  const segs = [], tips = [], leaves = [], snow = [], falling = [];
  const grow = (x, y, a, len, d) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; segs.push([x, y, x2, y2, d]);
    if (d >= (o.yang ? 6 : 7) || len < .045) { tips.push([x2, y2, d]); return; }
    const n = d < 1 ? 2 : r() < (o.yang ? .3 : .45) ? 3 : 2;
    for (let i = 0; i < n; i++) { const side = i === 2 ? (r() - .5) * .3 : (i ? 1 : -1) * (.22 + r() * .32); grow(x2, y2, a + side + (r() - .5) * .18, len * (.68 + r() * .12), d + 1); } };
  grow(0, .95, -Math.PI / 2 + (r() - .5) * .06, o.yang ? .44 : .38, 0);
  const s = o.season, nLeaf = { spring: 7, summer: 13, autumn: 8, winter: 0 }[s || 'summer'];
  for (const [x, y] of tips) for (let i = 0; i < nLeaf; i++) {
    const pick = s === 'spring' ? (r() < .45 ? lt(o.sea[0], 8) : r() < .5 ? [340, 62, 84] : lt(o.pal.l, 6)) : s === 'autumn' ? (r() < .6 ? o.sea[Math.floor(r() * 2)] : [28 + r() * 20, 80, 58]) : r() < .7 ? o.pal.m : r() < .5 ? o.pal.l : o.sea[0];
    leaves.push({ x: x + (r() - .5) * .16, y: y + (r() - .5) * .13, c: pick, rad: .012 + r() * .022, ph: r() * TAU, fall: s === 'autumn' && r() < .18 });
  }
  if (s === 'winter') { for (const [x1, y1, x2, y2, d] of segs) if (d >= 1 && r() < .7) snow.push([x1 + (x2 - x1) * r(), Math.min(y1, y2) - .006, .006 + r() * .008]);
    for (let i = 0; i < 90; i++) falling.push([r() * 2.4 - 1.2, r() * 2, .03 + r() * .05, r() * TAU, .008 + r() * .01]); }
  const sway = (y, t) => Math.sin(t * .55 + y * 1.4) * .035 * Math.pow(clamp((.95 - y) / 1.9), 1.6);
  return { draw(g, t, X, Y, S, pal) {
    dot(g, o.season === 'winter' ? FROST : lt(pal.l, 8), X, Y - .2 * S, S * 1.05, .1, .02);
    ink(g, pal.d, .22, S * .006);
    for (const [x1, y1, x2, y2, d] of segs) { const a1 = sway(y1, t), a2 = sway(y2, t), w = (o.yang ? 8 : 7) - d;
      g.lineWidth = Math.max(.5, w * S * .0035); seg(g, X + (x1 + a1) * S, Y + y1 * S, X + (x2 + a2) * S, Y + y2 * S);
      dotted(g, d < 2 ? pal.d : d < 4 ? pal.m : lt(pal.m, 6), X + (x1 + a1) * S, Y + y1 * S, X + (x2 + a2) * S, Y + y2 * S, S * .011, Math.max(.6, w * S * .0042), .75, .3); }
    for (const L of leaves) { if (L.fall) { const k = (t / (5 + L.ph) + L.ph / TAU) % 1; dot(g, L.c, X + (L.x + Math.sin(k * 7 + L.ph) * .07 + sway(L.y, t)) * S, Y + (L.y + k * 1.1) * S, L.rad * S, Math.sin(k * Math.PI) * .8, .3); continue; }
      const br = .8 + .2 * Math.sin(t * 1.2 + L.ph); dot(g, L.c, X + (L.x + sway(L.y, t)) * S, Y + L.y * S, L.rad * S * br, .72, .28); }
    for (const [x, y, rr] of snow) dot(g, SNOW, X + (x + sway(y, t)) * S, Y + y * S, rr * S, .8, .5);
    for (const [x, y0, v, ph, rr] of falling) { const y = ((y0 + t * v) % 2) - 1; flake(g, X + (x + Math.sin(t * .6 + ph) * .04) * S, Y + y * S, rr * S, .55 * Math.sin((y + 1) / 2 * Math.PI), ph + t * .2); }
  } };
};

M.vine = (o, r) => {   // 乙 — a flowering vine
  const n = o.yang ? 4 : 6, tend = [], s = o.season;
  for (let i = 0; i < n; i++) tend.push({ x0: (r() - .5) * .55, h: 1.15 + r() * .6, amp: .12 + r() * .18, f: 3 + r() * 3, ph: r() * TAU, dir: r() < .5 ? -1 : 1, sp: .3 + r() * .4 });
  const at = (T, u, t) => { const c = u > .72 ? (u - .72) / .28 : 0, a = c * TAU * .9;
    return [T.x0 + Math.sin(u * T.f + T.ph + Math.sin(t * T.sp) * .2) * T.amp * u + T.dir * (1 - Math.cos(a)) * .06 * c, .95 - u * T.h + Math.sin(a) * .06 * c]; };
  const flowers = [], leaves = [];
  for (const T of tend) { for (let u = .08; u < .95; u += .055) leaves.push({ T, u, side: r() < .5 ? -1 : 1, sz: .028 + r() * .026, c: s === 'autumn' ? o.sea[Math.floor(r() * 2)] : s === 'winter' ? dk(o.pal.d, 4) : r() < .6 ? o.pal.m : o.pal.d });
    const nf = { spring: 5, summer: 2, autumn: 1, winter: 4 }[s || 'spring'];
    for (let i = 0; i < nf; i++) flowers.push({ T, u: .25 + r() * .7, ph: r() * TAU, sz: .03 + r() * .03, c: s === 'winter' ? [350, 62, 66] : s === 'autumn' ? [36, 70, 70] : r() < .5 ? [340, 60, 82] : lt(o.sea[0], 10) }); }
  const snowfall = s === 'winter' ? Array.from({ length: 70 }, () => [r() * 2.4 - 1.2, r() * 2, .03 + r() * .04, r() * TAU]) : [];
  return { draw(g, t, X, Y, S, pal) {
    dot(g, lt(pal.l, 8), X, Y - .1 * S, S * .95, .1, .02);
    for (const T of tend) { ink(g, pal.d, .3, S * .003); g.beginPath(); for (let u = 0; u <= 1; u += .012) { const [x, y] = at(T, u, t); u ? g.lineTo(X + x * S, Y + y * S) : g.moveTo(X + x * S, Y + y * S); } g.stroke();
      for (let u = 0; u <= 1; u += .008) { const [x, y] = at(T, u, t); dot(g, s === 'winter' ? pal.d : pal.m, X + x * S, Y + y * S, S * (.01 - u * .005), .75, .35); } }
    if (s !== 'winter') for (const L of leaves) { const [x, y] = at(L.T, L.u, t), [x2, y2] = at(L.T, L.u + .01, t), an = Math.atan2(y2 - y, x2 - x) + L.side * 1.1 + Math.sin(t + L.u * 9) * .1;
      for (let k = 0; k < 5; k++) { const d = (k / 4) * L.sz * 2.2, w = Math.sin(k / 4 * Math.PI) * L.sz * .45; dot(g, L.c, X + (x + Math.cos(an) * d) * S, Y + (y + Math.sin(an) * d) * S, (w + .005) * S, .6, .3); } }
    for (const F of flowers) { const [x, y] = at(F.T, F.u, t), open = .75 + .25 * Math.sin(t * .7 + F.ph), rot = F.ph + t * .05;
      for (let k = 0; k < 5; k++) { const an = rot + k * TAU / 5; dot(g, F.c, X + (x + Math.cos(an) * F.sz * .75 * open) * S, Y + (y + Math.sin(an) * F.sz * .75 * open) * S, F.sz * .62 * S, .75, .3); }
      dot(g, [48, 90, 66], X + x * S, Y + y * S, F.sz * .3 * S, .9, .5); if (s === 'winter') dot(g, SNOW, X + x * S, Y + (y - F.sz * .7) * S, F.sz * .4 * S, .7, .5); }
    for (const [x, y0, v, ph] of snowfall) { const y = ((y0 + t * v) % 2) - 1; flake(g, X + (x + Math.sin(t * .5 + ph) * .05) * S, Y + y * S, .012 * S, .5 * Math.sin((y + 1) / 2 * Math.PI), ph); }
  } };
};

M.sun = (o, r) => {   // 丙 — the sun
  const rays = Array.from({ length: o.yang ? 84 : 120 }, (_, i) => ({ a: i / (o.yang ? 84 : 120) * TAU + (r() - .5) * .03, len: .2 + r() * .45 * (r() < .2 ? 1.6 : 1), ph: r() * TAU, w: r() }));
  const cor = Array.from({ length: 320 }, () => ({ a: r() * TAU, r0: r(), v: .02 + r() * .05, rad: .004 + r() * .01, c: r() }));
  const s = o.season, lift = { spring: .05, summer: -.12, autumn: .1, winter: .08 }[s || 'summer'], reach = { spring: .85, summer: 1.25, autumn: .9, winter: .6 }[s || 'summer'];
  const petals = s === 'spring' ? Array.from({ length: 40 }, () => [r() * 2.4 - 1.2, r() * 2, .04 + r() * .05, r() * TAU]) : [];
  return { draw(g, t, X, Y, S, pal) {
    const cy = Y + lift * S, warm = s === 'autumn' ? mix(pal.m, [18, 88, 56], .4) : s === 'winter' ? mix(pal.m, [40, 40, 80], .35) : pal.m;
    dot(g, lt(pal.l, 6), X, cy, S * 1.25, .12, .02); dot(g, pal.l, X, cy, S * .62, .3, .05);
    if (s === 'spring') for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) dot(g, lt(o.sea[k % 2], 10), X + (i / 13 * 2.6 - 1.3 + Math.sin(t * .1 + k) * .1) * S, Y + (.45 + k * .18) * S, S * .16, .09, .02);
    if (s === 'autumn') { for (let i = 0; i < 60; i++) dot(g, o.sea[i % 2], X + (i / 59 * 2.6 - 1.3) * S, Y + .62 * S, S * .03, .35, .3);
      for (let k = 0; k < 26; k++) { const yy = .66 + k * .022, w = (.35 - k * .011) * (.8 + .2 * Math.sin(t * 2 + k)); dotted(g, k % 2 ? warm : pal.l, X - w * S, Y + yy * S, X + w * S, Y + yy * S, S * .02, S * .006, .5 - k * .016); } }
    for (const R of rays) { const a = R.a + t * (o.yang ? .025 : -.018), L = .3 + R.len * reach * (.82 + .18 * Math.sin(t * 1.1 + R.ph)), n = Math.round(L * 40);
      for (let i = 0; i < n; i++) { const d = .3 + (L - .3) * i / n; dot(g, R.w < .5 ? warm : pal.l, X + Math.cos(a) * d * S, cy + Math.sin(a) * d * S, S * (.007 - .004 * i / n), .75 * (1 - i / n), .35); } }
    for (const C of cor) { const d = .3 + ((C.r0 + t * C.v) % 1) * .8 * reach; dot(g, C.c < .5 ? pal.l : warm, X + Math.cos(C.a + t * .02) * d * S, cy + Math.sin(C.a + t * .02) * d * S, C.rad * S, .6 * (1 - (d - .3) / (.8 * reach)), .3); }
    if (s === 'winter') { for (let i = 0; i < 140; i++) { const a = i / 140 * TAU; dot(g, i % 7 ? FROST : lt(pal.l, 10), X + Math.cos(a) * .82 * S, cy + Math.sin(a) * .82 * S, S * .01, .45 + .2 * Math.sin(t + i), .4); }
      for (const sx of [-1, 1]) { dot(g, lt(pal.l, 10), X + sx * .82 * S, cy, S * .09, .5, .2); star(g, pal.l, X + sx * .82 * S, cy, S * .06, .7); } }
    dot(g, warm, X, cy, S * .34, .75, .4); dot(g, lt(pal.l, 12), X, cy, S * .24, .95, .55); dot(g, [50, 100, 96], X, cy, S * .12, .8, .4);
    for (const [x, y0, v, ph] of petals) { const y = ((y0 + t * v) % 2) - 1; dot(g, [340, 60, 84], X + (x + Math.sin(t * .7 + ph) * .1) * S, Y + y * S, S * .014, .6 * Math.sin((y + 1) / 2 * Math.PI), .3); }
  } };
};

M.flame = (o, r) => {   // 丁 — a constellation of flames
  const n = o.yang ? 4 : 7, fl = [{ x: 0, y: .1, h: .55, ph: 0 }], s = o.season;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / n - .5) * 4.4 + (r() - .5) * .4, d = .5 + r() * .38; fl.push({ x: Math.cos(a) * d, y: .15 + Math.sin(a) * d * .85, h: .14 + r() * .16, ph: r() * TAU }); }
  const pts = Array.from({ length: 90 }, () => [r(), r(), r()]), embers = Array.from({ length: 70 }, () => ({ f: Math.floor(r() * fl.length), ph: r(), v: r(), x: r() - .5 }));
  const flame = (g, x, y, h, t, ph, pal) => {
    dot(g, lt(pal.l, 10), x, y - h * .3, h * 1.1, .2, .05);
    for (const [u, v, w] of pts) { const yy = -u * h, wd = h * .34 * Math.pow(1 - u, .75) * Math.min(1, u * 5 + .25), fx = (v - .5) * 2 * wd + Math.sin(t * 7 + ph + u * 6) * h * .05 * u;
      const c = u < .2 ? pal.d : u < .55 ? pal.m : lt(pal.l, 10 * w); dot(g, c, x + fx, y + yy * (.9 + .1 * Math.sin(t * 9 + ph)), h * (.06 - u * .035), .75, .35); }
    dot(g, [52, 100, 92], x, y - h * .22, h * .1, .8, .4); };
  return { draw(g, t, X, Y, S, pal) {
    const P = F => s === 'summer' ? [F.x + Math.sin(t * .3 + F.ph) * .08, F.y + Math.cos(t * .23 + F.ph) * .06] : [F.x, F.y];
    ink(g, pal.l, .28, S * .0025); g.setLineDash([S * .006, S * .012]);
    for (let i = 1; i < fl.length; i++) { const [a, b] = P(fl[i]), [c, d] = P(fl[i - 1 === 0 ? 0 : i - 1]); seg(g, X + a * S, Y + b * S, X + c * S, Y + d * S); }
    g.setLineDash([]);
    if (s === 'autumn') for (let i = 0; i < 40; i++) { const k = (t * .05 + i / 40) % 1; dot(g, o.sea[i % 2], X + (Math.sin(i * 2.7) * .9) * S, Y + (-.9 + k * 1.6) * S, S * .018, Math.sin(k * Math.PI) * .5, .3); }
    if (s === 'winter') { dot(g, [24, 90, 60], X, Y, S * .9, .18, .02); dot(g, FROST, X, Y + .5 * S, S * .5, .3, .05); }
    fl.forEach((F, i) => { const [x, y] = P(F); if (s === 'spring') dot(g, [44, 60, 90], X + x * S, Y + (y - F.h * .35) * S, F.h * 1.4 * S, .28, .5);
      flame(g, X + x * S, Y + y * S, F.h * S * (i === 0 && s === 'winter' ? 1.2 : 1), t, F.ph, pal); });
    for (const E of embers) { const F = fl[E.f], [x, y] = P(F), k = (t * (.25 + E.v * .3) + E.ph) % 1; dot(g, k < .5 ? pal.l : pal.m, X + (x + E.x * F.h * .5 + Math.sin(k * 9 + E.ph * 20) * .03) * S, Y + (y - F.h - k * .5) * S, S * .006, Math.sin(k * Math.PI) * .7, .4); }
  } };
};

M.mountain = (o, r) => {   // 戊 — a mountain as a breathing pyramid of sand (Hayeon 14:21: earth as a shimmering shape made of particles)
  const s = o.season, apex = -.78, base = .78, half = o.yang ? 1 : .84, grains = [];
  const band = k => { const c = [o.pal.m, o.pal.l, o.pal.d, mix(o.pal.m, o.pal.l, .5), lt(o.pal.l, 8), dk(o.pal.m, 8), o.pal.m][k % 7];
    return s === 'spring' && k % 2 ? mix(c, o.sea[0], .55) : s === 'autumn' && k % 3 === 1 ? o.sea[k % 2] : s === 'summer' && k < 2 ? lt(c, 10) : c; };
  for (let i = 0; i < 3000; i++) { const v = Math.sqrt(r()), y = apex + v * (base - apex), w = half * v, x = (r() * 2 - 1) * w, k = Math.floor(v * 9 + Math.sin(x * 4) * .3);
    grains.push({ x, y, v, u: w ? x / w : 0, c: s === 'winter' && v < .3 + r() * .08 ? SNOW : band(k), rad: .004 + r() * .009 + (r() < .015 ? .02 : 0), ph: r() * TAU, slide: r() < .07 }); }
  return { draw(g, t, X, Y, S, pal) {
    dot(g, lt(pal.l, 10), X, Y + .1 * S, S * 1.15, .12, .02);
    const br = 1 + .025 * Math.sin(t * .5);
    for (const G of grains) {
      let x = G.x * br + Math.sin(t * .6 + G.y * 6 + G.ph * .2) * .035 * G.v, y = G.y + Math.sin(t * .45 + G.x * 5) * .018 * G.v, a = .78;
      if (G.slide) { const k = (t * .06 + G.ph / TAU) % 1; x += Math.sign(G.u || 1) * k * .16; y += k * .12; a = .78 * Math.sin(k * Math.PI); }
      dot(g, G.c, X + x * S, Y + y * S, G.rad * S, a, .3); }
  } };
};

M.field = (o, r) => {   // 己 — a garden as raked sand: rippling rings around a few stones, inside a soft square
  const s = o.season, stones = o.yang ? [[0, .02, .16]] : [[-.32, -.18, .1], [.28, .1, .13], [-.05, .42, .07]];
  const STEP = .07, field = (x, y) => Math.min(...stones.map(([sx, sy, sr]) => Math.hypot(x - sx, (y - sy) * 1.1) - sr)), rings = [];
  stones.forEach(([sx, sy, sr], si) => { for (let k = 1; k < 16; k++) { const R = sr + k * STEP, n = Math.round(R * 150), pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, x = sx + Math.cos(a) * R, y = sy + Math.sin(a) * R / 1.1, sq = Math.pow(Math.abs(x) ** 4 + Math.abs(y) ** 4, .25);
        if (sq > .95 || field(x, y) < k * STEP - .002) continue; pts.push([a, clamp((.95 - sq) / .1), r()]); }
      if (pts.length) rings.push({ sx, sy, sr, k, pts }); } });
  const stoneDots = stones.flatMap(([sx, sy, sr]) => Array.from({ length: 170 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * sr; return [sx + Math.cos(a) * d, sy + Math.sin(a) * d * .9, r(), d / sr]; }));
  const accent = { spring: () => mix(o.sea[0], [110, 50, 50], .3), summer: c => [[340, 60, 78], o.sea[0], [48, 90, 66]][Math.floor(c * 3) % 3], autumn: c => c < .5 ? [40, 82, 58] : o.sea[1], winter: () => SNOW }[s || 'summer'];
  return { draw(g, t, X, Y, S, pal) {
    dot(g, lt(pal.l, 10), X, Y, S * 1.2, .12, .02);
    for (const R of rings) { const swell = Math.sin(t * .8 - R.k * .55), rad = R.sr + R.k * STEP + swell * .006, col = R.k % 3 ? pal.m : pal.d;
      for (const [a, edge, w] of R.pts) { const wob = Math.sin(a * 7 + t * .9 + R.k) * .004, x = R.sx + Math.cos(a) * (rad + wob), y = R.sy + Math.sin(a) * (rad + wob) / 1.1, acc = w < .025;
        dot(g, acc ? accent(w * 40) : col, X + x * S, Y + y * S, S * (acc ? .016 : .009 + .003 * swell), (acc ? .95 : .7 + .25 * swell) * edge, .35); } }
    for (const [x, y, w, d] of stoneDots) dot(g, w < .5 ? pal.d : mix(pal.d, pal.m, .5), X + x * S, Y + (y + Math.sin(t * .4 + w * 6) * .004) * S, S * (.008 + w * .01), .8 - d * .3, .3);
  } };
};

M.iron = (o, r) => {   // 庚 — a cluster of iron crystals
  const s = o.season, n = o.yang ? 7 : 10, shards = [];
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 1.5 + (r() - .5) * .25, mid = 1 - Math.abs(i / (n - 1) - .5) * 1.4, L = (.55 + r() * .35) * (.6 + mid * .7), w = .06 + r() * .05;
    const bx = (r() - .5) * .25, by = .5, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux, P = (u, v) => [bx + ux * u + vx * v, by + uy * u + vy * v];
    const poly = [P(0, -w), P(L * .8, -w), P(L, 0), P(L * .8, w), P(0, w)], ridge = [P(0, 0), P(L, 0)], pts = [];
    for (let k = 0; k < 260 * L; k++) { const u = r() * L, lim = u < L * .8 ? w : w * (L - u) / (L * .2), v = (r() * 2 - 1) * lim; pts.push([...P(u, v), v < 0, r()]); }
    shards.push({ poly, ridge, pts, L, ph: r(), z: L }); }
  shards.sort((a, b) => a.z - b.z);
  const extra = Array.from({ length: 60 }, () => [r() * 2.2 - 1.1, r() * 1.6 - 1, r() * TAU, r()]);
  return { draw(g, t, X, Y, S, pal) {
    if (s === 'summer') dot(g, [22, 90, 58], X, Y + .5 * S, S * .7, .3, .05);
    dot(g, lt(pal.l, 10), X, Y, S * 1.05, .12, .02);
    for (const H of shards) { for (const [x, y, dark, w] of H.pts) dot(g, dark ? mix(pal.d, pal.m, w * .5) : mix(pal.l, [210, 20, 94], w * .4), X + x * S, Y + y * S, S * (.008 + w * .01), .6, .3);
      ink(g, pal.d, .55, S * .0035); g.beginPath(); H.poly.forEach(([x, y], i) => i ? g.lineTo(X + x * S, Y + y * S) : g.moveTo(X + x * S, Y + y * S)); g.closePath(); g.stroke();
      ink(g, pal.d, .3, S * .002); seg(g, X + H.ridge[0][0] * S, Y + H.ridge[0][1] * S, X + H.ridge[1][0] * S, Y + H.ridge[1][1] * S);
      const k = (t * .12 + H.ph) % 1.6; if (k < 1) { const x = H.ridge[0][0] + (H.ridge[1][0] - H.ridge[0][0]) * k, y = H.ridge[0][1] + (H.ridge[1][1] - H.ridge[0][1]) * k; star(g, pal.l, X + x * S, Y + y * S, S * .035, Math.sin(k * Math.PI)); } }
    if (s === 'spring') for (let i = 0; i < 50; i++) dot(g, mix(o.sea[0], [100, 50, 50], .4), X + (Math.sin(i * 7.1) * .4) * S, Y + (.52 + Math.cos(i * 3.3) * .04) * S, S * .02, .5, .3);
    for (const [x, y, ph, w] of extra) { if (s === 'winter') flake(g, X + x * S, Y + y * S, S * .018 * (.6 + w), .5 * (.5 + .5 * Math.sin(t * .8 + ph)), ph);
      else if (s === 'autumn' && w < .5) { ink(g, pal.l, .25 * (.5 + .5 * Math.sin(t + ph)), S * .002); const k = (t * .2 + w) % 1; seg(g, X + (x - .2 + k * .4) * S, Y + (y - .1 + k * .2) * S, X + (x + k * .4) * S, Y + (y + k * .2) * S); }
      else if (w < .25) star(g, pal.l, X + x * S, Y + y * S, S * .015, .5 * Math.pow(Math.max(0, Math.sin(t * .7 + ph)), 4)); }
  } };
};

M.jewel = (o, r) => {   // 辛 — a cut jewel
  const s = o.season, R = o.yang ? .58 : .52, T = R * .52, V = (rad, k, off = Math.PI / 8) => [Math.cos(k * TAU / 8 + off) * rad, Math.sin(k * TAU / 8 + off) * rad];
  const facets = [];
  for (let k = 0; k < 8; k++) { const a = V(T, k), b = V(T, k + 1), c = V(R, k + 1), d = V(R, k), m = V(R * .98, k + .5);
    facets.push({ tri: [a, b, m], ang: (k + .5) * TAU / 8 }, { tri: [a, d, m], ang: k * TAU / 8 }, { tri: [b, c, m], ang: (k + 1) * TAU / 8 }); }
  for (let k = 0; k < 8; k++) facets.push({ tri: [[0, 0], V(T, k), V(T, k + 1)], ang: (k + .5) * TAU / 8 + Math.PI, table: true });
  for (const F of facets) { F.pts = Array.from({ length: 48 }, () => { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const [A, B, C] = F.tri; return [A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v, r()]; }); }
  const spec = [o.pal.l, o.sea[0], o.sea[1], [200, 70, 74], [330, 60, 80], [50, 90, 70]], rays = Array.from({ length: 30 }, (_, i) => ({ a: i / 30 * TAU, c: spec[i % spec.length], L: .75 + r() * .35 }));
  const glints = Array.from({ length: 14 }, () => [r() * TAU, R * (.6 + r() * .45), r() * TAU]), drops = Array.from({ length: 22 }, () => [(r() - .5) * 1.1, (r() - .5) * 1.1, .01 + r() * .015]);
  return { draw(g, t, X, Y, S, pal) {
    for (const Ry of rays) { const a = Ry.a + t * .03; dotted(g, Ry.c, X + Math.cos(a) * R * S, Y + Math.sin(a) * R * S, X + Math.cos(a) * Ry.L * (s === 'summer' ? 1.35 : 1) * S, Y + Math.sin(a) * Ry.L * (s === 'summer' ? 1.35 : 1) * S, S * .018, S * .008, .5); }
    if (s === 'winter') for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + t * .01; ink(g, FROST, .35, S * .003); seg(g, X + Math.cos(a) * R * S, Y + Math.sin(a) * R * S, X + Math.cos(a) * .98 * S, Y + Math.sin(a) * .98 * S);
      for (const d of [.72, .86]) for (const sg of [-1, 1]) seg(g, X + Math.cos(a) * d * S, Y + Math.sin(a) * d * S, X + Math.cos(a + sg * .14) * (d + .08) * S, Y + Math.sin(a + sg * .14) * (d + .08) * S); }
    dot(g, lt(pal.l, 10), X, Y, S * 1.0, .14, .02);
    for (const F of facets) { const b = .5 + .5 * Math.cos(F.ang - t * .5), c = mix(pal.d, lt(pal.l, 12), b); for (const [x, y, w] of F.pts) dot(g, w < .15 ? spec[Math.floor(w * 40) % spec.length] : c, X + x * S, Y + y * S, S * (.018 + w * .016), .55 + b * .35, .3); }
    ink(g, pal.d, .5, S * .003); for (const F of facets) { g.beginPath(); F.tri.forEach(([x, y], i) => i ? g.lineTo(X + x * S, Y + y * S) : g.moveTo(X + x * S, Y + y * S)); g.closePath(); g.stroke(); }
    dot(g, [0, 0, 100], X - .1 * S, Y - .12 * S, S * .1, .35 + .2 * Math.sin(t * .5), .2);
    for (const [a, d, ph] of glints) star(g, pal.l, X + Math.cos(a) * d * S, Y + Math.sin(a) * d * S, S * .04, Math.pow(Math.max(0, Math.sin(t * .6 + ph)), 10));
    if (s === 'spring') for (const [x, y, rr] of drops) { if (Math.hypot(x, y) > R) continue; dot(g, [200, 40, 90], X + x * S, Y + y * S, rr * S, .7, .6); dot(g, [0, 0, 100], X + (x - rr * .3) * S, Y + (y - rr * .3) * S, rr * .35 * S, .9, .6); }
    if (s === 'autumn') for (let i = 0; i < 16; i++) { const k = (t * .06 + i / 16) % 1; dot(g, o.sea[i % 2], X + (Math.sin(i * 3.1) * .9 + Math.sin(k * 6 + i) * .05) * S, Y + (-1 + k * 2) * S, S * .02, Math.sin(k * Math.PI) * .6, .3); }
  } };
};

M.sea = (o, r) => {   // 壬 — the sea
  const s = o.season, N = o.yang ? 15 : 19, lines = Array.from({ length: N }, (_, j) => ({ y0: -.5 + j * (1.15 / N), A: .02 + j * .004, f: 3 + r() * 2.5, sp: .5 + r() * .5, ph: r() * TAU, ph2: r() * TAU }));
  const extra = Array.from({ length: 60 }, () => [r() * 2.4 - 1.2, Math.floor(r() * N), r() * TAU, r()]);
  const H = (L, x, t) => L.y0 + L.A * Math.sin(x * L.f + t * L.sp + L.ph) + L.A * .5 * Math.sin(x * L.f * 2.3 - t * L.sp * 1.3 + L.ph2) + (o.yang ? .1 * Math.exp(-((x - .35) ** 2) / .12) * (.6 + .4 * Math.sin(t * .35)) * (1 - L.y0) * .5 : 0);
  return { draw(g, t, X, Y, S, pal) {
    const deep = s === 'winter' ? dk(pal.d, 10) : pal.d;
    dot(g, lt(pal.l, 10), X, Y, S * 1.15, .1, .02);
    if (s === 'autumn') { dot(g, [48, 30, 94], X, Y - .72 * S, S * .1, .9, .5); for (let k = 0; k < 22; k++) { const yy = -.42 + k * .05, w = .06 + .08 * Math.abs(Math.sin(t * 1.3 + k)); dotted(g, [48, 40, 92], X - w * S, Y + yy * S, X + w * S, Y + yy * S, S * .018, S * .005, .7 - k * .025); } }
    lines.forEach((L, j) => { const k = j / (N - 1), c = mix(lt(pal.l, 6), deep, k), x0 = -1.2;
      ink(g, c, .35, S * .003); g.beginPath(); for (let x = x0; x <= 1.2; x += .03) { const y = H(L, x, t); x === x0 ? g.moveTo(X + x * S, Y + y * S) : g.lineTo(X + x * S, Y + y * S); } g.stroke();
      for (let x = x0; x <= 1.2; x += .014) { const y = H(L, x, t), crest = Math.sin(x * L.f + t * L.sp + L.ph) > .93; dot(g, crest ? [190, 30, 94] : c, X + x * S, Y + y * S, S * (.008 + k * .009) * (crest ? 1.4 : 1), crest ? .85 : .65, .35); } });
    for (const [x, j, ph, w] of extra) { const L = lines[j], y = H(L, x, t);
      if (s === 'summer') star(g, [50, 90, 80], X + x * S, Y + y * S, S * .025, Math.pow(Math.max(0, Math.sin(t * 1.4 + ph)), 12));
      else if (s === 'spring' && j < N * .6) dot(g, [340, 60, 84], X + (x + ((t * .04 + w) % 1) * .3) * S, Y + y * S, S * .012, .7, .3);
      else if (s === 'winter' && j < 5 && w < .5) { for (let i = 0; i < 9; i++) dot(g, FROST, X + (x + i * .015) * S, Y + (y - .006) * S, S * .012, .7, .4); } }
  } };
};

M.rain = (o, r) => {   // 癸 — rain
  const s = o.season, drops = Array.from({ length: s === 'summer' ? 260 : s === 'autumn' ? 60 : 170 }, () => ({ x: r() * 2.4 - 1.2, y0: r() * 1.8, v: (s === 'winter' ? .05 : .45) + r() * (s === 'winter' ? .05 : .4), ph: r() * TAU, w: r() }));
  const rip = Array.from({ length: 22 }, () => ({ x: r() * 2 - 1, y: .6 + r() * .3, per: 2 + r() * 2.5, ph: r() }));
  const threads = s === 'autumn' ? Array.from({ length: 4 }, (_, i) => ({ x1: -1 + r() * .3, x2: .7 + r() * .3, y: -.5 + i * .28, sag: .08 + r() * .1, beads: Array.from({ length: 16 }, () => [r(), .008 + r() * .016]) })) : [];
  return { draw(g, t, X, Y, S, pal) {
    for (let i = 0; i < 24; i++) dot(g, i % 3 ? pal.l : pal.m, X + (Math.sin(i * 2.3) * 1.1 + Math.sin(t * .05 + i) * .1) * S, Y + (-.85 + Math.cos(i * 1.7) * .12) * S, S * (.14 + (i % 4) * .04), .1, .02);
    if (s === 'summer') { const arc = ['m', 'l', 0, 1]; for (let k = 0; k < 6; k++) { const c = [[0, 70, 70], [30, 80, 66], [50, 85, 64], [120, 40, 60], [200, 60, 64], [270, 40, 70]][k], rr = .9 - k * .035;
      for (let i = 0; i <= 60; i++) { const a = Math.PI + i / 60 * Math.PI; dot(g, c, X + Math.cos(a) * rr * S, Y + (.55 + Math.sin(a) * rr * .9) * S, S * .012, .22, .3); } } }
    for (const T of threads) { ink(g, pal.d, .3, S * .0018); g.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, x = T.x1 + (T.x2 - T.x1) * u, y = T.y + Math.sin(u * Math.PI) * T.sag; i ? g.lineTo(X + x * S, Y + y * S) : g.moveTo(X + x * S, Y + y * S); } g.stroke();
      for (const [u, rr] of T.beads) { const x = T.x1 + (T.x2 - T.x1) * u, y = T.y + Math.sin(u * Math.PI) * T.sag + rr; dot(g, pal.l, X + x * S, Y + y * S, rr * S, .75, .6); dot(g, [0, 0, 100], X + (x - rr * .3) * S, Y + (y - rr * .3) * S, rr * .35 * S, .9, .6); } }
    for (const D of drops) { const y = ((D.y0 + t * D.v) % 1.8) - .8;
      if (s === 'winter') { const fx = X + (D.x + Math.sin(t * .5 + D.ph) * .05) * S, fa = Math.sin((y + .8) / 1.8 * Math.PI); dot(g, D.w < .5 ? pal.d : pal.m, fx, Y + y * S, S * (.012 + D.w * .012), .55 * fa, .35); flake(g, fx, Y + y * S, S * (.01 + D.w * .012), .9 * fa, D.ph + t * .3); }
      else for (let k = 0; k < 4; k++) dot(g, D.w < .4 ? pal.d : pal.m, X + D.x * S, Y + (y - k * .02) * S, S * (.011 - k * .0022), .8 - k * .16, .4); }
    if (s !== 'winter') for (const R of rip) { const k = (t / R.per + R.ph) % 1, rad = k * .13; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; dot(g, pal.d, X + (R.x + Math.cos(a) * rad) * S, Y + (R.y + Math.sin(a) * rad * .3) * S, S * .007, (1 - k) * .7, .4); }
      if (s === 'spring' && k > .6) dot(g, mix(o.sea[0], [110, 50, 50], .4), X + R.x * S, Y + (R.y - .02 * (k - .6) * 3) * S, S * .01, .6, .3); }
    else for (let i = 0; i < 120; i++) dot(g, SNOW, X + (Math.sin(i * 5.7) * 1.1) * S, Y + (.82 + Math.cos(i * 3.9) * .1) * S, S * .02, .6, .3);
  } };
};
const MOTIF = { 甲: 'tree', 乙: 'vine', 丙: 'sun', 丁: 'flame', 戊: 'mountain', 己: 'field', 庚: 'iron', 辛: 'jewel', 壬: 'sea', 癸: 'rain' };
export function motifOf(p, seed) { return M[MOTIF[p.stem]]({ yang: p.yang, season: p.season, pal: p.pal, sea: p.sea }, rng(seed * 131 + p.stem.charCodeAt(0))); }

// someone not known yet: a grey breath
function waiting(seed) { const r = rng(seed + 9), pts = Array.from({ length: 260 }, () => [r() * TAU, Math.pow(r(), .6), r(), r() * TAU]);
  return { draw(g, t, X, Y, S) { dot(g, GREY[1], X, Y, S * .8 * (1 + .05 * Math.sin(t)), .3, .05); for (const [a, d, w, ph] of pts) dot(g, GREY[w < .5 ? 0 : 2], X + Math.cos(a + t * .05) * d * .7 * S, Y + Math.sin(a + t * .05) * d * .7 * S + Math.sin(t + ph) * .02 * S, S * (.008 + w * .014), .5, .3); } }; }

// a small sign of an element (what you show, what you need)
function emblem(g, stem, x, y, R, t, A = 1) { const p = ST[stem], el = SAJU.stemEl(stem); A = Math.min(1, A); if (A < .01) return;
  dot(g, lt(p[1], 8), x, y, R * 1.6, .35 * A, .05); dot(g, p[0], x, y, R * .55, .55 * A, .2);
  for (let i = 0; i < 9; i++) { const k = i / 8; let dx = 0, dy = 0;
    if (el === 'wood') { dx = Math.sin(k * 6 + t) * R * .15; dy = R * (.6 - k * 1.3); }
    else if (el === 'fire') { const u = (t * .5 + k) % 1; dx = Math.sin(t * 5 + i) * R * .15 * (1 - u); dy = R * (.4 - u * 1.2); }
    else if (el === 'earth') { dx = (k - .5) * R * 1.6; dy = R * .4 - Math.sin(k * Math.PI) * R * .6; }
    else if (el === 'metal') { const a = k * TAU; dx = Math.cos(a) * R * .7 * (i % 2 ? 1 : .5); dy = Math.sin(a) * R * .7 * (i % 2 ? 1 : .5); }
    else { dx = (k - .5) * R * 1.8; dy = Math.sin(k * 7 + t * 1.5) * R * .2; }
    dot(g, i % 2 ? p[1] : p[2], x + dx, y + dy, R * .14, .9 * A, .4); } }

// ───────── the sheet around a motif: light, sky, orbit, ground, signs, the five-colour line ─────────
function world(p, r) {
  const sky = Array.from({ length: 140 }, () => ({ x: r() * PW, y: 60 + r() * 380, c: p.above[Math.floor(r() * p.above.length)][Math.floor(r() * 2)], rad: 1.5 + r() * 4.5, v: .4 + r(), ph: r() * TAU }));
  const orbit = Array.from({ length: 120 }, () => ({ a: r() * TAU, d: .95 + r() * .2, c: p.around[Math.floor(r() * p.around.length)][Math.floor(r() * 3)], rad: 2 + r() * 4, v: (.04 + r() * .05) * (r() < .5 ? 1 : -1) }));
  const ground = Array.from({ length: 300 }, () => ({ x: 60 + r() * 880, y: 1030 + Math.pow(r(), 1.3) * 260, c: p.ground[Math.floor(r() * p.ground.length)][Math.floor(r() * 3)], rad: 2 + r() * 6 + (r() < .05 ? 16 : 0), ph: r() * TAU, a: .45 * (1 - Math.pow(r(), 3)) }));
  const washes = Array.from({ length: 18 }, (_, i) => ({ x: r() * PW, y: i < 9 ? 120 + r() * 300 : 950 + r() * 300, c: (c => c[2] < 45 ? lt(c, 28) : c)(p.sea[i < 9 ? 1 : 0]), rad: 180 + r() * 220, a: (.07 + r() * .06) * (.6 + p.tier * .25), ph: r() * TAU }));
  return { back(g, t, cx, cy, S, k = 1, w = null) { const kl = k * (w ? w.light : 1), ks = k * (w ? w.sky : 1), kg = k * (w ? w.ground : 1);
      for (const q2 of washes) dot(g, q2.c, q2.x + Math.sin(t * .04 + q2.ph) * 30, q2.y, q2.rad, q2.a * kl * (DARK ? .3 : 1), .02);
      if (ks > .01) for (const s of sky) dot(g, s.c, (s.x + t * s.v * 3) % PW, s.y + Math.sin(t * .3 + s.ph) * 6, s.rad * (w && w.sky > 1 ? 1 + (w.sky - 1) * 2.5 : 1), .45 * Math.min(1, ks) * (.6 + .4 * Math.sin(t * .8 + s.ph)), .3);
      if (kg > .01) for (const q2 of ground) dot(g, q2.c, q2.x + Math.sin(t * .2 + q2.ph) * 3, q2.y, q2.rad, q2.a * Math.min(1, kg) * (1 - (q2.y - 1030) / 300), .25); },
    ring(g, t, cx, cy, S, k = 1) { for (const o of orbit) { const a = o.a + t * o.v; dot(g, o.c, cx + Math.cos(a) * o.d * S, cy + Math.sin(a) * o.d * S * .42, o.rad, (.35 + .3 * Math.sin(a)) * k, .3); } } };
}
function signature(g, p, x, y, w, r = 2.6) { const tot = p.bal.reduce((a, b) => a + b, 0) || 1; let at = x;
  p.bal.forEach((v, i) => { const len = w * v / tot, c = ST[MAIN_OF_EL[ELS[i]]][0]; for (let d = 0; d < len; d += Math.max(5, r * 1.6)) dot(g, c, at + d, y, r, .85, .4); at += len; }); }

// the abstraction (Hayeon, 14:21: "중앙의 자연물은 더 추상화해도 좋아"): the motif is painted twice — once small and enlarged, so it
// melts into a field of its own colour, then once fine at partial strength on top. What is left is the image's rhythm, not its outline.
let off = null;
function layered(g, draw, fine = .78, a = 1) { if (a <= .01) return;
  const W = g.canvas.width, H = g.canvas.height, sw = Math.max(48, Math.round(W / 5)), sh = Math.round(sw * PH / PW);
  if (!off || off.width !== sw || off.height !== sh) { off = document.createElement('canvas'); off.width = sw; off.height = sh; }
  const o = off.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, sw, sh); o.setTransform(sw / PW, 0, 0, sw / PW, 0, 0); draw(o);
  const m = g.getTransform(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = .95 * a;
  g.drawImage(off, m.e, m.f, PW * m.a, PH * m.d); g.restore();
  g.save(); g.globalAlpha = fine * a; draw(g); g.restore();
}
let grain = null;
function paper(g, f = null) {
  if (DARK && !f) { g.fillStyle = '#05060a'; g.fillRect(0, 0, PW, PH); }
  else if (f) { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, css(f.top)); gr.addColorStop(.48, css(f.mid)); gr.addColorStop(1, css(f.bot)); g.fillStyle = gr; } else g.fillStyle = `rgb(${PAPER})`;
  if (!(DARK && !f)) g.fillRect(0, 0, PW, PH);
  if (!grain) { const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'), im = x.createImageData(180, 180);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * (DARK ? 6 : 9); } x.putImageData(im, 0, 0); grain = c; } }
function finish(g) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }

/** one person's aura as an artwork. who: { stem, chart } (stem null = still waiting). → { person, draw(g, t) } in sheet units */
export function soloArt(who, seed = 7) {
  const p = personOf(who);
  if (!p) { const w = waiting(seed); return { person: null, draw(g, t) { paper(g); w.draw(g, t, 500, 640, 330); finish(g); } }; }
  const mo = motifOf(p, seed), W = world(p, rng(seed + 77)), S = 410 * (.9 + p.tier * .06) * (p.strong ? 1.04 : 1), cy = 640;
  // the story (js/story.js): one part lit, the rest dimmed; the weights ease toward the target so a step fades in
  const wt = { motif: 1, light: 1, sky: 1, orbit: 1, ground: 1, signs: 1, line: 1 }, D = .1;
  const FOCUS = { motif: { motif: 1, light: .35 }, season: { motif: 1, light: .7, ground: .6 }, light: { light: 1.4, motif: .3 }, sky: { sky: 1.6, motif: .25, light: .3 },
    orbit: { orbit: 1.6, motif: .3, light: .3 }, ground: { ground: 1.6, motif: .25, light: .3 }, signs: { signs: 1.5, motif: .2, light: .3 }, line: { line: 1.5, motif: .2, light: .3 } };
  const art = { person: p, fill: p.fill, focus: null, draw(g, t) {
    const tg = art.focus && FOCUS[art.focus] ? FOCUS[art.focus] : null; for (const k in wt) wt[k] += ((tg ? (tg[k] ?? D) : 1) - wt[k]) * .07;
    paper(g, p.fill); if (DARK) { dot(g, p.pal.m, 500, cy, S * 1.5, .16, .02); dot(g, p.pal.l, 500, cy, S * .8, .14, .02); } else dot(g, lt(p.fill.mid, 6), 500, cy, S * 1.6, .55 * Math.min(1, wt.light), .02);
    W.back(g, t, 500, cy, S, 1, wt); if (wt.orbit > .01) W.ring(g, t, 500, cy + S * .55, S * (wt.orbit > 1 ? 1.05 : 1), Math.min(1.6, wt.orbit));
    layered(g, h => mo.draw(h, t, 500, cy, S, p.pal), .78, Math.min(1, wt.motif));
    const sg = Math.min(1.6, wt.signs), sk = sg > 1 ? 1 + (sg - 1) * 2.5 : 1; if (p.show) emblem(g, p.show, 150 + 40 * (sk - 1) / 1.5, 1010, 26 * sk, t, sg); if (p.need) emblem(g, p.need, 860 - 40 * (sk - 1) / 1.5, 250, 22 * sk, t + 2, sg);
    const ln = Math.min(1.6, wt.line); g.save(); g.globalAlpha = Math.min(1, ln); const lk = ln > 1 ? (ln - 1) / .6 : 0; signature(g, p, 380 - 160 * lk, 1330 - 30 * lk, 240 + 320 * lk, 2.6 + 6 * lk); g.restore();
    finish(g);
  } };
  return art;
}

/** two people's auras side by side, and what their day stems do (seen from a). → { rel, draw(g, t) } */
export function pairArt(a, b, seedA = 3, seedB = 5) {
  const pa = personOf(a), pb = personOf(b), S = 205, Y = 600, XA = 285, XB = 715;
  const ma = pa ? motifOf(pa, seedA) : waiting(seedA), mb = pb ? motifOf(pb, seedB) : waiting(seedB);
  const WA = pa ? world(pa, rng(seedA + 77)) : null, WB = pb ? world(pb, rng(seedB + 79)) : null;
  const rel = pa && pb ? SAJU.stemRelation(pa.stem, pb.stem) : null, type = rel && rel.type, fromA = rel && rel.from !== 'B';
  const r = rng(seedA * 31 + seedB);
  let born = null, bornPal = null;
  if (type === '合') { const st = MAIN_OF_EL[rel.into], season = pa.season || pb.season; bornPal = { m: ST[st][0], l: ST[st][1], d: ST[st][2] }; born = motifOf({ stem: st, yang: true, season, pal: bornPal, sea: pa.sea }, seedA + seedB); }
  const stream = Array.from({ length: 180 }, () => ({ k: r(), v: .08 + r() * .1, off: (r() - .5) * 60, rad: 2 + r() * 5, w: r() }));
  const sparks = Array.from({ length: 260 }, () => ({ a: r() * TAU, sp: 80 + r() * 300, life: 1.2 + r() * 1.6, ph: r(), rad: 2 + r() * 5, w: r() }));
  const STORY = 14; let bg = null;
  const fill = pa && pb ? { top: mix(pa.fill.top, pb.fill.top, .5), mid: mix(pa.fill.mid, pb.fill.mid, .5), bot: mix(pa.fill.bot, pb.fill.bot, .5) } : (pa || pb) ? (pa || pb).fill : null;
  return { rel, pa, pb, fill, draw(g, t) {
    if (!bg) { bg = document.createElement('canvas'); bg.width = 250; bg.height = Math.round(250 * PH / PW); const b = bg.getContext('2d'); b.scale(250 / PW, 250 / PW); paper(b, pa ? pa.fill : null);
      if (pb) { const o = document.createElement('canvas'); o.width = bg.width; o.height = bg.height; const x = o.getContext('2d'); x.scale(250 / PW, 250 / PW); paper(x, pb.fill);
        x.globalCompositeOperation = 'destination-in'; const gr = x.createLinearGradient(300, 0, 700, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = gr; x.fillRect(0, 0, PW, PH);
        b.setTransform(1, 0, 0, 1, 0, 0); b.drawImage(o, 0, 0); } }
    paper(g); g.drawImage(bg, 0, 0, PW, PH);
    const u = (t % STORY) / STORY, act = rel ? smooth(.12, .3, u) * (1 - smooth(.86, .98, u)) : 0, br = .5 - .5 * Math.cos(t * 1.2);
    let xa = XA, xb = XB, sa = S, sb = S, ta = null, tb = null, tk = 0;
    if (type === '合') { xa += 30 * act; xb -= 30 * act; }
    if (type === '沖') { const sh = Math.sin(t * 23) * 3 * act; xa -= 40 * act + sh; xb += 40 * act - sh; }
    if (type === '比和') { sa = sb = S * (1 + .06 * act * Math.sin(t * 1.6)); }
    if (type === '生') { if (fromA) sb *= 1 + .14 * act; else sa *= 1 + .14 * act; }
    if (type === '剋') { tk = Math.round(.4 * act * 10) / 10; if (fromA) { tb = pa.pal.m; sb *= 1 - .08 * act; } else { ta = pb.pal.m; sa *= 1 - .08 * act; } }
    if (WA) WA.back(g, t, xa, Y, sa, .45); if (WB) WB.back(g, t, xb, Y, sb, .45);
    if (type === '比和') { for (let i = 0; i < 160; i++) { const s = i / 160 * TAU + t * .25, d = 1 + Math.sin(s) ** 2; dot(g, i % 2 ? pa.pal.l : pb.pal.l, 500 + Math.cos(s) / d * 300, Y + Math.sin(s) * Math.cos(s) / d * 160, 3, .55 * act, .4); } }
    if (type === '剋') { const [cx, cy, col, sz] = fromA ? [xb, Y, pa.pal, sb] : [xa, Y, pb.pal, sa]; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + t * .3; dot(g, i % 3 ? col.m : col.l, cx + Math.cos(a) * sz * 1.08, cy + Math.sin(a) * sz * 1.08, 4, .6 * act, .35); } }
    layered(g, h => { ma.draw(h, t, xa, Y, sa, pa ? tint(pa.pal, ta, tk) : null); mb.draw(h, t, xb, Y, sb, pb ? tint(pb.pal, tb, tk) : null); });
    if (WA) WA.ring(g, t, xa, Y + sa * .55, sa, .6); if (WB) WB.ring(g, t, xb, Y + sb * .55, sb, .6);
    if (type === '生') { const [x1, x2, col] = fromA ? [xa, xb, pa.pal] : [xb, xa, pb.pal];
      for (const s of stream) { const k = (s.k + t * s.v) % 1, x = x1 + (x2 - x1) * k, y = Y - Math.sin(k * Math.PI) * 220 + s.off * Math.sin(k * Math.PI); dot(g, s.w < .5 ? col.m : col.l, x, y, s.rad, .7 * act * Math.sin(k * Math.PI), .35); } }
    if (type === '沖') for (const s of sparks) { const k = (t / s.life + s.ph) % 1, a = act * Math.sin(k * Math.PI); dot(g, s.w < .5 ? pa.pal.l : pb.pal.l, 500 + Math.cos(s.a) * s.sp * k, Y - 40 + Math.sin(s.a) * s.sp * k * .7, s.rad * (1 - k * .5), a * .85, .4); }
    if (born && act > .02) { dot(g, ST[MAIN_OF_EL[rel.into]][1], 500, 1010, 260 * act, .25 * act, .05); g.save(); g.globalAlpha = act; born.draw(g, t, 500, 1010, 175 * (.4 + .6 * act), bornPal); g.restore();
      for (let i = 0; i < 40; i++) { const k = (t * .2 + i / 40) % 1, fx = i % 2 ? xa : xb; dot(g, i % 2 ? pa.pal.l : pb.pal.l, fx + (500 - fx) * k, Y + (1010 - Y) * k - Math.sin(k * Math.PI) * 60, 3, .6 * act * Math.sin(k * Math.PI), .4); } }
    if (pa) signature(g, pa, 130, 1330, 240); if (pb) signature(g, pb, 630, 1330, 240);
    finish(g);
  } };
}

/** fit the sheet into a canvas and keep drawing while `on()` is true (at most 30 fps: these are paintings, not games). → stop() */
export function run(canvas, art, on = () => true) {
  const g = canvas.getContext('2d'); let live = true, lastT = 0; const t0 = performance.now();
  const frame = now => { if (!live) return; if (on() && now - lastT > 30) { lastT = now; const k = canvas.width / PW; g.setTransform(k, 0, 0, k, 0, 0); art.draw(g, (now - t0) / 1000); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame); return () => { live = false; };
}
/** a still of the artwork at print size, with its wall label underneath → canvas */
export function printOf(art, label, { w = 1500, t = 7.3 } = {}) {
  const k = w / PW, foot = 260 * k, c = document.createElement('canvas'); c.width = w; c.height = Math.round(PH * k + foot); const g = c.getContext('2d');
  g.fillStyle = DARK ? '#05060a' : `rgb(${PAPER})`; g.fillRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0); art.draw(g, t); g.setTransform(1, 0, 0, 1, 0, 0);
  const ink2 = DARK ? '#F3F0E8' : '#141824', L = 80 * k, y0 = PH * k + 30 * k;
  const serif = label.cjk ? `"Noto Serif TC", "Noto Serif KR", "AppleMyungjo", "Songti TC", serif` : `"Instrument Serif", Georgia, serif`, it = label.cjk ? '' : 'italic ';
  g.fillStyle = ink2; g.textAlign = 'left'; g.font = `${it}${label.cjk ? 64 : 80}px ${serif}`.replace(/(\d+)px/, (_, n) => n * k + 'px'); g.fillText(label.title || '', L, y0 + 70 * k);
  let fs = (label.cjk ? 28 : 36) * k; g.font = `${it}${fs}px ${serif}`; while (g.measureText(label.line || '').width > c.width - 2 * L && fs > 14 * k) { fs -= k; g.font = `${it}${fs}px ${serif}`; }
  g.globalAlpha = .8; g.fillText(label.line || '', L, y0 + 122 * k);
  g.globalAlpha = .6; g.font = `500 ${19 * k}px "IBM Plex Mono", monospace`; g.fillText(label.sub || '', L, y0 + 170 * k);
  g.textAlign = 'right'; g.fillText(label.right || '', c.width - L, y0 + 170 * k); g.globalAlpha = 1;
  return c;
}
