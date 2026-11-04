// Run: node tests/world.test.mjs
// Version B: the chorus timeline, every relation act played to its end, the welcome ring. No browser: a stand-in city.
import assert from 'node:assert/strict';
import { chorusState, chorusLength, CHORUS_TIME } from '../js/world-chorus.js';
import { createSocial, relationAct, isFree, SOCIAL, MARK_OF, pairMayMeet } from '../js/world-social.js';
import { relation, STEM_ORDER, SIGNATURES } from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
console.log('world-chorus.js / world-social.js');

test('the chorus builds, peaks and resolves in order, with night only while it sings', () => {
  const ph = []; let last = null;
  for (let t = 0; t < chorusLength() + 1; t += .25){ const s = chorusState(t); if (s.phase !== last) ph.push(last = s.phase); }
  assert.deepEqual(ph, ['hush', 'entries', 'tutti', 'release', 'done']);
  assert.equal(chorusState(0).night, 0); assert.equal(chorusState(CHORUS_TIME.hush + 1).night, 1); assert.equal(chorusState(chorusLength() + .1).night, 0);
  assert.equal(chorusState(0).mute, 1); assert.equal(chorusState(4).mute, 0, 'the hush is really quiet');
});
test('the five elements enter one at a time', () => {
  const at = i => CHORUS_TIME.hush + i * CHORUS_TIME.entryEach + .1;
  for (let i = 0; i < 5; i++) assert.equal(chorusState(at(i)).entered, i + 1);
  assert.equal(chorusState(1).entered, 0);
});

// a stand-in city
const makeCity = () => {
  const people = [], notes = [], marks = [], blooms = [];
  const env = { people: () => people, W: () => 1600, H: () => 900, PERSON: () => 24, now: () => 0, stems: Object.fromEntries(STEM_ORDER.map(s => [s, { c1: { h: 10, s: 50, l: 60 } }])),
    audio: { sing: (...a) => notes.push(a), note: (...a) => notes.push(a) }, relation, bloom: (...a) => blooms.push(a), glow: () => null, snap: p => { p.snapped = true; }, saved: () => {},
    elementColor: () => ({ h: 1, s: 1, l: 1 }), pitchOf: () => 0, mark: (...a) => marks.push(a) };
  const person = (id, stem, x, y, resident = true) => { const p = { id, x, y, big: 1, pause: 0, frame: 0, mix: 1, target: 1, tintT: 0, t: { seed: id }, stage: 'settled' }; if (resident){ p.stem = stem; p.resident = { id: 'r' + id, met: [] }; p.arrT = 0; } else p.hidden = stem; people.push(p); return p; };
  return { env, people, person, notes, marks, blooms, social: createSocial(env) };
};
const runOut = (social, sec, t0 = 0) => { let t = t0; for (let i = 0; i < sec * 20; i++){ t += .05; social.update(.05, t, false); } return t; };

test('every one of the 55 pairs plays to its end and frees both people', () => {
  let n = 0, id = 1;
  for (let i = 0; i < 10; i++) for (let j = i; j < 10; j++){
    const C = makeCity(), a = C.person(id++, STEM_ORDER[i], 100, 100), b = C.person(id++, STEM_ORDER[j], 120, 100);
    C.social.meet(a, b, 0); assert.ok(a.meet && b.meet);
    runOut(C.social, 30);
    assert.equal(a.meet, null); assert.equal(b.meet, null); assert.equal(C.social.active.length, 0, 'no meeting left running');
    assert.ok(C.notes.length >= 2, 'you can hear it'); assert.ok(a.resident.met.includes('r' + b.id));
    assert.equal(a.follow || b.follow || null, null, 'kin walk together, then part');
    n++;
  }
  assert.equal(n, 55);
});
test('each relation does what it says', () => {
  const play = (sa, sb) => { const C = makeCity(), a = C.person(1, sa, 100, 100), b = C.person(2, sb, 120, 100); C.social.meet(a, b, 0); return { C, a, b, e: a.meet }; };
  { const { C, e, a } = play('甲', '己'); assert.equal(e.act, 'union'); runOut(C.social, 3); assert.ok(C.blooms.length, 'a third colour blooms'); assert.ok(a.intoT > 0); }
  { const { C, e } = play('癸', '乙'); assert.equal(e.act, 'bond'); runOut(C.social, 9); assert.deepEqual(C.marks.map(m => m[2]), ['flower'], 'rain leaves a flower'); }
  { const { C, e, a, b } = play('丁', '癸'); assert.equal(e.act, 'spark'); const gap0 = Math.abs(a.x - b.x); runOut(C.social, 1); assert.ok(a.boostT > 0 && b.boostT > 0, 'both hurry off'); assert.ok(Math.abs(a.x - b.x) > gap0, 'they spring apart'); }
  { const { C, e, a, b } = play('戊', '乙'); assert.equal(e.act, 'balance'); runOut(C.social, 3); assert.notEqual(a.y, 100, 'they circle each other'); runOut(C.social, 6); assert.ok(a.snapped && b.snapped, 'and go back to the streets'); }
  { const { C, e, a, b } = play('甲', '乙'); assert.equal(e.act, 'kin'); runOut(C.social, 3); assert.equal(b.follow, a, 'the same kind walk on together'); runOut(C.social, 20); assert.equal(b.follow, null); }
});
test('every signature that leaves a mark names a mark that exists', () => {
  for (const s of SIGNATURES) if (MARK_OF[s.fx]) assert.ok(['flower', 'sprout', 'gem', 'puddle', 'ember', 'chips'].includes(MARK_OF[s.fx]));
});
test('nobody is taken twice, and a pair rests before meeting again', () => {
  const C = makeCity(), a = C.person(1, '甲', 100, 100), b = C.person(2, '丁', 120, 100);
  assert.ok(isFree(a, 0)); C.social.meet(a, b, 0); assert.ok(!isFree(a, 0));
  const log = new Map([['1-2', 10]]); assert.ok(!pairMayMeet(a, b, 20, log)); assert.ok(pairMayMeet(a, b, 10 + SOCIAL.pairCool + 1, log));
});
test('the welcome ring gathers neighbours, sings, and lets them go, even with only grey people around', () => {
  const C = makeCity(), n = C.person(1, '丁', 800, 700); n.big = 2.5;
  for (let i = 0; i < 12; i++) C.person(100 + i, STEM_ORDER[i % 10], 800 + (i - 6) * 25, 650 + i * 8, false);
  const came = C.social.welcome(n, 0);
  assert.equal(came, SOCIAL.ring.max); const members = n.ring.members;
  for (const m of members){ assert.ok(m.goto); assert.ok(m.target >= .9); }
  assert.ok(members.some(m => m.hidden === '甲' || m.hidden === '乙'), 'whoever feeds Fire comes first');
  runOut(C.social, 5); assert.ok(n.singT > 0, 'the newcomer sings'); assert.ok(C.notes.length >= 3);
  runOut(C.social, 10, 5); assert.equal(n.ring, null); for (const m of members){ assert.equal(m.ring, null); assert.equal(m.goto, null); }
  assert.equal(C.social.rings.length, 0);
});
test('the ring is cancelled cleanly when the chorus starts', () => {
  const C = makeCity(), n = C.person(1, '丁', 800, 700); for (let i = 0; i < 8; i++) C.person(100 + i, '甲', 790 + i * 5, 690, false);
  C.social.welcome(n, 0); const a = C.person(2, '甲', 100, 100), b = C.person(3, '乙', 110, 100); C.social.meet(a, b, 0);
  C.social.cancelAll();
  assert.equal(C.social.rings.length, 0); assert.equal(C.social.active.length, 0); assert.equal(n.ring, null); assert.equal(a.meet, null);
  for (const p of C.people) assert.equal(p.goto ?? null, null);
});
test('a relation always maps to an act', () => { for (const a of STEM_ORDER) for (const b of STEM_ORDER) assert.ok(SOCIAL.dur[relationAct(relation(a, b))] > 0); });
console.log(`\n${passed} passed`);
