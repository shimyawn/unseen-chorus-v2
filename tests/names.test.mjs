// Run: node tests/names.test.mjs
// Version B: names typed on a phone, and the QR code that gets the phone there.
import assert from 'node:assert/strict';
import { cleanName, newNameCode, escapeHtml, NAME_RULES } from '../js/names.js';
import { encodeQR, rsEncode } from '../js/qr.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };
console.log('names.js / qr.js');

test('ordinary names pass, in any language', () => {
  for (const n of ['하연', 'Hayeon', 'Mary Jane', '민수 2', 'José', '山田', 'A']) assert.equal(cleanName(n), n);
  assert.equal(cleanName('  하연  '), '하연'); assert.equal(cleanName('a   b'), 'a b');
});
test('a name can\'t carry markup or invisible characters', () => {
  assert.equal(cleanName('<b>Kim</b>'), 'bKim/b'); assert.equal(cleanName('a‮b'), 'ab'); assert.equal(cleanName('Kim\n'), 'Kim');
  assert.equal(cleanName('"><img'), 'img');
});
test('empty, too long and symbol-only names are refused', () => {
  for (const n of ['', '   ', '!!!', '<>', 'a'.repeat(NAME_RULES.maxChars + 1), null, 12, undefined]) assert.equal(cleanName(n), null, String(n));
  assert.equal(cleanName('가'.repeat(NAME_RULES.maxChars)), '가'.repeat(NAME_RULES.maxChars));
  assert.equal(cleanName('😀'.repeat(NAME_RULES.maxChars)), null, 'symbols only');
});
test('insults are refused, also when spaced out or dressed up', () => {
  for (const n of ['fuck', 'F U C K', 'f.u.c.k', '씨발', '씨 발', '병-신', 'ㅅㅂ']) assert.equal(cleanName(n), null, n);
});
test('codes are short, readable, and fit what the server accepts', () => {
  const seen = new Set(); for (let i = 0; i < 500; i++){ const c = newNameCode(); assert.match(c, /^[a-z0-9]{14}$/); seen.add(c); }
  assert.ok(seen.size > 495);
});
test('names are escaped wherever HTML is built', () => { assert.equal(escapeHtml(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;'); });

test('Reed–Solomon matches the worked example in the QR standard', () => {
  // ISO/IEC 18004 Annex I: "01234567" at version 1-M
  const data = [16, 32, 12, 86, 97, 128, 236, 17, 236, 17, 236, 17, 236, 17, 236, 17];
  assert.deepEqual(rsEncode(data, 10), [165, 36, 212, 193, 237, 54, 199, 135, 44, 85]);
});
test('a QR code has the right shape for its length', () => {
  const sizes = [['hi', 21], ['http://192.168.0.12:8080/name.html?c=abc234', 33], ['x'.repeat(100), 41]];
  for (const [text, size] of sizes){ const m = encodeQR(text); assert.equal(m.length, size); assert.ok(m.every(r => r.length === size)); }
  assert.throws(() => encodeQR('x'.repeat(200)));
});
test('finder patterns and timing lines are where a scanner looks', () => {
  const m = encodeQR('http://192.168.0.12:8080/name.html?c=abc234'), n = m.length;
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]){ assert.ok(m[cy][cx]); assert.ok(m[cy - 3][cx - 3]); assert.ok(!m[cy - 2][cx - 2]); assert.ok(m[cy - 1][cx - 1]); }
  for (let i = 8; i < n - 8; i++){ assert.equal(m[6][i], i % 2 === 0); assert.equal(m[i][6], i % 2 === 0); }
  assert.ok(m[n - 8][8], 'dark module');
});
console.log(`\n${passed} passed`);
