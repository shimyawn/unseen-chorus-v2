// Run: node tests/birthday.test.mjs
// Version B: a spoken birthday in English, Mandarin or Cantonese becomes the stem of that day.
import assert from 'node:assert/strict';
import { birthFromParts, dayStem, readBirthday, joinParts, askNext, birthdayLabel, assignSpeakers, turnOf, revealNow, lunarToSolar } from '../js/birthday.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
const now = new Date(Date.UTC(2026, 10, 5));
const ymd = t => { const r = readBirthday(t, { now }); return r.dates.map(b => `${b.y}-${b.m}-${b.d}`).join(' '); };
console.log('birthday.js');

test('the day stem matches days whose pillars are known', () => {
  assert.equal(dayStem(2000, 1, 1), '戊');    // 戊午
  assert.equal(dayStem(1949, 10, 1), '甲');   // 甲子
  assert.equal(dayStem(1949, 10, 11), '甲');  // ten days on: the same stem
  assert.equal(dayStem(1949, 10, 2), '乙');
  // the worked examples in the READMEs of manseryeok (yhj1024) and manseryeok-js (urstory)
  assert.equal(dayStem(1992, 10, 24), '癸');  // 癸酉
  assert.equal(dayStem(1990, 5, 15), '庚');   // 庚辰
});
test('stems step through the ten without a gap across months and leap days', () => {
  const order = '甲乙丙丁戊己庚辛壬癸';
  let at = Date.UTC(1950, 0, 1), prev = null;
  for (let i = 0; i < 30000; i++, at += 864e5){
    const D = new Date(at), s = order.indexOf(dayStem(D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate()));
    assert.ok(s >= 0); if (prev != null) assert.equal(s, (prev + 1) % 10); prev = s;
  }
});

test('English, as a speech model writes it', () => {
  for (const t of ['March 12th, 1995', 'March 12 1995', '12 March 1995', 'the 12th of March, 1995', 'My birthday is March 12, 1995.', '1995 March 12', 'march twelfth nineteen ninety five', 'twelfth of march nineteen ninety five', 'March twelve, ninety five', 'March 12, 95', "nineteen ninety five, march twelve", 'Mar 12 1995', '3/12/1995', '3-12-95', '1995-03-12', 'three twelve ninety five', 'March 12 one nine nine five', 'March twelve nine five'])
    assert.equal(ymd(t), '1995-3-12', t);
});
test('English: the harder years and days', () => {
  assert.equal(ymd('June twenty third two thousand three'), '2003-6-23');
  assert.equal(ymd('June 23rd, two thousand and three'), '2003-6-23');
  assert.equal(ymd('September first twenty oh five'), '2005-9-1');
  assert.equal(ymd('Sept 1 2005'), '2005-9-1');
  assert.equal(ymd('December thirty first twenty twelve'), '2012-12-31');
  assert.equal(ymd('May 5 2001'), '2001-5-5');
  assert.equal(ymd('May fifth two thousand one'), '2001-5-5');
  assert.equal(ymd('25/12/1990'), '1990-12-25');     // the first number can't be a month
  assert.equal(ymd('October 10 oh three'), '2003-10-10');
});
test('Mandarin', () => {
  for (const t of ['1995年3月12日', '一九九五年三月十二日', '我的生日是一九九五年三月十二号', '九五年三月十二号', '95年3月12日', '1995 年 3 月 12 日', '三月十二号一九九五年', '一九九五三月十二号', '１９９５年３月１２日'])
    assert.equal(ymd(t), '1995-3-12', t);
  assert.equal(ymd('二零零三年十二月二十五日'), '2003-12-25');
  assert.equal(ymd('两千零三年六月三十日'), '2003-6-30');
  assert.equal(ymd('二〇一〇年一月一号'), '2010-1-1');
});
test('Cantonese, including how it gets misheard', () => {
  for (const t of ['我嘅生日係一九九五年三月十二號', '九五年三月十二號', '一九九五年三越十二號', '一九九五年三粵十二好', '一九九五年三月十二'])
    assert.equal(ymd(t), '1995-3-12', t);
  assert.equal(ymd('八八年十二月廿三號'), '1988-12-23');
  assert.equal(ymd('二零零一年一月卅一號'), '2001-1-31');
  assert.equal(ymd('兩千零五年五月廿號'), '2005-5-20');
});
test('a lunar birthday is moved to the solar day', () => {
  assert.deepEqual(lunarToSolar(2000, 1, 1), { y: 2000, m: 2, d: 5 });      // Lunar New Year 2000
  assert.deepEqual(lunarToSolar(1995, 8, 15), { y: 1995, m: 9, d: 9 });     // Mid-Autumn 1995
  assert.deepEqual(lunarToSolar(1997, 1, 1), { y: 1997, m: 2, d: 7 });      // the Chinese calendar: Korea's that year was 2/8 (manseryeok README)
  const r = readBirthday('農曆一九九五年八月十五號', { now }).dates[0];
  assert.deepEqual([r.y, r.m, r.d, r.lunar], [1995, 9, 9, true]);
  assert.equal(r.stem, dayStem(1995, 9, 9));
  assert.equal(birthdayLabel(r), 'August 15, 1995 (lunar)');
});
test('two-digit years land in the past', () => {
  assert.equal(ymd('95年1月2日'), '1995-1-2');
  assert.equal(ymd('05年1月2日'), '2005-1-2');
  assert.equal(ymd('March 3 26'), '2026-3-3');
  assert.equal(ymd('March 3 27'), '1927-3-3');
});
test('impossible and future days are refused', () => {
  for (const t of ['February 30 1995', 'February 29 1995', '1995年13月2日', 'June 31 2001', 'March 12 2031', '2031年3月12日', 'March 12 1850']) assert.equal(ymd(t), '', t);
  assert.equal(ymd('February 29 2000'), '2000-2-29');
});
test('ordinary talk is not a birthday', () => {
  assert.equal(ymd('8-8-9-10-10-10-10-10-10-10-10-10-10-10'), '', 'a model writing noise as numbers');
  for (const t of ['', 'Thank you.', 'hello there', 'I am twelve', 'we have 3 of them', 'may I go now', 'second time here', 'the first one', '字幕由Amara.org社区提供', '你好', '多謝晒', '一二三四', 'see you in 2030', 'my number is 555 1234', 'march', 'one two three'])
    assert.equal(ymd(t), '', t);
});
test('two dates in one breath are both found, in the order said', () => {
  assert.equal(ymd('March 12 1995 and June 3 2001'), '1995-3-12 2001-6-3');
  assert.equal(ymd('一九九五年三月十二號,二零零一年六月三號'), '1995-3-12 2001-6-3');
});
test('half a date waits for the rest', () => {
  const a = readBirthday('March 12', { now }); assert.deepEqual(a.part, { m: 3, d: 12 });
  assert.equal(askNext(a.part), 'March 12 — and the year?');
  const b = readBirthday('1995', { now }); assert.deepEqual(b.part, { y: 1995 });
  assert.equal(joinParts(a.part, b.part, { now }).date.stem, dayStem(1995, 3, 12));
  assert.equal(joinParts(b.part, a.part, { now }).date.d, 12);
  assert.deepEqual(readBirthday('三月十二號', { now }).part, { m: 3, d: 12 });
  assert.deepEqual(readBirthday('一九九五年', { now }).part, { y: 1995 });
  assert.equal(joinParts({ m: 2, d: 30 }, { y: 1995 }, { now }).date, undefined);
});

test('a date typed on the phone', () => {
  assert.equal(birthFromParts(1995, 3, 12, { now }).stem, dayStem(1995, 3, 12));
  assert.equal(birthFromParts(1995, 8, 15, { lunar: true, now }).stem, dayStem(1995, 9, 9));
  for (const [y, m, d] of [[1995, 2, 30], [1995, 13, 1], [2031, 1, 1], [1850, 1, 1], [95, 3, 12], [NaN, 1, 1], [1995.5, 1, 1]]) assert.equal(birthFromParts(y, m, d, { now }), null, `${y}-${m}-${d}`);
  assert.equal(birthFromParts(2000, 2, 29, { now }).d, 29);
});

const date = n => ({ n });
test('one person: always them', () => {
  assert.deepEqual(assignSpeakers([date(1)], [{ id: 'a', x: 1, mouth: 0, birthAt: 5 }]), [{ id: 'a', date: date(1) }]);
});
test('two people: the mouth that moved wins, even out of turn', () => {
  const P = [{ id: 'L', x: 1, mouth: .05, birthAt: null }, { id: 'R', x: 2, mouth: .9, birthAt: null }];
  assert.equal(assignSpeakers([date(1)], P)[0].id, 'R');
});
test('two people, no clear mouth: they take turns, left first', () => {
  const P = [{ id: 'R', x: 2, mouth: .1, birthAt: null }, { id: 'L', x: 1, mouth: .1, birthAt: null }];
  assert.equal(assignSpeakers([date(1)], P)[0].id, 'L');
  P[1].birthAt = 3; assert.equal(assignSpeakers([date(1)], P)[0].id, 'R');
  assert.equal(turnOf(P).id, 'R');
});
test('both mouths moving is not clear', () => {
  const P = [{ id: 'L', x: 1, mouth: .8, birthAt: 3 }, { id: 'R', x: 2, mouth: .9, birthAt: null }, ];
  assert.equal(assignSpeakers([date(1)], P)[0].id, 'R');   // R hasn't said theirs
});
test('everyone has one, no clear mouth: a correction goes to the last speaker', () => {
  const P = [{ id: 'L', x: 1, mouth: 0, birthAt: 3 }, { id: 'R', x: 2, mouth: 0, birthAt: 9 }];
  assert.equal(assignSpeakers([date(1)], P)[0].id, 'R');
});
test('two dates go to two people; extra dates are dropped', () => {
  const P = [{ id: 'L', x: 1, mouth: 0, birthAt: null }, { id: 'R', x: 2, mouth: 0, birthAt: null }];
  assert.deepEqual(assignSpeakers([date(1), date(2), date(3)], P).map(r => [r.id, r.date.n]), [['L', 1], ['R', 2]]);
});

const C = { readSec: 1.6, listenSec: 6, holdSec: 10 };
const base = { birth: false, pinned: false, seenFor: 3, hasReading: true, smiled: false, voiceReady: true, busy: false };
test('the spirit waits for a birthday, a smile, or the listening time', () => {
  assert.equal(revealNow(base, C), false);
  assert.equal(revealNow({ ...base, smiled: true }, C), true);
  assert.equal(revealNow({ ...base, birth: true, seenFor: 0, hasReading: false }, C), true);
  assert.equal(revealNow({ ...base, seenFor: 6.1 }, C), true);
  assert.equal(revealNow({ ...base, smiled: true, seenFor: 1 }, C), false);
});
test('it holds a little longer while someone is speaking, but not for ever', () => {
  assert.equal(revealNow({ ...base, seenFor: 7, busy: true }, C), false);
  assert.equal(revealNow({ ...base, seenFor: 10.1, busy: true }, C), true);
});
test('no microphone or model: the old quick reveal', () => {
  assert.equal(revealNow({ ...base, voiceReady: false, seenFor: 1.7 }, C), true);
  assert.equal(revealNow({ ...base, voiceReady: false, seenFor: 1 }, C), false);
  assert.equal(revealNow({ ...base, hasReading: false, seenFor: 20 }, C), false);
});
console.log(`\n${passed} passed`);
