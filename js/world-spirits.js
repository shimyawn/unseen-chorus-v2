// Unseen Chorus — Version B: each of the ten spirits has its own way of being in the city (Hayeon).
// 癸 surfs and makes its own way, 丙 shines on people, 丁 hands out small flames, and so on. Same line as the city: light marks on
// the paper. Everything is per resident and cheap. Only the newest residents draw their effects. Older ones keep the way
// of walking and now and then leave a mark, so three hundred residents cost about what forty do. They rest during the chorus.
import { TAU, clamp, mulberry, hslStr, blobPts, fillBlob, sketchBlob, wline } from './hand.js';

/** speed and pause multiply the visitor's own; weave, tilt in the walk; straight: keeps going at crossings */
export const SPIRIT_WALK = {
  甲: { word: 'walks straight and plants saplings', speed: .9, pause: .7, straight: true },
  乙: { word: 'winds along, leaving vines and flowers', speed: 1.05, pause: .8, weave: .18, tilt: .06 },
  丙: { word: 'shines on everyone it passes', speed: 1, pause: .7 },
  丁: { word: 'hands small flames to passers-by', speed: .9, pause: 1 },
  戊: { word: 'moves slowly, and people gather where it stands', speed: .55, pause: 3 },
  己: { word: 'sows seeds that flower behind it', speed: .8, pause: 1.1 },
  庚: { word: 'marches straight, striking sparks', speed: 1.15, pause: .25, straight: true },
  辛: { word: 'stops to flash, and things near it glint', speed: .95, pause: 1.3 },
  壬: { word: 'rolls like a tide, colouring what it reaches', speed: .85, pause: .7, heave: .05 },
  癸: { word: 'surfs its own wake, and the crowd parts', speed: 1.35, pause: .25, weave: .3, tilt: .14 },
};
export const SPIRIT_FX = {
  full: 40,               // this many newest residents draw their effects
  citizenRate: .25,       // older residents act this much as often
  maxParticles: 160, maxTouched: 50,
  notesPerSec: .9, marksPerSec: 1.6,
  scanSec: .35,
  drawScale: .6,          // Hayeon: small marks on small people look sweeter, and the city gets more colourful
};

export function createSpirits(env){
  const C = SPIRIT_FX, parts = [], touched = new Set();
  let notes = 0, marks = 0, grid = null, gridT = 0, rankT = 0, quiet = false;
  // P: distances and where things sit on the body. D: how big the drawings are.
  const P = () => env.PERSON(), D = () => env.PERSON() * C.drawScale, size = p => Math.min(p.big || 1, 1.6), col = p => env.stems[p.stem], pan = p => (p.x / env.W()) * 1.6 - .8;
  const busy = p => p.meet || p.ring || p.hugging > 0 || p.ascending || p.danceT > 0 || p.entryT > 0 || p.wall || p.goto;

  // what the avatar just did, in words for its visitor's phone
  function tell(p, text){ if (env.tell) env.tell(p, text); }
  function sing(p, step, vel = .05){ if (notes < 1) return; notes--; env.audio.sing(p.stem, step, 0, vel, pan(p), 1); }
  function mark(x, y, kind, c, rate){ if (marks < 1 || Math.random() > rate) return false; marks--; env.mark(x, y, kind, c); return true; }
  function part(o){ if (parts.length < C.maxParticles) parts.push({ vx: 0, vy: 0, g: 0, s: .2, life: 1, fade: 1, ...o }); }
  function buildGrid(){
    grid = new Map();
    for (const q of env.people()){ if (q.resident || q.meet || q.ring || q.hugging || q.ascending || q.goto) continue; const k = Math.floor(q.x / 80) * 4096 + Math.floor(q.y / 80); let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(q); }
  }
  /** grey people within r of p */
  function near(p, r, fn){
    const n = Math.ceil(r / 80), cx = Math.floor(p.x / 80), cy = Math.floor(p.y / 80);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++){ const g = grid.get((cx + i) * 4096 + cy + j); if (!g) continue; for (const q of g){ const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < r) fn(q, d); } }
  }
  function wake(q, level, sec){ q.target = Math.max(q.target || 0, level); q.tintT = Math.max(q.tintT || 0, sec); }
  // a line on the slowly fading walking layer, each time the walker has moved on a little
  function trail(p, gap, paint){
    if (p.wkX == null || Math.hypot(p.x - p.wkX, p.y - p.wkY) > P() * 4){ p.wkX = p.x; p.wkY = p.y; return; }
    if (Math.hypot(p.x - p.wkX, p.y - p.wkY) < gap) return;
    const g = env.trail(); if (g){ g.save(); g.lineCap = 'round'; paint(g, p.wkX, p.wkY, p.x, p.y); g.restore(); }
    p.wkX = p.x; p.wkY = p.y;
  }

  // ───────── what each spirit does, every frame it is free ─────────
  const ACT = {
    // plants a sapling, which takes root as a small green mark
    甲(p, t, k){
      if (p.plant){ p.plant.u += env.dt() / 2.4; p.pause = Math.max(p.pause, .1); if (p.plant.u >= 1){ mark(p.plant.x, p.plant.y, 'sprout', col(p).c1, 1); p.plant = null; tell(p, 'You planted a sapling.'); } return; }
      if (t > (p.fxAt ??= t + 4 + Math.random() * 8)){ p.fxAt = t + (9 + Math.random() * 8) / k; if (k < 1) return void mark(p.x, p.y + 2, 'sprout', col(p).c1, 1); p.plant = { x: p.x + p.dir * P() * .7, y: p.y + 1, u: 0 }; p.pause = Math.max(p.pause, 2.5); sing(p, 1); }
      if (k === 1 && Math.random() < .012) part({ x: p.x + (Math.random() - .5) * P(), y: p.y - P() * 1.3 * size(p), vx: (Math.random() - .5) * 8, vy: 10, c: col(p).c1, s: .13, fade: .4 });
    },
    // vines along the road, a flower now and then
    乙(p, t, k){
      if (k === 1) trail(p, P() * .28, (g, x0, y0, x1, y1) => { const s = Math.sin(t * 3) * P() * .22; g.strokeStyle = hslStr(col(p).c1, .3, -8); g.lineWidth = Math.max(.8, D() * .08); g.beginPath(); g.moveTo(x0, y0 + 2); g.quadraticCurveTo((x0 + x1) / 2 + s, (y0 + y1) / 2 + 2 - s, x1, y1 + 2); g.stroke(); });
      if (t > (p.fxAt ??= t + 3 + Math.random() * 4)){ p.fxAt = t + (4 + Math.random() * 4) / k; if (mark(p.x, p.y + 3, 'flower', col(p).c2, 1)) tell(p, 'A flower opened where you walked.'); }
    },
    // whoever it passes takes colour
    丙(p, t, k){
      if (t < (p.scanAt ?? 0)) return; p.scanAt = t + C.scanSec / k;
      let lit = 0; near(p, P() * 2.6 * size(p), q => { wake(q, .85, 2.2); lit++; }); if (lit) tell(p, 'Your light fell on someone, and they took colour.');
    },
    // one small flame to whoever is close, which burns a while on its own
    丁(p, t, k){
      if (t < (p.scanAt ?? 0)) return; p.scanAt = t + C.scanSec / k;
      if (t < (p.fxAt ?? 0) || touched.size >= C.maxTouched) return;
      let best = null, bd = P() * 1.9; near(p, bd, (q, d) => { if (!(q.flameT > 0) && d < bd){ best = q; bd = d; } });
      if (!best) return;
      p.fxAt = t + 1.6 / k; best.flameT = 6 + Math.random() * 3; best.dir = p.x >= best.x ? 1 : -1; wake(best, .7, 3); touched.add(best); sing(p, 2 + Math.floor(Math.random() * 3), .04); tell(p, 'You gave a small flame to a passer-by.');
      if (k === 1) for (let i = 0; i < 4; i++) part({ x: p.x, y: p.y - P() * .9 * size(p), vx: (best.x - p.x) * 1.5 + (Math.random() - .5) * 12, vy: (best.y - p.y) * 1.5 - 8, c: { h: 32, s: 95, l: 60 }, s: .16, fade: 1.6 });
    },
    // stands, and the people nearby stop and lean in
    戊(p, t, k){
      p.standK = clamp((p.standK || 0) + env.dt() * (p.pause > 0 ? 1 : -1.6), 0, 1);
      if (t > (p.fxAt ??= t + 3 + Math.random() * 6)){ p.fxAt = t + (10 + Math.random() * 8) / k; p.pause = Math.max(p.pause, 5); sing(p, 0, .05); tell(p, 'You stopped, and people gathered round you.'); }
      if (p.pause <= 0 || t < (p.scanAt ?? 0)) return; p.scanAt = t + C.scanSec * 2 / k;
      near(p, P() * 2.6, q => { q.pause = Math.max(q.pause || 0, 1.4); q.dir = p.x >= q.x ? 1 : -1; wake(q, .55, 1.6); });
    },
    // throws seeds that land as flowers
    己(p, t, k){
      if (t <= (p.fxAt ??= t + 2 + Math.random() * 3)) return;
      p.fxAt = t + (2.6 + Math.random() * 2) / k;
      const c = col(p).c1, x = p.x + (Math.random() - .5) * P() * 3, y = p.y + (Math.random() - .3) * P();
      if (k === 1) for (let i = 0; i < 4; i++) part({ x: p.x, y: p.y - P() * .8, vx: (x - p.x) * .9 + (Math.random() - .5) * 18, vy: -22 - Math.random() * 14, g: 46, c, s: .12, fade: 1, until: p.y + 2 });
      if (mark(x, y, Math.random() < .6 ? 'flower' : 'sprout', col(p).c2, .75)) tell(p, 'You sowed seeds, and something came up.');
    },
    // sparks at every step
    庚(p, t, k){
      if (k < 1 || !p.walking || t < (p.fxAt ?? 0)) return; p.fxAt = t + .42 + Math.random() * .2;
      for (let i = 0; i < 3; i++) part({ x: p.x - p.dir * P() * .2, y: p.y, vx: -p.dir * (14 + Math.random() * 26), vy: -18 - Math.random() * 26, g: 90, c: { h: 40, s: 80, l: 74 }, s: .1, fade: 2.6 });
      if (Math.random() < .02 && mark(p.x, p.y + 2, 'chips', col(p).c1, 1)) tell(p, 'Sparks flew from your steps.');
    },
    // stops, flashes, and everything close glints
    辛(p, t, k){
      if (t <= (p.fxAt ??= t + 3 + Math.random() * 6)) return;
      p.fxAt = t + (8 + Math.random() * 6) / k; p.pause = Math.max(p.pause, 1.4); p.flashAt = t; sing(p, 4, .05); tell(p, 'You flashed, and everything near you glinted.');
      near(p, P() * 2.6, q => { if (touched.size < C.maxTouched){ q.glintT = 2.4 + Math.random(); touched.add(q); } });
      if (k === 1) for (let i = 0; i < 8; i++){ const a = i / 8 * TAU; part({ x: p.x, y: p.y - P() * .8 * size(p), vx: Math.cos(a) * 44, vy: Math.sin(a) * 30, c: { h: (i * 45 + t * 40) % 360, s: 80, l: 72 }, s: .14, fade: 1.8 }); }
      mark(p.x, p.y + 3, 'gem', col(p).c1, .2);
    },
    // a broad blue wash, and the street takes colour as the tide reaches it
    壬(p, t, k){
      if (k === 1) trail(p, P() * .5, (g, x0, y0, x1, y1) => { g.strokeStyle = hslStr(col(p).c1, .028, 0); g.lineWidth = D() * 1.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
      if (t > (p.fxAt ??= t + 2 + Math.random() * 3)){ p.fxAt = t + 3.4 / k; env.bloom(p.x, p.y + 2, col(p).c1, .55); sing(p, 0, .04); near(p, P() * 2.8, q => wake(q, .8, 2)); tell(p, 'Your tide washed over the street.'); }
    },
    // surfs: a wake behind, and the crowd ahead steps out of the way
    癸(p, t, k){
      trail(p, P() * .26, (g, x0, y0, x1, y1) => {
        const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * D() * .42, ny = dx / L * D() * .42, c = col(p).c1;
        g.strokeStyle = hslStr(c, k === 1 ? .08 : .03, -6); g.lineWidth = D() * .7; g.beginPath(); g.moveTo(x0, y0 + 2); g.lineTo(x1, y1 + 2); g.stroke();
        if (k === 1){ g.strokeStyle = hslStr(c, .22, -14); g.lineWidth = Math.max(.8, D() * .07); for (const d of [-1, 1]){ g.beginPath(); g.moveTo(x0 + nx * d, y0 + 2 + ny * d); g.lineTo(x1 + nx * d, y1 + 2 + ny * d); g.stroke(); } }
      });
      if (k === 1 && p.walking && Math.random() < .28) part({ x: p.x - p.dir * P() * .7, y: p.y, vx: -p.dir * (14 + Math.random() * 22), vy: -18 - Math.random() * 18, g: 70, c: col(p).c2, s: .09, fade: 1.8 });
      if (t < (p.scanAt ?? 0)) return; p.scanAt = t + C.scanSec / 2 / k;
      const ahead = { x: p.x + p.dir * P() * 1.4, y: p.y };
      near(ahead, P() * 1.9, (q, d) => { const side = q.y >= p.y ? 1 : -1, push = (1 - d / (P() * 1.9)) * P() * .55; q.y += side * push; q.dir = q.x >= p.x ? -1 : 1; if (Math.random() < .08) q.hopT = .3; wake(q, .4, 1); tell(p, 'You surfed through, and the crowd stepped aside.'); });
    },
  };

  // ───────── drawn under the figure, on the ground ─────────
  const UNDER = {
    甲(ctx, p, t){
      if (!p.plant) return; const { x, y, u } = p.plant, c = col(p).c1, h = D() * 1.5 * Math.min(1, u * 1.5), rr = mulberry(p.id * 3 + 1);
      wline(ctx, x, y, x + D() * .05, y - h, rr, .3, Math.max(1, D() * .12), hslStr(c, .95, -22));
      const leaf = Math.max(0, u - .35) / .65; if (leaf > 0) fillBlob(ctx, blobPts(x, y - h, D() * .62 * leaf, D() * .54 * leaf, 7, .22, rr), hslStr(c, .85, -2));
    },
    丙(ctx, p, t){ const c = col(p), mid = p.y - P() * .55 * size(p), R0 = D() * 3 * size(p) * (1 + Math.sin(t * 1.8) * .07); ctx.save(); ctx.globalAlpha = .5; ctx.drawImage(env.glow(c.c1), p.x - R0, mid - R0 * .85, R0 * 2, R0 * 1.7); ctx.globalAlpha = .4; const r = R0 * .55; ctx.drawImage(env.glow(c.c2), p.x - r, mid - r, r * 2, r * 2); ctx.restore(); },
    丁(ctx, p, t){ const c = col(p), R0 = D() * 1.5 * (1 + Math.sin(t * 11 + p.id) * .05), y = p.y - P() * 1.02 * size(p); ctx.save(); ctx.globalAlpha = .45; ctx.drawImage(env.glow(c.c1), p.x + (p.dir || 1) * P() * .42 * size(p) - R0, y - R0, R0 * 2, R0 * 2); ctx.restore(); },
    戊(ctx, p, t){
      const k = p.standK || 0; if (k < .02) return; const s = D() * size(p), rr = mulberry(p.id * 5 + 2), c = col(p).c1, pts = [[-3, 0], [-1.9, -.8], [-1.2, -.45], [-.2, -1.35], [.8, -.5], [1.6, -.95], [3, 0]];
      ctx.save(); ctx.globalAlpha = .55 * k; ctx.fillStyle = hslStr(c, .55, 8); ctx.beginPath(); pts.forEach(([a, b], i) => { const x = p.x + a * s, y = p.y + b * s * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill();
      for (let i = 1; i < pts.length; i++) wline(ctx, p.x + pts[i - 1][0] * s, p.y + pts[i - 1][1] * s * k, p.x + pts[i][0] * s, p.y + pts[i][1] * s * k, rr, .3, Math.max(1, s * .06), hslStr(c, 1, -24)); ctx.restore();
    },
    壬(ctx, p, t){
      const c = col(p).c1, s = D() * size(p); ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++){ const u = (t * .33 + i / 3 + p.id * .13) % 1, r = s * (.7 + u * 2.3); ctx.globalAlpha = (1 - u) * .7; ctx.strokeStyle = hslStr(c, 1, -10); ctx.lineWidth = Math.max(.8, s * .08 * (1 - u) + .4); ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, r, r * .36, 0, 0, TAU); ctx.stroke(); }
      ctx.restore();
    },
    // the wave under its feet: a curl behind, foam at the crest. This one stays close to the figure's own size, or it can't carry them.
    癸(ctx, p, t){
      const s = D() * 1.25 * size(p), d = p.dir || 1, c = col(p), f = p.walking ? 1 : .55, x = p.x + pose(p, t).dx, y = p.y + 2, rr = mulberry(Math.floor(t * 7) + p.id);
      ctx.save(); ctx.lineCap = 'round';
      fillBlob(ctx, blobPts(x - d * s * .1, y, s * .95 * f, s * .2, 8, .14, rr), hslStr(c.c1, .78, -6));
      ctx.strokeStyle = hslStr(c.c1, .95, -18); ctx.lineWidth = Math.max(1, s * .13); ctx.beginPath(); ctx.moveTo(x + d * s * .8 * f, y); ctx.quadraticCurveTo(x - d * s * .7, y + s * .08, x - d * s * 1.15 * f, y - s * .62 * f); ctx.quadraticCurveTo(x - d * s * 1.15 * f, y - s * .98 * f, x - d * s * .78 * f, y - s * .8 * f); ctx.stroke();
      ctx.strokeStyle = hslStr(c.c2, .9, 10); ctx.lineWidth = Math.max(.8, s * .07); ctx.beginPath(); ctx.moveTo(x - d * s * 1.7 * f, y + s * .06); ctx.quadraticCurveTo(x - d * s * 1.2, y - s * .14, x - d * s * .6, y + s * .04); ctx.stroke();
      fillBlob(ctx, blobPts(x - d * s * .78 * f, y - s * .8 * f, s * .16, s * .12, 6, .3, rr), 'rgba(255,255,255,.95)');
      ctx.restore();
    },
  };

  // ───────── drawn over the figure ─────────
  const cross = (ctx, x, y, r, a, colr) => { ctx.globalAlpha = a; ctx.strokeStyle = colr; ctx.lineWidth = Math.max(.8, r * .22); ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); };
  const flame = (ctx, x, y, s, t, id, a = 1) => {
    const lick = 1 + Math.sin(t * 13 + id) * .14 + Math.sin(t * 7.3 + id * 2) * .1;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'hsla(22,95%,55%,.95)'; ctx.beginPath(); ctx.moveTo(x, y - s * 1.5 * lick); ctx.bezierCurveTo(x + s * .95, y - s * .35, x + s * .6, y + s * .5, x, y + s * .5); ctx.bezierCurveTo(x - s * .6, y + s * .5, x - s * .95, y - s * .35, x, y - s * 1.5 * lick); ctx.fill();
    ctx.fillStyle = 'hsla(48,100%,72%,.95)'; ctx.beginPath(); ctx.ellipse(x, y + s * .05, s * .3, s * .48, 0, 0, TAU); ctx.fill(); ctx.restore();
  };
  const OVER = {
    乙(ctx, p, t){
      const b = P() * size(p), s = D() * size(p), c = col(p); ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(.8, s * .08); ctx.strokeStyle = hslStr(c.c2, .95, -18);
      for (const off of [0, Math.PI]){ ctx.beginPath(); for (let i = 0; i <= 7; i++){ const a = i * .95 + t * 1.3 + off, x = p.x + Math.cos(a) * b * .4, y = p.y - i * b * .2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); const a = 7 * .95 + t * 1.3 + off; fillBlob(ctx, blobPts(p.x + Math.cos(a) * b * .4, p.y - 7 * b * .2, s * .17, s * .15, 6, .2, mulberry(p.id)), hslStr(c.c1, .98, 4)); }
      ctx.restore();
    },
    丙(ctx, p, t){
      const b = P() * size(p), s = D() * size(p), c = col(p).c1, y = p.y - b * .8; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = hslStr(c, .85, -14); ctx.lineWidth = Math.max(.9, s * .1);
      for (let i = 0; i < 10; i++){ const a = i / 10 * TAU + t * .35, w = .82 + .18 * Math.sin(t * 2.4 + i * 1.7), r0 = b * .95, r1 = r0 + s * .62 * w; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r0, y + Math.sin(a) * r0 * .9); ctx.lineTo(p.x + Math.cos(a) * r1, y + Math.sin(a) * r1 * .9); ctx.stroke(); }
      ctx.restore();
    },
    丁(ctx, p, t){ const b = P() * size(p); flame(ctx, p.x + (p.dir || 1) * b * .42, p.y - b * 1.02, D() * size(p) * .27, t, p.id); },
    庚(ctx, p, t){ const b = P() * size(p), u = (t * .5 + p.id * .3) % 1; if (u < .25){ ctx.save(); cross(ctx, p.x + (u * 8 - 1) * b * .35, p.y - b * .95, D() * size(p) * .26, Math.sin(u * 4 * Math.PI), 'rgba(255,255,255,.95)'); ctx.restore(); } },
    辛(ctx, p, t){
      const b = P() * size(p), s = D() * size(p); ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++){ const a = i / 5 * TAU + t * .55, q = Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 1.9)), 3), r = s * (.12 + q * .22); if (q < .04) continue; cross(ctx, p.x + Math.cos(a) * b * .72, p.y - b * .8 + Math.sin(a) * b * .55, r, q, `hsl(${(i * 72 + t * 30) % 360},85%,62%)`); }
      const f = t - (p.flashAt ?? -9); if (f < 1){ ctx.globalAlpha = (1 - f) * .85; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(.8, s * .1); ctx.beginPath(); ctx.ellipse(p.x, p.y - b * .8, b * (.7 + f * 1.1), b * (.6 + f * .9), 0, 0, TAU); ctx.stroke(); }
      ctx.restore();
    },
  };

  /** the way of walking: where the figure is drawn compared with where it is */
  function pose(p, t){
    const W = SPIRIT_WALK[p.stem]; if (!W || !p.walking || quiet || busy(p)) return NONE;
    const a = p.frame * .55 + p.id, s = P() * size(p);
    return { dx: W.weave ? Math.sin(a) * W.weave * s : 0, dy: W.heave ? Math.sin(t * 1.6 + p.id) * W.heave * s : 0, tilt: W.tilt ? Math.cos(a) * W.tilt : 0 };
  }

  return {
    pose,
    /** chorus running? everyone stops being themselves and sings */
    update(dt, t, enabled){
      quiet = !enabled;
      notes = Math.min(2, notes + dt * C.notesPerSec); marks = Math.min(3, marks + dt * C.marksPerSec);
      const all = env.people();
      if (enabled){
        gridT -= dt; if (gridT <= 0 || !grid){ gridT = .2; buildGrid(); }
        rankT -= dt; if (rankT <= 0){ rankT = 1; const rs = all.filter(p => p.resident && p.stem).sort((a, b) => (b.arrT || 0) - (a.arrT || 0)); rs.forEach((p, i) => { p.fxOn = i < C.full; }); }
        for (const p of all){ if (!p.resident || !p.stem || busy(p)) continue; const act = ACT[p.stem]; if (act) act(p, t, p.fxOn ? 1 : C.citizenRate); }
      }
      for (const q of touched){ if (q.flameT > 0) q.flameT -= dt; if (q.glintT > 0) q.glintT -= dt; if (q.resident || (!(q.flameT > 0) && !(q.glintT > 0))) touched.delete(q); }
      for (let i = parts.length - 1; i >= 0; i--){ const o = parts[i]; o.life -= dt * o.fade; o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.life <= 0 || (o.until != null && o.vy > 0 && o.y >= o.until)) parts.splice(i, 1); }
    },
    under(ctx, p, t){ if (quiet || !p.fxOn || busy(p)) return; const f = UNDER[p.stem]; if (f) f(ctx, p, t); },
    over(ctx, p, t){ if (quiet || !p.fxOn || busy(p)) return; const f = OVER[p.stem]; if (f) f(ctx, p, t); },
    /** what the spirits left on others, and what is in the air: after everyone is drawn */
    overlay(ctx, t){
      const b = P(), s = D();
      for (const q of touched){
        if (q.flameT > 0) flame(ctx, q.x, q.y - b * 1.5 * (q.big || 1), s * .22, t, q.id, clamp(q.flameT * 1.2, 0, 1));
        if (q.glintT > 0){ ctx.save(); ctx.lineCap = 'round'; cross(ctx, q.x + b * .3, q.y - b * 1.1, s * .22, clamp(q.glintT, 0, 1) * Math.abs(Math.sin(t * 5 + q.id)), 'hsl(190,85%,60%)'); ctx.restore(); }
      }
      ctx.save();
      for (const o of parts){ const r = s * o.s; ctx.globalAlpha = clamp(o.life * 1.4, 0, 1); ctx.fillStyle = hslStr(o.c, 1, -4); ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    get particles(){ return parts.length; }, get touched(){ return touched.size; },
  };
}
const NONE = { dx: 0, dy: 0, tilt: 0 };
