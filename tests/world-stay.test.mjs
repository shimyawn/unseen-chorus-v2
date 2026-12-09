// Run: node tests/world-stay.test.mjs — (Hayeon, 9 Dec 20:19: "5시간 운영했는데 월드에 아무도 없어") Auravatars stay: none walks out by age,
// only the oldest when over auraCap; a saved world comes back after a restart.
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { enterMessage } from '../js/channel.js';
import { createWorld } from '../js/world-new-world.js';
let saved = null; const storage = { save: d => { saved = JSON.parse(JSON.stringify(d)); }, load: () => saved };
const world = createWorld({ SAJU, storage, onEvent: () => {} });
world.reset({ seed: 3 });
const run = sec => { for (let i = 0; i < sec * 10; i++) world.step(1 / 10); };
for (let i = 0; i < 3; i++){ world.enter(enterMessage({ id: 'v' + i, name: 'V' + i, code: 'c' + i, chart: SAJU.chart(1990 + i, 3, 12) })); run(60); }
assert.equal(world.auraHolders().length, 3);
run(40 * 60);   // forty minutes of an empty room
assert.equal(world.auraHolders().length, 3, 'nobody walked out by age');
world.applyVnew({ lifetimeMin: 25 });   // the old default, still saved in some browsers
assert.equal(world.CFG.lifetime, 0, 'the old 25-minute default is read as "stay"');
const snap = saved; const again = createWorld({ SAJU, storage: { save: () => {}, load: () => snap }, onEvent: () => {} });
assert.ok(again.restoreSnapshot(), 'a restart reopens the saved world'); assert.equal(again.auraHolders().length, 3);
console.log('world-stay ok');
