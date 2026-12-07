// 氣色 — what each Auravatar does when it first steps into the world (27 Nov, Hayeon: "그래서 이 월드에서 넌 뭐하는 앤데?"를 보여주라는 거지 —
// 물이면 다른 바타들을 헤치고 쇽쇽쇽 길을 내고, 태양이면 빛구슬을 샤라라 뿜으며 나눠주고). One entrance per day stem, the same sentence on the
// phone (me.html) and the act on the wall (js/world-new-world.js, startAct). Carried forward from Version B's ten ways of walking (js/world-spirits.js).
import { COPY } from './copy.js';
export const ROLE = {
  甲: { en: 'You walk straight through, and saplings spring up where you have been.', ko: '곧게 걸어 들어가요. 지나간 자리마다 새싹이 돋아나요.', zh: '你筆直走進去，走過的地方長出新芽。', cn: '你笔直走进去，走过的地方长出新芽。' },
  乙: { en: 'You wind your way in, tying the people you pass with a thread of blossom.', ko: '굽이굽이 들어가며, 스친 사람들을 꽃 덩굴로 이어 줘요.', zh: '你蜿蜒而入，用開花的藤蔓把擦身而過的人連在一起。', cn: '你蜿蜒而入，用开花的藤蔓把擦肩而过的人连在一起。' },
  丙: { en: 'You rise, and shower everyone near you with beads of light.', ko: '둥실 떠올라, 곁에 있는 모두에게 빛구슬을 샤라라 나눠 줘요.', zh: '你升起來，把光珠灑給身邊每一個人。', cn: '你升起来，把光珠洒给身边每一个人。' },
  丁: { en: 'You go from one person to the next, handing each a small flame.', ko: '한 사람 한 사람 찾아가 작은 불씨를 건네요.', zh: '你一個一個走過去，遞給每人一小簇火苗。', cn: '你一个一个走过去，递给每人一小簇火苗。' },
  戊: { en: 'You stand, the ground rings, and people gather round you.', ko: '우뚝 서면 땅이 울리고, 사람들이 곁으로 모여들어요.', zh: '你站定，大地迴響，人們向你聚攏。', cn: '你站定，大地回响，人们向你聚拢。' },
  己: { en: 'You walk a slow circle, and flowers open under everyone’s feet.', ko: '천천히 한 바퀴 돌면, 모두의 발밑에 꽃이 피어요.', zh: '你慢慢繞一圈，每個人腳下都開出花來。', cn: '你慢慢绕一圈，每个人脚下都开出花来。' },
  庚: { en: 'You charge in a straight line; the crowd steps aside and sparks fly.', ko: '일직선으로 내달려요. 사람들이 비켜서고 불꽃이 튀어요.', zh: '你直線衝過去，人群讓開，火花四濺。', cn: '你直线冲过去，人群让开，火花四溅。' },
  辛: { en: 'You flash three times, and everyone near you glints.', ko: '세 번 반짝이면, 곁의 모두가 따라 빛나요.', zh: '你閃三下，身邊的人都跟著閃亮。', cn: '你闪三下，身边的人都跟着闪亮。' },
  壬: { en: 'You come in like a tide: the crowd is carried along, then let go.', ko: '밀물처럼 들어와요. 사람들을 한 번 실어 갔다가 놓아줘요.', zh: '你像潮水般湧入，把人群帶走一程，再放開。', cn: '你像潮水般涌入，把人群带走一程，再放开。' },
  癸: { en: 'You dart through — swish, swish, swish — and the crowd parts for you.', ko: '쇽, 쇽, 쇽 헤치고 지나가요. 사람들 사이로 길이 나요.', zh: '你嗖、嗖、嗖地穿過去，人群為你讓出一條路。', cn: '你嗖、嗖、嗖地穿过去，人群为你让出一条路。' },
};
// 7 Dec: lines rewritten in the copy sheet win (js/copy.js)
for (const s of Object.keys(ROLE)) Object.assign(ROLE[s], Object.fromEntries(Object.entries(COPY['role.' + s] || {}).filter(([, v]) => v)));
