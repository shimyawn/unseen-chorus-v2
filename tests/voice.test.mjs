// Run: node tests/voice.test.mjs
// Version B: when a sentence starts and ends, and what several written versions of it add up to.
import assert from 'node:assert/strict';
import { SpeechGate, readTexts, VOICE } from '../js/voice.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
const sec = s => Math.round(s / VOICE.blockSec);
const run = (g, level, s) => { const out = []; for (let i = 0; i < sec(s); i++){ const e = g.feed(level); if (e) out.push(e); } return out; };
console.log('voice.js');

test('a sentence in a quiet room starts and ends', () => {
  const g = new SpeechGate(); run(g, .003, 2);
  assert.deepEqual(run(g, .1, 2), ['start']); assert.deepEqual(run(g, .003, 1), ['end']);
});
test('a cough is dropped', () => {
  const g = new SpeechGate(); run(g, .003, 2);
  assert.deepEqual(run(g, .1, .2).concat(run(g, .003, 1)), ['start', 'drop']);
});
test('a short pause between words does not end it', () => {
  const g = new SpeechGate(); run(g, .003, 2); run(g, .1, 1);
  assert.deepEqual(run(g, .003, .4), []); assert.deepEqual(run(g, .1, 1), []); assert.deepEqual(run(g, .003, 1), ['end']);
});
test('someone who never stops still gets cut into sentences', () => {
  const g = new SpeechGate(); run(g, .003, 2);
  assert.ok(run(g, .1, VOICE.maxSec + .5).includes('end'));
});
test('a noisy room raises the bar, and steady noise is never speech', () => {
  const g = new SpeechGate(); assert.deepEqual(run(g, .03, 8).filter(e => e === 'end').length, 0);
  const h = new SpeechGate(); const q = new SpeechGate();
  for (let i = 0; i < sec(30); i++){ h.feed(.008); q.feed(.002); }
  assert.ok(h.threshold > q.threshold, `${h.threshold} > ${q.threshold}`);
});
test('whichever written version holds a date wins', () => {
  const now = new Date(Date.UTC(2026, 10, 5));
  assert.equal(readTexts(['Yat gau gau, sam yut.', '一九九五年三月十二號'], { now }).dates[0].stem, '壬');
  assert.equal(readTexts(['March 12, 1995', 'random'], { now }).dates.length, 1);
  assert.deepEqual(readTexts(['Thank you.', '谢谢'], { now }).dates, []);
  assert.deepEqual(readTexts(['Three', '三月十二號'], { now }).part, { m: 3, d: 12 });
});
console.log(`\n${passed} passed`);
