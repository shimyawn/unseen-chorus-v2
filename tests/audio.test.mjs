// Run: node tests/audio.test.mjs
// Pitch helpers of audio.js: everything stays on the C pentatonic, 陽 low / 陰 high.
import assert from 'node:assert/strict';
import { pentaStep, noteMidi, stemMidi, TIMBRE } from '../js/audio.js';
import { STEMS, ELEMENTS } from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
const PENTA = new Set([0, 2, 4, 7, 9]);

console.log('audio.js');

test('pentaStep walks C D E G A across octaves', () => {
  assert.equal(pentaStep('E3', 2), 'A3');
  assert.equal(pentaStep('A3', 1), 'C4');
  assert.equal(pentaStep('C4', -1), 'A3');
  assert.equal(pentaStep('G5', 5), 'G6');
  assert.throws(() => pentaStep('F3', 1));
});

test('noteMidi', () => {
  assert.equal(noteMidi('C4'), 60); assert.equal(noteMidi('A4'), 69); assert.equal(noteMidi('E3'), 52);
});

test('v0.4 stemMidi: 陽 from C3 (48), 陰 from C5 (72), plus the element degree', () => {
  assert.equal(stemMidi('甲'), 52);   // E3
  assert.equal(stemMidi('乙'), 76);   // E5
  assert.equal(stemMidi('戊'), 48);   // C3
  assert.equal(stemMidi('癸'), 81);   // A5
  assert.equal(stemMidi('丙', 5), 67); // G4, one pentatonic octave up
});

test('every note any spirit can play is on the C pentatonic', () => {
  for (const s of STEMS) for (let st = -2; st <= 10; st++) assert.ok(PENTA.has(stemMidi(s.stem, st) % 12), `${s.stem} step ${st}`);
});

test('one timbre per element', () => {
  assert.deepEqual(Object.keys(TIMBRE).sort(), Object.keys(ELEMENTS).sort());
  assert.equal(new Set(Object.values(TIMBRE)).size, 5);
});

console.log(`\n${passed} passed`);
