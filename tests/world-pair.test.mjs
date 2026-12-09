// Run: node tests/world-pair.test.mjs — (QA 10 Dec) two visitors who left the camera together (pairId) meet each other on the stage,
// even when the second is still walking in when the first reaches the head of the queue; the pairing survives a snapshot.
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { enterMessage } from '../js/channel.js';
import { createWorld } from '../js/world-new-world.js';
const ev = []; const world = createWorld({ SAJU, storage: { save(){}, load(){ return null; } }, onEvent: (k, a, b) => ev.push([k, a && a.id, b && b.id]) });
world.reset({ seed: 7 }); const run = s => { for (let i = 0; i < s * 30; i++) world.step(1 / 30); };
for (let i = 0; i < 3; i++){ world.enter(enterMessage({ id: 'old' + i, name: 'O' + i, chart: SAJU.chart(1980 + i, 5, 5) })); run(90); }
world.enter(enterMessage({ id: 'pA', name: 'A', chart: SAJU.chart(1991, 2, 2), pairId: 'pair1' })); run(1);
world.enter(enterMessage({ id: 'pB', name: 'B', chart: SAJU.chart(1993, 3, 3), pairId: 'pair1' })); run(240);
const A = world.find('pA'), B = world.find('pB');
assert.ok(A.met.has('pB') && B.met.has('pA'), 'the pair met each other');
assert.ok(ev.some(e => e[0] === 'parted' && ((e[1] === 'pA' && e[2] === 'pB') || (e[1] === 'pB' && e[2] === 'pA'))), 'one parted event for the pair');
assert.equal(world.snapshotData().people.find(p => p.id === 'pA').pairId, 'pair1', 'the snapshot keeps the pairing');
// a lone visitor with a pairId whose mate never comes is not stuck
world.enter(enterMessage({ id: 'pC', name: 'C', chart: SAJU.chart(1995, 4, 4), pairId: 'pair2' })); run(120);
assert.ok(world.find('pC').leftStage > 0, 'a visitor whose mate never arrives still gets their stage');
console.log('world-pair ok');
