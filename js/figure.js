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

const TAU = Math.PI * 2, hsl = (c, a = 1) => `hsla(${Math.round(c[0])},${Math.round(c[1])}%,${Math.round(c[2])}%,${a})`;
const sat = (c, ds = 14, l0 = 50, l1 = 70) => [c[0], Math.min(100, c[1] + ds), Math.max(l0, Math.min(l1, c[2]))];
// the five bodies, as closed paths in a unit box: x −1…1, y 0 (feet) … 1 (shoulders). k = sway phase
const BODY = {
  wood(p, t) { const w0 = .26, w1 = .36; p.moveTo(-w0, 0); p.bezierCurveTo(-w0 - .04, .4, -w1, .7, -w1, .88); p.bezierCurveTo(-w1, 1.04, w1, 1.04, w1, .88); p.bezierCurveTo(w1, .7, w0 + .04, .4, w0, 0); p.bezierCurveTo(w0 * .5, -.05, -w0 * .5, -.05, -w0, 0); },
  fire(p, t) { const s = Math.sin(t * 1.3) * .05; p.moveTo(-.5, .04); p.bezierCurveTo(-.74, .34, -.3, .56, -.16 + s, .82); p.bezierCurveTo(-.08 + s, .95, s, 1.02, s, 1.08); p.bezierCurveTo(s, 1.02, .08 + s, .95, .16 + s, .82); p.bezierCurveTo(.3, .56, .74, .34, .5, .04); p.bezierCurveTo(.3, -.06, -.3, -.06, -.5, .04); },
  earth(p, t) { p.moveTo(-.62, .02); p.bezierCurveTo(-.7, .3, -.66, .62, -.5, .74); p.bezierCurveTo(-.3, .86, .3, .86, .5, .74); p.bezierCurveTo(.66, .62, .7, .3, .62, .02); p.bezierCurveTo(.4, -.06, -.4, -.06, -.62, .02); },
  metal(p, t) { p.ellipse(0, .46, .48, .48, 0, 0, TAU); },
  water(p, t) { const n = 48; for (let i = 0; i <= n; i++) { const a = i / n * TAU, sy = -Math.sin(a), r = .45 + .05 * Math.sin(a * 3 + t * 1.1) + .03 * Math.sin(a * 5 - t * .8), tip = Math.max(0, sy) ** 4 * .26;   // a drop: the top drawn up to a soft point
      const x = Math.cos(a) * r * (1 - Math.max(0, sy) ** 3 * .45), y = .5 + sy * r * .92 + tip; i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); },
};
// (20 Nov 15:48, Hayeon: "부드러운 느낌 유지하는 선에서 사알짝만 더 형태") a little more form, added to each body in the same unit box:
//   木 two or three blunt arms reaching out like boughs · 火 small tongues flickering out on every side · 土 a gathering of grains around the mound
//   水 a drop with a direction — it leans, a tail of smaller drops behind it · 金 stays a pure round
const cap = (p, x0, y0, x1, y1, r) => { const n = 7; for (let i = 0; i <= n; i++) { const k = i / n, rr = r * (1 - k * .25), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; p.moveTo(x + rr, y); p.arc(x, y, rr, 0, TAU); } };
const MORE = {
  wood(p, t, yang) { const s = Math.sin(t * .9) * .015; cap(p, -.26, .62, -.6, .86 + s, .085); cap(p, .28, .5, .62, .7 - s, .08); if (yang) cap(p, .22, .82, .46, 1.04 + s, .07); },
  fire(p, t) { for (let i = 0; i < 7; i++) { if (i === 3) continue; const a = -Math.PI * .08 + i / 6 * Math.PI * 1.16, fl = .5 + .5 * Math.sin(t * 2.3 + i * 1.7), r0 = .44, r1 = .56 + .08 * fl, cx = Math.cos(a), cy = Math.sin(a);
      cap(p, cx * r0, .34 + cy * r0 * .8, cx * r1, .34 + cy * r1 * .9, .055); } },
  earth(p, t) { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .3, rr = .05 + .035 * ((i * 7) % 5) / 4, d = 1 + .04 * Math.sin(t * .8 + i), x = Math.cos(a) * .7 * d, y = .36 + Math.sin(a) * .42 * d; if (y < .02) continue; p.moveTo(x + rr, y); p.arc(x, y, rr, 0, TAU); } },
  metal() {},
  water(p, t) { for (let i = 1; i <= 3; i++) { const x = -.3 - i * .17, y = .86 + i * .13 + Math.sin(t * 1.2 + i) * .02, r = .085 - i * .018; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } },
};
const HEIGHT = { wood: 1.18, fire: 1.0, earth: .82, metal: .92, water: .95 }, HEAD_Y = { wood: 1.2, fire: 1.3, earth: 1.06, metal: 1.16, water: 1.2 };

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
const layer = document.createElement('canvas');

/** draw the figure on a sheet W × H at time t. dance 0…1 lifts and sways it. */
export function drawFigure(g, F, W, H, t = 0, dance = 0) {
  if (!F) return; const u = W / 1000;
  // the sheet: the artwork's own field
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, css(F.fill.top)); bg.addColorStop(.55, css(F.fill.mid)); bg.addColorStop(1, css(F.fill.bot)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const cx = W / 2, feet = H * .74, S = 430 * u * (F.yang ? 1.06 : .9), bob = Math.sin(t * 1.4) * 8 * u + dance * Math.abs(Math.sin(t * 6)) * 40 * u, lean = (F.el === 'water' ? .2 : F.yang ? 0 : .07) + Math.sin(t * .8) * .02 + dance * Math.sin(t * 6) * .12;
  // the pool of light under the feet
  g.save(); g.translate(cx, feet + 14 * u); g.scale(1, .3); const pr = S * 1.25 * (1 + .04 * Math.sin(t * 1.4));
  const pg = g.createRadialGradient(0, 0, 0, 0, 0, pr); pg.addColorStop(0, hsl([F.pool[0][0], F.pool[0][1], 92], .95)); pg.addColorStop(.28, hsl(F.pool[0], .85)); pg.addColorStop(.62, hsl(F.pool[1], .5)); pg.addColorStop(1, hsl(F.pool[1], 0));
  g.fillStyle = pg; g.beginPath(); g.arc(0, 0, pr, 0, TAU); g.fill();
  for (let i = 1; i <= F.rings; i++) { g.strokeStyle = hsl([F.pool[0][0], 60, 96], .5 - i * .07); g.lineWidth = 2.2 * u / .3 * .3; g.beginPath(); g.arc(0, 0, pr * (.3 + i * .13) * (1 + .02 * Math.sin(t * 1.4 - i)), 0, TAU); g.stroke(); }
  g.restore();
  // the body and head, painted on their own layer (so the blur and the steps stay inside the figure's light)
  if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; } const L = layer.getContext('2d'); L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, W, H);
  const hgt = S * HEIGHT[F.el], toX = x => x * S * .5, steps = F.strong ? 5 : 1;
  const paint = (scale, alpha, blur) => {
    L.save(); L.translate(cx, feet - bob); L.rotate(lean); L.filter = blur ? `blur(${blur}px)` : 'none'; L.globalAlpha = alpha;
    const path = new Path2D(), m = new DOMMatrix().scale(S * .5 * scale * 2, -hgt * scale); const m2 = m.translate(0, (1 - 1 / scale) * .46), raw = new Path2D(); BODY[F.el](raw, t); path.addPath(raw, m2); const ex = new Path2D(); MORE[F.el](ex, t, F.yang); path.addPath(ex, m2);
    const head = new Path2D(), hy = -hgt * HEAD_Y[F.el], hr = S * .15 * scale; head.arc(Math.sin(t * .9) * 4 * u, hy, hr, 0, TAU);
    let gr;
    if (F.yang) { gr = L.createLinearGradient(0, 0, 0, -hgt * 1.4); gr.addColorStop(0, hsl(F.ground)); gr.addColorStop(.42, hsl(F.me)); gr.addColorStop(.8, hsl(F.light)); gr.addColorStop(1, hsl(F.sky)); }
    else { gr = L.createRadialGradient(0, -hgt * .52, 0, 0, -hgt * .52, hgt * .95); gr.addColorStop(0, hsl(F.light)); gr.addColorStop(.4, hsl(F.me)); gr.addColorStop(.78, hsl(F.ground)); gr.addColorStop(1, hsl(F.sky)); }
    L.fillStyle = gr; L.fill(path); L.fill(head); L.restore(); };
  paint(1.16, .55, 46 * u);                                                   // the aura: the same shape, wide and blurred
  if (steps > 1) for (let i = steps; i >= 1; i--) paint(.72 + i * .07, .5, 2 * u);   // a strong chart: contour steps
  else paint(1, 1, 9 * u);                                                      // a gentle chart: one soft body
  paint(steps > 1 ? .72 : .9, steps > 1 ? .9 : .55, steps > 1 ? 1.5 * u : 3 * u);
  // the warm core: what keeps you
  L.save(); L.translate(cx, feet - bob); L.rotate(lean); L.globalCompositeOperation = 'lighter'; const cy = -hgt * .56, cr = S * .15 * (1 + .1 * Math.sin(t * 2));
  const cg = L.createRadialGradient(0, cy, 0, 0, cy, cr); cg.addColorStop(0, hsl([F.need[0], 90, 92], .8)); cg.addColorStop(.3, hsl(F.need, .55)); cg.addColorStop(1, hsl(F.need, 0)); L.fillStyle = cg; L.beginPath(); L.arc(0, cy, cr, 0, TAU); L.fill(); L.restore();
  g.drawImage(layer, 0, 0);
  // motes of the same light, rising
  const r = rng(F.seed * 7 + 3); for (let i = 0; i < 46; i++) { const a0 = r() * TAU, d = S * (.5 + r() * .9), sp = .05 + r() * .12, ph = (t * sp + r()) % 1, x = cx + Math.cos(a0) * d * .8, y = feet - ph * hgt * 1.7 - r() * 40 * u, c = [F.me, F.light, F.need, F.pool[0]][i % 4], al = Math.sin(ph * Math.PI) * .8, rr = (2 + r() * 5) * u;
    const mg = g.createRadialGradient(x, y, 0, x, y, rr * 3); mg.addColorStop(0, hsl([c[0], c[1], 92], al)); mg.addColorStop(.4, hsl(c, al * .6)); mg.addColorStop(1, hsl(c, 0)); g.fillStyle = mg; g.fillRect(x - rr * 3, y - rr * 3, rr * 6, rr * 6); }
  grain(g, W, H, .16);
}
/** keep a canvas animated. → { stop(), dance(sec), card(label) → a postcard canvas } */
export function animateFigure(canvas, who, seed = 7) {
  const F = figureOf(who, seed), g = canvas.getContext('2d'); let raf = 0, danceUntil = 0, alive = true;
  const frame = now => { if (!alive) return; const t = now / 1000, d = Math.max(0, Math.min(1, (danceUntil - t) / .6)); if (!document.hidden && canvas.offsetParent) drawFigure(g, F, canvas.width, canvas.height, t, d); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return { stop() { alive = false; cancelAnimationFrame(raf); }, dance(sec = 4) { danceUntil = performance.now() / 1000 + sec; },
    /** a postcard, 1000 × 1414 with a quiet caption: { title, line, right } */
    card({ title = '', line = '', right = 'CLOSER · 2026', cjk = false } = {}) { const c = document.createElement('canvas'); c.width = 1500; c.height = Math.round(1500 * PH / PW); const x = c.getContext('2d'); drawFigure(x, F, c.width, c.height, 7.3, 0);
      const ink = 'rgba(20,24,36,.9)'; x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.font = `${cjk ? '500' : 'italic 400'} 78px "Instrument Serif", "Noto Serif KR", Georgia, serif`; x.fillText(title, 90, c.height - 210);
      x.font = `${cjk ? '400' : 'italic 400'} 40px "Instrument Serif", "Noto Serif KR", Georgia, serif`; x.globalAlpha = .85; x.fillText(line, 92, c.height - 146); x.globalAlpha = .7; x.font = '500 24px "IBM Plex Mono", monospace'; x.fillText('CLOSER — everybody has their own aura', 92, 110); x.textAlign = 'right'; x.fillText(right, c.width - 90, 110); return c; } };
}
