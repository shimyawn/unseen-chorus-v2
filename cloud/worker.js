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
//   GET /health             → (8 Dec) { ok, until, closed, holdMin, writable } — no key, no token; scripts/qi-status.py asks it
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

import {
  KEY_RE, STEMS, MAX_PHOTO, MAX_RECORD, RELATIONS, DEFAULT_UNTIL, RATE_WINDOW, RATE_MAX, REWRITE_MIN, MAX_VISITS, VID_RE, hits, notYetLimited, notYet, BASE_HEADERS, today, holdMin, uploadedMs, enc, text, isDate, cleanRecord, sha256hex, sameText, origins, reply, limited, miss, readLimited, listAll, vidOf, claim, sweep,
} from './record-lib.js';
import { plazaStep } from './record-lib.js';


const service = {
  async scheduled(_event, env, ctx) { ctx.waitUntil(sweep(env)); },

  // 8 Dec: an unexpected failure (R2 busy, a bad object) answers 503 in JSON with the page's CORS header, never Cloudflare's own
  // error page: the phone then shows "trying again" and the exhibition computer keeps the upload and retries (5xx = retry)
  async fetch(req, env) {
    try { return await service.handle(req, env); }
    catch (err) {
      const origin = req.headers.get('Origin'), cors = origin && origins(env).includes(origin) ? origin : null;
      console.error('record service error', err && err.name);   // the name only: a message could carry an object name
      return reply(503, { error: 'try again' }, { 'Retry-After': '30' }, cors);
    }
  },

  async handle(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin'), allowed = origins(env);
    let cors = null;
    if (origin) { if (!allowed.includes(origin)) return reply(403, { error: 'origin not allowed' }); cors = origin; }
    if (req.method === 'OPTIONS') {
      if (!cors) return reply(403, { error: 'origin not allowed' });
      return reply(204, null, { 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '600' }, cors);
    }
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    const auth = req.headers.get('Authorization') || '', token = String(env.QI_CLOUD_TOKEN || '');
    const authed = token.length >= 16 && auth.startsWith('Bearer ') && sameText(auth.slice(7), token);
    // 8 Dec (QA): limits never stand in front of a record that exists (a venue NATs hundreds of phones behind one address)
    const slow = () => reply(429, { error: 'too many requests' }, { 'Retry-After': '60' }, cors);
    const strict = !authed && limited(ip);                               // what no page sends: unknown paths, bad keys, unauthorised writes
    const notFound = body => { if (strict) return slow(); miss(ip); return reply(404, body, {}, cors); };
    const notYetFound = body => { if (notYetLimited(ip)) return slow(); notYet(ip); return reply(404, body, {}, cors); };   // a waiting phone

    // 8 Dec: is the service up, and is it set up to take writes? (scripts/serve.py /api/health?probe=1). Nothing private in it.
    if (url.pathname === '/health') {
      if (req.method !== 'GET') return reply(405, { error: 'method not allowed' }, {}, cors);
      const until = isDate(env.QI_UNTIL) ? env.QI_UNTIL : DEFAULT_UNTIL;
      return reply(200, { ok: true, until, closed: today() > until, holdMin: holdMin(env), writable: token.length >= 16 && !!env.REC }, {}, cors);
    }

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

    // 11 Dec: the plaza (plaza.html) — one Durable Object per room relays where phones stand and the gifts they give.
    // No key, no token, nothing stored: a room forgets a phone 20 s after its last word (record-lib.js plazaStep).
    const pm = /^\/plaza\/([a-z0-9-]{1,16})$/.exec(url.pathname);
    if (pm) {
      if (req.method !== 'POST' && req.method !== 'GET') return reply(405, { error: 'method not allowed' }, {}, cors);
      if (!env.PLAZA) return reply(503, { error: 'the plaza is not set up' }, {}, cors);
      const body = req.method === 'POST' ? await readLimited(req, 2048) : null;
      if (req.method === 'POST' && !body) return reply(413, { error: 'too large' }, {}, cors);
      const res = await env.PLAZA.get(env.PLAZA.idFromName(pm[1])).fetch('https://plaza/step', { method: 'POST', body: body || '{}', headers: { 'Content-Type': 'application/json' } });
      return reply(res.status, await res.json(), {}, cors);
    }

    const m = /^\/r\/([^/]+)(\/photo)?$/.exec(url.pathname);
    if (!m) return notFound({ error: 'not found' });
    const key = m[1], isPhoto = !!m[2];
    if (!KEY_RE.test(key)){ if (strict) return slow(); miss(ip); return reply(400, { error: 'bad key' }, {}, cors); }

    const until = isDate(env.QI_UNTIL) ? env.QI_UNTIL : DEFAULT_UNTIL, closed = today() > until;
    // 6 Dec (Hayeon: "추후 촬영 사진까지 같은 QR에"): one key holds every visit made with that QR. A visit is named by the
    // exhibition computer (?v=, the time it was seated, in ms); each visit has its own record and photo.
    const vq = url.searchParams.get('v'); if (vq !== null && !VID_RE.test(vq)) return reply(400, { error: 'bad visit' }, {}, cors);
    const h = await sha256hex(key), tk = `t/${h}`, kk = `k/${h}`, vid = vq || '0';
    // 7 Dec (Hayeon: "누가 공격하진 않겠지?"): k/<hash> marks a key that was ever written. A read of any other key is answered
    // with one cheap HEAD and never lists the bucket, so guessing addresses costs the account next to nothing.
    const pk = v => `p/${h}/${v}.jpg`, rk = v => `r/${h}/${v}.json`, hk = (v, photo) => `h/${h}/${v}.${photo ? 'jpg' : 'json'}`;
    const liveAll = async () => [...await listAll(env, `r/${h}/`), ...await listAll(env, `p/${h}/`)];

    // DELETE is always allowed, even after the last day: a visitor can always remove what is theirs
    if (req.method === 'DELETE') {
      // 8 Dec: a key that was never written costs one HEAD, counts toward the address's limit like a 404, and still gets its
      // tombstone (an upload may be waiting in the exhibition computer's queue) — so random Deletes cannot run up list calls
      if (!isPhoto && !await env.REC.head(kk)) {
        if (strict) return slow(); miss(ip);
        if (!closed) await env.REC.put(tk, '1', { customMetadata: { until, deletedAt: String(Date.now()) } });
        return reply(200, { ok: true }, {}, cors);
      }
      const all = [...await liveAll(), ...await listAll(env, `h/${h}/`)].map(o => o.key);
      const gone = isPhoto ? all.filter(k => k.endsWith('.jpg') && (vq === null || vidOf(k) === vq)) : all;
      if (gone.length) await env.REC.delete(gone);
      if (!isPhoto) await env.REC.delete(kk);
      if (!isPhoto && !closed) await env.REC.put(tk, '1', { customMetadata: { until, deletedAt: String(Date.now()) } });   // nothing can bring it back
      return reply(200, { ok: true }, {}, cors);
    }
    if (closed) return reply(410, { error: 'the record has been closed after the show' }, {}, cors);

    if (req.method === 'PUT') {
      if (token.length < 16) return reply(503, { error: 'not configured' }, {}, cors);
      if (!authed){ miss(ip); return reply(401, { error: 'not allowed' }, {}, cors); }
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
        await env.REC.put(kk, '', { customMetadata: { until } });
        return reply(200, { ok: true, held: isHeld }, {}, cors);
      }
      const buf = await readLimited(req, MAX_RECORD);
      if (!buf) return reply(413, { error: 'too large' }, {}, cors);
      let data; try { data = JSON.parse(new TextDecoder().decode(buf)); } catch (_) { return reply(400, { error: 'bad json' }, {}, cors); }
      const rec = cleanRecord(data, until);
      if (!rec) return reply(400, { error: 'bad record' }, {}, cors);
      await env.REC.put(target, JSON.stringify(rec), { httpMetadata: { contentType: 'application/json' }, customMetadata: { until: rec.until } });
      await env.REC.put(kk, '', { customMetadata: { until } });
      return reply(200, { ok: true, held: isHeld }, {}, cors);
    }

    if (req.method === 'GET') {
      if (!await env.REC.head(kk)) return notYetFound({ error: 'none' });
      await claim(env, h, holdMin(env));
      const lives = await liveAll(), photos = new Set(lives.filter(o => o.key.endsWith('.jpg')).map(o => vidOf(o.key)));
      if (!lives.length) return notYetFound({ error: 'none' });
      const vids = [...new Set(lives.map(o => vidOf(o.key)))].filter(Boolean).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
      const recs = [];
      for (const v of vids) {
        let r = { v: 1 }; const o = await env.REC.get(rk(v));
        if (o) { try { r = await o.json(); } catch (_) { r = { v: 1 }; } }
        if ((r.until || until) < today()) { await env.REC.delete([...lives.map(x => x.key), kk]); return reply(410, { error: 'deleted after the show' }, {}, cors); }
        recs.push({ ...r, vid: v, photo: photos.has(v) });
      }
      if (isPhoto) {
        const v = vq ?? [...photos].sort((a, b) => Number(a) - Number(b)).pop();
        const o = v !== undefined && await env.REC.get(pk(v));
        if (!o) return notYetFound({ error: 'none' });
        return reply(200, o.body, { 'Content-Type': 'image/jpeg' }, cors);
      }
      // v2: every visit, oldest first; the newest also stands at the top level, as v1 readers expect
      const last = recs[recs.length - 1];
      return reply(200, { ...last, v: 2, visits: recs }, {}, cors);
    }

    return reply(405, { error: 'method not allowed' }, { Allow: 'GET, PUT, DELETE, OPTIONS' }, cors);
  },
};
export default service;

/** one room of the plaza: the people in it and the last two minutes of gifts, in memory (a Durable Object, binding PLAZA) */
export class PlazaRoom {
  constructor() { this.room = { people: new Map(), events: [], n: 0, cool: new Map() }; }
  async fetch(req) {
    let d = null; try { d = await req.json(); } catch (_) { d = null; }
    const r = plazaStep(this.room, d);
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'Content-Type': 'application/json' } });
  }
}
