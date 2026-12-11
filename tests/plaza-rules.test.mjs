// node tests/plaza-rules.test.mjs — the plaza's rules (js/plaza-rules.js) and that the two servers (cloud/record-lib.js, scripts/serve.py) agree with them
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { STEMS, skillOf, healPower, spiritsOf, cleanName, WORDS, newPlazaId, ID_RE } from '../js/plaza-rules.js';
import { giftPower, plazaStep, STEMS as LIB_STEMS } from '../cloud/record-lib.js';

let n = 0; const test = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };
const here = path.dirname(fileURLToPath(import.meta.url));

test('every stem carries its element\'s gift in four languages', () => {
  for (const s of STEMS) for (const lang of ['en', 'ko', 'zh', 'cn']) { const k = skillOf(s, lang); assert.ok(k.word && k.el, s + lang); }
  assert.equal(skillOf('壬', 'ko').word, '쉼'); assert.equal(skillOf('甲', 'en').word, 'growth'); assert.equal(skillOf('丙', 'cn').word, skillOf('丙', 'zh').word);
});

test('the gift\'s power follows the two stems\' relation', () => {
  assert.deepEqual([healPower('甲', '己').power, healPower('甲', '己').kind], [3, 'fuse']);      // 天干合
  assert.deepEqual([healPower('壬', '甲').power, healPower('壬', '甲').kind], [3, 'feed']);      // water feeds wood
  assert.deepEqual([healPower('甲', '壬').power, healPower('甲', '壬').kind], [2, 'back']);      // wood gives back to water
  assert.deepEqual([healPower('甲', '乙').power, healPower('甲', '乙').kind], [2, 'twin']);      // the same element
  assert.deepEqual([healPower('甲', '戊').power, healPower('甲', '戊').kind], [1, 'press']);     // wood presses earth
  assert.deepEqual([healPower('戊', '甲').power, healPower('戊', '甲').kind], [1, 'pressed']);
  assert.deepEqual([healPower('甲', '庚').power, healPower('甲', '庚').kind], [1, 'spark']);     // 沖
  for (const a of STEMS) for (const b of STEMS) { const h = healPower(a, b); assert.ok(h.power >= 1 && h.power <= 3 && WORDS.ko.heal[h.kind], a + b); }
});

test('the cloud and the exhibition computer give the same power as the phone', () => {
  assert.equal(LIB_STEMS, STEMS);
  const mine = [], theirs = [];
  for (const a of STEMS) for (const b of STEMS) { mine.push(healPower(a, b).power); theirs.push(giftPower(a, b)); }
  assert.deepEqual(theirs, mine);
  const py = execFileSync('python3', ['-c', `
import importlib.util, sys
spec = importlib.util.spec_from_file_location("serve", sys.argv[1]); serve = importlib.util.module_from_spec(spec); spec.loader.exec_module(serve)
print(''.join(str(serve.gift_power(a, b)) for a in serve.STEMS for b in serve.STEMS))`, path.join(here, '..', 'scripts', 'serve.py')], { encoding: 'utf8' }).trim();
  assert.equal(py, mine.join(''));
});

test('a lone visitor\'s spirits: the one who feeds them, their 合 partner, their twin', () => {
  assert.deepEqual(spiritsOf('甲'), ['壬', '己', '乙']);
  assert.deepEqual(spiritsOf('癸'), ['辛', '戊', '壬']);
  for (const s of STEMS) { const sp = spiritsOf(s); assert.equal(sp.length, 3); assert.ok(!sp.includes(s)); assert.equal(healPower(sp[0], s).kind, 'feed'); assert.equal(healPower(s, sp[1]).kind, 'fuse'); assert.equal(healPower(s, sp[2]).kind, 'twin'); }
});

test('a room: joining, a gift, its cooldown, and leaving after 20 s', () => {
  const room = { people: new Map(), events: [], n: 0, cool: new Map() };
  let r = plazaStep(room, { id: 'aaaaaaaaaaaa', stem: '壬', name: 'Hana', x: .5, z: .5 }, 100000); assert.equal(r.status, 200); assert.equal(r.body.people.length, 1);
  r = plazaStep(room, { id: 'bbbbbbbbbbbb', stem: '甲', name: 'Jun<b>#', x: 2, z: -1, act: { kind: 'heal', to: 'aaaaaaaaaaaa' } }, 101000);
  assert.equal(r.body.events[0].power, 2); assert.equal(r.body.people[1].name, 'Junb'); assert.deepEqual([r.body.people[1].x, r.body.people[1].z], [1, 0]);
  assert.equal(r.body.people[0].qi, 2);
  r = plazaStep(room, { id: 'bbbbbbbbbbbb', stem: '甲', x: .5, z: .5, act: { kind: 'heal', to: 'aaaaaaaaaaaa' }, since: 1 }, 102000); assert.equal(r.body.events.length, 0, 'cooldown');
  r = plazaStep(room, { id: 'bbbbbbbbbbbb', stem: '甲', x: .5, z: .5, act: { kind: 'heal', to: 'bbbbbbbbbbbb' }, since: 1 }, 110000); assert.equal(r.body.events.length, 0, 'not to yourself');
  r = plazaStep(room, { id: 'bad', stem: '甲' }, 110000); assert.equal(r.status, 400);
  r = plazaStep(room, { id: 'cccccccccccc', stem: 'X' }, 110000); assert.equal(r.status, 400);
  r = plazaStep(room, null, 131000); assert.equal(r.body.people.length, 0);
});

test('names and ids', () => {
  assert.equal(cleanName(' Ha<na>~#​ '), 'Hana'); assert.equal(cleanName('가나다라마바사아자차카타파하'), '가나다라마바사아자차카타');
  assert.ok(ID_RE.test(newPlazaId()));
});

console.log(`\n${n} passed`);
