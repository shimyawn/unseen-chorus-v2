// CLOSER Version NEW — the aura screen's picture, drawn over the real camera.
// Ported from design/version-new/camera-proto.html (look, layers, effect rules); geometry now comes from the camera
// (js/vision.js: pose keypoints, the person masks), so everything is placed around real people.
//
// Two layers:
//   behind — the season veil, 年支 above, 日支 both sides, 月支 ground, the 日干 halo and the 年干 crown arc. Drawn on its own
//            canvas and then cut out by the people masks, so it sits *behind* everyone: nothing is ever drawn over a face or hair.
//   front  — the shimmer before the reading, the rim light, the air (faint over the body), the objects at the hands, the
//            meeting of two people, the walk stream. Every front particle fades near the face ellipse and the crown of the hair.
// Rules (BRIEF B7): fine soft particles (1–3 px at 1080×1920, scaled by u), the world's soft sprite and palette, the
// world's element face behind the head. js/camera-new.js builds the people records and draws the words.
import { SAJU } from './saju.js';
import { drawElementFace } from './camera-face.js';

export const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const hsl = (h, s, l, a = 1) => `hsla(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%,${a})`;
export function rng(seed){ seed = Math.max(1, Math.floor(seed) % 2147483646); return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// ───────── palette (moodboard STEMS: main, light, deep) and the 24 season grounds (aura-logic.html §04) ─────────
export const ST = {
  '甲': [[158, 52, 46], [150, 46, 72], [166, 58, 30]], '乙': [[96, 52, 58], [86, 60, 78], [112, 44, 40]],
  '丙': [[8, 84, 60], [22, 94, 74], [0, 74, 46]], '丁': [[26, 92, 64], [38, 96, 78], [348, 70, 62]],
  '戊': [[38, 84, 54], [44, 78, 74], [28, 58, 40]], '己': [[46, 76, 64], [46, 62, 84], [36, 48, 56]],
  '庚': [[210, 24, 62], [214, 30, 84], [220, 22, 42]], '辛': [[36, 60, 76], [40, 70, 90], [330, 30, 80]],
  '壬': [[202, 70, 52], [196, 70, 76], [214, 62, 38]], '癸': [[186, 66, 62], [184, 60, 82], [200, 48, 70]] };
export const TERM = [[[150, 22, 82], [40, 18, 74]], [[160, 30, 78], [120, 20, 70]], [[140, 42, 70], [110, 34, 62]], [[120, 40, 76], [96, 40, 64]], [[150, 48, 78], [110, 46, 62]], [[100, 40, 72], [48, 44, 62]],
  [[60, 60, 76], [30, 60, 66]], [[40, 72, 74], [30, 66, 64]], [[20, 78, 70], [36, 70, 62]], [[8, 80, 64], [30, 82, 60]], [[10, 70, 62], [34, 72, 64]], [[4, 70, 57], [34, 80, 72]],
  [[36, 60, 70], [42, 50, 62]], [[44, 50, 78], [40, 40, 68]], [[48, 20, 90], [40, 20, 78]], [[44, 40, 82], [36, 40, 68]], [[210, 16, 82], [30, 24, 66]], [[214, 18, 86], [26, 18, 62]],
  [[214, 22, 72], [220, 14, 54]], [[206, 30, 80], [214, 18, 64]], [[214, 40, 56], [220, 30, 40]], [[224, 42, 32], [226, 36, 22]], [[222, 34, 26], [220, 30, 18]], [[220, 30, 18], [160, 30, 24]]];
export const SPIRIT = { '甲': 'a great tree', '乙': 'a vine in blossom', '丙': 'the sun', '丁': 'a candle flame', '戊': 'a mountain', '己': 'a garden',
  '庚': 'a rock', '辛': 'a jewel', '壬': 'the ocean', '癸': 'a drop of rain' };
export const ELHZ = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
export const ELW = { wood: 'tree', fire: 'fire', earth: 'earth', metal: 'metal', water: 'water' };
const MAIN_OF_EL = { wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' };
export const EL = s => SAJU.stemEl(s);
const BEL = b => SAJU.BR_EL[b];
export const lt = (c, d) => [c[0], c[1], Math.min(94, c[2] + d)];
export const INK = '#141824', PAPER = [246, 244, 239];

// ───────── soft dots (the world's sprite; hard ≤ .3 so nothing reads as a disc) ─────────
const dotC = new Map();
function sprite(c, hard){ const k = ((Math.round(c[0]) * 128 + Math.round(c[1])) * 128 + Math.round(c[2])) * 8 + Math.round(hard * 20); let s = dotC.get(k); if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, hsl(c[0], c[1], c[2], 1)); gr.addColorStop(Math.min(.3, hard), hsl(c[0], c[1], c[2], .7)); gr.addColorStop(1, hsl(c[0], c[1], c[2], 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  if (dotC.size > 4000) dotC.clear(); dotC.set(k, s); return s; }
export function dot(g, c, x, y, r, a = 1, hard = .22){ if (a <= .003 || r <= 0) return; const k = g.globalAlpha; g.globalAlpha = clamp(a) * k; g.drawImage(sprite(c, hard), x - r, y - r, 2 * r, 2 * r); g.globalAlpha = k; }

// a blur orb: a wide soft light with a brighter middle, like an out-of-focus lamp (never a hard disc)
function orb(g, c, x, y, r, a){ if (a <= .003) return; dot(g, c, x, y, r, a * .55, .02); dot(g, lt(c, 12), x, y, r * .5, a * .5, .08); }

// ───────── a person's layers, made once when their chart (or their clothes' stem) is known ─────────
export function tierOf(C){ const me = EL(C.pillars.day[0]), mo = BEL(C.pillars.month[1]); return mo === me ? 2 : SAJU.GEN[mo] === me ? 1 : 0; }
const hidCols = b => SAJU.HIDDEN[b].map(s => ST[s]);
export function makeLayers(chart, stem, seed){
  const r = rng(seed), L = {}, mk = (n, f) => Array.from({ length: n }, () => f());
  const pt = () => ({ u: r(), v: r(), w: r(), ph: r() * TAU, s: 1.4 + r() * 2.1, side: r() < .5 ? -1 : 1 });
  if (chart){
    const P = chart.pillars;
    L.above = { b: P.year[1], el: BEL(P.year[1]), cols: hidCols(P.year[1]), pts: mk(760, pt) };
    L.sides = { b: P.day[1], el: BEL(P.day[1]), cols: hidCols(P.day[1]), pts: mk(760, pt) };
    L.ground = { b: P.month[1], el: BEL(P.month[1]), cols: hidCols(P.month[1]), pts: mk(560, pt) };
    L.tier = tierOf(chart); L.term = chart.term.i;
  } else { L.tier = 1; L.term = null; }
  const airCols = chart ? hidCols(chart.pillars.month[1]) : [ST[stem]];
  L.air = { cols: airCols, pts: mk(240, () => ({ u: r(), v: r(), w: r(), ph: r() * TAU, s: 1.1 + r() * 1.4 })) };
  L.rim = mk(760, () => ({ i: Math.floor(r() * 1e6), ph: r(), life: 2 + r() * 2.5, w: r() }));
  L.orbs = mk(16, () => ({ u: r(), v: r(), w: r(), ph: r() * TAU }));   // blur orbs (Hayeon, 9 Nov): the other elements, readable at a glance
  L.stem = stem; L.chart = chart;
  return L;
}
// how a particle of an element moves (unit offsets; its own clock)
function elMove(el, p, t){ const u = (t * (.04 + p.w * .05) + p.u) % 1;
  switch (el){
    case 'wood': return [Math.sin(u * 6 + p.ph) * .015, -u * .9, Math.sin(u * Math.PI)];
    case 'fire': return [Math.sin(t * 3 + p.ph) * .01, -u * u * .9, Math.sin(u * Math.PI) * (.6 + .4 * Math.sin(t * 9 + p.ph))];
    case 'earth': return [Math.sin(u * TAU + p.ph) * .04, Math.sin(u * Math.PI) * .03, .8];
    case 'metal': return [0, 0, Math.pow(Math.max(0, Math.sin(t * 1.6 + p.ph * 3)), 6) * .9 + .15];
    case 'water': return [((t * .02 * (1 + p.w)) % 1), Math.sin(t * .9 + p.u * 9) * .01, .75];
  } return [0, 0, 1]; }

// ───────── the halo: the day stem as a soft shape behind the head (with the world's element face inside it) ─────────
const haloC = new Map();
function haloImg(stem){ if (haloC.has(stem)) return haloC.get(stem); const c = document.createElement('canvas'); c.width = 700; c.height = 800; const g = c.getContext('2d'), p = ST[stem];
  g.translate(350, 420); g.filter = 'blur(26px)'; const grd = (r0, r1, a0, a1, c0, c1) => { const q = g.createRadialGradient(0, 0, r0, 0, 0, r1); q.addColorStop(0, hsl(...c0, a0)); q.addColorStop(1, hsl(...c1, a1)); return q; };
  const shape = {
    '甲': () => { g.beginPath(); g.ellipse(0, -30, 190, 300, 0, 0, TAU); },
    '乙': () => { g.beginPath(); g.ellipse(-30, -20, 170, 280, -.35, 0, TAU); g.ellipse(60, 30, 120, 200, .5, 0, TAU); },
    '丙': () => { g.beginPath(); g.moveTo(0, -330); g.bezierCurveTo(150, -150, 240, 40, 160, 180); g.bezierCurveTo(90, 270, -90, 270, -160, 180); g.bezierCurveTo(-240, 40, -150, -150, 0, -330); },
    '丁': () => { g.beginPath(); g.ellipse(0, 40, 200, 230, 0, 0, TAU); g.moveTo(0, -300); g.bezierCurveTo(70, -200, 80, -120, 0, -80); g.bezierCurveTo(-80, -120, -70, -200, 0, -300); },
    '戊': () => { g.beginPath(); g.moveTo(-280, 200); g.quadraticCurveTo(-120, -260, 0, -260); g.quadraticCurveTo(120, -260, 280, 200); g.closePath(); },
    '己': () => { g.beginPath(); g.ellipse(0, 40, 300, 210, 0, 0, TAU); },
    '庚': () => { g.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU + Math.PI / 6; g.lineTo(Math.cos(a) * 250, Math.sin(a) * 270); } g.closePath(); },
    '辛': () => { g.beginPath(); g.moveTo(0, -300); g.lineTo(210, 0); g.lineTo(0, 300); g.lineTo(-210, 0); g.closePath(); },
    '壬': () => { g.beginPath(); g.ellipse(0, 0, 260, 260, 0, 0, TAU); },
    '癸': () => { g.beginPath(); g.moveTo(0, -300); g.bezierCurveTo(120, -120, 220, 40, 180, 140); g.bezierCurveTo(130, 270, -130, 270, -180, 140); g.bezierCurveTo(-220, 40, -120, -120, 0, -300); },
  }[stem];
  shape(); g.fillStyle = grd(20, 300, .95, 0, lt(p[1], 4), p[0]); g.fill();
  g.globalCompositeOperation = 'lighter'; g.filter = 'blur(40px)'; g.beginPath(); g.ellipse(0, 0, 120, 150, 0, 0, TAU); g.fillStyle = hsl(...lt(p[1], 10), .5); g.fill();
  haloC.set(stem, c); return c; }

// ───────── a small object near a hand: the month stem (what they show) or the useful element (what they need) ─────────
const STEMS_IDX = s => '甲乙丙丁戊己庚辛壬癸'.indexOf(s);
function handObject(g, stem, x, y, t, a, u, faceK){ if (a <= 0) return; const p = ST[stem], el = EL(stem), sc = 1.45 * u, r = rng(STEMS_IDX(stem) + 5);
  dot(g, p[1], x, y, 54 * sc, .32 * a * faceK(x, y), .1); orb(g, p[0], x, y - 18 * sc, 110 * sc, .75 * a * faceK(x, y));   // a blur orb of the object's colour around the hand
  for (let i = 0; i < 70; i++){ const q = r(), w = r(), ph = r() * TAU; let dx = 0, dy = 0;
    if (stem === '甲' || stem === '乙'){ dx = (q - .5) * 10 + Math.sin(ph + t) * 3; dy = -q * 60; if (w < .4) dx += (w - .2) * 120 * q; }
    else if (el === 'fire'){ const k = (t * .7 + q) % 1; dx = Math.sin(t * 6 + ph) * 6 * (1 - k); dy = -k * (stem === '丙' ? 26 : 50); if (stem === '丙'){ dx = Math.cos(ph) * 22; dy = Math.sin(ph) * 22; } }
    else if (el === 'earth'){ dx = (q - .5) * 50; dy = -Math.sqrt(Math.max(0, .25 - (q - .5) ** 2)) * 40 * w; }
    else if (el === 'metal'){ const k = (q - .5) * 2; dx = k * (stem === '庚' ? 10 : 18) * (stem === '辛' ? (1 - Math.abs(k)) : 1); dy = stem === '庚' ? -q * 110 : (w - .5) * 36; }
    else { if (stem === '壬'){ dx = (q - .5) * 60; dy = Math.sin(q * 9 + t * 2) * 8; } else { const k = (t * .5 + q) % 1; dx = Math.sin(ph) * 6 * (1 - k); dy = -12 + k * 50 * w; } }
    const X = x + dx * sc, Y = y + dy * sc; dot(g, i % 3 ? p[0] : lt(p[1], 6), X, Y, (2 + w * 1.6) * u * 1.2, .9 * a * faceK(X, Y), .25); }
}

// ───────── the renderer ─────────
export class CameraAura {
  constructor(){
    this.B = document.createElement('canvas'); this.b = this.B.getContext('2d');   // behind layer, cut by the people masks
    this.veilCv = document.createElement('canvas'); this.veilKey = '';
    this.W = 0; this.H = 0; this.q = 1; this.bs = 1;   // bs: resolution of the behind layer (1, or .5 when frames run long)      // q: level of detail (1 full · .6 · .4), set by the page from the frame time
    this.grainPat = null;
  }
  resize(W, H){ this.W = W; this.H = H; this.B.width = Math.round(W * this.bs); this.B.height = Math.round(H * this.bs); this.veilCv.width = Math.max(8, Math.round(W / 4)); this.veilCv.height = Math.max(8, Math.round(H / 4)); this.veilKey = ''; }

  /** the behind layer's resolution: 1, or .5 (soft particles and the veil survive it; it saves most of the fill on a slow machine) */
  setBehindScale(s){ if (s === this.bs) return; this.bs = s; if (this.W) this.resize(this.W, this.H); }
  /** face / crown clear zone: 0 on the face and the crown of the hair, 1 away from them */
  /** without a mask (cloud mode), keep the upper body readable too: orbs fade inside an ellipse around each torso (soft edge) */
  bodyK(people, fk){ return (x, y) => { let k = fk ? fk(x, y) : 1; for (const P of people){ if (!P.heart || !P.bw) continue; const rx = P.bw * .62, ry = P.bw * 1.05, dx = (x - P.heart[0]) / rx, dy = (y - (P.heart[1] + P.bw * .25)) / ry, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1.15) k *= Math.max(.12, Math.min(1, (d - .7) / .45)); } return k; }; }
  faceK(people, withHands = true){ return (x, y) => { let k = 1; for (const P of people){ if (!P.face) continue; const f = P.face, c = P.crown;
      const d1 = Math.hypot((x - f.x) / (f.rx * 1.22), (y - f.y) / (f.ry * 1.18)), d2 = Math.hypot((x - c.x) / (c.rx * 1.12), (y - c.y) / (c.ry * 1.12));
      k = Math.min(k, clamp((d1 - 1) / .3), clamp((d2 - 1) / .25)); if (k <= 0) return 0;
      if (withHands) for (const z of P.zones || []){ const vx = z.x1 - z.x0, vy = z.y1 - z.y0, L2 = vx * vx + vy * vy || 1, s = clamp(((x - z.x0) * vx + (y - z.y0) * vy) / L2), d = Math.hypot(x - z.x0 - vx * s, y - z.y0 - vy * s) / z.r;
        k = Math.min(k, clamp((d - 1) / .35)); if (k <= 0) return 0; } } return k; }; }   // faces, crowns and the hands' clear zones (photo poses, phones)

  /** the season veil: each person's own term on their side of the screen (soft split), or today's term when nobody is revealed */
  _veil(terms, splits){
    const key = terms.join(',') + '|' + splits.map(s => Math.round(s / 24)).join(','); if (key === this.veilKey) return this.veilCv; this.veilKey = key;
    const v = this.veilCv.getContext('2d'), w = this.veilCv.width, h = this.veilCv.height, sx = w / this.W; v.clearRect(0, 0, w, h);
    const grad = (ctx, ti) => { const [sky, gr] = TERM[ti], q = ctx.createLinearGradient(0, 0, 0, h); q.addColorStop(0, hsl(...sky)); q.addColorStop(.55, hsl(...lt(sky, 4))); q.addColorStop(1, hsl(...gr)); return q; };
    v.fillStyle = grad(v, terms[0]); v.fillRect(0, 0, w, h);
    if (terms.length > 1){ const tmp = this._tmp || (this._tmp = document.createElement('canvas')); tmp.width = w; tmp.height = h; const tg = tmp.getContext('2d');
      for (let i = 1; i < terms.length; i++){ const at = splits[i - 1] * sx, f = w * .08; tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, w, h); tg.fillStyle = grad(tg, terms[i]); tg.fillRect(0, 0, w, h);
        const m = tg.createLinearGradient(at - f, 0, at + f, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = m; tg.fillRect(0, 0, w, h);
        v.drawImage(tmp, 0, 0); } }
    return this.veilCv;
  }

  /**
   * F = { t, u, people: [P], mask (canvas in screen space, people = opaque) | null, todayTerm, veilA, idle (0..1),
   *       meeting: { a: P, b: P, ev, k, t0 } | null, walk (0..1), worldSide, finder (0..1), flash (0..1) }
   * P = { stem, chart, layers, face:{x,y,rx,ry}, crown:{x,y,rx,ry}, heart:[x,y], hands:{L,R}, band:[x0,x1], edge:[[x,y,nx,ny]],
   *       inside(x,y), k:{veil,above,sides,ground,halo,crown,hands}, shimmer (0..1), out (0..1) }
   */
  draw(g, F){
    const { t, u } = F, W = this.W, H = this.H, people = F.people, fk = this.faceK(people), fkFace = this.faceK(people, false), q = this.q, bk = F.cloud ? this.bodyK(people, fk) : fk;
    // ── behind ──
    const b = this.b, bs = this.bs; b.setTransform(bs, 0, 0, bs, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.clearRect(0, 0, W, H);
    const revealed = people.filter(P => P.layers && P.k.veil > 0 && P.layers.term != null).sort((x, y) => x.cx - y.cx);
    const terms = revealed.length ? revealed.map(P => P.layers.term) : [F.todayTerm], splits = revealed.slice(1).map((P, i) => (revealed[i].cx + P.cx) / 2);
    // cloud mode (Hayeon, 9 Nov 14:03): the person mask is too rough for a full background fill — a light tint only, and the aura is
    // drawn as many soft orbs around each person instead (_cloud), which forgive an imprecise outline
    const veilA = (revealed.length ? .16 + .46 * Math.max(...revealed.map(P => P.k.veil * P.out)) : F.veilA) * (F.cloud ? 0 : 1);   // 14:07: no fog filling the background at all
    if (veilA > 0){ b.globalAlpha = veilA; b.drawImage(this._veil(terms, splits), 0, 0, W, H); b.globalAlpha = 1;
      // the season fills the screen from the ground up (Hayeon, 9 Nov 14:14: the filling should be seen happening)
      const rise = F.veilRise ?? 1; if (rise < 1){ const ly = H * (1.12 - rise * 1.3), soft = H * .16, gr = b.createLinearGradient(0, ly - soft, 0, ly);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); b.globalCompositeOperation = 'destination-out'; b.fillStyle = gr; b.fillRect(0, Math.max(0, ly - soft), W, soft);
        if (ly - soft > 0){ b.fillStyle = '#000'; b.fillRect(0, 0, W, ly - soft); } b.globalCompositeOperation = 'source-over'; } }
    if (F.idle > 0) this._idleOrb(b, t, F.idle, u, F.todayTerm);
    if (F.hum !== false) for (const P of people) if (!P.layers && P.shimmer > 0) this._hum(b, P, t, P.shimmer, u);
    for (const P of people) if (P.layers){
      const k = P.k, o = P.out;
      if (P.layers.above && !F.cloud) this._above(b, P, t, k.above * o, u, q);   // cloud mode: only the orbs around each person
      if (P.layers.sides && !F.cloud) this._sides(b, P, t, k.sides * o, u, q);
      if (P.layers.ground && !F.cloud) this._ground(b, P, t, k.ground * o, u, q);
      if (!F.cloud) this._halo(b, P, t, k.halo * o, u);
      if (P.chart) this._crown(b, P, t, k.crown * o, u);
    }
    if (F.mask && !F.cloud){ b.globalCompositeOperation = 'destination-out'; b.drawImage(F.mask, 0, 0, W, H);
      // two or more people (Hayeon, 9 Nov 13:36): a wider clear outline around each body — the mask stamped around a small circle
      const gr = F.maskGrow || 0; if (gr > 0) for (let i = 0; i < 8; i++){ const an = i / 8 * TAU; b.drawImage(F.mask, Math.cos(an) * gr, Math.sin(an) * gr, W, H); }
      b.globalCompositeOperation = 'source-over'; }
    /* (Hayeon, 9 Dec 22:35: "사람 모양대로 아우라를 비키게 하는 기능 완전 없애 줘") no person-shaped cut: the aura lies over the body as it is;
       only each face (and the hair above it) stays clear, a soft oval, so no light ever crosses a face */
    else if (!F.cloud){ b.globalCompositeOperation = 'destination-out';
      for (const P of people){ if (!P.face) continue; const f = P.face; b.save(); b.translate(f.x, f.y - f.ry * .12); b.scale(1, (f.ry * 1.25) / (f.rx * 1.15));
        const rr = f.rx * 1.15, gq = b.createRadialGradient(0, 0, rr * .55, 0, 0, rr * 1.25); gq.addColorStop(0, 'rgba(0,0,0,1)'); gq.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = gq; b.beginPath(); b.arc(0, 0, rr * 1.25, 0, TAU); b.fill(); b.restore(); }
      b.globalCompositeOperation = 'source-over'; }
    g.drawImage(this.B, 0, 0, W, H);
    // ── front ──
    for (const P of people){
      if (P.shimmer > 0 && F.shimmer !== false) this._shimmer(g, P, t, P.shimmer, u, fk, q);
      if (P.layers && F.cloud) this._cloud(g, P, t, P.out, u, bk, q);
      else if (P.layers){ this._rim(g, P, t, P.k.halo * P.out, u, fk, q); this._air(g, P, t, P.k.ground * P.out, u, fk, q); }
    }
    for (const P of people) if (P.layers && P.face) this._blush(g, P, t, P.k.halo * P.out, u);
    if (F.links > 0) this._links(g, people, t, F.links, u, fk);
    if (F.meeting && F.meeting.k > 0) this._meeting(g, F.meeting, t, u, fk);
    if (F.walk > 0) for (const P of people) if (P.layers && P.walking) this._walk(g, P, t, F.walk * P.out, u, fk, F.worldSide);
    for (const P of people) if (P.layers && P.k.hands > 0){
      const a = P.k.hands * P.out, hu = P.handUp || [0, 0];   // in the hand; a raised (posing) hand lets its object go for a while
      if (P.chart){ handObject(g, P.chart.useful, P.hands.L[0], P.hands.L[1], t, a * (1 - hu[0]), u, fkFace); handObject(g, P.chart.pillars.month[0], P.hands.R[0], P.hands.R[1], t, a * (1 - hu[1]), u, fkFace); }
    }
    if (F.finder > 0 && !F.noShutter) this._finder(g, F.finder, u, t);   // noShutter: the one frame the photo is taken from (6 Dec)
    if (F.flash > 0 && !F.noShutter){ g.fillStyle = `rgba(255,252,246,${.42 * F.flash})`; g.fillRect(0, 0, W, H); }
  }

  // blush (Hayeon, 9 Nov 10:19): a few soft dots on each cheek in the day stem's colour, warmed toward pink — the only thing ever drawn on a face
  _blush(g, P, t, a, u){ if (a <= 0) return; const f = P.face, c = ST[P.stem], pink = [352, 78, 78], col = lt(c[1], 4), r = rng(STEMS_IDX(P.stem) + 77);
    for (const sd of [-1, 1]){ const bx = f.x + sd * f.rx * .52, by = f.y + f.ry * .22;
      dot(g, pink, bx, by, f.rx * .34, .38 * a, .02);   // a soft peach-pink flush, then a few dots of their own colour on it
      for (let i = 0; i < 4; i++){ const ox = (r() - .5) * f.rx * .34, oy = (r() - .5) * f.ry * .14, tw = .75 + .25 * Math.sin(t * 1.6 + i * 2 + sd); dot(g, col, bx + ox, by + oy, f.rx * (.06 + r() * .04), .8 * a * tw, .18); } } }
  _idleOrb(g, t, a, u, term){ const br = .5 + .5 * Math.sin(t * TAU / 8), [sky] = TERM[term], cx = this.W / 2, cy = this.H * .45;
    g.save(); g.globalAlpha = a; dot(g, [14, 72, 74], cx, cy, (380 + br * 60) * u, .62, .02); dot(g, [28, 88, 80], cx, cy, (250 + br * 46) * u, .75, .04); dot(g, [42, 92, 92], cx, cy, (120 + br * 34) * u, .85, .1); dot(g, lt(sky, 6), cx + 60 * u, cy - 100 * u, 260 * u, .25, .02);
    const r = rng(4); for (let i = 0; i < 140; i++){ const an = r() * TAU, d = (200 + r() * 260 + Math.sin(t * .5 + i) * 10) * u, k = (t * .03 + r()) % 1; dot(g, i % 3 ? [36, 60, 80] : lt(sky, 4), cx + Math.cos(an + t * .02) * d, cy + Math.sin(an + t * .02) * d * 1.1 - k * 30 * u, (1.6 + r() * 1.4) * u, .5 * Math.sin(k * Math.PI), .2); }
    g.restore(); }
  _above(g, P, t, a, u, q){ if (a <= 0) return; const Ly = P.layers.above, [x0, x1] = P.band, w = x1 - x0, v = this.H / 1920, n = Math.round(Ly.pts.length * q);
    for (let k = 0; k < 4; k++) dot(g, Ly.cols[k % Ly.cols.length][0], x0 + w * (.12 + k * .25), (230 + Math.sin(t * .4 + k) * 20) * v, 240 * u, .34 * a, .02);
    for (let j = 0; j < n; j++){ const p = Ly.pts[j], [dx, dy, al] = elMove(Ly.el, p, t); let x = x0 + ((p.u + dx) % 1) * w, y = (150 + p.v * 230 + dy * 220) * v;
      if (Ly.el === 'water') y = (160 + Math.round(p.v * 5) / 5 * 220) * v + Math.sin(x * .012 + t + p.ph) * 10 * u;
      dot(g, Ly.cols[j % Ly.cols.length][j % 4 === 0 ? 1 : j % 3 === 0 ? 2 : 0], x, y, p.s * u * 1.15, Math.min(1, a * al * 1.3), .3); }
    for (let i = 0; i < 5; i++){ const o = P.layers.orbs[i], c = Ly.cols[i % Ly.cols.length][i % 2]; orb(g, c, x0 + w * ((o.u + t * .006 * (o.w - .5) + 1) % 1), (170 + o.v * 260 + Math.sin(t * .3 + o.ph) * 24) * v, (46 + o.w * 60) * u, a); } }
  _sides(g, P, t, a, u, q){ if (a <= 0) return; const Ly = P.layers.sides, W = this.W, v = this.H / 1920, n = Math.round(Ly.pts.length * q);
    const sides = P.sides || [-1, 1];
    for (const sd of sides) for (let k = 0; k < 4; k++) dot(g, Ly.cols[k % Ly.cols.length][0], sd < 0 ? 30 * u : W - 30 * u, (560 + k * 330) * v + Math.sin(t * .3 + k) * 30 * u, 200 * u, .34 * a, .02);
    for (let j = 0; j < n; j++){ const p = Ly.pts[j], side = sides.length === 1 ? sides[0] : p.side; const [, dy, al] = elMove(Ly.el, p, t);
      const edgeX = side < 0 ? 0 : W, depth = (30 + p.w * 150 * (1 - Math.abs(p.v - .5) * .6)) * u;
      let x = edgeX - side * depth, y = (420 + ((p.v - dy * .5 + 1) % 1) * 1250) * v; if (Ly.el === 'metal') x = edgeX - side * (Math.round(depth / (24 * u)) * 24 * u);
      if (Ly.el === 'water') y = (420 + ((p.v + t * .03 * (1 + p.w)) % 1) * 1250) * v;
      dot(g, Ly.cols[j % Ly.cols.length][j % 5 === 0 ? 1 : j % 3 === 0 ? 2 : 0], x, y, p.s * u * 1.15, Math.min(1, a * al * 1.3), .3); }
    for (let i = 0; i < 6; i++){ const o = P.layers.orbs[5 + i], sd = sides.length === 1 ? sides[0] : i % 2 ? 1 : -1, c = Ly.cols[i % Ly.cols.length][(i >> 1) % 2];
      orb(g, c, (sd < 0 ? 0 : W) - sd * (60 + o.w * 170) * u, (500 + ((o.v + t * .004 * (1 + o.w)) % 1) * 1100) * v, (40 + o.w * 54) * u, a); } }
  _ground(g, P, t, a, u, q){ if (a <= 0) return; const Ly = P.layers.ground, [x0, x1] = P.band, w = x1 - x0, H = this.H, n = Math.round(Ly.pts.length * q);
    for (let k = 0; k < 3; k++) dot(g, Ly.cols[k % Ly.cols.length][0], x0 + w * (.2 + k * .3), H + 20 * u, w * .32, .36 * a, .02);
    for (let j = 0; j < n; j++){ const p = Ly.pts[j], [dx, dy, al] = elMove(Ly.el, p, t), x = x0 + ((p.u + dx * .3) % 1) * w, y = H - (30 + p.v * p.v * 260) * u + dy * 120 * u;
      dot(g, Ly.cols[j % Ly.cols.length][j % 4 === 0 ? 1 : j % 3 === 0 ? 2 : 0], x, y, p.s * u * 1.15, Math.min(1, a * al * 1.2), .3); }
    for (let i = 0; i < 5; i++){ const o = P.layers.orbs[11 + i], k = (t * .02 * (.6 + o.w) + o.v) % 1, c = Ly.cols[i % Ly.cols.length][i % 2];
      orb(g, c, x0 + w * (.1 + o.u * .8) + Math.sin(t * .4 + o.ph) * 20 * u, H - (50 + k * 300) * u, (44 + o.w * 56) * u, a * Math.sin(k * Math.PI)); } }
  _halo(g, P, t, a, u){ if (a <= 0 || !P.face) return; const stem = P.stem, tier = P.layers.tier, f = P.face, x = f.x, y = f.y - f.ry * .15, sc = (f.ry / 140) * (1.38 + tier * .1);
    const fl = EL(stem) === 'fire' ? 1 + .05 * Math.sin(t * 7) + .03 * Math.sin(t * 13) : 1 + .02 * Math.sin(t * 1.4);
    g.save(); g.globalAlpha = a * (.72 + tier * .12); g.translate(x, y); g.scale(sc, sc * fl); g.drawImage(haloImg(stem), -350, -420); g.restore();
    drawElementFace(g, stem, x, y - f.ry * .1, f.ry * 1.35, t, a * .85);   // the world's face of this spirit, behind the head
    const fr = f.ry / 140;
    if (stem === '壬') for (let k = 0; k < 3; k++){ const v = (t * .25 + k / 3) % 1, rr = (120 + v * 220) * fr; for (let j = 0; j < 90; j++){ const an = j / 90 * TAU; dot(g, ST['壬'][1], x + Math.cos(an) * rr, y + Math.sin(an) * rr, 1.8 * u, a * .5 * (1 - v) * (Math.sin(an) < .3 ? 1 : .2), .22); } }
    if (stem === '辛' || stem === '庚'){ const r = rng(9); for (let j = 0; j < 16; j++){ const an = r() * TAU, rr = (180 + r() * 90) * fr, gl = Math.pow(Math.max(0, Math.sin(t * 2 + j * 1.7)), 8); dot(g, [44, 40, 96], x + Math.cos(an) * rr, y + Math.sin(an) * rr * 1.1, (3 + gl * 4) * u, a * gl, .25); } }
    if (stem === '癸') for (let j = 0; j < 8; j++){ const v = (t * .3 + j / 8) % 1; dot(g, ST['癸'][1], x + (j - 4) * 26 * fr, y - 220 * fr + v * 260 * fr, 2.4 * u, a * .7 * Math.sin(v * Math.PI), .22); } }
  _crown(g, P, t, a, u){ if (a <= 0 || !P.crown) return; const ys = P.chart.pillars.year[0], c = P.crown, x = c.x, y = c.y - c.ry * .2, col = ST[ys];
    for (let j = 0; j < 140; j++){ const an = Math.PI * (1.08 + .84 * j / 139), x2 = x + Math.cos(an) * (c.rx + 30 * u), y2 = y + Math.sin(an) * (c.rx + 30 * u) * .55 - 20 * u;
      dot(g, j % 4 ? col[0] : lt(col[1], 6), x2, y2, (1.6 + (j % 3) * .4) * u, a * .75 * (.6 + .4 * Math.sin(t * 2 + j * .3)), .22); }
    for (let k = 0; k < 3; k++){ const an = Math.PI * (1.2 + .3 * k) + Math.sin(t * .3 + k) * .05; orb(g, col[k % 2 ? 1 : 0], x + Math.cos(an) * (c.rx + 70 * u), y + Math.sin(an) * (c.rx + 70 * u) * .6 - 30 * u, 34 * u, a * .8); } }
  _shimmer(g, P, t, a, u, fk, q){ if (!P.edge || !P.edge.length) return; const n = Math.round(300 * q), E = P.edge;
    for (let j = 0; j < n; j++){ const e = E[(j * 37) % E.length], v = (t * .4 + j / n) % 1, d = (4 + v * 26) * u, x = e[0] + e[2] * d, y = e[1] + e[3] * d - v * 30 * u;
      dot(g, [40, 60, 92], x, y, (1.6 + (j % 3) * .5) * u, .55 * Math.sin(v * Math.PI) * a * fk(x, y), .25); } }
  _rim(g, P, t, a, u, fk, q){ if (a <= 0 || !P.edge || !P.edge.length) return; const stem = P.stem, c = ST[stem], el = EL(stem), tier = P.layers.tier, E = P.edge, R = P.layers.rim, n = Math.round(R.length * (.45 + tier * .275) * q);
    for (let j = 0; j < n; j++){ const p = R[j], e = E[p.i % E.length], v = (t / p.life + p.ph) % 1;
      let d = 12 + v * 26, oy = 0; if (el === 'wood') oy = -v * 60; if (el === 'fire') oy = -v * v * 80; if (el === 'water') oy = v * 40; if (el === 'earth'){ d = 12 + Math.sin(v * Math.PI) * 14; oy = v * 10; } if (el === 'metal') d = 22 - v * 9;
      const near = Math.min(1, Math.max(0, (d - 10) / 14));   // born a little away from the edge and fading in: no dots sitting on stray hair or a hat brim
      const x = e[0] + e[2] * d * u, y = e[1] + (e[3] * d + oy) * u; dot(g, p.w < .3 ? c[0] : lt(c[1], 4), x, y, (1.5 + p.w * 1.4) * u, a * Math.sin(v * Math.PI) * .8 * near * fk(x, y), .22); } }
  _air(g, P, t, a, u, fk, q){ if (a <= 0) return; const Ly = P.layers.air, cols = Ly.cols, [x0, x1] = P.band, w = x1 - x0, v = this.H / 1920, n = Math.round(Ly.pts.length * q);
    for (let j = 0; j < n; j++){ const p = Ly.pts[j], x = x0 + ((p.u + t * .006 * (1 + p.w)) % 1) * w, y = (380 + ((p.v + Math.sin(t * .2 + p.ph) * .01 + 1) % 1) * 1300) * v, on = P.inside(x, y);
      dot(g, cols[j % cols.length][1], x, y, p.s * u, a * .55 * (on ? .35 : 1) * fk(x, y), .22); } }
  _walk(g, P, t, a, u, fk, side){ const c = ST[P.stem], h = P.heart, right = side !== 'left', end = right ? this.W + 100 * u : -100 * u;
    for (let j = 0; j < 90; j++){ const v = (t * .35 + j / 90) % 1, x = h[0] + v * (end - h[0]), y = h[1] + Math.sin(v * 5 + j) * 40 * u - v * 200 * u; dot(g, j % 2 ? c[0] : lt(c[1], 6), x, y, 1.8 * u, .8 * a * Math.sin(v * Math.PI) * fk(x, y), .22); } }
  _finder(g, k, u, t){ const W = this.W, H = this.H, m = 70 * u; g.strokeStyle = `rgba(246,244,239,${.75 * k})`; g.lineWidth = Math.max(1, 2 * u); const L = 46 * u, box = [m, 140 * u + m * .4, W - m, H - 560 * u];
    [[box[0], box[1], 1, 1], [box[2], box[1], -1, 1], [box[0], box[3], 1, -1], [box[2], box[3], -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); }); }

  /** the aura as a cloud of soft orbs around head and shoulders: the season's colours first, then the branches', then the self's near the head.
   *  They sit outside an ellipse around the upper body and drift slowly; faces and hands stay clear (fk). */
  _cloud(g, P, t, o, u, fk, q){ const L = P.layers, f = P.face; if (!f) return;
    if (!L.cloud){ const r = rng(STEMS_IDX(P.stem) * 13 + (L.term || 0) + 7); L.cloud = Array.from({ length: 34 }, (_, i) => ({ an: r() * TAU, rf: r(), s: .5 + r() * .9, g: i % 3, ph: r() * TAU, dir: r() < .5 ? -1 : 1 })); }
    const k = P.k, sky = L.term != null ? TERM[L.term] : null, c = ST[P.stem], br = (L.sides && L.sides.cols) || [[c[0], c[1], c[2]]], gr = (L.ground && L.ground.cols) || br;
    const cx = f.x, cy = f.y + f.ry * 1.1, rx = Math.max((P.bw || 0) * .75, f.rx * 3.0), ry = f.ry * 3.1, n = Math.round(L.cloud.length * Math.max(.5, q));
    for (let i = 0; i < n; i++){ const b = L.cloud[i], an = b.an + t * .045 * b.dir, rr = 1.02 + b.rf * .7 + .05 * Math.sin(t * .6 + b.ph);
      const x = cx + Math.cos(an) * rx * rr, y = cy + Math.sin(an) * ry * rr * (Math.sin(an) > 0 ? .9 : 1.05);
      const stage = b.g === 0 ? k.veil : b.g === 1 ? Math.max(k.sides, k.ground) : k.halo, a = stage * o; if (a <= .01) continue;
      const col = b.g === 0 ? (sky ? sky[i % 2] : c[0]) : b.g === 1 ? (i % 2 ? br : gr)[i % (i % 2 ? br : gr).length][0] : c[i % 2];
      const R = (70 + 90 * b.s) * u * (b.g === 2 ? .85 : 1), tw = .8 + .2 * Math.sin(t * .9 + b.ph);
      const vivid = [col[0], Math.min(100, col[1] * 1.15 + 8), Math.min(72, col[2])];   // poster-like, a little deeper than the season's pastel
      dot(g, vivid, x, y, R, .72 * a * tw * fk(x, y), .02); dot(g, lt(vivid, 8), x, y, R * .4, .7 * a * tw * fk(x, y), .08); }
    for (let i = 0; i < Math.round(60 * q); i++){ const b = L.cloud[i % L.cloud.length], v = (t * .12 + i / 60) % 1, an = b.an + i * .7 + t * .05, rr = 1 + v * .9;   // motes drifting out
      const x = cx + Math.cos(an) * rx * rr, y = cy + Math.sin(an) * ry * rr - v * 60 * u, a = k.halo * o * Math.sin(v * Math.PI); if (a <= .01) continue;
      dot(g, lt(c[1], 12), x, y, (2 + (i % 3)) * u, .8 * a * fk(x, y), .3); } }
  /** the neutral aura (Hayeon, 9 Nov 12:45): the moment the camera sees you, a pale pearl glow hums around your outline — no colour yet */
  _hum(g, P, t, a, u){ const br = .82 + .18 * Math.sin(t * 2.1 + (P.id || 0)), bw = P.bw || 200 * u, [hx, hy] = P.heart, f = P.face, r = rng((P.id || 1) * 17);
    const pearl = [40, 40, 97], lil = [245, 45, 84], warm = [34, 75, 82];
    dot(g, lil, hx, hy - bw * .3, bw * 1.35 * br, .35 * a, .02); dot(g, pearl, hx, hy - bw * .3, bw * 1.1 * br, .7 * a, .02);
    // (7 Dec 21:54, Hayeon: a white mask on the face) no pearl glow on the face any more — the hum stays around the body only
    for (let i = 0; i < 9; i++){ const an = r() * TAU + t * (.08 + r() * .06), d = bw * (.7 + r() * .5), y0 = hy - bw * .55;
      dot(g, i % 3 === 0 ? lil : i % 3 === 1 ? warm : pearl, hx + Math.cos(an) * d, y0 + Math.sin(an) * d * 1.25, (60 + r() * 70) * u * br, .5 * a, .02); } }
  /** before anyone is read (Hayeon, 9 Nov 12:45): people standing close are joined by a thin neutral thread of light between their hearts,
   *  with soft blurred sparks where it sags — the network, colourless until the reveal gives it their relation */
  _links(g, people, t, a, u, fk){
    const ps = people.filter(P => P.heart && P.bw && !P.layers);   // the thread runs between the orbs when there are orbs (P.orb), else between hearts
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++){
      const A = ps[i], B = ps[j], r = closeness(A, B), k = a * clamp((PAIR.off + .15 - r) / (PAIR.off + .15 - PAIR.on)) * Math.min(A.shimmer || 0, B.shimmer || 0); if (k <= .01) continue;
      const [ax, ay] = A.orb || A.heart, [bx, by] = B.orb || B.heart, sag = 46 * u + Math.sin(t * .9 + i + j) * 8 * u, P = v => [lerp(ax, bx, v), lerp(ay, by, v) + Math.sin(v * Math.PI) * sag];
      for (let n = 0; n < 24; n++){ const v = n / 23, [x, y] = P(v); dot(g, [44, 60, 90], x, y, 16 * u, .22 * k * fk(x, y), .02); }   // a soft glow under the thread
      for (let n = 0; n < 70; n++){ const v = n / 69, [x, y] = P(v), tw = .6 + .4 * Math.sin(t * 2.4 - v * 9); dot(g, [42, 75, 80], x, y, 3.2 * u, .85 * k * tw * fk(x, y), .3); }
      for (let n = 0; n < 7; n++){ const v = (t * .22 + n / 7) % 1, [x, y] = P(v); dot(g, [46, 60, 97], x, y, 12 * u, .95 * k * Math.sin(v * Math.PI) * fk(x, y), .12); }   // glints running along it
      const [mx, my] = P(.5), rr = rng(i * 7 + j * 13 + 3);
      for (let n = 0; n < 56; n++){ const life = 2.2 + rr() * 2, v = (t / life + rr()) % 1, an = rr() * TAU, d = (10 + v * 110) * u;   // soft blurred sparks drifting off the middle
        const x = mx + Math.cos(an) * d, y = my + Math.sin(an) * d * .7 - v * 60 * u; dot(g, n % 3 === 0 ? [250, 50, 88] : n % 3 === 1 ? [44, 85, 78] : [46, 40, 97], x, y, (4 + rr() * 12) * u, .85 * k * Math.sin(v * Math.PI) * fk(x, y), n % 4 ? .08 : .3); }
      dot(g, [44, 70, 92], mx, my, 110 * u, .32 * k * (.8 + .2 * Math.sin(t * 1.7)), .02);
    }
  }
  /** two people close together: the meeting of their auras between their hearts (the world's grammar, small and clear) */
  _meeting(g, M, t, u, fk){
    const { a, b, ev } = M, o = ev.outer, ha = a.heart, hb = b.heart, mid = [(ha[0] + hb[0]) / 2, (ha[1] + hb[1]) / 2 - 40 * u], k = M.k, e = M.e || 0;
    const ca = ST[a.stem], cb = ST[b.stem], D = (c, x, y, r, al, hard) => dot(g, c, x, y, r, al * fk(x, y), hard);
    if (o.type === '合'){ const cm = ST[MAIN_OF_EL[o.into]]; D(lt(cm[1], 6), mid[0], mid[1], 190 * u, .6 * k, .05); D(cm[0], mid[0], mid[1], 90 * u, .5 * k, .1);
      const r = rng(3); for (let j = 0; j < 420; j++){ const an = r() * TAU, d = Math.sqrt(r()) * 150 * u; D(j % 3 ? cm[2] : lt(cm[1], 8), mid[0] + Math.cos(an + t * .2) * d, mid[1] + Math.sin(an + t * .2) * d * 1.3, (2 + r() * 1.8) * u, .9 * k, .3); }
      for (let j = 0; j < 40; j++){ const v = (t * .25 + j / 40) % 1, from = j % 2 ? ha : hb, cc = j % 2 ? ca : cb; D(cc[0], lerp(from[0], mid[0], v), lerp(from[1], mid[1], v) - Math.sin(v * Math.PI) * 60 * u, 2.6 * u, Math.sin(v * Math.PI) * k, .3); } }
    if (o.type === '生'){ const ga = o.from === 'A', hg = ga ? ha : hb, hr = ga ? hb : ha, cg = ga ? ca : cb, cr = ga ? cb : ca;
      for (let j = 0; j < 70; j++){ const v = (t * .32 + j / 70) % 1, x = lerp(hg[0], hr[0], v), y = lerp(hg[1], hr[1], v) - Math.sin(v * Math.PI) * 110 * u + Math.sin(j * 2.1) * 8 * u; D(lt(cg[1], 4), x, y, 2.2 * u, Math.sin(v * Math.PI) * .9 * k, .22); }
      const bloom = .5 + .5 * Math.sin(t * 2); D(cr[1], hr[0], hr[1] - 160 * u, (190 + bloom * 30) * u, .35 * k, .05); }
    if (o.type === '剋'){ const wa = o.from === 'A', hl = wa ? hb : ha, cw = wa ? ca : cb; for (let j = 0; j < 200; j++){ const an = j / 200 * TAU + t * .5, rr = (150 + Math.sin(j * 3 + t) * 8) * u; D(j % 3 ? cw[0] : lt(cw[1], 5), hl[0] + Math.cos(an) * rr * .8, hl[1] - 100 * u + Math.sin(an) * rr * 1.5, 1.8 * u, .75 * k, .22); } }
    if (o.type === '比和'){ const pulse = .5 + .5 * Math.sin(t * 3.2); [ha, hb].forEach((h, i) => D((i ? cb : ca)[1], h[0], h[1] - 160 * u, (170 + pulse * 40) * u, .3 * k, .05));
      for (let j = 0; j < 220; j++){ const an = j / 220 * TAU + t * .1; D(ca[0], mid[0] + Math.cos(an) * Math.max(160 * u, Math.abs(hb[0] - ha[0]) * .9), mid[1] + Math.sin(an) * 520 * u, 1.8 * u, .55 * k * (.6 + .4 * pulse), .22); } }
    if (o.type === '沖'){ for (let j = 0; j < 60; j++){ const v = (t * 1.1 + j / 60) % 1, an = j * 2.4; D([44, 96, 70], mid[0] + Math.cos(an) * v * 120 * u, mid[1] + Math.sin(an) * v * 160 * u, 2.6 * (1 - v) * u, (1 - v) * k, .22); } }
    // the guardian: gold motes travel from the guard to the guarded's crown
    (ev.extra || []).forEach((x, n) => { if (x.type !== '天乙貴人') return; const gd = x.guard === 'A' ? a : b, gp = x.guard === 'A' ? b : a, hs = gd.heart, tc = gp.crown ? [gp.crown.x, gp.crown.y - gp.crown.ry * 1.2] : [gp.heart[0], gp.heart[1] - 300 * u];
      const kk = ease((e - 3 - n) / 1.5) * k; if (kk <= 0) return; for (let j = 0; j < 12; j++){ const v = clamp((e - 3 - n) * .5 + j * .02), an = j / 12 * TAU + t * 1.4;
        const px = v < 1 ? lerp(hs[0], tc[0], v) : tc[0] + Math.cos(an) * 70 * u, py = v < 1 ? lerp(hs[1], tc[1], v) - Math.sin(v * Math.PI) * 120 * u : tc[1] + Math.sin(an) * 18 * u; D([44, 92, 64], px, py, 3 * u, .95 * kk, .22); } });
  }

  // ───────── words helpers: on the picture, large, no boxes; a paper fade at the bottom carries them ─────────
  paper(g, u){ const W = this.W, H = this.H, y0 = H - 460 * u; let q = g.createLinearGradient(0, y0, 0, H); q.addColorStop(0, 'rgba(246,244,239,0)'); q.addColorStop(.4, 'rgba(246,244,239,.26)'); q.addColorStop(1, 'rgba(246,244,239,.46)');   /* (Hayeon, 8 Dec 14:13: "희끄무레한 느낌이 카메라 화면에서 최대한 없게") a thin carrier only; the words keep their own soft halo */ g.fillStyle = q; g.fillRect(0, y0, W, H - y0);
    q = g.createLinearGradient(0, 0, 0, 170 * u); q.addColorStop(0, 'rgba(246,244,239,.22)'); q.addColorStop(1, 'rgba(246,244,239,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 170 * u); }
  grain(g){ if (!this.grainPat){ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4){ const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 14; } x.putImageData(d, 0, 0); this.grainPat = g.createPattern(c, 'repeat'); }
    g.fillStyle = this.grainPat; g.fillRect(0, 0, this.W, this.H); }
}
/* (Hayeon, 9 Dec 14:56, the room seen through the webcam: white walls, black stands) every word on the camera screen stands on a soft white
   halo, so it reads over a white wall and a black stand alike: the text is drawn twice in a blurred white shadow, then plainly on top */
export function haloText(g, txt, x, y, size){ g.save(); g.shadowColor = 'rgba(255,252,246,.96)'; g.shadowBlur = Math.max(6, size * .45); g.fillText(txt, x, y); g.shadowBlur = Math.max(3, size * .2); g.fillText(txt, x, y); g.restore(); g.fillText(txt, x, y); }
export function voice(g, txt, x, y, size, a = 1, align = 'left', col = INK){ if (a <= 0 || !txt) return; g.globalAlpha = clamp(a); g.fillStyle = col; g.font = `italic ${size}px "Instrument Serif", Georgia, serif`; g.textAlign = align; haloText(g, txt, x, y, size); g.globalAlpha = 1; g.textAlign = 'left'; }
// QA 2 Dec: small grey type was ~3:1 on the paper — alpha is scaled up (.55 now reads at .85); fades keep their shape
export function mono(g, txt, x, y, size = 22, a = .7, align = 'left'){ if (a <= 0 || !txt) return; g.globalAlpha = clamp(a / .65); g.fillStyle = INK; g.font = `600 ${size}px "IBM Plex Mono", monospace`; g.textAlign = align; haloText(g, txt, x, y, size * 1.6); g.globalAlpha = 1; g.textAlign = 'left'; }

/** the one line under two people who are close (the prototype's pairLine) */
export function pairLine(ev, na, nb, sa, sb){
  const o = ev.outer, ea = ELW[EL(sa)], eb = ELW[EL(sb)], A = na || 'You', B = nb || 'you';
  const g2 = (ev.extra || []).filter(x => x.type === '天乙貴人'), tri = (ev.extra || []).find(x => x.type === '三合');
  const second = g2.length === 2 ? 'And you guard each other.' : g2.length ? `${g2[0].guard === 'A' ? A : B} guards ${g2[0].guard === 'A' ? B : A}.` : tri ? `Together you close a circle of ${({ wood: "Wood", fire: "Fire", earth: "Earth", metal: "Metal", water: "Water" })[tri.into]}.` : 'Stay close a moment.';
  if (o.type === '合') return [`${A} and ${B} fuse into ${o.into[0].toUpperCase() + o.into.slice(1)}.`, second];
  if (o.type === '生') return o.from === 'A' ? [`${A}’s ${ea} feeds ${B}’s ${eb}.`, second] : [`${B}’s ${eb} feeds ${A}’s ${ea}.`, second];
  if (o.type === '剋') return o.from === 'A' ? [`${A}’s ${ea} tames ${B}’s ${eb}.`, second] : [`${B}’s ${eb} tames ${A}’s ${ea}.`, second];
  if (o.type === '比和') return [`The same ${ea} in both of you.`, second];
  return ['You pull apart — and spark.', second];
}
/** two people close enough to connect? shoulder-centre distance ÷ mean shoulder width, with hysteresis */
export const PAIR = { on: 1.35, off: 1.75, fadeIn: .9, fadeOut: 3 };
export function closeness(a, b){ const d = Math.hypot(a.cx - b.cx, a.cy - b.cy), w = (a.bw + b.bw) / 2; return w > 0 ? d / w : Infinity; }
export function nextConnected(was, ratio){ return was ? ratio < PAIR.off : ratio < PAIR.on; }
