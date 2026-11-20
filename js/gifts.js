// CLOSER — what each element has to give, and who needs it (Hayeon, 20 Nov: "물 사람이 나무 사람을 만나면 수면 루틴이나 쉬는 방법에 대해
// 질문하고 대화해 보라고 — 그게 나무 사람이 필요한 '물'이니까. 사주 궁합 기반으로 제안을 촘촘하게"). Logic and tables: docs/CHEMISTRY-LOGIC.md.
//   each element = a gift:  木 growth · 火 joy · 土 steadiness · 金 clarity · 水 rest
//   生 (X feeds Y)   Y asks X about X's gift — it is what Y grows on.      X asks Y where that gift goes (Y's own gift).
//   剋 (X shapes Y)  Y asks X about X's gift — it is the shape Y lacks.    X asks Y about Y's gift — the thing X tends to press flat.
//   比和 (same)       both ask the same question and compare answers.
// The stems' own relation (合 沖 …) stays the headline (js/chemistry.js); this is the conversation under it, from the two elements.
import { SAJU } from './saju.js';

export const GIFTS = {
  en: {
    person: { wood: 'the Wood person', fire: 'the Fire person', earth: 'the Earth person', metal: 'the Metal person', water: 'the Water person' },
    gift: { wood: 'growth', fire: 'joy', earth: 'steadiness', metal: 'clarity', water: 'rest' },
    ask: {
      wood: ['What are you starting right now, and how did you begin?', 'How do you keep going when something grows slowly?', 'What was the last thing you learned from scratch?', 'What plan are you most excited about this year?'],
      fire: ['What makes you laugh until it hurts?', 'How do you show someone you like them?', 'What do you do when you want to celebrate?', 'When do you feel most alive?'],
      earth: ['What does your ordinary, good day look like?', 'What do you eat when you need comfort?', 'Which routine holds your week together?', 'Who do you go to when things shake?'],
      metal: ['How do you decide what to say no to?', 'What did you throw away or quit that made life lighter?', 'How do you keep your space or your schedule in order?', 'What is a standard you will not lower?'],
      water: ['What is your sleep routine — what really helps you sleep?', 'How do you rest when you are truly tired?', 'What do you do to let a feeling pass?', 'Where do you go to be quiet?'],
    },
    doIt: {
      wood: 'Start one tiny thing together today — a seed, a sketch, a first page.', fire: 'Do one thing just for fun, with no purpose at all.', earth: 'Share a slow meal, or cook the other\'s comfort food.',
      metal: 'Each pick one thing to drop this month, and say it out loud.', water: 'Do nothing together for ten minutes — tea, a bench, a window.',
    },
    feed: (X, Y, gx) => `${X} feeds ${Y}: the ${gx} one of you has is what the other grows on.`,
    shape: (X, Y, gx) => `${X} gives ${Y} a shape: a little ${gx} is exactly what the other is missing.`,
    same: (X, g) => `You are both ${X}s: the same ${g}, used in two different ways. Compare.`,
    youAsk: 'You ask', theyAsk: 'They ask you', both: 'Ask each other', forYou: (g) => `For you especially: this person carries the ${g} your own chart is asking for.`,
  },
  ko: {
    person: { wood: '나무(木) 사람', fire: '불(火) 사람', earth: '흙(土) 사람', metal: '쇠(金) 사람', water: '물(水) 사람' },
    gift: { wood: '자람', fire: '기쁨', earth: '든든함', metal: '분명함', water: '쉼' },
    ask: {
      wood: ['요즘 새로 시작한 게 뭐야? 어떻게 시작했어?', '천천히 자라는 일을 어떻게 계속해?', '최근에 처음부터 배운 건 뭐야?', '올해 가장 설레는 계획은 뭐야?'],
      fire: ['배 아플 만큼 웃게 되는 건 뭐야?', '좋아하는 마음을 어떻게 표현해?', '축하하고 싶을 때 뭘 해?', '언제 가장 살아 있다고 느껴?'],
      earth: ['너의 평범하고 좋은 하루는 어떤 모습이야?', '위로가 필요할 때 뭘 먹어?', '한 주를 붙잡아 주는 너의 루틴은?', '흔들릴 때 누구를 찾아가?'],
      metal: ['무엇을 거절할지 어떻게 정해?', '버리거나 그만둬서 삶이 가벼워진 건 뭐야?', '공간이나 일정을 어떻게 정돈해?', '절대 낮추지 않는 기준이 있어?'],
      water: ['수면 루틴이 어떻게 돼? 잠드는 데 진짜 도움이 되는 건 뭐야?', '정말 지쳤을 때 어떻게 쉬어?', '감정이 지나가게 두려고 뭘 해?', '조용히 있고 싶을 때 어디로 가?'],
    },
    doIt: {
      wood: '오늘 아주 작은 것 하나를 같이 시작해 봐 — 씨앗, 스케치, 첫 페이지.', fire: '아무 목적 없이, 그냥 재미로 한 가지를 해 봐.', earth: '느린 식사를 함께하거나, 상대의 위로 음식을 만들어 줘.',
      metal: '이번 달 내려놓을 것을 하나씩 정하고 소리 내어 말해 봐.', water: '10분 동안 같이 아무것도 하지 마 — 차 한 잔, 벤치, 창가.',
    },
    feed: (X, Y, gx) => `${X}은 ${Y}을 자라게 해. 한 사람이 가진 '${gx}'이 다른 한 사람이 자라는 데 필요한 바로 그것이야.`,
    shape: (X, Y, gx) => `${X}은 ${Y}에게 모양을 잡아 줘. 약간의 '${gx}'이 다른 한 사람에게 꼭 필요한 거야.`,
    same: (X, g) => `둘 다 ${X}이야. 같은 '${g}'을 서로 다르게 쓰고 있어. 비교해 봐.`,
    youAsk: '네가 물어봐', theyAsk: '상대가 너에게 물어봐', both: '서로에게 물어봐', forYou: g => `특히 너에게: 네 사주가 찾고 있는 '${g}'을 이 사람이 가지고 있어.`,
  },
  zh: {
    person: { wood: '木的人', fire: '火的人', earth: '土的人', metal: '金的人', water: '水的人' },
    gift: { wood: '生長', fire: '喜悅', earth: '安穩', metal: '清晰', water: '休息' },
    ask: {
      wood: ['你最近開始了什麼？是怎麼開始的？', '事情長得很慢時，你怎麼堅持？', '你最近從零學會了什麼？', '今年最讓你期待的計畫是什麼？'],
      fire: ['什麼會讓你笑到肚子痛？', '你怎麼讓一個人知道你喜歡他？', '想慶祝的時候你會做什麼？', '什麼時候你覺得最有活力？'],
      earth: ['你平凡而美好的一天是什麼樣子？', '需要安慰時你吃什麼？', '哪個習慣撐起你的一週？', '動搖的時候你會去找誰？'],
      metal: ['你怎麼決定要拒絕什麼？', '丟掉或放棄什麼之後，生活變輕了？', '你怎麼整理空間或行程？', '你有絕不降低的標準嗎？'],
      water: ['你的睡前習慣是什麼？什麼真的能幫你入睡？', '真的累了的時候，你怎麼休息？', '你怎麼讓一種情緒過去？', '想安靜時你會去哪裡？'],
    },
    doIt: {
      wood: '今天一起開始一件很小的事——一顆種子、一張草圖、第一頁。', fire: '不為任何目的，只為好玩，一起做一件事。', earth: '一起慢慢吃一頓飯，或為對方做他的療癒食物。',
      metal: '各自選一件這個月要放下的事，說出口。', water: '一起什麼都不做十分鐘——一杯茶、一張長椅、一扇窗。',
    },
    feed: (X, Y, gx) => `${X}滋養${Y}：一人擁有的「${gx}」，正是另一人生長所需。`,
    shape: (X, Y, gx) => `${X}為${Y}塑形：一點「${gx}」，正是另一人所缺。`,
    same: (X, g) => `你們都是${X}：同樣的「${g}」，兩種用法。比較看看。`,
    youAsk: '你來問', theyAsk: '對方問你', both: '互相問', forYou: g => `特別給你：你的命盤正在尋找的「${g}」，就在這個人身上。`,
  },
};
const mixh = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };

/** me, them: { stem, key } · myUseful: my chart's useful stem (optional, this phone only) · lang
 *  → { why, mine: { label, to, q }, theirs: { label, to, q }, doIt, forYou } — 'mine' is the question I ask, 'theirs' the one I am asked */
export function giftsOf(me, them, lang = 'en', myUseful = null) {
  const L = GIFTS[lang] || GIFTS.en, em = SAJU.stemEl(me.stem), et = SAJU.stemEl(them.stem), h = [String(me.key || me.stem), String(them.key || them.stem)].sort().join('|');
  const q = (el, salt) => L.ask[el][mixh(h + salt) % L.ask[el].length];
  let why, giver = null;
  if (em === et) why = L.same(L.person[em], L.gift[em]);
  else if (SAJU.GEN[em] === et) { why = L.feed(L.person[em], L.person[et], L.gift[em]); giver = em; }
  else if (SAJU.GEN[et] === em) { why = L.feed(L.person[et], L.person[em], L.gift[et]); giver = et; }
  else if (SAJU.CTRL[em] === et) { why = L.shape(L.person[em], L.person[et], L.gift[em]); giver = em; }
  else { why = L.shape(L.person[et], L.person[em], L.gift[et]); giver = et; }
  const same = em === et;
  const mine = { label: same ? L.both : L.youAsk, about: L.gift[et], q: q(et, same ? 'same' : 'q-' + et) };          // I ask about their element's gift
  const theirs = same ? null : { label: L.theyAsk, about: L.gift[em], q: q(em, 'q-' + em) };
  const needEl = myUseful && SAJU.STEMS.includes(myUseful) ? SAJU.stemEl(myUseful) : null;
  return { why, giver, mine, theirs, doIt: L.doIt[giver || em], forYou: needEl && needEl === et ? L.forYou(L.gift[et]) : '' };
}
