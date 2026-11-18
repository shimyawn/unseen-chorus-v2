// CLOSER — Version NEW: why your artwork looks the way it does (Hayeon, 19 Nov: "깔끔하게 개인화되고 추상화된 나만의 예술작품을 즐기는 무드,
// 그리고 그게 왜 그렇게 나왔는지 스토리를 즐길 수 있는 UX 및 내러티브"; in English, 繁體中文 and 한국어 — js/words.js).
// The phone's second plate walks through the artwork one part at a time: that part lights up (js/aura-art.js, art.focus), the rest dims,
// and one or two lines say which part of the saju drew it. Pure: no DOM. storyOf(stem, chart) → [{ focus, title, body, note? }].
import { SAJU } from './saju.js';
import { identityOf, seasonOf, strongestEl } from './poems.js';
import { W, lang } from './words.js';

const el = s => SAJU.stemEl(s);
const STEM_NAME = s => `${s}${{ wood: '木', fire: '火', earth: '土', metal: '金', water: '水' }[el(s)]}`;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

export function storyOf(stem, chart = null) {
  if (!SAJU.STEMS.includes(stem)) return [];
  const w = W(), S = w.S, yang = SAJU.stemYang(stem), id = identityOf(stem, chart), s = seasonOf(chart), steps = [];
  const elsOf = stems => w.list([...new Set(stems.filter(Boolean).map(x => w.EL[el(x)]))]);
  const full = !!(chart && chart.year && chart.year[1] && chart.day && chart.day[1] && chart.month && chart.month[1]);
  steps.push({ focus: 'motif', title: cap(w.IMAGE[stem]), body: S.motif(w.IMAGE[stem], w.DRAWN[stem], w.YANG[yang ? 1 : 0], w.EL[el(stem)], STEM_NAME(stem)),
    note: lang() === 'zh' ? `${w.CLASSIC[stem]}——${w.classicSrc}。${yang ? w.boldFew : w.fineMany}` : `${w.CLASSIC[stem]} — ${w.classicSrc}. ${yang ? w.boldFew : w.fineMany}` });
  steps.push(s ? { focus: 'season', title: id.title, body: S.season(w.SEASON_NAME[s], w.SEASON_DESC[s]), note: id.tier } : { focus: 'season', title: id.title, body: S.noSeason });
  const ti = chart && chart.term != null ? (Number.isInteger(chart.term) ? chart.term : chart.term.i) : null;
  steps.push({ focus: 'light', title: S.lightT, body: S.light(Number.isInteger(ti) ? w.TERM[ti] : '', STEM_NAME(stem)) });
  if (full) {
    steps.push({ focus: 'sky', title: S.skyT, body: S.sky(elsOf(SAJU.HIDDEN[chart.year[1]])) });
    steps.push({ focus: 'orbit', title: S.orbitT, body: S.orbit(elsOf(SAJU.HIDDEN[chart.day[1]])) });
    steps.push({ focus: 'ground', title: S.groundT, body: S.ground(elsOf(SAJU.HIDDEN[chart.month[1]])) });
  } else if (chart && chart.year && chart.month && SAJU.STEMS.includes(chart.year[0])) {
    steps.push({ focus: 'sky', title: S.bothT, body: S.both(elsOf([chart.year[0]]), elsOf([chart.floor || chart.month[0]])) });
  }
  // what surrounds you, as an image of you inside it (Hayeon: "너는 흙 속의 진주야")
  if (id.surround) steps.push({ focus: 'motif', title: S.surroundT(w.EL[strongestEl(stem, chart)]), body: id.surround });
  const show = chart && chart.month && SAJU.STEMS.includes(chart.month[0]) ? chart.month[0] : null, need = chart && SAJU.STEMS.includes(chart.useful) ? chart.useful : null;
  if (show || need) steps.push({ focus: 'signs', title: S.signsT, body: [show ? S.show(w.EL[el(show)]) : '', need ? S.need(w.EL[el(need)], w.NEED_SHORT[el(need)]) : ''].filter(Boolean).join(lang() === 'zh' ? '' : ' ') });
  // who keeps you (Hayeon: "바다가 너를 지켜주고 있어")
  if (id.guard) steps.push({ focus: 'signs', title: S.keepT, body: id.guard });
  if (chart && (chart.balance || chart.month)) {
    const b = chart.balance || null, order = ['wood', 'fire', 'earth', 'metal', 'water'];
    let body = S.line;
    if (b) { const most = order.slice().sort((x, y) => (b[y] || 0) - (b[x] || 0))[0], none = order.filter(e => !(b[e] > 0));
      body += S.most(w.EL[most]) + (none.length ? S.missing(w.list(none.map(e => w.EL[e])), none.length > 1) : ''); }
    steps.push({ focus: 'line', title: S.lineT, body });
  }
  steps.push({ focus: null, title: S.yoursT, body: S.yours(id.calling) });
  return steps;
}
