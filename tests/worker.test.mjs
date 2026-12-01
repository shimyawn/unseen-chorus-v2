// Run: node tests/worker.test.mjs
// cloud/worker.js against an in-memory stand-in for R2: keys, the write token, sizes, the record whitelist, CORS, the end date.
import assert from 'node:assert/strict';
import worker, { cleanRecord, sha256hex } from '../cloud/worker.js';

class FakeR2 {
  constructor(){ this.m = new Map(); }
  async put(k, v, o = {}){ const bytes = typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(v); this.m.set(k, { bytes, httpMetadata: o.httpMetadata || {}, customMetadata: o.customMetadata || {} }); }
  async head(k){ const e = this.m.get(k); return e ? { customMetadata: e.customMetadata } : null; }
  async get(k){ const e = this.m.get(k); if (!e) return null; const b = e.bytes;
    return { customMetadata: e.customMetadata, httpMetadata: e.httpMetadata, body: new Blob([b]).stream(), json: async () => JSON.parse(new TextDecoder().decode(b)), text: async () => new TextDecoder().decode(b) }; }
  async delete(k){ for (const x of [].concat(k)) this.m.delete(x); }
}

const TOKEN = 'tok-' + 'x'.repeat(40), ORIGIN = 'https://shimhayeon.com', KEY = 'AbCdEfGhIjKlMnOpQrSt_-', B = 'https://qi-record.example.workers.dev';
const env = (o = {}) => ({ REC: new FakeR2(), QI_CLOUD_TOKEN: TOKEN, QI_ORIGIN: ORIGIN + ', http://localhost:8080', QI_UNTIL: '2099-01-01', ...o });
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);
const call = (e, method, path, { body, headers = {}, ip = '1.2.3.4' } = {}) => worker.fetch(new Request(B + path, { method, body, headers: { 'CF-Connecting-IP': ip, ...headers } }), e);
const put = (e, path, body, type, extra = {}) => call(e, 'PUT', path, { body, headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': type, ...extra } });

let passed = 0; const test = async (name, fn) => { await fn(); passed++; console.log('  ok  ' + name); };
console.log('cloud/worker.js');
let ipN = 0; const freshIp = () => `10.0.0.${++ipN}`;

await test('a key that is not 22 base64url characters is refused before storage', async () => {
  const e = env();
  for (const k of ['short', KEY + 'x', 'AbCdEfGhIjKlMnOpQrSt/=', '..%2F..%2Fetc%2Fpasswd12', 'AbCdEfGhIjKlMnOpQrSt%2B%3D']) assert.ok([400, 404].includes((await call(e, 'GET', `/r/${k}`)).status), k);
  assert.equal(e.REC.m.size, 0);
});

await test('writing needs the token; a wrong or missing token is refused', async () => {
  const e = env();
  assert.equal((await call(e, 'PUT', `/r/${KEY}`, { body: '{}' })).status, 401);
  assert.equal((await call(e, 'PUT', `/r/${KEY}`, { body: '{}', headers: { Authorization: 'Bearer nope' } })).status, 401);
  assert.equal((await call(e, 'PUT', `/r/${KEY}`, { body: '{}', headers: { Authorization: 'Bearer ' + TOKEN + 'x' } })).status, 401);
  assert.equal((await call(env({ QI_CLOUD_TOKEN: '' }), 'PUT', `/r/${KEY}`, { body: '{}', headers: { Authorization: 'Bearer ' } })).status, 503);
  assert.equal(e.REC.m.size, 0);
});

await test('photo and record go in and come back; objects are named by sha256, not the key', async () => {
  const e = env();
  assert.equal((await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg')).status, 200);
  assert.equal((await put(e, `/r/${KEY}`, JSON.stringify({ v: 1, stem: '壬', name: 'Hana', pass: 'QI1-1b53822-380516002006-Hana', byClothes: false, entered: true, at: '2026-12-10T14:03:00+08:00', with: [{ name: 'Jun', stem: '甲', relation: 'fed' }] }), 'application/json')).status, 200);
  for (const k of e.REC.m.keys()) assert.ok(!k.includes(KEY), 'object name carries the key: ' + k);
  const h = await sha256hex(KEY); assert.ok(e.REC.m.has(`p/${h}.jpg`) && e.REC.m.has(`r/${h}.json`));
  const r = await call(e, 'GET', `/r/${KEY}`); assert.equal(r.status, 200); const j = await r.json();
  assert.equal(j.stem, '壬'); assert.equal(j.name, 'Hana'); assert.equal(j.photo, true); assert.deepEqual(j.with, [{ name: 'Jun', stem: '甲', relation: 'fed' }]);
  assert.equal(r.headers.get('Cache-Control'), 'no-store'); assert.match(r.headers.get('X-Robots-Tag'), /noindex/); assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff');
  const p = await call(e, 'GET', `/r/${KEY}/photo`); assert.equal(p.status, 200); assert.equal(p.headers.get('Content-Type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await p.arrayBuffer()), JPEG);
});

await test('an unknown key reads as 404; delete removes photo and record at once', async () => {
  const e = env(); assert.equal((await call(e, 'GET', `/r/${KEY}`)).status, 404);
  await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg'); await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json');
  assert.equal((await call(e, 'DELETE', `/r/${KEY}`)).status, 200);
  assert.equal(e.REC.m.size, 0); assert.equal((await call(e, 'GET', `/r/${KEY}`)).status, 404); assert.equal((await call(e, 'GET', `/r/${KEY}/photo`)).status, 404);
});

await test('the record keeps known fields only, short and clean', async () => {
  const rec = cleanRecord({ v: 9, stem: '壬', name: '<b>Hana</b>\u0000' + 'x'.repeat(80), birthday: '1995-03-12', pillars: '甲子', face: 'hsl()', pass: 'javascript:alert(1)', with: [{ name: 'Jun', relation: 'hates', stem: 'Z', extra: 1 }, 1, {}, {}, {}], until: '2099-12-31', entered: 'yes' }, '2027-01-18');
  assert.deepEqual(Object.keys(rec).sort(), ['name', 'stem', 'until', 'v', 'with']);
  assert.equal(rec.v, 1); assert.equal([...rec.name].length, 24); assert.ok(!/[<>]/.test(rec.name)); assert.equal(rec.until, '2027-01-18');
  assert.deepEqual(rec.with, [{ name: 'Jun' }]);
  assert.equal(cleanRecord([1, 2]), null); assert.equal(cleanRecord('x'), null);
});

await test('too large or not a JPEG is refused', async () => {
  const e = env();
  const big = new Uint8Array(600 * 1024 + 1); big.set([0xff, 0xd8, 0xff]);
  assert.equal((await put(e, `/r/${KEY}/photo`, big, 'image/jpeg')).status, 413);
  assert.equal((await put(e, `/r/${KEY}/photo`, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]), 'image/jpeg')).status, 415);
  assert.equal((await put(e, `/r/${KEY}`, JSON.stringify({ name: 'x'.repeat(9000) }), 'application/json')).status, 413);
  assert.equal((await put(e, `/r/${KEY}`, '{not json', 'application/json')).status, 400);
  assert.equal((await put(e, `/r/${KEY}`, '[1,2]', 'application/json')).status, 400);
  assert.equal(e.REC.m.size, 0);
});

await test('CORS: the page\'s own origin only; preflight answers; other sites are refused', async () => {
  const e = env();
  const ok = await call(e, 'GET', `/r/${KEY}`, { headers: { Origin: ORIGIN } });
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal((await call(e, 'GET', `/r/${KEY}`, { headers: { Origin: 'https://evil.example' } })).status, 403);
  const pre = await call(e, 'OPTIONS', `/r/${KEY}`, { headers: { Origin: 'http://localhost:8080', 'Access-Control-Request-Method': 'DELETE' } });
  assert.equal(pre.status, 204); assert.match(pre.headers.get('Access-Control-Allow-Methods'), /DELETE/);
  assert.equal((await call(e, 'OPTIONS', `/r/${KEY}`, { headers: { Origin: 'https://evil.example' } })).status, 403);
});

await test('no listing and no other paths', async () => {
  const e = env(); await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json');
  for (const p of ['/', '/r', '/r/', `/r/${KEY}/x`, `/r/${KEY}/photo/x`, '/list']) assert.equal((await call(e, 'GET', p)).status, 404, p);
  assert.equal((await call(e, 'POST', `/r/${KEY}`, { body: '{}' })).status, 405);
});

await test('after the last day nothing is read or written; an expired record is removed when asked for', async () => {
  const e = env({ QI_UNTIL: '2000-01-01' });
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json')).status, 410);
  assert.equal((await call(e, 'GET', `/r/${KEY}`)).status, 410);
  const e2 = env(); await put(e2, `/r/${KEY}`, JSON.stringify({ stem: '甲', until: '2001-01-01' }), 'application/json'); await put(e2, `/r/${KEY}/photo`, JPEG, 'image/jpeg');
  assert.equal((await call(e2, 'GET', `/r/${KEY}`)).status, 410); assert.equal(e2.REC.m.size, 0);
});

await test('one address asking too often is slowed (best effort)', async () => {
  const e = env(); const ip = freshIp(); let last;
  for (let i = 0; i < 125; i++) last = await call(e, 'GET', `/r/${KEY}`, { ip });
  assert.equal(last.status, 429);
  assert.equal((await call(e, 'GET', `/r/${KEY}`, { ip: freshIp() })).status, 404);
});

console.log(`${passed} passed`);
