// 氣色 · The Colour of Qi — the record service's rules and helpers (cloud/worker.js is only the handler).
// Kept apart because the Workers runtime refuses a main module that exports anything but handlers (7 Dec: MAX_PHOTO broke `wrangler dev`).

export const KEY_RE = /^[A-Za-z0-9_-]{22}$/;
export const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const MAX_PHOTO = 600 * 1024, MAX_RECORD = 8 * 1024;
// how the other person meets the record's owner, in the owner's words (docs/GLOSSARY.md, Between two; js/record-cloud.js relationWord)
//   feeds = they feed you (生 toward you) · fed = you feed them · sharpens = they sharpen you (剋 toward you) · sharpened = you sharpen them
//   twin = 比和 · union = 合 · wake = 沖 · signature = one of the ten signature pairs
export const RELATIONS = new Set(['feeds', 'fed', 'sharpens', 'sharpened', 'twin', 'union', 'wake', 'signature']);
export const DEFAULT_UNTIL = '2027-01-18';
// 8 Dec (QA): two limits per address and minute. RATE_MAX counts what no page ever sends (unknown paths, malformed keys, writes
// without the token). NOTYET_MAX counts reads of a well-formed key that has no record yet — what a waiting phone sends every 8 s —
// and is high because a venue's Wi-Fi puts hundreds of phones behind one address. A read of a record that exists is never limited.
export const RATE_WINDOW = 60_000, RATE_MAX = 120, NOTYET_MAX = 3000;
export const REWRITE_MIN = 30;
export const MAX_VISITS = 12;                 // visits one QR can hold (each: a record and a photo)
export const VID_RE = /^[0-9]{1,16}$/;
export const hits = new Map();   // ip -> [window start, count]

export const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

// a Hong Kong day (UTC+8), so the last day ends at midnight in Hong Kong, not at 08:00
export const today = (now = Date.now()) => new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
export const holdMin = env => { const n = Number(env.QI_HOLD_MIN); return Number.isFinite(n) && n > 0 ? n : 30; };
export const uploadedMs = o => { const u = o && o.uploaded; return u instanceof Date ? u.getTime() : (u ? Date.parse(u) : 0); };
export const enc = new TextEncoder();

/** a short text: no control characters, no angle brackets, at most n characters */
export const text = (v, n) => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim()].slice(0, n).join('') : '';
export const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** the v1 record of docs/FLOW.md §3, keeping only known fields; until is never later than the service's own */
export function cleanRecord(d, until = DEFAULT_UNTIL) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = { v: 1 };
  const at = text(d.at, 40); if (at && !Number.isNaN(Date.parse(at))) out.at = at;
  if (typeof d.stem === 'string' && d.stem.length === 1 && STEMS.includes(d.stem)) out.stem = d.stem;
  const name = text(d.name, 24); if (name) out.name = name;
  // only a clothes pass (QI0: a stem and a name) is kept. A QI1 pass carries the year, month and day pillars and the solar term,
  // which point back to one birth date (security review, 2 Dec): the visitor's phone already holds it in their own link.
  if (typeof d.pass === 'string' && /^QI0-[0-9A-Za-z%._~-]{1,180}$/.test(d.pass)) out.pass = d.pass;
  if (typeof d.byClothes === 'boolean') out.byClothes = d.byClothes;
  if (Array.isArray(d.with)) {
    const w = d.with.slice(0, 3).map(x => {
      if (!x || typeof x !== 'object') return null; const o = {};
      const n = text(x.name, 24); if (n) o.name = n;
      if (typeof x.stem === 'string' && x.stem.length === 1 && STEMS.includes(x.stem)) o.stem = x.stem;
      const r = text(x.relation, 24); if (r && RELATIONS.has(r)) o.relation = r;
      return Object.keys(o).length ? o : null;
    }).filter(Boolean);
    if (w.length) out.with = w;
  }
  if (typeof d.entered === 'boolean') out.entered = d.entered;
  out.until = isDate(d.until) && d.until < until ? d.until : until;
  return out;
}

export async function sha256hex(s) {
  const b = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/** the same answer time whatever the guess */
export function sameText(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b)); let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

export function origins(env) { return String(env.QI_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean); }

export function reply(status, body, extra = {}, cors = null) {
  const h = new Headers({ ...BASE_HEADERS, ...extra });
  if (cors) { h.set('Access-Control-Allow-Origin', cors); h.set('Vary', 'Origin'); }
  if (body !== null && typeof body === 'object' && !(body instanceof ArrayBuffer) && !(body instanceof ReadableStream) && !(body instanceof Uint8Array)) {
    h.set('Content-Type', 'application/json; charset=utf-8'); body = JSON.stringify(body);
  }
  return new Response(body, { status, headers: h });
}

/** is this address over the limit? (only 404 answers are counted, by miss()) */
export function limited(ip, now = Date.now(), max = RATE_MAX) { const e = hits.get(ip); return !!e && now - e[0] <= RATE_WINDOW && e[1] > max; }
export function miss(ip, now = Date.now()) {
  const e = hits.get(ip);
  if (!e || now - e[0] > RATE_WINDOW) { if (hits.size > 5000) hits.clear(); hits.set(ip, [now, 1]); return; }
  e[1]++;
}
/** the 'not yet' bucket: a well-formed key without a record (a waiting phone) */
export const notYetLimited = (ip, now = Date.now()) => limited('ny:' + ip, now, NOTYET_MAX);
export const notYet = (ip, now = Date.now()) => miss('ny:' + ip, now);

export async function readLimited(req, max) {
  const n = Number(req.headers.get('Content-Length') || 0);
  if (n > max) return null;
  const buf = new Uint8Array(await req.arrayBuffer());
  return buf.byteLength > max ? null : buf;
}

/** every object under one prefix (a visitor's own folder holds at most MAX_VISITS × 2) */
export async function listAll(env, prefix) {
  const out = []; let cursor;
  do { const page = await env.REC.list({ prefix, cursor }); cursor = page.truncated ? page.cursor : undefined; out.push(...page.objects); } while (cursor);
  return out;
}
export const vidOf = k => (/\/([0-9]{1,16})\.(?:json|jpg)$/.exec(k) || [])[1];

/** the first read of a held upload within the hold time makes it live; an older hold is deleted */
export async function claim(env, h, mins, now = Date.now()) {
  for (const o of await listAll(env, `h/${h}/`)) {
    if (now - uploadedMs(o) > mins * 60_000) { await env.REC.delete(o.key); continue; }
    const got = await env.REC.get(o.key); if (!got) continue;
    const bytes = new Uint8Array(await new Response(got.body).arrayBuffer()), live = (o.key.endsWith('.jpg') ? 'p/' : 'r/') + o.key.slice(2);
    await env.REC.put(live, bytes, { httpMetadata: got.httpMetadata, customMetadata: got.customMetadata }); await env.REC.delete(o.key);
  }
  await dropMarkerIfEmpty(env, h);
}

/** k/<hash> marks a written key (cloud/worker.js); once nothing of that key is left, the mark goes too */
export async function dropMarkerIfEmpty(env, h) {
  for (const p of ['r/', 'p/', 'h/']) if ((await env.REC.list({ prefix: `${p}${h}/`, limit: 1 })).objects.length) return false;
  await env.REC.delete(`k/${h}`); return true;
}

/** hourly (wrangler.toml [triggers]): unclaimed holds older than the hold time go; after the last day, everything goes */
export async function sweep(env, now = Date.now()) {
  const until = isDate(env.QI_UNTIL) ? env.QI_UNTIL : DEFAULT_UNTIL, all = today(now) > until, mins = holdMin(env); let removed = 0;
  for (const prefix of all ? ['p/', 'r/', 'h/', 't/', 'k/'] : ['h/']) {
    let cursor;
    do {
      const page = await env.REC.list({ prefix, cursor }); cursor = page.truncated ? page.cursor : undefined;
      const old = page.objects.filter(o => all || now - uploadedMs(o) > mins * 60_000).map(o => o.key);
      if (old.length) { await env.REC.delete(old); removed += old.length; }
      if (!all) for (const h of new Set(old.map(k => k.split('/')[1]))) await dropMarkerIfEmpty(env, h);
    } while (cursor);
  }
  return removed;
}

// ───────────────────────── the Plaza (11 Dec) ─────────────────────────
// One room of the plaza (plaza.html): phones say where they stand and whom they gave a gift to, and get everyone back.
// Nothing here is a key: a plaza id is a random 12-character label the phone made for itself. The exhibition computer's
// stand-in (scripts/serve.py Plaza) runs the same step; js/plaza-rules.js explains the gift's power.
export const PLAZA_ID_RE = /^[A-Za-z0-9_-]{12}$/, PLAZA_ROOM_RE = /^[a-z0-9-]{1,16}$/;
export const PLAZA_TTL = 20_000, PLAZA_COOL = 6_000, PLAZA_KEEP = 120_000, PLAZA_MAX = 300;
/** what a gift from stem a does to stem b: 合 3 · 生 a→b 3 · 生 b→a 2 · same element 2 · 剋 1 · 沖 1 */
export function giftPower(a, b) {
  const i = STEMS.indexOf(a), j = STEMS.indexOf(b), ea = i >> 1, eb = j >> 1;
  if ((i + 5) % 10 === j) return 3;
  if (i % 2 === j % 2 && Math.abs(i - j) === 6) return 1;
  if (ea === eb) return 2;
  if ((ea + 1) % 5 === eb) return 3;
  if ((eb + 1) % 5 === ea) return 2;
  return 1;
}
export const plazaName = v => [...text(v, 12).replace(/[~#]/g, '')].join('');
/** one phone's word to a room → { status, body }. room = { people: Map, events: [], n, cool: Map }; d = the phone's json (or null to only look) */
export function plazaStep(room, d, now = Date.now()) {
  const { people, events } = room;
  for (const [k, p] of people) if (now - p.at > PLAZA_TTL) people.delete(k);
  while (events.length && now - events[0].t > PLAZA_KEEP) events.shift();
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  if (d.id !== undefined) {
    if (typeof d.id !== 'string' || !PLAZA_ID_RE.test(d.id)) return { status: 400, body: { error: 'bad id' } };
    if (typeof d.stem !== 'string' || d.stem.length !== 1 || !STEMS.includes(d.stem)) return { status: 400, body: { error: 'bad stem' } };
    if (!people.has(d.id) && people.size >= PLAZA_MAX) return { status: 503, body: { error: 'the plaza is full' } };
    const p = people.get(d.id) || { id: d.id, qi: 0 }, num = (v, f) => Number.isFinite(Number(v)) ? Math.min(1, Math.max(0, Number(v))) : f;
    Object.assign(p, { stem: d.stem, name: plazaName(d.name), x: num(d.x, .5), z: num(d.z, .5), face: d.face === -1 ? -1 : 1, at: now });
    people.set(d.id, p);
    const act = d.act;
    if (act && typeof act === 'object' && act.kind === 'heal' && typeof act.to === 'string' && act.to !== d.id && people.has(act.to) && now - (room.cool.get(d.id) || 0) >= PLAZA_COOL) {
      room.cool.set(d.id, now); room.n += 1; const q = people.get(act.to), power = giftPower(d.stem, q.stem); q.qi += power;
      events.push({ n: room.n, t: now, kind: 'heal', from: d.id, to: act.to, stem: d.stem, power });
    }
  }
  const since = Number.isFinite(Number(d.since)) ? Number(d.since) : 0;
  const out = [...people.values()].map(p => ({ id: p.id, stem: p.stem, name: p.name, x: p.x, z: p.z, face: p.face, qi: p.qi }));
  return { status: 200, body: { t: now, n: room.n, people: out, events: events.filter(e => e.n > since) } };
}
