// Run: node tests/keep.test.mjs — the permanent link (js/keep.js): round trip, no birthday in it, outside input checked.
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { keepFrom, encodeKeep, decodeKeep, keepLink, chartFromKeep, metFromKeep } from '../js/keep.js';
import { readingFor, meetLine, fateFor } from '../js/reading.js';
let passed = 0; const test = (n, fn) => { fn(); passed++; console.log('  ok  ' + n); };
console.log('keep.js');
const C = SAJU.chart(1995, 7, 12), chart = { year: C.pillars.year, month: C.pillars.month, day: C.pillars.day, term: C.term, useful: C.useful };
const met = [{ name: '민지', stem: '己', me: 'A', outer: { type: '合', into: 'earth' }, extra: [{ type: '天乙貴人', guard: 'B' }] }, { name: 'Leo', stem: '丙', me: 'B', outer: { type: '生', from: 'B', to: 'A' }, extra: [] }];
const m = { name: 'Hayeon', stem: C.pillars.day[0], chart, met };

test('round trip: name, stems, term, tier, meetings', () => {
  const k = keepFrom(m), back = decodeKeep('#k=' + encodeKeep(k) + '&s=123');
  assert.deepEqual(back, k);
  assert.equal(back.n, 'Hayeon'); assert.equal(back.t, C.term.i); assert.equal(back.m, C.pillars.month[0]);
  const ml = metFromKeep(back).map(meetLine);
  assert.deepEqual(ml, met.map(meetLine));
});
test('no branches, no pillars, no date in the link', () => {
  const k = keepFrom(m), json = JSON.stringify(k);
  for (const b of [C.pillars.year[1], C.pillars.month[1], C.pillars.day[1]]) assert.ok(!json.includes(b), 'branch ' + b);
  assert.ok(!/1995|07|12/.test(json.replace(/"t":\d+/, '')));
  assert.ok(keepLink(k).startsWith('https://'));
});
test('the kept chart reads and draws without branches', () => {
  const kc = chartFromKeep(keepFrom(m)), r = readingFor(kc, { stem: m.stem }), full = readingFor(chart, { stem: m.stem });
  assert.equal(r.title, full.title); assert.deepEqual(r.lines, full.lines.slice(0, 4));
  assert.deepEqual(fateFor(kc, { stem: m.stem }), fateFor(chart, { stem: m.stem }));
});
test('clothes only: stem and name', () => {
  const k = keepFrom({ name: 'Q', stem: '壬', chart: null }); assert.deepEqual(decodeKeep(encodeKeep(k)), { v: 1, s: '壬', n: 'Q' });
  assert.equal(chartFromKeep(k), null);
});
test('outside input is checked', () => {
  assert.equal(decodeKeep(''), null); assert.equal(decodeKeep('#k=!!!'), null);
  assert.equal(decodeKeep(encodeKeep({ v: 1, s: 'X' })), null);
  const bad = decodeKeep(encodeKeep({ v: 1, s: '甲', n: '<img src=x onerror=alert(1)>' + 'a'.repeat(50), m: '乙', y: '丙', f: '丁', r: 9, t: 99, x: [['a', 'Z', 7, 5, 'lava', 9, 1], 'junk'] }));
  assert.ok(!bad.n.includes('<')); assert.ok(bad.n.length <= 24); assert.equal(bad.r, 1); assert.equal(bad.t, undefined);
  assert.deepEqual(bad.x, [['a', '', -1, -1, '', 0, 1]]);
});
console.log(passed + ' passed');
