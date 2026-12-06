// 氣色 — the visitor's record, from the Aurascope (2 Dec, docs/FLOW.md §3).
// The screen never talks to the internet: it hands the photo and the record to its own server (scripts/serve.py), which queues
// them and forwards them to the record service (cloud/worker.js), or keeps them as the service's stand-in. Nothing here throws.
//
//   import { buildRecord, sendRecord, sendPhoto, relationWord } from './record-cloud.js';
//   sendPhoto(key, blob, { vid });                         // the photo at the click (and again with the aura, it replaces it)
//   sendRecord(key, buildRecord({ stem, name, pass, byClothes, with: [{ name, stem, relation }], entered }));
export const QI_UNTIL = '2027-01-18';   // the last day anything is kept: 18 Dec + 31 days (the service and serve.py hold the same)
export const KEY_RE = /^[A-Za-z0-9_-]{22}$/;
const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const RELATIONS = ['feeds', 'fed', 'sharpens', 'sharpened', 'twin', 'union', 'wake', 'signature'];

/** relation(a, b) from js/elements.js, seen by the record's owner `me` → one word of RELATIONS (docs/GLOSSARY.md, Between two)
 *  feeds = the other feeds you · fed = you feed them · sharpens = the other sharpens you · sharpened = you sharpen them */
export function relationWord(rel, me) {
  if (!rel) return null;
  switch (rel.type) {
    case '合': return 'union';
    case 'sig': return 'signature';
    case '沖': return 'wake';
    case '比和': return 'twin';
    case '生': return rel.to === me ? 'feeds' : 'fed';
    case '剋': return rel.to === me ? 'sharpens' : 'sharpened';
    default: return null;
  }
}

/** the local time with its offset, e.g. 2026-12-10T14:03:00+08:00 */
function localIso(d = new Date()) {
  const p = n => String(Math.abs(n)).padStart(2, '0'), off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${off >= 0 ? '+' : '-'}${p(Math.trunc(off / 60))}:${p(off % 60)}`;
}
const short = (v, n) => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim()].slice(0, n).join('') : '';

/** the v1 record of docs/FLOW.md §3 (the server and the service drop anything else) */
export function buildRecord({ stem, name, pass, byClothes, with: others, entered, at } = {}) {
  const r = { v: 1, at: at || localIso() };
  if (typeof stem === 'string' && STEMS.includes(stem) && stem.length === 1) r.stem = stem;
  const n = short(name, 24); if (n) r.name = n;
  // only a clothes pass (QI0) is sent: a birthday pass (QI1) holds the birth pillars, which give back the birth date (security review, 2 Dec)
  if (typeof pass === 'string' && /^QI0-/.test(pass)) r.pass = pass;
  r.byClothes = !!byClothes;
  if (Array.isArray(others) && others.length) {
    r.with = others.slice(0, 3).map(o => ({ ...(short(o?.name, 24) ? { name: short(o.name, 24) } : {}), ...(o?.stem && STEMS.includes(o.stem) ? { stem: o.stem } : {}), ...(RELATIONS.includes(o?.relation) ? { relation: o.relation } : {}) }))
      .filter(o => Object.keys(o).length);
    if (!r.with.length) delete r.with;
  }
  if (typeof entered === 'boolean') r.entered = entered;
  r.until = QI_UNTIL;
  return r;
}

/** → true when the server took it (queued for the cloud, or kept by the stand-in) */
// { hold: true } for a visitor who did not arrive with their own QR: the service keeps it on hold until their phone opens it (docs/FLOW.md §3)
// { vid } names the visit (6 Dec): one QR keeps every visit made with it, each with its own record and photo
export const VID_RE = /^[0-9]{1,16}$/;
const vq = vid => VID_RE.test(String(vid ?? '')) ? `&v=${vid}` : '';
export async function sendRecord(key, record, { hold = false, vid } = {}) {
  try {
    if (!KEY_RE.test(key || '') || !record) return false;
    const res = await fetch(`/api/cloud/record?k=${encodeURIComponent(key)}${hold ? '&hold=1' : ''}${vq(vid)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
    return res.ok;
  } catch (_) { return false; }
}

export async function sendPhoto(key, blob, { hold = false, vid } = {}) {
  try {
    if (!KEY_RE.test(key || '') || !blob) return false;
    const res = await fetch(`/api/cloud/photo?k=${encodeURIComponent(key)}${hold ? '&hold=1' : ''}${vq(vid)}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    return res.ok;
  } catch (_) { return false; }
}
