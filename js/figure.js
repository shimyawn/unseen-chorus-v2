// CLOSER — the avatar as an abstract figure of light (Hayeon, 20 Nov: "아트웍이랑 아바타가 색감이 일치 · 아바타 모양은 더 추상화 ·
// 그라데이션 색상 + 발밑의 원형 조명으로 아우라를 컬러감으로, 추상화된 형태감으로 오행 표현 · 엽서로 만들어도 예쁠 만큼 ·
// 다섯 가지 기본 형태를 잡고 컬러를 칠하는 방법을 사주에 따라"). References: her Pinterest board "CLOSER — aura screen & warm inner light"
// (blurred gradient figures, gradient-blur shape sets, people standing in circles of colour seen from above, gradient topography).
//
// FORM — five base bodies, the classical shapes of the five elements (五行形: 木直 火尖 土方 金圓 水曲):
//   木 wood   a tall, straight column that widens a little toward the top           火 fire   a flame: wide below, one point above
//   土 earth  a broad, low, squared mound                                             金 metal  a round, a full circle
//   水 water  a drop with a swaying, uneven edge
//   yang stems stand larger and upright; yin stems are smaller and lean a little. A small head floats above every body: still a person.
// COLOUR — how it is painted comes from the chart:
//   body gradient, bottom → middle → top   = month stem (the ground you stand on) → day stem (you) → year stem (where you come from)
//   a warm core in the chest               = the useful element (用神), what keeps you
//   how the gradient is laid               = yang: straight bands of light, bottom to top · yin: rings from the core outward
//   edges                                  = a strong chart: contour steps (topography) · a gentle chart: one soft blur
//   the pool of light under the feet       = the season's two colours (the solar term), ringed once per element present in the chart
//   the sheet behind                       = the same field of colour as the visitor's artwork (js/aura-art.js fill), so the two belong together
import { personOf, css, rng, PW, PH } from './aura-art.js';
import { ST } from './camera-aura.js';
import { SAJU } from './saju.js';

const TAU = Math.PI * 2, hsl = (c, a = 1) => `hsla(${Math.round(c[0])},${Math.round(c[1])}%,${Math.round(c[2])}%,${a})`;
const sat = (c, ds = 14, l0 = 50, l1 = 70) => [c[0], Math.min(100, c[1] + ds), Math.max(l0, Math.min(l1, c[2]))];
// the five bodies, as closed paths in a unit box: x −1…1, y 0 (feet) … 1 (shoulders). k = sway phase
const BODY = {
  wood(p, t) { const w0 = .26, w1 = .36; p.moveTo(-w0, 0); p.bezierCurveTo(-w0 - .04, .4, -w1, .7, -w1, .88); p.bezierCurveTo(-w1, 1.04, w1, 1.04, w1, .88); p.bezierCurveTo(w1, .7, w0 + .04, .4, w0, 0); p.bezierCurveTo(w0 * .5, -.05, -w0 * .5, -.05, -w0, 0); },
  fire(p, t) { const s = Math.sin(t * 1.3) * .05; p.moveTo(-.5, .04); p.bezierCurveTo(-.74, .34, -.3, .56, -.16 + s, .82); p.bezierCurveTo(-.08 + s, .95, s, 1.02, s, 1.08); p.bezierCurveTo(s, 1.02, .08 + s, .95, .16 + s, .82); p.bezierCurveTo(.3, .56, .74, .34, .5, .04); p.bezierCurveTo(.3, -.06, -.3, -.06, -.5, .04); },
  earth(p, t) { p.moveTo(-.62, .02); p.bezierCurveTo(-.7, .3, -.66, .62, -.5, .74); p.bezierCurveTo(-.3, .86, .3, .86, .5, .74); p.bezierCurveTo(.66, .62, .7, .3, .62, .02); p.bezierCurveTo(.4, -.06, -.4, -.06, -.62, .02); },
  metal(p, t) { p.ellipse(0, .46, .48, .48, 0, 0, TAU); },
  slim(p) { const w = .15; p.moveTo(-w * .8, 0); p.bezierCurveTo(-w * 1.1, .4, -w * 1.25, .8, -w, .92); p.bezierCurveTo(-w, 1.03, w, 1.03, w, .92); p.bezierCurveTo(w * 1.25, .8, w * 1.1, .4, w * .8, 0); p.closePath(); },   // the crowd: one slender body, as on the posters
  water(p, t) { const n = 48; for (let i = 0; i <= n; i++) { const a = i / n * TAU, sy = -Math.sin(a), r = .45 + .05 * Math.sin(a * 3 + t * 1.1) + .03 * Math.sin(a * 5 - t * .8), tip = Math.max(0, sy) ** 4 * .26;   // a drop: the top drawn up to a soft point
      const x = Math.cos(a) * r * (1 - Math.max(0, sy) ** 3 * .45), y = .5 + sy * r * .92 + tip; i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); },
};
// (20 Nov 15:48, Hayeon: "부드러운 느낌 유지하는 선에서 사알짝만 더 형태") a little more form, added to each body in the same unit box:
//   木 two or three blunt arms reaching out like boughs · 火 small tongues flickering out on every side · 土 a gathering of grains around the mound
//   水 a drop with a direction — it leans, a tail of smaller drops behind it · 金 stays a pure round
const cap = (p, x0, y0, x1, y1, r) => { const n = 7; for (let i = 0; i <= n; i++) { const k = i / n, rr = r * (1 - k * .25), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; p.moveTo(x + rr, y); p.arc(x, y, rr, 0, TAU, true); } };   // wound the same way as the bodies, so an overlap never cuts a hole
const MORE = {
  wood(p, t, yang) { const s = Math.sin(t * .9) * .015; cap(p, -.26, .62, -.6, .86 + s, .085); cap(p, .28, .5, .62, .7 - s, .08); if (yang) cap(p, .22, .82, .46, 1.04 + s, .07); },
  fire(p, t) { for (let i = 0; i < 7; i++) { if (i === 3) continue; const a = -Math.PI * .08 + i / 6 * Math.PI * 1.16, fl = .5 + .5 * Math.sin(t * 2.3 + i * 1.7), r0 = .44, r1 = .56 + .08 * fl, cx = Math.cos(a), cy = Math.sin(a);
      cap(p, cx * r0, .34 + cy * r0 * .8, cx * r1, .34 + cy * r1 * .9, .055); } },
  earth(p, t) { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .3, rr = .05 + .035 * ((i * 7) % 5) / 4, d = 1 + .04 * Math.sin(t * .8 + i), x = Math.cos(a) * .7 * d, y = .36 + Math.sin(a) * .42 * d; if (y < .02) continue; p.moveTo(x + rr, y); p.arc(x, y, rr, 0, TAU, true); } },
  metal() {}, slim() {},
  water(p, t) { for (let i = 1; i <= 3; i++) { const x = -.3 - i * .17, y = .86 + i * .13 + Math.sin(t * 1.2 + i) * .02, r = .085 - i * .018; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } },
};
const SLIMMER = .88;   // the bodies were a touch plump (27 Nov)
const HEIGHT = { slim: 1.12, wood: 1.18, fire: 1.0, earth: .82, metal: .92, water: .95 }, HEAD_Y = { slim: 1.17, wood: 1.2, fire: 1.3, earth: 1.06, metal: 1.16, water: 1.2 };

/** who: { stem, chart } → what to paint with */
export function figureOf(who, seed = 7) {
  const p = personOf(who); if (!p) return null; const c = who.chart || {};
  const stemOf = x => (Array.isArray(x) ? x[0] : null), me = sat(ST[p.stem][0]), light = sat(ST[p.stem][1], 10, 62, 82);
  const mo = ST[stemOf(c.month) || (c.pillars && c.pillars.month[0])] , yr = ST[stemOf(c.year) || (c.pillars && c.pillars.year[0])];
  const ground = mo ? sat(mo[0]) : sat(ST[p.stem][2], 14, 40, 60), sky = yr ? sat(yr[1], 10, 60, 80) : light, need = p.need ? sat(ST[p.need][1], 16, 62, 80) : [44, 96, 78];
  return { p, el: p.el, yang: p.yang, strong: p.strong, me, light, ground, sky, need, pool: [sat(p.sea[0], 18, 56, 76), sat(p.sea[1], 18, 48, 70)], rings: Math.max(1, p.bal.filter(v => v > 0).length), fill: p.fill, seed };
}

let grainCv = null;
function grain(g, W, H, a) { if (!grainCv) { grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 220; const x = grainCv.getContext('2d'), d = x.createImageData(220, 220); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); }
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(grainCv, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
let layer = null;   // made on first use (the tests load this module without a page)

/** one figure standing at (cx, feet), S = its size in px. o: { pool, body, core: strengths 0…1.6 · flat: one colour (the form alone) · lean, lift, grow } */
export function drawBody(g, F, cx, feet, S, t, o = {}) {
  const W = g.canvas.width, H = g.canvas.height, u = S / 430, A = { pool: 1, body: 1, core: 1, flat: false, lean: 0, lift: 0, grow: 1, squash: 1, alpha: 1, form: null, ...o }, el = A.form || F.el; S *= A.grow;
  const bob = Math.sin(t * 1.4 + F.seed) * 8 * u + A.lift, lean = (A.form ? 0 : F.el === 'water' ? .2 : F.yang ? 0 : .07) + Math.sin(t * .8 + F.seed) * .02 + A.lean;
  // the pool of light under the feet
  if (A.pool > .01) { g.save(); g.globalAlpha *= Math.min(1, A.pool) * Math.max(.35, A.alpha); g.translate(cx, feet + 14 * u); g.scale(1, .3); const pr = S * 1.25 * (1 + .04 * Math.sin(t * 1.4)) * (A.pool > 1 ? 1 + (A.pool - 1) * .3 : 1);
    const pg = g.createRadialGradient(0, 0, 0, 0, 0, pr); pg.addColorStop(0, hsl([F.pool[0][0], F.pool[0][1], 92], .95)); pg.addColorStop(.28, hsl(F.pool[0], .85)); pg.addColorStop(.62, hsl(F.pool[1], .5)); pg.addColorStop(1, hsl(F.pool[1], 0));
    g.fillStyle = pg; g.beginPath(); g.arc(0, 0, pr, 0, TAU); g.fill();
    for (let i = 1; i <= F.rings; i++) { g.strokeStyle = hsl([F.pool[0][0], 60, 96], .5 - i * .07); g.lineWidth = 2.2 * u; g.beginPath(); g.arc(0, 0, pr * (.3 + i * .13) * (1 + .02 * Math.sin(t * 1.4 - i)), 0, TAU); g.stroke(); }
    g.restore(); }
  // the body and head, on their own layer (the blur and the steps stay inside the figure's light)
  if (!layer) layer = document.createElement('canvas'); if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; } const L = layer.getContext('2d'); L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, W, H); L.setTransform(g.getTransform());
  const hgt = S * HEIGHT[el] * A.squash, steps = F.strong && !A.flat ? 5 : 1;
  const paint = (scale, alpha, blur) => {
    L.save(); L.translate(cx, feet - bob); L.rotate(lean); L.filter = blur ? `blur(${blur}px)` : 'none'; L.globalAlpha = alpha;
    const path = new Path2D(), m = new DOMMatrix().scale(S * scale * (A.flat ? 1 : SLIMMER), -hgt * scale), m2 = m.translate(0, (1 - 1 / scale) * .46), raw = new Path2D(); BODY[el](raw, t); path.addPath(raw, m2); const ex = new Path2D(); MORE[el](ex, t, F.yang); path.addPath(ex, m2);
    const head = new Path2D(), hy = -hgt * HEAD_Y[el], hr = S * (A.form ? .1 : .15) * scale; head.arc(Math.sin(t * .9) * 4 * u, hy, hr, 0, TAU);
    let gr;
    if (A.flat) gr = A.flatCol || hsl([F.me[0], 30, 78]);
    else if (F.yang) { gr = L.createLinearGradient(0, 0, 0, -hgt * 1.4); gr.addColorStop(0, hsl(F.ground)); gr.addColorStop(.42, hsl(F.me)); gr.addColorStop(.8, hsl(F.light)); gr.addColorStop(1, hsl(F.sky)); }
    else { gr = L.createRadialGradient(0, -hgt * .52, 0, 0, -hgt * .52, hgt * .95); gr.addColorStop(0, hsl(F.light)); gr.addColorStop(.4, hsl(F.me)); gr.addColorStop(.78, hsl(F.ground)); gr.addColorStop(1, hsl(F.sky)); }
    L.fillStyle = gr; L.fill(path); L.fill(head); L.restore(); const only = new Path2D(); only.addPath(raw, m2); return [path, only, head]; };
  const k = g.getTransform().a || 1;
  if (!A.form) paint(1.16, .55, 46 * u * k);
  let outline, rim, headP;
  if (steps > 1) for (let i = steps; i >= 1; i--) { const q = paint(.72 + i * .07, A.flat ? .5 : .42, 2 * u * k); if (i === steps) [outline, rim, headP] = q; } else [outline, rim, headP] = paint(1, A.flat ? 1 : .8, (A.flat ? 9 : 6) * u * k);
  paint(steps > 1 ? .72 : .9, steps > 1 ? .9 : .55, (steps > 1 ? 1.5 : 3) * u * k);
  // (7 Dec, the world at 4K — Hayeon: "월드 속 캐릭터들 해상도 낮아보이지 않게 제대로 작은 점까지") o.fine: a halftone of fine dots inside
  // the body, laid in the element's own pattern (木 upright rows · 火 rising chevrons · 土 level bands · 金 rings round the core · 水 waves),
  // and a hairline contour in the self's deepest colour, both drawn at the device's own pixels so every dot is one or two pixels, sharp.
  if (A.fine && !A.flat && !A.form) { L.save(); L.translate(cx, feet - bob); L.rotate(lean);
    L.save(); L.clip(outline); const px = 1 / k, sp = 3.2 * px, cyc = -hgt * .52, fq = TAU / (hgt * .16), dots = [new Path2D(), new Path2D()];
    const pat = { wood: (x, y) => Math.sin(x * fq * 1.3), fire: (x, y) => Math.sin((y + Math.abs(x) * 1.3) * fq), earth: (x, y) => Math.sin(y * fq), metal: (x, y) => Math.sin(Math.hypot(x, y - cyc) * fq * 1.2), water: (x, y) => Math.sin(y * fq + Math.sin(x * fq * .6) * 1.6) }[el] || (() => 0);
    for (let y = -hgt * 1.5; y < S * .05; y += sp * .866) { const row = Math.round(y / (sp * .866)) & 1;
      for (let x = -S * .7 + (row ? sp / 2 : 0); x < S * .7; x += sp) { const v = .5 + .5 * pat(x, y), up = Math.min(1, Math.max(0, -y / hgt)), r = px * (.28 + .62 * v) * (.75 + .35 * up);
        if (r < px * .34) continue; const d = dots[v > .55 ? 0 : 1]; d.moveTo(x + r, y); d.arc(x, y, r, 0, TAU); } }
    L.fillStyle = hsl([F.light[0], 90, 93], .62); L.fill(dots[0]); L.fillStyle = hsl([F.me[0], Math.min(100, F.me[1] + 10), 34], .4); L.fill(dots[1]);
    L.restore();
    // (7 Dec 15:07, Hayeon: "테두리 라인이 있으니까 너무 상업캐릭터같아. 좀 풀어줘") no ink hairline: the edge is only a soft breath of the figure's own colour
    L.save(); L.filter = `blur(${2.2 * px}px)`; L.lineJoin = 'round'; L.lineWidth = 2.6 * px; L.strokeStyle = hsl([F.me[0], Math.min(90, F.me[1] + 6), 46], .2); L.stroke(rim); if (headP) L.stroke(headP); L.restore();
    L.restore(); }
  // (27 Nov 02:31, feedback: "젤리에서 빛의 조각으로 — 반투명한 유리 프리즘이나 번지는 빛의 안개처럼 날렵하게") a piece of light, not a jelly:
  // a little narrower (SLIMMER) and more see-through; two planes of light cross the body like the faces of a prism; a thin bright edge on the lit side;
  // and the foot of the body thins into mist so it stands in its pool instead of sitting on it
  if (!A.flat && !A.form) { L.save(); L.translate(cx, feet - bob); L.rotate(lean);
    L.save(); L.clip(outline); L.globalCompositeOperation = 'lighter'; const R = hgt * 1.3;
    for (const [ang, at, wd, al] of [[-.42, .38, .2, .3], [.5, .7, .11, .2]]) { const dx = Math.cos(ang), dy = Math.sin(ang), fg = L.createLinearGradient(-dx * R, -hgt * .55 - dy * R, dx * R, -hgt * .55 + dy * R);
      fg.addColorStop(Math.max(0, at - wd), hsl([F.sky[0], 70, 90], 0)); fg.addColorStop(at, hsl([F.sky[0], 70, 92], al)); fg.addColorStop(Math.min(1, at + .004), hsl([F.light[0], 80, 88], al * .12)); fg.addColorStop(1, hsl(F.light, 0)); L.fillStyle = fg; L.fillRect(-R, -hgt * 1.6, R * 2, hgt * 1.9); }
    L.restore();
    L.save(); L.filter = `blur(${.8 * u * k}px)`; L.globalCompositeOperation = 'lighter'; const eg = L.createLinearGradient(-S * .5, -hgt, S * .5, 0); eg.addColorStop(0, hsl([F.sky[0], 60, 95], .6)); eg.addColorStop(.45, hsl([F.light[0], 70, 90], .14)); eg.addColorStop(1, hsl(F.light, 0)); L.strokeStyle = eg; L.lineWidth = 1.6 * u; L.stroke(rim); L.restore();
    L.globalCompositeOperation = 'destination-out'; const mg = L.createLinearGradient(0, S * .12, 0, -hgt * .34); mg.addColorStop(0, 'rgba(0,0,0,.72)'); mg.addColorStop(.35, 'rgba(0,0,0,.5)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = mg; L.fillRect(-S * 1.4, -hgt * .34, S * 2.8, hgt * .34 + S * .3);
    L.restore(); }
  if (A.core > .01 && !A.flat) { L.save(); L.translate(cx, feet - bob); L.rotate(lean); L.globalCompositeOperation = 'lighter'; const cy = -hgt * .56, cr = S * .15 * (1 + .1 * Math.sin(t * 2)) * (A.core > 1 ? 1 + (A.core - 1) * 1.2 : 1);
    const cg = L.createRadialGradient(0, cy, 0, 0, cy, cr); cg.addColorStop(0, hsl([F.need[0], 90, 92], .8 * Math.min(1, A.core))); cg.addColorStop(.3, hsl(F.need, .55 * Math.min(1, A.core))); cg.addColorStop(1, hsl(F.need, 0)); L.fillStyle = cg; L.beginPath(); L.arc(0, cy, cr, 0, TAU); L.fill(); L.restore(); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, A.body) * A.alpha; g.drawImage(layer, 0, 0); g.restore();
  return { core: [cx + Math.sin(lean) * hgt * .56, feet - bob - hgt * .56], head: [cx, feet - bob - hgt * HEAD_Y[el]], hgt };
}
const mote = (g, c, x, y, r, a) => { if (a <= .01) return; const mg = g.createRadialGradient(x, y, 0, x, y, r * 3); mg.addColorStop(0, hsl([c[0], c[1], 92], a)); mg.addColorStop(.4, hsl(c, a * .6)); mg.addColorStop(1, hsl(c, 0)); g.fillStyle = mg; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); };
const sheet = (g, W, H, stops, horiz = false) => { const bg = horiz ? g.createLinearGradient(0, 0, W, 0) : g.createLinearGradient(0, 0, 0, H); stops.forEach(([k, c]) => bg.addColorStop(k, css(c))); g.fillStyle = bg; g.fillRect(0, 0, W, H); };
// the story (the phone's second plate): one part of the figure lit at a time
const FOCUS = { form: { pool: .2, core: 0, flat: true }, grad: { pool: .25, core: .15 }, lay: { pool: .25, core: .15 }, edge: { pool: .25, core: .3 }, core: { body: .4, pool: .2, core: 1.6 }, pool: { body: .3, core: .2, pool: 1.5 }, sheet: { body: .22, pool: .25, core: .2 } };

/** draw the figure on a sheet W × H (the units g is in) at time t. dance 0…1 lifts and sways it. focus: a FOCUS key or null */
export function drawFigure(g, F, W, H, t = 0, dance = 0, focus = null) {
  if (!F) return; const u = W / 1000;
  sheet(g, W, H, [[0, F.fill.top], [.55, F.fill.mid], [1, F.fill.bot]]);
  const cx = W / 2, feet = H * .7, S = 430 * u * (F.yang ? 1.06 : .9);
  drawBody(g, F, cx, feet, S, t, { ...(FOCUS[focus] || {}), lift: dance * Math.abs(Math.sin(t * 6)) * 40 * u, lean: dance * Math.sin(t * 6) * .12 });
  const r = rng(F.seed * 7 + 3), hgt = S * HEIGHT[F.el]; for (let i = 0; i < 46; i++) { const a0 = r() * TAU, d = S * (.5 + r() * .9), sp = .05 + r() * .12, ph = (t * sp + r()) % 1; mote(g, [F.me, F.light, F.need, F.pool[0]][i % 4], cx + Math.cos(a0) * d * .8, feet - ph * hgt * 1.7 - r() * 40 * u, (2 + r() * 5) * u, Math.sin(ph * Math.PI) * .8 * (focus ? .4 : 1)); }
  grain(g, W, H, .16);
}
/** the same thing as an artwork for the phone's plates (js/gallery.js: stage, paint, printOf): drawn in PW × PH units */
export function figureArt(who, seed = 7) {
  const F = figureOf(who, seed); if (!F) return { person: null, fill: null, focus: null, draw(g) { g.fillStyle = '#EDEAE3'; g.fillRect(0, 0, PW, PH); const p = .5 + .5 * Math.sin(performance.now() / 900); mote(g, [40, 20, 70], PW / 2, PH * .5, 40 + 10 * p, .5); grain(g, PW, PH, .12); } };
  const art = { person: F.p, fill: F.fill, focus: null, F, draw(g, t) { drawFigure(g, F, PW, PH, t, 0, art.focus); } }; return art;
}
/**
 * What two day stems do to each other, worked out first (Hayeon, 20 Nov 15:56; all 55 pairs: docs/CHEMISTRY-LOGIC.md §6).
 *   twin  比肩 same stem (10)                    — the same beat, a high-five of light. Nobody is stronger.
 *   lean  劫財 same element, yin + yang (5)      — the yin one leans on the yang one (乙 on 甲 = 藤蘿繫甲, the vine on the tree). Stronger: the yang.
 *   feed  生 (20)                                — the giver pours light into the other, who grows; the giver gets a little smaller. Stronger now: the one fed.
 *   fuse  天干合 (5: 甲己 乙庚 丙辛 丁壬 戊癸)    — they drift together, a third light is born. Nobody wins.
 *   clash 沖 (4: 甲庚 乙辛 丙壬 丁癸)             — they back off, charge, crash; the one whose element presses the other's bonks it on the head. Stars.
 *   gulp  剋, same polarity, not 沖 (6: 七殺)     — the stronger one swells, swallows the other whole, wobbles ("hehe"), and lets it pop back out.
 *   pat   剋, yin + yang, not 合 (5: 正官)        — the stronger one taps the other's head, twice, gently; the other settles inside its ring.
 * → { kind, strong: 'A' | 'B' | null, from, into }
 */
export function interactionOf(a, b) {
  const ea = SAJU.stemEl(a), eb = SAJU.stemEl(b), ya = SAJU.stemYang(a), yb = SAJU.stemYang(b), rel = SAJU.stemRelation(a, b);
  if (a === b) return { kind: 'twin', strong: null };
  if (ea === eb) return { kind: 'lean', strong: ya ? 'A' : 'B' };
  if (rel.type === '合') return { kind: 'fuse', strong: null, into: rel.into };
  if (SAJU.GEN[ea] === eb) return { kind: 'feed', strong: 'B', from: 'A' };
  if (SAJU.GEN[eb] === ea) return { kind: 'feed', strong: 'A', from: 'B' };
  const win = SAJU.CTRL[ea] === eb ? 'A' : 'B';
  return { kind: rel.type === '沖' ? 'clash' : ya === yb ? 'gulp' : 'pat', strong: win, from: win };
}
export const KIND_WORDS = {
  en: { twin: 'Twins — the same beat', lean: 'One leans on the other', feed: 'One feeds the other', fuse: 'Fused — a third colour', clash: 'Crash! — and a bonk', gulp: 'Gulp — swallowed whole (and let go)', pat: 'A gentle tap on the head', wins: n => `${n} is stronger here`, even: 'Evenly matched' },
  ko: { twin: '쌍둥이 — 같은 박자', lean: '한 사람이 기대는 사이', feed: '한 사람이 채워 주는 사이', fuse: '섞임 — 세 번째 색', clash: '쾅! 그리고 꽁', gulp: '왕 — 한입에 꿀꺽 (그리고 다시 퉤)', pat: '머리를 톡톡', wins: n => `여기선 ${n} 쪽이 더 세`, even: '막상막하' },
  zh: { twin: '雙生——同一個節拍', lean: '一個靠著另一個', feed: '一個滋養另一個', fuse: '相融——第三種顏色', clash: '砰！——再敲一下頭', gulp: '啊嗚——一口吞下（再吐出來）', pat: '輕輕拍拍頭', wins: n => `這裡是${n}比較強`, even: '勢均力敵' },
};
const ez = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, seg = (ph, a, b) => ez((ph - a) / (b - a));
/** Two figures on one sheet, playing what interactionOf says, in a loop. */
export function pairFigureArt(a, b, seedA = 3, seedB = 5) {
  const FA = figureOf(a, seedA), FB = figureOf(b, seedB);
  if (!FA || !FB) { const one = FA || FB; return { rel: null, pa: one && one.p, pb: null, fill: one && one.fill, draw(g, t) { if (one) { sheet(g, PW, PH, [[0, one.fill.top], [.55, one.fill.mid], [1, one.fill.bot]]); drawBody(g, one, PW * .3, PH * .66, 300, t); mote(g, [0, 0, 80], PW * .7, PH * .5, 26 + 6 * Math.sin(t * 2), .6); }
      else { g.fillStyle = '#EDEAE3'; g.fillRect(0, 0, PW, PH); mote(g, [40, 20, 70], PW * .35, PH * .5, 30, .5); mote(g, [40, 20, 70], PW * .65, PH * .5, 30, .5); } grain(g, PW, PH, .14); } }; }
  const rel = SAJU.stemRelation(a.stem, b.stem), X = interactionOf(a.stem, b.stem), INTO = { wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' };
  const stars = (g, x, y, t, n, r, c) => { for (let i = 0; i < n; i++) { const an = t * 3 + i / n * TAU; mote(g, c, x + Math.cos(an) * r, y + Math.sin(an) * r * .35, 5, .95); } };
  const crown = (g, H, t, c) => { for (let i = -1; i <= 1; i++) mote(g, c, H.head[0] + i * 20, H.head[1] - 52 - (i ? 0 : 12) + Math.sin(t * 3 + i) * 3, 6, .95); };
  return { rel, kind: X.kind, strong: X.strong, pa: FA.p, pb: FB.p, fill: FA.fill, draw(g, t) {
    sheet(g, PW, PH, [[0, FA.fill.mid], [.3, FA.fill.mid], [.7, FB.fill.mid], [1, FB.fill.mid]], true);
    const sh = g.createLinearGradient(0, 0, 0, PH); sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = sh; g.fillRect(0, 0, PW, PH);
    const feet = PH * .64, S = 330, beat = .5 + .5 * Math.sin(t * 1.6), P = 6.5, ph = (t % P) / P, gold = [46, 100, 68];
    const wA = X.strong === 'A', W_ = wA ? FA : FB, L_ = wA ? FB : FA, dir = wA ? 1 : -1;   // the winner, the other, and which way the winner faces
    let xa = PW * .29, xb = PW * .71; const oa = {}, ob = {}, ow = wA ? oa : ob, ol = wA ? ob : oa; let after = () => {};
    const mv = (who, dx) => { if (who === ow) { if (wA) xa += dx * dir; else xb += dx * dir; } else { if (wA) xb -= dx * dir; else xa -= dx * dir; } };   // dx > 0 = toward the other
    if (X.kind === 'twin') { const hop = Math.abs(Math.sin(t * 2.4)) * 26; oa.lift = ob.lift = hop; xa += 46; xb -= 46; after = (A, B) => { const mx = (A.core[0] + B.core[0]) / 2, my = Math.min(A.core[1], B.core[1]) - 40; if (hop > 18) stars(g, mx, my, t, 6, 40, FA.light); for (let i = 0; i < 12; i++) { const v = i / 11; mote(g, FA.light, A.core[0] + (B.core[0] - A.core[0]) * v, my + 40 - Math.sin(v * Math.PI) * 26, 4, .4 + .5 * beat); } }; }
    if (X.kind === 'lean') { const k = .75 + .25 * Math.sin(t * .9); mv(ol, 92); ol.lean = -dir * .34 * k; ol.grow = .9; ow.grow = 1.08; ow.lean = dir * .03;
      after = (A, B) => { const Wn = wA ? A : B, Ls = wA ? B : A; crown(g, Wn, t, gold); const wood = FA.el === 'wood';
        for (let i = 0; i < (wood ? 26 : 12); i++) { const v = i / (wood ? 25 : 11), wind = wood ? Math.sin(v * TAU * 2.5 + t) * S * .3 * (1 - v * .3) : 0; mote(g, L_.me, Ls.head[0] + (Wn.head[0] - Ls.head[0]) * v * (wood ? 1 : .8) + wind * (wood ? v : 0), Ls.head[1] + 30 + (wood ? (Wn.core[1] - 40 - Ls.head[1]) * (1 - v) * .0 - v * 10 + (1 - v) * 60 : Math.sin(v * Math.PI) * -24), wood ? 5 : 4, .85); } }; }   // the vine winds up the tree (藤蘿繫甲)
    if (X.kind === 'feed') { ow.grow = 1 + .12 * beat; ol.grow = .93; ol.core = 1.5; after = (A, B) => { const G = wA ? B : A, R = wA ? A : B; for (let i = 0; i < 22; i++) { const v = (t * .35 + i / 22) % 1; mote(g, i % 3 ? L_.me : L_.light, G.core[0] + (R.core[0] - G.core[0]) * v, G.core[1] + (R.core[1] - G.core[1]) * v - Math.sin(v * Math.PI) * 70 + Math.sin(t * 2 + i) * 6, 5 + 3 * Math.sin(v * Math.PI), Math.sin(v * Math.PI) * .95); } }; }
    if (X.kind === 'fuse') { const k = .5 + .5 * Math.sin(t * .7); xa += 50 * k; xb -= 50 * k; oa.pool = ob.pool = 1.3; after = (A, B) => { const mx = (A.core[0] + B.core[0]) / 2, my = (A.core[1] + B.core[1]) / 2, c = sat(ST[INTO[X.into] || a.stem][0]), kk = .6 + .4 * k; mote(g, c, mx, my - 130 - 20 * kk, 36 * kk, .9); mote(g, sat(ST[INTO[X.into] || a.stem][1], 10, 70, 86), mx, my - 130 - 20 * kk, 74 * kk, .35);
        for (let i = 0; i < 14; i++) { const v = (t * .3 + i / 14) % 1, from = i % 2 ? A : B, F = i % 2 ? FA : FB; mote(g, v > .6 ? c : F.me, from.core[0] + (mx - from.core[0]) * v, from.core[1] + (my - 140 - from.core[1]) * v - Math.sin(v * Math.PI) * 30, 5, Math.sin(v * Math.PI) * .9); } }; }
    if (X.kind === 'clash') {   // back off → charge → crash → bonk → hehe
      const back = seg(ph, 0, .22) * (1 - seg(ph, .26, .36)), hit = seg(ph, .26, .36) * (1 - seg(ph, .46, .6)), bonk = Math.max(0, Math.sin(seg(ph, .5, .64) * Math.PI)), dizzy = seg(ph, .58, .66) * (1 - seg(ph, .9, 1)), hehe = seg(ph, .64, .7) * (1 - seg(ph, .9, 1));
      mv(ow, -34 * back + 74 * hit); mv(ol, -34 * back + 74 * hit); ow.lean = -dir * .1 * back + dir * .16 * hit + dir * .3 * bonk; ol.lean = dir * .1 * back - dir * .12 * hit; ow.lift = bonk * 46 + hehe * Math.abs(Math.sin(t * 9)) * 22; ol.squash = 1 - .3 * Math.max(bonk, dizzy * .55); ow.grow = 1 + .08 * hehe; ol.grow = 1 - .06 * dizzy;
      after = (A, B) => { const Wn = wA ? A : B, Ls = wA ? B : A, mx = (A.core[0] + B.core[0]) / 2, my = (A.core[1] + B.core[1]) / 2, burst = seg(ph, .33, .38) * (1 - seg(ph, .4, .56));
        if (burst > .02) { const r = rng(7); for (let i = 0; i < 22; i++) { const an = r() * TAU, d = (40 + r() * 150) * seg(ph, .33, .5); mote(g, i % 3 ? (i % 2 ? FA.me : FB.me) : gold, mx + Math.cos(an) * d, my + Math.sin(an) * d * .8, 4 + r() * 6, burst); } mote(g, gold, mx, my, 60 * burst, .5 * burst); }
        if (bonk > .05) mote(g, gold, Ls.head[0], Ls.head[1] - 30, 30 * bonk, .9 * bonk); if (dizzy > .05) stars(g, Ls.head[0], Ls.head[1] - 34, t, 5, 44, gold); if (hehe > .05) crown(g, Wn, t, gold); }; }
    if (X.kind === 'gulp') {   // swell → swallow → hehe → pop back out
      const open = seg(ph, .08, .26) * (1 - seg(ph, .78, .9)), eat = seg(ph, .24, .42) * (1 - seg(ph, .76, .86)), hehe = seg(ph, .44, .5) * (1 - seg(ph, .72, .78)), pop = Math.max(0, Math.sin(seg(ph, .78, .94) * Math.PI));
      ow.grow = 1 + .3 * open + .05 * hehe * Math.sin(t * 10); mv(ow, 70 * open); ow.lean = dir * .14 * open * (1 - eat) + hehe * Math.sin(t * 10) * .07; mv(ol, 150 * eat); ol.grow = 1 - .7 * eat; ol.alpha = 1 - .85 * eat; ol.lift = eat * 90 + pop * 50; ol.pool = 1 - eat; ow.core = 1 + .6 * eat;
      after = (A, B) => { const Wn = wA ? A : B; if (hehe > .05) { crown(g, Wn, t, gold); for (let i = 0; i < 3; i++) mote(g, L_.me, Wn.core[0] + Math.sin(t * 5 + i * 2) * 20, Wn.core[1] + 20 + Math.cos(t * 4 + i) * 14, 7, .8 * hehe); }   // the swallowed colour, still glowing in the belly
        if (pop > .1) stars(g, (wA ? B : A).head[0], (wA ? B : A).head[1] - 20, t, 4, 30 + 20 * pop, L_.light); }; }
    if (X.kind === 'pat') {   // lean over → tap, tap → the other settles
      const over = seg(ph, .1, .28) * (1 - seg(ph, .66, .8)), tap = Math.max(0, Math.sin(seg(ph, .3, .44) * Math.PI)) + Math.max(0, Math.sin(seg(ph, .46, .6) * Math.PI)), calm = seg(ph, .6, .7) * (1 - seg(ph, .92, 1));
      mv(ow, 40 * over); ow.lean = dir * .2 * over; ow.grow = 1.06; ol.squash = 1 - .1 * tap; ol.grow = .94; ol.lean = -(L_.yang ? 0 : .07) * calm;
      after = (A, B) => { const Wn = wA ? A : B, Ls = wA ? B : A; crown(g, Wn, t, gold); const hx = Ls.head[0] - dir * 6, hy = Ls.head[1] - 46 - (1 - tap) * 46 * over; if (over > .05) { mote(g, W_.me, hx, hy, 15, .95 * over); mote(g, W_.light, hx, hy, 30, .4 * over); } if (tap > .6) stars(g, Ls.head[0], Ls.head[1] - 20, t, 3, 26, gold);
        if (calm > .05) { g.save(); g.globalAlpha = calm; g.translate(Ls.core[0], feet + 14); g.scale(1, .3); g.strokeStyle = hsl(W_.me, .8); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, S * 1.1, 0, TAU); g.stroke(); g.restore(); } }; }
    // the stronger one is drawn last (in front), so a gulp reads
    let A, B; if (wA) { B = drawBody(g, FB, xb, feet, S, t, ob); A = drawBody(g, FA, xa, feet, S, t, oa); } else { A = drawBody(g, FA, xa, feet, S, t, oa); B = drawBody(g, FB, xb, feet, S, t, ob); }
    after(A, B); grain(g, PW, PH, .16);
  } };
}
/** keep a canvas animated. → { stop(), dance(sec), card(label) → a postcard canvas } */
export function animateFigure(canvas, who, seed = 7) {
  const F = figureOf(who, seed), g = canvas.getContext('2d'); let raf = 0, danceUntil = 0, alive = true;
  const frame = now => { if (!alive) return; const t = now / 1000, d = Math.max(0, Math.min(1, (danceUntil - t) / .6)); if (!document.hidden && canvas.offsetParent) drawFigure(g, F, canvas.width, canvas.height, t, d); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return { stop() { alive = false; cancelAnimationFrame(raf); }, dance(sec = 4) { danceUntil = performance.now() / 1000 + sec; },
    /** a postcard, 1000 × 1414 with a quiet caption: { title, line, right } */
    card({ title = '', line = '', right = 'THE COLOUR OF QI · 2026', cjk = false } = {}) { const c = document.createElement('canvas'); c.width = 1500; c.height = Math.round(1500 * PH / PW); const x = c.getContext('2d'); drawFigure(x, F, c.width, c.height, 7.3, 0);
      const ink = 'rgba(20,24,36,.9)'; x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.font = `${cjk ? '500' : 'italic 400'} 78px "Instrument Serif", "Noto Serif KR", Georgia, serif`; x.fillText(title, 90, c.height - 210);
      x.font = `${cjk ? '400' : 'italic 400'} 40px "Instrument Serif", "Noto Serif KR", Georgia, serif`; x.globalAlpha = .85; x.fillText(line, 92, c.height - 146); x.globalAlpha = .7; x.font = '500 24px "IBM Plex Mono", monospace'; x.fillText('CLOSER — everybody has their own aura', 92, 110); x.textAlign = 'right'; x.fillText(right, c.width - 90, 110); return c; } };
}

// ───────── the world's people (20 Nov 16:09, Hayeon: "world 속 캐릭터에도 아바타 적용") ─────────
// One small bitmap per person, painted once (the blur is paid for once; a frame is one drawImage each). Feet at (w / 2, footY).
const SP = { w: 230, h: 300, footY: 268, S: 150 };
export function figureSprite(F, q = 1, o = {}) {
  const P = o.sp || SP;   // o.sp: a roomier box, so that a close-up never cuts the halo (the pre-show)
  const c = document.createElement('canvas'); c.width = Math.ceil(P.w * q); c.height = Math.ceil(P.h * q); const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0);
  drawBody(g, F, P.w / 2, P.footY, P.S, F.seed * 1.7, { pool: 0, ...o }); return { c, ...P, top: HEIGHT[F.el] * (HEAD_Y[F.el] + .1) * P.S * (F.yang ? 1 : 1) };
}
/** the crowd before they are found: the same five forms, one flat tone (paper: soft grey · dark: a near-black silhouette) */
const crowd = new Map();
export function crowdSprite(i, q, dark) { const key = (i % 4) + '|' + q + '|' + dark; let s = crowd.get(key); if (s) return s;
  // (16:15, Hayeon: the whole picture must not go beyond the posters) one slender figure in four heights; on the dark floor a dusk-blue shade with a paler head, on paper a soft grey
  const F = figureOf({ stem: '庚', chart: null }, 3 + i); s = figureSprite(F, q, { form: 'slim', flat: true, core: 0, grow: [.9, 1, 1.07, .96][i % 4], flatCol: dark ? 'hsl(226,26%,17%)' : 'hsl(225,10%,68%)' }); crowd.set(key, s); return s; }
