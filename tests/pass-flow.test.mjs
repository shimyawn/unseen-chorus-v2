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
// 2 Dec: the new way through — signal → bloom → bless (until the voice is done) → count → click → photo → card → walk
run(7, [A, B]); assert.ok(['bloom', 'bless'].includes(f.state), 'on to the bloom without name or keypad: ' + f.state);
run(6, [A, B]); assert.equal(f.state, 'bless', 'the blessing waits for the voice'); f.blessDone = true;
run(1, [A, B]); assert.equal(f.state, 'count'); run(8, [A, B]); assert.ok(['photo', 'card'].includes(f.state), 'after the click the photo, then the end — no second reveal: ' + f.state);
run(12, [A, B]); assert.ok(['card', 'walk'].includes(f.state), f.state);
assert.equal(f.pass(now, { id: 9, x: 500 }, P.chart, 'late'), null, 'no pass is taken in the middle of a reading');
// the space bar still works, and clears pass mode
const g2 = new CameraFlow({ ...NEW_STEPS, frameW: 1080 }); g2.update(.05, 1, [A]); assert.equal(g2.start(1, [A], { choose: true }), true); assert.equal(g2.state, 'choose'); assert.ok(g2.pass(1, A, P.chart, 'p')); assert.equal(g2.state, 'reading');
// standing still: a short signal, and a second still friend may join; the blessing has a ceiling even with no voice
const h = new CameraFlow({ ...NEW_STEPS, frameW: 1080 }); now = 0; const runh = (sec, c) => { for (let i = 0; i < sec * 20; i++){ now += .05; h.update(.05, now, c); } h.drain(); };
runh(1, [A, B]); const s1 = h.pass(now, A, null, '', '乙', true); assert.ok(s1 && s1.still && s1.stem === '乙' && !s1.chart); runh(1, [A, B]);
assert.ok(h.pass(now, B, null, '', '壬', true), 'a friend standing still joins during the signal (the signal starts again for the two)'); runh(3.5, [A, B]); assert.equal(h.state, 'bloom');
runh(5, [A, B]); assert.equal(h.state, 'bless'); runh(h.C.blessMax + 1, [A, B]); assert.equal(h.state, 'count', 'the blessing ends by itself if the voice never answers');
console.log('pass-flow: ok');
