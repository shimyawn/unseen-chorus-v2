// Run: node tests/elements.test.mjs
// Checks that every one of the 55 stem pairs resolves to exactly one relation (PLAN §3).
import assert from 'node:assert/strict';
import {
  STEMS, STEM, STEM_ORDER, ELEMENTS, GENERATES, CONTROLS, HAP, SIGNATURES, CHUNG,
  relation, allPairs, stemOf, nextReveal, RELATION_RANK, RELATION_LABEL,
} from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };

console.log('elements.js');

test('ten stems, five elements × yin/yang', () => {
  assert.equal(STEMS.length, 10);
  assert.deepEqual(STEM_ORDER.join(''), '甲乙丙丁戊己庚辛壬癸');
  for (const e of Object.keys(ELEMENTS)){
    const pair = STEMS.filter(s => s.element === e);
    assert.equal(pair.length, 2, e);
    assert.deepEqual(pair.map(s => s.yin), [false, true], `${e}: 陽 then 陰`);
  }
});

test('every stem has full data', () => {
  for (const s of STEMS){
    for (const k of ['ko', 'en', 'tag', 'note', 'element']) assert.ok(s[k], `${s.stem}.${k}`);
    assert.equal(s.reveal.length, 3, `${s.stem} has 3 reveal variants`);
    for (const r of s.reveal){ assert.ok(r.ko && r.en, `${s.stem} reveal ko/en`); }
    assert.equal(s.aura.length, 2);
    for (const k of ['dir', 'speed', 'spread', 'shape', 'origin', 'turb', 'life', 'feedback']) assert.ok(k in s.motion, `${s.stem}.motion.${k}`);
  }
});

test('notes are C pentatonic, 陽 low octave (3), 陰 high (5)', () => {
  const pitch = { 土: 'C', 金: 'D', 木: 'E', 火: 'G', 水: 'A' };
  for (const s of STEMS){
    assert.equal(s.note[0], pitch[s.element], `${s.stem} pitch`);
    assert.equal(ELEMENTS[s.element].pitch, pitch[s.element]);
    assert.equal(s.note.slice(1), s.yin ? '5' : '3', `${s.stem} octave`);
  }
});

test('生 and 剋 cycles are consistent', () => {
  for (const e of Object.keys(ELEMENTS)){
    assert.notEqual(GENERATES[e], CONTROLS[e]);
    // 剋 skips one step of 生
    assert.equal(CONTROLS[e], GENERATES[GENERATES[e]]);
  }
});

test('stemOf maps element + yin to stem', () => {
  assert.equal(stemOf('木', false), '甲');
  assert.equal(stemOf('水', true), '癸');
});

test('reveal variants rotate', () => {
  const a = nextReveal('壬'), b = nextReveal('壬'), c = nextReveal('壬'), d = nextReveal('壬');
  assert.notEqual(a.ko, b.ko); assert.notEqual(b.ko, c.ko); assert.equal(a.ko, d.ko);
});

const pairs = allPairs();

test('55 unordered pairs (10 same + 45 distinct)', () => {
  assert.equal(pairs.length, 55);
  assert.equal(pairs.filter(([a, b]) => a === b).length, 10);
});

test('every pair resolves to exactly one relation, same either way round', () => {
  for (const [a, b] of pairs){
    const r = relation(a, b), q = relation(b, a);
    assert.ok(r.type in RELATION_RANK, `${a}${b} → ${r.type}`);
    assert.equal(r.rank, RELATION_RANK[r.type]);
    assert.equal(q.type, r.type, `${a}${b} symmetric type`);
    assert.equal(q.id, r.id, `${a}${b} symmetric id`);
    assert.equal(q.from, r.type === '合' || r.type === '沖' || r.type === '比和' ? b : r.from, `${a}${b} direction`);
    assert.ok(r.text && r.text.ko && r.text.en, `${a}${b} text`);
  }
});

test('first match wins: count per relation', () => {
  const count = {};
  for (const [a, b] of pairs){ const t = relation(a, b).type; count[t] = (count[t] || 0) + 1; }
  // 合 5 · signature 11 · 沖 2 (甲庚, 丙壬 are taken by signatures) · 生 14 · 剋 8 · 比和 15
  assert.deepEqual(count, { 合: 5, sig: 11, 沖: 2, 生: 14, 剋: 8, 比和: 15 });
});

test('天干合 → 合化 element', () => {
  const expect = { 甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火' };
  for (const [k, into] of Object.entries(expect)){
    const r = relation(k[0], k[1]);
    assert.equal(r.type, '合'); assert.equal(r.into, into);
  }
  assert.equal(relation('丙', '辛').text.ko, '두 사람이 만나 새로운 물이 됩니다');
  assert.equal(HAP.length, 5);
});

test('signatures beat 沖 (壬丙, 庚甲)', () => {
  assert.equal(relation('丙', '壬').id, 'sun-on-sea');
  assert.equal(relation('甲', '庚').id, 'axe-shapes-tree');
  assert.equal(relation('乙', '辛').type, '沖');
  assert.equal(relation('丁', '癸').type, '沖');
  assert.equal(CHUNG.length, 4);
});

test('every signature row is reachable (none shadowed by 合)', () => {
  for (const s of SIGNATURES){
    const r = relation(s.a, s.b);
    assert.equal(r.id, s.id); assert.equal(r.from, s.giver); assert.equal(r.to, s.giver === s.a ? s.b : s.a);
    assert.ok([s.a, s.b].includes(s.giver), `${s.id} giver is one of the pair`);
  }
});

test('生 flows giver → receiver, 剋 controller → controlled', () => {
  const r = relation('辛', '戊');             // 土生金
  assert.equal(r.type, '生'); assert.equal(r.from, '戊'); assert.equal(r.to, '辛');
  assert.equal(r.text.en, 'Earth cradles Metal');
  const k = relation('癸', '丙');             // 水剋火 … but 丙壬 is sig; 丙癸 is 剋
  assert.equal(k.type, '剋'); assert.equal(k.from, '癸'); assert.equal(k.to, '丙');
});

test('比和: same stem merges, yin/yang braids', () => {
  assert.equal(relation('甲', '甲').mode, 'merge');
  assert.equal(relation('甲', '乙').mode, 'braid');
  assert.equal(relation('甲', '乙').text.ko, '같은 숲의 나무입니다');
});

test('every pair has an effect and an on-screen label', () => {
  const FX = new Set(['merge', 'rays', 'fuel', 'forge', 'carve', 'sunsea', 'wash', 'rain', 'lake', 'gem', 'grow', 'spark', 'flow', 'orbit', 'twin', 'braid']);
  for (const [a, b] of pairs){ const r = relation(a, b); assert.ok(FX.has(r.fx), `${a}${b} fx ${r.fx}`); assert.ok(RELATION_LABEL[r.type]); }
  assert.equal(relation('丁', '甲').from, '甲');   // 甲木引丁: the tree feeds the candle
});

test('unknown stem throws', () => {
  assert.throws(() => relation('X', '甲'));
});

// readable table for the log
const table = STEM_ORDER.map(a => a + ' ' + STEM_ORDER.map(b => {
  const t = relation(a, b).type; return t === 'sig' ? '★' : t;
}).map(t => t.padEnd(2, '　')).join(' ')).join('\n');
console.log('\n   ' + STEM_ORDER.map(s => s.padEnd(2, '　')).join(' ') + '\n' + table.replace(/^/gm, '  '));
console.log(`\n${passed} passed`);
