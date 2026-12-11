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
// gone when the last phone leaves. No address, no key, no pass.
//
// Spirits (Hayeon, 12 Dec: "NPC도 좀 넣어주면 좋겠고"): five NPCs, one per grove, so a visitor who walks in alone still meets someone. They wander
// near home, walk up to visitors, give their element's gift (only up to npcMax: full bloom still needs people), and slowly dim unless people
// give to them, so tending them is something to do together.
//
// Chat (Hayeon, 12 Dec: "접속한 모든 사람이 볼 수 있는 채팅"): one line to everyone in the room. Never stored or logged; at most chatMax
// characters, one line every chatEvery seconds; links, e-mail addresses and phone-like numbers are masked; a few strong swear words masked.
// Each phone can hide one person's words (that stays on the phone).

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
  npcSpeed: 140, npcGiveEvery: 8, npcPairEvery: 45, npcMax: 80,   // a spirit gives slower, and only up to npcMax
  npcRest: 35, npcFade: .15, npcHome: 520,                         // a spirit dims back to npcRest; it goes to meet visitors this near its grove
  chatMax: 80, chatEvery: 3,
};
// five groves, one per element, near the edges: standing in the grove of an element your chart lacks (or asks for) fills you slowly
export const GROVES = [
  { el: 'wood', x: 420, y: 420, r: 240, name: 'the Grove' }, { el: 'fire', x: 1980, y: 420, r: 240, name: 'the Hearth' },
  { el: 'earth', x: 1200, y: 800, r: 220, name: 'the Field' }, { el: 'metal', x: 1980, y: 1200, r: 240, name: 'the Stones' },
  { el: 'water', x: 420, y: 1200, r: 240, name: 'the Pond' },
];

// the five spirits: a yin stem of each element; what they ask for (用神) is the element that feeds theirs
const MOTHER = Object.fromEntries(Object.entries(GEN).map(([a, b]) => [b, a]));
export const NPCS = [{ el: 'wood', stem: '乙', name: 'Sprout' }, { el: 'fire', stem: '丁', name: 'Ember' }, { el: 'earth', stem: '己', name: 'Loam' },
  { el: 'metal', stem: '辛', name: 'Chime' }, { el: 'water', stem: '癸', name: 'Mist' }];

/** a chat line → clean text, or '' */
const SWEAR = /(fuck|shit|bitch|cunt|씨\s*발|시\s*발|ㅅ\s*ㅂ|ㅆ\s*ㅂ|병\s*신|ㅂ\s*ㅅ|좆|개\s*새\s*끼|지\s*랄)/gi;
export function cleanChat(s) {
  let x = String(s || '').replace(/[\u0000-\u001f\u007f<>\\\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  x = [...x].slice(0, CFG.chatMax).join('');
  x = x.replace(/\b(?:https?:\/\/|www\.)\S+/gi, '···').replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+/g, '···').replace(/\b[a-z0-9-]+\.(?:com|net|org|io|me|kr|hk|co|ly|gg|app|link)\b\S*/gi, '···')
    .replace(/(?:\+?\d[\d\s().-]{6,}\d)/g, m => (m.replace(/\D/g, '').length >= 7 ? '···' : m)).replace(/@[\w.]{3,}/g, '···').replace(SWEAR, m => '·'.repeat([...m].length));
  return x.trim();
}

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
  constructor(seed = 1, { npcs = true } = {}) { this.people = new Map(); this.seed = seed; this.n = 0; this.pairs = new Map(); this.npcs = 0;
    if (npcs) for (const N of NPCS) { const G = GROVES.find(g => g.el === N.el), a = this.rand() * Math.PI * 2, r = this.rand() * G.r * .5;
      this.people.set('n-' + N.el, { id: 'n-' + N.el, npc: N.el, stem: N.stem, month: null, year: null, useful: STEMS[ELS.indexOf(MOTHER[N.el]) * 2], strong: false,
        has: ELS.map(e => e === N.el), name: N.name, home: G, x: G.x + Math.cos(a) * r, y: G.y + Math.sin(a) * r, tx: null, ty: null, glow: 50, lastGive: -1e9,
        nextAt: this.rand() * 4, visited: new Map(), given: 0, got: 0, from: [], bloomed: false }); this.npcs++; } }
  /** people in the room, not counting the spirits */
  get size() { return this.people.size - this.npcs; }
  rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  join(id, look, now) {
    const L = cleanLook(look); if (!L) return [{ to: id, msg: { t: 'no', why: 'look' } }];
    if (this.size >= CFG.cap && !this.people.has(id)) return [{ to: id, msg: { t: 'full' } }];
    const a = this.rand() * Math.PI * 2, r = 120 + this.rand() * 160;   // arrive near the middle of the garden
    const P = { id, ...L, x: CFG.W / 2 + Math.cos(a) * r, y: CFG.H / 2 + Math.sin(a) * r * .7, tx: null, ty: null, glow: CFG.startGlow, grove: 0,
      lastGive: -1e9, lastSay: -1e9, seen: now, msgs: 0, msgAt: now, given: 0, got: 0, from: [], bloomed: false };
    this.people.set(id, P);
    return [{ to: id, msg: { t: 'hi', you: this.pub(P), people: [...this.people.values()].map(q => this.pub(q)), groves: GROVES, cfg: { W: CFG.W, H: CFG.H, reach: CFG.reach, giveEvery: CFG.giveEvery, pairEvery: CFG.pairEvery, full: CFG.full, npcSpeed: CFG.npcSpeed, chatMax: CFG.chatMax, chatEvery: CFG.chatEvery } } },
      { to: '*-' + id, msg: { t: 'in', p: this.pub(P) } }];
  }
  leave(id) { const P = this.people.get(id); if (!P || P.npc) return []; this.people.delete(id); for (const Q of this.people.values()) if (Q.npc) Q.visited.delete(id); for (const k of [...this.pairs.keys()]) if (k.startsWith(id + '>') || k.endsWith('>' + id)) this.pairs.delete(k); return [{ to: '*', msg: { t: 'out', id } }]; }
  pub(P) { return { ...(P.npc ? { npc: P.npc } : {}), id: P.id, stem: P.stem, month: P.month, year: P.year, useful: P.useful, strong: P.strong, has: P.has, name: P.name, x: Math.round(P.x), y: Math.round(P.y), tx: P.tx == null ? null : Math.round(P.tx), ty: P.ty == null ? null : Math.round(P.ty), glow: Math.round(P.glow) }; }

  /** a message from a phone. Unknown or too frequent messages are dropped. */
  handle(id, m, now) {
    const P = this.people.get(id); if (!P || !m || typeof m !== 'object') return [];
    if (now - P.msgAt >= 1) { P.msgAt = now; P.msgs = 0; } if (++P.msgs > CFG.msgPerSec) return [];
    P.seen = now;
    if (m.t === 'go') { const x = +m.x, y = +m.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return []; P.tx = clamp(x, 0, CFG.W); P.ty = clamp(y, 0, CFG.H); return [{ to: '*', msg: { t: 'go', id, x: Math.round(P.x), y: Math.round(P.y), tx: Math.round(P.tx), ty: Math.round(P.ty) } }]; }
    if (m.t === 'give') return this.give(P, String(m.to || ''), now);
    if (m.t === 'ping') return [{ to: id, msg: { t: 'pong' } }];
    if (m.t === 'say') { if (now - P.lastSay < CFG.chatEvery) return [{ to: id, msg: { t: 'cant', why: 'hush', sec: Math.ceil(CFG.chatEvery - (now - P.lastSay)) } }];
      const text = cleanChat(m.text); if (!text || /^[·\s]+$/.test(text)) return []; P.lastSay = now; return [{ to: '*', msg: { t: 'say', id, text } }]; }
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

  /** a spirit's turn: dim a little, choose where to walk (to a visitor near its grove, or about its grove), give to whoever stands close */
  spirit(N, dt, now, out) {
    if (N.glow > CFG.npcRest) { const b = Math.round(N.glow); N.glow = Math.max(CFG.npcRest, N.glow - CFG.npcFade * dt); if (N.glow < 60) N.bloomed = false;
      if (Math.round(N.glow) !== b && Math.round(N.glow) % 5 === 0) out.push({ to: '*', msg: { t: 'glow', id: N.id, glow: Math.round(N.glow) } }); }
    const humans = [...this.people.values()].filter(P => !P.npc);
    if (now >= N.nextAt) {
      const near = humans.filter(P => dist(P, N.home) < CFG.npcHome && now - (N.visited.get(P.id) ?? -1e9) > 60).sort((a, b) => dist(a, N) - dist(b, N))[0];
      let x, y;
      if (near) { const d = dist(near, N) || 1; x = near.x + (N.x - near.x) / d * 90; y = near.y + (N.y - near.y) / d * 90; N.visited.set(near.id, now); N.nextAt = now + 14 + this.rand() * 8; }
      else { const a = this.rand() * Math.PI * 2, r = this.rand() * N.home.r * 1.2; x = N.home.x + Math.cos(a) * r; y = N.home.y + Math.sin(a) * r; N.nextAt = now + 6 + this.rand() * 8; }
      N.tx = clamp(x, 0, CFG.W); N.ty = clamp(y, 0, CFG.H);
      out.push({ to: '*', msg: { t: 'go', id: N.id, x: Math.round(N.x), y: Math.round(N.y), tx: Math.round(N.tx), ty: Math.round(N.ty) } });
    }
    if (now - N.lastGive >= CFG.npcGiveEvery) {
      const B = humans.find(P => dist(P, N) <= CFG.reach && P.glow < CFG.npcMax && now - (this.pairs.get(N.id + '>' + P.id) ?? -1e9) >= CFG.npcPairEvery);
      if (B) { const G = giftOf(N, B), before = B.glow; B.glow = Math.min(CFG.npcMax, B.glow + G.gain); N.lastGive = now; this.pairs.set(N.id + '>' + B.id, now); N.given++; B.got++;
        out.push({ to: '*', msg: { t: 'gift', from: N.id, to: B.id, el: N.npc, skill: SKILL[N.npc], kind: G.kind, gain: Math.round(B.glow - before), glow: { [N.id]: Math.round(N.glow), [B.id]: Math.round(B.glow) } } }); }
    }
  }

  /** advance dt seconds: walking, the groves, the spirits, letting quiet phones go. Positions are not broadcast every tick: phones walk the same path. */
  tick(dt, now) {
    const out = [];
    for (const P of this.people.values()) {
      if (P.npc) { if (P.tx != null) { const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy), s = CFG.npcSpeed * dt;
          if (d <= s) { P.x = P.tx; P.y = P.ty; P.tx = P.ty = null; } else { P.x += dx / d * s; P.y += dy / d * s; } }
        if (this.size) this.spirit(P, dt, now, out); continue; }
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
