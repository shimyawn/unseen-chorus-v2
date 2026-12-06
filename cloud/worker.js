// 氣色 · The Colour of Qi — the record service (docs/FLOW.md §3). A Cloudflare Worker over one private R2 bucket (binding REC).
//
// Each visitor's record is named by the key in their own QR (22 base64url characters, 128 random bits). Holding the key is the
// only way to read or delete a record; only the exhibition computer, with the write token, can put one. There is no listing,
// no public bucket, and objects are stored under sha256(key), so even the bucket's own file names do not carry a key.
//
//   (6 Dec) every call takes ?v=<visit>: one key holds up to MAX_VISITS visits, r/<hash>/<visit>.json + p/<hash>/<visit>.jpg
//   PUT    /r/<key>/photo   image/jpeg ≤ 600 KB   Authorization: Bearer <QI_CLOUD_TOKEN>   (exhibition computer only)
//   PUT    /r/<key>         application/json ≤ 8 KB, same token                           (exhibition computer only)
//   GET    /r/<key>         → { visits: [record + vid + photo: true/false, oldest first], ...the newest }, or 404
//   GET    /r/<key>/photo   → the photo of ?v=<visit>, or of the newest visit
//   DELETE /r/<key>         → removes photo and record at once, and leaves a tombstone so nothing can bring them back
//   GET /deleted?since=<ms> → (token only) { recs: [12 hex of each hash deleted since then], now } — the exhibition computer uses it
//                             to delete its own copy of the photo too (scripts/serve.py). No key ever appears in it.
//
// After the security review (2 Dec):
//   - HOLD: a PUT with `X-Qi-Hold: 1` (a visitor who did not arrive with their own QR) is kept under h/<hash>/. The first GET within
//     QI_HOLD_MIN minutes (default 30) CLAIMS it: it moves to the live names. Unclaimed holds are deleted (on read, and hourly by
//     scheduled()). So a visitor who walks off without scanning leaves nothing behind for more than half an hour.
//   - TOMBSTONE: DELETE writes t/<hash>; any later PUT for that hash answers 410 (a queued upload cannot bring a record back).
//   - REWRITE: a visit older than REWRITE_MIN (30) minutes cannot be overwritten (409): a leaked key cannot be used to replace a
//     photo on another person's page. A later visit with the same QR is added beside it (6 Dec), up to MAX_VISITS.
//   - only QI0 passes are kept: a QI1 pass holds the birth pillars, which give back the birth date.
//   - a valid token skips the rate limit; only 404 answers count toward it. DELETE is allowed even after QI_UNTIL.
//   - days are Hong Kong days (UTC+8). scheduled() deletes everything once QI_UNTIL has passed.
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
export const REWRITE_MIN = 30;
export const MAX_VISITS = 12;                 // visits one QR can hold (each: a record and a photo)
export const VID_RE = /^[0-9]{1,16}$/;
const hits = new Map();   // ip -> [window start, count]

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

// a Hong Kong day (UTC+8), so the last day ends at midnight in Hong Kong, not at 08:00
export const today = (now = Date.now()) => new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
const holdMin = env => { const n = Number(env.QI_HOLD_MIN); return Number.isFinite(n) && n > 0 ? n : 30; };
const uploadedMs = o => { const u = o && o.uploaded; return u instanceof Date ? u.getTime() : (u ? Date.parse(u) : 0); };
const enc = new TextEncoder();

/** a short text: no control characters, no angle brackets, at most n characters */
const text = (v, n) => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim()].slice(0, n).join('') : '';
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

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

function origins(env) { return String(env.QI_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean); }

function reply(status, body, extra = {}, cors = null) {
  const h = new Headers({ ...BASE_HEADERS, ...extra });
  if (cors) { h.set('Access-Control-Allow-Origin', cors); h.set('Vary', 'Origin'); }
  if (body !== null && typeof body === 'object' && !(body instanceof ArrayBuffer) && !(body instanceof ReadableStream) && !(body instanceof Uint8Array)) {
    h.set('Content-Type', 'application/json; charset=utf-8'); body = JSON.stringify(body);
  }
  return new Response(body, { status, headers: h });
}

/** is this address over the limit? (only 404 answers are counted, by miss()) */
function limited(ip, now = Date.now()) { const e = hits.get(ip); return !!e && now - e[0] <= RATE_WINDOW && e[1] > RATE_MAX; }
function miss(ip, now = Date.now()) {
  const e = hits.get(ip);
  if (!e || now - e[0] > RATE_WINDOW) { if (hits.size > 5000) hits.clear(); hits.set(ip, [now, 1]); return; }
  e[1]++;
}

async function readLimited(req, max) {
  const n = Number(req.headers.get('Content-Length') || 0);
  if (n > max) return null;
  const buf = new Uint8Array(await req.arrayBuffer());
  return buf.byteLength > max ? null : buf;
}

/** every object under one prefix (a visitor's own folder holds at most MAX_VISITS × 2) */
async function listAll(env, prefix) {
  const out = []; let cursor;
  do { const page = await env.REC.list({ prefix, cursor }); cursor = page.truncated ? page.cursor : undefined; out.push(...page.objects); } while (cursor);
  return out;
}
const vidOf = k => (/\/([0-9]{1,16})\.(?:json|jpg)$/.exec(k) || [])[1];

/** the first read of a held upload within the hold time makes it live; an older hold is deleted */
async function claim(env, h, mins, now = Date.now()) {
  for (const o of await listAll(env, `h/${h}/`)) {
    if (now - uploadedMs(o) > mins * 60_000) { await env.REC.delete(o.key); continue; }
    const got = await env.REC.get(o.key); if (!got) continue;
    const bytes = new Uint8Array(await new Response(got.body).arrayBuffer()), live = (o.key.endsWith('.jpg') ? 'p/' : 'r/') + o.key.slice(2);
    await env.REC.put(live, bytes, { httpMetadata: got.httpMetadata, customMetadata: got.customMetadata }); await env.REC.delete(o.key);
  }
}

/** hourly (wrangler.toml [triggers]): unclaimed holds older than the hold time go; after the last day, everything goes */
export async function sweep(env, now = Date.now()) {
  const until = isDate(env.QI_UNTIL) ? env.QI_UNTIL : DEFAULT_UNTIL, all = today(now) > until, mins = holdMin(env); let removed = 0;
  for (const prefix of all ? ['p/', 'r/', 'h/', 't/'] : ['h/']) {
    let cursor;
    do {
      const page = await env.REC.list({ prefix, cursor }); cursor = page.truncated ? page.cursor : undefined;
      const old = page.objects.filter(o => all || now - uploadedMs(o) > mins * 60_000).map(o => o.key);
      if (old.length) { await env.REC.delete(old); removed += old.length; }
    } while (cursor);
  }
  return removed;
}

export default {
  async scheduled(_event, env, ctx) { ctx.waitUntil(sweep(env)); },

  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin'), allowed = origins(env);
    let cors = null;
    if (origin) { if (!allowed.includes(origin)) return reply(403, { error: 'origin not allowed' }); cors = origin; }
    if (req.method === 'OPTIONS') {
      if (!cors) return reply(403, { error: 'origin not allowed' });
      return reply(204, null, { 'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600' }, cors);
    }
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    const auth = req.headers.get('Authorization') || '', token = String(env.QI_CLOUD_TOKEN || '');
    const authed = token.length >= 16 && auth.startsWith('Bearer ') && sameText(auth.slice(7), token);
    if (!authed && limited(ip)) return reply(429, { error: 'too many requests' }, { 'Retry-After': '60' }, cors);
    const notFound = body => { miss(ip); return reply(404, body, {}, cors); };

    // the exhibition computer asks which visitors deleted their record since its last look, to delete its local photo too
    if (url.pathname === '/deleted'){
      if (req.method !== 'GET') return reply(405, { error: 'method not allowed' }, {}, cors);
      if (!authed) return reply(401, { error: 'unauthorized' }, {}, cors);
      const since = Math.max(0, Number(url.searchParams.get('since')) || 0), now = Date.now(), recs = [];
      let cursor;
      do {
        const page = await env.REC.list({ prefix: 't/', cursor, include: ['customMetadata'] }); cursor = page.truncated ? page.cursor : undefined;
        for (const o of page.objects){ const at = Number(o.customMetadata && o.customMetadata.deletedAt) || uploadedMs(o); if (at >= since) recs.push(o.key.slice(2, 14)); }
      } while (cursor);
      return reply(200, { recs, now }, {}, cors);
    }

    const m = /^\/r\/([^/]+)(\/photo)?$/.exec(url.pathname);
    if (!m) return notFound({ error: 'not found' });
    const key = m[1], isPhoto = !!m[2];
    if (!KEY_RE.test(key)) return reply(400, { error: 'bad key' }, {}, cors);

    const until = isDate(env.QI_UNTIL) ? env.QI_UNTIL : DEFAULT_UNTIL, closed = today() > until;
    // 6 Dec (Hayeon: "추후 촬영 사진까지 같은 QR에"): one key holds every visit made with that QR. A visit is named by the
    // exhibition computer (?v=, the time it was seated, in ms); each visit has its own record and photo.
    const vq = url.searchParams.get('v'); if (vq !== null && !VID_RE.test(vq)) return reply(400, { error: 'bad visit' }, {}, cors);
    const h = await sha256hex(key), tk = `t/${h}`, vid = vq || '0';
    const pk = v => `p/${h}/${v}.jpg`, rk = v => `r/${h}/${v}.json`, hk = (v, photo) => `h/${h}/${v}.${photo ? 'jpg' : 'json'}`;
    const liveAll = async () => [...await listAll(env, `r/${h}/`), ...await listAll(env, `p/${h}/`)];

    // DELETE is always allowed, even after the last day: a visitor can always remove what is theirs
    if (req.method === 'DELETE') {
      const all = [...await liveAll(), ...await listAll(env, `h/${h}/`)].map(o => o.key);
      const gone = isPhoto ? all.filter(k => k.endsWith('.jpg') && (vq === null || vidOf(k) === vq)) : all;
      if (gone.length) await env.REC.delete(gone);
      if (!isPhoto && !closed) await env.REC.put(tk, '1', { customMetadata: { until, deletedAt: String(Date.now()) } });   // nothing can bring it back
      return reply(200, { ok: true }, {}, cors);
    }
    if (closed) return reply(410, { error: 'the record has been closed after the show' }, {}, cors);

    if (req.method === 'PUT') {
      if (token.length < 16) return reply(503, { error: 'not configured' }, {}, cors);
      if (!authed) return reply(401, { error: 'not allowed' }, {}, cors);
      if (await env.REC.head(tk)) return reply(410, { error: 'deleted by the visitor' }, {}, cors);
      const live = isPhoto ? pk(vid) : rk(vid), cur = await env.REC.head(live);
      // REWRITE: a visit older than REWRITE_MIN is not overwritten — a later visit is a new visit, added beside it
      if (cur && Date.now() - uploadedMs(cur) > REWRITE_MIN * 60_000) return reply(409, { error: 'already kept; not rewritten' }, {}, cors);
      const lives = await liveAll(), visits = new Set(lives.map(o => vidOf(o.key)));
      if (!visits.has(vid) && visits.size >= MAX_VISITS) return reply(409, { error: 'this QR holds as many visits as it can' }, {}, cors);
      // a hold for a visitor whose record is already live (claimed) is a live write
      const target = req.headers.get('X-Qi-Hold') === '1' && !lives.length ? hk(vid, isPhoto) : live, isHeld = target !== live;
      if (isPhoto) {
        const buf = await readLimited(req, MAX_PHOTO);
        if (!buf) return reply(413, { error: 'too large' }, {}, cors);
        if (buf.byteLength < 4 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return reply(415, { error: 'not a jpeg' }, {}, cors);
        await env.REC.put(target, buf, { httpMetadata: { contentType: 'image/jpeg' }, customMetadata: { until } });
        return reply(200, { ok: true, held: isHeld }, {}, cors);
      }
      const buf = await readLimited(req, MAX_RECORD);
      if (!buf) return reply(413, { error: 'too large' }, {}, cors);
      let data; try { data = JSON.parse(new TextDecoder().decode(buf)); } catch (_) { return reply(400, { error: 'bad json' }, {}, cors); }
      const rec = cleanRecord(data, until);
      if (!rec) return reply(400, { error: 'bad record' }, {}, cors);
      await env.REC.put(target, JSON.stringify(rec), { httpMetadata: { contentType: 'application/json' }, customMetadata: { until: rec.until } });
      return reply(200, { ok: true, held: isHeld }, {}, cors);
    }

    if (req.method === 'GET') {
      await claim(env, h, holdMin(env));
      const lives = await liveAll(), photos = new Set(lives.filter(o => o.key.endsWith('.jpg')).map(o => vidOf(o.key)));
      if (!lives.length) return notFound({ error: 'none' });
      const vids = [...new Set(lives.map(o => vidOf(o.key)))].filter(Boolean).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
      const recs = [];
      for (const v of vids) {
        let r = { v: 1 }; const o = await env.REC.get(rk(v));
        if (o) { try { r = await o.json(); } catch (_) { r = { v: 1 }; } }
        if ((r.until || until) < today()) { await env.REC.delete(lives.map(x => x.key)); return reply(410, { error: 'deleted after the show' }, {}, cors); }
        recs.push({ ...r, vid: v, photo: photos.has(v) });
      }
      if (isPhoto) {
        const v = vq ?? [...photos].sort((a, b) => Number(a) - Number(b)).pop();
        const o = v !== undefined && await env.REC.get(pk(v));
        if (!o) return notFound({ error: 'none' });
        return reply(200, o.body, { 'Content-Type': 'image/jpeg' }, cors);
      }
      // v2: every visit, oldest first; the newest also stands at the top level, as v1 readers expect
      const last = recs[recs.length - 1];
      return reply(200, { ...last, v: 2, visits: recs }, {}, cors);
    }

    return reply(405, { error: 'method not allowed' }, { Allow: 'GET, PUT, DELETE, OPTIONS' }, cors);
  },
};
