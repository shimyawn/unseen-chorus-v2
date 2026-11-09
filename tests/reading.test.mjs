// Run: node tests/reading.test.mjs
// Version NEW: the phone's reading (js/reading.js) and the avatar's person (js/avatar.js personFrom).
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
import { readingFor, meetLine, seasonTier, stemName } from '../js/reading.js';
import { personFrom } from '../js/avatar.js';

const ch = (y, m, d) => { const C = SAJU.chart(y, m, d); return { year: C.pillars.year, month: C.pillars.month, day: C.pillars.day, term: C.term, useful: C.useful }; };
const C = ch(1989, 7, 23);
const r = readingFor(C);
assert.equal(r.title, '甲木 · a great tree');
assert.ok(r.lines[0].includes('the height of summer') && !r.lines[0].includes('大暑'), 'the season comes first, in plain words (no term names)');
assert.ok(r.lines.join(' ').includes('辛金') && r.lines.join(' ').includes('癸水'), 'both hands: month stem and useful element');
assert.ok(!/\b1989\b|07-23/.test(JSON.stringify(r)), 'no date anywhere');
assert.ok(!/[子丑寅卯辰巳午未申酉戌亥]/.test(r.lines.join('')), 'branches are said as images, never as bare hanja');
for (const s of SAJU.STEMS) assert.match(stemName(s), /^.[木火土金水]$/);
// season tiers: 甲 in spring is in season, 甲 in late summer is not
assert.equal(seasonTier({ day: ['甲', '子'], month: ['己', '卯'] }), 2);
assert.equal(seasonTier({ day: ['丙', '子'], month: ['己', '卯'] }), 1);
assert.equal(seasonTier(C), 0);
assert.equal(seasonTier(null), 1);
// without a birthday
assert.ok(readingFor(null, { stem: '丙' }).lines[0].includes('丙火'));
// every chart reads without error, every day of one year
for (let d = 0; d < 366; d++) { const t = new Date(Date.UTC(2001, 0, 1 + d)); const x = readingFor(ch(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())); assert.equal(x.lines.length, 5); assert.ok(!x.lines.some(l => l.includes('undefined'))); }
// meetings, from my side
assert.equal(meetLine({ name: 'Jun', outer: { type: '合', into: 'wood' }, me: 'A' }), 'You and Jun fused into 木 Wood.');
assert.ok(meetLine({ name: 'Jun', outer: { type: '生', from: 'A', to: 'B' }, me: 'A' }).startsWith('You fed'));
assert.ok(meetLine({ name: 'Jun', outer: { type: '生', from: 'A', to: 'B' }, me: 'B' }).startsWith('Jun fed your light'));
assert.ok(meetLine({ name: 'Jun', outer: { type: '剋', from: 'B', to: 'A' }, me: 'A' }).includes("Jun's colour held yours"));
assert.ok(meetLine({ outer: { type: '比和' }, stem: '丙', me: 'A' }).includes('as one'));
assert.ok(meetLine({ name: 'Jun', outer: { type: '沖' }, extra: [{ type: '天乙貴人', guard: 'B' }], me: 'A' }).endsWith('they watch over you.'));
// the avatar's person
const p = personFrom({ chart: C, seed: 3 });
assert.equal(p.day, '甲'); assert.equal(p.mstem, '辛'); assert.equal(p.guard, '癸'); assert.equal(p.month, '己'); assert.equal(p.tier, 0);
assert.equal(personFrom({ stem: '壬' }).day, '壬');
console.log('reading ok');
