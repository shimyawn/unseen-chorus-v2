// 氣色 — the phone's stage (7 Dec, Hayeon: "당신의 아우라를 발견하는 거잖아 원래 짰던 카메라/월드 컨셉이랑 맞춰야지").
// The phone speaks the camera's and the world's language: you begin as one of the world's grey figures, standing on its ring,
// and your colour arrives as the Aurascope's bloom of soft balls of light. Figures are the world's own (js/figure.js drawBody),
// so the Auravatar on the phone is the one that walks into the projection. Nothing here is decoration: grey = not yet, colour = read.
import { figureOf, drawBody } from './figure.js';

const TAU = Math.PI * 2, GREY = 'hsl(225,10%,68%)';
const hsl = (c, a = 1) => `hsla(${c[0]},${c[1]}%,${c[2]}%,${a})`;
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const greyF = seed => figureOf({ stem: '庚', chart: null }, 3 + seed);   // the crowd's slender figure (crowdSprite)

// the world's ring under the feet: three thin ellipses, pale ink
function ring(g, cx, y, r, a = 1){ g.save(); g.translate(cx, y); g.scale(1, .32);
  for (const [k, al] of [[1, .14], [.72, .18], [.46, .26]]){ g.strokeStyle = `rgba(120,126,142,${al * a})`; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); }
  g.fillStyle = `rgba(225,226,232,${.25 * a})`; g.beginPath(); g.arc(0, 0, r * .46, 0, TAU); g.fill(); g.restore(); }

// one ball of light: a soft radial gradient (the camera's aura is made of these)
function ball(g, x, y, r, c, a){ const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, hsl(c, a)); gr.addColorStop(.45, hsl(c, a * .55)); gr.addColorStop(1, hsl(c, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

/** the balls of one aura: the self's two colours lead, what it needs and its season follow (as on the camera) */
function balls(F, seed, n = 90){ const r = rng(seed * 977 + 13), pal = [F.me, F.me, F.light, F.light, F.pool[0], F.need, F.ground];
  return Array.from({ length: n }, (_, i) => { const big = i < 14, a = r() * TAU, d = Math.abs((r() + r() + r()) / 3 - .5) * 2;
    return { a, d: big ? d * .55 : d, s: big ? 34 + r() * 46 : 3 + r() * (i < 40 ? 12 : 6), c: pal[Math.floor(r() * pal.length)], al: big ? .32 + r() * .2 : .5 + r() * .45, ph: r() * TAU, sp: .15 + r() * .35 }; }); }

/**
 * The stage of one visitor on a canvas sized by CSS. who = { stem, chart } (or null for a grey figure, not yet read).
 * set(p) moves the reveal: 0 = grey figure only, 1 = the Auravatar in full bloom. Returns { set, stop, F }.
 */
export function stage(canvas, who, { seed = 7, still = false } = {}){
  const F = who ? figureOf(who, seed) : null, G = greyF(1), B = F ? balls(F, seed) : [];
  let p = F ? 1 : 0, shown = p, raf = 0, alive = true; const t0 = performance.now();
  const size = () => { const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)){ canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); } return { w, h, dpr }; };
  const frame = now => { if (!alive) return; const { w, h, dpr } = size(), g = canvas.getContext('2d'), t = still ? 7.3 : (now - t0) / 1000;
    shown += (p - shown) * (still ? 1 : .06); const q = shown;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const cx = w / 2, feet = h * .74, S = Math.min(w, h) * .3, R = Math.min(w, h) * .5;
    if (F && q > .01) for (const b of B){ const k = Math.min(1, q * 1.4 - b.d * .4); if (k <= 0) continue;   // the bloom comes from the heart outwards
      const rr = R * b.d * (.55 + .45 * k), x = cx + Math.cos(b.a + Math.sin(t * b.sp + b.ph) * .06) * rr, y = feet - S * .9 + Math.sin(b.a) * rr * 1.05 + Math.sin(t * b.sp * 2 + b.ph) * 3;
      ball(g, x, y, b.s * (.6 + .4 * k), b.c, b.al * k); }
    ring(g, cx, feet + S * .06, S * 1.05, 1);
    if (q < .99){ g.save(); g.globalAlpha = 1 - q; drawBody(g, G, cx, feet, S * .95, t, { pool: 0, form: 'slim', flat: true, core: 0, flatCol: GREY }); g.restore(); }
    if (F && q > .01){ g.save(); g.globalAlpha = q; drawBody(g, F, cx, feet, S, t, { pool: 0, alpha: q }); g.restore(); }
    raf = still ? 0 : requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return { F, set(v){ p = v; if (still) requestAnimationFrame(frame); }, stop(){ alive = false; cancelAnimationFrame(raf); } };
}

/** the world's grey crowd, standing about on the paper (the first screen): spots = [[x, y, scale] in 0…1 of the canvas] */
export function crowd(canvas, spots){
  let raf = 0, alive = true; const t0 = performance.now(), Fs = spots.map((_, i) => greyF(i));
  const frame = now => { if (!alive) return; const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 2 || h < 2){ raf = requestAnimationFrame(frame); return; }   // 8 Dec (QA): no room in landscape — a 0-high canvas made drawImage throw
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)){ canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const g = canvas.getContext('2d'), t = (now - t0) / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    spots.forEach(([x, y, s, a = 1], i) => { const S = Math.min(w, h) * .16 * s; g.save(); g.globalAlpha = a; ring(g, x * w, y * h + S * .06, S * 1.05);
      drawBody(g, Fs[i], x * w, y * h, S, t + i * 1.3, { pool: 0, form: 'slim', flat: true, core: 0, flatCol: GREY }); g.restore(); });
    raf = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame); return { stop(){ alive = false; cancelAnimationFrame(raf); } };
}

/** a still figure as an image URL, for the Auradex: who = { stem } in colour, or null for a grey one not met yet */
const cache = new Map();
export function figureURL(who, px = 220){ const k = (who ? who.stem : 'grey') + px; if (cache.has(k)) return cache.get(k);
  const c = document.createElement('canvas'); c.style.width = px + 'px'; c.style.height = Math.round(px * 1.15) + 'px'; c.width = px * 2; c.height = Math.round(px * 1.15) * 2;
  const g = c.getContext('2d'), F = who ? figureOf({ stem: who.stem, chart: who.chart || null }, 7) : greyF(2), S = px * .34;
  g.scale(2, 2); const cx = px / 2, feet = px * 1.15 * .82; ring(g, cx, feet + S * .06, S * 1.05);
  drawBody(g, F, cx, feet, S, 7.3, who ? { pool: 0 } : { pool: 0, form: 'slim', flat: true, core: 0, flatCol: GREY });
  const u = c.toDataURL('image/png'); cache.set(k, u); return u; }

/** the bloom alone, for the saved card */
export function bloomOn(g, F, cx, cy, R, seed = 7){ for (const b of balls(F, seed, 110)){ const rr = R * b.d; ball(g, cx + Math.cos(b.a) * rr, cy + Math.sin(b.a) * rr * 1.05, b.s * R / 220, b.c, b.al); } }
export { drawBody, ring };
