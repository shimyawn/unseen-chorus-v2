import { BOX, QOF, SPR, GREY, SLIM, CANDLE, DUR, FIG, H, JEWEL, LINES, MOUNT, NAME, NIGHT, PAPER, QS, ROCK, SEA, STEMS, SUN, TAU, TREE, W, back, burst, cam, char, chartFor, cl, cv, disc, elastic, ez, floor, g, grain, grainC, hsl, idle, jump, jumps, lin, look, mote, pop, post, ring, ringWipe, ripples, say, seg, spring, sprite, streaks } from './core.js';
import { rng, css } from '../aura-art.js';
// ═════ ACT 4b — three other pairs, fast (51 – 54.6): each on its own field of colour ═════
export function mini(u, kind) { const feet = 780, h = 400; let A, B, label, bg;
  if (kind === 0) { A = ROCK; B = TREE; label = 'CRASH!'; } else if (kind === 1) { A = MOUNT; B = SEA; label = 'GULP!'; } else { A = SUN; B = SUN; label = 'TWINS!'; }
  const FA = FIG[A], FB = FIG[B]; const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, css(FA.fill.mid)); q.addColorStop(1, css(kind === 2 ? FA.fill.bot : FB.fill.mid)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  let xa = 700, xb = 1220, ma = { y: 0, sy: 1 }, mb = { y: 0, sy: 1 }, ra = 0, rb = 0, sa = 1, sb = 1, ab = 1;
  if (kind === 0) { const backK = seg(u, 0, .22) * (1 - seg(u, .26, .36)), hit = seg(u, .26, .38) * (1 - seg(u, .6, .8)), bonk = jump(u, .5, .42, 190); xa += -90 * backK + 190 * hit; xb -= -90 * backK + 190 * hit; ra = -.14 * backK + .2 * hit + .35 * Math.sin(lin(u, .56, .82) * Math.PI); rb = .14 * backK - .16 * hit;
    ma = bonk; mb = { y: 0, sy: 1 - .42 * Math.exp(-(u - .82) * 5) * (u > .82 ? Math.cos((u - .82) * 18) : 0) - (u > .82 ? .1 : 0) }; }
  if (kind === 1) { const open = seg(u, .05, .3), eat = seg(u, .28, .5), hehe = seg(u, .52, .6); sa = 1 + .4 * open; xa += 150 * open; xb -= 330 * eat; sb = 1 - .75 * eat; ab = 1 - eat; ra = .16 * open * (1 - eat) + hehe * Math.sin(u * 60) * .07; ma = { y: 0, sy: 1 + hehe * .06 * Math.sin(u * 60) }; mb = { y: eat * 160, sy: 1 }; }
  if (kind === 2) { ma = jumps(u, [[.05, .42, 200], [.5, .42, 230]]); mb = ma; xa += 60; xb -= 60; }
  const drawB_ = () => { g.save(); g.globalAlpha = ab; char({ k: B, x: xb, y: feet, h: h * sb, m: mb, rot: rb, t: u * 3, ph: 1 }); g.restore(); }, drawA_ = () => char({ k: A, x: xa, y: feet, h: h * sa, m: ma, rot: ra, t: u * 3, ph: 0 });
  drawB_(); const a = drawA_();
  if (kind === 0) { burst([46, 100, 68], FA.light, (xa + xb) / 2, feet - 260, u, .36, 30, 380, 8); if (u > .82) for (let i = 0; i < 5; i++) { const an = u * 14 + i / 5 * TAU; mote([46, 100, 68], xb + Math.cos(an) * 120, feet - h * 1.25 + Math.sin(an) * 34, 9, 1); } }
  if (kind === 1 && u > .5) for (let i = 0; i < 3; i++) mote(FB.light, xa + Math.sin(u * 30 + i * 2) * 40, feet - 240 + Math.cos(u * 24 + i) * 30, 14, .9);
  const k = pop(u, kind === 0 ? .38 : kind === 1 ? .48 : .1, .3); g.save(); g.translate(W / 2, 250); g.rotate(-.04); g.scale(k, k); g.fillStyle = 'rgba(20,24,36,.92)'; g.textAlign = 'center'; g.font = '600 170px Inter, sans-serif'; g.fillText(label, 0, 0); g.restore(); }
// a ring wipe: the next shot opens inside a circle that lands like a drop
// ═════ ACT 5 — the world (54.6 – 66) ═════
const rW = rng(404), CROWD = (() => { const out = []; let n = 0; while (out.length < 40 && n++ < 5000) { const x = (rW() - .5) * 3300, y = (rW() - .5) * 1400; if (Math.hypot(x, y * 2) < 330 || out.some(p => Math.hypot(p.x - x, (p.y - y) * 2.2) < 250)) continue; out.push({ x, y, k: out.length % 10, ph: rW() * TAU, d: Math.hypot(x, y * 2) }); } return out; })();
export function actW(t) {
  const c = cam(t, [[54.6, 54.6, 0, -180, 1.75], [56.15, 57.6, 0, -40, .56], [60.2, 66, 0, -40, .5, 'ez']]), wave0 = 56.12, speed = 1500;
  floor('70,60,110', .5 * seg(t, 56.2, 58.5));
  g.save(); look(c);
  const hero = jumps(t, [[55.1, 1.3, 560, 1.25], [57.9, .8, 170], [58.8, .8, 190], [61, .8, 180], [62.4, .8, 180]]);
  const all = CROWD.map(p => ({ p, hero: false })).concat([{ p: { x: 0, y: 0, k: TREE, ph: 0, d: 0 }, hero: true }]).sort((a, b) => a.p.y - b.p.y);
  for (const { p, hero: isH } of all) { if (isH) { char({ k: TREE, x: 0, y: 0, h: 300, m: hero, t, ph: 0 }); continue; }
    const at = wave0 + p.d / speed, lit = t >= at ? 1 : 0, m = jumps(t, [[at - .16, .7, 150, 1.1], [57.9 + p.d / 2600, .8, 150], [58.8 + p.d / 2600, .8, 170], [61 + p.d / 2600, .8, 160], [62.4 + p.d / 2600, .8, 160]]), b = t >= at ? 1 + .4 * Math.exp(-(t - at) * 5) * Math.cos((t - at) * 16) : 1;
    char({ k: p.k, x: p.x, y: p.y, h: 250, m: { y: m.y, sy: m.sy * b }, lit, grey: p.k % 4, spot: lit * pop(t, at, .4), t, ph: p.ph }); }
  // the shockwave of the landing: where it passes, auras come back
  const k = (t - wave0); if (k > 0 && k < 1.6) { ring(0, 0, k * speed, [FIG[TREE].pool[0][0], 70, 90], (1 - k / 1.6), 9); ring(0, 0, k * speed * .86, [44, 60, 92], .5 * (1 - k / 1.6), 4); }
  burst(FIG[TREE].me, FIG[TREE].light, 0, -160, t, wave0, 40, 520, 12);
  g.restore();
  if (t > 59.2) { g.save(); g.globalAlpha = .5 * seg(t, 59.2, 60); g.fillStyle = NIGHT; g.fillRect(0, 300, W, 480); g.restore(); }
  say(LINES.e1, t, 59.4, 65, 500, 150, { step: .16 });
  say(['氣色  기색  The Colour of Qi'], t, 60.6, 65, 612, 50, { font: '700', face: '"Qi Title", Inter, sans-serif', sp: 4 }); say(['everybody has their own aura'], t, 61.2, 65, 676, 26, { font: '500', face: '"IBM Plex Mono", monospace', sp: 3, step: .05 }); say(['SHIM YEON 심연  ·  10–18 DEC 2026'], t, 61.8, 65, 722, 22, { font: '500', face: '"IBM Plex Mono", "Noto Sans KR", monospace', sp: 3, step: .05 });
}

