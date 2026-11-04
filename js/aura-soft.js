// Unseen Chorus — Version B: the aura as light and small floating things, instead of fire-like particle streaks.
//   ① a blurred glow that follows the body's own outline and sways slowly (rows of the blurred mask are shifted in a wave)
//   ② objects that float up, turn a little and fade: one Korean motif for each of the ten spirits
// Canvas 2D at low resolution, enlarged, so the blur is natural and the load is small. Colours and motion live in SPIRITS.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const hsla = (c, a = 1, dl = 0) => `hsla(${c.h},${c.s}%,${clamp(c.l + dl, 0, 100)}%,${a})`;

// ───────────────────────── the objects, drawn in code (box −1…1) ─────────────────────────
function petal(g, a, len, wid, fill){ g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wid, -len * .3, wid * .95, -len * .95, 0, -len); g.bezierCurveTo(-wid * .95, -len * .95, -wid, -len * .3, 0, 0); g.fillStyle = fill; g.fill(); g.restore(); }
const SHAPES = {
  // 소나무: a sprig of pine, fans of needles on a thin branch
  pine(g, v){ g.lineCap = 'round'; g.strokeStyle = '#7a5a3c'; g.lineWidth = .05; g.beginPath(); g.moveTo(-.62, .7); g.quadraticCurveTo(-.1, .35, .42, -.45); g.stroke();
    for (const [x, y, r] of [[-.22, .36, .62], [.12, -.02, .72], [.42, -.45, .6]]){ for (let i = -8; i <= 8; i++){ const a = i / 8 * 1.5 - .6 + v * .1, q = r * (.72 + (i * i % 5) * .06); g.strokeStyle = `hsla(${128 + i * 1.5},58%,${44 + (i % 3) * 8}%,.92)`; g.lineWidth = .036; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); g.stroke(); } } },
  // 매화: a plum blossom with five round petals
  blossom(g, v){ const pale = ['#fff1f2', '#ffe1e6', '#ffd3dc'][v % 3], deep = ['#f7a8ba', '#f490a8', '#ea7f9c'][v % 3];
    for (let i = 0; i < 5; i++){ const a = i / 5 * TAU + v, gr = g.createRadialGradient(0, 0, .05, 0, 0, .86); gr.addColorStop(0, deep); gr.addColorStop(.62, pale); gr.addColorStop(1, '#fff9f8'); petal(g, a, .88, .46, gr); }
    g.strokeStyle = 'rgba(160,60,80,.65)'; g.lineWidth = .022; for (let i = 0; i < 12; i++){ const a = i / 12 * TAU, r = .26 + (i % 3) * .05; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); g.fillStyle = '#f6c85f'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, .035, 0, TAU); g.fill(); } },
  // 해: the round sun of the Irworobongdo screen, with a thin ring
  sun(g){ const gr = g.createRadialGradient(-.12, -.14, .04, 0, 0, .62); gr.addColorStop(0, '#ffd98a'); gr.addColorStop(.55, '#f4764a'); gr.addColorStop(1, '#d93f2e'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, .58, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,214,150,.7)'; g.lineWidth = .025; g.beginPath(); g.arc(0, 0, .8, 0, TAU); g.stroke(); },
  // 청사초롱: the blue and red silk lantern; on other variants, a small star
  lantern(g, v){ if (v % 3 === 2){ g.fillStyle = '#fff3c9'; g.beginPath(); for (let i = 0; i < 8; i++){ const a = i / 8 * TAU, r = i % 2 ? .13 : .72; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); return; }
    const glow = g.createRadialGradient(0, .05, .05, 0, .05, .5); glow.addColorStop(0, '#ffe39a'); glow.addColorStop(1, '#e8483a');
    g.fillStyle = '#26508f'; g.beginPath(); g.moveTo(-.28, -.62); g.lineTo(.28, -.62); g.lineTo(.42, -.3); g.lineTo(-.42, -.3); g.closePath(); g.fill();
    g.fillStyle = glow; g.beginPath(); g.moveTo(-.42, -.3); g.quadraticCurveTo(-.56, .05, -.42, .36); g.lineTo(.42, .36); g.quadraticCurveTo(.56, .05, .42, -.3); g.closePath(); g.fill();
    g.fillStyle = '#26508f'; g.beginPath(); g.moveTo(-.42, .36); g.lineTo(.42, .36); g.lineTo(.26, .58); g.lineTo(-.26, .58); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,215,130,.8)'; g.lineWidth = .025; for (const x of [-.2, 0, .2]){ g.beginPath(); g.moveTo(x * .9, -.3); g.quadraticCurveTo(x * 1.25, .03, x * .9, .36); g.stroke(); }
    g.strokeStyle = '#d7263d'; g.lineWidth = .05; g.beginPath(); g.moveTo(0, .58); g.lineTo(0, .92); g.stroke(); g.strokeStyle = '#c9a24b'; g.beginPath(); g.moveTo(0, -.62); g.lineTo(0, -.84); g.stroke(); },
  // 오봉: five soft peaks in ink-wash layers
  peaks(g, v){ const layers = [[.58, '#e6c58d', .55, .4], [.28, '#c9974f', .85, .7], [.02, '#94683a', 1, 1]]; for (const [base, col, alpha, h] of layers){ const gr = g.createLinearGradient(0, -h * .9 + base - .1, 0, base + .34); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(200,160,100,0)'); g.globalAlpha = alpha; g.fillStyle = gr; g.beginPath(); g.moveTo(-1, base + .34); const seed = v + h * 3; for (let i = 0; i <= 5; i++){ const x = -1 + i * .4, top = base - h * (.45 + ((i * 7 + seed * 3) % 5) * .12); g.quadraticCurveTo(x - .2, base - h * .12, x, top); } g.lineTo(1, base + .34); g.closePath(); g.fill(); } g.globalAlpha = 1; },
  // 민들레 홀씨: a seed under its parasol of fluff
  seed(g, v){ g.lineCap = 'round'; g.strokeStyle = 'rgba(255,246,221,.92)'; g.lineWidth = .022; g.beginPath(); g.moveTo(0, .78); g.quadraticCurveTo(.04 * (v - 1), .25, 0, -.12); g.stroke();
    for (let i = 0; i < 17; i++){ const a = -Math.PI * .92 + i / 16 * Math.PI * .84 + .06 * (v % 2), r = .62 + (i % 3) * .08, x = Math.cos(a) * r, y = -.12 + Math.sin(a) * r; g.lineWidth = .015; g.beginPath(); g.moveTo(0, -.12); g.lineTo(x, y); g.stroke(); g.fillStyle = 'rgba(255,250,235,.95)'; g.beginPath(); g.arc(x, y, .028, 0, TAU); g.fill(); }
    g.fillStyle = '#b98b52'; g.beginPath(); g.ellipse(0, .84, .05, .11, 0, 0, TAU); g.fill(); },
  // 엽전: a round coin with a square hole
  coin(g){ const gr = g.createLinearGradient(-.7, -.7, .7, .7); gr.addColorStop(0, '#f2f5f7'); gr.addColorStop(.5, '#aab4bd'); gr.addColorStop(1, '#e2e7eb'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, .78, 0, TAU); g.rect(.24, -.24, -.48, .48); g.fill('evenodd'); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .03; g.beginPath(); g.arc(0, 0, .66, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(70,80,90,.55)'; g.lineWidth = .025; g.strokeRect(-.3, -.3, .6, .6); g.fillStyle = 'rgba(70,80,90,.5)'; for (const [x, y, w, h] of [[-.08, -.56, .16, .14], [-.08, .42, .16, .14], [-.56, -.08, .14, .16], [.42, -.08, .14, .16]]) g.fillRect(x, y, w, h); },
  // 노리개 구슬: a cut jewel with pale facets
  gem(g, v){ const tints = [['#ffffff', '#dff3ff', '#b9dcf5', '#eaf8ff', '#c8e6fa'], ['#ffffff', '#fbe7f4', '#eec4e2', '#fff2fa', '#f4d4ea'], ['#ffffff', '#fff7dc', '#f0dfa8', '#fffbe9', '#f6e8bb']][v % 3], P = [[-.62, -.22], [-.3, -.62], [.3, -.62], [.62, -.22], [0, .8]], I = [[-.26, -.22], [.26, -.22]];
    const f = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    f([P[1], P[2], I[1], I[0]], tints[0]); f([P[0], P[1], I[0]], tints[1]); f([P[2], P[3], I[1]], tints[2]); f([P[0], I[0], P[4]], tints[3]); f([I[0], I[1], P[4]], tints[1]); f([I[1], P[3], P[4]], tints[4]);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .022; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(P[3][0], P[3][1]); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++){ const a = i / 8 * TAU, r = i % 2 ? .05 : .36; g.lineTo(.3 + Math.cos(a) * r, -.46 + Math.sin(a) * r); } g.closePath(); g.fill(); },
  // 물결문: the traditional scallop wave pattern
  wave(g, v){ g.lineCap = 'round'; for (const [x, y] of [[-.46, .3], [.46, .3], [0, -.08]]){ const gr = g.createLinearGradient(0, y - .5, 0, y + .28); gr.addColorStop(0, 'rgba(120,200,240,.95)'); gr.addColorStop(1, 'rgba(40,110,190,.55)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y + .16, .52, Math.PI, 0); g.closePath(); g.fill(); for (const r of [.5, .36, .22]){ g.strokeStyle = r === .5 ? 'rgba(235,250,255,.95)' : 'rgba(225,245,255,.7)'; g.lineWidth = .03; g.beginPath(); g.arc(x, y + .16, r, Math.PI, 0); g.stroke(); } } },
  // 이슬: a clear drop with light in it; on other variants, a small round bead
  drop(g, v){ const r = v % 3 === 2 ? 0 : 1; if (!r){ const b = g.createRadialGradient(-.12, -.14, .03, 0, 0, .46); b.addColorStop(0, '#fff'); b.addColorStop(.5, 'rgba(190,232,255,.75)'); b.addColorStop(1, 'rgba(110,180,235,.5)'); g.fillStyle = b; g.beginPath(); g.arc(0, 0, .42, 0, TAU); g.fill(); return; }
    const gr = g.createLinearGradient(0, -.8, 0, .7); gr.addColorStop(0, 'rgba(225,245,255,.62)'); gr.addColorStop(1, 'rgba(95,175,235,.82)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -.82); g.bezierCurveTo(.16, -.42, .52, -.12, .52, .22); g.bezierCurveTo(.52, .58, .26, .72, 0, .72); g.bezierCurveTo(-.26, .72, -.52, .58, -.52, .22); g.bezierCurveTo(-.52, -.12, -.16, -.42, 0, -.82); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = .028; g.stroke(); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.ellipse(-.18, .14, .09, .2, .3, 0, TAU); g.fill(); },
};

// ───────────────────────── the ten spirits ─────────────────────────
// glow: inner, outer. wave: how far (× width), how many curves along the body, cycles per second. reach: how far the outer light spreads.
// lift: outer light shifts up (−) or sinks (+). thing: motif, how many at once, how often per second, seconds alive, size and speed in shoulder-widths, where they begin.
export const SPIRITS = {
  甲: { motif: 'Pine sprig (소나무)', feel: 'tall and steady, light climbing the body', glow: [{ h: 132, s: 72, l: 60 }, { h: 158, s: 70, l: 46 }], wave: [.014, 1.4, .1], reach: 1.36, lift: -.05, breathe: .012,
        thing: { shape: 'pine', max: 9, rate: 1.1, life: [5.5, 8], size: [.26, .4], vy: [-.2, -.11], sway: .1, spin: .18, from: 'shoulders' } },
  乙: { motif: 'Plum blossom (매화)', feel: 'light and winding, petals turning in the air', glow: [{ h: 340, s: 86, l: 80 }, { h: 110, s: 62, l: 70 }], wave: [.024, 2.6, .18], reach: 1.32, lift: -.02, breathe: .018,
        thing: { shape: 'blossom', max: 13, rate: 2, life: [4.5, 7], size: [.13, .24], vy: [-.2, -.09], sway: .26, spin: .75, from: 'around' } },
  丙: { motif: 'The round sun (일월오봉도의 해)', feel: 'wide and warm, slow breathing halo', glow: [{ h: 40, s: 98, l: 66 }, { h: 16, s: 92, l: 58 }], wave: [.01, 1.1, .07], reach: 1.6, lift: -.03, breathe: .03,
        thing: { shape: 'sun', max: 3, rate: .3, life: [8, 11], size: [.2, .36], vy: [-.09, -.05], sway: .05, spin: 0, from: 'head' } },
  丁: { motif: 'Silk lantern and stars (청사초롱)', feel: 'small and close, a soft flicker', glow: [{ h: 26, s: 96, l: 70 }, { h: 348, s: 82, l: 62 }], wave: [.016, 3.2, .3], reach: 1.2, lift: -.02, breathe: .02,
        thing: { shape: 'lantern', max: 8, rate: 1, life: [6, 9], size: [.2, .3], vy: [-.2, -.12], sway: .09, spin: .1, from: 'hands', tilt: .16 } },
  戊: { motif: 'Five peaks (오봉)', feel: 'heavy and still, light settling low', glow: [{ h: 40, s: 84, l: 58 }, { h: 26, s: 68, l: 42 }], wave: [.007, .9, .05], reach: 1.4, lift: .07, breathe: .01,
        thing: { shape: 'peaks', max: 5, rate: .45, life: [7, 10], size: [.42, .68], vy: [-.09, -.04], sway: .03, spin: 0, from: 'low', tilt: 0 } },
  己: { motif: 'Dandelion seed (민들레 홀씨)', feel: 'soft and wide, seeds drifting sideways', glow: [{ h: 50, s: 88, l: 76 }, { h: 74, s: 58, l: 62 }], wave: [.016, 1.8, .13], reach: 1.34, lift: .03, breathe: .014,
        thing: { shape: 'seed', max: 13, rate: 1.9, life: [6, 9], size: [.16, .27], vy: [-.15, -.06], vx: [-.14, .14], sway: .16, spin: .22, from: 'around', tilt: .4 } },
  庚: { motif: 'Old coin (엽전)', feel: 'firm and clean, a thin bright edge', glow: [{ h: 208, s: 34, l: 86 }, { h: 216, s: 26, l: 60 }], wave: [.005, 1.2, .06], reach: 1.2, lift: 0, breathe: .006,
        thing: { shape: 'coin', max: 8, rate: .9, life: [5, 7.5], size: [.14, .23], vy: [-.17, -.09], sway: .06, spin: 0, flip: 1.1, from: 'shoulders' } },
  辛: { motif: 'Cut jewel (노리개 구슬)', feel: 'clear and fine, colours shifting like a prism', glow: [{ h: 190, s: 80, l: 86 }, { h: 288, s: 72, l: 80 }], wave: [.01, 2.2, .15], reach: 1.26, lift: -.02, breathe: .012, shimmer: 26,
        thing: { shape: 'gem', max: 10, rate: 1.4, life: [4, 6.5], size: [.1, .2], vy: [-.13, -.06], sway: .08, spin: .35, twinkle: 1, from: 'around' } },
  壬: { motif: 'Scallop waves (물결문)', feel: 'big and rolling, slow water round the body', glow: [{ h: 200, s: 92, l: 62 }, { h: 226, s: 84, l: 54 }], wave: [.036, 1.6, .11], reach: 1.52, lift: .02, breathe: .022,
        thing: { shape: 'wave', max: 7, rate: .75, life: [6, 9], size: [.28, .46], vy: [-.13, -.07], sway: .2, spin: .06, from: 'around', tilt: .2 } },
  癸: { motif: 'Dewdrops (이슬)', feel: 'quiet mist, drops gathering and falling slowly', glow: [{ h: 196, s: 76, l: 80 }, { h: 214, s: 60, l: 66 }], wave: [.014, 2, .1], reach: 1.32, lift: .05, breathe: .012,
        thing: { shape: 'drop', max: 11, rate: 1.5, life: [4, 7], size: [.09, .17], vy: [.09, .19], sway: .05, spin: 0, from: 'above' } },
};

const VARIANTS = 3, SPRITE = 160;
const sprites = new Map();
function spriteFor(shape, v){
  const key = shape + v; if (sprites.has(key)) return sprites.get(key);
  const c = document.createElement('canvas'); c.width = c.height = SPRITE; const g = c.getContext('2d');
  g.translate(SPRITE / 2, SPRITE / 2); g.scale(SPRITE / 2.3, SPRITE / 2.3);
  g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = SPRITE * .05;   // a soft edge, so each object sits in the light
  SHAPES[shape](g, v); sprites.set(key, c); return c;
}

export class SoftAura {
  constructor(){ this.bodies = new Map(); this.things = []; }

  /** another object soon (the reveal, two people embracing) */
  burst(id, n = 1){ const b = this.bodies.get(id); if (b) b.extra = Math.min(6, (b.extra || 0) + n); }

  _body(id, w, h){
    let b = this.bodies.get(id);
    if (!b || b.w !== w || b.h !== h){
      const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
      const [m, mg] = mk(), [a, ag] = mk(), [o, og] = mk(), [e, eg] = mk(), wave = [mk(), mk(), mk()];
      b = { w, h, m, mg, a, ag, o, og, e, eg, wave, img: mg.createImageData(w, h), phase: Math.random() * TAU, acc: 0, extra: b ? b.extra : 3 }; this.bodies.set(id, b);
    }
    return b;
  }
  // the outline, blurred and coloured, held back from the body so the person stays clear
  _paint(b, mask, slot, S, shift){
    const { w, h } = b, px = b.img.data, d = mask.data;
    for (let i = 0; i < w * h; i++){ px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255; px[i * 4 + 3] = d[i] === slot ? 255 : 0; }
    b.mg.putImageData(b.img, 0, 0);
    // a slightly softened copy to hold the light off the body: a hard copy here is what makes stair-steps
    b.eg.clearRect(0, 0, w, h); b.eg.filter = `blur(${Math.max(1, w * .014)}px)`; b.eg.drawImage(b.m, 0, 0); b.eg.filter = 'none';
    const tint = (g, blur, c, hold) => {
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.filter = `blur(${blur}px)`; g.drawImage(b.m, 0, 0); g.filter = 'none';
      g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out'; g.globalAlpha = hold; g.drawImage(b.e, 0, 0); g.globalAlpha = 1;
    };
    const hue = c => ({ ...c, h: c.h + shift });
    tint(b.ag, Math.max(2, w * .04), hsla(hue(S.glow[0])), .8);
    tint(b.og, Math.max(4, w * .1), hsla(hue(S.glow[1])), .9);
  }
  // shift each row of the small image along a slow wave, then enlarge it once: this is the swaying, with no seams
  _sway(ctx, b, i, src, R, cx, cy, scale, S, t, phase, alpha){
    const [cv, g] = b.wave[i], [amp, curves, speed] = S.wave, { w, h } = b, A = amp * w;
    g.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3){ const u = y / h, dx = Math.sin(u * curves * TAU + t * speed * TAU + phase) * A + Math.sin(u * curves * 2.3 * TAU - t * speed * 1.7 * TAU + phase) * A * .35; g.drawImage(src, 0, y, w, 3, dx, y, w, 3); }
    ctx.globalAlpha = alpha; ctx.drawImage(cv, cx - (cx - R.x) * scale, cy - (cy - R.y) * scale, R.w * scale, R.h * scale);
  }
  _spawn(item, S, B){
    const T = S.thing, { bw, head, torso, hands } = B; let x, y;
    switch (T.from){
      case 'shoulders': x = torso.x + rnd(-.85, .85) * bw; y = torso.y - rnd(.1, .7) * bw; break;
      case 'head': x = head.x + rnd(-1, 1) * bw; y = head.y + rnd(-.4, .4) * bw; break;
      case 'hands': { const h = hands.length ? hands[Math.floor(Math.random() * hands.length)] : { x: torso.x + rnd(-1, 1) * bw, y: torso.y + bw * .6 }; x = h.x + rnd(-.25, .25) * bw; y = h.y + rnd(-.25, .1) * bw; break; }
      case 'low': x = torso.x + (Math.random() < .5 ? -1 : 1) * rnd(.85, 1.5) * bw; y = torso.y + rnd(.2, 1) * bw; break;
      case 'above': x = torso.x + rnd(-1.05, 1.05) * bw; y = head.y - rnd(.2, .8) * bw; break;
      default: { const a = rnd(0, TAU), r = rnd(.85, 1.35) * bw; x = torso.x + Math.cos(a) * r; y = torso.y - bw * .1 + Math.sin(a) * r * 1.15; }
    }
    if (Math.hypot(x - head.x, y - head.y) < bw * .5) x += (x < head.x ? -1 : 1) * bw * .6;   // never starts on the face
    this.things.push({ id: item.id, S, x, y, vy: rnd(T.vy[0], T.vy[1]) * bw, vx: T.vx ? rnd(T.vx[0], T.vx[1]) * bw : 0, sway: T.sway * bw * rnd(.6, 1.2), swayF: rnd(.25, .5), ph: rnd(0, TAU), t: 0, life: rnd(T.life[0], T.life[1]), size: rnd(T.size[0], T.size[1]) * bw, rot: T.spin || T.tilt ? rnd(-1, 1) * (T.tilt ?? .5) : 0, spin: (T.spin || 0) * (Math.random() < .5 ? -1 : 1), v: Math.floor(Math.random() * VARIANTS), flip: T.flip ? rnd(0, TAU) : null });
  }
  /**
   * items: [{ id, stem, k 0–1, boost 0–1, present, mask {w,h,data}, slot, rect {x,y,w,h}, body {bw, head, torso, hands: [] } }]
   * call with the canvas already showing the camera.
   */
  draw(ctx, items, dt, t, glow = null){
    // the blur is drawn on its own small canvas when there is one (the browser enlarges and blends it): a glow needs no
    // sharpness, and drawing it into the full-size picture cost 290 ms a frame
    const L = glow || ctx; L.save(); L.imageSmoothingEnabled = true; L.imageSmoothingQuality = 'low'; L.globalCompositeOperation = glow ? 'lighter' : 'screen';
    for (const it of items){
      const S = SPIRITS[it.stem]; if (!S || !it.mask.w) continue;
      const b = this._body(it.id, it.mask.w, it.mask.h), shift = S.shimmer ? Math.sin(t * .45 + b.phase) * S.shimmer : 0;
      if (it.present && t - (b.paintedAt ?? -9) >= 1 / 20){ b.paintedAt = t; this._paint(b, it.mask, it.slot, S, shift); }   // the outline changes slowly; the sway runs every frame
      const B = it.body, cx = B.torso.x, cy = B.torso.y, br = 1 + Math.sin(t * .55 + b.phase) * S.breathe, up = 1 + it.boost * .14, K = it.k * (.86 + .14 * Math.sin(t * .9 + b.phase * 2));   // 웅웅: the light swells and eases
      this._sway(L, b, 0, b.a, it.rect, cx, cy, 1.02 * br, S, t, b.phase, K);
      this._sway(L, b, 1, b.o, it.rect, cx, cy + S.lift * B.bw * 2, (1 + (S.reach - 1) * .45) * br * up, S, t * .8, b.phase + 1.1, K);
      this._sway(L, b, 2, b.o, it.rect, cx, cy + S.lift * B.bw * 4, S.reach * br * up, S, t * .6, b.phase + 2.3, .7 * K);
    }
    L.restore();
    ctx.save();
    // new objects
    for (const it of items){
      const S = SPIRITS[it.stem]; if (!S || !it.present || it.k < .3) continue;
      const b = this.bodies.get(it.id); if (!b) continue; const T = S.thing, here = this.things.reduce((n, o) => n + (o.id === it.id ? 1 : 0), 0);
      b.acc += dt * T.rate * (1 + it.boost * 1.2);
      while ((b.acc >= 1 || b.extra > 0) && here + (b.spawned || 0) < T.max + it.boost * 4){ if (b.extra > 0) b.extra--; else b.acc -= 1; this._spawn(it, S, it.body); b.spawned = (b.spawned || 0) + 1; }
      b.acc = Math.min(b.acc, 1.5); b.spawned = 0;
    }
    // everything afloat
    const alive = new Set(items.filter(i => i.present).map(i => i.id));
    for (let i = this.things.length - 1; i >= 0; i--){
      const o = this.things[i]; o.t += dt; if (o.t >= o.life){ this.things.splice(i, 1); continue; }
      o.y += o.vy * dt; o.x += o.vx * dt; o.rot += o.spin * dt;
      const u = o.t / o.life, gone = alive.has(o.id) ? 1 : Math.max(0, 1 - (o.gone = (o.gone || 0) + dt) / 1.2);
      let a = Math.min(1, u / .24) * Math.min(1, (1 - u) / .36) * gone;
      if (o.S.thing.twinkle) a *= .62 + .38 * Math.sin(t * 2.6 + o.ph);
      if (a <= .01) continue;
      const s = o.size * (.72 + .28 * Math.min(1, u / .3)), x = o.x + Math.sin(t * o.swayF * TAU + o.ph) * o.sway;
      ctx.save(); ctx.globalAlpha = a * .95; ctx.translate(x, o.y); ctx.rotate(o.rot); if (o.flip != null) ctx.scale(Math.max(.14, Math.abs(Math.cos(o.flip + t * o.S.thing.flip))), 1);
      ctx.drawImage(spriteFor(o.S.thing.shape, o.v), -s, -s, s * 2, s * 2); ctx.restore();
    }
    ctx.restore();
    for (const id of this.bodies.keys()) if (!items.some(i => i.id === id)) this.bodies.delete(id);
  }
}
