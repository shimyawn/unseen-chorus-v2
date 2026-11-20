// CLOSER — why your figure looks the way it does (20 Nov): the story plate, told for the figure of light (js/figure.js).
// One part lit at a time (focus): form → grad → lay → edge → core → pool → sheet, then what surrounds you, who keeps you, and yours.
import { SAJU } from './saju.js';
import { identityOf, strongestEl } from './poems.js';
import { W, lang } from './words.js';

const HZ = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const T = {
  en: {
    form: { wood: ['A tree, standing', 'Wood is straight (直): a column that widens as it rises, with blunt arms reaching out like boughs.'], fire: ['A flame', 'Fire is pointed (尖): wide below, one tip above, small tongues flickering out on every side.'],
      earth: ['A mound of earth', 'Earth is square and low (方): a broad mound, with grains gathering around it.'], metal: ['A perfect round', 'Metal is round (圓): complete, with nothing to add.'], water: ['A drop, going somewhere', 'Water curves (曲): a drop that leans the way it is headed, smaller drops trailing behind.'] },
    formWhy: (stem, yang) => ` Your body takes this form because you were born on a ${stem} day — the part of a saju that is you. ${yang ? 'Yang: it stands large and upright.' : 'Yin: it is smaller, and leans a little.'}`,
    gradT: 'Three colours, bottom to top', grad: (m, d, y) => `From your feet upward: ${m}, the month you were born in — the ground you stand on. Then ${d}, your own day. Then ${y}, your year — where you come from.`,
    gradNo: 'Without a birthday, the camera read one colour from what you wore — so your body is painted in that colour alone.',
    layT: 'How the colour is laid', layYang: 'Yang light travels straight: your colours rise in bands, from the ground to the sky.', layYin: 'Yin light gathers: your colours spread in rings, from the chest outward.',
    edgeT: 'Your edge', strong: 'Your own element is strong in your chart, so your edge is drawn in steps, like the contour lines of a mountain.', gentle: 'Your own element is gentle in your chart, so your edge is one soft breath of light.',
    coreT: 'The light in your chest', core: (el, n) => `A small ${el} light: what your chart needs most — ${n}. It is what keeps you.`,
    poolT: 'The pool of light you stand in', pool: (term, n) => `${term ? `Its colours are those of ${term}, the solar term you were born under. ` : ''}It has ${n} ring${n > 1 ? 's' : ''} — one for each of the five elements present in your chart.`,
    sheetT: 'The colour behind you', sheet: 'The whole sheet is your own colour with a touch of your season: beside someone else, two sheets read as two clearly different colours.',
    surroundT: el => `Held by ${el.toLowerCase()}`, keepT: 'Who keeps you', yoursT: 'Yours', yours: c => `${c} It would take the same year, the same season and the same day to paint this figure again.`,
  },
  ko: {
    form: { wood: ['서 있는 나무', '나무는 곧아(直). 위로 갈수록 넓어지는 기둥에서 뭉툭한 팔이 가지처럼 뻗어 나와.'], fire: ['불꽃', '불은 뾰족해(尖). 아래가 넓고 위가 하나의 끝으로 모이고, 작은 불꽃 혀들이 사방으로 일렁여.'],
      earth: ['흙 둔덕', '흙은 네모나고 낮아(方). 넓은 둔덕 주위로 알갱이들이 모여들어.'], metal: ['완전한 원', '쇠는 둥글어(圓). 더할 것이 없는 온전한 모양.'], water: ['어딘가로 가는 물방울', '물은 굽이쳐(曲). 가려는 쪽으로 기운 물방울 뒤로 작은 방울들이 따라와.'] },
    formWhy: (stem, yang) => ` 네가 ${stem}의 날에 태어났기 때문에 몸이 이 모양이야 — 사주에서 바로 '너'를 뜻하는 자리. ${yang ? '양(陽)이라 크고 곧게 서 있어.' : '음(陰)이라 조금 작고, 살짝 기울어 있어.'}`,
    gradT: '아래에서 위로, 세 가지 색', grad: (m, d, y) => `발끝에서부터: ${m}, 네가 태어난 달 — 네가 디디고 선 땅. 그다음 ${d}, 너의 날. 그다음 ${y}, 네가 태어난 해 — 네가 온 곳.`,
    gradNo: '생일 없이, 카메라가 네 옷에서 색 하나를 읽었어. 그래서 네 몸은 그 한 가지 색으로 칠해졌어.',
    layT: '색을 칠하는 방식', layYang: '양의 빛은 곧게 가. 네 색들은 땅에서 하늘로, 띠를 이루며 올라가.', layYin: '음의 빛은 모여들어. 네 색들은 가슴에서 바깥으로, 고리를 이루며 번져.',
    edgeT: '너의 가장자리', strong: '네 사주에서 너의 기운이 강해서, 가장자리가 산의 등고선처럼 여러 단으로 그려졌어.', gentle: '네 사주에서 너의 기운이 여려서, 가장자리가 한 겹의 부드러운 빛으로 그려졌어.',
    coreT: '가슴 속의 빛', core: (el, n) => `작은 ${el}의 빛. 네 사주가 가장 필요로 하는 것 — ${n}. 이 빛이 너를 지켜 줘.`,
    poolT: '네가 서 있는 빛의 웅덩이', pool: (term, n) => `${term ? `이 색은 네가 태어난 절기, ${term}의 색이야. ` : ''}고리는 ${n}개 — 네 사주에 들어 있는 오행의 수만큼.`,
    sheetT: '네 뒤의 색', sheet: '종이 전체는 너의 색에 네 계절이 살짝 섞인 색이야. 다른 사람 옆에 놓으면, 두 장은 분명히 다른 두 색으로 보여.',
    surroundT: el => `${el}에 안긴 너`, keepT: '너를 지켜 주는 것', yoursT: '너의 것', yours: c => `${c} 이 모습을 다시 그리려면 같은 해, 같은 계절, 같은 날이 필요해.`,
  },
  zh: {
    form: { wood: ['一棵站著的樹', '木是直的（直）：一根越往上越寬的柱，鈍鈍的手臂像枝椏一樣伸出。'], fire: ['一簇火焰', '火是尖的（尖）：下寬上尖，小小的火舌向四方閃動。'],
      earth: ['一座土丘', '土是方而低的（方）：寬闊的土丘，四周聚著細粒。'], metal: ['一個圓', '金是圓的（圓）：完整，無可增添。'], water: ['一滴有方向的水', '水是曲的（曲）：一滴朝著去向傾斜的水，身後跟著更小的水珠。'] },
    formWhy: (stem, yang) => `因為你生在${stem}日——八字裡代表「你」的那個位置——身體才是這個形狀。${yang ? '陽：站得高大而筆直。' : '陰：小一些，微微傾斜。'}`,
    gradT: '由下而上，三種顏色', grad: (m, d, y) => `從腳往上：${m}，你出生的月——你所站立的土地。接著是${d}，你自己的日。再來是${y}，你的年——你從哪裡來。`,
    gradNo: '沒有生日時，鏡頭從你的衣著讀出一種顏色，所以你的身體只用那一種顏色。',
    layT: '顏色的畫法', layYang: '陽的光直行：你的顏色成帶，從地升向天。', layYin: '陰的光聚攏：你的顏色成環，從胸口向外暈開。',
    edgeT: '你的邊緣', strong: '你命盤中自身的氣很強，所以邊緣像山的等高線一樣層層疊起。', gentle: '你命盤中自身的氣柔和，所以邊緣是一層柔軟的光。',
    coreT: '胸口的光', core: (el, n) => `一點小小的${el}之光：你的命盤最需要的——${n}。它守護著你。`,
    poolT: '你腳下的光池', pool: (term, n) => `${term ? `它的顏色來自你出生的節氣——${term}。` : ''}共有${n}圈——你命盤中有幾種五行，就有幾圈。`,
    sheetT: '你身後的顏色', sheet: '整張紙是你自己的顏色，帶一點你的季節：與別人並排時，兩張紙是兩種分明的顏色。',
    surroundT: el => `被${el}擁抱`, keepT: '誰守護著你', yoursT: '屬於你的', yours: c => `${c}要再畫出這個身影，需要同一年、同一季、同一天。`,
  },
};
const sn = s => `${s}${HZ[SAJU.stemEl(s)]}`;
export function figureStory(stem, chart = null) {
  if (!SAJU.STEMS.includes(stem)) return [];
  const L = T[lang()] || T.en, w = W(), el = SAJU.stemEl(stem), yang = SAJU.stemYang(stem), id = identityOf(stem, chart), steps = [];
  const st = x => Array.isArray(x) && SAJU.STEMS.includes(x[0]) ? x[0] : null, mo = chart && (st(chart.month) || (chart.pillars && chart.pillars.month[0])), yr = chart && (st(chart.year) || (chart.pillars && chart.pillars.year[0]));
  steps.push({ focus: 'form', title: L.form[el][0], body: L.form[el][1] + L.formWhy(sn(stem), yang) });
  steps.push({ focus: 'grad', title: L.gradT, body: mo && yr ? L.grad(sn(mo), sn(stem), sn(yr)) : L.gradNo, note: id.title });
  steps.push({ focus: 'lay', title: L.layT, body: yang ? L.layYang : L.layYin });
  steps.push({ focus: 'edge', title: L.edgeT, body: chart && chart.strong ? L.strong : L.gentle });
  const need = chart && SAJU.STEMS.includes(chart.useful) ? chart.useful : null;
  if (need) steps.push({ focus: 'core', title: L.coreT, body: L.core(w.EL[SAJU.stemEl(need)], w.NEED_SHORT[SAJU.stemEl(need)]) });
  const ti = chart && chart.term != null ? (Number.isInteger(chart.term) ? chart.term : chart.term.i) : null, n = chart && chart.balance ? Object.values(chart.balance).filter(v => v > 0).length : [stem, mo, yr].filter(Boolean).map(s => SAJU.stemEl(s)).filter((e, i, a) => a.indexOf(e) === i).length;
  steps.push({ focus: 'pool', title: L.poolT, body: L.pool(Number.isInteger(ti) ? w.TERM[ti] : '', Math.max(1, n)) });
  steps.push({ focus: 'sheet', title: L.sheetT, body: L.sheet });
  if (id.surround) steps.push({ focus: null, title: L.surroundT(w.EL[strongestEl(stem, chart)]), body: id.surround });
  if (id.guard) steps.push({ focus: 'core', title: L.keepT, body: id.guard });
  steps.push({ focus: null, title: L.yoursT, body: L.yours(id.calling) });
  return steps;
}
