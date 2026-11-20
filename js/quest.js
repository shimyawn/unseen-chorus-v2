// CLOSER — a quest before walking into the world (Hayeon, 20 Nov: "월드 입장하기 전에 과제를 주면 좋겠다 —
// find someone with water aura, who will help you grow up"). One quest per visitor, read from their own chart,
// told on the camera screen (English) as they are asked to walk, and kept on the phone (EN · 中 · 한).
//   grow  the element that feeds yours (生我, 印)            — someone who helps you grow
//   fate  the stem your day stem fuses with (天干合)         — your aura of fate; together a new colour is born
//   need  your useful element (用神)                          — what you are missing
//   light the element yours feeds (我生, 食傷)                — someone you will help to bloom
//   twin  your own element (比和)                             — someone the same colour as you
// Which one: 'need' if the chart has a useful element, else one of the others picked by the visitor's code, so friends get different quests.
import { SAJU } from './saju.js';
import { josa } from './words.js';

const ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
const FEEDS_ME = Object.fromEntries(ELS.map(e => [SAJU.GEN[e], e]));   // the element whose 生 lands on e
const FUSE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };

// how each element looks in the world (the auras' colours there), per language
export const LOOK = {
  en: { wood: 'a green Wood aura', fire: 'a red Fire aura', earth: 'a golden Earth aura', metal: 'a silver Metal aura', water: 'a blue Water aura' },
  ko: { wood: '초록빛 나무(木) 아우라', fire: '붉은 불(火) 아우라', earth: '금빛 흙(土) 아우라', metal: '은빛 쇠(金) 아우라', water: '푸른 물(水) 아우라' },
  zh: { wood: '綠色的木氣', fire: '紅色的火氣', earth: '金黃的土氣', metal: '銀白的金氣', water: '藍色的水氣' },
};
const SPIRIT = {
  en: { 甲: 'a Great Tree', 乙: 'a Vine', 丙: 'a Sun', 丁: 'a Candle', 戊: 'a Mountain', 己: 'a Garden', 庚: 'a Rock', 辛: 'a Jewel', 壬: 'an Ocean', 癸: 'a Raindrop' },
  ko: { 甲: '큰 나무', 乙: '덩굴', 丙: '태양', 丁: '촛불', 戊: '산', 己: '정원', 庚: '바위', 辛: '보석', 壬: '바다', 癸: '빗방울' },
  zh: { 甲: '大樹', 乙: '藤蔓', 丙: '太陽', 丁: '燭火', 戊: '高山', 己: '田園', 庚: '岩石', 辛: '寶石', 壬: '大海', 癸: '雨露' },
};
const EL_HZ = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const T = {
  en: { head: 'Your quest in the world',
    grow: l => [`Find someone with ${l}.`, 'They will help you grow.'],
    fate: (s, h) => [`Find ${s} (${h}).`, 'Your aura of fate — together, a new colour is born.'],
    need: l => [`Find someone with ${l}.`, 'They carry what you are missing.'],
    light: l => [`Find someone with ${l}.`, 'You are the one who helps them bloom.'],
    twin: l => [`Find someone with ${l}, like yours.`, 'Stand together and you will pulse as one.'] },
  ko: { head: '월드에서의 너의 과제',
    grow: l => [`${l}를 가진 사람을 찾아봐.`, '그 사람이 너를 자라게 해 줄 거야.'],
    fate: (s, h) => [`${s}(${h})${josa(s, '을', '를')} 찾아봐.`, '너의 인연의 아우라야. 둘이 만나면 새로운 색이 태어나.'],
    need: l => [`${l}를 가진 사람을 찾아봐.`, '너에게 없는 것을 그 사람이 가지고 있어.'],
    light: l => [`${l}를 가진 사람을 찾아봐.`, '그 사람을 꽃피우게 하는 건 바로 너야.'],
    twin: l => [`너와 같은 ${l}를 가진 사람을 찾아봐.`, '함께 서면 한 박자로 숨 쉬게 될 거야.'] },
  zh: { head: '你在世界裡的任務',
    grow: l => [`去找一位帶著${l}的人。`, '他會幫你長大。'],
    fate: (s, h) => [`去找一位「${s}」（${h}）。`, '那是你的緣分之氣——相遇時，會生出新的顏色。'],
    need: l => [`去找一位帶著${l}的人。`, '你所缺的，正在他身上。'],
    light: l => [`去找一位帶著${l}的人。`, '讓他開花的，正是你。'],
    twin: l => [`去找一位和你一樣帶著${l}的人。`, '站在一起，你們會一同呼吸。'] },
};

const hash = s => { let h = 7; for (const ch of String(s || 'x')) h = (h * 31 + ch.charCodeAt(0)) % 99991; return h; };

/** stem: day stem · chart: optional (useful element) · key: the visitor's code · lang: en | ko | zh
 *  → { kind, el, stem?, head, line, why } */
export function questOf(stem, chart = null, key = '', lang = 'en') {
  if (!SAJU.STEMS.includes(stem)) return null;
  const L = T[lang] ? lang : 'en', me = SAJU.stemEl(stem), useful = chart && SAJU.STEMS.includes(chart.useful) ? SAJU.stemEl(chart.useful) : null;
  const kinds = ['grow', 'fate', 'light', 'twin', 'grow', 'fate'];
  let kind = useful && hash(key) % 3 === 0 ? 'need' : kinds[hash(key + stem) % kinds.length];
  if (kind === 'need' && !useful) kind = 'grow';
  let el, line, why, target = null;
  if (kind === 'fate'){ target = FUSE[stem]; el = SAJU.stemEl(target); [line, why] = T[L].fate(SPIRIT[L][target], target + EL_HZ[el]); }
  else { el = kind === 'grow' ? FEEDS_ME[me] : kind === 'need' ? useful : kind === 'light' ? SAJU.GEN[me] : me; [line, why] = T[L][kind](LOOK[L][el]); }
  return { kind, el, stem: target, head: T[L].head, line, why };
}
