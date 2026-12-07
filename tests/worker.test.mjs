// Run: node tests/worker.test.mjs
// cloud/worker.js against an in-memory stand-in for R2: keys, the write token, sizes, the record whitelist, CORS, the end date.
import assert from 'node:assert/strict';
import worker from '../cloud/worker.js';
import { cleanRecord, sha256hex, sweep, today } from '../cloud/record-lib.js';

class FakeR2 {
  constructor(){ this.m = new Map(); }
  async put(k, v, o = {}){ const bytes = typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(v); this.m.set(k, { bytes, uploaded: new Date(), httpMetadata: o.httpMetadata || {}, customMetadata: o.customMetadata || {} }); }
  async head(k){ const e = this.m.get(k); return e ? { customMetadata: e.customMetadata, uploaded: e.uploaded } : null; }
  async get(k){ const e = this.m.get(k); if (!e) return null; const b = e.bytes;
    return { uploaded: e.uploaded, customMetadata: e.customMetadata, httpMetadata: e.httpMetadata, body: new Blob([b]).stream(), json: async () => JSON.parse(new TextDecoder().decode(b)), text: async () => new TextDecoder().decode(b) }; }
  async delete(k){ for (const x of [].concat(k)) this.m.delete(x); }
  async list({ prefix = '', include = [] } = {}){ return { objects: [...this.m.entries()].filter(([k]) => k.startsWith(prefix)).map(([key, e]) => ({ key, uploaded: e.uploaded, ...(include.includes('customMetadata') ? { customMetadata: e.customMetadata } : {}) })), truncated: false }; }
  age(prefix, minutes){ for (const [k, e] of this.m) if (k.startsWith(prefix)) e.uploaded = new Date(Date.now() - minutes * 60_000); }   // test: make objects older
  live(){ return [...this.m.keys()].filter(k => !k.startsWith('t/')); }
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
  assert.equal((await put(e, `/r/${KEY}`, JSON.stringify({ v: 1, stem: '壬', name: 'Hana', pass: 'QI0-8-Hana', byClothes: false, entered: true, at: '2026-12-10T14:03:00+08:00', with: [{ name: 'Jun', stem: '甲', relation: 'fed' }] }), 'application/json')).status, 200);
  for (const k of e.REC.m.keys()) assert.ok(!k.includes(KEY), 'object name carries the key: ' + k);
  const h = await sha256hex(KEY); assert.ok(e.REC.m.has(`p/${h}/0.jpg`) && e.REC.m.has(`r/${h}/0.json`));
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
  assert.deepEqual(e.REC.live(), []); assert.equal((await call(e, 'GET', `/r/${KEY}`)).status, 404); assert.equal((await call(e, 'GET', `/r/${KEY}/photo`)).status, 404);
});

await test('#2 a birthday pass (QI1) is never stored; a clothes pass (QI0) is', async () => {
  const e = env();
  await put(e, `/r/${KEY}`, JSON.stringify({ stem: '壬', pass: 'QI1-1b53822-380516002006-Hana' }), 'application/json');
  let j = await (await call(e, 'GET', `/r/${KEY}`)).json(); assert.equal(j.pass, undefined);
  for (const [k, v] of e.REC.m) assert.ok(!new TextDecoder().decode(v.bytes).includes('QI1-'), k);
  assert.equal(cleanRecord({ pass: 'QI1-1b53822-380516002006-Hana' }).pass, undefined);
  await put(e, `/r/${KEY}`, JSON.stringify({ stem: '庚', pass: 'QI0-6-Mina' }), 'application/json');
  j = await (await call(e, 'GET', `/r/${KEY}`)).json(); assert.equal(j.pass, 'QI0-6-Mina');
});

await test('#3 a held upload waits under h/, the first read within the hold claims it, an old hold is deleted unread', async () => {
  const e = env(), h = await sha256hex(KEY), hold = { 'X-Qi-Hold': '1' };
  assert.equal((await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg', hold)).status, 200);
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"庚","name":"Anonymous 1"}', 'application/json', hold)).status, 200);
  assert.ok(e.REC.m.has(`h/${h}/0.jpg`) && e.REC.m.has(`h/${h}/0.json`) && !e.REC.m.has(`p/${h}/0.jpg`) && !e.REC.m.has(`r/${h}/0.json`));
  const r = await call(e, 'GET', `/r/${KEY}`); assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.name, 'Anonymous 1'); assert.equal(j.photo, true);
  assert.ok(e.REC.m.has(`p/${h}/0.jpg`) && e.REC.m.has(`r/${h}/0.json`) && !e.REC.m.has(`h/${h}/0.jpg`) && !e.REC.m.has(`h/${h}/0.json`));
  // claimed: a later held write is a live write
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"庚","entered":true}', 'application/json', hold)).status, 200);
  assert.ok(!e.REC.m.has(`h/${h}/0.json`)); assert.equal((await (await call(e, 'GET', `/r/${KEY}`)).json()).entered, true);
  // never scanned: after the hold time it is gone, unread
  const e2 = env({ QI_HOLD_MIN: '30' }); await put(e2, `/r/${KEY}/photo`, JPEG, 'image/jpeg', hold); await put(e2, `/r/${KEY}`, '{"stem":"甲"}', 'application/json', hold);
  e2.REC.age('h/', 31);
  assert.equal((await call(e2, 'GET', `/r/${KEY}`)).status, 404); assert.deepEqual(e2.REC.live(), []);
  assert.equal((await call(e2, 'GET', `/r/${KEY}/photo`)).status, 404);
});

await test('#3 #10 the hourly sweep deletes unclaimed holds; after the last day it deletes everything', async () => {
  const e = env(), hold = { 'X-Qi-Hold': '1' }, K2 = 'ZyXwVuTsRqPoNmLkJiHg01';
  await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg', hold); await put(e, `/r/${K2}`, '{"stem":"甲"}', 'application/json');
  assert.equal(await sweep(e), 0);
  e.REC.age('h/', 45); assert.equal(await sweep(e), 1);
  assert.deepEqual([...e.REC.m.keys()].map(k => k[0]).sort(), ['k', 'r']);   // K2's record and its mark; the expired hold left nothing
  await call(e, 'DELETE', `/r/${K2}`); await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json');
  const after = env({ QI_UNTIL: '2000-01-01' }); after.REC = e.REC;
  assert.ok(await sweep(after) >= 2); assert.equal(e.REC.m.size, 0);
});

await test('#5 a deleted record cannot come back: a later upload answers 410', async () => {
  const e = env();
  await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json'); assert.equal((await call(e, 'DELETE', `/r/${KEY}`)).status, 200);
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"甲","entered":true}', 'application/json')).status, 410);
  assert.equal((await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg')).status, 410);
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json', { 'X-Qi-Hold': '1' })).status, 410);
  assert.deepEqual(e.REC.live(), []); assert.equal((await call(e, 'GET', `/r/${KEY}`)).status, 404);
});

await test('#7 a record older than 30 minutes is not rewritten (409); a fresh one is', async () => {
  const e = env();
  await put(e, `/r/${KEY}`, '{"stem":"甲","name":"Hana"}', 'application/json'); await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg');
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"甲","name":"Hana","entered":true}', 'application/json')).status, 200);
  e.REC.age('r/', 31); e.REC.age('p/', 31);
  assert.equal((await put(e, `/r/${KEY}`, '{"stem":"庚","name":"Mallory"}', 'application/json')).status, 409);
  assert.equal((await put(e, `/r/${KEY}/photo`, new Uint8Array([0xff, 0xd8, 0xff, 9, 9]), 'image/jpeg')).status, 409);
  assert.equal((await (await call(e, 'GET', `/r/${KEY}`)).json()).name, 'Hana');
});

await test('6 Dec: one QR holds every visit — a later visit is added beside the first, each with its own photo', async () => {
  const e = env(), h = await sha256hex(KEY), J2 = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 7, 7, 0xff, 0xd9]);
  await put(e, `/r/${KEY}?v=1765350000000`, '{"stem":"壬","name":"Hana","at":"2026-12-10T14:03:00+08:00"}', 'application/json');
  await put(e, `/r/${KEY}/photo?v=1765350000000`, JPEG, 'image/jpeg');
  e.REC.age('r/', 60 * 24); e.REC.age('p/', 60 * 24);   // the next day
  assert.equal((await put(e, `/r/${KEY}?v=1765350000000`, '{"stem":"庚","name":"Mallory"}', 'application/json')).status, 409);   // the old visit stays as it was
  assert.equal((await put(e, `/r/${KEY}?v=1765436400000`, '{"stem":"壬","name":"Hana","at":"2026-12-11T15:00:00+08:00","entered":true}', 'application/json')).status, 200);
  assert.equal((await put(e, `/r/${KEY}/photo?v=1765436400000`, J2, 'image/jpeg')).status, 200);
  assert.ok(e.REC.m.has(`p/${h}/1765350000000.jpg`) && e.REC.m.has(`p/${h}/1765436400000.jpg`));
  const j = await (await call(e, 'GET', `/r/${KEY}`)).json();
  assert.equal(j.v, 2); assert.deepEqual(j.visits.map(v => [v.vid, v.name, v.photo]), [['1765350000000', 'Hana', true], ['1765436400000', 'Hana', true]]);
  assert.equal(j.vid, '1765436400000'); assert.equal(j.entered, true); assert.equal(j.photo, true);   // the newest stands at the top level
  assert.deepEqual(new Uint8Array(await (await call(e, 'GET', `/r/${KEY}/photo?v=1765350000000`)).arrayBuffer()), JPEG);
  assert.deepEqual(new Uint8Array(await (await call(e, 'GET', `/r/${KEY}/photo`)).arrayBuffer()), J2);
  assert.equal((await call(e, 'GET', `/r/${KEY}/photo?v=12`)).status, 404); assert.equal((await call(e, 'GET', `/r/${KEY}?v=abc`)).status, 400);
  assert.equal((await call(e, 'DELETE', `/r/${KEY}`)).status, 200); assert.deepEqual(e.REC.live(), []);   // delete takes every visit
});

await test('6 Dec: a QR holds at most MAX_VISITS visits; a held first visit and a later own-QR visit share the key', async () => {
  const e = env();
  for (let i = 1; i <= 12; i++) assert.equal((await put(e, `/r/${KEY}?v=${i}`, '{"stem":"甲"}', 'application/json')).status, 200);
  assert.equal((await put(e, `/r/${KEY}?v=13`, '{"stem":"甲"}', 'application/json')).status, 409);
  assert.equal((await put(e, `/r/${KEY}?v=12`, '{"stem":"甲","entered":true}', 'application/json')).status, 200);   // an existing visit can still be finished
  const e2 = env(), hold = { 'X-Qi-Hold': '1' };
  await put(e2, `/r/${KEY}/photo?v=100`, JPEG, 'image/jpeg', hold); await put(e2, `/r/${KEY}?v=100`, '{"stem":"庚"}', 'application/json', hold);
  assert.equal((await (await call(e2, 'GET', `/r/${KEY}`)).json()).visits.length, 1);   // scanned: claimed
  await put(e2, `/r/${KEY}?v=200`, '{"stem":"庚","entered":true}', 'application/json', hold);   // live already, so not held
  const j = await (await call(e2, 'GET', `/r/${KEY}`)).json(); assert.deepEqual(j.visits.map(v => [v.vid, v.photo]), [['100', true], ['200', false]]);
});

await test('#10 delete works even after the last day; reads and writes do not; days are Hong Kong days', async () => {
  const e = env(); await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json'); await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg');
  const closed = env({ QI_UNTIL: '2000-01-01' }); closed.REC = e.REC;
  assert.equal((await call(closed, 'GET', `/r/${KEY}`)).status, 410);
  assert.equal((await call(closed, 'DELETE', `/r/${KEY}`)).status, 200); assert.equal(e.REC.m.size, 0);
  assert.equal(today(Date.UTC(2027, 0, 18, 15, 59)), '2027-01-18');   // 23:59 in Hong Kong
  assert.equal(today(Date.UTC(2027, 0, 18, 16, 0)), '2027-01-19');    // midnight in Hong Kong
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
  assert.equal((await call(e2, 'GET', `/r/${KEY}`)).status, 410); assert.deepEqual(e2.REC.live(), []);
});

await test('#9 (8 Dec) waiting phones behind one venue address are not locked out; malformed guessing is slowed; a record that exists is always read', async () => {
  const e = env(), ip = freshIp(), K2 = 'ExistingRecordKEY12345'; let last;
  await put(e, `/r/${K2}`, '{"stem":"甲"}', 'application/json');
  // 200 phones waiting for their photo, one poll each every 8 s, all through one NAT address: a minute of that is never refused
  for (let i = 0; i < 1500; i++) { last = await call(e, 'GET', `/r/${KEY}`, { ip }); assert.equal(last.status, 404, 'a waiting phone was refused at ' + i); }
  // far beyond any venue: slowed, but a record that exists still comes back to the same address
  for (let i = 0; i < 1600; i++) last = await call(e, 'GET', `/r/${KEY}`, { ip });
  assert.equal(last.status, 429);
  assert.equal((await call(e, 'GET', `/r/${K2}`, { ip })).status, 200, 'an existing record was blocked');
  // malformed keys (what no page sends) are slowed after 120 a minute — and still never block an existing record
  const ip3 = freshIp(); for (let i = 0; i < 125; i++) last = await call(e, 'GET', `/r/bad${i}`, { ip: ip3 });
  assert.equal(last.status, 429); assert.equal((await call(e, 'GET', `/r/${K2}`, { ip: ip3 })).status, 200);
  assert.equal((await call(e, 'GET', `/r/${KEY}`, { ip: freshIp() })).status, 404);
  // the computer shares the address, and its token still gets through
  const w = await call(e, 'PUT', `/r/${KEY}`, { ip, body: '{"stem":"甲"}', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' } });
  assert.equal(w.status, 200);
  const ip2 = freshIp(); for (let i = 0; i < 150; i++) last = await call(e, 'GET', `/r/${KEY}`, { ip: ip2 });
  assert.equal(last.status, 200);
});

await test('/deleted: only with the token, and it lists 12 hex of each deleted hash since a time — never a key', async () => {
  const e = env(), K2 = 'ZyXwVuTsRqPoNmLkJiHgFe';
  await put(e, `/r/${KEY}/photo`, JPEG, 'image/jpeg'); await put(e, `/r/${K2}/photo`, JPEG, 'image/jpeg');
  assert.equal((await call(e, 'GET', '/deleted?since=0')).status, 401);
  assert.equal((await call(e, 'GET', '/deleted?since=0', { headers: { Authorization: 'Bearer nope' } })).status, 401);
  const t0 = Date.now() - 1;
  assert.equal((await call(e, 'DELETE', `/r/${KEY}`)).status, 200);
  const tomb = e.REC.m.get(`t/${await sha256hex(KEY)}`); assert.ok(Number(tomb.customMetadata.deletedAt) >= t0);
  const r = await call(e, 'GET', `/deleted?since=${t0}`, { headers: { Authorization: 'Bearer ' + TOKEN } }); assert.equal(r.status, 200);
  const j = await r.json(), txt = JSON.stringify(j);
  assert.deepEqual(j.recs, [(await sha256hex(KEY)).slice(0, 12)]); assert.ok(j.now >= t0);
  assert.ok(!txt.includes(KEY) && !txt.includes(K2));
  const later = await (await call(e, 'GET', `/deleted?since=${j.now + 1}`, { headers: { Authorization: 'Bearer ' + TOKEN } })).json();
  assert.deepEqual(later.recs, []);
  assert.equal((await call(e, 'PUT', '/deleted', { headers: { Authorization: 'Bearer ' + TOKEN } })).status, 405);
});

console.log(`${passed} passed`);

// 7 Dec: guessing addresses must not list the bucket (list calls are R2's dearer operations)
{
  const e = env(); let lists = 0; const orig = e.REC.list.bind(e.REC); e.REC.list = (...a) => { lists++; return orig(...a); };
  for (let i = 0; i < 20; i++) {
    const k = Array.from({ length: 22 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[Math.random() * 64 | 0]).join('');
    const r = await worker.fetch(new Request(`https://x/r/${k}`, { headers: { 'CF-Connecting-IP': '9.9.9.' + i } }), e);
    assert.equal(r.status, 404);
  }
  assert.equal(lists, 0, 'guessing listed the bucket');
  console.log('  ok  guessing addresses answers 404 with one HEAD each, never a bucket list');
}

// 8 Dec: health, failures answered in JSON with CORS, Deletes of unknown keys
{
  const e = env(); const h = await call(e, 'GET', '/health', { headers: { Origin: ORIGIN } }); const j = await h.json();
  assert.equal(h.status, 200); assert.equal(j.ok, true); assert.equal(j.writable, true); assert.equal(j.closed, false); assert.equal(h.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal((await (await call(env({ QI_CLOUD_TOKEN: '' }), 'GET', '/health')).json()).writable, false);
  assert.ok(!JSON.stringify(j).includes(TOKEN));
  console.log('  ok  /health answers without a token and shows nothing private');
}
{
  const e = env(); e.REC.head = async () => { throw new Error('r2 down'); };
  const r = await call(e, 'GET', `/r/${KEY}`, { headers: { Origin: ORIGIN } });
  assert.equal(r.status, 503); assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGIN); assert.equal((await r.json()).error, 'try again');
  const w = await put(e, `/r/${KEY}`, '{"stem":"甲"}', 'application/json'); assert.equal(w.status, 503);   // serve.py keeps it and retries (5xx)
  console.log('  ok  a storage failure answers 503 in JSON with CORS, so the phone retries and the computer keeps the upload');
}
{
  const e = env(); let lists = 0; const orig = e.REC.list.bind(e.REC); e.REC.list = (...a) => { lists++; return orig(...a); };
  const K3 = 'UnknownDeleteKEY123456', ip = '7.7.7.7';
  assert.equal((await call(e, 'DELETE', `/r/${K3}`, { ip })).status, 200); assert.equal(lists, 0, 'an unknown Delete listed the bucket');
  assert.equal((await put(e, `/r/${K3}`, '{"stem":"甲"}', 'application/json')).status, 410, 'a queued upload after a Delete still cannot land');
  let last = 200; for (let i = 0; i < 130 && last !== 429; i++) last = (await call(e, 'DELETE', `/r/U${String(i).padStart(21, 'x')}`, { ip })).status;
  assert.equal(last, 429, 'endless Deletes of random keys are slowed');
  console.log('  ok  a Delete of a never-written key costs one HEAD, keeps its tombstone, and counts toward the limit');
}
