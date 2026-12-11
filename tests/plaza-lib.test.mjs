// The Auraverse's room rules (cloud/plaza-lib.js): joining, privacy of the look, walking, gifts, groves, limits.
import assert from 'node:assert/strict';
import { PlazaRoom, CFG, cleanLook, cleanName, cleanChat, giftOf, stemEl, STEMS, ELS, GROVES, NPCS } from '../cloud/plaza-lib.js';

// ── the look keeps only what the figure needs; branches, terms, keys and anything else are dropped
const L = cleanLook({ stem: '丙', month: '甲', year: '己', useful: '壬', strong: 1, has: [1, 1, 1, 0, 0], name: '  Mina<script>  ', pillars: { day: ['丙', '午'] }, term: 3, key: 'secret', birthday: '1995-03-12' });
assert.deepEqual(Object.keys(L).sort(), ['has', 'month', 'name', 'stem', 'strong', 'useful', 'year']);
assert.equal(L.name, 'Minascript');
assert.deepEqual(L.has, [true, true, true, false, false]);
assert.equal(cleanLook({ stem: 'X' }), null);
assert.equal(cleanLook(null), null);
assert.equal(cleanLook({ stem: '癸', month: 'nope' }).month, null);
assert.equal(cleanName('a‮b\u0000c'.repeat(9)).length, 12);

// ── every one of the 100 ordered pairs gives a positive gift; the order of strength holds
const who = (stem, o = {}) => cleanLook({ stem, has: ELS.map(e => e === stemEl(stem)), ...o });
let n = 0; for (const a of STEMS) for (const b of STEMS) { const g = giftOf(who(a), who(b)); assert.ok(g.gain > 0, a + b); n++; }
assert.equal(n, 100);
assert.equal(giftOf(who('壬'), who('甲', { useful: '癸' })).kind, 'needed');   // Water brings the rest a Wood chart asks for
assert.equal(giftOf(who('甲'), who('己')).kind, 'union');                      // 甲己 合
assert.equal(giftOf(who('甲'), who('丙')).kind, 'feeds');                      // Wood feeds Fire
assert.equal(giftOf(who('甲'), who('乙')).kind, 'same');
assert.equal(giftOf(who('庚'), who('甲')).kind, 'missing');                    // the Wood chart holds no Metal
assert.equal(giftOf(who('庚'), who('甲', { has: [1, 0, 0, 1, 0] })).kind, 'shapes');
assert.ok(giftOf(who('壬'), who('甲', { useful: '癸' })).gain > giftOf(who('甲'), who('丙')).gain);

// ── a room: join, see each other, walk, give
const R = new PlazaRoom(7, { npcs: false }); let t = 0;
const hi = R.join('a', { stem: '壬', name: 'Mina' }, t);
assert.equal(hi[0].msg.t, 'hi'); assert.equal(hi[0].msg.people.length, 1); assert.equal(hi[1].to, '*-a');
const hb = R.join('b', { stem: '甲', useful: '癸', name: 'Jun' }, t);
assert.equal(hb[0].msg.people.length, 2);
assert.equal(R.join('c', { stem: 'nope' }, t)[0].msg.t, 'no');
const A = R.people.get('a'), B = R.people.get('b');
// far apart: no gift
A.x = 100; A.y = 100; B.x = 1000; B.y = 1000;
assert.equal(R.handle('a', { t: 'give', to: 'b' }, t)[0].msg.why, 'far');
// walk A next to B
R.handle('a', { t: 'go', x: 1000, y: 960 }, t);
for (let i = 0; i < 60; i++) { t += .1; R.tick(.1, t); }
assert.ok(Math.hypot(A.x - B.x, A.y - B.y) <= CFG.reach);
const a0 = A.glow, b0 = B.glow;   // (A may have filled a little crossing the Grove on the way)
const g = R.handle('a', { t: 'give', to: 'b' }, t);
assert.equal(g[0].msg.t, 'gift'); assert.equal(g[0].msg.kind, 'needed'); assert.equal(g[0].msg.skill, 'rest');
assert.equal(B.glow, b0 + 18);
assert.equal(A.glow, a0 + CFG.giverGets);
// too soon, then the same pair too soon
assert.equal(R.handle('a', { t: 'give', to: 'b' }, t + 1)[0].msg.why, 'wait');
assert.equal(R.handle('a', { t: 'give', to: 'b' }, t + CFG.giveEvery + .1)[0].msg.why, 'again');
// can't give to yourself or to nobody
assert.equal(R.handle('a', { t: 'give', to: 'a' }, t + 100)[0].msg.why, 'who');
assert.equal(R.handle('a', { t: 'give', to: 'zz' }, t + 100)[0].msg.why, 'who');
// the walk target is kept inside the garden
R.handle('b', { t: 'go', x: -500, y: 1e9 }, t); assert.equal(B.tx, 0); assert.equal(B.ty, CFG.H);
R.handle('b', { t: 'go', x: 'x', y: NaN }, t); assert.equal(B.tx, 0);

// ── bloom: enough gifts bring someone to full light once
const R2 = new PlazaRoom(3, { npcs: false }); let t2 = 0;
R2.join('x', { stem: '丙', has: [0, 1, 0, 0, 0] }, 0);
for (let i = 0; i < 12; i++) { R2.join('g' + i, { stem: '甲' }, 0); const G = R2.people.get('g' + i); G.x = R2.people.get('x').x + 10; G.y = R2.people.get('x').y; }
let blooms = 0;
for (let i = 0; i < 12; i++) { t2 += 1; for (const o of R2.handle('g' + i, { t: 'give', to: 'x' }, t2)) if (o.msg.t === 'bloom') { blooms++; assert.equal(o.msg.id, 'x'); } }
assert.equal(R2.people.get('x').glow, CFG.full); assert.equal(blooms, 1);

// ── groves fill you only up to groveMax, and only where your chart lacks that element (or asks for it)
const R3 = new PlazaRoom(5, { npcs: false }); R3.join('p', { stem: '甲', has: [1, 0, 0, 0, 0] }, 0); const P = R3.people.get('p');
const pond = GROVES.find(G => G.el === 'water'); P.x = pond.x; P.y = pond.y;
for (let i = 0; i < 600; i++) R3.tick(.1, i * .1);
assert.equal(Math.round(P.glow), CFG.groveMax);
const R4 = new PlazaRoom(5, { npcs: false }); R4.join('q', { stem: '甲', has: [1, 0, 0, 0, 0] }, 0); const Q = R4.people.get('q');
const grove = GROVES.find(G => G.el === 'wood'); Q.x = grove.x; Q.y = grove.y;
for (let i = 0; i < 100; i++) R4.tick(.1, i * .1);
assert.equal(Q.glow, CFG.startGlow);   // Wood in the wood grove: nothing new

// ── the cap, the flood guard, the idle rule
const R5 = new PlazaRoom(9); for (let i = 0; i < CFG.cap; i++) R5.join('u' + i, { stem: '戊' }, 0);
assert.equal(R5.join('late', { stem: '戊' }, 0)[0].msg.t, 'full'); assert.equal(R5.size, CFG.cap);
let sent = 0; for (let i = 0; i < 50; i++) sent += R5.handle('u0', { t: 'ping' }, 10).length; assert.equal(sent, CFG.msgPerSec);
const gone = R5.tick(.1, CFG.idleSec + 1); assert.equal(R5.size, 1); assert.ok(gone.some(o => o.msg.t === 'out'));   // u0 spoke at 10 s; everyone else is let go
assert.deepEqual(R5.leave('nobody'), []);

// ── what goes out about a person never holds more than the look and the place
const pub = R5.pub(R5.people.get('u0'));
assert.deepEqual(Object.keys(pub).sort(), ['glow', 'has', 'id', 'month', 'name', 'stem', 'strong', 'tx', 'ty', 'useful', 'x', 'y', 'year']);

// ── spirits: five, one per grove; they don't take a place, never leave, walk to a visitor, give only up to npcMax, dim back to npcRest
const S = new PlazaRoom(11);
assert.equal(S.size, 0); assert.equal(S.people.size, NPCS.length);
for (let i = 0; i < CFG.cap; i++) S.join('v' + i, { stem: '庚' }, 0);
assert.equal(S.size, CFG.cap); assert.equal(S.join('late', { stem: '庚' }, 0)[0].msg.t, 'full');
assert.deepEqual(S.leave('n-wood'), []); assert.ok(S.people.has('n-wood'));
const hiS = new PlazaRoom(2).join('z', { stem: '甲' }, 0)[0].msg; assert.equal(hiS.people.length, 1 + NPCS.length);
assert.deepEqual(Object.keys(new PlazaRoom(2).pub(new PlazaRoom(2).people.get('n-fire'))).sort(), ['glow', 'has', 'id', 'month', 'name', 'npc', 'stem', 'strong', 'tx', 'ty', 'useful', 'x', 'y', 'year']);
const S2 = new PlazaRoom(4); S2.join('w', { stem: '庚', has: [0, 0, 0, 1, 0] }, 0); const Wv = S2.people.get('w'), pondG = GROVES.find(G => G.el === 'water');
Wv.x = pondG.x + 200; Wv.y = pondG.y - 100; let gifts = 0, tt = 0;
for (let i = 0; i < 2000; i++) { tt += .1; Wv.seen = tt; for (const o of S2.tick(.1, tt)) if (o.msg.t === 'gift' && o.msg.to === 'w') { gifts++; assert.ok(o.msg.from.startsWith('n-')); } }
assert.ok(gifts >= 2, 'a spirit came and gave: ' + gifts); assert.ok(Wv.glow <= CFG.npcMax); assert.ok(Wv.glow > CFG.startGlow);
const mist = S2.people.get('n-water'); assert.ok(Math.hypot(mist.x - pondG.x, mist.y - pondG.y) < CFG.npcHome + 300, 'the spirit stays near home');
// giving to a spirit lights it; it dims again over time
mist.x = Wv.x + 20; mist.y = Wv.y; mist.tx = mist.ty = null; mist.nextAt = 1e9; mist.glow = 40; Wv.lastGive = -1e9;
const gs = S2.handle('w', { t: 'give', to: 'n-water' }, tt + 100); assert.equal(gs[0].msg.t, 'gift'); assert.equal(gs[0].msg.kind, 'needed');   // Metal feeds Water: what Mist asks for
assert.equal(mist.glow, 58); for (let i = 0; i < 3000; i++) S2.tick(.1, tt + 100 + i * .1); assert.equal(mist.glow, CFG.npcRest);
// an empty room: spirits wait (no gifts, no messages about them)
const S3 = new PlazaRoom(6); let msgs = 0; for (let i = 0; i < 100; i++) msgs += S3.tick(.1, i * .1).length; assert.equal(msgs, 0);

// ── chat: one line to everyone, cleaned, slowed
const C = new PlazaRoom(8, { npcs: false }); C.join('a', { stem: '甲', name: 'Mina' }, 0); C.join('b', { stem: '丙' }, 0);
const said = C.handle('a', { t: 'say', text: '  hello   everyone  ' }, 1); assert.equal(said[0].to, '*'); assert.deepEqual(said[0].msg, { t: 'say', id: 'a', text: 'hello everyone' });
assert.equal(C.handle('a', { t: 'say', text: 'again' }, 2)[0].msg.why, 'hush');
assert.equal(C.handle('a', { t: 'say', text: 'later' }, 1 + CFG.chatEvery)[0].msg.text, 'later');
assert.deepEqual(C.handle('b', { t: 'say', text: '   ' }, 9), []);
assert.deepEqual(C.handle('b', { t: 'say', text: 'https://evil.example/x' }, 20), []);   // nothing left but the mask: not sent
assert.equal([...cleanChat('가'.repeat(200))].length, CFG.chatMax);
assert.equal(cleanChat('text me 010 1234 5678'), 'text me ···'); assert.equal(cleanChat('mail a.b@c.com'), 'mail ···'); assert.equal(cleanChat('ig @mina.k'), 'ig ···');
assert.equal(cleanChat('year 2026, 12 Dec'), 'year 2026, 12 Dec'); assert.equal(cleanChat('<b>hi</b>'), 'bhi/b');
assert.ok(!/씨발/.test(cleanChat('아 씨발 뭐야')));
console.log('plaza-lib: all passed');
