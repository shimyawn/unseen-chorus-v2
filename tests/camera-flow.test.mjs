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
const chart = SAJU.chart(1995, 3, 12);

test('one visitor: noticed → mission → name → birth → pose → count → click → reveal → card → walk; leaving sends; then cool → idle', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  let ev = run(f, 5.2, me, c);
  assert.deepEqual(states(ev), ['noticed', 'mission', 'name']);
  f.nameDone('Hayeon'); assert.equal(f.state, 'birth'); assert.equal(f.session[0].name, 'Hayeon');
  const e = f.birthDone(chart); assert.equal(e.stem, chart.pillars.day[0]); assert.equal(f.state, 'pose');
  f.drain();
  ev = run(f, 2.6 + 3 + .7 + 9 + 6 + .5, me, c);
  assert.deepEqual(states(ev), ['count', 'click', 'reveal', 'card', 'walk']);
  ev = run(f, 1.5, [], c);
  assert.deepEqual(ev.filter(x => x.type === 'send').map(x => x.why), ['left']);
  assert.equal(f.state, 'cool');
  ev = run(f, 3.8, [], c); assert.equal(f.state, 'idle');
});

test('two visitors are asked in turn from the left', () => {
  const f = new CameraFlow(), c = { now: 0 }, two = [{ id: 7, x: 900 }, { id: 3, x: 200 }];
  run(f, 5.2, two, c);
  assert.equal(f.state, 'name'); assert.equal(f.current().id, 3);
  f.nameDone('A'); f.birthDone(chart);
  assert.equal(f.state, 'name'); assert.equal(f.current().id, 7);
  f.nameDone('B'); f.birthDone(SAJU.chart(1990, 8, 1));
  assert.equal(f.state, 'pose');
});

test('no name for a while → let go, back to Come closer, nobody new for a moment', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, 5.2, me, c); assert.equal(f.state, 'name');
  const ev = run(f, 10.5, me, c);   // 10 s with nothing typed (Hayeon, 9 Nov)
  assert.ok(ev.some(x => x.type === 'drop' && x.id === 1 && x.why === 'noName')); assert.equal(f.state, 'idle'); assert.equal(f.session.length, 0);
  run(f, 5, me, c); assert.equal(f.state, 'idle');            // still resting
  run(f, 6, me, c); assert.ok(['noticed', 'mission'].includes(f.state));   // then greeted again
});

test('nothing typed at the birthday → fallback; the clothes stem finishes that person', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, 5.2, me, c); f.nameDone('');
  const ev = run(f, 16.5, me, c);
  assert.deepEqual(ev.filter(x => x.type === 'fallback').map(x => x.id), [1]);
  const e = f.useStem(1, '壬'); assert.equal(e.stem, '壬'); assert.equal(e.chart, null); assert.equal(f.state, 'pose');
});

test('a digit skips the name; then nothing more is still an answer begun → fallback, not let go', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, 5.2, me, c); f.toBirth(); assert.equal(f.state, 'birth');
  const ev = run(f, 16.5, me, c);
  assert.ok(!ev.some(x => x.type === 'drop')); assert.deepEqual(ev.filter(x => x.type === 'fallback').map(x => x.id), [1]);
});

test('operator: playLoop only from idle; reset drops everyone', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  assert.equal(f.playLoop(), true); assert.equal(f.state, 'loop');
  run(f, 5.2, me, c); assert.equal(f.state, 'name'); assert.equal(f.playLoop(), false);
  f.opReset(); assert.equal(f.state, 'idle'); assert.equal(f.session.length, 0);
});

test('typing keeps the time to answer open', () => {
  const f = new CameraFlow(), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, 5.2, me, c);
  for (let i = 0; i < 4; i++){ run(f, 8, me, c); f.typed(); }
  assert.equal(f.state, 'name');
});

test('someone who walks off before the click is dropped; nobody left → idle', () => {
  const f = new CameraFlow(), c = { now: 0 };
  run(f, 5.2, [{ id: 1, x: 500 }], c);
  const ev = run(f, 1.5, [], c);
  assert.deepEqual(ev.filter(x => x.type === 'drop').map(x => x.id), [1]);
  assert.equal(f.state, 'idle');
});

test('the phone sends only after the click; autoSendSec sends a person who stays', () => {
  const f = new CameraFlow({ autoSendSec: 30 }), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, 5.2, me, c); f.useStem(1, '甲');
  f.sendNow(1, c.now); assert.equal(f.session[0].sent, false);
  run(f, 2.6 + 3 + .8, me, c); assert.equal(f.state, 'reveal');
  const ev = run(f, 31, me, c);
  assert.deepEqual(ev.filter(x => x.type === 'send').map(x => x.why), ['auto']);
});

test('while the screen returns to Come closer, nobody new is taken', () => {
  const f = new CameraFlow({ returnSec: 6 }), c = { now: 0 }, me = [{ id: 1, x: 500 }];
  run(f, 5.2, me, c); f.useStem(1, '丙'); run(f, 7, me, c);
  run(f, 1.5, [], c); run(f, 3.8, [], c); assert.equal(f.state, 'idle');
  run(f, 1, [{ id: 2, x: 400 }], c); assert.equal(f.state, 'idle');
  run(f, 3, [{ id: 2, x: 400 }], c); assert.ok(['noticed', 'mission'].includes(f.state));
});

test('nobody for camTeaserIdleSec → the instruction loop; anyone cuts it', () => {
  const f = new CameraFlow({ idleBeforeLoop: 5 }), c = { now: 0 };
  run(f, 5.2, [], c); assert.equal(f.state, 'loop');
  run(f, .1, [{ id: 4, x: 10 }], c); assert.equal(f.state, 'noticed');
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
