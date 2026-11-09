// CLOSER — Version NEW: one visitor's world character, drawn alone (the phone page, cards).
// Copied from design/version-new/world-proto.html (drawElementFace verbatim; FORM, PATTERN and the figure simplified for a still portrait).
// No dependencies but saju.js. Every particle is a soft sprite: no hard edges, nothing obviously large.
import { SAJU } from './saju.js';

const TAU = Math.PI * 2;
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export const P = { '甲': [158, 52, 46], '乙': [96, 52, 58], '丙': [8, 84, 60], '丁': [26, 92, 64], '戊': [40, 86, 56], '己': [46, 78, 64], '庚': [212, 30, 62], '辛': [36, 62, 72], '壬': [202, 70, 52], '癸': [186, 66, 62] };
const EL = { '甲': 'wood', '乙': 'wood', '丙': 'fire', '丁': 'fire', '戊': 'earth', '己': 'earth', '庚': 'metal', '辛': 'metal', '壬': 'water', '癸': 'water' };
const GEN = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const light = (c, d) => [c[0], c[1], Math.min(92, c[2] + d)], deep = c => [c[0], c[1] * .55, c[2] * .55];
const dotC = new Map();
function sprite(c, hard) {
  const k = Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + hard; let cv = dotC.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, hsl(c[0], c[1], c[2], 1)); gr.addColorStop(Math.min(.3, hard), hsl(c[0], c[1], c[2], .7)); gr.addColorStop(1, hsl(c[0], c[1], c[2], 0)); g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
  if (dotC.size > 2000) dotC.clear(); dotC.set(k, cv); return cv; }
function dot(g, c, x, y, r, a = 1, hard = .25) { if (a <= .003 || r <= 0) return; const k = g.globalAlpha; g.globalAlpha = Math.min(1, a) * k; g.drawImage(sprite(c, hard), x - r, y - r, 2 * r, 2 * r); g.globalAlpha = k; }
const ELEV = 50 * Math.PI / 180, SQ = Math.sin(ELEV), UP = Math.cos(ELEV);
function dotE(g, c, x, y, rx, ry, a = 1) { const k = g.globalAlpha; g.globalAlpha = Math.min(1, a) * k; g.drawImage(sprite(c, .22), x - rx, y - ry, 2 * rx, 2 * ry); g.globalAlpha = k; }

// ═══ the element face (verbatim from world-proto.html) ═══
const FACE_SPRITES = new Map();
function faceSprite(h, s, l) {   // a soft round dot, cached per colour; no hard edge
  const k = h + ',' + s + ',' + l; if (FACE_SPRITES.has(k)) return FACE_SPRITES.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, `hsla(${h},${s}%,${l}%,1)`); gr.addColorStop(.28, `hsla(${h},${s}%,${l}%,.75)`); gr.addColorStop(1, `hsla(${h},${s}%,${l}%,0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 48, 48); FACE_SPRITES.set(k, c); return c;
}
function faceDot(g, c, x, y, r, a) { if (a <= 0 || r <= 0) return; const k = g.globalAlpha; g.globalAlpha = k * Math.min(1, a); g.drawImage(faceSprite(c[0], c[1], c[2]), x - r, y - r, r * 2, r * 2); g.globalAlpha = k; }
const FACE_COL = { '甲': [158, 52, 46], '乙': [96, 52, 58], '丙': [8, 84, 60], '丁': [26, 92, 64], '戊': [40, 86, 56], '己': [46, 78, 64], '庚': [212, 30, 62], '辛': [336, 40, 80], '壬': [210, 72, 44], '癸': [192, 62, 70] };
function drawElementFace(g, stem, x, y, r, t, alpha = 1) {
  const c = FACE_COL[stem], L = (d) => [c[0], c[1], Math.min(94, c[2] + d)], a = alpha, ph = (x * .013 + y * .007);
  faceDot(g, L(14), x, y, r * 2.1, .28 * a);                                  // the soft glow every face sits in
  switch (stem) {
    case '甲': {  // a green bud of light, two small leaves breathing
      for (let i = 0; i < 6; i++) faceDot(g, i < 3 ? c : L(14), x, y + r * (.55 - i * .26), r * (.62 - i * .06), .55 * a);
      const f = Math.sin(t * 2 + ph) * .12; faceDot(g, L(8), x - r * (.7 + f), y - r * .1, r * .42, .5 * a); faceDot(g, L(8), x + r * (.7 + f), y - r * .25, r * .42, .5 * a); break; }
    case '乙': {  // a curling leaf
      for (let i = 0; i < 9; i++) { const u = i / 8, an = u * 4.2 + t * .6 + ph, rr = r * (.85 - u * .55); faceDot(g, i % 3 ? c : L(16), x + Math.cos(an) * rr, y + Math.sin(an) * rr * .9, r * (.36 - u * .14), .6 * a); } break; }
    case '丙': {  // a flickering red-orange gradient flame
      const fl = (k) => Math.sin(t * 9 + k + ph) * .12 + Math.sin(t * 13.7 + k * 2) * .06;
      faceDot(g, [4, 82, 54], x + r * fl(0) * .5, y + r * .25, r * .95, .7 * a);
      faceDot(g, [14, 92, 60], x + r * fl(1) * .7, y - r * .15, r * .78, .7 * a);
      faceDot(g, [26, 96, 66], x + r * fl(2), y - r * .55, r * .56, .75 * a);
      faceDot(g, [44, 98, 76], x + r * fl(3) * 1.3, y - r * .9, r * .34, .8 * a);
      for (let i = 0; i < 4; i++) { const u = ((t * .9 + i / 4 + ph) % 1); faceDot(g, [30, 96, 70], x + Math.sin(i * 2.1 + t * 3) * r * .4, y - r * (.6 + u * 1.2), r * .12 * (1 - u), .7 * (1 - u) * a); } break; }
    case '丁': {  // a small candle flame, steady at the base
      const fl = Math.sin(t * 8 + ph) * .08; faceDot(g, [20, 90, 58], x, y + r * .2, r * .55, .6 * a);
      faceDot(g, [30, 96, 66], x + r * fl, y - r * .2, r * .42, .75 * a); faceDot(g, [44, 98, 80], x + r * fl * 1.6, y - r * .6, r * .24, .85 * a); faceDot(g, [48, 100, 94], x, y, r * .16, .9 * a); break; }
    case '戊': {  // a warm ochre stone glow
      faceDot(g, c, x - r * .35, y + r * .25, r * .6, .6 * a); faceDot(g, c, x + r * .35, y + r * .25, r * .6, .6 * a); faceDot(g, L(10), x, y - r * .3, r * .62, .65 * a); faceDot(g, L(26), x, y, r * .3, .5 * a); break; }
    case '己': {  // a soft wheat-gold haze with drifting motes
      faceDot(g, c, x, y, r * .95, .5 * a); faceDot(g, L(18), x, y - r * .1, r * .5, .45 * a);
      for (let i = 0; i < 5; i++) { const an = i * 1.26 + t * .4 + ph; faceDot(g, L(22), x + Math.cos(an) * r * 1.1, y + Math.sin(an) * r * .7, r * .13, .7 * a); } break; }
    case '庚': {  // a pale silver facet glow, one glint going round
      faceDot(g, L(10), x, y, r * .55, .55 * a);
      for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + Math.PI / 6; faceDot(g, i % 2 ? c : L(20), x + Math.cos(an) * r * .72, y + Math.sin(an) * r * .72, r * .26, .6 * a); }
      const gl = t * 1.2 + ph; faceDot(g, [210, 30, 96], x + Math.cos(gl) * r * .72, y + Math.sin(gl) * r * .72, r * .2, .9 * a); break; }
    case '辛': {  // a pink-white jewel with a soft four-way sparkle
      faceDot(g, L(8), x, y, r * .45, .8 * a); faceDot(g, [40, 80, 96], x, y, r * .2, .95 * a);
      const tw = .5 + .5 * Math.sin(t * 3 + ph);
      for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + .3; for (let k = 1; k <= 3; k++) faceDot(g, [36, 70, 92], x + Math.cos(an) * r * k * .32, y + Math.sin(an) * r * k * .32, r * (.16 - k * .03), (.8 - k * .2) * tw * a); } break; }
    case '壬': {  // a deep blue orb, a wave band turning across it
      faceDot(g, c, x, y, r * .85, .7 * a);
      for (let i = 0; i < 9; i++) { const u = i / 8 - .5, w = Math.sin(u * 6 + t * 2 + ph) * r * .22; faceDot(g, L(28), x + u * r * 1.5, y + w, r * .16, .7 * a); } break; }
    case '癸': {  // a pale blue dew drop, now and then a drip
      faceDot(g, c, x, y + r * .25, r * .62, .7 * a); faceDot(g, c, x, y - r * .2, r * .38, .65 * a); faceDot(g, c, x, y - r * .55, r * .2, .6 * a);
      faceDot(g, [190, 40, 94], x - r * .18, y + r * .05, r * .14, .9 * a);
      const u = ((t * .35 + ph) % 1); if (u > .6) faceDot(g, c, x, y + r * (.9 + (u - .6) * 3), r * .12, (1 - u) * 2 * a); break; }
  }
}
export { drawElementFace };

const YIN = { '乙': 1, '丁': 1, '己': 1, '辛': 1, '癸': 1 };
const TREE = [[-1, .34, .32, .45, .35], [1, .43, .36, .3, .45], [-1, .57, .26, .55, .5], [1, .66, .22, .25, .7], [-1, .76, .15, .2, .9]];   // 甲's boughs: side, height, length, bend, lift
const FORM = {   // a point of the body in unit height (feet 0, up negative). Smoothed: no spikes.
  // 甲 a tree (Hayeon, 9 Nov: no bulge under the head — branches): a slim trunk with a slight sway, five boughs at uneven heights, each curving out
  // and up and bending its own way, a twig here and there, leaves gathered at the tips around the head. Points stay soft particles along curves.
  '甲': r => { const q = r();
    if (q < .32) { const v = r() * .86, w = .03 + .05 * Math.pow(1 - v, 4); return [(r() * 2 - 1) * w + .025 * Math.sin(v * 5.5), -v]; }
    const [side, h0, L, bend, lift] = TREE[Math.floor(r() * TREE.length)], u = Math.sqrt(r()), j = (r() * 2 - 1) * .01;
    const bx = .025 * Math.sin(h0 * 5.5); let x = bx + side * L * u * (1 - .3 * u), y = -(h0 + L * (lift * u + bend * u * u));
    if (q > .9 && u > .45) { const t = r(); x += side * t * .07 * (.4 + r() * .4); y -= t * .08; }   // a twig, out and up
    else if (u > .78 && r() < .55) { const a = r() * TAU, d = Math.sqrt(r()) * .065; x += Math.cos(a) * d; y += Math.sin(a) * d * .75; }   // leaves at the tip
    return [x + j, y + j]; },
  '乙': r => { if (r() < .2) { const s = r() < .5 ? -1 : 1, a = r() * TAU, d = Math.sqrt(r()) * .07; return [s * .12 + Math.cos(a) * d, -(.42 + (s > 0 ? .18 : 0)) + Math.sin(a) * d]; } const v = r() * .8; return [.06 * Math.sin(v * 7) + (r() * 2 - 1) * .055, -v]; },
  '丙': r => { const a = r() * TAU, d = Math.pow(r(), .55) * .25; return [Math.cos(a) * d, -.4 + Math.sin(a) * d * 1.05]; },
  '丁': r => { const v = r() * .82, k = v / .82, w = .15 * Math.sqrt(Math.max(0, k * (1 - k))) * 2 * (1 - k * .4); return [(r() * 2 - 1) * w, -v]; },
  '戊': r => { const v = r() * .6, k = v / .6, w = .27 * (1 - k) * (1 - k * .15) + .03 * Math.sin(k * Math.PI); return [(r() * 2 - 1) * w, -v]; },
  '己': r => { const v = r() * .48, k = v / .48; return [(r() * 2 - 1) * .29 * Math.sqrt(1 - k * k), -v]; },
  '庚': r => { const v = r() * .78, k = v / .78, w = .15 * (k > .82 ? Math.sqrt(1 - ((k - .82) / .18) ** 2) : 1); return [(r() * 2 - 1) * w, -v]; },
  '辛': r => { const v = r() * .82, k = v / .82, w = .17 * Math.pow(1 - Math.abs(2 * k - 1), .8); return [(r() * 2 - 1) * w, -v]; },
  '壬': r => { const v = r() * .78, w = .11 + .035 * Math.sin(v * 6); return [(r() * 2 - 1) * w + (v > .6 ? (v - .6) * .9 : 0), -v]; },
  '癸': r => { const v = r() * .76, k = v / .76, w = .16 * (k < .4 ? Math.sqrt(1 - ((.4 - k) / .4) ** 2) : (1 - k) / .6); return [(r() * 2 - 1) * Math.max(.012, w), -v]; },
  grey: r => { const v = r() * .78, k = v / .78, w = .1 * Math.sqrt(1 - Math.pow(Math.abs(2 * k - 1), 6)) + .02; return [(r() * 2 - 1) * w, -v]; },
};
const TOP = { '甲': .86, '乙': .82, '丙': .67, '丁': .84, '戊': .62, '己': .5, '庚': .8, '辛': .84, '壬': .8, '癸': .78, grey: .8 };
const PATTERN = { wood: (x, y) => Math.floor(x * 44 + 10) % 2 === 0, fire: (x, y, k) => k < .22, earth: (x, y) => Math.floor(-y * 26) % 2 === 0,
  metal: (x, y) => (Math.floor(x * 30 + 10) + Math.floor(-y * 30)) % 2 === 0, water: (x, y) => Math.floor((-y + .03 * Math.sin(x * 40)) * 24) % 2 === 0 };

const mainOf = b => SAJU.HIDDEN[b][SAJU.HIDDEN[b].length - 1];

// TERM_COL and envFloor: copied from js/world-new-art.js (itself from js/camera-aura.js TERM) — keep in step.
const TERM_COL = [[[150, 22, 82], [40, 18, 74]], [[160, 30, 78], [120, 20, 70]], [[140, 42, 70], [110, 34, 62]], [[120, 40, 76], [96, 40, 64]], [[150, 48, 78], [110, 46, 62]], [[100, 40, 72], [48, 44, 62]],
  [[60, 60, 76], [30, 60, 66]], [[40, 72, 74], [30, 66, 64]], [[20, 78, 70], [36, 70, 62]], [[8, 80, 64], [30, 82, 60]], [[10, 70, 62], [34, 72, 64]], [[4, 70, 57], [34, 80, 72]],
  [[36, 60, 70], [42, 50, 62]], [[44, 50, 78], [40, 40, 68]], [[48, 20, 90], [40, 20, 78]], [[44, 40, 82], [36, 40, 68]], [[210, 16, 82], [30, 24, 66]], [[214, 18, 86], [26, 18, 62]],
  [[214, 22, 72], [220, 14, 54]], [[206, 30, 80], [214, 18, 64]], [[214, 40, 56], [220, 30, 40]], [[224, 42, 32], [226, 36, 22]], [[222, 34, 26], [220, 30, 18]], [[220, 30, 18], [160, 30, 24]]];
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k].map(Math.round);
const seasonCol = (env, fb) => { if (!env || env.term == null) return fb; const c = TERM_COL[env.term][0]; return [c[0], Math.max(c[1], 58), Math.min(70, Math.max(c[2], 60))]; };   // 月支 as its season (10:37)
function envFloor(g, env, x, y, R, a, t = 0) {
  const fd = (c, X, Y, r, al, hd) => dotE(g, c, X, Y, r, r * SQ, al, hd);
  const tc = env.term != null ? TERM_COL[env.term] : null, mc = P[env.month];
  const lift = c => [c[0], Math.max(c[1], 58), Math.min(70, Math.max(c[2], 60))];   // (10:41) projection: saturated, never washed out   // winter terms are dark on the camera; lifted for the paper floor
  // (10:34, Hayeon) one clear reading: the wide spotlight is the month branch (月支); the day branch (日支) is the aura low on the body and the
  // small circle at the feet (drawn with the body); everything else — the season and the year branch — is small circles of particles around
  // the edge, the season to the left behind, the year branch to the right behind. Each circle sits on a little paper light (10:29).
  const PAPER = [44, 30, 95];
  // 月支 as its season's qi (10:37, Hayeon: 未 in summer is red earth, not plain yellow) — so the spotlight takes the solar term's colours,
  // the same as the camera's whole background; without a birthday it is the month's own stem colour
  if (tc) { fd(lift(tc[0]), x, y, R * 2.4, .78 * a, .3); fd(lift(tc[1]), x, y, R * 1.5, .5 * a, .2); }   // a coloured coin of light, like the poster's discs (10:41)
  else fd(mc, x, y, R * 2.4, .72 * a, .3);
  if (env.side) { fd(PAPER, x, y, R * .95, .35 * a, .2); fd(P[env.side], x, y, R * .85, .7 * a, .3); }   // 日支: the small circle at the feet
  // (10:38) one soft blurred circle each, drifting gently — no clusters
  const orbAt = (c, an, ph) => { const bob = Math.sin(t * .8 + ph) * R * .1, cx = x + Math.cos(an) * R * 2.3, cy = y + Math.sin(an) * R * 2.3 * SQ - R * .35 + bob;
    dot(g, c, cx, cy, R * .3, .5 * a, .05); };
  if (env.back) { orbAt(P[env.back], Math.PI * 1.1, 0); orbAt(P[env.back], Math.PI * 1.9, 2.1); }   // 年支: a soft circle floating at each side, behind
}
/** a person to draw, from the phone's state: { stem } and, with a birthday, { chart } (year/month/day pairs, useful) */
export function personFrom({ stem = null, chart = null, seed = 7 } = {}) {
  const full = !!(chart && chart.day && chart.month && chart.year && chart.month[1]), kept = !full && !!(chart && chart.kept);   // kept: a permanent link, stems only (js/keep.js)
  const day = full || kept ? chart.day[0] : (stem || '甲'), month = full ? mainOf(chart.month[1]) : day;
  const tier = !full ? 1 : EL[month] === EL[day] ? 2 : GEN[EL[month]] === EL[day] ? 1 : 0;
  const r = rng(seed * 7919 + 13);
  // the camera's environment under the feet (as in the world): the solar term, the month branch, the day branch at the sides, the year branch behind.
  // A kept link carries no branches (js/keep.js): then chart.floor = { month } and only the term and the ground are drawn.
  const ti = chart && chart.term ? (Number.isInteger(chart.term) ? chart.term : chart.term.i) : null;
  const env = { term: Number.isInteger(ti) ? ti : null, month: full ? month : (kept && chart.floor) || day,
    side: full && chart.day[1] ? mainOf(chart.day[1]) : null, back: full && chart.year[1] ? mainOf(chart.year[1]) : null };
  return { day, month: env.month, env, mstem: full || kept ? chart.month[0] : day, year: full || kept ? chart.year[0] : day, guard: (chart && chart.useful) || day, tier: kept && chart.tier != null ? chart.tier : tier, seed, wide: r(), tall: r(),
    rise: Array.from({ length: 24 }, () => [r() * 2 - 1, r(), r() * 2 + 2, r()]), side: r() < .5 ? -1 : 1, ph: r() * 6 };
}
const BU = 120, BW = 90, BH = 140;
function bodyBitmap(p, scale) {
  const key = 'b' + scale; p.bmp = p.bmp || {}; if (p.bmp[key]) return p.bmp[key];
  const c = document.createElement('canvas'); c.width = Math.ceil(BW * scale); c.height = Math.ceil(BH * scale); const g = c.getContext('2d'); g.scale(scale, scale);
  // drawn large (the phone), the body gets more, finer points — never bigger dots (particles stay fine when it is shown big)
  const fine = Math.max(1, Math.min(3.2, scale * .8)), r = rng(p.seed + 3), f = FORM[p.day], k = YIN[p.day] ? .9 : 1, sx = .9 + p.wide * .25, sy = .9 + p.tall * .2;
  const n = Math.min(3200, Math.round((YIN[p.day] ? 260 : 230) * fine * fine)), rad = 3.6 / fine, pat = PATTERN[EL[p.year]];
  const cloth = deep(P[p.year]), trim = light(seasonCol(p.env, P[p.month]), 6);
  for (let i = 0; i < n; i++) { const [x, y] = f(r), on = pat(x, y, r()); dot(g, on ? trim : cloth, BW / 2 + x * k * sx * BU, BH - 6 + y * k * sy * BU, rad, .9, .22); }
  p.bmp[key] = c; p.headU = -(TOP[p.day] * k * sy + .1); return c;
}
/**
 * Draw one character standing at (x, y) (feet), `size` = body height in px, at time t (s). opts.dance: 0…1 bounce.
 */
export function drawAvatar(g, p, x, y, size, t, opts = {}) {
  const H = size, el = EL[p.day], ph = t + p.ph, tier = p.tier, R = H * .38;
  let bob = 0, sx = 1, sy = 1, skew = 0;
  if (el === 'fire') bob = Math.abs(Math.sin(ph * 6)) * .03; if (el === 'metal') bob = Math.pow(Math.abs(Math.sin(ph * 3.2)), 3) * .07;
  if (el === 'earth') { sy = 1 - .05 * Math.abs(Math.sin(ph * 3)); sx = 2 - sy; } if (el === 'wood') skew = Math.sin(ph * 1.8) * .06; if (el === 'water') skew = Math.sin(ph * 3) * .04;
  if (opts.dance) bob += Math.abs(Math.sin(t * 7)) * .12 * opts.dance;
  // the floor: the camera's environment (the solar term wide, branches around, the month underfoot), the self's light at its centre
  envFloor(g, p.env || { term: null, month: p.month }, x, y, R * .62, 1, t); if (!p.env || !p.env.side) dotE(g, light(P[p.day], 10), x, y, R * .55, R * .55 * SQ, .45);
  // the self's aura around the body, by season
  dotE(g, light(P[p.day], 6), x, y - H * .62, H * (.62 + tier * .16) * (.5 + tier * .08), H * (.62 + tier * .16) * .82, .2 + tier * .2);   // 日干 around the head and chest
  if (p.env && p.env.side) dotE(g, light(P[p.env.side], 4), x, y - H * .2, H * .28, H * .26, .18 + tier * .17);   // 日支: the aura low on the body (10:34)
  // the body
  const scale = Math.max(.5, Math.min(4, (H / BU) * 1.2)), bmp = bodyBitmap(p, scale), s2 = H / BU;
  g.save(); g.translate(x, y - bob * H); g.transform(sx, 0, -skew, sy, 0, 0); g.scale(s2, s2); g.drawImage(bmp, -BW / 2, -BH + 6, BW, BH); g.restore();
  // the face: the day stem's element
  const hu = p.headU ?? -.88, hx = x - hu * skew * H, hy = y + hu * H * sy - bob * H;
  drawElementFace(g, p.day, hx, hy, H * .1 * (1 + tier * .12), t, .75 + tier * .12);
  // rising light of the self
  for (let i = 0; i < 6 + tier * 5; i++) { const [ox, ph2, life, w] = p.rise[i % p.rise.length], u = ((t / life + ph2 + i * .13) % 1), bx = x + ox * H * .17, by = y - H * (.15 + w * .7);
    let px = bx, py = by; if (el === 'wood') { py -= u * H * .6; px += Math.sin(u * 5 + ph2 * 9) * H * .03; } if (el === 'fire') { py -= u * u * H * .7; px += Math.sin(t * 6 + ph2 * 9) * H * .015; }
    if (el === 'water') { py += u * H * .35; px += ox * u * H * .1; } if (el === 'earth') { py += u * (y - by); px += ox * Math.sin(u * Math.PI) * H * .07; } if (el === 'metal') { px = x + ox * H * .17 * (1 + (1 - u) * .9); py = by - (1 - u) * H * .04; }
    dot(g, tier === 0 && i % 2 ? seasonCol(p.env, P[p.month]) : w < .3 ? P[p.day] : light(P[p.day], 14), px, py, H * .013 * (1 - u * .4), Math.sin(u * Math.PI) * .8, .2); }
  // the familiar (month stem) beside, the satellite (useful element) circling
  const fa = ph * 1.3, mx = x + (p.side * .27 + Math.cos(fa) * .03) * H, my = y - (.5 + Math.sin(fa) * .05 + bob) * H;
  dot(g, light(P[p.mstem], 12), mx, my, H * .04, .35); dot(g, P[p.mstem], mx, my, H * .016, .9);
  const ga = t * .5 + p.ph, gx = x + Math.cos(ga) * R * 1.1, gy = y - H * .72 + Math.sin(ga) * R * 1.1 * SQ;
  dot(g, light(P[p.guard], 12), gx, gy, H * .05, .3); dot(g, P[p.guard], gx, gy, H * .02, .85);
}
/** keeps drawing a character into a canvas (paper ground). Returns { stop(), dance(sec) }. */
export function animateAvatar(canvas, p, { paper = '#F6F4EF' } = {}) {
  const g = canvas.getContext('2d'); let on = true, danceUntil = 0; const t0 = performance.now();
  const frame = now => { if (!on) return; const t = (now - t0) / 1000, W = canvas.width, Hh = canvas.height;
    g.fillStyle = paper; g.fillRect(0, 0, W, Hh); drawAvatar(g, p, W / 2, Hh * .82, Hh * .6, t, { dance: t < danceUntil ? 1 : 0 }); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  return { stop() { on = false; }, dance(sec = 5) { danceUntil = (performance.now() - t0) / 1000 + sec; } };
}
