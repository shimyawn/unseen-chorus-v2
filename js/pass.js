// 氣色 — the pass (27 Nov, docs/QR-FIRST.md): the phone works out the chart from a birthday and carries it to the Aurascope as a short
// QR text. The birthday itself is never in it; nothing goes over a network. me.html writes a pass; the Aurascope will read one.
//   QI1-<year stem, year branch, month stem, month branch, day stem, day branch, season: one base-36 character each>
//      -<five balances × 10, two digits each: wood fire earth metal water><strong 0|1><useful stem 0–9, or x>-<name, URI-encoded>
import { SAJU } from './saju.js';
const S = [...SAJU.STEMS], B = [...SAJU.BRANCHES], ELS = ['wood', 'fire', 'earth', 'metal', 'water'], b36 = n => n.toString(36), un = c => parseInt(c, 36);
export const PASS_VERSION = 'QI1', NAME_MAX = 12;
export const cleanPassName = s => [...String(s || '').replace(/[\u0000-\u001f\u007f<>~#\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim()].slice(0, NAME_MAX).join('');
export function encodePass(chart, name = '') { const p = chart.pillars, idx = [S.indexOf(p.year[0]), B.indexOf(p.year[1]), S.indexOf(p.month[0]), B.indexOf(p.month[1]), S.indexOf(p.day[0]), B.indexOf(p.day[1]), chart.term.i];
  if (idx.some(i => i < 0)) return null; const bal = ELS.map(e => String(Math.max(0, Math.min(99, Math.round((chart.balance?.[e] || 0) * 10)))).padStart(2, '0')).join(''), u = S.indexOf(chart.useful);
  return `${PASS_VERSION}-${idx.map(b36).join('')}-${bal}${chart.strong ? 1 : 0}${u < 0 ? 'x' : u}-${encodeURIComponent(cleanPassName(name))}`; }
/** → { stem, name, chart: { pillars, term, balance, strong, useful } } or null if the text is not a pass */
export function decodePass(text) { const m = /^QI1-([0-9a-z]{7})-(\d{10})([01])([0-9x])-(.*)$/.exec(String(text || '').trim()); if (!m) return null;
  const v = [...m[1]].map(un), [ys, yb, ms, mb, ds, db, ti] = v; if ([ys, ms, ds].some(i => !(i >= 0 && i < 10)) || [yb, mb, db].some(i => !(i >= 0 && i < 12)) || !(ti >= 0 && ti < 24)) return null;
  const balance = Object.fromEntries(ELS.map((e, i) => [e, +m[2].slice(i * 2, i * 2 + 2) / 10])); let name = ''; try { name = cleanPassName(decodeURIComponent(m[5])); } catch (_) { return null; }
  return { stem: S[ds], name, chart: { pillars: { year: [S[ys], B[yb]], month: [S[ms], B[mb]], day: [S[ds], B[db]], hour: null }, term: { i: ti, hz: SAJU.TERMS[ti], en: SAJU.TERMS_EN[ti] }, balance, strong: m[3] === '1', useful: m[4] === 'x' ? null : S[+m[4]] } }; }
export const AURA_NAME = { '甲': 'a Great Tree', '乙': 'a Vine in Blossom', '丙': 'the Sun', '丁': 'a Candle Flame', '戊': 'a Mountain', '己': 'a Garden', '庚': 'a Rock', '辛': 'a Jewel', '壬': 'the Ocean', '癸': 'Rain' };

// ── One QR (2 Dec, Hayeon: "QR은 하나로", docs/FLOW.md) ──
// The visitor's one QR is a link: <page>#<pass>~<key>. A phone camera opens the visitor's own page; the Aurascope reads the pass
// out of the same text. The key is 128 random bits (22 base64url characters) made when the pass is made: it names the visitor's
// record in the cloud (photo + what happened at the show) and is the only thing that opens it. It is in the fragment (after #),
// so it never reaches a web server's logs. Nothing in it can be guessed from a name, a date or an order of visits.
export const KEY_RE = /^[A-Za-z0-9_-]{22}$/;
export function newKey(){ const b = new Uint8Array(16); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
/** the one QR's text: page + '#' + pass + '~' + key */
export function passUrl(page, pass, key){ return `${page}#${pass}${key ? '~' + key : ''}`; }
/** any QR text (a link to the page, a bare pass, a pass~key) → { pass, key, P } with P = decodePass(pass), or null */
export function readQRText(text){ const s = String(text || '').trim(), h = s.includes('#') ? s.slice(s.indexOf('#') + 1) : s;
  const RE = /(QI1-[0-9a-z]{7}-\d{10}[01][0-9x]-[^~\s#]*|QI0-\d-[^~\s#]*)(?:~([A-Za-z0-9_-]{22}))?$/;
  let m = RE.exec(h); if (!m){ try { m = RE.exec(encodeURI(decodeURIComponent(h))); } catch (_) {} } if (!m) return null;
  const P = decodePass(m[1]) || decodeClothesPass(m[1]); return P ? { pass: m[1], key: m[2] || null, P } : null; }
// A visitor who came without a pass is read by the colour of their clothes: only the day stem is known, no chart. The Aurascope
// gives them the same kind of link with QI0-<stem 0–9>-<name>. On their page they can add a birthday later (the key stays the same).
export function encodeClothesPass(stem, name = ''){ const i = S.indexOf(stem); return i < 0 ? null : `QI0-${i}-${encodeURIComponent(cleanPassName(name))}`; }
export function decodeClothesPass(text){ const m = /^QI0-(\d)-(.*)$/.exec(String(text || '').trim()); if (!m) return null; let name = '';
  try { name = cleanPassName(decodeURIComponent(m[2])); } catch (_) { return null; } return { stem: S[+m[1]], name, chart: null, byClothes: true }; }
