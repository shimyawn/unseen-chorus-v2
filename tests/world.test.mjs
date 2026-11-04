// Run: node tests/world.test.mjs
// Version B: the chorus timeline, every relation act played to its end, the welcome ring. No browser: a stand-in city.
import assert from 'node:assert/strict';
import { chorusState, chorusLength, CHORUS_TIME, SONG } from '../js/world-chorus.js';
import { createSocial, relationAct, isFree, SOCIAL, MARK_OF, pairMayMeet } from '../js/world-social.js';
import { relation, STEM_ORDER, SIGNATURES } from '../js/elements.js';
import { artFor, ART_IDS } from '../js/relation-art.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
console.log('world-chorus.js / world-social.js');

test('the chorus builds, peaks and resolves in order, with night only while it sings', () => {
  const ph = []; let last = null;
  for (let t = 0; t < chorusLength() + 1; t += .25){ const s = chorusState(t); if (s.phase !== last) ph.push(last = s.phase); }
  assert.deepEqual(ph, ['hush', 'entries', 'tutti', 'release', 'done']);
  assert.equal(chorusState(0).night, 0); assert.equal(chorusState(CHORUS_TIME.hush + 1).night, 1); assert.equal(chorusState(chorusLength() + .1).night, 0);
  assert.equal(chorusState(0).mute, 1); assert.equal(chorusState(.9).mute, 0, 'the hush is really quiet');
});
test('the show is short, and its beginning is shorter', () => {
  assert.ok(chorusLength() <= 16, 'length ' + chorusLength()); assert.ok(CHORUS_TIME.hush <= 1.2);
  assert.equal(chorusState(1.1).entered, 1, 'the first sound and singer come at once');
});
test('the song uses every one of the five sounds, in the pentatonic, and ends inside the show', () => {
  const used = new Set(SONG.map(n => n[2])); for (const t of ['flute', 'bell', 'pad', 'bowl', 'pluck']) assert.ok(used.has(t), t);
  for (const [beat, midi] of SONG){ assert.ok([0, 2, 4, 7, 9].includes(midi % 12), 'C pentatonic: ' + midi); assert.ok(beat < 16); }
  const count = t => SONG.filter(n => n[2] === t).length; for (const t of used) assert.ok(count(t) >= 5, t + ' is heard enough: ' + count(t));
});
test('the five elements enter one at a time', () => {
  const at = i => CHORUS_TIME.hush + i * CHORUS_TIME.entryEach + .1;
  for (let i = 0; i < 5; i++) assert.equal(chorusState(at(i)).entered, i + 1);
  assert.equal(chorusState(.5).entered, 0);
});

// a stand-in city
const makeCity = () => {
  const people = [], notes = [], marks = [], blooms = [];
  const env = { people: () => people, W: () => 1600, H: () => 900, PERSON: () => 24, now: () => 0, stems: Object.fromEntries(STEM_ORDER.map(s => [s, { c1: { h: 10, s: 50, l: 60 } }])),
    audio: { sing: (...a) => notes.push(a), note: (...a) => notes.push(a) }, relation, bloom: (...a) => blooms.push(a), glow: () => null, snap: p => { p.snapped = true; }, saved: () => {},
    elementColor: () => ({ h: 1, s: 1, l: 1 }), pitchOf: () => 0, mark: (...a) => marks.push(a), emote: (p, k) => { p.emote = k; }, ensureWave: () => {} };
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
  { const { C, e, a, b } = play('甲', '乙'); assert.equal(e.act, 'kin'); runOut(C.social, 5); assert.equal(b.follow, a, 'the same kind walk on together'); runOut(C.social, 20); assert.equal(b.follow, null); }
});
test('every signature that leaves a mark names a mark that exists', () => {
  for (const s of SIGNATURES) if (MARK_OF[s.fx]) assert.ok(['flower', 'sprout', 'gem', 'puddle', 'ember', 'chips'].includes(MARK_OF[s.fx]));
});
test('residents go and find each other, far apart, and do meet', () => {
  const C = makeCity(), a = C.person(1, '甲', 400, 300), b = C.person(2, '丁', 800, 300); a.arrT = b.arrT = 0;
  let t = 0, met = false;
  for (let i = 0; i < 20 * 30 && !met; i++){
    t += .05; C.social.update(.05, t, true);
    for (const p of [a, b]) if (p.goto){ const dx = p.goto.x - p.x, dy = p.goto.y - p.y, d = Math.hypot(dx, dy) || 1; p.x += dx / d * 60 * .05; p.y += dy / d * 60 * .05; }
    met = !!a.meet;
  }
  assert.ok(met, 'they met'); assert.equal(a.meet, b.meet); assert.equal(a.pending, null); assert.equal(a.goto, null);
  assert.equal(C.social.stats.residents, 1);
  runOut(C.social, 30, t); assert.equal(a.meet, null); assert.ok(a.snapped, 'and go back to the streets');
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
  for (const m of members){ assert.ok(!m.goto, 'first the newcomer looks around alone'); assert.ok(m.target >= .9); }
  runOut(C.social, SOCIAL.ring.comeAt + .1); for (const m of members) assert.ok(m.goto, 'then they come over');
  for (const m of members){ m.x = m.goto.x; m.y = m.goto.y; } runOut(C.social, .2, 2); assert.ok(members.every(m => m.greeted && m.waveT > 0), 'they say hello'); assert.equal(n.emote, 'bang', 'the newcomer notices'); assert.ok(n.waveT > 0, 'and waves back');
  assert.ok(members.some(m => m.hidden === '甲' || m.hidden === '乙'), 'whoever feeds Fire comes first');
  runOut(C.social, 3.5, 2.2); assert.ok(n.singT > 0, 'the newcomer sings'); assert.ok(C.notes.length >= 3);
  runOut(C.social, 12, 6); assert.equal(n.ring, null); for (const m of members){ assert.equal(m.ring, null); assert.equal(m.goto, null); }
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
test('every pair of spirits has its picture, the right way round', () => {
  for (const a of STEM_ORDER) for (const b of STEM_ORDER){ const r = artFor(a, b); assert.ok(ART_IDS.includes(r.id), r.id); }
  assert.equal(ART_IDS.length, 15);
  assert.equal(artFor('乙', '庚').id, '金x木', 'Metal cuts Wood, whoever comes first'); assert.equal(artFor('乙', '庚').from, '庚');
  assert.equal(artFor('甲', '丁').id, '木>火'); assert.equal(artFor('丁', '甲').from, '甲'); assert.equal(artFor('壬', '癸').id, '水=水');
});
console.log(`\n${passed} passed`);
