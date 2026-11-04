// Unseen Chorus — Version B: the song of the city. About 15 seconds, no words, no synth choir:
// the same five sounds the visitors carry (木 flute · 火 bell · 土 pad · 金 bowl · 水 pluck) play one short tune.
//   hush    1 s: the city dims straight away, so nobody has time to wonder what is happening
//   entries each element joins on its own beat, everyone of that element starts singing
//   tutti   all five together, today's meetings light up as a web
//   release the last chord rings out, colour drains from the edges inward, the oldest rise as stars
import { STEM, ELEMENT_ORDER } from './elements.js';
import { clamp, hslStr } from './hand.js';

const BPM = 92, BEAT = 60 / BPM;
export const CHORUS_TIME = { hush: 1, entryEach: BEAT * 2, tutti: BEAT * 6, release: 3.2 };
const smooth = u => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

// beat, midi, timbre, velocity, seconds. C pentatonic only (CLAUDE.md). Sixteen beats.
export const SONG = [
  // 木 flute opens
  [0, 76, 'flute', .13, .7], [1, 79, 'flute', .13, .7], [3, 76, 'flute', .12, .9],
  // 火 bell answers
  [2, 81, 'bell', .09, 1], [2.5, 79, 'bell', .08, .9],
  // 土 pad comes in underneath
  [4, 48, 'pad', .12, 2.2], [4, 55, 'pad', .09, 2.2], [4, 74, 'flute', .12, .7], [5, 76, 'flute', .12, .7], [5.5, 79, 'bell', .08, .9],
  // 金 bowl rings
  [6, 74, 'bowl', .1, 1.4], [6, 62, 'bowl', .07, 1.4], [7, 81, 'flute', .12, .7],
  // 水 pluck starts to run
  [8, 45, 'pad', .12, 2.2], [8, 52, 'pad', .09, 2.2], [8, 69, 'pluck', .14, .7], [8.5, 72, 'pluck', .14, .7], [9, 74, 'pluck', .14, .7], [9.5, 76, 'pluck', .14, .7],
  // all five
  [10, 43, 'pad', .12, 2.2], [10, 50, 'pad', .09, 2.2], [10, 79, 'pluck', .14, .7], [10.5, 76, 'pluck', .13, .7], [11, 74, 'pluck', .13, .7], [11.5, 72, 'pluck', .13, .7],
  [10, 84, 'bell', .1, 1.1], [11, 81, 'bell', .09, 1], [10, 76, 'flute', .13, 1.4], [10, 67, 'bowl', .1, 1.4],
  [12, 48, 'pad', .14, 2.4], [12, 55, 'pad', .1, 2.4], [12, 72, 'pluck', .14, .7], [12.5, 76, 'pluck', .14, .7], [13, 79, 'pluck', .14, .7], [13.5, 84, 'pluck', .14, .7],
  [12, 76, 'bell', .1, 1], [12.5, 79, 'bell', .1, 1], [13, 81, 'bell', .1, 1.1], [12, 72, 'flute', .13, 1.3], [12, 69, 'bowl', .1, 1.4],
  // the last chord, everyone
  [14, 48, 'pad', .15, 2.6], [14, 55, 'pad', .11, 2.6], [14, 64, 'pad', .09, 2.6], [14, 84, 'bell', .12, 2], [14, 79, 'flute', .14, 2], [14, 72, 'pluck', .15, 1.6], [14, 72, 'bowl', .12, 1.8], [14, 60, 'bowl', .1, 1.8],
];
const SONG_GAIN = 2.2;   // louder than the everyday loop: measured 0.1 at the peak against 0.03
const PAN = { flute: -.55, bell: -.25, pad: 0, bowl: .25, pluck: .55 };

/** what should be happening t seconds in */
export function chorusState(t, C = CHORUS_TIME){
  const tu = C.hush + C.entryEach * 5, re = tu + C.tutti, end = re + C.release;
  if (t >= end) return { phase: 'done', night: 0, entered: 5, tutti: 1, release: 1, mute: 1 };
  const entered = t < C.hush ? 0 : Math.min(5, Math.floor((t - C.hush) / C.entryEach) + 1);
  if (t < C.hush) return { phase: 'hush', night: smooth(t / C.hush), entered, tutti: 0, release: 0, mute: 1 - smooth(t / .7) };
  if (t < tu) return { phase: 'entries', night: 1, entered, tutti: 0, release: 0, mute: 0 };
  if (t < re) return { phase: 'tutti', night: 1, entered: 5, tutti: smooth((t - tu) / 1.2), release: 0, mute: 0 };
  const k = (t - re) / C.release;
  return { phase: 'release', night: 1 - smooth(k), entered: 5, tutti: 1 - smooth(k * 1.6), release: k, mute: smooth((k - .5) / .5) };
}
export const chorusLength = (C = CHORUS_TIME) => C.hush + C.entryEach * 5 + C.tutti + C.release;

export function createGrandChorus(env){
  const C = CHORUS_TIME, order = ELEMENT_ORDER;   // 木火土金水
  let c = null;
  const stemOf = p => p.stem || p.hidden, P = () => env.PERSON();

  function start(reason){
    env.social.cancelAll();
    const people = env.people(), W = env.W(), H = env.H(), cx = W / 2, cy = H / 2;
    const groups = order.map(el => people.filter(p => !p.ascending && stemOf(p) && STEM[stemOf(p)].element === el));
    const reps = groups.map(g => g.filter(p => p.resident).sort((a, b) => b.arrT - a.arrT)[0] || g.slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0] || null);
    for (const p of people){ p.goto = p.wall ? p.goto : null; p.seek = null; if (!p.ascending) p.pause = 1e4; if (!p.hugging) p.dir = cx >= p.x ? 1 : -1; }
    c = { t: 0, reason, groups, reps, queue: [], lit: 0, motes: [], web: null, webA: 0, played: {}, night: 0 };
    env.logChorus(reps.filter(Boolean).map(stemOf));
    env.audio.mute = 1;
  }
  function playSong(){
    const a = env.audio; if (!a.AC) return; const t0 = a.AC.currentTime + .06;
    for (const [beat, midi, timbre, vel, dur] of SONG) a.note(midi, t0 + beat * BEAT, Math.min(.4, vel * SONG_GAIN), timbre, PAN[timbre] ?? 0, dur * (beat >= 14 ? 1.4 : 1));
  }
  function enter(i){
    const rep = c.reps[i], g = c.groups[i];
    c.queue.push(...g.map(p => ({ p, at: c.t + (rep ? Math.hypot(p.x - rep.x, (p.y - rep.y) * 1.2) / 900 : Math.random()) })));
  }
  function web(){
    const W = env.W(), H = env.H(), dpr = env.dpr(), cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round';
    const alive = new Set(env.people()), P0 = P(), line = (a, b, wide, alpha) => {
      const A = { x: a.x, y: a.y - P0 * .55 * (a.big || 1) }, B = { x: b.x, y: b.y - P0 * .55 * (b.big || 1) }, d = Math.hypot(A.x - B.x, A.y - B.y);
      g.globalAlpha = alpha; const gr = g.createLinearGradient(A.x, A.y, B.x, B.y); gr.addColorStop(0, hslStr(env.stems[stemOf(a)].c1, 1, 8)); gr.addColorStop(1, hslStr(env.stems[stemOf(b)].c1, 1, 8));
      g.strokeStyle = gr; g.lineWidth = wide; g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo((A.x + B.x) / 2, Math.min(A.y, B.y) - d * .16, B.x, B.y); g.stroke();
    };
    // kinship: a thin thread through everyone of each element
    // (always to the nearest not yet joined, so it stays a net of short threads rather than long lines across the city)
    for (const list of c.groups){
      const left = list.filter(p => alive.has(p)); let at = left.shift(), n = 0;
      while (at && left.length && n++ < 34){ let bi = 0, bd = 1e9; left.forEach((q, i) => { const d = Math.hypot(q.x - at.x, q.y - at.y); if (d < bd){ bd = d; bi = i; } }); const q = left.splice(bi, 1)[0]; line(at, q, .9, .34); at = q; }
    }
    // the meetings that really happened today
    for (const e of env.social.edges) if (alive.has(e.a) && alive.has(e.b)) line(e.a, e.b, Math.max(1.6, P0 * .08), .9);
    return cv;
  }
  function release(){
    const W = env.W(), H = env.H(), cx = W / 2, cy = H / 2, far = Math.hypot(cx, cy);
    // colour leaves from the edges inward
    for (const p of env.people()){
      const d = Math.hypot(p.x - cx, p.y - cy) / far, wait = .4 + (1 - d) * 2.4 + Math.random() * .3;
      if (p.singT > 50) p.singT = wait; if (!p.resident && p.tintT > 50){ p.tintT = wait; p.fadeFast = true; } if (p.pause > 50) p.pause = wait;
    }
    env.ascendDue();
  }
  const resume = () => { for (const p of env.people()){ if (p.pause > 50) p.pause = 0; if (p.singT > 50) p.singT = 0; if (p.tintT > 50) p.tintT = 0; } };

  return {
    get active(){ return !!c; },
    get phase(){ return c ? chorusState(c.t).phase : null; },
    get time(){ return c ? c.t : 0; },
    get night(){ return c ? c.night : 0; },
    get starBoost(){ if (!c) return 1; const s = chorusState(c.t); return 1 + s.night * .5 + s.tutti * 1.2; },
    /** arrivals don't wait for the end: they land singing */
    canLand(){ const ph = this.phase; return ph === 'entries' || ph === 'tutti'; },
    join(p){ if (c && p){ p.pause = 1e4; p.singT = 1e4; c.groups[order.indexOf(STEM[stemOf(p)].element)].push(p); } },
    start,
    cancel(){ if (!c) return; c = null; env.audio.mute = 1; resume(); },
    update(dt){
      if (!c) return;
      c.t += dt; const s = chorusState(c.t);
      env.audio.mute = s.mute; c.night = env.nightOn() ? s.night : 0;
      if (s.phase === 'done'){ env.audio.mute = 1; resume(); c = null; env.onChorusEnd(); return; }
      if (s.entered > 0 && !c.played.song){ c.played.song = true; playSong(); }
      while (c.lit < s.entered){ enter(c.lit); c.lit++; }
      for (let i = c.queue.length - 1; i >= 0; i--){ const q = c.queue[i]; if (c.t >= q.at){ const p = q.p; p.singT = 1e4; p.target = 1; if (!p.resident) p.tintT = 1e4; c.queue.splice(i, 1); } }
      if (s.phase === 'tutti' && !c.played.tutti){ c.played.tutti = true; c.web = web(); }
      if (s.phase === 'release' && !c.played.release){ c.played.release = true; release(); }
      c.webA = s.tutti;
      // rising lights
      if (s.entered > 0 && c.night > .3){ const rate = (s.tutti > 0 ? 42 : 12 * s.entered) * dt * (1 - s.release); for (let i = 0; i < rate; i++){ const g = c.groups[Math.floor(Math.random() * s.entered)]; if (!g || !g.length || c.motes.length > 220) continue; const p = g[Math.floor(Math.random() * g.length)]; if (!(p.singT > 0)) continue; c.motes.push({ x: p.x + (Math.random() - .5) * 8, y: p.y - P() * .9 * (p.big || 1), vy: -(24 + Math.random() * 46), sway: Math.random() * 6.28, c: env.stems[stemOf(p)].c1, life: 1, s: P() * (.14 + Math.random() * .24) }); } }
      for (let i = c.motes.length - 1; i >= 0; i--){ const o = c.motes[i]; o.life -= dt / 3.4; if (o.life <= 0){ c.motes.splice(i, 1); continue; } o.y += o.vy * dt; o.sway += dt * 1.6; o.x += Math.sin(o.sway) * 10 * dt; }
    },
    /** after everyone is drawn */
    drawFront(ctx, now){
      if (!c) return; const s = chorusState(c.t), W = env.W(), H = env.H();
      if (c.night > .01){ ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = c.night * .3; ctx.fillStyle = env.nightColor; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      const screen = c.night > .2 ? 'screen' : 'source-over', fade = 1 - clamp((s.release - .2) / .6, 0, 1);
      // the web of the day
      if (c.web && c.webA > .01){ ctx.save(); ctx.globalCompositeOperation = screen; ctx.globalAlpha = c.webA * (.72 + .28 * Math.sin(now / 1000 * BPM / 60 * Math.PI)); ctx.drawImage(c.web, 0, 0, W, H); ctx.restore(); }
      // a column of light from each element's first singer, and the line that joins them
      let prev = null;
      c.reps.forEach((p, i) => {
        if (!p || i >= c.lit || !env.people().includes(p)) return; const co = env.stems[stemOf(p)].c1, a = clamp((c.t - C.hush - i * C.entryEach) / .5, 0, 1) * fade, bw = P() * (.8 + .22 * Math.sin(now / 240 + i));
        ctx.save(); ctx.globalCompositeOperation = screen; const gr = ctx.createLinearGradient(0, p.y, 0, 0); gr.addColorStop(0, hslStr(co, .75 * a, 8)); gr.addColorStop(1, hslStr(co, 0));
        ctx.fillStyle = gr; ctx.fillRect(p.x - bw / 2, 0, bw, p.y - P() * .4); const R0 = P() * 2.6; ctx.globalAlpha = a; ctx.drawImage(env.glow(co), p.x - R0, p.y - P() * (p.big || 1) * .7 - R0, R0 * 2, R0 * 2); ctx.restore();
        if (prev){ const q = prev, A = { x: q.x, y: q.y - P() * 1.1 * (q.big || 1) }, B = { x: p.x, y: p.y - P() * 1.1 * (p.big || 1) }; ctx.save(); ctx.globalAlpha = a * .7; ctx.lineCap = 'round'; ctx.strokeStyle = hslStr(co, .85, 6); ctx.lineWidth = P() * .1; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo((A.x + B.x) / 2, Math.min(A.y, B.y) - 120, B.x, B.y); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = P() * .035; ctx.stroke(); ctx.restore(); }
        prev = p;
      });
      if (c.motes.length){ ctx.save(); ctx.globalCompositeOperation = screen; for (const o of c.motes){ ctx.globalAlpha = Math.sin(o.life * Math.PI) * .9; ctx.drawImage(env.glow(o.c), o.x - o.s, o.y - o.s, o.s * 2, o.s * 2); } ctx.restore(); }
    },
  };
}
