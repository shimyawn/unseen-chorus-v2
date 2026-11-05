// Run: node tests/keypad.test.mjs
// Version B: a birthday pressed on a keypad in the gallery.
import assert from 'node:assert/strict';
import { BirthPad, padAction } from '../js/keypad.js';
import { dayStem, revealNow, goingNow, clickReady, forgetNow } from '../js/birthday.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
const today = new Date(Date.UTC(2026, 10, 5));
const pad = () => new BirthPad({ now: () => today });
const type = (p, s) => { let last = null; for (const c of s) last = p.press(+c); return last; };
console.log('keypad.js');

test('eight digits make a date and its stem, and leave nothing behind', () => {
  const p = pad(), r = type(p, '19950312');
  assert.equal(r.date.stem, dayStem(1995, 3, 12)); assert.equal(p.digits, ''); assert.equal(p.active, false);
});
test('a month or day that can only be one digit gets its zero', () => {
  const p = pad(); type(p, '19953'); assert.equal(p.digits, '199503');
  const r = type(p, '5'); assert.equal(p.digits, '19950305'.slice(0, 0)); assert.equal(r.date.d, 5); assert.equal(r.date.m, 3);
});
test('a key that can\'t be right is refused at once', () => {
  const p = pad();
  type(p, '1'); const r = p.press(8); assert.equal(r.ok, false, 'nothing before 1900'); assert.ok(r.why); assert.equal(p.digits, '1');
  const q = pad(); type(q, '2'); assert.equal(q.press(1).ok, false); assert.equal(q.digits, '2');
  const y = pad(); type(y, '202'); assert.equal(y.press(7).ok, false, 'a year to come'); assert.equal(y.press(6).ok, true);
  const m = pad(); type(m, '19951'); assert.equal(m.press(3).ok, false, 'month 13'); assert.equal(m.digits, '19951');
  const z = pad(); type(z, '19950'); assert.equal(z.press(0).ok, false, 'month 00');
  const d = pad(); type(d, '1995033'); assert.equal(d.press(2).ok, false, 'day 32'); assert.equal(d.press(1).date.d, 31);
  const e = pad(); type(e, '1995030'); assert.equal(e.press(0).ok, false, 'day 00');
});
test('a day that doesn\'t exist asks for the day again, and keeps the rest', () => {
  const p = pad(), r = type(p, '19950230');
  assert.equal(r.ok, false); assert.equal(r.wrongDate, true); assert.equal(p.digits, '199502');
  assert.equal(type(p, '28').date.d, 28);
  const f = pad(); assert.equal(type(f, '20261231').wrongDate, true, 'later this year');
});
test('short years are understood: the first key is never refused', () => {
  for (const d of [3, 4, 5, 6, 7, 8, 9]){ const p = pad(); assert.equal(p.press(d).ok, true); assert.equal(p.digits, '19' + d); }
  const a = pad(); assert.equal(type(a, '950312').date.y, 1995);
  const b = pad(); assert.equal(type(b, '030312').date.y, 2003);
  const c = pad(); assert.equal(type(c, '19950312').date.y, 1995);
  const d = pad(); assert.equal(type(d, '20010312').date.y, 2001);
});
test('a refused key says why', () => {
  const m = pad(); type(m, '19951'); assert.match(m.press(5).why, /month/);
  const d = pad(); type(d, '1995033'); assert.match(d.press(9).why, /day/);
  const y = pad(); type(y, '202'); assert.match(y.press(9).why, /year/);
});
test('back and clear', () => {
  const p = pad(); type(p, '1995'); p.back(); assert.equal(p.digits, '199');
  p.toggleLunar(); p.clear(); assert.equal(p.digits, ''); assert.equal(p.lunar, false);
  p.back(); assert.equal(p.digits, '');
});
test('the lunar key moves the date to the solar day', () => {
  const p = pad(); p.toggleLunar();
  const { date } = type(p, '19950815');
  assert.deepEqual([date.y, date.m, date.d, date.lunar], [1995, 9, 9, true]); assert.equal(p.lunar, false);
});
test('slots show what has been pressed', () => {
  const p = pad(); type(p, '199');
  assert.deepEqual(p.slots(), ['1', '9', '9', '', '', '', '', '']);
});
test('any device that types digits works, with Num Lock on or off', () => {
  assert.deepEqual(padAction({ code: 'Digit7' }), { kind: 'digit', digit: 7 });
  assert.deepEqual(padAction({ code: 'Numpad0' }), { kind: 'digit', digit: 0 });
  assert.equal(padAction({ code: 'Backspace' }).kind, 'back');
  assert.equal(padAction({ code: 'Escape' }).kind, 'clear');
  assert.equal(padAction({ code: 'KeyL' }).kind, 'lunar');
  assert.equal(padAction({ code: 'Digit1', altKey: true }), null, 'operator keys');
  assert.equal(padAction({ code: 'Digit1', repeat: true }), null, 'a held key');
  assert.equal(padAction({ code: 'KeyD' }), null);
});

const C = { readSec: 1.6, listenSec: 6, holdSec: 30 };
const base = { birth: false, pinned: false, seenFor: 3, hasReading: true, smiled: false, voiceReady: true, busy: false };
test('whoever isn\'t being asked waits, and the next person gets their own time', () => {
  assert.equal(revealNow({ ...base, seenFor: 20, waited: 0 }, C), false, 'someone else\'s turn');
  assert.equal(revealNow({ ...base, seenFor: 20, waited: 6.1 }, C), true);
  assert.equal(revealNow({ ...base, seenFor: 20, waited: 7, busy: true }, C), false, 'pressing keys');
  assert.equal(revealNow({ ...base, seenFor: 20, waited: 31, busy: true }, C), true, 'but not for ever');
  assert.equal(revealNow({ ...base, seenFor: 1, waited: 7 }, C), false, 'the colours still need reading');
});
test('walking away after the click: the goodbye comes first', () => {
  assert.equal(goingNow({ present: true, shot: true, sent: false }), false, 'still here');
  assert.equal(goingNow({ present: false, shot: true, sent: false }), true, 'out of sight, not yet entered');
  assert.equal(goingNow({ present: false, shot: false, sent: false }), false, 'no click, nothing to enter');
  assert.equal(goingNow({ present: false, shot: true, sent: true }), false, 'already in the world');
});
test('two people, one click: the shutter waits for whoever is still being decided', () => {
  assert.equal(clickReady([{ here: true, deciding: false }, { here: true, deciding: true }]), false);
  assert.equal(clickReady([{ here: true, deciding: false }, { here: true, deciding: false }]), true);
  assert.equal(clickReady([{ here: true, deciding: false }, { here: false, deciding: true }]), true, 'someone who left holds nobody up');
});
test('nobody stays stuck as already entered', () => {
  assert.equal(forgetNow({ sent: false, present: false }), false, 'not entered: tracking decides');
  assert.equal(forgetNow({ sent: true, present: false, sentFor: 0 }), true, 'lost for a moment after entering: dropped, so they can be found as new');
  assert.equal(forgetNow({ sent: true, present: true, sentFor: 3 }), false, 'entered and still standing: the screen rests a while');
  assert.equal(forgetNow({ sent: true, present: true, sentFor: 15 }), true, 'but not for ever');
});
console.log(`\n${passed} passed`);
