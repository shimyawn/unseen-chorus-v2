// Unseen Chorus — Version B: what two spirits do to each other, drawn. One small animated illustration for each of
// the 15 element relations, shared by both screens: 상생 (A feeds B), 상극 (A overcomes B), 비화 (the same kind).
// Plays once in about 2.6 s, clear as a game effect. Everything is drawn in code: no image files.
// Local space: giver on the left, receiver on the right, x −1…1, ground at y = GROUND, sky up (negative y).
import { STEM, GENERATES, CONTROLS } from './elements.js';
import { mulberry, curveThrough, blobPts } from './hand.js';

export const ART_SEC = 2.6;
const GROUND = .62, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (k, a, b) => clamp((k - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eOut = u => 1 - (1 - u) * (1 - u), eIn = u => u * u, eIO = u => u * u * (3 - 2 * u);
const pop = u => { const v = clamp(u); return v < .6 ? eOut(v / .6) * 1.25 : lerp(1.25, 1, (v - .6) / .4); };

export const PAL = {
  wood: { leaf: '#5fae4c', dark: '#3c8a3d', light: '#93d36c', bark: '#8f5e36', barkD: '#6a4326', cut: '#ecc98f' },
  fire: { out: '#ee4b2a', mid: '#ff9b2d', core: '#ffe680', ember: '#ffb347', char: '#3a2d28' },
  earth: { a: '#c48d48', b: '#9d6c34', c: '#e0b878', rock: '#7f5529', dust: '#d9bb8c' },
  metal: { a: '#d8dfe7', b: '#98a5b3', c: '#ffffff', dark: '#5f6c7a', hot: '#ff7a2c', glow: '#ffd27a' },
  water: { a: '#4aa9ea', b: '#2776c6', c: '#c2ebff', foam: '#eefaff' },
  steam: '#eef2f4',
};

// ───────────────────────── small drawing kit ─────────────────────────
function style(g, ink, lw){ g.strokeStyle = ink; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; }
const fs = (g, S, fill, stroke = true) => { if (fill){ g.fillStyle = fill; g.fill(); } if (stroke){ style(g, S.ink, S.lw); g.stroke(); } };
function blob(g, S, x, y, rx, ry, fill, seed, jit = .14){ const pts = blobPts(x, y, rx, ry, 9, jit, mulberry(seed)); g.beginPath(); curveThrough(g, pts, true); g.closePath(); fs(g, S, fill); }
function poly(g, S, pts, fill){ g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); fs(g, S, fill); }
function line(g, S, x1, y1, x2, y2, col, w){ style(g, col || S.ink, w || S.lw); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

function ground(g, S, x0 = -1.05, x1 = 1.05){ style(g, S.ink, S.lw * .9); g.globalAlpha *= .7; g.beginPath(); g.moveTo(x0, GROUND); g.quadraticCurveTo((x0 + x1) / 2, GROUND + .012, x1, GROUND); g.stroke(); g.globalAlpha /= .7; }
function trunk(g, S, x, y, h, w, lean = 0){ poly(g, S, [[x - w, y], [x - w * .55 + lean, y - h], [x + w * .55 + lean, y - h], [x + w, y]], PAL.wood.bark); line(g, S, x - w * .2, y - h * .2, x - w * .1 + lean * .5, y - h * .7, PAL.wood.barkD, S.lw * .8); }
function crown(g, S, x, y, r, seed = 3){ const L = PAL.wood; blob(g, S, x - r * .62, y + r * .15, r * .68, r * .6, L.dark, seed); blob(g, S, x + r * .62, y + r * .15, r * .68, r * .6, L.dark, seed + 1); blob(g, S, x, y - r * .32, r * .8, r * .72, L.leaf, seed + 2); blob(g, S, x - r * .2, y - r * .5, r * .34, r * .26, L.light, seed + 3, .1); }
function tree(g, S, x, y, h, lean = 0, grow = 1, seed = 3){ if (grow <= 0) return; const H = h * grow; trunk(g, S, x, y, H * .62, h * .085 * Math.max(.5, grow), lean); crown(g, S, x + lean, y - H * .72, h * .36 * grow, seed); }
function flame(g, S, x, y, h, t, seed = 0){
  if (h < .02) return; const w = h * .44, f = (q, sw, c) => { const hh = h * q, ww = w * q, sway = Math.sin(t * 13 + seed) * ww * .22, sw2 = Math.sin(t * 19 + seed * 2) * ww * .12;
    g.beginPath(); g.moveTo(x - ww, y); g.bezierCurveTo(x - ww * 1.2, y - hh * .38, x - ww * .25 + sw2, y - hh * .55, x + sway, y - hh); g.bezierCurveTo(x + ww * .34 + sw2, y - hh * .62, x + ww * 1.2, y - hh * .36, x + ww, y); g.quadraticCurveTo(x, y + ww * .2, x - ww, y); g.closePath(); fs(g, S, c, sw); };
  f(1, true, PAL.fire.out); f(.68, false, PAL.fire.mid); f(.38, false, PAL.fire.core);
}
function drop(g, S, x, y, r, c){ g.beginPath(); g.moveTo(x, y - r * 1.7); g.bezierCurveTo(x + r * .4, y - r * .9, x + r, y - r * .35, x + r, y + r * .1); g.bezierCurveTo(x + r, y + r * .75, x + r * .45, y + r, x, y + r); g.bezierCurveTo(x - r * .45, y + r, x - r, y + r * .75, x - r, y + r * .1); g.bezierCurveTo(x - r, y - r * .35, x - r * .4, y - r * .9, x, y - r * 1.7); g.closePath(); fs(g, S, c || PAL.water.a); blob(g, { ...S, ink: 'transparent' }, x - r * .35, y + r * .05, r * .2, r * .3, PAL.water.c, 5, .05); }
function axe(g, S, x, y, ang, len){ g.save(); g.translate(x, y); g.rotate(ang); poly(g, S, [[-.028, 0], [-.024, -len], [.024, -len], [.028, 0]], PAL.wood.bark); const M = PAL.metal, hx = .02;
  g.beginPath(); g.moveTo(hx, -len * .98); g.bezierCurveTo(.1, -len * 1.0, .17, -len * 1.1, .26, -len * 1.14); g.bezierCurveTo(.3, -len * .96, .3, -len * .76, .26, -len * .64); g.bezierCurveTo(.17, -len * .68, .1, -len * .76, hx, -len * .76); g.closePath(); fs(g, S, M.a);
  g.beginPath(); g.moveTo(.26, -len * 1.14); g.bezierCurveTo(.3, -len * .96, .3, -len * .76, .26, -len * .64); g.lineTo(.205, -len * .7); g.bezierCurveTo(.235, -len * .82, .235, -len * .96, .205, -len * 1.07); g.closePath(); fs(g, S, M.c, false); g.restore(); }
function sword(g, S, x, y, ang, len, heat = 0, droop = 0){ g.save(); g.translate(x, y); g.rotate(ang); const M = PAL.metal, w = .05, tipX = droop * len * .62, tipY = -len * (1 - droop * .42);
  const grad = g.createLinearGradient(0, 0, tipX, tipY); grad.addColorStop(0, M.a); grad.addColorStop(clamp(1 - heat * 1.1, 0, .98), M.a); grad.addColorStop(clamp(1 - heat * .6, .01, .99), M.hot); grad.addColorStop(1, heat > .02 ? M.glow : M.c);
  g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * .8 + tipX * .2, -len * .62, tipX - w * .1, tipY + .05); g.lineTo(tipX, tipY); g.lineTo(tipX + w * .1, tipY + .05); g.quadraticCurveTo(w * .8 + tipX * .35, -len * .55, w, 0); g.closePath(); fs(g, S, grad);
  style(g, S.ink, S.lw * .6); g.globalAlpha *= .5; g.beginPath(); g.moveTo(0, -.02); g.quadraticCurveTo(tipX * .22, -len * .6, tipX, tipY + .08); g.stroke(); g.globalAlpha /= .5;
  poly(g, S, [[-.15, 0], [.15, 0], [.13, .045], [-.13, .045]], M.b); poly(g, S, [[-.032, .045], [.032, .045], [.028, .2], [-.028, .2]], PAL.wood.barkD); g.restore(); }
function ingot(g, S, x, y, w, shine = 0, seed = 0){ const h = w * .42, M = PAL.metal; poly(g, S, [[x - w, y], [x - w * .72, y - h], [x + w * .72, y - h], [x + w, y]], M.b); poly(g, S, [[x - w * .72, y - h], [x - w * .46, y - h * 1.5], [x + w * .46, y - h * 1.5], [x + w * .72, y - h]], M.a); line(g, S, x - w * .34, y - h * 1.25, x + w * .1, y - h * 1.25, M.c, S.lw * 1.4); if (shine > 0) star(g, S, x + w * .4, y - h * 1.5, w * .55 * shine, seed, M.c, 4); }
function mound(g, S, x, y, w, h, seed = 1, warm = 0){ if (h <= .01) return; const E = PAL.earth; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * .72, y - h * .55, x - w * .42, y - h * .95, x - w * .08, y - h); g.bezierCurveTo(x + w * .22, y - h * 1.02, x + w * .62, y - h * .55, x + w, y); g.closePath(); const c = warm > 0 ? `color-mix(in srgb, ${PAL.fire.mid} ${Math.round(warm * 70)}%, ${E.a})` : E.a; fs(g, S, c);
  const rr = mulberry(seed); style(g, E.b, S.lw * .8); for (let i = 1; i < 4; i++){ const yy = y - h * i * .24, ww = w * (1 - i * .24); g.beginPath(); g.moveTo(x - ww * .8, yy + rr() * .02); g.quadraticCurveTo(x, yy - .02 + rr() * .04, x + ww * .7, yy + rr() * .02); g.stroke(); } for (let i = 0; i < 3; i++) blob(g, { ...S, lw: S.lw * .6 }, x + (rr() - .5) * w * 1.1, y - h * (.1 + rr() * .18), .035 + rr() * .03, .025 + rr() * .02, E.rock, seed + i); }
function star(g, S, x, y, r, seed = 0, fill = '#fff6c8', n = 8, inner = .38){ if (r <= 0) return; const pts = [], a0 = seed * 1.3; for (let i = 0; i < n * 2; i++){ const a = a0 + i / (n * 2) * TAU, q = i % 2 ? r * inner : r * (.85 + ((i * 7 + seed) % 5) * .05); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(g, S, pts, fill); }
function ring(g, S, x, y, r, c, a){ if (a <= 0) return; g.save(); g.globalAlpha *= a; style(g, c, S.lw * 1.6); g.beginPath(); g.ellipse(x, y, r, r * .45, 0, 0, TAU); g.stroke(); g.restore(); }
function burst(g, S, x, y, u, n, seed, R, draw, gravity = .5){ if (u <= 0 || u >= 1) return; const rr = mulberry(seed); g.save(); for (let i = 0; i < n; i++){ const a = rr() * TAU, q = (.45 + rr() * .55) * R, px = x + Math.cos(a) * q * eOut(u), py = y + Math.sin(a) * q * eOut(u) * .8 + gravity * u * u; g.globalAlpha = 1 - eIn(u); draw(px, py, i, rr()); } g.restore(); }
function chip(g, S, x, y, s, rot, c){ g.save(); g.translate(x, y); g.rotate(rot); poly(g, { ...S, lw: S.lw * .7 }, [[-s, -s * .4], [s, -s * .55], [s * .8, s * .45], [-s * .7, s * .5]], c); g.restore(); }
function surface(g, S, x0, x1, y, amp, t, fill, foam){ g.beginPath(); const n = 26; for (let i = 0; i <= n; i++){ const u = i / n, x = lerp(x0, x1, u), yy = y + Math.sin(u * 13 + t * 8) * amp * .5 + Math.sin(u * 5 - t * 5) * amp; i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.lineTo(x1, GROUND); g.lineTo(x0, GROUND); g.closePath(); fs(g, S, fill); if (foam){ style(g, PAL.water.foam, S.lw * 1.2); g.beginPath(); for (let i = 0; i <= n; i++){ const u = i / n, x = lerp(x0, x1, u), yy = y + Math.sin(u * 13 + t * 8) * amp * .5 + Math.sin(u * 5 - t * 5) * amp + .025; i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } }
function wave(g, S, front, height, t, dir = -1){ const x0 = dir < 0 ? 1.08 : -1.08; const top = GROUND - height, E = PAL.water; g.beginPath(); g.moveTo(x0, GROUND); g.lineTo(x0, top + Math.sin(t * 7) * .02); const crest = front - dir * .12; g.bezierCurveTo(lerp(x0, crest, .4), top + .03, lerp(x0, crest, .75), top - .04, crest, top - height * .16); g.bezierCurveTo(crest + dir * .2, top - height * .2, front + dir * .08, top + height * .22, front - dir * .1, top + height * .3); g.quadraticCurveTo(front + dir * .02, top + height * .75, front + dir * .06, GROUND); g.closePath(); fs(g, S, E.a); g.save(); g.clip(); g.fillStyle = E.b; g.fillRect(-2, top + height * .58, 4, 2); g.restore(); style(g, E.foam, S.lw * 1.4); g.beginPath(); g.moveTo(lerp(x0, crest, .5), top + .05); g.quadraticCurveTo(lerp(x0, crest, .8), top - .03, crest, top - height * .1); g.stroke(); }
function puff(g, S, x, y, r, a){ if (a <= 0) return; g.save(); g.globalAlpha *= a; blob(g, { ...S, lw: S.lw * .6 }, x, y, r, r * .8, PAL.steam, Math.floor(x * 50) + 9); blob(g, { ...S, lw: S.lw * .6 }, x + r * .7, y + r * .1, r * .6, r * .5, PAL.steam, 4); g.restore(); }
function sprout(g, S, x, y, u){ if (u <= 0) return; const h = .34 * u, W = PAL.wood; style(g, W.dark, S.lw * 1.6); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - .02, y - h * .5, x, y - h); g.stroke(); for (const d of [-1, 1]){ const lf = clamp(u * 1.5 - .4); if (lf > 0) blob(g, S, x + d * .1 * lf, y - h - .02, .11 * lf, .055 * lf, d < 0 ? W.leaf : W.light, 11 + d, .08); } }
function ember(g, S, x, y, r, c){ blob(g, { ...S, ink: 'transparent' }, x, y, r, r, c || PAL.fire.ember, 3, .2); }
function log(g, S, x, y, r, len, char = 0){ const W = PAL.wood, bark = char > 0 ? `color-mix(in srgb, ${PAL.fire.char} ${Math.round(char * 100)}%, ${W.bark})` : W.bark; g.beginPath(); g.moveTo(x - len, y - r * 2); g.lineTo(x + len, y - r * 2); g.lineTo(x + len, y); g.lineTo(x - len, y); g.closePath(); fs(g, S, bark); g.beginPath(); g.ellipse(x + len, y - r, r * .55, r, 0, 0, TAU); fs(g, S, char > .5 ? PAL.fire.char : W.cut); }

// ───────────────────────── 상생: the giver feeds the receiver ─────────────────────────
const EFFECTS = {
  // 木生火: a log rolls into a small flame, and the flame takes hold
  '木>火'(g, S, k, t){ ground(g, S); const a = eIO(seg(k, .02, .34)), grow = eOut(seg(k, .32, .7)), x = lerp(-1, .1, a);
    flame(g, S, .32, GROUND, .22 + grow * 1.05, t); log(g, S, x, GROUND, .11, .3, seg(k, .4, .85));
    burst(g, S, .25, GROUND - .3, seg(k, .34, .95), 12, 5, .55, (px, py, i, r) => ember(g, S, px, py - seg(k, .34, .95) * .7, .018 + r * .018), 0); },
  // 火生土: fire burns down, its ash falls and piles up into earth
  '火>土'(g, S, k, t){ ground(g, S); const burn = seg(k, .15, .82), h = lerp(1, .22, eIO(burn)), m = eOut(seg(k, .2, .9));
    mound(g, S, .42, GROUND, .55, m * .68, 4, 1 - seg(k, .45, 1)); flame(g, S, -.58, GROUND, h, t);
    const rr = mulberry(8); g.save(); for (let i = 0; i < 16; i++){ const u = (k * 2.3 + rr()) % 1, born = rr() * .45 + .05; if (k < born || k > .93) { rr(); continue; } const x = lerp(-.5, .1 + rr() * .7, u), y = lerp(GROUND - h * .8, GROUND - m * .55, eIn(u)) - Math.sin(u * Math.PI) * .42; g.globalAlpha = .95; blob(g, { ...S, lw: S.lw * .4 }, x, y, .022, .018, i % 3 ? '#8d8279' : PAL.earth.c, i + 2, .2); } g.restore(); },
  // 土生金: the ground cracks with light, and metal rises out of it
  '土>金'(g, S, k, t){ ground(g, S); const glow = seg(k, .12, .42), rise = eIO(seg(k, .38, .74)), land = seg(k, .74, .9), x = lerp(-.3, .55, rise), y = lerp(GROUND - .3, GROUND, rise) - Math.sin(rise * Math.PI) * .95;
    if (rise > 0) ingot(g, S, x, y, .2, land > 0 ? pop(seg(k, .74, 1)) * (1 - seg(k, .92, 1)) : 0, 2); mound(g, S, -.32, GROUND, .6, .72, 7);
    if (glow > 0){ const c = PAL.metal.glow; style(g, c, S.lw * (1.2 + glow * 1.6)); g.beginPath(); g.moveTo(-.32, GROUND - .68); g.lineTo(-.27, GROUND - .5); g.lineTo(-.37, GROUND - .36); g.lineTo(-.28, GROUND - .2); g.stroke(); }
    if (land > 0){ ring(g, S, .55, GROUND, .1 + land * .4, PAL.metal.c, 1 - land); } },
  // 金生水: cold metal gathers drops, the drops become a pool
  '金>水'(g, S, k, t){ ground(g, S); const fill = eOut(seg(k, .2, .95)), M = -.42, top = -.1;
    g.save(); g.translate(M, top); ingot(g, S, 0, 0, .3, seg(k, .05, .2) * (1 - seg(k, .2, .34)), 1); g.restore();
    if (fill > 0) surface(g, S, -.08, 1.02, GROUND - fill * .26, .012, t, PAL.water.a, true);
    for (let i = 0; i < 6; i++){ const st = .12 + i * .115, u = seg(k, st, st + .3); if (u <= 0 || u >= 1) { if (u >= 1) ring(g, S, .2 + i * .1, GROUND - fill * .24, .04 + (k - st - .3) * .9, PAL.water.c, 1 - seg(k, st + .3, st + .5)); continue; } const gx = M - .16 + (i % 3) * .16; drop(g, S, u < .2 ? gx : lerp(gx, .2 + i * .1, eIO((u - .2) / .8)), u < .2 ? top + .02 + u * .1 : lerp(top + .04, GROUND - fill * .24, eIn((u - .2) / .8)), .038); } },
  // 水生木: drops arc over and a seed becomes a tree
  '水>木'(g, S, k, t){ ground(g, S); const g1 = seg(k, .28, .55), g2 = eOut(seg(k, .5, .92)), X = .42;
    if (k < .55) sprout(g, S, X, GROUND, eOut(g1)); if (g2 > 0) tree(g, S, X, GROUND, 1.05, 0, g2 * pop(seg(k, .5, 1)) * .9, 21);
    if (g2 > .6) for (let i = 0; i < 4; i++){ const u = clamp((g2 - .6) * 2.5 - i * .1); if (u > 0) blob(g, { ...S, lw: S.lw * .5 }, X - .22 + i * .15, GROUND - .78 - (i % 2) * .16, .035 * u, .035 * u, i % 2 ? '#ffd1dc' : '#fff4c2', i + 3, .1); }
    for (let i = 0; i < 5; i++){ const st = .03 + i * .085, u = seg(k, st, st + .3); if (u > 0 && u < 1){ const e = eIO(u); drop(g, S, lerp(-.88, X, e), lerp(-.5, GROUND - .03, e * e) - Math.sin(e * Math.PI) * .42, .055 - i * .004); } else if (u >= 1) ring(g, S, X, GROUND, .05 + (k - st - .3) * .9, PAL.water.a, 1 - seg(k, st + .3, st + .55)); } },

  // ───────────────────────── 상극: one overcomes the other ─────────────────────────
  // 金克木: the axe comes down, chips fly, the tree falls
  '金x木'(g, S, k, t){ ground(g, S); const hit = .4, swing = k < .26 ? lerp(-.5, -1.05, eOut(seg(k, 0, .26))) : k < hit ? lerp(-1.05, 1.38, eIn(seg(k, .26, hit))) : lerp(1.38, 1.05, eOut(seg(k, hit, .7))), X = .46, cut = GROUND - .28;
    const shake = k > hit && k < hit + .1 ? Math.sin(k * 300) * .02 : 0, fall = eIn(seg(k, hit + .08, .84)), fade = 1 - seg(k, .84, .96);
    trunk(g, S, X, GROUND, .28, .1); g.beginPath(); g.ellipse(X, cut, .058, .02, 0, 0, TAU); fs(g, S, k > hit ? PAL.wood.cut : PAL.wood.bark);
    g.save(); g.globalAlpha *= fade; g.translate(X + shake, cut); g.rotate(fall * 1.5); trunk(g, S, 0, 0, .46, .058); crown(g, S, 0, -.58, .34, 13); g.restore();
    g.save(); g.globalAlpha *= 1 - seg(k, .75, .95); axe(g, S, -.34, .42, swing, .8); g.restore();
    if (k >= hit){ star(g, S, X - .06, cut - .02, .26 * pop(seg(k, hit, hit + .1)) * (1 - seg(k, hit + .1, hit + .2)), 2); burst(g, S, X - .02, cut, seg(k, hit, hit + .42), 14, 9, .62, (px, py, i, r) => chip(g, S, px, py, .022 + r * .02, i + k * 12, i % 2 ? PAL.wood.cut : PAL.wood.bark), .8); } },
  // 木克土: roots drive under the mound and split it
  '木x土'(g, S, k, t){ const roots = eIO(seg(k, .08, .52)), hit = .52, split = eOut(seg(k, hit, .78)), X = .42;
    const rr = (dy, bend) => { style(g, PAL.wood.barkD, S.lw * 2.4); g.beginPath(); g.moveTo(-.52, GROUND - .01); g.bezierCurveTo(-.3, GROUND + .08 + dy, -.05, GROUND + bend, lerp(-.5, X - .02, roots), GROUND + lerp(.02, .04 + dy, roots)); g.stroke(); };
    rr(.1, .16); rr(.03, .05); rr(.18, .26);
    if (k < hit) mound(g, S, X, GROUND, .55, .72 , 5);
    else { for (const d of [-1, 1]){ g.save(); g.translate(X + d * split * .26, 0); g.translate(d * .03, GROUND); g.rotate(d * split * .3); g.beginPath(); g.rect(d < 0 ? -1 : 0, -1, 1, 1.1); g.clip(); mound(g, S, 0, 0, .55, .72 * (1 - split * .1), 5); g.restore(); } }
    if (roots > .8){ const u = seg(k, .46, hit + .05), L = lerp(0, .68, u); style(g, PAL.wood.barkD, S.lw * 2.1); g.beginPath(); g.moveTo(X, GROUND + .03); g.lineTo(X + .02, GROUND - L * .5); g.lineTo(X - .025, GROUND - L); g.stroke(); }
    ground(g, S); tree(g, S, -.52, GROUND, 1.0, 0, 1, 15);
    if (k >= hit){ star(g, S, X, GROUND - .3, .24 * pop(seg(k, hit, hit + .09)) * (1 - seg(k, hit + .12, hit + .22)), 4, PAL.earth.dust); burst(g, S, X, GROUND - .25, seg(k, hit, hit + .4), 13, 12, .62, (px, py, i, r) => chip(g, S, px, py, .022 + r * .025, i, i % 2 ? PAL.earth.a : PAL.earth.b), .7); } },
  // 土克水: a wall of earth rises and stops the wave
  '土x水'(g, S, k, t){ const wall = eOut(seg(k, .04, .3)), hit = .5, go = eIn(seg(k, .1, hit)), back = eIO(seg(k, hit + .04, .92)), front = k < hit ? lerp(1.15, .1, go) : lerp(.1, .85, back), H = k < hit ? .52 : lerp(.52, .12, back);
    wave(g, S, front, H, t, -1); ground(g, S); mound(g, S, -.22, GROUND, .42, wall * 1.02, 6);
    poly(g, { ...S, lw: S.lw }, [[-.12 - .02, GROUND], [-.04, GROUND - wall * .95], [.06, GROUND - wall * .6], [.12, GROUND]], PAL.earth.b);
    if (k >= hit){ star(g, S, .06, GROUND - .5, .22 * pop(seg(k, hit, hit + .08)) * (1 - seg(k, hit + .1, hit + .2)), 3, PAL.water.foam); burst(g, S, .06, GROUND - .45, seg(k, hit, hit + .42), 16, 3, .72, (px, py) => drop(g, S, px, py, .026), 1); } },
  // 水克火: water falls on the flame; steam, then a wisp of smoke
  '水x火'(g, S, k, t){ ground(g, S); const hit = .34, X = .42, out = eIO(seg(k, hit, .74)); flame(g, S, X, GROUND, lerp(1.15, 0, out), t);
    if (out > .9){ blob(g, { ...S, lw: S.lw * .7 }, X, GROUND - .03, .17, .05, PAL.fire.char, 2); }
    for (let i = 0; i < 4; i++){ const st = .02 + i * .07, u = seg(k, st, st + .3); if (u > 0 && u < 1){ const e = eIn(u); drop(g, S, lerp(-.92 + i * .06, X + (i - 1.5) * .12, eIO(u)), lerp(-.5, GROUND - lerp(1, .2, e) * .7, e) - Math.sin(u * Math.PI) * .34, .1 - i * .012); } }
    if (k >= hit){ const w = seg(k, hit, .92); surface(g, S, X - .55 * eOut(w), X + .55 * eOut(w), GROUND - .05, .008, t, PAL.water.a, true); burst(g, S, X, GROUND - .3, seg(k, hit, hit + .35), 12, 6, .5, (px, py) => drop(g, S, px, py, .024), .7);
      for (let i = 0; i < 6; i++){ const u = seg(k, hit + i * .05, hit + .32 + i * .07); if (u > 0 && u < 1) puff(g, S, X + (i - 2.5) * .11 + Math.sin(u * 5 + i) * .05, GROUND - .15 - u * 1.0, .07 + u * .11, Math.sin(u * Math.PI) * .95); } } },
  // 火克金: flame climbs the blade; it glows, softens and bends
  '火x金'(g, S, k, t){ ground(g, S); const come = eIO(seg(k, .02, .3)), heat = eIO(seg(k, .26, .66)), droop = eIO(seg(k, .55, .9)), X = .42;
    flame(g, S, lerp(-.7, X - .18, come), GROUND, .42 + heat * .3, t, 2); if (come > .5) flame(g, S, X + .2, GROUND, .3 + heat * .22, t, 5);
    g.save(); g.translate(X, GROUND - .2); sword(g, S, 0, 0, 0, 1.0, heat, droop * 1.2); g.restore();
    for (let i = 0; i < 6; i++){ const st = .52 + i * .06, u = seg(k, st, st + .2); if (u > 0 && u < 1) drop(g, S, X + droop * .4 + (i % 3) * .05, lerp(GROUND - .55 + droop * .1, GROUND, eIn(u)), .028, PAL.metal.hot); }
    if (k > .6){ blob(g, { ...S, lw: S.lw * .7 }, X + .25, GROUND - .005, .22 * seg(k, .6, .95), .028, PAL.metal.hot, 4); } },

  // ───────────────────────── 비화: the same kind, together ─────────────────────────
  // 木: two saplings grow and lean into one canopy
  '木=木'(g, S, k, t){ ground(g, S); const gr = eOut(seg(k, .02, .46)), lean = eIO(seg(k, .4, .72)); tree(g, S, -.52, GROUND, 1.0, lean * .24, gr, 31); tree(g, S, .52, GROUND, 1.06, -lean * .24, gr, 37);
    if (lean > .3){ const u = (lean - .3) / .7; crown(g, S, 0, GROUND - 1.0, .32 * pop(u), 41); for (let i = 0; i < 7; i++){ const q = clamp(u * 2 - i * .12); if (q > 0) blob(g, { ...S, lw: S.lw * .5 }, -.45 + i * .15, GROUND - .92 - (i % 3) * .16, .034 * q, .034 * q, ['#ffd1dc', '#fff4c2', '#ffffff'][i % 3], i + 5, .1); } }
    const rr = mulberry(2); for (let i = 0; i < 6; i++){ const u = (k * 1.5 + rr()) % 1; if (k > .55){ g.save(); g.globalAlpha *= (1 - u) * seg(k, .55, .7); chip(g, S, -.7 + rr() * 1.4 + Math.sin(u * 7) * .05, GROUND - .9 + u * 1.3, .022, u * 6, PAL.wood.light); g.restore(); } else rr(); } },
  // 火: two flames run together and blaze as one
  '火=火'(g, S, k, t){ ground(g, S); const m = eIn(seg(k, .05, .42)), hit = .42; if (k < hit + .03){ flame(g, S, lerp(-.72, -.04, m), GROUND, .62, t, 1); flame(g, S, lerp(.72, .04, m), GROUND, .62, t, 4); } const big = eOut(seg(k, hit, .72));
    if (k >= hit){ flame(g, S, 0, GROUND, .75 + big * .75, t, 3); ring(g, S, 0, GROUND - .02, .15 + seg(k, hit, hit + .35) * .85, PAL.fire.mid, 1 - seg(k, hit, hit + .35)); star(g, S, 0, GROUND - .5, .3 * pop(seg(k, hit, hit + .08)) * (1 - seg(k, hit + .08, hit + .18)), 1, PAL.fire.core); burst(g, S, 0, GROUND - .5, seg(k, hit, .98), 18, 7, .95, (px, py, i, r) => ember(g, S, px, py - seg(k, hit, .98) * .4, .016 + r * .02), 0); } },
  // 土: two hills meet and raise a peak between them
  '土=土'(g, S, k, t){ const m = eIO(seg(k, .05, .42)), hit = .42, up = eOut(seg(k, hit, .78)), dx = lerp(.72, .42, m); if (up > 0){ mound(g, S, 0, GROUND, .55, .55 + up * .72, 9); if (up > .55){ const u = (up - .55) / .45, H = .55 + up * .72, top = GROUND - H; poly(g, { ...S, lw: S.lw * .8 }, [[-.13 * u - .01, top + .15 * u], [-.05, top + .13 * u - .02], [-.01, top], [.07 * u, top + .1 * u], [.12 * u, top + .18 * u]], '#ffffff'); } } mound(g, S, -dx, GROUND, .42, .58, 11); mound(g, S, dx, GROUND, .42, .62, 14); ground(g, S);
    if (k >= hit) burst(g, S, 0, GROUND - .08, seg(k, hit, hit + .42), 16, 4, .85, (px, py, i, r) => blob(g, { ...S, lw: S.lw * .4 }, px, py, .03 + r * .03, .022 + r * .02, PAL.earth.dust, i, .2), .1); },
  // 金: two blades cross with a clang
  '金=金'(g, S, k, t){ ground(g, S); const hit = .4, a = eIn(seg(k, .05, hit)), ang = lerp(1.45, .62, a), rec = k > hit ? Math.sin(seg(k, hit, hit + .22) * Math.PI) * .1 : 0, A = ang + rec; sword(g, S, -.46, .2, A, 1.0); sword(g, S, .46, .2, -A, 1.0);
    if (k >= hit){ const cy = -.2; star(g, S, 0, cy, .36 * pop(seg(k, hit, hit + .08)) * (1 - seg(k, hit + .12, hit + .3)), 3, PAL.metal.glow); for (let i = 0; i < 3; i++){ const u = seg(k, hit + i * .08, hit + .35 + i * .08); if (u > 0 && u < 1){ g.save(); g.globalAlpha *= 1 - u; style(g, PAL.metal.c, S.lw * 1.5); g.beginPath(); g.arc(0, cy, .12 + u * .72, 0, TAU); g.stroke(); style(g, S.ink, S.lw * .5); g.beginPath(); g.arc(0, cy, .135 + u * .72, 0, TAU); g.stroke(); g.restore(); } } burst(g, S, 0, cy, seg(k, hit, hit + .36), 16, 2, .78, (px, py, i, r) => star(g, { ...S, lw: S.lw * .4 }, px, py, .022 + r * .03, i, PAL.metal.glow, 4), .25); if (k > .68) star(g, S, -.28 + Math.sin(k * 20) * .02, -.55, .08 * Math.abs(Math.sin(k * 16)), 1, PAL.metal.c, 4, .25); } },
  // 水: two streams meet and turn into one whirlpool
  '水=水'(g, S, k, t){ const m = eIO(seg(k, .03, .42)), hit = .4, swirl = eOut(seg(k, hit, .85)), lvl = GROUND - .25; surface(g, S, -1.05, lerp(-1.05, 0, m), lvl, .03, t, PAL.water.a, true); surface(g, S, lerp(1.05, 0, m), 1.05, lvl, .03, t + 2, PAL.water.b, true); ground(g, S);
    if (k >= hit){ const cy = lvl - .24; g.save(); g.lineCap = 'round'; for (let arm = 0; arm < 3; arm++){ style(g, arm % 2 ? PAL.water.c : PAL.water.a, S.lw * (2.6 - arm * .5)); g.beginPath(); for (let i = 0; i <= 40; i++){ const u = i / 40, a = arm * TAU / 3 + u * 9 + t * 6, r = u * .72 * swirl, x = Math.cos(a) * r, y = cy + Math.sin(a) * r * .42 - (1 - u) * .24 * swirl; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.restore(); burst(g, S, 0, cy, seg(k, hit, hit + .4), 16, 5, .85, (px, py) => drop(g, S, px, py, .028), .5); for (let i = 0; i < 2; i++) ring(g, S, 0, lvl + .02, .2 + ((k * 2 + i * .5) % 1) * .75, PAL.water.c, (1 - ((k * 2 + i * .5) % 1)) * swirl); } },
};
export const ART_IDS = Object.keys(EFFECTS);

/** two stems → which illustration, and which side gives. { id, from: stem on the left, kind } */
export function artFor(a, b){
  const ea = STEM[a].element, eb = STEM[b].element;
  if (ea === eb) return { id: `${ea}=${eb}`, from: a, to: b, kind: 'same' };
  if (GENERATES[ea] === eb) return { id: `${ea}>${eb}`, from: a, to: b, kind: 'feeds' };
  if (GENERATES[eb] === ea) return { id: `${eb}>${ea}`, from: b, to: a, kind: 'feeds' };
  if (CONTROLS[ea] === eb) return { id: `${ea}x${eb}`, from: a, to: b, kind: 'overcomes' };
  return { id: `${eb}x${ea}`, from: b, to: a, kind: 'overcomes' };
}

/**
 * Draw one frame. k: 0–1 through the effect · (x, y): centre · size: full width in px · flip: giver on the right
 * theme: 'paper' (ink line, for the hand-drawn city) or 'camera' (dark badge, for the live picture) · t: seconds, for flicker
 */
export function drawRelationArt(ctx, id, k, x, y, size, { flip = false, theme = 'paper', t = 0, alpha = 1 } = {}){
  const fx = EFFECTS[id]; if (!fx) return;
  const u = size / 2.3, env = alpha * seg(k, 0, .06) * (1 - seg(k, .93, 1));
  if (env <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = env;
  // a soft backing so the drawing reads on anything
  const back = ctx.createRadialGradient(0, 0, size * .1, 0, 0, size * .62);
  if (theme === 'camera'){ back.addColorStop(0, 'rgba(8,6,12,.82)'); back.addColorStop(.72, 'rgba(8,6,12,.55)'); back.addColorStop(1, 'rgba(8,6,12,0)'); }
  else { back.addColorStop(0, 'rgba(250,244,230,.46)'); back.addColorStop(.6, 'rgba(250,244,230,.24)'); back.addColorStop(1, 'rgba(250,244,230,0)'); }   // a breath of paper, not a white disc on the painting
  ctx.fillStyle = back; ctx.fillRect(-size * .62, -size * .62, size * 1.24, size * 1.24);
  ctx.scale(flip ? -u : u, u); ctx.translate(0, -.08);
  const S = { ink: theme === 'camera' ? 'rgba(8,6,10,.95)' : 'rgba(59,53,48,.92)', lw: theme === 'camera' ? .024 : .021 };
  fx(ctx, S, clamp(k), t);
  ctx.restore();
}
