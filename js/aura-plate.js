// CLOSER — Version NEW: the phone's artworks (Hayeon, 13 Nov: "아트 소장 감성 … 퀄리티를 본작품만큼").
// A visitor's aura as a print to keep: their figure made of soft points, like the moving poster (posters/closer-poster-F.html, Particles),
// coloured only by their own reading — the day stem through the whole body, the year branch about the head, the day branch through the
// chest, the month branch and the season of their birth low down and on the ground — and one kind of spirit drifting off it, by element.
// pairPlate() draws two people facing each other and what their two day stems do together (the camera's meet step, the poster's story).
// Units: a 1000 × 1414 sheet (A-series), scaled to the canvas.
import { ST, TERM, lt, rng } from './camera-aura.js';
import { SAJU } from './saju.js';

export const PW = 1000, PH = 1414;
const TAU = Math.PI * 2, hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const PAPER = [246, 244, 239];
const breath = (t, T = 9) => .5 - .5 * Math.cos(t / T * TAU);
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const MAIN_OF_EL = { wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' };
const GREY = [[220, 8, 70], [220, 6, 78], [214, 8, 62]];

// ───────── soft points (the poster's sprite) ─────────
const cache = new Map();
function sprite(c, hard) { const key = c.join() + '|' + hard; let s = cache.get(key); if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, hsl(c[0], c[1], c[2], 1)); gr.addColorStop(hard, hsl(c[0], c[1], c[2], .85)); gr.addColorStop(1, hsl(c[0], c[1], c[2], 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); if (cache.size > 3000) cache.clear(); cache.set(key, s); return s; }
function dot(g, c, x, y, r, a = 1, hard = .28) { if (a <= .004 || r <= 0) return; const k = g.globalAlpha; g.globalAlpha = Math.min(1, a) * k; g.drawImage(sprite(c, hard), x - r, y - r, r * 2, r * 2); g.globalAlpha = k; }
const mix = (a, b, k) => { let dh = b[0] - a[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; return [Math.round((a[0] + dh * k + 360) % 360), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)]; };

// ───────── silhouettes (the poster's; units, origin = the crown of the head) ─────────
const FRONT = [[30, 6], [50, 22], [60, 42], [64, 62], [66, 76], [62, 85], [64, 90], [80, 112], [70, 118], [68, 122], [72, 130],
  [67, 134], [70, 140], [64, 146], [68, 158], [58, 170], [40, 174], [30, 180], [30, 196], [34, 214], [60, 232], [92, 250], [112, 268], [120, 292], [118, 360], [114, 440], [116, 600]];
const BACK_BOB = [[-116, 600], [-114, 440], [-116, 360], [-114, 296], [-100, 268], [-72, 248], [-44, 232], [-28, 214], [-24, 192], [-50, 183], [-64, 162], [-70, 120], [-68, 70], [-56, 32], [-32, 8], [-2, -1]];
const BACK_SHORT = [[-116, 600], [-114, 440], [-116, 360], [-114, 296], [-100, 268], [-72, 248], [-44, 232], [-28, 214], [-26, 186], [-34, 160], [-52, 132], [-64, 96], [-62, 54], [-46, 20], [-22, 4], [-2, -1]];
const headScale = P => P.map(([x, y]) => y < 188 ? [x * .84, y * .84 + 4] : [x, y]);
const PROFILES = [headScale([...FRONT, ...BACK_BOB]), headScale([...FRONT, ...BACK_SHORT])];
// facing us: a head, a long neck, sloping shoulders (the portrait on one's own)
const BUST_R = [[0, 0], [30, 3], [50, 16], [60, 38], [63, 64], [61, 92], [56, 116], [47, 138], [36, 156], [30, 166], [29, 190], [34, 206], [58, 221], [94, 235], [122, 251], [140, 273], [148, 306], [151, 360], [150, 460], [148, 620]];
const BUST = [...BUST_R, ...BUST_R.slice(1).reverse().map(([x, y]) => [-x, y])];
function path(g, P, ox, oy, s, flip) {
  const f = flip ? -1 : 1, pt = p => [ox + p[0] * s * f, oy + p[1] * s], n = P.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath(); let m = mid(pt(P[n - 1]), pt(P[0])); g.moveTo(m[0], m[1]);
  for (let i = 0; i < n; i++) { const q = pt(P[i]), m2 = mid(q, pt(P[(i + 1) % n])); g.quadraticCurveTo(q[0], q[1], m2[0], m2[1]); }
  g.closePath(); }
// points inside the figure, and a thin haze around it (no hard outline)
function sample(P, ox, oy, s, flip, n, seed) {
  const W = 500, H = 707, k = W / PW, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k); path(g, P, ox, oy, s, flip); g.fill();
  const d = g.getImageData(0, 0, W, H).data, r = rng(seed), out = [], at = (x, y) => d[(Math.floor(y * k) * W + Math.floor(x * k)) * 4 + 3] > 128;
  let guard = 0;
  while (out.length < n && guard++ < n * 60) {
    const x = r() * PW, y = r() * PH;
    if (at(x, y)) out.push([x, y, 0]);
    else if (r() < .05) for (let dd = 1; dd <= 4; dd++) if (at(Math.min(PW - 1, Math.max(0, x + (x < ox ? 1 : -1) * dd * 12)), y) || at(x, Math.max(0, y - dd * 12))) { out.push([x, y, dd]); break; }
  }
  return out; }

// ───────── a person's colours, from what the phone knows ─────────
// who: { stem, chart } — chart is the phone's (year/month/day pairs with branches), a kept chart (stems only, js/keep.js) or null (clothes)
const hid = b => (SAJU.HIDDEN[b] || []).flatMap(s => [ST[s][0], ST[s][1]]);
export function paletteOf(who) {
  const stem = who && ST[who.stem] ? who.stem : null, c = who && who.chart;
  if (!stem) return { self: GREY, top: GREY, mid: GREY, low: GREY, season: null, el: null, stem: null };
  const self = [ST[stem][0], ST[stem][0], ST[stem][1], ST[stem][2], lt(ST[stem][1], 8)];
  const shift = (col, dh, dl) => [(col[0] + dh + 360) % 360, col[1], Math.min(92, col[2] + dl)];
  let top, mid, low;
  if (c && c.day && c.month && c.month[1] && c.year && c.year[1] && c.day[1]) {
    top = [...hid(c.year[1]), ST[c.year[0]][0]]; mid = [...hid(c.day[1]), ST[c.month[0]][0]]; low = [...hid(c.month[1]), ...(c.useful && ST[c.useful] ? [ST[c.useful][1]] : [])];
  } else if (c && c.day && ST[c.month && c.month[0]]) {
    const f = ST[c.floor] ? c.floor : c.month[0];
    top = [ST[c.year[0]][0], ST[c.year[0]][1]]; mid = [ST[c.month[0]][0], ST[c.month[0]][1]]; low = [ST[f][0], ST[f][1], ...(ST[c.useful] ? [ST[c.useful][1]] : [])];
  } else { const p = ST[stem]; top = [shift(p[1], -10, 4), p[1]]; mid = [p[0], shift(p[0], 12, 6)]; low = [p[2], shift(p[1], 8, 0)]; }
  const ti = c && c.term ? (Number.isInteger(c.term) ? c.term : c.term.i) : null;
  return { self, top, mid, low, season: Number.isInteger(ti) && TERM[ti] ? TERM[ti] : null, el: SAJU.stemEl(stem), stem };
}

// ───────── one figure: its points, the ground under it and its spirits ─────────
function figure(P, ox, oy, s, flip, n, seed, pal) {
  const r = rng(seed * 97 + 5), pts = sample(P, ox, oy, s, flip, n, seed), fadeFrom = oy + 470 * s;
  const zone = y => { const u = (y - oy) / s; return u < 190 ? pal.top : u < 380 ? pal.mid : pal.low; };
  const parts = pts.map(([x, y, halo]) => {
    const z = zone(y), col = r() < .52 ? pal.self[Math.floor(r() * pal.self.length)] : z[Math.floor(r() * z.length)];
    let a = halo ? .3 + .3 * r() : .55 + .45 * r(); if (y > fadeFrom) a *= Math.max(0, 1 - (y - fadeFrom) / 190);
    return { x, y, col, rad: r() < .04 ? 12 + r() * 16 : halo ? 3 + r() * 5 : 2.3 + r() * 5, a, ph: r() * TAU, w: .6 + r() * .8, tw: r() };
  }).filter(p => p.a > .03);
  // the season they were born in: a low mist the figure stands in, never a band
  const ground = pal.season ? Array.from({ length: 46 }, () => { const u = r() * 2 - 1; return { x: ox + u * 420 * s * (flip == null ? 1 : .7), y: fadeFrom - 40 + r() * 170 * s + Math.abs(u) * 50, col: r() < .55 ? pal.season[0] : pal.season[1],
    rad: 70 + r() * 110, a: (.05 + r() * .08) * (1 - Math.abs(u) * .5), ph: r() * TAU }; }) : [];
  const src = parts.filter(p => p.y < oy + 360 * s && p.rad < 9);
  const spirits = Array.from({ length: 120 }, () => ({ src: src[Math.floor(r() * src.length)], life: 2 + r() * 3.5, ph: r(), w: r(), v: r(), col: r() < .6 ? lt(pal.self[2], 6) : pal.self[0], rad: 1.8 + r() * 3.6 }));
  return { parts, ground, spirits, ox, oy, s, el: pal.el, pal };
}
// how a spirit leaves the body (element), at k ∈ [0, 1) of its life → [dx, dy, alpha]
function spiritMove(el, sp, k, t) {
  const side = sp.src.x < 500 ? -1 : 1;
  switch (el) {
    case 'fire': return [Math.sin(t * 5 + sp.ph * 20) * 6 * (1 - k), -k * k * (180 + sp.v * 160), Math.sin(k * Math.PI) * (.7 + .3 * Math.sin(t * 9 + sp.ph * 30))];
    case 'wood': return [Math.sin(k * 5 + sp.ph * 9) * 16, -k * (120 + sp.v * 140), Math.sin(k * Math.PI)];
    case 'water': return [side * k * (140 + sp.v * 160), Math.sin(k * 6 + sp.ph * 9) * 10 + k * 30, Math.sin(k * Math.PI) * .9];
    case 'earth': return [side * Math.sin(k * Math.PI) * 30 * sp.w, k * (90 + sp.v * 80), Math.sin(k * Math.PI) * .8];
    case 'metal': return [side * (20 + sp.w * 60), -sp.v * 40, Math.pow(Math.max(0, Math.sin(k * Math.PI)), 6)];
  } return [0, 0, 0]; }
function drawFigure(g, F, t, { dx = 0, glow = 1, spirit = 1, tint = null, tintK = 0 } = {}) {
  const b = breath(t + F.ox * .01);
  for (const q of F.ground) dot(g, q.col, q.x + dx * .4 + Math.sin(t * .2 + q.ph) * 14, q.y + Math.cos(t * .17 + q.ph) * 6, q.rad, q.a, .02);
  dot(g, lt(F.pal.self[2], 4), F.ox + dx, F.oy + 210 * F.s, 330 * F.s, .13 * glow, .04);   // the self's light, behind
  for (const p of F.parts) {
    const x = p.x + dx + Math.sin(t * p.w + p.ph) * 2.6 + (p.x - F.ox) * .012 * b, y = p.y + Math.cos(t * p.w * .8 + p.ph) * 2.6;
    const col = tint && p.tw < tintK ? tint[Math.floor(p.tw * 97) % tint.length] : p.col;
    dot(g, col, x, y, p.rad, p.a * (F.el === 'metal' && p.tw > .9 ? .6 + .4 * Math.pow(Math.max(0, Math.sin(t * 1.4 + p.ph * 3)), 8) : 1), .28);
  }
  if (spirit > 0) for (const sp of F.spirits) { const k = (t / sp.life + sp.ph) % 1, [mx, my, a] = spiritMove(F.el, sp, k, t);
    dot(g, sp.col, sp.src.x + dx + mx, sp.src.y + my, sp.rad * (1 - k * .35), a * .85 * spirit, .32); }
}

// ───────── the paper: a faint grain, as on the printed poster ─────────
let grain = null;
function paper(g, t) {
  g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 0, PW, PH);
  if (!grain) { const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'), im = x.createImageData(180, 180);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * 9; }
    x.putImageData(im, 0, 0); grain = c; } }
function finish(g, scale) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }

/** one person's aura, as a print. who: { stem, chart } (stem null = a grey figure, still waiting). → { draw(g, t) } in sheet units */
export function soloPlate(who, seed = 7) {
  const pal = paletteOf(who), F = figure(BUST, 500, 270, 1.5, null, who && who.stem ? 4200 : 2800, (seed % 9973) + 3, pal);
  return { pal, draw(g, t) { paper(g, t); drawFigure(g, F, t, { spirit: pal.stem ? 1 : 0, glow: pal.stem ? 1 : .5 }); finish(g); } };
}

/**
 * Two people facing each other and what their day stems do (js/saju.js stemRelation, seen from A).
 * a, b: { stem, chart } (b.stem null = someone not yet known: grey, waiting). → { rel, draw(g, t) }
 */
export function pairPlate(a, b, seedA = 3, seedB = 5) {
  const pa = paletteOf(a), pb = paletteOf(b), S = 1.18, top = 330;
  const A = figure(PROFILES[seedA % 2], 290, top, S, false, 2700, (seedA % 9973) + 3, pa), B = figure(PROFILES[(seedB + 1) % 2], 710, top, S, true, 2700, (seedB % 9973) + 7, pb);
  const rel = pa.stem && pb.stem ? SAJU.stemRelation(pa.stem, pb.stem) : null, type = rel ? rel.type : null;
  const intoCols = rel && rel.into ? ST[MAIN_OF_EL[rel.into]] : null;
  const r = rng((seedA * 31 + seedB) % 99991 + 1), faceY = top + 110 * S;
  const upper = F => F.parts.filter(p => p.y < top + 420 * S && p.rad < 9);
  const travelers = (F, n) => { const u = upper(F); return Array.from({ length: n }, () => ({ p: u[Math.floor(r() * u.length)], tp: r(), ts: .03 + r() * .04, arc: 50 + r() * 90 })); };
  const fromA = !rel || rel.from !== 'B', give = type === '生' || type === '剋';
  const trA = travelers(A, type === '比和' ? 60 : give ? (fromA ? 150 : 15) : rel ? 50 : 0), trB = travelers(B, type === '比和' ? 60 : give ? (fromA ? 15 : 150) : rel ? 50 : 0);
  const sparks = Array.from({ length: 700 }, () => ({ ox: (r() - .5) * 70, oy: (r() - .5) * 140, ang: r() * TAU, sp: 60 + r() * 220, vx: (r() - .5) * 150, vy: -(60 + r() * 160),
    life: 1.4 + r() * 2.2, ph: r(), w: r(), rad: 2 + r() * 6 + (r() < .06 ? 10 : 0) }));
  const STORY = 15;
  return { rel, pa, pb, draw(g, t) {
    paper(g, t);
    const p = (t % STORY) / STORY, close = rel ? smooth(.12, .36, p) * (1 - smooth(.88, .99, p)) : 0, act = rel ? smooth(.34, .48, p) * (1 - smooth(.82, .95, p)) : 0, br = breath(t);
    const lean = type === '沖' ? -36 : type === '剋' ? 20 : 34, dxA = 20 * br + lean * close, dxB = -(20 * br + lean * close) + (type === '剋' && fromA ? 22 * act : 0) - (type === '剋' && !fromA ? 22 * act : 0);
    // what happens between them, under the figures
    if (type === '合' && act > .01) { dot(g, intoCols[1], 500, faceY + 140, 420, .2 * act, .2); dot(g, lt(intoCols[1], 8), 500, faceY + 20, 170, .32 * act, .2); }
    if (type === '比和' && act > .01) dot(g, lt(pa.self[2], 6), 500, faceY + 160, 460 * (.85 + .15 * Math.sin(t * 2.4)), .18 * act, .1);
    const recv = fromA ? B : A, recvDx = fromA ? dxB : dxA;
    if (type === '生' && act > .01) dot(g, lt(recv.pal.self[2], 8), recv.ox + recvDx, faceY + 120, 330 * (1 + .1 * Math.sin(t * 3)), .26 * act, .1);
    const tintA = type === '剋' && !fromA ? B.pal.self : null, tintB = type === '剋' && fromA ? A.pal.self : null;
    drawFigure(g, A, t, { dx: dxA, glow: type === '生' && !fromA ? 1 + act : 1, tint: tintA, tintK: .35 * act });
    drawFigure(g, B, t, { dx: dxB, glow: type === '生' && fromA ? 1 + act : 1, tint: tintB, tintK: .35 * act });
    // points crossing from one to the other
    const cross = (list, F, dxF, dxT) => { for (const q of list) { const f = (.5 - .5 * Math.cos((t * q.ts + q.tp) * TAU)) * (type === '沖' ? .22 : 1) * Math.max(.25, act);
      const x0 = q.p.x + dxF, tx = PW - q.p.x + dxT, x = x0 + (tx - x0) * f, y = q.p.y - Math.sin(f * Math.PI) * q.arc;
      dot(g, q.p.col, x, y, q.p.rad, q.p.a * (.4 + .6 * act), .28); } };
    if (rel) { cross(trA, A, dxA, dxB); cross(trB, B, dxB, dxA); }
    // a new light: fused (合) or sparks thrown apart (沖)
    if ((type === '合' || type === '沖') && act > .01) for (const s of sparks) { const k = (t / s.life + s.ph) % 1, a = act * Math.sin(k * Math.PI) * .9; if (a < .02) continue;
      let x, y, col;
      if (type === '合') { x = 500 + s.ox + s.vx * k * s.life * .6 + Math.sin(t * 3 + s.ph * 9) * 4; y = faceY + 70 + s.oy + s.vy * k * s.life * .6; col = s.w < .7 ? intoCols[Math.floor(s.w * 4.2)] : lt(intoCols[1], 10); }
      else { x = 500 + Math.cos(s.ang) * s.sp * k; y = faceY + 90 + Math.sin(s.ang) * s.sp * k * .8; col = s.w < .5 ? pa.self[Math.floor(s.w * 10) % pa.self.length] : pb.self[Math.floor(s.w * 10) % pb.self.length]; }
      dot(g, col, x, y, s.rad * (1 - k * .5), a, .35); }
    finish(g);
  } };
}

/** fit the sheet into a canvas and keep drawing while `on()` is true. → stop() */
export function run(canvas, plate, on = () => true) {
  const g = canvas.getContext('2d'); let live = true; const t0 = performance.now();
  const frame = now => { if (!live) return; if (on()) { const k = canvas.width / PW; g.setTransform(k, 0, 0, k, 0, 0); plate.draw(g, (now - t0) / 1000); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame); return () => { live = false; };
}
/** a still of the plate at print size, with a quiet label underneath → canvas */
export function printOf(plate, label, { w = 1500, t = 6.2 } = {}) {
  const k = w / PW, foot = 220 * k, c = document.createElement('canvas'); c.width = w; c.height = Math.round(PH * k + foot); const g = c.getContext('2d');
  g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0); plate.draw(g, t); g.setTransform(1, 0, 0, 1, 0, 0);
  const ink = '#141824', L = 80 * k, y0 = PH * k + 40 * k;
  g.fillStyle = ink; g.textAlign = 'left'; g.font = `italic ${86 * k}px "Instrument Serif", Georgia, serif`; g.fillText(label.title || '', L, y0 + 70 * k);
  g.globalAlpha = .62; g.font = `500 ${21 * k}px "IBM Plex Mono", monospace`; g.fillText(label.sub || '', L, y0 + 118 * k);
  g.textAlign = 'right'; g.fillText(label.right || '', c.width - L, y0 + 118 * k); g.globalAlpha = .42; g.fillText(label.foot || '', c.width - L, y0 + 70 * k); g.globalAlpha = 1;
  return c;
}
