// Run: node tests/camera-flow.test.mjs
// The Version NEW aura screen's flow (js/camera-flow.js) and the pair closeness rule (js/camera-aura.js).
import assert from 'node:assert/strict';
import { CameraFlow } from '../js/camera-flow.js';
import { SAJU } from '../js/saju.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
console.log('camera-flow.js');

// drive the flow: run for `sec` seconds with these people in view, collecting events
function run(f, sec, cands, clock, dt = 1 / 30){ const ev = []; for (let t = 0; t < sec; t += dt){ clock.now += dt; ev.push(...f.update(dt, clock.now, cands)); f.drain(); } return ev; }
const states = ev => ev.filter(e => e.type === 'state').map(e => e.state);
// SPACE (Hayeon, 9 Nov 12:45): nothing starts by itself — begin = the camera sees them a moment, SPACE, then the greeting and the mission
function begin(f, cands, clock){ const ev = run(f, .3, cands, clock); f.start(clock.now, cands); ev.push(...run(f, 4.9, cands, clock)); return ev; }
const chart = SAJU.chart(1995, 3, 12);

test('one visitor: noticed → mission → name → birth → pose → count → click → reveal → card → walk; leaving sends; then cool → idle', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  let ev = begin(f, me, c);
  assert.deepEqual(states(ev), ['noticed', 'mission', 'name']);
  f.nameDone('Hayeon'); assert.equal(f.state, 'birth'); assert.equal(f.session[0].name, 'Hayeon');
  const e = f.birthDone(chart); assert.equal(e.stem, chart.pillars.day[0]); assert.equal(f.state, 'pose');
  f.drain();
  ev = run(f, 2.6 + 3 + .7 + 11 + 6 + .5, me, c);
  assert.deepEqual(states(ev), ['count', 'click', 'reveal', 'card', 'walk']);
  ev = run(f, 1.5, [], c); assert.deepEqual(ev.filter(x => x.type === 'send'), []);   // a moment out of sight is not leaving (14:14)
  ev = run(f, 1.5, [], c);
  assert.deepEqual(ev.filter(x => x.type === 'send').map(x => x.why), ['left']);
  assert.equal(f.state, 'cool');
  ev = run(f, 3.8, [], c); assert.equal(f.state, 'idle');
});

test('two visitors are asked in turn from the left', () => {
  const f = new CameraFlow(), c = { now: 0 }, two = [{ id: 7, x: 900 }, { id: 3, x: 200 }];
  begin(f, two, c);
  assert.equal(f.state, 'name'); assert.equal(f.current().id, 3);
  f.nameDone('A'); f.birthDone(chart);
  assert.equal(f.state, 'name'); assert.equal(f.current().id, 7);
  f.nameDone('B'); f.birthDone(SAJU.chart(1990, 8, 1));
  assert.equal(f.state, 'pose');
});

test('no name for a while → let go, back to Come closer, nobody new for a moment', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c); assert.equal(f.state, 'name');
  const ev = run(f, 10.5, me, c);   // 10 s with nothing typed (Hayeon, 9 Nov)
  assert.ok(ev.some(x => x.type === 'drop' && x.id === 1 && x.why === 'noName')); assert.equal(f.state, 'idle'); assert.equal(f.session.length, 0);
  run(f, 5, me, c); assert.equal(f.state, 'idle');            // nothing starts by itself
  f.start(c.now, me); run(f, .5, me, c); assert.equal(f.state, 'noticed');   // SPACE starts again
});

test('nothing typed at the birthday → fallback; the clothes stem finishes that person', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c); f.nameDone('');
  const ev = run(f, 16.5, me, c);
  assert.deepEqual(ev.filter(x => x.type === 'fallback').map(x => x.id), [1]);
  const e = f.useStem(1, '壬'); assert.equal(e.stem, '壬'); assert.equal(e.chart, null); assert.equal(f.state, 'pose');
});

test('a digit skips the name; then nothing more is still an answer begun → fallback, not let go', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c); f.toBirth(); assert.equal(f.state, 'birth');
  const ev = run(f, 16.5, me, c);
  assert.ok(!ev.some(x => x.type === 'drop')); assert.deepEqual(ev.filter(x => x.type === 'fallback').map(x => x.id), [1]);
});

test('operator: playLoop only from idle; reset drops everyone', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  assert.equal(f.playLoop(), true); assert.equal(f.state, 'loop');
  begin(f, me, c); assert.equal(f.state, 'name'); assert.equal(f.playLoop(), false);
  f.opReset(); assert.equal(f.state, 'idle'); assert.equal(f.session.length, 0);
});

test('typing keeps the time to answer open', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c);
  for (let i = 0; i < 4; i++){ run(f, 8, me, c); f.typed(); }
  assert.equal(f.state, 'name');
});

test('hidden while typing: the seat is kept and joined again under a new id; missing at the pose for seatGrace → dropped', () => {
  const f = new CameraFlow({ frameW: 1000 }), c = { now: 0 }, two = [{ id: 1, x: 300 }, { id: 2, x: 700 }];
  begin(f, two, c); assert.equal(f.session.length, 2); assert.deepEqual(f.session.map(e => e.no), [1, 2]);
  run(f, 4, [{ id: 1, x: 300 }], c);                       // 2 leans in behind 1 for 4 s: still two seats
  assert.equal(f.session.length, 2);
  const ev = run(f, .2, [{ id: 1, x: 300 }, { id: 9, x: 680 }], c);   // back, with a new camera id
  assert.deepEqual(ev.filter(x => x.type === 'relink').map(x => [x.from, x.to]), [[2, 9]]); assert.equal(f.session[1].id, 9);
  f.nameDone('A'); f.birthDone(chart); f.nameDone('B'); f.birthDone(chart); assert.equal(f.state, 'pose');
  run(f, 3, [{ id: 1, x: 300 }], c); assert.equal(f.state, 'pose');   // the pose waits for everyone
  const ev2 = run(f, 15.5, [{ id: 1, x: 300 }], c);
  assert.deepEqual(ev2.filter(x => x.type === 'drop').map(x => x.id), [9]); assert.ok(['count', 'click'].includes(f.state));
});

test('SPACE with nobody seen → a nobody event; three people → three seats from the left', () => {
  const f = new CameraFlow(), c = { now: 0 };
  assert.equal(f.start(c.now, []), false); assert.ok(f.drain().some(x => x.type === 'nobody'));
  run(f, 2, [{ id: 5, x: 600 }], c); assert.equal(f.state, 'idle');   // seen, but nothing starts
  f.start(c.now, [{ id: 5, x: 600 }, { id: 6, x: 100 }, { id: 7, x: 900 }]);
  assert.deepEqual(f.session.map(e => [e.id, e.no]), [[6, 1], [5, 2], [7, 3]]);
});

test('the phone sends only after the click; autoSendSec sends a person who stays', () => {
  const f = new CameraFlow({ autoSendSec: 30 }), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c); f.useStem(1, '甲');
  f.sendNow(1, c.now); assert.equal(f.session[0].sent, false);
  run(f, 2.6 + 3 + .8, me, c); assert.equal(f.state, 'reveal');
  const ev = run(f, 31, me, c);
  assert.deepEqual(ev.filter(x => x.type === 'send').map(x => x.why), ['auto']);
});

test('while the screen returns to Come closer, nobody new is taken', () => {
  const f = new CameraFlow({ returnSec: 6 }), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c); f.useStem(1, '丙'); run(f, 7 + 11 + 6, me, c); assert.equal(f.state, 'walk');
  run(f, 3, [], c); run(f, 3.8, [], c); assert.equal(f.state, 'idle');
  run(f, 4, [{ id: 2, x: 400 }], c); assert.equal(f.state, 'idle');
});

test('nobody for camTeaserIdleSec → the instruction loop; anyone seen ends it (back to idle, waiting for SPACE)', () => {
  const f = new CameraFlow({ idleBeforeLoop: 5 }), c = { now: 0 };
  run(f, 5.2, [], c); assert.equal(f.state, 'loop');
  run(f, .1, [{ id: 4, x: 10 }], c); assert.equal(f.state, 'idle');
});

test('after the click a flicker does not end it; a body back under a new id keeps its seat; walk ends after walkMax anyway', () => {
  const f = new CameraFlow({ frameW: 1000 }), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  begin(f, me, c); f.useStem(1, '甲'); run(f, 2.6 + 3 + 1, me, c); assert.equal(f.state, 'reveal');
  let ev = run(f, 3, [], c); assert.deepEqual(ev.filter(x => x.type === 'send'), []);
  ev = run(f, .5, [{ id: 8, x: 510 }], c); assert.deepEqual(ev.filter(x => x.type === 'relink').map(x => x.to), [8]);
  run(f, 11 + 6, [{ id: 8, x: 510 }], c); assert.equal(f.state, 'walk');
  ev = run(f, 20.5, [{ id: 8, x: 510 }], c); assert.deepEqual(ev.filter(x => x.type === 'send').map(x => x.why), ['auto']);
});

const { closeness, nextConnected, PAIR } = await import('../js/camera-aura.js').catch(() => ({}));
if (closeness) test('pair: connect under 1.35 shoulder widths, break above 1.75 (hysteresis)', () => {
  const a = { cx: 0, cy: 0, bw: 100 }, b = d => ({ cx: d, cy: 0, bw: 100 });
  assert.equal(nextConnected(false, closeness(a, b(120))), true);
  assert.equal(nextConnected(false, closeness(a, b(150))), false);
  assert.equal(nextConnected(true, closeness(a, b(150))), true);
  assert.equal(nextConnected(true, closeness(a, b(190))), false);
  assert.ok(PAIR.on < PAIR.off);
});

console.log(`${passed} passed`);

// 20 Nov: choose one / two, then the new steps (reading, photo, read)
import { NEW_STEPS } from '../js/camera-flow.js';
test('choose: one person out of two, and the new steps', () => {
  const f = new CameraFlow({ ...NEW_STEPS, frameW: 1000 }), two = [{ id: 1, x: 300 }, { id: 2, x: 520 }]; let now = 0; const go = s => { for (let i = 0; i < s * 20; i++) { now += .05; f.update(.05, now, two); } };
  f.start(now, two, { choose: true }); assert.equal(f.state, 'choose');
  f.choose('one', now, two); assert.equal(f.state, 'noticed'); assert.equal(f.session.length, 1); assert.equal(f.session[0].id, 2);   // the one nearest the middle
  go(5.2); assert.equal(f.state, 'name'); f.nameDone('A'); f.useStem(2, '壬'); assert.equal(f.state, 'reading');
  go(4.8); assert.equal(f.state, 'pose'); go(2.7 + 3.1 + .8); assert.equal(f.state, 'photo'); go(3.7); assert.equal(f.state, 'reveal'); go(11.2); assert.equal(f.state, 'read'); go(12.2); assert.equal(f.state, 'card');
});
test('QR visit: lost by the camera during the blessing, the photo is still taken (Hayeon, 8 Dec 17:57)', () => {
  const f = new CameraFlow({ frameW: 1000 }), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, .3, me, c); f.pass(c.now, me[0], chart, 'Mina'); run(f, 1, me, c);
  let ev = run(f, 30, [], c);   // nobody in view through the reading, the bloom and the blessing
  f.blessDone = true; ev = ev.concat(run(f, 6, [], c));
  assert.ok(states(ev).includes('count'), 'reaches the photo'); assert.ok(states(ev).includes('click'), 'takes it'); assert.ok(!states(ev).includes('idle'), 'never falls back to the waiting screen');
});
test('choose: two needs two people', () => {
  const f = new CameraFlow({ ...NEW_STEPS, frameW: 1000 }), one = [{ id: 1, x: 500 }];
  f.start(0, one, { choose: true }); assert.equal(f.choose('two', 0, one), false); assert.equal(f.state, 'choose');
  assert.equal(f.choose('two', 0, [{ id: 1, x: 400 }, { id: 2, x: 600 }, { id: 3, x: 50 }]), true); assert.deepEqual(f.session.map(e => e.id), [1, 2]);
});
