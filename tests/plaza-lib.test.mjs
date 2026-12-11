// The Auraverse's room rules (cloud/plaza-lib.js): joining, privacy of the look, walking, gifts, groves, limits.
import assert from 'node:assert/strict';
import { PlazaRoom, CFG, cleanLook, cleanName, giftOf, stemEl, STEMS, ELS, GROVES } from '../cloud/plaza-lib.js';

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
const R = new PlazaRoom(7); let t = 0;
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
const R2 = new PlazaRoom(3); let t2 = 0;
R2.join('x', { stem: '丙', has: [0, 1, 0, 0, 0] }, 0);
for (let i = 0; i < 12; i++) { R2.join('g' + i, { stem: '甲' }, 0); const G = R2.people.get('g' + i); G.x = R2.people.get('x').x + 10; G.y = R2.people.get('x').y; }
let blooms = 0;
for (let i = 0; i < 12; i++) { t2 += 1; for (const o of R2.handle('g' + i, { t: 'give', to: 'x' }, t2)) if (o.msg.t === 'bloom') { blooms++; assert.equal(o.msg.id, 'x'); } }
assert.equal(R2.people.get('x').glow, CFG.full); assert.equal(blooms, 1);

// ── groves fill you only up to groveMax, and only where your chart lacks that element (or asks for it)
const R3 = new PlazaRoom(5); R3.join('p', { stem: '甲', has: [1, 0, 0, 0, 0] }, 0); const P = R3.people.get('p');
const pond = GROVES.find(G => G.el === 'water'); P.x = pond.x; P.y = pond.y;
for (let i = 0; i < 600; i++) R3.tick(.1, i * .1);
assert.equal(Math.round(P.glow), CFG.groveMax);
const R4 = new PlazaRoom(5); R4.join('q', { stem: '甲', has: [1, 0, 0, 0, 0] }, 0); const Q = R4.people.get('q');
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
console.log('plaza-lib: all passed');
