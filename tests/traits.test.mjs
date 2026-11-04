// Run: node tests/traits.test.mjs
// Version B: movement → persona → name, colours, lifecycle, voices.
import assert from 'node:assert/strict';
import { NAME_NOUNS, NAME_SETTINGS, newMotion, trackMotion, personaOf, motionSummary, autoName, nameTag, nextDayNumber, colourWord, colourDistance, wearable, readingReason, randomTraits, PERSONA_KEYS } from '../js/traits.js';
import { stageFor, assignStages, dueForStars, pickVoices } from '../js/lifecycle.js';
import { STEM_ORDER } from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
const body = (over = {}) => ({ lsh: { x: .4, y: .4, v: 1 }, rsh: { x: .6, y: .4, v: 1 }, lel: { x: .38, y: .55, v: 1 }, rel: { x: .62, y: .55, v: 1 }, lwr: { x: .38, y: .7, v: 1 }, rwr: { x: .62, y: .7, v: 1 }, ...over });
const run = (frames, up = () => 0, m = newMotion()) => { frames.forEach((k, i) => trackMotion(m, k, .2, 1.5, up(i), 1 / 30)); return m; };

console.log('traits.js / lifecycle.js');

test('standing still is quiet', () => {
  const m = run(Array.from({ length: 150 }, () => body()));
  assert.equal(personaOf(m), 'quiet'); assert.equal(m.energy, 0);
});
test('one hand above the shoulder going side to side is waving', () => {
  const m = run(Array.from({ length: 150 }, (_, i) => body({ rwr: { x: .62 + Math.sin(i / 30 * 2 * Math.PI * 1.5) * .05, y: .25, v: 1 } })));
  assert.ok(m.waves >= 3, 'waves ' + m.waves); assert.equal(personaOf(m), 'waving');
});
test('both hands up for a moment is reaching; hands that flick up for one frame are not', () => {
  const still = Array.from({ length: 90 }, () => body());
  assert.equal(personaOf(run(still, i => i > 20 && i < 60 ? 1 : 0)), 'reaching');
  assert.notEqual(personaOf(run(still, i => i === 30 ? 1 : 0)), 'reaching');
});
test('big movement is dancing, some movement is lively', () => {
  const mv = amp => Array.from({ length: 150 }, (_, i) => body({ lwr: { x: .38 + Math.sin(i / 3) * amp, y: .7, v: 1 }, rwr: { x: .62 + Math.cos(i / 3) * amp, y: .7, v: 1 }, lel: { x: .38 + Math.sin(i / 3) * amp, y: .55, v: 1 }, rel: { x: .62 + Math.cos(i / 3) * amp, y: .55, v: 1 } }));
  assert.equal(personaOf(run(mv(.05))), 'dancing');
  assert.equal(personaOf(run(mv(.02))), 'lively');
});
test('walking past the camera is not dancing', () => {
  const m = run(Array.from({ length: 150 }, (_, i) => { const d = i * .004, b = body(); for (const k in b) b[k] = { ...b[k], x: b[k].x + d }; return b; }));
  assert.equal(personaOf(m), 'quiet'); assert.ok(m.energy < .02);
});
test('a smile only names the persona when nothing bigger happened, but is always carried', () => {
  const m = newMotion(); m.smile = .8; assert.equal(personaOf(m), 'smiling'); assert.equal(motionSummary(m).smile, true);
  m.waves = 5; assert.equal(personaOf(m), 'waving'); assert.equal(motionSummary(m).smile, true);
});
test('lost keypoints do not count as movement', () => {
  const m = run([body(), body({ lwr: { x: .9, y: .9, v: .1 } }), body()]);
  assert.ok(m.energy < .05);
});
test('names need no typing and name the spirit once', () => {
  const red = { h: 355, s: 80, l: 48 }, beige = { h: 36, s: 45, l: 80 };
  assert.equal(autoName('丙', 'waving', { shirt: red }), 'Waving Sun of Summer');
  assert.equal(autoName('丙', 'waving', { shirt: red, lang: 'ko' }), '여름의 손 흔드는 태양');
  assert.equal(autoName('丁', 'waving'), 'Waving Candle', 'before any colour is known');
  assert.equal(nameTag('丁', 'Waving Candle'), '丁火 Waving Candle');
  assert.ok(['Oasis'].includes(NAME_NOUNS['癸'][2][0]));
  const k = Array.from({ length: 40 }, (_, i) => 'k' + i).find(key => autoName('癸', 'quiet', { shirt: beige, key }).includes('Oasis'));
  assert.equal(autoName('癸', 'quiet', { shirt: beige, key: k, lang: 'ko' }), '사막의 고요한 오아시스');
  assert.equal(autoName('丙', 'lively', { shirt: red, key: 'a' }), autoName('丙', 'lively', { shirt: red, key: 'a' }), 'stable');
});
test('every colour the camera can name has a place, and every name fits a tag', () => {
  for (let h = 0; h < 360; h += 7) for (let s = 0; s <= 100; s += 9) for (let l = 2; l <= 98; l += 6) assert.ok(NAME_SETTINGS[colourWord({ h, s, l })], colourWord({ h, s, l }));
  for (const st of STEM_ORDER) for (const p of PERSONA_KEYS) for (const word of Object.keys(NAME_SETTINGS)) for (const n of NAME_NOUNS[st]){
    const name = `${p === 'reaching' ? 'Reaching' : 'x'.repeat(8)} ${n[0]} of ${NAME_SETTINGS[word][0]}`; assert.ok(name.length <= 40, name);
  }
});
test('the day number counts up and starts again tomorrow', () => {
  const box = {}; const st = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
  assert.equal(nextDayNumber(st, new Date('2026-11-04T10:00:00')), 1); assert.equal(nextDayNumber(st, new Date('2026-11-04T11:00:00')), 2);
  assert.equal(nextDayNumber(st, new Date('2026-11-05T10:00:00')), 1);
  const broken = { getItem(){ throw new Error('no'); }, setItem(){ throw new Error('no'); } };
  assert.equal(nextDayNumber(broken), 1);
});
test('colour words read like clothes', () => {
  const cases = [[{ h: 0, s: 0, l: 8 }, 'black'], [{ h: 0, s: 3, l: 96 }, 'white'], [{ h: 210, s: 6, l: 48 }, 'grey'], [{ h: 228, s: 55, l: 22 }, 'navy'], [{ h: 355, s: 80, l: 48 }, 'red'], [{ h: 25, s: 45, l: 28 }, 'brown'], [{ h: 130, s: 50, l: 28 }, 'deep green'], [{ h: 150, s: 45, l: 76 }, 'mint'], [{ h: 345, s: 60, l: 25 }, 'burgundy'], [{ h: 36, s: 45, l: 80 }, 'beige']];
  for (const [c, w] of cases) assert.equal(colourWord(c), w);
});
test('the reveal says where the spirit came from', () => {
  assert.equal(readingReason({ color: { h: 228, s: 55, l: 22 } }), 'Read from your navy clothes');
  assert.equal(readingReason({ accent: true, accentColor: { h: 355, s: 80, l: 48 }, shirt: { h: 0, s: 0, l: 8 }, color: { h: 355, s: 80, l: 48 } }), 'Read from the red in your black clothes');
  assert.equal(readingReason(null), '');
});
test('similar clothes are near, different clothes are far', () => {
  const red = { h: 355, s: 80, l: 48 }, red2 = { h: 5, s: 70, l: 52 }, blue = { h: 215, s: 80, l: 48 }, black = { h: 0, s: 0, l: 8 }, black2 = { h: 200, s: 5, l: 12 };
  assert.ok(colourDistance(red, red2) < .12); assert.ok(colourDistance(red, blue) > .25); assert.ok(colourDistance(black, black2) < .12); assert.ok(colourDistance(black, red) > .25);
  assert.equal(colourDistance(null, red), 1);
});
test('wearable keeps a colour but leaves ink visible', () => {
  assert.deepEqual(wearable({ h: 228.4, s: 99, l: 3 }), { h: 228, s: 86, l: 15 });
});
test('a stand-in visitor has everything a real one has', () => {
  for (const s of STEM_ORDER){ const t = randomTraits(s); assert.ok(t.shirt && t.motion.persona && t.name); assert.ok(t.shirt.h >= 0 && t.shirt.h < 360); }
});
test('newcomers stay large for two minutes, the 21st newest becomes a citizen', () => {
  assert.equal(stageFor(30, 500), 'arrival');          // protected even in a rush
  assert.equal(stageFor(300, 0), 'settled'); assert.equal(stageFor(300, 19), 'settled');
  assert.equal(stageFor(300, 20), 'citizen');
  const list = Array.from({ length: 25 }, (_, i) => ({ id: i, arrT: 1000 - i * 60 }));
  assignStages(list, 1100);
  assert.equal(list[0].stage, 'arrival'); assert.equal(list[1].stage, 'settled'); assert.equal(list[19].stage, 'settled'); assert.equal(list[20].stage, 'citizen');
});
test('only the oldest beyond the limit become stars', () => {
  const list = [{ arrT: 5 }, { arrT: 1 }, { arrT: 9 }, { arrT: 3 }];
  assert.deepEqual(dueForStars(list, 2).map(p => p.arrT), [1, 3]); assert.deepEqual(dueForStars(list, 9), []);
});
test('Version A bug: a new arrival always gets a voice, however many are singing', () => {
  const list = Array.from({ length: 40 }, (_, i) => ({ id: i, mix: 1, stage: 'citizen' })); const newest = { id: 40, mix: 1, stage: 'arrival' }; list.push(newest);
  for (let step = 0; step < 64; step += 16) assert.ok(pickVoices(list, 12, step).includes(newest));
});
test('citizens take turns; the silent stay silent', () => {
  const list = Array.from({ length: 40 }, (_, i) => ({ id: i, mix: 1, stage: 'citizen' })); list.push({ id: 99, mix: 0 });
  const heard = new Set(); for (let step = 0; step < 16 * 40; step += 16) pickVoices(list, 12, step).forEach(p => heard.add(p.id));
  assert.ok(heard.size > 30, 'heard ' + heard.size); assert.ok(!heard.has(99));
});
console.log(`\n${passed} passed`);
