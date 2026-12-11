// 氣色 — the Auraverse: a shared garden that phones walk in (Hayeon, 11 Dec 2026: "폰QR로 접속한 사람들은 메타버스 세계관으로
// 앞뒤로 돌아다니면서 서로 궁합 확인하고 자기에게 부여된 스킬로 사람들 서로 힐링시켜주고 다니는 그런 기능"). Design: docs/AURAVERSE.md.
//
// This file is the room's rules only, with no network: who may join, what they show, how far they walk, and what a heal does.
// cloud/plaza-worker.js runs one PlazaRoom inside a Durable Object; tests/plaza-lib.test.mjs runs it in node.
//
// The skill is the element's gift (js/gifts.js, docs/CHEMISTRY-LOGIC.md §1): Wood gives growth, Fire joy, Earth steadiness, Metal clarity,
// Water rest. A heal only ever adds light. It is strongest when the giver carries what the other's chart asks for (用神), then when the giver
// feeds the other's element (生), then a union (合, both glow), then the same element; anything else still gives a little.
//
// Privacy: a visitor shows only their name (cleaned, ≤ 12), their three STEMS (no branches, no solar term: those point back to a date), their
// useful stem, strong/gentle, and which of the five elements their chart holds (yes/no). Nothing is stored: the room lives in memory and is
// gone when the last phone leaves. No address, no key, no pass, no free text.

export const ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const stemEl = s => ELS[Math.floor(STEMS.indexOf(s) / 2)];
export const GEN = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };    // X feeds GEN[X]
export const CTRL = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };  // X shapes CTRL[X]
const UNION = { '甲': '己', '己': '甲', '乙': '庚', '庚': '乙', '丙': '辛', '辛': '丙', '丁': '壬', '壬': '丁', '戊': '癸', '癸': '戊' };   // 天干合
export const SKILL = { wood: 'growth', fire: 'joy', earth: 'steadiness', metal: 'clarity', water: 'rest' };

export const CFG = {
  W: 2400, H: 1600,          // the garden, in floor units (the phone shows about 600 × 900 of it)
  cap: 40,                   // people in one room; the next go to the next room
  speed: 260,                // floor units a second, at most
  reach: 170,                // how close you must stand to give your gift
  giveEvery: 5,              // seconds between two gifts from one person
  pairEvery: 40,             // seconds before the same person can give to the same person again
  startGlow: 30, full: 100,  // everyone arrives a little dim; 100 = full bloom
  giverGets: 2,              // giving warms you too
  groveMax: 60,              // a grove can bring you up to here; the rest only other people can give
  grovePerSec: 1.2,
  idleSec: 300,              // a phone that says nothing for this long is let go
  msgPerSec: 12,             // more than this from one phone is dropped
};
// five groves, one per element, near the edges: standing in the grove of an element your chart lacks (or asks for) fills you slowly
export const GROVES = [
  { el: 'wood', x: 420, y: 420, r: 240, name: 'the Grove' }, { el: 'fire', x: 1980, y: 420, r: 240, name: 'the Hearth' },
  { el: 'earth', x: 1200, y: 800, r: 220, name: 'the Field' }, { el: 'metal', x: 1980, y: 1200, r: 240, name: 'the Stones' },
  { el: 'water', x: 420, y: 1200, r: 240, name: 'the Pond' },
];

/** a visitor's look, as the phone sends it → a clean copy, or null. Anything else in it is ignored. */
export function cleanLook(o) {
  if (!o || typeof o !== 'object') return null;
  const stem = STEMS.includes(o.stem) ? o.stem : null; if (!stem) return null;
  const st = x => (STEMS.includes(x) ? x : null);
  const has = Array.isArray(o.has) ? ELS.map((_, i) => !!o.has[i]) : ELS.map(e => e === stemEl(stem));
  return { stem, month: st(o.month), year: st(o.year), useful: st(o.useful), strong: !!o.strong, has, name: cleanName(o.name) };
}
export function cleanName(s) {
  return [...String(s || '').replace(/[\u0000-\u001f\u007f<>~#&"'`\\​-‏‪-‮⁠-⁩﻿]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('');
}

/** what a gift from A does to B: { kind, gain, both } (gain for B; both = B's gift flows back too) */
export function giftOf(a, b) {
  const ea = stemEl(a.stem), eb = stemEl(b.stem);
  if (b.useful && stemEl(b.useful) === ea) return { kind: 'needed', gain: 18, both: false };   // exactly what the other's chart asks for
  if (UNION[a.stem] === b.stem) return { kind: 'union', gain: 12, both: true };                // 合: a third colour, both glow
  if (GEN[ea] === eb) return { kind: 'feeds', gain: 12, both: false };                          // 生: A feeds B
  if (ea === eb) return { kind: 'same', gain: 8, both: true };                                  // 比和: the same beat
  if (!b.has[ELS.indexOf(ea)]) return { kind: 'missing', gain: 10, both: false };               // B's chart has none of A's element
  if (CTRL[ea] === eb) return { kind: 'shapes', gain: 6, both: false };                         // 剋, gently: a shape
  return { kind: 'gentle', gain: 5, both: false };                                              // B feeds A, or anything else
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * One room. Every method returns the messages to send: [{ to: id | '*' | '*-id', msg }]. now = seconds.
 * The transport (the Durable Object, or a test) owns the sockets; this owns the state.
 */
export class PlazaRoom {
  constructor(seed = 1) { this.people = new Map(); this.seed = seed; this.n = 0; this.pairs = new Map(); }
  get size() { return this.people.size; }
  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  join(id, look, now) {
    const L = cleanLook(look); if (!L) return [{ to: id, msg: { t: 'no', why: 'look' } }];
    if (this.people.size >= CFG.cap && !this.people.has(id)) return [{ to: id, msg: { t: 'full' } }];
    const a = this.rand() * Math.PI * 2, r = 120 + this.rand() * 160;   // arrive near the middle of the garden
    const P = { id, ...L, x: CFG.W / 2 + Math.cos(a) * r, y: CFG.H / 2 + Math.sin(a) * r * .7, tx: null, ty: null, glow: CFG.startGlow, grove: 0,
      lastGive: -1e9, seen: now, msgs: 0, msgAt: now, given: 0, got: 0, from: [], bloomed: false };
    this.people.set(id, P);
    return [{ to: id, msg: { t: 'hi', you: this.pub(P), people: [...this.people.values()].map(q => this.pub(q)), groves: GROVES, cfg: { W: CFG.W, H: CFG.H, reach: CFG.reach, giveEvery: CFG.giveEvery, pairEvery: CFG.pairEvery, full: CFG.full } } },
      { to: '*-' + id, msg: { t: 'in', p: this.pub(P) } }];
  }
  leave(id) { if (!this.people.delete(id)) return []; for (const k of [...this.pairs.keys()]) if (k.startsWith(id + '>') || k.endsWith('>' + id)) this.pairs.delete(k); return [{ to: '*', msg: { t: 'out', id } }]; }
  pub(P) { return { id: P.id, stem: P.stem, month: P.month, year: P.year, useful: P.useful, strong: P.strong, has: P.has, name: P.name, x: Math.round(P.x), y: Math.round(P.y), tx: P.tx == null ? null : Math.round(P.tx), ty: P.ty == null ? null : Math.round(P.ty), glow: Math.round(P.glow) }; }

  /** a message from a phone. Unknown or too frequent messages are dropped. */
  handle(id, m, now) {
    const P = this.people.get(id); if (!P || !m || typeof m !== 'object') return [];
    if (now - P.msgAt >= 1) { P.msgAt = now; P.msgs = 0; } if (++P.msgs > CFG.msgPerSec) return [];
    P.seen = now;
    if (m.t === 'go') { const x = +m.x, y = +m.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return []; P.tx = clamp(x, 0, CFG.W); P.ty = clamp(y, 0, CFG.H); return [{ to: '*', msg: { t: 'go', id, x: Math.round(P.x), y: Math.round(P.y), tx: Math.round(P.tx), ty: Math.round(P.ty) } }]; }
    if (m.t === 'give') return this.give(P, String(m.to || ''), now);
    if (m.t === 'ping') return [{ to: id, msg: { t: 'pong' } }];
    return [];
  }

  give(A, toId, now) {
    const B = this.people.get(toId); if (!B || B === A) return [{ to: A.id, msg: { t: 'cant', why: 'who' } }];
    if (now - A.lastGive < CFG.giveEvery) return [{ to: A.id, msg: { t: 'cant', why: 'wait', sec: Math.ceil(CFG.giveEvery - (now - A.lastGive)) } }];
    const key = A.id + '>' + B.id, last = this.pairs.get(key) ?? -1e9;
    if (now - last < CFG.pairEvery) return [{ to: A.id, msg: { t: 'cant', why: 'again', sec: Math.ceil(CFG.pairEvery - (now - last)) } }];
    if (dist(A, B) > CFG.reach) return [{ to: A.id, msg: { t: 'cant', why: 'far' } }];
    const G = giftOf(A, B); A.lastGive = now; this.pairs.set(key, now);
    const before = B.glow; B.glow = Math.min(CFG.full, B.glow + G.gain); A.glow = Math.min(CFG.full, A.glow + CFG.giverGets + (G.both ? Math.round(G.gain / 2) : 0));
    A.given++; B.got++; if (!B.from.includes(A.id)) B.from.push(A.id);
    const out = [{ to: '*', msg: { t: 'gift', from: A.id, to: B.id, el: stemEl(A.stem), skill: SKILL[stemEl(A.stem)], kind: G.kind, gain: Math.round(B.glow - before), glow: { [A.id]: Math.round(A.glow), [B.id]: Math.round(B.glow) } } }];
    for (const P of [B, A]) if (P.glow >= CFG.full && !P.bloomed) { P.bloomed = true; out.push({ to: '*', msg: { t: 'bloom', id: P.id, by: P.from.length } }); }
    return out;
  }

  /** advance dt seconds: walking, the groves, letting quiet phones go. Positions are not broadcast every tick: phones walk the same path. */
  tick(dt, now) {
    const out = [];
    for (const P of this.people.values()) {
      if (now - P.seen > CFG.idleSec) { out.push(...this.leave(P.id), { to: P.id, msg: { t: 'bye', why: 'idle' } }); continue; }
      if (P.tx != null) { const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy), s = CFG.speed * dt;
        if (d <= s) { P.x = P.tx; P.y = P.ty; P.tx = P.ty = null; } else { P.x += dx / d * s; P.y += dy / d * s; } }
      const g = GROVES.find(G => Math.hypot(P.x - G.x, P.y - G.y) < G.r);
      const helps = g && (!P.has[ELS.indexOf(g.el)] || (P.useful && stemEl(P.useful) === g.el));
      if (helps && P.glow < CFG.groveMax) { const before = Math.round(P.glow); P.glow = Math.min(CFG.groveMax, P.glow + CFG.grovePerSec * dt); if (Math.round(P.glow) !== before && Math.round(P.glow) % 5 === 0) out.push({ to: '*', msg: { t: 'glow', id: P.id, glow: Math.round(P.glow), grove: g.el } }); }
    }
    return out;
  }
}
