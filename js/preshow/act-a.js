import { BOX, QOF, SPR, GREY, SLIM, CANDLE, DUR, FIG, H, JEWEL, LINES, MOUNT, NAME, NIGHT, PAPER, QS, ROCK, SEA, STEMS, SUN, TAU, TREE, W, back, burst, cam, char, chartFor, cl, cv, disc, elastic, ez, floor, g, grain, grainC, hsl, idle, jump, jumps, lin, look, mote, pop, post, ring, ringWipe, ripples, say, seg, spring, sprite, streaks } from './core.js';
import { rng, css } from '../aura-art.js';
// ═════ ACT 1 · 2 — born with it, and losing it (0 – 23) · one world, a camera that moves ═════
const rA = rng(77), CAST_A = [{ k: SUN, x: 0, y: 0 }, { k: TREE, x: -330, y: 40 }, { k: SEA, x: 320, y: 50 }, { k: JEWEL, x: 440, y: -170 }]
  .concat(Array.from({ length: 13 }, (_, i) => { const an = i / 13 * TAU + .4, R = 620 + (i % 3) * 190; return { k: [1, 3, 4, 5, 6, 9, 0, 8, 7, 2, 5, 3, 1][i], x: Math.cos(an) * R * 1.25, y: Math.sin(an) * R * .5 + 20 }; }));
CAST_A.forEach((p, i) => { p.ph = rA() * TAU; p.i = i; p.d = Math.hypot(p.x, p.y * 2); p.an = Math.atan2(p.y, p.x); });
const candle = CAST_A.findIndex((p, i) => i > 3 && p.k === CANDLE);
export function actA(t) {
  const c = cam(t, [[0, 0, 0, -130, 2.5], [4.2, 5, 0, -120, 1.45], [8.5, 9.2, 0, -100, .66], [13, 13.5, 0, -130, 2.3], [17.9, 18.6, 0, -60, .74], [20.2, 20.9, CAST_A[candle].x, CAST_A[candle].y - 120, 1.9]]);
  floor('60,50,90', .5 * seg(t, 3, 5) * (1 - seg(t, 15, 21)));
  g.save(); look(c);
  for (const p of [...CAST_A].sort((a, b) => a.y - b.y)) { const i = p.i, hero = i === 0; let t0 = hero ? 2.75 : i < 4 ? 4.5 + i * .28 : 8.7 + (i - 4) * .11, js = [], x = p.x;
    if (hero) js.push([3.5, .8, 150], [6.3, .75, 130], [7.15, .75, 150], [10.1, .8, 170], [11.5, .8, 170], [13.8, .8, 70, .7], [14.9, .8, 34, .5], [15.9, .8, 12, .35]);
    else if (i < 4) { const from = p.x + Math.sign(p.x || 1) * 620; js.push([t0, .62, 110, 1, from, from + (p.x - from) * .5], [t0 + .6, .62, 120, 1, from + (p.x - from) * .5, p.x], [6.3 + i * .0, .75, 130], [7.15, .75, 150], [10.1 + p.d / 2400, .8, 150], [11.5 + p.d / 2400, .8, 150]); x = from; }
    else js.push([10.1 + p.d / 2400, .8, 150], [11.5 + p.d / 2400, .8, 150]);
    const m = jumps(t, js, x), born = i < 4 && !hero ? cl((t - t0) * 20) : pop(t, t0, .6);
    // losing it: the hero drains from the feet up; the others go out like dominoes, the candle last
    let lit = 1, drain = 0, rot = 0, sag = 1, dim = 1;
    if (hero) { drain = seg(t, 15.2, 17.4); sag = 1 - .14 * seg(t, 15.6, 17.6); rot = .07 * seg(t, 16, 17.6); if (drain >= 1) { lit = 0; drain = 0; } }
    else { const off = i === candle ? 21.75 : 18.7 + (p.d / 1500) * 1.5 + (i % 3) * .08; lit = 1 - lin(t, off, off + .22); sag = 1 - .3 * Math.max(0, Math.sin(lin(t, off - .05, off + .5) * Math.PI)) - .08 * seg(t, off, off + .6);
      if (i === candle) rot = .16 * (seg(t, 20.5, 20.75) - 2 * seg(t, 20.95, 21.25) + seg(t, 21.4, 21.6)); }
    dim = 1 - .55 * seg(t, 21.9, 22.5);
    // (27 Nov 03:29, Hayeon: "아우라를 잃었을 때는 형태까지도 인간형태로 바뀌어서 흑색 인간실루엣들이 힘없이 걸어다니는") without the aura even the form goes:
    // what is left is a dark, slender human shape that trudges off — small slow steps, leaning into the walk, never a jump
    const gone = hero ? 17.4 : (i === candle ? 21.75 : 18.7 + (p.d / 1500) * 1.5 + (i % 3) * .08) + .22, wk = Math.max(0, t - gone - .25), dir = i % 2 ? 1 : -1, go = ez(wk / .8);
    let wx = m.x, wm = { y: m.y, sy: m.sy * sag };
    if (wk > 0) { wx += dir * 34 * (wk - .4 * go); wm = { y: Math.abs(Math.sin(wk * 2.3 + p.ph)) * 5 * go, sy: (m.sy * sag) * (1 - .04 * go) }; rot = rot * (1 - go) + dir * .07 * go + Math.sin(wk * 2.3 + p.ph) * .02 * go; }
    char({ k: p.k, x: wx, y: p.y, h: 250, m: wm, rot, lit, drain, scale: born, t, ph: p.ph, dim, grey: i % 4 }); }
  // little sparks when the friends land, and the heartbeat before anyone is there
  g.restore();
}
