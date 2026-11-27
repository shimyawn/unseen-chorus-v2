// 氣色 — the pass (27 Nov, docs/QR-FIRST.md): the phone works out the chart from a birthday and carries it to the Aurascope as a short
// QR text. The birthday itself is never in it; nothing goes over a network. me.html writes a pass; the Aurascope will read one.
//   QI1-<year stem, year branch, month stem, month branch, day stem, day branch, season: one base-36 character each>
//      -<five balances × 10, two digits each: wood fire earth metal water><strong 0|1><useful stem 0–9, or x>-<name, URI-encoded>
import { SAJU } from './saju.js';
const S = [...SAJU.STEMS], B = [...SAJU.BRANCHES], ELS = ['wood', 'fire', 'earth', 'metal', 'water'], b36 = n => n.toString(36), un = c => parseInt(c, 36);
export const PASS_VERSION = 'QI1', NAME_MAX = 12;
export const cleanPassName = s => [...String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim()].slice(0, NAME_MAX).join('');
export function encodePass(chart, name = '') { const p = chart.pillars, idx = [S.indexOf(p.year[0]), B.indexOf(p.year[1]), S.indexOf(p.month[0]), B.indexOf(p.month[1]), S.indexOf(p.day[0]), B.indexOf(p.day[1]), chart.term.i];
  if (idx.some(i => i < 0)) return null; const bal = ELS.map(e => String(Math.max(0, Math.min(99, Math.round((chart.balance?.[e] || 0) * 10)))).padStart(2, '0')).join(''), u = S.indexOf(chart.useful);
  return `${PASS_VERSION}-${idx.map(b36).join('')}-${bal}${chart.strong ? 1 : 0}${u < 0 ? 'x' : u}-${encodeURIComponent(cleanPassName(name))}`; }
/** → { stem, name, chart: { pillars, term, balance, strong, useful } } or null if the text is not a pass */
export function decodePass(text) { const m = /^QI1-([0-9a-z]{7})-(\d{10})([01])([0-9x])-(.*)$/.exec(String(text || '').trim()); if (!m) return null;
  const v = [...m[1]].map(un), [ys, yb, ms, mb, ds, db, ti] = v; if ([ys, ms, ds].some(i => !(i >= 0 && i < 10)) || [yb, mb, db].some(i => !(i >= 0 && i < 12)) || !(ti >= 0 && ti < 24)) return null;
  const balance = Object.fromEntries(ELS.map((e, i) => [e, +m[2].slice(i * 2, i * 2 + 2) / 10])); let name = ''; try { name = cleanPassName(decodeURIComponent(m[5])); } catch (_) { return null; }
  return { stem: S[ds], name, chart: { pillars: { year: [S[ys], B[yb]], month: [S[ms], B[mb]], day: [S[ds], B[db]], hour: null }, term: { i: ti, hz: SAJU.TERMS[ti], en: SAJU.TERMS_EN[ti] }, balance, strong: m[3] === '1', useful: m[4] === 'x' ? null : S[+m[4]] } }; }
export const AURA_NAME = { '甲': 'a Great Tree', '乙': 'a Vine in Blossom', '丙': 'the Sun', '丁': 'a Candle Flame', '戊': 'a Mountain', '己': 'a Garden', '庚': 'a Rock', '辛': 'a Jewel', '壬': 'the Ocean', '癸': 'Rain' };
