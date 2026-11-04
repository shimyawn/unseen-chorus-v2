// Run: node tests/channel.test.mjs
// The arrival message (PLAN §8-2) and the BroadcastChannel link between the two windows.
import assert from 'node:assert/strict';
import { arrivalMessage, createChannel, CHANNEL } from '../js/channel.js';
import { relation } from '../js/elements.js';

let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('  ok  ' + name); };

console.log('channel.js');

await test('arrival message has the PLAN §8-2 fields and nothing else about the person', () => {
  const m = arrivalMessage({ id: 'a1', stem: '壬', ratio: { 水: .623, 木: .21, 金: .09 }, bw: .2, time: '14:32', now: new Date('2026-11-04T05:32:00Z') });
  assert.equal(m.type, 'arrival'); assert.equal(m.stem, '壬'); assert.equal(m.element, '水'); assert.equal(m.yin, false);
  assert.deepEqual(m.ratio, { 水: .62, 木: .21, 金: .09 });
  assert.deepEqual(Object.keys(m.color).sort(), ['h', 'l', 's']);
  assert.equal(m.partner, null); assert.equal(m.relation, null);
  assert.equal(m.tag, '壬水 14:32');
  assert.equal(m.at, '2026-11-04T05:32:00.000Z');
  assert.ok(Number.isInteger(m.seed));
  assert.ok(m.bw >= .85 && m.bw <= 1.2);
  const allowed = ['type', 'id', 'stem', 'element', 'yin', 'ratio', 'color', 'seed', 'bw', 'partner', 'relation', 'relationId', 'relEn', 'relKo', 'tag', 'at', 'name', 'code', 'no', 'shirt', 'accent', 'hair', 'motion'];
  assert.deepEqual(Object.keys(m).sort(), allowed.sort(), 'no image, face or video data');
});

await test('a pair carries the shared id and their relation', () => {
  const rel = relation('丙', '甲');
  const m = arrivalMessage({ id: 'a2', stem: '丙', ratio: null, bw: .3, time: '09:05', pairId: 'pair-x', rel });
  assert.equal(m.partner, 'pair-x'); assert.equal(m.relation, 'sig'); assert.equal(m.relationId, 'sun-grows-tree');
  assert.equal(m.relEn, 'The Sun helps the Tree grow');
  assert.deepEqual(m.ratio, { 火: 1 });
  assert.ok(Math.abs(m.bw - 1) < 1e-9);   // wider shoulders → a slightly wider resident
});

await test('posting reaches the other window', async () => {
  const got = new Promise(ok => { const world = createChannel({ onMessage: m => { world.close(); ok(m); } }); });
  const aura = createChannel();
  aura.post({ type: 'join-ping' });
  const m = await got; aura.close();
  assert.equal(m.type, 'join-ping'); assert.ok(m.sentAt > 0);
  assert.equal(CHANNEL, 'unseen-chorus');
});

console.log(`\n${passed} passed`);
