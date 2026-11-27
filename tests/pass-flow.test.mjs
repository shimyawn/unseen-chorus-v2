// node tests/pass-flow.test.mjs — QR first: a pass seats a person and skips the asking; a second pass makes a pair
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { CameraFlow, NEW_STEPS } from '../js/camera-flow.js';
import { encodePass, decodePass } from '../js/pass.js';
const f = new CameraFlow({ ...NEW_STEPS, frameW: 1080 }), A = { id: 1, x: 300 }, B = { id: 2, x: 700 }; let now = 0;
const run = (sec, cands) => { for (let i = 0; i < sec * 20; i++){ now += .05; f.update(.05, now, cands); } f.drain(); };
run(1, [A]); assert.equal(f.state, 'idle');
const P = decodePass(encodePass(SAJU.chart(1991, 4, 4), 'first frost'));
assert.equal(f.pass(now, null, P.chart, P.name), null, 'nobody to seat');
const e = f.pass(now, A, P.chart, P.name); assert.ok(e && e.stem === '甲' && e.name === 'first frost' && e.done && e.born); assert.equal(f.state, 'reading'); assert.equal(f.session.length, 1);
assert.equal(f.pass(now, A, P.chart, P.name), null, 'the same person is not seated twice');
run(2, [A, B]); const P2 = decodePass(encodePass(SAJU.chart(1990, 1, 6), 'a blue door')); const e2 = f.pass(now, B, P2.chart, P2.name); assert.ok(e2); assert.equal(f.session.length, 2); assert.equal(f.mode, 'two'); assert.deepEqual(f.session.map(x => x.no), [1, 2]);
assert.equal(f.pass(now, { id: 3, x: 900 }, P.chart, 'x'), null, 'two at most');
run(7, [A, B]); assert.ok(['pose', 'count', 'click', 'photo', 'reveal'].includes(f.state), 'on to the pose without name or keypad: ' + f.state);
run(40, [A, B]); assert.ok(['read', 'card', 'walk', 'meet', 'reveal'].includes(f.state), f.state);
assert.equal(f.pass(now, { id: 9, x: 500 }, P.chart, 'late'), null, 'no pass is taken in the middle of a reading');
// the space bar still works, and clears pass mode
const g2 = new CameraFlow({ ...NEW_STEPS, frameW: 1080 }); g2.update(.05, 1, [A]); assert.equal(g2.start(1, [A], { choose: true }), true); assert.equal(g2.state, 'choose'); assert.ok(g2.pass(1, A, P.chart, 'p')); assert.equal(g2.state, 'reading');
console.log('pass-flow: ok');
