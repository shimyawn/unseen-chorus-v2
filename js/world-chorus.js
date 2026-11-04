// Unseen Chorus — Version B: the grand chorus. Version A's was five bell notes from five representatives,
// a short strum, a dim film and a sentence in a box. This one is composed, about 50 seconds, with no words:
//   hush    the city falls to night, sound drains away, everyone stops and turns
//   entries each element enters in 相生 order: everyone of that element starts singing, spreading out from one person
//   tutti   all five sustained, bass moving underneath, bodies on one beat, today's meetings light up as a web
//   release a last rising figure; colour drains from the edges inward, the oldest rise as stars, morning returns
import { STEM, ELEMENT_ORDER } from './elements.js';
import { clamp, lerp, mulberry, hslStr } from './hand.js';
import { CHOIR, choirMidi } from './world-audio.js';

export const CHORUS_TIME = { hush: 5, entryEach: 4, tutti: 16, release: 9 };
const smooth = u => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const total = C => C.hush + C.entryEach * 5 + C.tutti + C.release;
/** what should be happening t seconds in */
export function chorusState(t, C = CHORUS_TIME){
  const entries = C.entryEach * 5, tu = C.hush + entries, re = tu + C.tutti, end = re + C.release;
  if (t >= end) return { phase: 'done', night: 0, entered: 5, tutti: 1, release: 1, mute: 1 };
  const entered = t < C.hush ? 0 : Math.min(5, Math.floor((t - C.hush) / C.entryEach) + 1);
  if (t < C.hush) return { phase: 'hush', night: smooth(t / (C.hush * .85)), entered, tutti: 0, release: 0, mute: 1 - smooth(t / 3) };
  if (t < tu) return { phase: 'entries', night: 1, entered, tutti: 0, release: 0, mute: 0 };
  if (t < re) return { phase: 'tutti', night: 1, entered: 5, tutti: smooth((t - tu) / 3), release: 0, mute: .2 };
  const k = (t - re) / C.release;
  return { phase: 'release', night: 1 - smooth((k - .15) / .85), entered: 5, tutti: 1 - smooth(k * 1.5), release: k, mute: .2 + .8 * smooth((k - .4) / .6) };
}
export const chorusLength = (C = CHORUS_TIME) => total(C);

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
    c = { t: 0, reason, groups, reps, queue: [], lit: 0, choir: [], bass: 0, motes: [], web: null, webA: 0, bellsAt: 0, played: {}, night: 0 };
    env.logChorus(reps.filter(Boolean).map(stemOf));
    env.audio.mute = 1;
  }
  function enter(i){
    const rep = c.reps[i], el = order[i], g = c.groups[i];
    const sorted = g.map(p => ({ p, at: c.t + (rep ? Math.hypot(p.x - rep.x, (p.y - rep.y) * 1.2) / 260 : Math.random() * 2) })).sort((a, b) => a.at - b.at);
    c.queue.push(...sorted);
    const a = env.audio;
    c.choir.push(a.choirNote(choirMidi(el), el, CHOIR.gain * .9, CHOIR.attack, (i - 2) * .32));
    if (rep){ const st = stemOf(rep); [0, 2, 4].forEach((s, k) => a.sing(st, s, k * .28, .1, (rep.x / env.W()) * 1.6 - .8, 2.4)); }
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
    const a = env.audio, W = env.W(), H = env.H(), cx = W / 2, cy = H / 2, far = Math.hypot(cx, cy);
    for (const h of c.choir) a.choirStop(h, CHOIR.release); c.choir = [];
    [48, 55, 60, 62, 64, 67, 69, 72, 76, 79, 81, 84].forEach((m, i) => a.note(m, a.AC ? a.AC.currentTime + .05 + i * .19 : undefined, .13, 'bell', (i / 11 - .5) * 1.2, 2.8));
    // colour leaves from the edges inward
    for (const p of env.people()){
      const d = Math.hypot(p.x - cx, p.y - cy) / far, wait = 1 + (1 - d) * 5.5 + Math.random() * .6;
      if (p.singT > 50) p.singT = wait; if (!p.resident && p.tintT > 50) p.tintT = wait; if (p.pause > 50) p.pause = wait;
    }
    env.ascendDue();
  }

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
    cancel(){ if (!c) return; for (const h of c.choir) env.audio.choirStop(h, .5); c = null; env.audio.mute = 1; for (const p of env.people()){ if (p.pause > 50) p.pause = 0; if (p.singT > 50) p.singT = 0; if (p.tintT > 50) p.tintT = 0; } },
    update(dt){
      if (!c) return;
      c.t += dt; const s = chorusState(c.t), a = env.audio;
      a.mute = s.mute; c.night = env.nightOn() ? s.night : 0;
      if (s.phase === 'done'){ a.mute = 1; for (const p of env.people()){ if (p.pause > 50) p.pause = 0; if (p.singT > 50) p.singT = 0; if (p.tintT > 50) p.tintT = 0; } c = null; env.onChorusEnd(); return; }
      while (c.lit < s.entered){ enter(c.lit); c.lit++; }
      for (let i = c.queue.length - 1; i >= 0; i--){ const q = c.queue[i]; if (c.t >= q.at){ const p = q.p; p.singT = 1e4; p.target = 1; if (!p.resident) p.tintT = 1e4; c.queue.splice(i, 1); } }
      if (s.phase === 'tutti' && !c.played.tutti){
        c.played.tutti = true; c.web = web();
        for (const h of c.choir) a.choirGain(h, CHOIR.gain * 1.25, 3);
        c.choir.push(a.choirNote(36, '土', CHOIR.gain * .8, 3), a.choirNote(72, '火', CHOIR.gain * .5, 4, -.4), a.choirNote(81, '水', CHOIR.gain * .32, 5, .4));
        [48, 55, 62, 69, 76].forEach((m, i) => a.note(m, undefined, .1, 'bell', (i - 2) * .3, 3));
      }
      if (s.phase === 'tutti' && c.t >= c.bellsAt){   // bells over the sustained choir, from the newest residents' scales
        c.bellsAt = c.t + 60 / 76 * 2; const list = env.people().filter(p => p.resident && p.stage !== 'citizen'), who = list.length ? list[Math.floor(Math.random() * list.length)] : null, st = who ? who.stem : STEM_KEY(c);
        const bar = Math.floor((c.t - C.hush - C.entryEach * 5) / 4), root = [36, 33, 31, 36][bar % 4];
        a.note(root, undefined, .13, 'pad', 0, 3.2); a.sing(st, 5 + Math.floor(Math.random() * 5), 0, .07, (Math.random() - .5) * 1.4, 2);
      }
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
      if (c.web && c.webA > .01){ ctx.save(); ctx.globalCompositeOperation = screen; ctx.globalAlpha = c.webA * (.72 + .28 * Math.sin(now / 1000 * 76 / 60 * Math.PI)); ctx.drawImage(c.web, 0, 0, W, H); ctx.restore(); }
      // a column of light from each element's first singer, and the line that joins them
      let prev = null;
      c.reps.forEach((p, i) => {
        if (!p || i >= c.lit || !env.people().includes(p)) return; const co = env.stems[stemOf(p)].c1, a = clamp((c.t - C.hush - i * C.entryEach) / 1.2, 0, 1) * fade, bw = P() * (.8 + .22 * Math.sin(now / 240 + i));
        ctx.save(); ctx.globalCompositeOperation = screen; const gr = ctx.createLinearGradient(0, p.y, 0, 0); gr.addColorStop(0, hslStr(co, .75 * a, 8)); gr.addColorStop(1, hslStr(co, 0));
        ctx.fillStyle = gr; ctx.fillRect(p.x - bw / 2, 0, bw, p.y - P() * .4); const R0 = P() * 2.6; ctx.globalAlpha = a; ctx.drawImage(env.glow(co), p.x - R0, p.y - P() * (p.big || 1) * .7 - R0, R0 * 2, R0 * 2); ctx.restore();
        if (prev){ const q = prev, A = { x: q.x, y: q.y - P() * 1.1 * (q.big || 1) }, B = { x: p.x, y: p.y - P() * 1.1 * (p.big || 1) }; ctx.save(); ctx.globalAlpha = a * .7; ctx.lineCap = 'round'; ctx.strokeStyle = hslStr(co, .85, 6); ctx.lineWidth = P() * .1; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo((A.x + B.x) / 2, Math.min(A.y, B.y) - 120, B.x, B.y); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = P() * .035; ctx.stroke(); ctx.restore(); }
        prev = p;
      });
      if (c.motes.length){ ctx.save(); ctx.globalCompositeOperation = screen; for (const o of c.motes){ ctx.globalAlpha = Math.sin(o.life * Math.PI) * .9; ctx.drawImage(env.glow(o.c), o.x - o.s, o.y - o.s, o.s * 2, o.s * 2); } ctx.restore(); }
    },
  };
}
// nobody new around: any spirit that is singing
function STEM_KEY(c){ for (const g of c.groups) for (const p of g) if (p.singT > 0) return p.stem || p.hidden; return '戊'; }
