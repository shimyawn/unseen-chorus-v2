// CLOSER — Version NEW: the words that go with the phone's artworks (Hayeon, 13 Nov: "당신은 겨울의 태양입니다. 사람들을 따뜻하게 해주는 게 소명입니다.";
// 19 Nov: "정확하고 문학적이고 개인화된 묘사로 위로 — 바다가 너를 지켜주고 있어, 너는 흙속의 진주야", in English, 繁體中文 and 한국어).
// Who you are = your day stem (日干) seen in the season you were born in (月支): ten images × four seasons, each with its calling.
// Then what surrounds you most (the strongest element in your chart) as an image of you inside it, and who keeps you (用神).
// For two people: what their two day stems do together. The sentences themselves live in js/words.js, per language.
import { SAJU } from './saju.js';
import { W, lang } from './words.js';

const BR = '子丑寅卯辰巳午未申酉戌亥', ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/** the month's index from 寅 (0) to 丑 (11), from any chart the phone may hold: the phone's (with branches), a kept one (term) or a code's (mi) */
export function monthIndex(chart) {
  if (!chart) return null;
  if (Number.isInteger(chart.mi)) return chart.mi;
  if (chart.month && chart.month[1] && BR.includes(chart.month[1])) return (BR.indexOf(chart.month[1]) + 10) % 12;
  const t = chart.term == null ? null : Number.isInteger(chart.term) ? chart.term : chart.term.i;
  return Number.isInteger(t) ? Math.floor(t / 2) : null;
}
export const monthBranch = mi => BR[(mi + 2) % 12];
export function seasonOf(chart) { const mi = monthIndex(chart); return mi == null ? null : SEASONS[Math.floor(mi / 3)]; }
/** 2 = born in your own element's season, 1 = the season feeds you, 0 = you shine against it */
export function tierOf(stem, chart) {
  const mi = monthIndex(chart); if (mi == null) return null;
  const me = SAJU.stemEl(stem), mo = SAJU.BR_EL[monthBranch(mi)];
  return mo === me ? 2 : SAJU.GEN[mo] === me ? 1 : 0;
}
/** the strongest element in the chart: its balance if the phone has it, else counted from the stems and the month's hidden stems */
export function strongestEl(stem, chart) {
  let b = chart && chart.balance ? ELS.map(e => chart.balance[e] || 0) : null;
  if (!b) { b = ELS.map(() => 0); const add = (s, k) => { if (SAJU.STEMS.includes(s)) b[ELS.indexOf(SAJU.stemEl(s))] += k; };
    add(stem, 1); if (chart) { add(chart.month && chart.month[0], 1); add(chart.year && chart.year[0], 1); const mi = monthIndex(chart); if (mi != null) for (const h of SAJU.HIDDEN[monthBranch(mi)]) add(h, .7); } }
  let best = 0; b.forEach((v, i) => { if (v > b[best] + 1e-9) best = i; }); return b[best] > 0 ? ELS[best] : SAJU.stemEl(stem);
}
export const IMAGE = new Proxy({}, { get: (_, s) => W().IMAGE[s] });

/** who you are, in a few lines: { title, calling, surround, guard, season, tier, need } (any but title/calling may be '') */
export function identityOf(stem, chart = null) {
  const w = W(); if (!w.SELF[stem]) return null;
  const s = seasonOf(chart), [title, calling] = w.SELF[stem][s ? SEASONS.indexOf(s) : 4], tier = tierOf(stem, chart);
  const useful = chart && chart.useful && SAJU.STEMS.includes(chart.useful) ? chart.useful : null;
  return { title, calling, season: s, tier: tier == null ? '' : w.TIER[tier], need: useful ? w.needLine(w.NEED[SAJU.stemEl(useful)]) : '',
    surround: chart ? w.SURROUND[stem][strongestEl(stem, chart)] : '', guard: useful ? w.GUARD[useful] : '' };
}

const pairKey = (a, b, table) => table[a + b] ? a + b : table[b + a] ? b + a : null;
/** what two day stems do together, seen from the first person: { type, line, into? } */
export function pairPoem(me, them) {
  const w = W(), o = SAJU.stemRelation(me, them), el = SAJU.stemEl(me), te = SAJU.stemEl(them), sep = lang() === 'en' ? ' ' : (lang() === 'ko' ? ' ' : '');
  if (o.type === '合') return { type: o.type, into: o.into, line: w.FUSE[pairKey(me, them, w.FUSE)] };
  if (o.type === '沖') return { type: o.type, line: w.CLASH[pairKey(me, them, w.CLASH)] };
  if (o.type === '生') { const from = o.from === 'A' ? el : te;
    return { type: o.type, from: o.from, line: w.FEED[from] + sep + (o.from === 'A' ? w.feedMe(w.IMAGE[me], w.IMAGE[them]) : w.feedThem(w.IMAGE[me], w.IMAGE[them])) }; }
  if (o.type === '剋') { const from = o.from === 'A' ? el : te;
    return { type: o.type, from: o.from, line: w.HOLD[from] + sep + (o.from === 'A' ? w.holdMe : w.holdThem) }; }
  return { type: o.type, line: w.SAME[el] };
}
