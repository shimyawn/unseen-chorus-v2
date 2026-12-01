// 氣色 · The Colour of Qi — the record service (docs/FLOW.md §3). A Cloudflare Worker over one private R2 bucket (binding REC).
//
// Each visitor's record is named by the key in their own QR (22 base64url characters, 128 random bits). Holding the key is the
// only way to read or delete a record; only the exhibition computer, with the write token, can put one. There is no listing,
// no public bucket, and objects are stored under sha256(key), so even the bucket's own file names do not carry a key.
//
//   PUT    /r/<key>/photo   image/jpeg ≤ 600 KB   Authorization: Bearer <QI_CLOUD_TOKEN>   (exhibition computer only)
//   PUT    /r/<key>         application/json ≤ 8 KB, same token                           (exhibition computer only)
//   GET    /r/<key>         → the record + photo: true/false, or 404
//   GET    /r/<key>/photo   → the photo
//   DELETE /r/<key>         → removes photo and record at once
//
// env: REC (R2 bucket), QI_CLOUD_TOKEN (secret), QI_ORIGIN (comma list of page origins allowed by CORS), QI_UNTIL (YYYY-MM-DD:
// after this day nothing is written or read; an R2 lifecycle rule deletes the objects themselves — cloud/README.md).
// The rate limit below is best effort (it lives in one isolate's memory); the real one is a Cloudflare rate-limiting rule.

export const KEY_RE = /^[A-Za-z0-9_-]{22}$/;
export const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const MAX_PHOTO = 600 * 1024, MAX_RECORD = 8 * 1024;
// how the other person meets the record's owner, in the owner's words (docs/GLOSSARY.md, Between two; js/record-cloud.js relationWord)
//   feeds = they feed you (生 toward you) · fed = you feed them · sharpens = they sharpen you (剋 toward you) · sharpened = you sharpen them
//   twin = 比和 · union = 合 · wake = 沖 · signature = one of the ten signature pairs
export const RELATIONS = new Set(['feeds', 'fed', 'sharpens', 'sharpened', 'twin', 'union', 'wake', 'signature']);
const DEFAULT_UNTIL = '2027-01-18';
const RATE_WINDOW = 60_000, RATE_MAX = 120;
const hits = new Map();   // ip -> [window start, count]

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

const today = () => new Date().toISOString().slice(0, 10);
const enc = new TextEncoder();

/** a short text: no control characters, no angle brackets, at most n characters */
const text = (v, n) => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()].slice(0, n).join('') : '';
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** the v1 record of docs/FLOW.md §3, keeping only known fields; until is never later than the service's own */
export function cleanRecord(d, until = DEFAULT_UNTIL) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = { v: 1 };
  const at = text(d.at, 40); if (at && !Number.isNaN(Date.parse(at))) out.at = at;
  if (typeof d.stem === 'string' && d.stem.length === 1 && STEMS.includes(d.stem)) out.stem = d.stem;
  const name = text(d.name, 24); if (name) out.name = name;
  if (typeof d.pass === 'string' && /^QI[01]-[0-9A-Za-z%._~-]{1,180}$/.test(d.pass)) out.pass = d.pass;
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

function origins(env) { return String(env.QI_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean); }

function reply(status, body, extra = {}, cors = null) {
  const h = new Headers({ ...BASE_HEADERS, ...extra });
  if (cors) { h.set('Access-Control-Allow-Origin', cors); h.set('Vary', 'Origin'); }
  if (body !== null && typeof body === 'object' && !(body instanceof ArrayBuffer) && !(body instanceof ReadableStream) && !(body instanceof Uint8Array)) {
    h.set('Content-Type', 'application/json; charset=utf-8'); body = JSON.stringify(body);
  }
  return new Response(body, { status, headers: h });
}

function limited(ip, now = Date.now()) {
  const e = hits.get(ip);
  if (!e || now - e[0] > RATE_WINDOW) { hits.set(ip, [now, 1]); if (hits.size > 5000) hits.clear(); return false; }
  e[1]++; return e[1] > RATE_MAX;
}

async function readLimited(req, max) {
  const n = Number(req.headers.get('Content-Length') || 0);
  if (n > max) return null;
  const buf = new Uint8Array(await req.arrayBuffer());
  return buf.byteLength > max ? null : buf;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin'), allowed = origins(env);
    let cors = null;
    if (origin) { if (!allowed.includes(origin)) return reply(403, { error: 'origin not allowed' }); cors = origin; }
    if (req.method === 'OPTIONS') {
      if (!cors) return reply(403, { error: 'origin not allowed' });
      return reply(204, null, { 'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600' }, cors);
    }
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    if (limited(ip)) return reply(429, { error: 'too many requests' }, { 'Retry-After': '60' }, cors);

    const m = /^\/r\/([^/]+)(\/photo)?$/.exec(url.pathname);
    if (!m) return reply(404, { error: 'not found' }, {}, cors);
    const key = m[1], isPhoto = !!m[2];
    if (!KEY_RE.test(key)) return reply(400, { error: 'bad key' }, {}, cors);

    const until = isDate(env.QI_UNTIL) ? env.QI_UNTIL : DEFAULT_UNTIL;
    if (today() > until) return reply(410, { error: 'the record has been closed after the show' }, {}, cors);

    const h = await sha256hex(key), pk = `p/${h}.jpg`, rk = `r/${h}.json`;

    if (req.method === 'PUT') {
      const auth = req.headers.get('Authorization') || '', token = String(env.QI_CLOUD_TOKEN || '');
      if (token.length < 16) return reply(503, { error: 'not configured' }, {}, cors);
      if (!auth.startsWith('Bearer ') || !sameText(auth.slice(7), token)) return reply(401, { error: 'not allowed' }, {}, cors);
      if (isPhoto) {
        const buf = await readLimited(req, MAX_PHOTO);
        if (!buf) return reply(413, { error: 'too large' }, {}, cors);
        if (buf.byteLength < 4 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return reply(415, { error: 'not a jpeg' }, {}, cors);
        await env.REC.put(pk, buf, { httpMetadata: { contentType: 'image/jpeg' }, customMetadata: { until } });
        return reply(200, { ok: true }, {}, cors);
      }
      const buf = await readLimited(req, MAX_RECORD);
      if (!buf) return reply(413, { error: 'too large' }, {}, cors);
      let data; try { data = JSON.parse(new TextDecoder().decode(buf)); } catch (_) { return reply(400, { error: 'bad json' }, {}, cors); }
      const rec = cleanRecord(data, until);
      if (!rec) return reply(400, { error: 'bad record' }, {}, cors);
      await env.REC.put(rk, JSON.stringify(rec), { httpMetadata: { contentType: 'application/json' }, customMetadata: { until: rec.until } });
      return reply(200, { ok: true }, {}, cors);
    }

    if (req.method === 'GET') {
      if (isPhoto) {
        const o = await env.REC.get(pk);
        if (!o) return reply(404, { error: 'none' }, {}, cors);
        if ((o.customMetadata?.until || until) < today()) { await env.REC.delete([pk, rk]); return reply(410, { error: 'deleted after the show' }, {}, cors); }
        return reply(200, o.body, { 'Content-Type': 'image/jpeg' }, cors);
      }
      const [o, p] = await Promise.all([env.REC.get(rk), env.REC.head(pk)]);
      if (!o && !p) return reply(404, { error: 'none' }, {}, cors);
      let rec = { v: 1 };
      if (o) { try { rec = await o.json(); } catch (_) { rec = { v: 1 }; } }
      if ((rec.until || until) < today()) { await env.REC.delete([pk, rk]); return reply(410, { error: 'deleted after the show' }, {}, cors); }
      return reply(200, { ...rec, photo: !!p }, {}, cors);
    }

    if (req.method === 'DELETE') {
      if (isPhoto) { await env.REC.delete(pk); return reply(200, { ok: true }, {}, cors); }
      await env.REC.delete([pk, rk]);
      return reply(200, { ok: true }, {}, cors);
    }

    return reply(405, { error: 'method not allowed' }, { Allow: 'GET, PUT, DELETE, OPTIONS' }, cors);
  },
};
