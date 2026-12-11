// 氣色 — the Plaza's rules (11 Dec, Hayeon: "폰QR로 접속한 사람들은 메타버스 세계관으로 앞뒤로 돌아다니면서 서로 궁합 확인하고
// 자기에게 부여된 스킬로 사람들 서로 힐링시켜주고 다니는"). Pure rules, no page: plaza.html plays them, tests/plaza-rules.test.mjs checks them.
//
//   SKILL   each visitor carries their element's gift (js/gifts.js, docs/CHEMISTRY-LOGIC.md §1): 木 growth · 火 joy · 土 steadiness ·
//           金 clarity · 水 rest. Using it on someone sends them that gift as light.
//   POWER   how much the gift does is the two day stems' relation (the same tables as the wall and the chemistry card):
//           合 fuse 3 · 生 I feed you 3 · 生 you feed me (giving back) 2 · 比和 same element 2 · 剋 either way 1 · 沖 1 (a spark, not a balm)
//   SPIRITS when the plaza is quiet, three spirits keep the visitor company: the one who feeds them (生我), their 合 partner, and a twin —
//           the three people js/quest.js tells a visitor to look for.
//   The server (scripts/serve.py Plaza, cloud/worker.js PlazaRoom) only relays positions and "A gave B a gift" events; every phone
//   works the words and the power out for itself from the two stems, so both phones show the same thing.
import { SAJU } from './saju.js';
import { GIFTS } from './gifts.js';

export const STEMS = '甲乙丙丁戊己庚辛壬癸';
export const ID_RE = /^[A-Za-z0-9_-]{12}$/, ROOM_RE = /^[a-z0-9-]{1,16}$/, NAME_MAX = 12;
export const HEAL_COOL_MS = 6000;      // one gift per sender every 6 s (the server holds the same number)
export const NEAR = .12;               // how close (in plaza widths) two people must stand to read each other / give a gift
export const PLAZA_W = 3;              // the plaza is three screens wide (x in 0…1 of that), z 0 = front … 1 = back

/** the stem's element in the word the gift tables use: wood fire earth metal water */
export const elOf = stem => SAJU.stemEl(stem);
/** the gift this stem carries: { el, word } in the visitor's language (cn falls back to zh) */
export function skillOf(stem, lang = 'en') {
  const L = GIFTS[lang] || GIFTS[lang === 'cn' ? 'zh' : 'en'] || GIFTS.en, el = elOf(stem);
  return { el, word: L.gift[el], person: L.person[el] };
}

/**
 * what a gift from `from` does to `to`: { power 1…3, kind, word }
 *   kind: fuse · feed · back · twin · press · pressed · spark
 */
export function healPower(from, to, lang = 'en') {
  const rel = SAJU.stemRelation(from, to), ef = elOf(from), et = elOf(to), W = WORDS[lang] || WORDS.en;
  let kind;
  if (rel.type === '合') kind = 'fuse';
  else if (rel.type === '沖') kind = 'spark';
  else if (ef === et) kind = 'twin';
  else if (SAJU.GEN[ef] === et) kind = 'feed';
  else if (SAJU.GEN[et] === ef) kind = 'back';
  else if (SAJU.CTRL[ef] === et) kind = 'press';
  else kind = 'pressed';
  const power = { fuse: 3, feed: 3, back: 2, twin: 2, press: 1, pressed: 1, spark: 1 }[kind];
  return { power, kind, word: W.heal[kind], into: rel.into || null };
}

/** the three spirits that keep a lone visitor company: who feeds them, their 合 partner, a twin (the other polarity of their element) */
export function spiritsOf(stem) {
  const i = STEMS.indexOf(stem); if (i < 0) return [];
  const el = elOf(stem), yang = SAJU.stemYang(stem);
  const feederEl = Object.keys(SAJU.GEN).find(k => SAJU.GEN[k] === el), ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
  const feeder = STEMS[ELS.indexOf(feederEl) * 2 + (yang ? 0 : 1)];
  const hap = (i + 5) % 10;                                 // 天干合: 甲己 乙庚 丙辛 丁壬 戊癸 — five apart
  const twin = STEMS[yang ? i + 1 : i - 1];
  return [feeder, STEMS[hap], twin];
}

/** a stable 12-character id for this phone in the plaza (never the record key) */
export function newPlazaId() {
  const b = new Uint8Array(9); crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 12);
}

/** a plaza name: the record's rules (js/pass.js cleanPassName) and at most NAME_MAX characters */
export const cleanName = s => [...String(s || '').replace(/[\u0000-\u001f\u007f<>~#​-‏‪-‮⁠-⁩﻿]/g, '').trim()].slice(0, NAME_MAX).join('');

/** the Korean particle that fits the word's last syllable: jo('하나', '이', '가') → 하나가; a name in another script gets both */
export const jo = (w, a, b) => { const c = String(w || '').charCodeAt(String(w || '').length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : `${a}(${b})`; };

/** the plaza's own words, EN · 한 · 繁 · 简 */
export const WORDS = {
  en: {
    title: 'The Plaza', sub: 'Walk about. Read each other. Give what you carry.',
    here: n => n === 1 ? 'You are alone here — the spirits keep you company.' : `${n} in the plaza`,
    me: 'you', spirit: 'spirit', qi: 'qi', yourSkill: g => `Your gift: ${g}`, give: g => `Give ${g}`, wait: s => `again in ${s} s`,
    tooFar: 'Walk closer to give', gave: (n, g, p) => `You gave ${n} ${g} · +${p}`, got: (n, g, p) => `${n} gave you ${g} · +${p}`,
    reading: 'Between you two', closeSheet: 'Close', move: 'Drag to walk · up and down for far and near', tap: 'Tap someone near you',
    heal: { fuse: 'Fused — a third colour is born', feed: 'You feed them: it lands in full', back: 'Giving back to the one who feeds you', twin: 'Same element: it fits like a glove',
      press: 'You press them: a sharp gift, a little of it goes far', pressed: 'They press you: it takes some work to land', spark: 'A spark, not a balm — it wakes them' },
    sheetSkill: g => `${g}, from you`, nameH: 'Your name in the plaza', go: 'Enter', offline: 'The plaza cannot be reached from here', spirits: 'spirits', anon: 'someone',
  },
  ko: {
    title: '氣의 광장', sub: '돌아다니고, 서로를 읽고, 가진 것을 나눠 줘요.',
    here: n => n === 1 ? '지금은 혼자예요 — 정령들이 곁에 있어요.' : `광장에 ${n}명`,
    me: '나', spirit: '정령', qi: '기운', yourSkill: g => `내 스킬: ${g}`, give: g => `${g} 보내기`, wait: s => `${s}초 뒤에 다시`,
    tooFar: '더 가까이 가야 보낼 수 있어요', gave: (n, g, p) => `${n}에게 ${g}${jo(g, '을', '를')} 보냈어요 · +${p}`, got: (n, g, p) => `${n}${jo(n, '이', '가')} ${g}${jo(g, '을', '를')} 보내 줬어요 · +${p}`,
    reading: '둘 사이', closeSheet: '닫기', move: '끌어서 걷기 · 위아래는 앞뒤', tap: '가까운 사람을 눌러 봐요',
    heal: { fuse: '합 — 둘이 만나 세 번째 색이 태어나요', feed: '내가 채워 주는 사이 — 그대로 다 닿아요', back: '나를 채워 주는 사람에게 돌려주기', twin: '같은 기운 — 꼭 맞게 스며요',
      press: '내가 다듬는 사이 — 날카로운 선물, 조금이면 돼요', pressed: '나를 다듬는 사람 — 닿기까지 힘이 들어요', spark: '충 — 위로보다는 깨움' },
    sheetSkill: g => `${g}, 내가 가진 것`, nameH: '광장에서 쓸 이름', go: '들어가기', offline: '여기서는 광장에 닿을 수 없어요', spirits: '정령', anon: '누군가',
  },
  zh: {
    title: '氣之廣場', sub: '走動，讀彼此，把你帶著的分出去。',
    here: n => n === 1 ? '現在只有你——精靈陪著你。' : `廣場上有 ${n} 人`,
    me: '我', spirit: '精靈', qi: '氣', yourSkill: g => `我的技能：${g}`, give: g => `送出${g}`, wait: s => `${s} 秒後再試`,
    tooFar: '走近一點才能送', gave: (n, g, p) => `你把${g}送給了${n} · +${p}`, got: (n, g, p) => `${n}把${g}送給了你 · +${p}`,
    reading: '你們之間', closeSheet: '關閉', move: '拖曳行走 · 上下是遠近', tap: '點一下身邊的人',
    heal: { fuse: '合——生出第三種顏色', feed: '你滋養對方：完整地送達', back: '回贈滋養你的人', twin: '同一種氣：剛剛好',
      press: '你雕琢對方：鋒利的禮物，一點就夠', pressed: '對方雕琢你：送達要費些力', spark: '沖——不是撫慰，是喚醒' },
    sheetSkill: g => `${g}，你帶著的`, nameH: '在廣場用的名字', go: '進入', offline: '這裡連不上廣場', spirits: '精靈', anon: '某人',
  },
  cn: {
    title: '气之广场', sub: '走动，读彼此，把你带着的分出去。',
    here: n => n === 1 ? '现在只有你——精灵陪着你。' : `广场上有 ${n} 人`,
    me: '我', spirit: '精灵', qi: '气', yourSkill: g => `我的技能：${g}`, give: g => `送出${g}`, wait: s => `${s} 秒后再试`,
    tooFar: '走近一点才能送', gave: (n, g, p) => `你把${g}送给了${n} · +${p}`, got: (n, g, p) => `${n}把${g}送给了你 · +${p}`,
    reading: '你们之间', closeSheet: '关闭', move: '拖拽行走 · 上下是远近', tap: '点一下身边的人',
    heal: { fuse: '合——生出第三种颜色', feed: '你滋养对方：完整地送达', back: '回赠滋养你的人', twin: '同一种气：刚刚好',
      press: '你雕琢对方：锋利的礼物，一点就够', pressed: '对方雕琢你：送达要费些力', spark: '冲——不是抚慰，是唤醒' },
    sheetSkill: g => `${g}，你带着的`, nameH: '在广场用的名字', go: '进入', offline: '这里连不上广场', spirits: '精灵', anon: '某人',
  },
};
