// Version NEW: the three-pillar chart and the meeting logic (js/saju.js).
import assert from 'node:assert/strict';
import { SAJU } from '../js/saju.js';
const p = C => ['year', 'month', 'day'].map(k => C.pillars[k].join('')).join(' ');
// known days and the 立春 / 節 boundaries
assert.equal(SAJU.chart(2000, 1, 1).pillars.day.join(''), '戊午');
assert.equal(p(SAJU.chart(2000, 2, 3)), '己卯 丁丑 ' + SAJU.chart(2000, 2, 3).pillars.day.join(''));   // before 立春: still 己卯 year
assert.equal(SAJU.chart(2000, 2, 5).pillars.year.join(''), '庚辰');
assert.equal(p(SAJU.chart(1989, 7, 23)), '己巳 辛未 甲申');
assert.equal(p(SAJU.chart(1995, 3, 12)), '乙亥 己卯 壬寅');
assert.equal(p(SAJU.chart(1999, 8, 3)), '己卯 辛未 丁亥');
assert.equal(SAJU.chart(1989, 7, 23).term.hz, '大暑');
assert.equal(SAJU.chart(1989, 7, 23).useful, '癸');
assert.equal(SAJU.chart(1995, 3, 12).useful, '庚');
// every pair resolves
let n = 0; for (const a of SAJU.STEMS) for (const b of SAJU.STEMS) { assert.ok(SAJU.stemRelation(a, b).type); n++; }
for (const a of SAJU.BRANCHES) for (const b of SAJU.BRANCHES) { assert.ok(SAJU.branchRelations(a, b).length); n++; }
assert.equal(n, 244);
// the sample pair
const ev = SAJU.meet(SAJU.chart(1995, 3, 12), SAJU.chart(1999, 8, 3));
assert.equal(ev.outer.type, '合'); assert.equal(ev.outer.into, 'wood'); assert.equal(ev.inner.type, '六合');
assert.ok(ev.extra.some(x => x.type === '天乙貴人' && x.guard === 'B')); assert.ok(ev.extra.some(x => x.type === '天乙貴人' && x.guard === 'A'));
console.log('saju ok');
