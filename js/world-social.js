// Unseen Chorus — Version B: everyone relates to everyone, all the time, not only in a scheduled show.
// · Encounters: two people who come very close are joined by a line of light and act out their relation
//   (the same relation(a, b) table as the aura screen; in Version A the world never used it).
// · Waking: a resident walking past greys makes them briefly take colour. "Come closer and you can see it."
// · Welcome ring: neighbours gather round every newcomer and answer their song, and a wave of colour goes out.
// The grey crowd carries hidden spirits, so all of this works from the very first visitor.
import { STEM, GENERATES } from './elements.js';
import { clamp, lerp, mulberry, hslStr } from './hand.js';

export const SOCIAL = {
  tick: .2,
  meetK: 1.15,            // feet closer than this × PERSON × mean size counts as meeting
  maxActive: 5,
  personCool: 26, pairCool: 180,
  crowdChance: .08,       // per check, resident + grey person, once the city has residents
  coldChance: .3,         // … while there are few residents, so the first visitors have someone to meet
  coldBelow: 8,
  dur: { union: 8, bond: 8, spark: 2.8, nourish: 7, balance: 7, kin: 1.6 },
  walkTogether: 14,
  wakeK: 2.3, wakeEvery: { arrival: 1, settled: 1.6, citizen: 5 }, wakeNotesPerSec: 1.5,
  ring: { radius: 340, max: 6, singAt: 3.4, answerGap: .55, endAt: 13.5, wavePxPerSec: 150, waveMax: 420, waveNotes: 5, maxRings: 2 },
  maxMotes: 140, maxEdges: 500,
};
const ACT = { 合: 'union', sig: 'bond', 沖: 'spark', 生: 'nourish', 剋: 'balance', 比和: 'kin' };
/** which act a relation plays */
export const relationAct = rel => ACT[rel.type];
export const pairKey = (a, b) => a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
/** which small lasting mark a signature pair leaves on the pavement */
export const MARK_OF = { rays: 'sprout', grow: 'sprout', rain: 'flower', gem: 'gem', wash: 'puddle', sunsea: 'puddle', lake: 'puddle', fuel: 'ember', forge: 'ember', carve: 'chips' };
/** may p take part in anything right now? */
export const isFree = (p, t) => !p.meet && !p.ring && !p.hostFor && !p.ascending && !p.hugging && !p.goto && !p.follow && !p.followedBy && !p.seek && !p.wall && !((p.coolUntil || 0) > t) && !!(p.stem || p.hidden);
/** may this pair meet (again)? */
export const pairMayMeet = (a, b, t, log, C = SOCIAL) => { const last = log.get(pairKey(a, b)); return last == null || t - last > C.pairCool; };

export function createSocial(env){
  const C = SOCIAL, active = [], rings = [], motes = [], pairLog = new Map(), edges = [], walkers = [];
  let scanT = 0, wakeBudget = 0, ringId = 1;
  const stemOf = p => p.stem || p.hidden, chest = p => ({ x: p.x, y: p.y - env.PERSON() * .55 * (p.big || 1) });
  const pan = p => (p.x / env.W()) * 1.6 - .8;
  const col = p => env.stems[stemOf(p)].c1;

  function mote(from, to, c, opts = {}){ if (motes.length >= C.maxMotes) return; motes.push({ x: from.x + (Math.random() - .5) * 8, y: from.y + (Math.random() - .5) * 8, to, c, life: 1, s: opts.s || .22, sp: opts.sp || 90, vx: opts.vx || 0, vy: opts.vy || 0 }); }
  function burst(x, y, c, n){ for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, sp = 40 + Math.random() * 110; if (motes.length < C.maxMotes) motes.push({ x, y, to: null, c, life: .8, s: .14 + Math.random() * .12, sp: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7 }); } }

  // ───────── encounters ─────────
  function startMeet(a, b, t){
    const rel = env.relation(stemOf(a), stemOf(b)), act = relationAct(rel), dur = C.dur[act];
    const giver = stemOf(a) === rel.from ? a : b, recv = giver === a ? b : a;
    const e = { a, b, rel, act, t: 0, dur, giver, recv, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, did: {} };
    if (act === 'balance'){ e.r = Math.max(Math.hypot(a.x - b.x, a.y - b.y) / 2, env.PERSON() * .7); e.a0 = Math.atan2((a.y - b.y) * 2, a.x - b.x); }
    a.meet = b.meet = e; a.pause = Math.max(a.pause, dur + .2); b.pause = Math.max(b.pause, dur + .2);
    a.dir = b.x >= a.x ? 1 : -1; b.dir = a.x >= b.x ? 1 : -1;
    for (const p of [a, b]) if (!p.resident){ p.target = 1; p.tintT = dur + 3; }
    active.push(e); pairLog.set(pairKey(a, b), t);
    env.audio.sing(stemOf(a), 0, 0, .075, pan(a)); env.audio.sing(stemOf(b), 2, .16, .07, pan(b));
  }
  function endMeet(e, t){
    const { a, b } = e;
    a.meet = b.meet = null; a.coolUntil = b.coolUntil = t + C.personCool * (.8 + Math.random() * .5);
    if (e.act !== 'kin' || !b.follow){ a.pause = 0; b.pause = 0; }
    if (e.act === 'balance'){ env.snap(a); env.snap(b); }
    remember(a, b);
    active.splice(active.indexOf(e), 1);
  }
  function remember(a, b){
    if (edges.length >= C.maxEdges) edges.shift();
    edges.push({ a, b });
    if (a.resident && b.resident){ for (const [x, y] of [[a, b], [b, a]]){ const m = x.resident.met = x.resident.met || []; if (!m.includes(y.resident.id)){ m.push(y.resident.id); if (m.length > 12) m.shift(); } } env.saved(); }
  }
  function stepMeet(e, dt, t){
    const { a, b, giver, recv, rel } = e; e.t += dt;
    const once = (k, at, fn) => { if (!e.did[k] && e.t >= at){ e.did[k] = 1; fn(); } };
    switch (e.act){
      case 'union': {   // 合: both give up their colour to a third
        const into = env.elementColor(rel.into);
        if (e.t < 2.4 && Math.random() < .5){ const src = Math.random() < .5 ? a : b; mote(chest(src), e.m, into, { sp: 60, s: .2 }); }
        once('bloom', 2.4, () => { env.bloom(e.m.x, e.m.y + 2, into, 2.2); burst(e.m.x, e.m.y - env.PERSON() * .4, into, 18); a.intoC = b.intoC = into; a.intoT = b.intoT = 40; env.audio.note(60 + env.pitchOf(rel.into), undefined, .1, 'bell', pan(a), 2.2); });
        break; }
      case 'bond':      // signature pairs: something is given, and something stays on the pavement
      case 'nourish': { // 生: particles flow, the one who receives grows a little
        if (Math.random() < (e.act === 'bond' ? .32 : .22)) mote(chest(giver), recv, col(giver));
        recv.bigBoost = Math.min(.22, (recv.bigBoost || 0) + dt * .08);
        once('n1', 1, () => env.audio.sing(stemOf(giver), 0, 0, .08, pan(giver))); once('n2', 1.7, () => env.audio.sing(stemOf(recv), 2, 0, .085, pan(recv)));
        if (e.act === 'bond') once('mark', e.dur * .55, () => env.mark(recv.x + (Math.random() - .5) * 8, recv.y + 3, MARK_OF[rel.fx] || 'flower', col(giver)));
        break; }
      case 'spark': {   // 沖: they bump, sparks fly, both hurry off awake
        const k = Math.min(1, e.t / .3), d = b.x >= a.x ? 1 : -1;
        if (e.t < .3){ a.x += d * dt * 18 * (1 - k); b.x -= d * dt * 18 * (1 - k); }
        once('hit', .3, () => { burst(e.m.x, e.m.y - env.PERSON() * .4, { h: 45, s: 95, l: 60 }, 22); env.audio.sing(stemOf(a), 4, 0, .09, pan(a), .8); env.audio.sing(stemOf(b), 5, .05, .09, pan(b), .8); a.boostT = b.boostT = 5; });
        if (e.t > .3 && e.t < .75){ a.x -= d * dt * 34; b.x += d * dt * 34; }
        break; }
      case 'balance': { // 剋: a calm turn round each other
        const u = clamp(e.t / (e.dur - .4), 0, 1), s = u * u * (3 - 2 * u), ang = e.a0 + s * 6.283, h = Math.cos(ang) * e.r, v = Math.sin(ang) * e.r * .5;
        a.x = e.m.x + h; a.y = e.m.y + v; b.x = e.m.x - h; b.y = e.m.y - v; a.dir = b.x >= a.x ? 1 : -1; b.dir = -a.dir; a.frame += dt * 6; b.frame += dt * 6;
        once('n', .4, () => { env.audio.sing(stemOf(a), 0, 0, .06, pan(a)); env.audio.sing(stemOf(b), 3, .4, .06, pan(b)); });
        break; }
      case 'kin':       // 比和: the same kind walk on together for a while
        once('walk', e.dur * .85, () => { if (!a.follow && !b.followedBy){ b.follow = a; a.followedBy = b; b.speed = a.speed; a.pause = 0; b.pause = 0; walkers.push({ a, b, until: t + C.walkTogether }); } });
        break;
    }
    if (e.t >= e.dur) endMeet(e, t);
  }

  // ───────── waking the grey ─────────
  function scan(t){
    const people = env.people(), cell = 72, grid = new Map(), PERSON = env.PERSON(), walking = people.filter(p => p.resident && !p.ascending);
    for (const p of people){ const k = Math.floor(p.x / cell) * 4096 + Math.floor(p.y / cell); let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(p); }
    const chance = walking.length < C.coldBelow ? C.coldChance : C.crowdChance;
    for (const r of walking){
      const cx = Math.floor(r.x / cell), cy = Math.floor(r.y / cell);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){
        const g = grid.get((cx + i) * 4096 + cy + j); if (!g) continue;
        for (const q of g){
          if (q === r) continue; const d = Math.hypot(q.x - r.x, q.y - r.y);
          if (!q.resident && d < PERSON * C.wakeK && q.mix < .15 && (r.wakeAt || 0) < t){
            q.target = .75; q.tintT = 2.2 + Math.random(); q.dir = r.x >= q.x ? 1 : -1;
            r.wakeAt = t + (C.wakeEvery[r.stage] || C.wakeEvery.citizen);
            if (wakeBudget > 1){ wakeBudget--; env.audio.sing(q.hidden, Math.floor(Math.random() * 3), 0, .035, pan(q), 1); }
          }
          if (active.length < C.maxActive && d < PERSON * C.meetK * ((r.big || 1) + (q.big || 1)) / 2 && isFree(r, t) && isFree(q, t) && (q.resident ? q.id > r.id : Math.random() < chance) && pairMayMeet(r, q, t, pairLog)) startMeet(r, q, t);
        }
      }
    }
  }

  // ───────── welcome ring ─────────
  /** n: the newcomer · returns how many came */
  function welcome(n, t){
    if (rings.length >= C.ring.maxRings) return 0;
    const P = env.PERSON(), R = C.ring, el = STEM[n.stem].element, near = env.people().filter(q => q !== n && isFree(q, t) && Math.hypot(q.x - n.x, q.y - n.y) < R.radius);
    const score = q => (q.resident ? 0 : 400) + (GENERATES[STEM[stemOf(q)].element] === el ? -300 : 0) + Math.hypot(q.x - n.x, q.y - n.y);
    const members = near.sort((a, b) => score(a) - score(b)).slice(0, R.max);
    if (!members.length) return 0;
    const ring = { id: ringId++, n, members, t: 0, answered: 0, wave: 0, notes: 0, giver: members.find(q => GENERATES[STEM[stemOf(q)].element] === el) || null };
    n.ring = ring; n.pause = Math.max(n.pause, R.endAt);
    const rad = P * 2.4;
    members.forEach((m, i) => {
      const a = (i + .5) / members.length * 6.283 + Math.PI / 2, x = clamp(n.x + Math.cos(a) * rad, 12, env.W() - 12), y = clamp(n.y + Math.sin(a) * rad * .5, 12, env.H() - 12);
      m.ring = ring; m.goto = { x, y, face: n.x >= x ? 1 : -1 }; m.target = Math.max(m.target, .9); m.tintT = R.endAt + 3;
    });
    rings.push(ring);
    return members.length;
  }
  function endRing(ring){
    for (const m of ring.members){ m.ring = null; m.goto = null; m.coolUntil = env.now() + 10; m.pause = 0; if (env.people().includes(m)) env.snap(m); }
    ring.n.ring = null; ring.n.pause = 0;
    if (ring.giver && env.people().includes(ring.giver) && env.people().includes(ring.n)) { ring.giver.seek = ring.n; ring.giver.seekUntil = env.now() + 8; ring.giver.hugCool = 0; ring.n.pause = 5; }   // the last thing: a hug from whoever feeds this element
    for (const m of ring.members) if (m !== ring.giver) remember(ring.n, m);
    rings.splice(rings.indexOf(ring), 1);
  }
  function stepRing(ring, dt){
    const R = C.ring, n = ring.n; ring.t += dt;
    if (!env.people().includes(n)) return endRing(ring);
    if (!ring.sang && ring.t >= R.singAt){ ring.sang = true; n.singT = R.endAt - R.singAt - 1; [0, 2, 4].forEach((s, i) => env.audio.sing(n.stem, s, i * .22, .11, pan(n), 2)); }
    while (ring.answered < ring.members.length && ring.t >= R.singAt + 1.1 + ring.answered * R.answerGap){
      const m = ring.members[ring.answered++]; m.singT = Math.max(2.5, R.endAt - ring.t - .5); m.pause = Math.max(m.pause, 3);
      env.audio.sing(stemOf(m), ring.answered % 3 ? 2 : 0, 0, .08, pan(m), 1.8);
    }
    if (ring.sang && ring.wave < R.waveMax){
      const r0 = ring.wave; ring.wave += R.wavePxPerSec * dt;
      for (const q of env.people()){
        if (q.resident || q.ring || q.waveRing === ring.id) continue; const d = Math.hypot(q.x - n.x, (q.y - n.y) * 1.3);
        if (d >= r0 && d < ring.wave){ q.waveRing = ring.id; q.target = .85; q.tintT = 1.8 + Math.random(); q.dir = n.x >= q.x ? 1 : -1; q.pause = Math.max(q.pause, 1.6); if (ring.notes < R.waveNotes && Math.random() < .05){ ring.notes++; env.audio.sing(q.hidden, ring.notes, 0, .05, pan(q), 1.2); } }
      }
    }
    if (ring.t >= R.endAt) endRing(ring);
  }

  return {
    edges,
    get busy(){ return active.length + rings.length; },
    get active(){ return active; }, get rings(){ return rings; },
    welcome, meet: startMeet,
    /** the chorus needs everyone back */
    cancelAll(){
      const t = env.now();
      for (const e of active.slice()){ e.a.meet = e.b.meet = null; e.a.pause = e.b.pause = 0; if (e.act === 'balance'){ env.snap(e.a); env.snap(e.b); } }
      active.length = 0;
      for (const ring of rings.slice()){ ring.giver = null; endRing(ring); }
      for (const w of walkers){ w.b.follow = null; w.a.followedBy = null; env.snap(w.b); }
      walkers.length = 0; motes.length = 0;
      for (const p of env.people()) if (p.coolUntil > t + 5) p.coolUntil = t + 5;
    },
    update(dt, t, enabled){
      wakeBudget = Math.min(3, wakeBudget + dt * C.wakeNotesPerSec);
      if (enabled){ scanT += dt; if (scanT >= C.tick){ scanT = 0; scan(t); } }
      for (const e of active.slice()) stepMeet(e, dt, t);
      for (const r of rings.slice()) stepRing(r, dt);
      for (let i = walkers.length - 1; i >= 0; i--){ const w = walkers[i]; if (t > w.until || !env.people().includes(w.a) || !env.people().includes(w.b)){ if (w.b.follow === w.a){ w.b.follow = null; w.a.followedBy = null; if (env.people().includes(w.b)) env.snap(w.b); } w.a.coolUntil = w.b.coolUntil = t + C.personCool; walkers.splice(i, 1); } }
      for (let i = motes.length - 1; i >= 0; i--){
        const o = motes[i]; o.life -= dt / (o.to ? 1.6 : .9);
        if (o.life <= 0){ motes.splice(i, 1); continue; }
        if (o.to){ const tg = o.to.big !== undefined ? chest(o.to) : o.to, dx = tg.x - o.x, dy = tg.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < 6){ motes.splice(i, 1); continue; } o.x += dx / d * o.sp * dt; o.y += dy / d * o.sp * dt; }
        else { o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= .95; o.vy = o.vy * .95 + 30 * dt; }
      }
    },
    draw(ctx, now){
      const P = env.PERSON();
      const lightLine = (A, B, ca, cb, a, wob, seed) => {
        const rr = mulberry(Math.floor(now / 110) + seed), mx = (A.x + B.x) / 2 + (rr() - .5) * wob, my = Math.min(A.y, B.y) - Math.hypot(A.x - B.x, A.y - B.y) * .18 + (rr() - .5) * wob;
        ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = a;
        const g = ctx.createLinearGradient(A.x, A.y, B.x, B.y); g.addColorStop(0, hslStr(ca, .95, -4)); g.addColorStop(1, hslStr(cb, .95, -4));
        ctx.strokeStyle = g; ctx.lineWidth = Math.max(2.4, P * .13); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(mx, my, B.x, B.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = Math.max(1, P * .05); ctx.stroke(); ctx.restore();
      };
      for (const e of active){
        const k = clamp(e.t / .5, 0, 1) * clamp((e.dur - e.t) / .6, 0, 1); if (k <= 0) continue;
        lightLine(chest(e.a), chest(e.b), col(e.a), col(e.b), k * .95, e.act === 'spark' ? 10 : 3, e.a.id);
        if (e.act === 'union' && e.t > .6){ const c = env.elementColor(e.rel.into), R0 = P * (.7 + Math.min(1, e.t / 2.4) * 1.1); ctx.save(); ctx.globalAlpha = k * .9; ctx.drawImage(env.glow(c), e.m.x - R0, e.m.y - P * .5 - R0, R0 * 2, R0 * 2); ctx.restore(); }
      }
      for (const r of rings){
        if (!r.sang) continue; const n = chest(r.n), fade = clamp((C.ring.endAt - r.t) / 1, 0, 1);
        for (let i = 0; i < r.answered; i++){ const m = r.members[i]; lightLine(n, chest(m), col(r.n), col(m), fade * .85, 2.5, r.id * 31 + i); }
        if (r.wave < C.ring.waveMax){ ctx.save(); ctx.globalAlpha = (1 - r.wave / C.ring.waveMax) * .5; ctx.strokeStyle = hslStr(col(r.n), 1, -6); ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 28; i++){ const a = i / 28 * 6.283, rr = r.wave * (1 + Math.sin(a * 5 + r.id) * .03), x = r.n.x + Math.cos(a) * rr, y = r.n.y + Math.sin(a) * rr / 1.3; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); ctx.stroke(); ctx.restore(); }
      }
      ctx.save();
      for (const o of motes){ const s = P * o.s * (o.to ? 1 : 1.2); ctx.globalAlpha = clamp(o.life * 1.4, 0, 1) * .95; ctx.drawImage(env.glow(o.c), o.x - s, o.y - s, s * 2, s * 2); }
      ctx.restore();
    },
  };
}
