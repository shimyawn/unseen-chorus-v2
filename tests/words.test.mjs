// js/words.js + js/poems.js + js/story.js: every language says something for every stem, season and pair — never "undefined"
import assert from 'node:assert/strict';
import { setLang, WORDS } from '../js/words.js';
import { identityOf, pairPoem } from '../js/poems.js';
import { storyOf } from '../js/story.js';
import { SAJU } from '../js/saju.js';
const S = '甲乙丙丁戊己庚辛壬癸';
const keys = o => Object.keys(o).sort().join();
assert.equal(keys(WORDS.en.UI), keys(WORDS.ko.UI)); assert.equal(keys(WORDS.en.UI), keys(WORDS.zh.UI));
assert.equal(keys(WORDS.en.S), keys(WORDS.ko.S)); assert.equal(keys(WORDS.en.S), keys(WORDS.zh.S));
for (const l of ['en', 'ko', 'zh']) { setLang(l);
  for (const a of S) for (const b of S) { const p = pairPoem(a, b); assert.ok(p.line && !/undefined/.test(p.line), `${l} ${a}${b}`); }
  for (let y = 1950; y < 2012; y += 2) for (const m of [1, 3, 5, 7, 9, 11]) { const C = SAJU.chart(y, m, 9), c = { year: C.pillars.year, month: C.pillars.month, day: C.pillars.day, term: C.term, useful: C.useful, balance: C.balance };
    const id = identityOf(c.day[0], c), st = storyOf(c.day[0], c);
    assert.ok(id.surround && id.guard, `${l} ${y}-${m}`); assert.ok(!/undefined|NaN/.test(JSON.stringify([id, st])), `${l} ${y}-${m}`); }
  for (const a of S) assert.ok(!/undefined/.test(JSON.stringify([identityOf(a, null), storyOf(a, null)]))); }
console.log('words: all three languages complete');
