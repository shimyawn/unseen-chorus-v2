// CLOSER — the chemistry of two people, as a small networking tool (Hayeon, 20 Nov: "궁합보기 — 둘의 관계를 표현하는 아트웍,
// 둘이 함께 하면 좋은 활동, 둘이 서로 나누면 좋을 대화용 질문. 다른 사람이랑도 확인해보고 싶도록 경우의 수가 아주 많고 흥미로운 네트워킹 도구").
// From the two day stems: their relation (天干合 fuse · 生 feed · 剋 hold · 沖 spark · 比和 mirror) and their two elements.
// Activities: one for the relation + one from each person's element. Questions: one for the relation + one from each element,
// and a deck to shuffle through. Picks are seeded by both codes (in either order), so both phones show the same thing.
// 5 relations × 15 element pairs × the picks ≈ thousands of different readings. EN · 中 · 한.
import { SAJU } from './saju.js';

const ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
const KIND = { '合': 'fuse', '生': 'feed', '剋': 'hold', '沖': 'spark', '比和': 'mirror' };

const C = {
  en: {
    name: { fuse: 'Fuse', feed: 'Feed', hold: 'Hold', spark: 'Spark', mirror: 'Mirror' },
    gist: { fuse: 'You two make a third colour neither of you has alone.', feed: 'One of you quietly fills the other up.', hold: 'One of you gives the other a shape — a gentle pressure that makes you sharper.',
      spark: 'You pull in opposite directions, and that is where the light comes from.', mirror: 'Same element, same breath: you understand each other without trying.' },
    doH: 'Do this together', askH: 'Ask each other', more: 'Another question', again: 'Try another code',
    act: {
      fuse: ['Make one thing with four hands — a drawing, a dish, a playlist.', 'Plan a day where each of you picks half, and swap without telling.', 'Write a postcard together to someone you both miss.', 'Invent a name for the colour you make together.', 'Cook a dish from each of your hometowns, on one plate.', 'Take one photo together that neither of you would take alone.'],
      feed: ['Teach each other one small skill in ten minutes.', 'Go on a walk where one of you chooses every turn.', 'Share the one book or song that raised you.', 'Treat the other to the food you love most.', 'Spend an hour helping with something the other has put off.', 'Make a list together of what the other is good at.'],
      hold: ['Play a game with a clear winner — then switch sides.', 'Build something with a strict rule: no talking for five minutes.', 'Give each other one honest piece of advice, and one compliment.', 'Climb, hike or run a little further than either of you would alone.', 'Tidy one corner of someone\'s life, together.', 'Make a plan with a deadline, and keep each other to it.'],
      spark: ['Swap your usual Saturday: do each other\'s plan.', 'Go somewhere neither of you has ever been.', 'Debate something silly for five minutes, with full conviction.', 'Dance to a song only one of you likes.', 'Order for each other at a restaurant.', 'Try a sport or a craft that is new to both of you.'],
      mirror: ['Do the same thing side by side, in silence, and compare.', 'Make a time capsule of this year, one item each.', 'Find the thing you both love that nobody else gets.', 'Sit by water or a window and say nothing for a while.', 'Draw each other in two minutes, without looking down.', 'Pick a habit to start together, and check in a week.'],
    },
    elAct: {
      wood: ['plant something and watch it grow', 'walk through a park or a forest', 'visit a botanical garden', 'start a small project you can grow'],
      fire: ['go to a concert or a show', 'cook something spicy', 'watch a sunset or a sunrise', 'go out dancing'],
      earth: ['share a long, slow meal', 'bake bread or make pottery', 'visit a market', 'go on a picnic'],
      metal: ['visit a museum or a gallery', 'cook from a precise recipe', 'clear out and sort one drawer', 'take photos of the city at night'],
      water: ['go swimming or sit by the sea', 'take a long night walk', 'share a bath house or a tea house', 'watch a film and talk till late'],
    },
    q: {
      fuse: ['What would we make if we had one free year?', 'What do you have that you think I don\'t?', 'What is something you have never said out loud?', 'Which memory of yours would you give me if you could?', 'What does home smell like to you?', 'If we were a colour together, what would it be?'],
      feed: ['Who taught you the most, without knowing it?', 'What do you need more of this month?', 'What is something kind someone did that you still remember?', 'What makes you feel looked after?', 'What are you quietly proud of?', 'What would you like to learn next?'],
      hold: ['What is a rule you live by?', 'When did someone\'s honesty change your mind?', 'What are you avoiding right now?', 'What does a good day of work look like for you?', 'What would you do if you weren\'t afraid of failing?', 'What do you wish people were stricter with you about?'],
      spark: ['What is an opinion you hold that most people don\'t?', 'What did you change your mind about this year?', 'What is the most spontaneous thing you have done?', 'What bores you that excites everyone else?', 'Where would you go tomorrow if you could?', 'What is your most unpopular taste in music?'],
      mirror: ['What were you like at ten?', 'What do you do when you need to be alone?', 'Which small ritual keeps you going?', 'What do you hope people notice about you?', 'What is a feeling you can\'t name in your language?', 'When did you last feel completely understood?'],
    },
    elQ: {
      wood: ['What are you growing toward right now?', 'What did you start this year?', 'Who planted something in you?'],
      fire: ['What makes you lose track of time?', 'What are you passionate about that surprises people?', 'When did you last feel truly seen?'],
      earth: ['Where do you feel most at home?', 'Who do you trust without question?', 'What is your comfort food?'],
      metal: ['What have you let go of that made you lighter?', 'What standard do you never lower?', 'What is the most beautiful object you own?'],
      water: ['What do you think about when you can\'t sleep?', 'Which place calms you the most?', 'What memory comes back to you like a wave?'],
    },
    with: (a, b) => `${a}, or ${b}.`,
  },
  ko: {
    name: { fuse: '합(合) — 섞임', feed: '생(生) — 채움', hold: '극(剋) — 다듬음', spark: '충(沖) — 불꽃', mirror: '비화(比和) — 닮음' },
    gist: { fuse: '둘이 만나면, 각자에겐 없던 세 번째 색이 생겨.', feed: '한 사람이 조용히 다른 한 사람을 채워 줘.', hold: '한 사람이 다른 한 사람에게 모양을 잡아 줘 — 서로를 더 단단하게 만드는 부드러운 긴장.',
      spark: '서로 반대 방향으로 당기는데, 바로 거기서 빛이 나.', mirror: '같은 기운, 같은 숨. 애쓰지 않아도 서로를 알아봐.' },
    doH: '둘이 함께 해 봐', askH: '서로에게 물어봐', more: '다른 질문', again: '다른 코드로 해 보기',
    act: {
      fuse: ['네 손으로 하나를 만들어 봐 — 그림, 요리, 플레이리스트.', '하루를 반씩 나눠 계획하고, 서로 몰래 바꿔 봐.', '둘 다 보고 싶은 사람에게 엽서를 함께 써 봐.', '둘이 만드는 색에 이름을 붙여 봐.', '각자의 고향 음식을 한 접시에 담아 봐.', '둘 중 누구도 혼자서는 안 찍었을 사진을 한 장 찍어 봐.'],
      feed: ['10분 동안 서로에게 작은 기술 하나씩 가르쳐 줘.', '한 사람이 모든 갈림길을 정하는 산책을 해 봐.', '나를 키운 책이나 노래 하나를 나눠 봐.', '내가 제일 좋아하는 음식을 상대에게 사 줘.', '상대가 미뤄 둔 일을 한 시간 같이 해 줘.', '상대가 잘하는 것들을 같이 적어 봐.'],
      hold: ['승패가 분명한 게임을 하고, 편을 바꿔 다시 해 봐.', '5분 동안 말 없이 뭔가를 같이 만들어 봐.', '솔직한 조언 하나와 칭찬 하나를 주고받아 봐.', '혼자라면 안 갔을 만큼 조금 더 멀리 걷거나 올라가 봐.', '한 사람의 삶의 한 구석을 같이 정리해 봐.', '마감이 있는 계획을 세우고 서로 지켜 줘.'],
      spark: ['평소의 토요일을 바꿔 봐 — 상대의 계획대로.', '둘 다 한 번도 안 가 본 곳에 가 봐.', '사소한 주제로 5분간 진지하게 토론해 봐.', '한 사람만 좋아하는 노래에 맞춰 춤춰 봐.', '식당에서 서로의 메뉴를 골라 줘.', '둘 다 처음인 운동이나 공예를 해 봐.'],
      mirror: ['같은 일을 나란히, 조용히 하고 나서 비교해 봐.', '올해의 타임캡슐을 만들어 봐 — 하나씩 넣기.', '둘 다 좋아하는데 아무도 이해 못 하는 걸 찾아봐.', '물가나 창가에 앉아 한동안 아무 말도 하지 마.', '2분 동안 아래를 보지 않고 서로를 그려 봐.', '같이 시작할 습관 하나를 정하고 일주일 뒤에 확인해.'],
    },
    elAct: {
      wood: ['뭔가를 심고 자라는 걸 지켜보기', '공원이나 숲을 걷기', '식물원에 가기', '키워 갈 작은 프로젝트 시작하기'],
      fire: ['공연이나 콘서트 보러 가기', '매운 음식 만들어 먹기', '노을이나 해돋이 보기', '춤추러 가기'],
      earth: ['길고 느린 식사 함께하기', '빵 굽기나 도자기 만들기', '시장 구경하기', '소풍 가기'],
      metal: ['미술관이나 박물관 가기', '정확한 레시피대로 요리하기', '서랍 하나를 함께 비우고 정리하기', '밤의 도시 사진 찍기'],
      water: ['수영하거나 바닷가에 앉아 있기', '긴 밤 산책', '목욕탕이나 찻집 가기', '영화 보고 늦게까지 이야기하기'],
    },
    q: {
      fuse: ['우리에게 자유로운 1년이 있다면 뭘 만들까?', '너에게는 있고 나에게는 없다고 생각하는 건 뭐야?', '한 번도 소리 내어 말해 본 적 없는 건 뭐야?', '줄 수 있다면 나에게 주고 싶은 기억은?', '너에게 집은 어떤 냄새야?', '우리가 하나의 색이라면 무슨 색일까?'],
      feed: ['모르는 새 너를 가장 많이 가르친 사람은 누구야?', '이번 달 너에게 더 필요한 건 뭐야?', '아직도 기억나는, 누군가의 다정한 행동은?', '어떨 때 보살핌 받는다고 느껴?', '조용히 자랑스러운 건 뭐야?', '다음에 배우고 싶은 건 뭐야?'],
      hold: ['네가 지키며 사는 규칙 하나는?', '누군가의 솔직함 때문에 생각이 바뀐 적 있어?', '지금 피하고 있는 건 뭐야?', '너에게 좋은 하루의 일은 어떤 모습이야?', '실패가 두렵지 않다면 뭘 할 거야?', '사람들이 너에게 좀 더 엄격했으면 하는 부분은?'],
      spark: ['대부분 사람과 다른 너만의 의견은?', '올해 생각이 바뀐 건 뭐야?', '네가 한 가장 즉흥적인 일은?', '다들 신나는데 너만 지루한 건 뭐야?', '내일 어디든 갈 수 있다면 어디로?', '남들이 이해 못 하는 너의 음악 취향은?'],
      mirror: ['열 살 때 너는 어떤 아이였어?', '혼자 있고 싶을 때 뭘 해?', '너를 버티게 하는 작은 의식은?', '사람들이 너의 어떤 점을 알아봐 줬으면 해?', '말로 이름 붙이기 어려운 감정이 있어?', '마지막으로 완전히 이해받는다고 느낀 건 언제야?'],
    },
    elQ: {
      wood: ['지금 너는 무엇을 향해 자라고 있어?', '올해 새로 시작한 건 뭐야?', '네 안에 무언가를 심어 준 사람은 누구야?'],
      fire: ['시간 가는 줄 모르게 되는 건 뭐야?', '사람들이 놀라는 너의 열정은?', '마지막으로 진짜 나를 봐 준다고 느낀 건 언제야?'],
      earth: ['어디에서 가장 집처럼 편안해?', '의심 없이 믿는 사람은 누구야?', '너의 위로 음식은 뭐야?'],
      metal: ['내려놓고 나서 가벼워진 건 뭐야?', '절대 낮추지 않는 너의 기준은?', '네가 가진 가장 아름다운 물건은?'],
      water: ['잠이 안 올 때 무슨 생각을 해?', '어디에 있으면 가장 마음이 가라앉아?', '파도처럼 다시 밀려오는 기억이 있어?'],
    },
    with: (a, b) => `${a}, 아니면 ${b}.`,
  },
  zh: {
    name: { fuse: '合 — 相融', feed: '生 — 滋養', hold: '剋 — 雕琢', spark: '沖 — 火花', mirror: '比和 — 相似' },
    gist: { fuse: '你們相遇，會生出各自都沒有的第三種顏色。', feed: '其中一人，正靜靜地把另一人填滿。', hold: '其中一人為另一人塑形——一種溫柔的張力，讓彼此更鋒利。',
      spark: '你們往相反的方向拉，光就從那裡來。', mirror: '同樣的氣，同樣的呼吸：不必努力就懂得彼此。' },
    doH: '一起做這件事', askH: '問問彼此', more: '換一個問題', again: '換一個代碼試試',
    act: {
      fuse: ['用四隻手一起做一樣東西——一幅畫、一道菜、一張歌單。', '各自規劃半天，偷偷交換。', '一起寫一張明信片，給你們都想念的人。', '為你們一起調出的顏色取個名字。', '把兩人家鄉的菜放在同一個盤子裡。', '拍一張你們誰都不會獨自拍下的照片。'],
      feed: ['十分鐘內互相教對方一個小技能。', '散步時，由一個人決定每一個轉彎。', '分享一本養大你的書或一首歌。', '請對方吃你最愛的食物。', '花一小時幫對方做一件拖延已久的事。', '一起寫下對方擅長的事。'],
      hold: ['玩一個分得出輸贏的遊戲，然後交換陣營。', '五分鐘不說話，一起做一樣東西。', '互相給一句坦白的建議和一句稱讚。', '一起走得比獨自時更遠一點、更高一點。', '一起整理其中一人生活的一個角落。', '訂一個有期限的計畫，互相督促。'],
      spark: ['交換你們平常的星期六：照對方的計畫過。', '去一個你們都沒去過的地方。', '用五分鐘認真辯論一件小事。', '跟著只有一人喜歡的歌跳舞。', '在餐廳替對方點菜。', '一起嘗試一項兩人都沒做過的運動或手作。'],
      mirror: ['並肩安靜地做同一件事，再比較。', '做一個今年的時光膠囊，一人放一樣。', '找出你們都愛、別人都不懂的東西。', '坐在水邊或窗邊，一起沉默一陣子。', '兩分鐘內不看紙地畫下對方。', '選一個一起開始的習慣，一週後互相問候。'],
    },
    elAct: {
      wood: ['種下一點什麼，看它長大', '走過公園或樹林', '去植物園', '開始一個可以慢慢長大的小計畫'],
      fire: ['去看一場演出或音樂會', '做一道辣的菜', '看一次日落或日出', '一起去跳舞'],
      earth: ['吃一頓又長又慢的飯', '烤麵包或捏陶', '逛市場', '去野餐'],
      metal: ['去美術館或博物館', '照著精確的食譜做菜', '一起清空並整理一個抽屜', '拍下夜晚的城市'],
      water: ['去游泳或坐在海邊', '一次長長的夜間散步', '去澡堂或茶館', '看一部電影，聊到深夜'],
    },
    q: {
      fuse: ['如果我們有一整年的自由，會做出什麼？', '你覺得你有、而我沒有的是什麼？', '有什麼你從沒說出口過？', '如果可以，你想把哪段回憶送給我？', '對你來說，家是什麼味道？', '如果我們是一種顏色，會是什麼顏色？'],
      feed: ['誰在不知不覺中教了你最多？', '這個月你更需要什麼？', '有哪件別人的善意，你至今還記得？', '什麼時候你會覺得被照顧？', '你悄悄引以為傲的是什麼？', '接下來你想學什麼？'],
      hold: ['你一直遵守的一條規則是什麼？', '有誰的坦白改變過你的想法嗎？', '你現在在逃避什麼？', '對你來說，美好的一天工作是什麼樣子？', '如果不怕失敗，你會做什麼？', '你希望別人在哪方面對你更嚴格？'],
      spark: ['你有什麼和多數人不同的看法？', '今年你改變了什麼想法？', '你做過最即興的事是什麼？', '有什麼大家都興奮、只有你覺得無聊？', '如果明天能去任何地方，你會去哪？', '你最不受歡迎的音樂品味是什麼？'],
      mirror: ['十歲時的你是什麼樣子？', '需要獨處時你會做什麼？', '哪個小小的儀式讓你撐下去？', '你希望別人注意到你的哪一點？', '有沒有一種你叫不出名字的感覺？', '你上一次覺得被完全理解是什麼時候？'],
    },
    elQ: {
      wood: ['你現在正朝著什麼生長？', '今年你開始了什麼？', '是誰在你心裡種下了什麼？'],
      fire: ['什麼讓你忘記時間？', '你有什麼讓人意外的熱情？', '你上一次覺得真正被看見是什麼時候？'],
      earth: ['在哪裡你最有家的感覺？', '你毫無疑問信任的人是誰？', '你的療癒食物是什麼？'],
      metal: ['放下什麼之後，你變輕了？', '你從不降低的標準是什麼？', '你擁有最美的東西是什麼？'],
      water: ['失眠時你在想什麼？', '哪個地方最能讓你平靜？', '有什麼回憶像海浪一樣一再回來？'],
    },
    with: (a, b) => `${a}，或是${b}。`,
  },
};

const mix = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const pick = (arr, h, salt) => arr[mix(h + ':' + salt) % arr.length];

/** a: { stem, key }, b: { stem, key } (key = their code) · lang → { kind, name, gist, acts[2], questions[], doH, askH, more, again } */
export function chemistryOf(a, b, lang = 'en') {
  if (String(a.key || a.stem) > String(b.key || b.stem)) [a, b] = [b, a];   // the same reading on both phones
  const L = C[lang] || C.en, o = SAJU.stemRelation(a.stem, b.stem), kind = KIND[o.type] || 'mirror';
  const ea = SAJU.stemEl(a.stem), eb = SAJU.stemEl(b.stem), h = [String(a.key || a.stem), String(b.key || b.stem)].sort().join('|');
  const acts = [pick(L.act[kind], h, 'a')];
  const pa = pick(L.elAct[ea], h, 'ea'), pb = pick(L.elAct[eb], h, ea === eb ? 'eb2' : 'eb');
  acts.push(pa === pb ? (pa.charAt(0).toUpperCase() + pa.slice(1) + (lang === 'en' ? '.' : lang === 'ko' ? '.' : '。')) : L.with(pa.charAt(0).toUpperCase() + pa.slice(1), pb));
  // the question deck: the relation's own first, then each element's, then the rest of the relation's — all shuffled by the pair
  const deck = [...L.q[kind], ...L.elQ[ea], ...(ea === eb ? [] : L.elQ[eb])].map((q, i) => [mix(h + ':q' + i), q]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  return { kind, type: o.type, name: L.name[kind], gist: L.gist[kind], acts, questions: deck, doH: L.doH, askH: L.askH, more: L.more, again: L.again };
}
export const CHEM_LANGS = Object.keys(C);
export { ELS };
