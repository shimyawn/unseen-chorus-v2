// node tests/pass.test.mjs — the pass carries a chart there and back, and refuses what is not a pass
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { encodePass, decodePass, cleanPassName } from '../js/pass.js';
let n = 0;
for (let y = 1930; y <= 2020; y += 7) for (let m = 1; m <= 12; m += 3) for (const d of [1, 14, 28]) { const c = SAJU.chart(y, m, d), t = encodePass(c, 'a quiet lamp'), b = decodePass(t); n++;
  assert.ok(t.length < 60 && /^[\x20-\x7e]+$/.test(t), 'short and plain: ' + t); assert.deepEqual(b.chart.pillars, c.pillars); assert.equal(b.chart.term.i, c.term.i); assert.equal(b.chart.strong, c.strong); assert.equal(b.chart.useful, c.useful); assert.equal(b.stem, c.pillars.day[0]); assert.equal(b.name, 'a quiet lamp');
  for (const e of Object.keys(c.balance)) assert.ok(Math.abs(b.chart.balance[e] - c.balance[e]) <= .051); }
assert.equal(decodePass('hello'), null); assert.equal(decodePass('QI1-zzzzzzz-00000000000x-'), null); assert.equal(decodePass('https://example.com'), null);
assert.equal(decodePass(encodePass(SAJU.chart(1991, 4, 4), '하연 <b>')).name, '하연 b'); assert.equal(cleanPassName('x'.repeat(40)).length, 12);
console.log('pass: ok,', n, 'charts');
