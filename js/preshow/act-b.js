import { BOX, QOF, SPR, GREY, SLIM, CANDLE, DUR, FIG, H, JEWEL, LINES, MOUNT, NAME, NIGHT, PAPER, QS, ROCK, SEA, STEMS, SUN, TAU, TREE, W, back, burst, cam, char, chartFor, cl, cv, disc, elastic, ez, floor, g, grain, grainC, hsl, idle, jump, jumps, lin, look, mote, pop, post, ring, ringWipe, ripples, say, seg, spring, sprite, streaks } from './core.js';
import { rng, css } from '../aura-art.js';
// ═════ ACT 3 · 4 — the instrument, alone, together (23 – 51) ═════
function glass(t) { const w = 330, h = 560, x = -w / 2, y = -h - 20, draw = lin(t, 24.2, 25.5), glow = .3 + .7 * seg(t, 25.2, 26.4) + .12 * Math.sin(t * 2), per = 2 * (w + h);
  // the eye opens first
  const eye = lin(t, 23.2, 24), blink = 1 - .9 * Math.max(0, Math.sin(lin(t, 24.05, 24.3) * Math.PI)); g.save(); g.translate(0, y - 46); g.scale(1, blink); g.strokeStyle = PAPER; g.lineWidth = 3; g.globalAlpha = .9; g.beginPath(); g.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + TAU * eye); g.stroke(); g.restore();
  mote([44, 90, 80], 0, y - 46, (5 + 2 * Math.sin(t * 3)) * pop(t, 23.9, .4), .9);
  if (draw > 0) { g.save(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(255,250,240,${.11 * glow * draw})`); q.addColorStop(1, `rgba(255,250,240,${.03 * glow * draw})`); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, w, h, 20); g.fill();
    g.setLineDash([per * draw, per]); g.strokeStyle = `rgba(250,244,232,${.55 + .4 * glow})`; g.lineWidth = 3; g.shadowColor = 'rgba(255,240,210,.9)'; g.shadowBlur = 26 * glow; g.stroke(); g.restore(); }
  return { x, y, w, h }; }
function scan(G, t, t0, t1) { const k = (t - t0) / (t1 - t0); if (k < 0 || k > 1) return; const sy = G.y + G.h * k, lg = g.createLinearGradient(0, sy - 60, 0, sy + 6); lg.addColorStop(0, 'rgba(255,245,220,0)'); lg.addColorStop(1, 'rgba(255,245,220,.5)'); g.fillStyle = lg; g.fillRect(G.x + 4, sy - 60, G.w - 8, 66); g.fillStyle = 'rgba(255,250,235,.95)'; g.fillRect(G.x - 14, sy, G.w + 28, 3); }
export function actB(t) {
  const c = cam(t, [[23, 23, 0, -330, 1.55], [28, 28.8, -210, -250, 1.12], [32.3, 33, -30, -280, 1.5], [35.05, 35.5, 185, -250, 2.05], [39.9, 40.7, 190, -250, 1.08], [45.95, 46.6, 130, -270, 1.62]]);
  const warm = seg(t, 35.6, 36.2), cool = seg(t, 45.2, 45.8); floor('40,150,110', .5 * warm * (1 - cool * .5)); floor('40,110,220', .35 * cool);
  g.save(); look(c);
  const G = glass(t);
  // the title: letters that land one by one
  if (t > 25.4 && t < 28.6) { g.save(); g.fillStyle = PAPER; g.font = '600 62px Inter, sans-serif'; g.textAlign = 'center'; const L = [...NAME], gap = 52, x0 = -(L.length - 1) * gap / 2; L.forEach((ch, i) => { const a0 = 25.5 + i * .075, j = jump(t, a0 - .45, .55, 60), k = cl((t - a0 + .34) * 8), out = ez((t - 28.1 - i * .02) / .25); if (k <= 0) return;
      g.save(); g.translate(x0 + i * gap, -280 - j.y * (t < a0 + .3 ? 1 : 0) + out * 60); g.scale(1 / Math.sqrt(j.sy), j.sy * (1 - out)); g.globalAlpha = k * (1 - out); g.fillText(ch, 0, 0); g.restore(); }); g.restore(); }
  // the first visitor: tired little hops → notices → two big hops → the scan → squash … and bursts into a great tree
  const A = { k: TREE }, aj = [[28.9, .5, 30, .6, -1000, -850], [29.45, .5, 30, .6, -850, -700], [30.0, .5, 30, .6, -700, -560], [30.55, .5, 26, .5, -560, -450], [31.55, .62, 120, 1, -450, -230], [32.15, .62, 130, 1, -230, 0],
    [35.2, .62, 0, 1.5], [36.7, .78, 190, 1.1], [37.55, .78, 210, 1.1], [40.55, .62, 110, 1, 0, -150], [41.75, .6, 90], [43.2, .6, 100, 1, -150, -95], [47.6, .78, 170, 1.05], [48.5, .78, 190, 1.05], [49.4, .78, 210, 1.05]];
  const am = jumps(t, aj, -1000), litA = t >= 35.6 ? 1 : 0, notice = seg(t, 30.95, 31.2) * (1 - seg(t, 31.45, 31.6)), wave = Math.sin((t - 41.4) * 16) * .12 * seg(t, 41.4, 41.6) * (1 - seg(t, 42.3, 42.6));
  const burstA = t >= 35.6 ? 1 + .55 * Math.exp(-(t - 35.6) * 5) * Math.cos((t - 35.6) * 16) : 1, grow = 1 + .1 * seg(t, 46.4, 49.6) + .03 * Math.sin(t * 6) * seg(t, 46.4, 47);
  // the second: timid hops from the right → STAND CLOSER → two hops in → the scan → a drop of the sea
  const bj = [[40.9, .5, 30, .6, 1150, 1010], [41.45, .5, 28, .6, 1010, 880], [42.0, .5, 26, .5, 880, 760], [43.5, .62, 110, 1, 760, 520], [44.15, .62, 120, 1, 520, 290], [44.95, .6, 0, 1.5], [47.6, .78, 170, 1.05], [48.5, .78, 190, 1.05], [49.4, .78, 210, 1.05]];
  const bm = jumps(t, bj, 1150), litB = t >= 45.3 ? 1 : 0, burstB = t >= 45.3 ? 1 + .55 * Math.exp(-(t - 45.3) * 5) * Math.cos((t - 45.3) * 16) : 1, shy = -.08 * seg(t, 42.5, 42.8) * (1 - seg(t, 43.4, 43.6));
  const drawA = () => char({ k: TREE, x: am.x, y: 0, h: 330 * grow, m: { y: am.y, sy: am.sy * burstA }, rot: -.13 * notice + wave + (t < 28.9 ? 0 : 0), lit: litA, grey: 1, spot: litA * pop(t, 35.6, .5), t, ph: 0 });
  const drawB = () => t > 40.8 ? char({ k: SEA, x: bm.x, y: 0, h: 310, m: { y: bm.y, sy: bm.sy * burstB }, rot: shy, lit: litB, grey: 2, spot: litB * pop(t, 45.3, .5), t, ph: 2 }) : null;
  const a = t > 28.8 ? drawA() : null, b = drawB();
  if (t > 33.5 && t < 35.1) scan(G, t, 33.55, 35.05); if (t > 44.1 && t < 45) { g.save(); g.translate(bm.x, 0); scan({ x: -165, y: G.y, w: 330, h: G.h }, t, 44.2, 44.95); g.restore(); }
  if (a) { burst(FIG[TREE].me, FIG[TREE].light, a.x, a.core, t, 35.6, 44, 460, 5); const k = (t - 35.6) / .7; if (k > 0 && k < 1) ring(a.x, 0, 900 * (1 - Math.pow(1 - k, 3)), [FIG[TREE].pool[0][0], 80, 85], 1 - k, 6);
    if (notice > 0) { g.save(); g.fillStyle = PAPER; g.font = '600 70px Inter, sans-serif'; g.textAlign = 'center'; g.translate(a.x + 70, a.top - 10); g.scale(spring(notice * 1.4), spring(notice * 1.4)); g.rotate(.2); g.fillText('!', 0, 0); g.restore(); } }
  if (b) { burst(FIG[SEA].me, FIG[SEA].light, b.x, b.core, t, 45.3, 44, 460, 6); const k = (t - 45.3) / .7; if (k > 0 && k < 1) ring(b.x, 0, 900 * (1 - Math.pow(1 - k, 3)), [FIG[SEA].pool[0][0], 80, 85], 1 - k, 6);
    const flow = seg(t, 46.1, 46.8); if (flow > 0 && a) for (let i = 0; i < 30; i++) { const v = (t * .34 + i / 30) % 1; mote(i % 3 ? FIG[SEA].me : FIG[SEA].light, b.x - 30 + (a.x + 30 - b.x) * v, b.core + (a.core - b.core) * v - Math.sin(v * Math.PI) * 120 + Math.sin(t * 2 + i) * 8, 7 + 5 * Math.sin(v * Math.PI), Math.sin(v * Math.PI) * flow); } }
  // the birthday, ticking in above the glass
  if (t > 32.9 && t < 35.4) { const s = '1995 · 03 · 12', n = Math.floor(cl((t - 33) / 1.3) * s.length), out = seg(t, 35.05, 35.3); g.save(); g.globalAlpha = 1 - out; g.fillStyle = PAPER; g.font = '500 44px "IBM Plex Mono", monospace'; g.textAlign = 'left'; const tw = g.measureText(s).width, last = pop(t, 33 + (n - 1) * 1.3 / s.length, .2); g.fillText(s.slice(0, Math.max(0, n - 1)), -tw / 2, G.y - 110); if (n > 0) { const px = -tw / 2 + g.measureText(s.slice(0, n - 1)).width; g.save(); g.translate(px, G.y - 110); g.scale(1, last); g.fillText(s[n - 1], 0, 0); g.restore(); } g.restore(); }
  g.restore();
  if (t > 42.3 && t < 45.2) { const k = pop(t, 42.35, .5), out = ez((t - 44.9) / .25), br = 1 + .05 * Math.sin(t * 9); g.save(); g.translate(W / 2 + 60, 930); g.scale(k * br * (1 - out), k * br * (1 - out)); g.fillStyle = PAPER; g.textAlign = 'center'; g.shadowColor = 'rgba(2,3,6,.9)'; g.shadowBlur = 24; g.font = '600 120px Inter, sans-serif'; g.letterSpacing = '6px'; g.fillText('STAND CLOSER', 0, 0); g.font = '500 40px "IBM Plex Mono", monospace'; g.fillText('→   ←', 0, 70); g.restore(); }
  say(LINES.b1, t, 26.6, 28.2, 990, 54);
  say(LINES.c1, t, 29.4, 32.3, 960, 70); say(LINES.c2, t, 32.7, 35, 990, 60); say(LINES.c3, t, 36.0, 41.0, 450, 92, { cx: 1400 }); say(LINES.c4, t, 38.4, 41.2, 690, 44, { cx: 1400 });   // beside the tree, not across it
  say(LINES.d1, t, 40.9, 42.2, 960, 70); say(LINES.d2, t, 46.5, 50.6, 920, 66); say(['WATER FEEDS WOOD  ·  水生木'], t, 47.6, 50.6, 80, 26, { font: '500', face: '"IBM Plex Mono", monospace', sp: 5, step: .05 });
}
