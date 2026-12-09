// 氣色 — the blessing (2 Dec, Hayeon: "너는 어느 계절에 태어난 뭐고 그래서 어디랑, 누구랑, 뭐가 너를 지켜주고 있고 응원하고 있어
// ~할수있는힘이있어 … 따뜻하고 사랑스러운 멘트를 음성+자막으로 … 너만의 아우라야"). What the Aurascope says, aloud and in captions,
// after the aura blooms. One script for every way in: a QR with a birthday (the season you were born in), or standing still with no QR
// (the season of the colours you wear — said as "you carry", never as a birth). Pairs get their own script (left, right, the two together).
// Every line has an id; scripts/bless-voice.py speaks them all once (Kokoro, the pre-show's voice) into assets/bless/<id>.m4a.

import { COPY } from './copy.js';

const S = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const EL = { 甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth', 己: 'earth', 庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water' };
const NOUN = { 甲: 'a great tree', 乙: 'a vine in blossom', 丙: 'the sun', 丁: 'a candle flame', 戊: 'a mountain', 己: 'a garden', 庚: 'a rock', 辛: 'a jewel', 壬: 'the ocean', 癸: 'the rain' };
const EL_SEASON = { wood: 'spring', fire: 'summer', earth: 'the turn of the seasons', metal: 'autumn', water: 'winter' };   // 五行 ↔ 四時
const MOTHER = { wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal' };   // 相生: what feeds you
const EL_NAME = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' };
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const seasonOfTerm = i => SEASONS[Math.floor((((i | 0) % 24) + 24) % 24 / 6)];   // 立春 … 大寒: six terms a season

// where (五方), what keeps you, what you can do — one of each per stem, written for the voice: short, warm, never a fortune
const PLACE = {
  甲: 'The east is your side of the sky. Every morning starts there for you.',
  乙: 'The east wind is on your side — soft, and green.',
  丙: 'The south is warm because of you.',
  丁: 'The south is where your little light gathers.',
  戊: 'You stand in the middle of everything, where all the roads meet.',
  己: 'You are the middle ground — the place everyone stands on.',
  庚: 'The west is yours, where the evening light turns gold.',
  辛: 'The west wind brings you clear skies.',
  壬: 'The north is your side of the world — deep, and calm.',
  癸: 'The north sends you its quiet.' };
const GUARD = {
  甲: 'Deep roots are keeping you safe, even when the wind is loud.',
  乙: 'What you lean on is leaning on you too. You are held.',
  丙: 'Your own light keeps the dark away.',
  丁: 'Cupped hands are around you, keeping out the wind.',
  戊: 'Your stillness keeps you. Storms pass; you stay.',
  己: 'Soft ground is the strongest kind. It holds everything you plant.',
  庚: 'Your edges keep safe the things you love.',
  辛: 'What was hard only made you shine.',
  壬: 'Your depth keeps you safe. Storms only touch the surface.',
  癸: 'Every small drop of you is held by the sky.' };
const POWER = {
  甲: 'You have the strength to stand tall, so others can rest in your shade.',
  乙: 'You have the power to find a way around anything — and bloom there.',
  丙: 'You have the power to make a whole room brighter, just by walking in.',
  丁: 'You have the power to light the one corner nobody else can see.',
  戊: 'You have the power to be the place people come home to.',
  己: 'You have the power to help others grow — and to grow with them.',
  庚: 'You have the power to say the true thing, gently, when it matters.',
  辛: 'You have the power to notice the beautiful thing everyone else walks past.',
  壬: 'You have the power to hold a great deal, and still move forward.',
  癸: 'You have the power to make things grow, without anyone noticing.' };
const CHEER = el => `Someone with a ${EL_NAME[el]} aura is cheering for you. Find them — they help you grow.`;
const REL = {
  feed: 'One of you quietly feeds the other. Together, you grow.',
  sharpen: 'You sharpen each other — that is how you both shine.',
  twin: 'You are made of the same light. You understand each other without words.',
  union: 'Your two lights meet, and become one new colour.',
  wake: 'You wake each other up. Never a dull moment between you.',
  signature: 'You two are a rare pair. The world has a dance just for you.' };
const SHARED = {
  // (Hayeon, 9 Dec 09:46: "카메라 보이스 더 친절한 멘트 — Hi. I'm AURASCOPE 이런 식으로")
  hello: 'Hi, I’m the Aurascope — I read the colour of your qi. Stay a moment to see your aura.',   // 9 Dec 09:59: no 'there you are'
  hello2: 'Hi, both of you! I’m the Aurascope — I read the colour of your qi. Stay a moment to see your auras.',
  own: 'And this — this is your own aura. Isn’t it lovely?',
  own2: 'These are your own auras — and the light between you.',
  // (Hayeon, 9 Dec 12:08: "this is your aura 할 때 and your auravatar! + 아우라바타 화면 중앙 아래쪽에 뿅 — 월드 속 아우라바타랑 같다는 게 매치가 안 돼서")
  av: 'And this is your Auravatar!',
  // (Hayeon, 9 Dec 22:07: "사람 얼굴 딱 감지되면 도로롱 효과음 + Stand still… or scan your birthday code to the camera")
  greet: 'Stand still for a moment — or show your birthday QR to the camera.',
  av2: 'And these are your Auravatars!',
  left: 'You, on the left —',
  right: 'And you, on the right —',
  photo: 'Let’s keep it. One photo.',
  photo2: 'One photo, together.',
  // (Hayeon, 9 Dec 09:37: "now step this way는 안 어울리니 — photo in your QR page, come back with your friends · your auravatar is on the auraworld, check out behind")
  walk: 'Your photo is waiting on your page. And your Auravatar is going into the world — look behind you. Come back with a friend.',
  walk2: 'Your photos are waiting on your pages. And your Auravatars are going into the world — look behind you. Come back with more friends.' };

// every line the voice must know: id → text
export const LINES = (() => { const L = { ...SHARED };
  S.forEach((s, i) => { for (const se of SEASONS) L[`born_${se}_${i}`] = `You were born in ${se}, and you are ${NOUN[s]}.`;
    L[`carry_${i}`] = `You carry ${EL_SEASON[EL[s]]} in you. You are ${NOUN[s]}.`;
    L[`place_${i}`] = PLACE[s]; L[`guard_${i}`] = GUARD[s]; L[`power_${i}`] = POWER[s]; });
  for (const e of Object.keys(EL_NAME)) L[`cheer_${e}`] = CHEER(e);
  for (const [k, v] of Object.entries(REL)) L[`rel_${k}`] = v;
  for (const k of Object.keys(L)) if (COPY['bless.' + k] && COPY['bless.' + k].en) L[k] = COPY['bless.' + k].en;   // 7 Dec: the copy sheet wins (the voice keeps the old words until scripts/bless-voice.py runs again)
  return L; })();

// the relation words of js/record-cloud.js (feeds, fed, sharpens, …) → the six things the voice can say
const REL_OF = { feeds: 'feed', fed: 'feed', sharpens: 'sharpen', sharpened: 'sharpen', twin: 'twin', union: 'union', wake: 'wake', signature: 'signature' };
const first = r => { const i = S.indexOf(r.stem); return r.chart && r.chart.term ? `born_${seasonOfTerm(r.chart.term.i)}_${i}` : `carry_${i}`; };
const cheerOf = r => { const u = r.chart && r.chart.useful; return `cheer_${u && EL[u] ? EL[u] : MOTHER[EL[r.stem]]}`; };   // 用神 when the chart has one, else what feeds your element

/** the blessing for a session: [{ id, text, who }] — who = index of the person it is about, -1 for both.
 *  rs = the people (left to right), rel = relationWord(...) between rs[0] and rs[1] for a pair. */
export function blessing(rs, rel){
  const step = (id, who = -1) => ({ id, text: LINES[id], who });
  // (7 Dec 21:09, Hayeon: "생일 안 넣고 아우라 감지됐을 때는 … 구체적으로 다 설명해주는 거 필요 없을 듯 — 그냥 이게 네 아우라야!! :)") no birthday: one line
  if (rs.every(r => !r.chart)) return rs.length < 2 ? [step('own', 0), step('av', 0)] : [step('own2', -1), step('av2', -1)];
  if (rs.length < 2){ const r = rs[0], i = S.indexOf(r.stem);
    return [step(first(r), 0), step(`place_${i}`, 0), step(`power_${i}`, 0), step('own', 0), step('av', 0)]; }   // (Hayeon, 8 Dec 17:47: too long) four lines, was six (cheer, guard)
  const [a, b] = rs, ia = S.indexOf(a.stem), ib = S.indexOf(b.stem);
  return [step('left', 0), step(first(a), 0), step('right', 1), step(first(b), 1),   // (8 Dec 17:47) six lines, was eight (the powers)
    step(`rel_${REL_OF[rel] || 'twin'}`, -1), step('own2', -1), step('av2', -1)];
}
export const shared = id => ({ id, text: LINES[id] });
