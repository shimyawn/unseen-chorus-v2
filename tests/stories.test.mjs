// Run: node tests/stories.test.mjs
// Version B: who you are, told in images, and what your avatar is up to.
import assert from 'node:assert/strict';
import { storyFor, meetingStory, nounOf, doingOf } from '../js/stories.js';
import { STEM_ORDER, relation } from '../js/elements.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
console.log('stories.js');

test('all ten spirits have an image, a noun and something they are doing, all different', () => {
  for (const s of STEM_ORDER){ const t = storyFor(s); assert.ok(t.image.length > 80, s); assert.ok(nounOf(s), s); assert.ok(doingOf(s), s); }
  for (const get of [s => storyFor(s).image, nounOf, doingOf]) assert.equal(new Set(STEM_ORDER.map(get)).size, 10);
});
test('the story says how we know: a birthday or the clothes', () => {
  assert.match(storyFor('壬', { born: true }).how, /born on a 壬水 day/);
  const c = storyFor('甲', { reason: 'Read from your green clothes' }).how; assert.match(c, /green clothes/); assert.doesNotMatch(c, /born on/);
});
test('the ties follow the five elements', () => {
  const t = storyFor('甲').ties;   // Wood
  assert.match(t, /Water feeds you, and you feed Fire/); assert.match(t, /Metal keeps you in shape, and you keep Earth in shape/); assert.match(t, /Other Wood spirits/);
});
test('a meeting says who gives to whom', () => {
  // 壬 Water feeds 乙 Wood, unless a signature pair or union says otherwise: use one that is plain 生
  const r = relation('癸', '甲'); assert.equal(r.type, '生');
  assert.match(meetingStory('癸', '甲', r).text, /^You give it your energy\. The tree drinks the water\.$/);
  assert.match(meetingStory('甲', '癸', r).text, /^It gives you its energy\./);
  assert.equal(meetingStory('癸', '甲', r).title, 'You met a great tree!');
  assert.equal(meetingStory('癸', '甲', r, { name: 'Tall Pine' }).title, 'You met a great tree: Tall Pine!');
});
test('every pair of spirits can be told, from either side', () => {
  for (const a of STEM_ORDER) for (const b of STEM_ORDER){ const m = meetingStory(a, b, relation(a, b)); assert.ok(m.title && m.text, a + b); assert.doesNotMatch(m.text, /\.\./); }
});
console.log(`\n${passed} passed`);
