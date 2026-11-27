// Run: node tests/world-new.test.mjs — Version NEW world: arrivals, queue, stage, lifecycle, teaser, snapshot (no drawing).
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { enterMessage } from '../js/channel.js';
import { createWorld } from '../js/world-new-world.js';

let saved = null; const events = [];
const storage = { save: d => { saved = JSON.parse(JSON.stringify(d)); }, load: () => saved };
const world = createWorld({ SAJU, storage, onEvent: (k, ...a) => events.push([k, a[0] && a[0].id]) });
world.reset({ seed: 7 });
const order = [];
const run = sec => { for (let i = 0; i < sec * 30; i++) { world.step(1 / 30); const S = W().stage; if (S.isNew && S.a && !order.includes(S.a.id)) order.push(S.a.id); } };
const W = () => world.W;

// a grey crowd exists, nobody has an aura yet
assert.ok(W().people.length >= 30 && world.auraHolders().length === 0);
run(5);
// the first visitor: the enter message the camera sends (three pillars, no birthday)
const m1 = enterMessage({ id: 'v1', name: 'Hayeon', code: 'c1', chart: SAJU.chart(1989, 7, 23) });
assert.equal(world.enter(m1), true);
assert.equal(world.enter(m1), false, 'the same id twice is ignored');
run(12);
const v1 = world.byId('v1');
assert.ok(v1 && v1.kind === 'aura', 'a grey person became the visitor');
assert.equal(v1.day, '甲'); assert.equal(v1.code, 'c1');
assert.ok(events.some(e => e[0] === 'arrived' && e[1] === 'v1'));
assert.ok(['act', 'go', 'wait', 'stage'].includes(v1.state), 'the newcomer makes their entrance before the stage (27 Nov): ' + v1.state);
run(8);
assert.ok(events.some(e => e[0] === 'solo' && e[1] === 'v1'), 'the first visitor has a solo moment');
run(15);
// five arrivals within 20 s: first come, first served
const dates = [[1995, 3, 12], [1999, 8, 3], [2001, 5, 20], [1993, 10, 9], [1986, 1, 15]];
dates.forEach((d, i) => { world.enter(enterMessage({ id: 'q' + i, chart: SAJU.chart(...d) })); run(4); });
// Version B arrival (stem only) still works
world.enter({ type: 'arrival', id: 'old1', stem: '丙' });
run(240);
assert.deepEqual(order.filter(id => id.startsWith('q')), ['q0', 'q1', 'q2', 'q3', 'q4'], 'newcomers take the stage in arrival order');
assert.ok(events.filter(e => e[0] === 'meet').length >= 5, 'newcomers meet someone');
assert.equal(W().queue.length, 0, 'the queue drains');
// snapshot and restore keep the aura-holders
world.saveSnapshot(); const n = world.auraHolders().length;
world.reset({ seed: 9 }); assert.equal(world.auraHolders().length, 0);
assert.equal(world.restoreSnapshot(), true); assert.equal(world.auraHolders().length, n);
assert.ok(!JSON.stringify(saved).match(/birthday|19\d\d-\d\d-\d\d/), 'no birthdays in the snapshot');
// the teaser holds arrivals and lets them in after
world.playTeaser(); world.enter(enterMessage({ id: 'held', chart: SAJU.chart(2000, 1, 1) }));
assert.equal(W().pending.length, 1); run(world.CFG.teaserLen + 1); assert.equal(W().pending.length, 0); assert.ok(world.byId('held'));
// who each newcomer met: newest first, at most 5, with which side they were on
const q0 = world.byId('q0'); assert.ok(q0.metList && q0.metList.length >= 1 && q0.metList.length <= 5);
assert.ok(['A', 'B'].includes(q0.metList[0].me) && q0.metList[0].outer && q0.metList[0].stem && q0.metList[0].at);
assert.ok(events.some(e => e[0] === 'waiting'), 'waiting on the arc is reported');
// settings.vnew → CFG
world.applyVnew({ meetSec: 9, lifetimeMin: 10, teaserEveryMin: 2, auraCap: 'x' });
assert.equal(world.CFG.meet, 9); assert.equal(world.CFG.lifetime, 600); assert.equal(world.CFG.teaserGap, 120); assert.equal(world.CFG.auraCap, 60);
// find me and rename by phone code
assert.equal(world.findMe('c1'), true); assert.equal(world.rename('c1', 'Yeon'), true); assert.equal(world.byId('v1').name, 'Yeon');
// lifecycle: over the cap, the oldest walk out
world.CFG.auraCap = 3; run(60);
assert.ok(world.auraHolders().length <= 3 + 1, 'over the cap, the oldest leave');
assert.ok(events.some(e => e[0] === 'left'));
console.log('world-new ok —', events.length, 'events');
