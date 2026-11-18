// CLOSER — Version NEW: why your artwork looks the way it does (Hayeon, 19 Nov: "깔끔하게 개인화되고 추상화된 나만의 예술작품을 즐기는 무드,
// 그리고 그게 왜 그렇게 나왔는지 스토리를 즐길 수 있는 UX 및 내러티브").
// The phone's second plate walks through the artwork one part at a time: that part lights up (js/aura-art.js, art.focus), the rest dims,
// and one or two lines say which part of the saju drew it. Pure: no DOM. storyOf(stem, chart) → [{ focus, title, body, note? }].
import { SAJU } from './saju.js';
import { IMAGE, identityOf, seasonOf, tierOf, monthIndex } from './poems.js';

const EN = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' }, el = s => SAJU.stemEl(s);
const STEM_NAME = s => `${s}${{ wood: '木', fire: '火', earth: '土', metal: '金', water: '水' }[el(s)]}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const list = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const elsOf = stems => list([...new Set(stems.filter(Boolean).map(s => EN[el(s)].toLowerCase()))]);
// one line from 滴天髓 (天干論) for each stem, in English (the hanja stays in the moodboard)
const CLASSIC = { 甲: '“Jia wood reaches the sky.”', 乙: '“Yi wood is soft, a vine that climbs by holding on.”', 丙: '“Bing fire is fierce — the most yang of the ten.”',
  丁: '“Ding fire is soft at its heart.”', 戊: '“Wu earth is solid and heavy, centred and upright.”', 己: '“Ji earth lies low and moist.”', 庚: '“Geng metal is the hardest of the ten.”',
  辛: '“Xin metal is soft, warm and clear.”', 壬: '“Ren water joins the rivers and runs on.”', 癸: '“Gui water is the weakest — and it reaches the heavens.”' };
const DRAWN = { 甲: 'branches that divide and divide again, leaves gathered at the tips', 乙: 'tendrils that wind upward and curl, blossoms that open and close',
  丙: 'a core of light and slow rays turning around it', 丁: 'one flame and a few smaller ones, joined like a constellation', 戊: 'a pyramid of sand, grains sliding down its slopes',
  己: 'raked sand rippling out around stones', 庚: 'crystals of iron, a glint running up each edge', 辛: 'a cut jewel, its facets turning in the light',
  壬: 'lines of water, layer over layer, a swell moving through', 癸: 'rain, and the rings it leaves where it lands' };
const SEASON = { spring: 'blossom and new growth', summer: 'full leaf and a high light', autumn: 'harvest colours, things letting go', winter: 'snow and a low, clear light' };
const NEED = { wood: 'something to grow toward', fire: 'a warmth that wakes you', earth: 'ground to stand on', metal: 'an edge that gives you shape', water: 'a rest that cools and restores' };

export function storyOf(stem, chart = null) {
  if (!SAJU.STEMS.includes(stem)) return [];
  const yang = SAJU.stemYang(stem), id = identityOf(stem, chart), s = seasonOf(chart), tier = tierOf(stem, chart), steps = [];
  const full = !!(chart && chart.year && chart.year[1] && chart.day && chart.day[1] && chart.month && chart.month[1]);
  steps.push({ focus: 'motif', title: cap(IMAGE[stem]),
    body: `At the centre is ${IMAGE[stem]}: ${DRAWN[stem]}. It is there because you were born on a ${yang ? 'yang' : 'yin'} ${EN[el(stem)]} day — ${STEM_NAME(stem)}, the part of a saju that is you.`,
    note: `${CLASSIC[stem]} — Di Tian Sui. ${yang ? 'Yang draws it bold and few.' : 'Yin draws it fine and many.'}` });
  if (s) steps.push({ focus: 'season', title: id.title,
    body: `It is drawn as it is in ${s} — ${SEASON[s]} — because that is the season of the month you were born in.`, note: id.tier });
  else steps.push({ focus: 'season', title: id.title, body: 'Without a birthday, the camera read your colour from what you wore — so it stands in no season, only in its own light.' });
  const ti = chart && chart.term != null ? (Number.isInteger(chart.term) ? chart.term : chart.term.i) : null;
  steps.push({ focus: 'light', title: 'The light',
    body: (Number.isInteger(ti) ? `The colours of the light are those of ${SAJU.TERMS_PLAIN[ti]}, the solar term you were born under. ` : '') + `The ground beneath everything is your own colour, the colour of ${STEM_NAME(stem)}.` });
  if (full) {
    steps.push({ focus: 'sky', title: 'Above', body: `Drifting high above it: ${elsOf(SAJU.HIDDEN[chart.year[1]])} — the year you were born in. Where you come from.` });
    steps.push({ focus: 'orbit', title: 'Around', body: `Circling it, close: ${elsOf(SAJU.HIDDEN[chart.day[1]])} — the branch of your own day, the place kept for whoever stands closest to you.` });
    steps.push({ focus: 'ground', title: 'Below', body: `On the ground: ${elsOf(SAJU.HIDDEN[chart.month[1]])} — your month. The world you grew up in, what you stand on.` });
  } else if (chart && chart.year && chart.month) {
    steps.push({ focus: 'sky', title: 'Above and below', body: `Above it drifts ${elsOf([chart.year[0]])}, the year you were born in; on the ground lies ${elsOf([chart.floor || chart.month[0]])}, your month.` });
  }
  const show = chart && chart.month && SAJU.STEMS.includes(chart.month[0]) ? chart.month[0] : null, need = chart && SAJU.STEMS.includes(chart.useful) ? chart.useful : null;
  if (show || need) steps.push({ focus: 'signs', title: 'Two small signs',
    body: [show ? `Low on the left, a sign of ${EN[el(show)]}: what you show the world.` : '', need ? `High on the right, a small light of ${EN[el(need)]}: what you need — ${NEED[el(need)]}.` : ''].filter(Boolean).join(' ') });
  if (chart && (chart.balance || chart.month)) {
    const b = chart.balance || null, order = ['wood', 'fire', 'earth', 'metal', 'water'];
    let body = 'At the foot, all five elements in one line of colour, each as long as the share you hold of it.';
    if (b) { const most = order.slice().sort((x, y) => (b[y] || 0) - (b[x] || 0))[0], none = order.filter(e => !(b[e] > 0));
      body += ` The longest is ${EN[most]}.` + (none.length ? ` ${list(none.map(e => EN[e]))} ${none.length > 1 ? 'are' : 'is'} missing — which is why it matters who you meet.` : ''); }
    steps.push({ focus: 'line', title: 'Your five elements', body });
  }
  steps.push({ focus: null, title: 'Yours', body: `${id.calling} No one else’s sheet is drawn quite like this: it would take the same year, the same season and the same day.` });
  return steps;
}
