// CLOSER — Version NEW: the permanent link ("Keep forever", Hayeon 9 Nov).
// The gallery's phone page lives on the local Wi-Fi only. This link is a static page (keep.html on GitHub Pages) whose whole state is in the
// URL's #hash: no server, nothing stored anywhere, no expiry, any number of visitors at once.
// What the link holds is only what the picture needs — name, the three stems (day, month, year), the useful stem, the solar term, the stem of
// the ground (the month branch's main hidden stem), the season tier and who they met. No branches and no pillars, so the birthday cannot be
// worked back out of it.
import { SAJU } from './saju.js';

/** where keep.html is published. Override with settings/vnew.keepBase or ?keep= on name.html for a test deployment. */
export const KEEP_BASE = 'https://shimyawn.github.io/closer/keep.html';

const STEMS = '甲乙丙丁戊己庚辛壬癸';
const isStem = s => typeof s === 'string' && s.length === 1 && STEMS.includes(s);
const mainOf = b => SAJU.HIDDEN[b][SAJU.HIDDEN[b].length - 1];
const OUTER = ['合', '生', '剋', '比和', '沖'];
const MAX_MET = 8, NAME_MAX = 24;
const cleanText = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, NAME_MAX);

/** the phone's state (/api/me: { name, stem, chart, met }) → the small object the link carries */
export function keepFrom(m) {
  if (!m || !isStem(m.stem)) return null;
  const c = m.chart && m.chart.day ? m.chart : null, full = !!(c && c.month && c.year && c.month[1]);
  const k = { v: 1, s: m.stem };
  if (m.name) k.n = cleanText(m.name);
  if (full) {
    const floor = mainOf(c.month[1]), me = SAJU.stemEl(c.day[0]), fl = SAJU.stemEl(floor);
    Object.assign(k, { m: c.month[0], y: c.year[0], f: floor, r: fl === me ? 2 : SAJU.GEN[fl] === me ? 1 : 0 });
    if (c.term && Number.isInteger(c.term.i)) k.t = c.term.i;
    if (isStem(c.useful)) k.u = c.useful;
  }
  const met = (Array.isArray(m.met) ? m.met : []).slice(0, MAX_MET).map(x => {
    const o = x.outer || {}, me = x.me || 'A', ex = x.extra || [], gu = ex.filter(e => e.type === '天乙貴人');
    const guard = gu.length === 2 ? 3 : gu.length === 1 ? (gu[0].guard === me ? 1 : 2) : 0;
    return [x.name ? cleanText(x.name) : '', isStem(x.stem) ? x.stem : '', OUTER.indexOf(o.type), o.from ? (o.from === me ? 1 : 0) : -1, o.into || '', guard, ex.some(e => e.type === '三合') ? 1 : 0];
  });
  if (met.length) k.x = met;
  return k;
}

// UTF-8 JSON ↔ base64url (no padding)
export function encodeKeep(k) {
  const bytes = new TextEncoder().encode(JSON.stringify(k)); let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** a hash string → a checked object, or null. Everything is validated: the link is outside input. */
export function decodeKeep(str) {
  try {
    const s = String(str || '').replace(/^#/, '').split('&')[0].replace(/^k=/, ''); if (!s || s.length > 4000) return null;
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))));
    if (!raw || raw.v !== 1 || !isStem(raw.s)) return null;
    const k = { v: 1, s: raw.s };
    if (raw.n) k.n = cleanText(raw.n);
    if (isStem(raw.m) && isStem(raw.y) && isStem(raw.f)) { Object.assign(k, { m: raw.m, y: raw.y, f: raw.f, r: [0, 1, 2].includes(raw.r) ? raw.r : 1 });
      if (Number.isInteger(raw.t) && raw.t >= 0 && raw.t < 24) k.t = raw.t;
      if (isStem(raw.u)) k.u = raw.u; }
    if (Array.isArray(raw.x)) k.x = raw.x.slice(0, MAX_MET).filter(Array.isArray).map(a => [cleanText(a[0]), isStem(a[1]) ? a[1] : '', OUTER[a[2]] ? a[2] : -1,
      [0, 1].includes(a[3]) ? a[3] : -1, ['wood', 'fire', 'earth', 'metal', 'water'].includes(a[4]) ? a[4] : '', [0, 1, 2, 3].includes(a[5]) ? a[5] : 0, a[6] ? 1 : 0]);
    return k;
  } catch (_) { return null; }
}
export const keepLink = (k, base = KEEP_BASE) => base + '#k=' + encodeKeep(k);

/** the kept object → a chart that js/avatar.js and js/reading.js can draw and read (stems only: branches are null) */
export function chartFromKeep(k) {
  if (!k || !k.m) return null;
  const term = k.t != null ? { i: k.t, hz: SAJU.TERMS[k.t], en: SAJU.TERMS_EN[k.t] } : null;
  return { day: [k.s, null], month: [k.m, null], year: [k.y, null], term, useful: k.u || null, floor: k.f, tier: k.r, kept: true };
}
/** the kept meetings → the shape js/reading.js meetLine expects */
export function metFromKeep(k) {
  return (k && k.x || []).map(([name, stem, o, fromMe, into, guard, circle]) => {
    const extra = [];
    if (guard === 3) extra.push({ type: '天乙貴人', guard: 'A' }, { type: '天乙貴人', guard: 'B' });
    else if (guard) extra.push({ type: '天乙貴人', guard: guard === 1 ? 'A' : 'B' });
    if (circle) extra.push({ type: '三合' });
    return { name: name || null, stem: stem || null, me: 'A', outer: { type: OUTER[o] || null, from: fromMe === -1 ? undefined : fromMe ? 'A' : 'B', into: into || undefined }, extra };
  });
}

// ───────── the match code (Hayeon, 13 Nov): five characters on the phone, typed into someone else's phone to see the two auras together ─────────
// It carries three stems only — the day stem (who you are), the month stem (what you show) and the year stem (what you wear) — and one bit that
// tells 寅/卯 from 子/丑 (the month stem and the year stem already fix the month up to that), so the other phone can draw the season you were born in.
// Plus a salt from the visitor's own code (two people with the same stems still get different codes) and a check digit against typos.
// Never a day branch, never a date: the birthday cannot be worked back out of it.
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // 32 characters, no I L O U
const SALT = 1024, CHECK = 13, START = [2, 4, 6, 8, 0];   // 五虎遁: the month stem of 寅 in a year whose stem is 甲己, 乙庚, 丙辛, 丁壬, 戊癸
const sIdx = s => STEMS.indexOf(s), chk = (p, salt) => (p * 7 + salt * 3 + 5) % CHECK;
/** a kept object (keepFrom) and the visitor's seed → 'K7Q2M' */
export function codeFrom(k, seed = 0) {
  if (!k || !isStem(k.s)) return null;
  const late = Number.isInteger(k.t) && Math.floor(k.t / 2) >= 10 ? 1 : 0;
  const p = ((sIdx(k.s) * 11 + (isStem(k.m) ? sIdx(k.m) : 10)) * 11 + (isStem(k.y) ? sIdx(k.y) : 10)) * 2 + late, salt = Math.abs(Math.floor(seed)) % SALT;
  let n = (p * SALT + salt) * CHECK + chk(p, salt), out = '';
  for (let i = 0; i < 5; i++) { out = ALPHA[n % 32] + out; n = Math.floor(n / 32); }
  return out;
}
/** what someone typed → { s, m?, y?, mi? } or null (wrong length, unknown character or a failed check). mi: the month from 寅 (0) to 丑 (11) */
export function codeRead(str) {
  const t = String(str || '').toUpperCase().replace(/[\s·.\-_]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
  if (t.length !== 5) return null;
  let n = 0; for (const ch of t) { const i = ALPHA.indexOf(ch); if (i < 0) return null; n = n * 32 + i; }
  const c = n % CHECK, rest = Math.floor(n / CHECK), salt = rest % SALT, p = Math.floor(rest / SALT);
  if (p >= 2420 || chk(p, salt) !== c) return null;
  const late = p % 2, q = Math.floor(p / 2), d = Math.floor(q / 121), m = Math.floor(q / 11) % 11, y = q % 11, out = { s: STEMS[d] };
  if (m < 10) out.m = STEMS[m]; if (y < 10) out.y = STEMS[y];
  if (m < 10 && y < 10) { const x = (m - START[y % 5] + 10) % 10; if (late && x >= 2) return null; out.mi = x + late * 10; }
  else if (late) return null;
  return out;
}
export const codeShow = c => c ? c.slice(0, 3) + ' ' + c.slice(3) : '';
