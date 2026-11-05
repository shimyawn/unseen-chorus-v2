// Unseen Chorus v2 — the ten spirits (天干 = five elements × yin/yang).
// Source: PLAN.md §3. All aura, sound, and wording data for both screens lives here.
// The stem readings borrow symbols from 滴天髓 / 窮通寶鑑. A spoken birthday gives the true day stem (日干, js/birthday.js);
// the clothes reading is the fallback when no birthday is said.

// ───────────────────────── five elements ─────────────────────────
// Five tones of the C pentatonic: 宮=C(土) 商=D(金) 角=E(木) 徵=G(火) 羽=A(水).
export const ELEMENTS = {
  木: { key: 'wood',  ko: '나무', en: 'Wood',  ko_subj: '나무가', tone: '角', pitch: 'E', timbre: 'breath',
        // colours of clothing read as this element (vision.js uses ELEMENT_HUES below)
        reads: { ko: '초록, 파랑, 청록, 올리브', en: 'green, blue, teal, olive' },
        aura: [{ h: 95, s: 70, l: 62 }, { h: 172, s: 68, l: 46 }] },          // 연두 → 청록
  火: { key: 'fire',  ko: '불',   en: 'Fire',  ko_subj: '불이',   tone: '徵', pitch: 'G', timbre: 'pluck',
        reads: { ko: '빨강, 분홍, 주황, 자주', en: 'red, pink, orange, burgundy' },
        aura: [{ h: 6, s: 88, l: 56 }, { h: 26, s: 92, l: 72 }] },            // 다홍 → 살구
  土: { key: 'earth', ko: '흙',   en: 'Earth', ko_subj: '흙이',   tone: '宮', pitch: 'C', timbre: 'pad',
        reads: { ko: '노랑, 베이지, 갈색', en: 'yellow, beige, brown' },
        aura: [{ h: 36, s: 85, l: 52 }, { h: 42, s: 50, l: 76 }] },           // 호박 → 모래
  金: { key: 'metal', ko: '쇠',   en: 'Metal', ko_subj: '쇠가',   tone: '商', pitch: 'D', timbre: 'bowl',
        reads: { ko: '흰색, 회색, 은색', en: 'white, grey, silver' },
        aura: [{ h: 40, s: 30, l: 94 }, { h: 215, s: 12, l: 72 }] },          // 진주 → 은빛
  水: { key: 'water', ko: '물',   en: 'Water', ko_subj: '물이',   tone: '羽', pitch: 'A', timbre: 'drop',
        reads: { ko: '검정, 남색, 차콜', en: 'black, navy, charcoal' },
        aura: [{ h: 198, s: 80, l: 66 }, { h: 225, s: 75, l: 28 }] },         // 하늘 → 심해
};

export const ELEMENT_ORDER = ['木', '火', '土', '金', '水'];        // 相生 order: 木→火→土→金→水→木
export const GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
export const CONTROLS  = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };

// Hue windows (degrees) for reading clothing colour. Low-saturation pixels skip these:
// bright → 金, dark → 水 (PLAN §3 rule 1). Thresholds are tuned in vision.js CONFIG.
export const ELEMENT_HUES = {
  火: [[0, 35], [285, 360]],   // red / orange / pink / burgundy / purple
  土: [[35, 70]],              // yellow / mustard / beige / brown (with low lightness)
  木: [[70, 250]],             // olive / green / mint / teal / sky / blue (靑)
  水: [[250, 285]],            // indigo, periwinkle; black and navy are read by darkness first (vision.js)
};

// ───────────────────────── ten stems ─────────────────────────
// One rule for every element (vision.js isYin): 진하면 陽, 연하면 陰.
// yin:false = 陽 (deep or vivid colour, large slow aura, low octave)
// yin:true  = 陰 (pale or dusty colour, small fine aura, high octave)
// motion: parameters for aura-gl.js (C2). dir = flow direction (screen space, y down),
//   speed px/s at 1080p, spread = aura radius in shoulder-widths, shape = particle sprite,
//   origin = where particles are born, turb = curl-noise strength, life = seconds,
//   feedback = { zoom, rot } per-frame trail transform.
//   size = sprite px at 1080p, radial = 0 follow dir … 1 burst outward, swirl = orbit round the body,
//   grav = px/s pull (− up, + down), twinkle = 0 steady … 1 sparkling.
export const STEMS = [
  {
    stem: '甲', romaji: 'gap', element: '木', yin: false,
    ko: '큰 나무의 정령', en: 'Spirit of the Great Tree', tag: 'GREAT TREE',
    reads: { ko: '진한 초록, 파랑, 올리브, 짙은 청록', en: 'deep green, blue, olive, dark teal' },
    aura: [{ h: 128, s: 62, l: 42 }, { h: 168, s: 70, l: 40 }],
    motion: { size: 14, radial: 0,    swirl: 0,    grav: -10, twinkle: 0,   
              dir: [0, -1], speed: 70, spread: 1.6, shape: 'branch', origin: 'shoulders', turb: 0.25, life: 3.2, feedback: { zoom: 1.006, rot: 0 },
              ko: '어깨에서 곧게 뻗어 오르는 굵은 줄기와 가지', en: 'thick trunks and branches rising straight from the shoulders' },
    note: 'E3',
    reveal: [
      { ko: '하늘로 곧게 자라는 큰 나무의 정령이 당신을 지킵니다.', en: 'The Spirit of the Great Tree, growing straight toward the sky, guards you.' },
      { ko: '흔들려도 꺾이지 않는 큰 나무의 정령이 곁에 있어요.', en: 'The Spirit of the Great Tree, who bends but never breaks, is beside you.' },
      { ko: '깊은 뿌리로 서 있는 큰 나무의 정령이 당신과 함께 자랍니다.', en: 'The Spirit of the Great Tree, rooted deep, grows along with you.' },
    ],
  },
  {
    stem: '乙', romaji: 'eul', element: '木', yin: true,
    ko: '꽃과 덩굴의 정령', en: 'Spirit of Vine and Blossom', tag: 'VINE',
    reads: { ko: '연두, 민트, 하늘색, 연한 초록', en: 'lime, mint, sky blue, pale green' },
    aura: [{ h: 92, s: 72, l: 72 }, { h: 150, s: 55, l: 78 }],
    motion: { size: 11, radial: 0.2,  swirl: 0.7,  grav: 0,   twinkle: 0,   
              dir: [0.4, -0.6], speed: 38, spread: 1.0, shape: 'petal', origin: 'body', turb: 0.6, life: 2.6, feedback: { zoom: 1.002, rot: 0.004 },
              ko: '몸을 감고 도는 덩굴과 피어나는 꽃잎', en: 'vines winding round the body and opening petals' },
    note: 'E5',
    reveal: [
      { ko: '어디서든 피어나는 꽃과 덩굴의 정령', en: 'The Spirit of Vine and Blossom, who blooms anywhere.' },
      { ko: '틈새에서도 길을 찾는 덩굴의 정령이 당신을 감싸요.', en: 'The Spirit of the Vine, who finds a way through any crack, wraps around you.' },
      { ko: '작은 꽃을 하나씩 피워 내는 정령이 당신 곁에 있어요.', en: 'A spirit who opens small flowers one by one is beside you.' },
    ],
  },
  {
    stem: '丙', romaji: 'byeong', element: '火', yin: false,
    ko: '태양의 정령', en: 'Spirit of the Sun', tag: 'SUN',
    reads: { ko: '빨강, 주황, 버건디, 자주', en: 'red, orange, burgundy, purple' },
    aura: [{ h: 8, s: 92, l: 56 }, { h: 34, s: 96, l: 62 }],
    motion: { size: 22, radial: 1,    swirl: 0.05, grav: -5,  twinkle: 0.2, 
              dir: [0, -1], speed: 90, spread: 2.0, shape: 'ray', origin: 'behind', turb: 0.2, life: 2.0, feedback: { zoom: 1.012, rot: 0 },
              ko: '몸 뒤에서 퍼지는 큰 후광과 빛줄기', en: 'a wide halo and rays spreading from behind the body' },
    note: 'G3',
    reveal: [
      { ko: '모두를 비추는 태양의 정령', en: 'The Spirit of the Sun, who shines on everyone.' },
      { ko: '가리지 않고 고루 비추는 태양의 정령이 당신 뒤에 떠올라요.', en: 'The Spirit of the Sun, who shines on all alike, rises behind you.' },
      { ko: '곁에 있는 모두를 따뜻하게 하는 태양의 정령', en: 'The Spirit of the Sun, who warms everyone nearby.' },
    ],
  },
  {
    stem: '丁', romaji: 'jeong', element: '火', yin: true,
    ko: '촛불과 별빛의 정령', en: 'Spirit of Candle and Starlight', tag: 'CANDLE',
    reads: { ko: '분홍, 살구, 연보라', en: 'pink, peach, lilac' },
    aura: [{ h: 342, s: 72, l: 50 }, { h: 22, s: 88, l: 70 }],
    motion: { size: 7,  radial: 0.1,  swirl: 0.1,  grav: -25, twinkle: 0.8, 
              dir: [0, -1], speed: 55, spread: 0.9, shape: 'ember', origin: 'hands', turb: 0.8, life: 1.6, feedback: { zoom: 1.003, rot: 0 },
              ko: '손끝·가슴에서 흔들리는 작은 불꽃과 불티', en: 'small flickering flames and sparks at the fingertips and chest' },
    note: 'G5',
    reveal: [
      { ko: '어둠 속에서 길을 밝히는 촛불의 정령', en: 'The Spirit of the Candle, who lights the way in the dark.' },
      { ko: '작지만 꺼지지 않는 불빛의 정령이 당신 손끝에 있어요.', en: 'A spirit of small light that never goes out rests at your fingertips.' },
      { ko: '밤하늘의 별처럼 조용히 빛나는 정령이 당신과 함께해요.', en: 'A spirit glowing quietly like a star at night is with you.' },
    ],
  },
  {
    stem: '戊', romaji: 'mu', element: '土', yin: false,
    ko: '산의 정령', en: 'Spirit of the Mountain', tag: 'MOUNTAIN',
    reads: { ko: '머스터드, 카키, 갈색', en: 'mustard, khaki, brown' },
    aura: [{ h: 34, s: 78, l: 48 }, { h: 26, s: 52, l: 36 }],
    motion: { size: 12, radial: 0.15, swirl: 0.35, grav: 4,   twinkle: 0,   
              dir: [1, 0], speed: 22, spread: 1.7, shape: 'ridge', origin: 'below', turb: 0.15, life: 4.0, feedback: { zoom: 1.0, rot: 0.002 },
              ko: '몸 아래 겹겹이 쌓이는 능선과 무거운 고리', en: 'layered ridgelines and heavy rings building beneath the body' },
    note: 'C3',
    reveal: [
      { ko: '모두가 기대는 산의 정령', en: 'The Spirit of the Mountain, whom everyone can lean on.' },
      { ko: '흔들리지 않고 그 자리를 지키는 산의 정령이 당신 곁에 있어요.', en: 'The Spirit of the Mountain, who holds its place unshaken, stands by you.' },
      { ko: '모든 것을 너그럽게 받쳐 주는 산의 정령', en: 'The Spirit of the Mountain, who gently holds everything up.' },
    ],
  },
  {
    stem: '己', romaji: 'gi', element: '土', yin: true,
    ko: '들판과 정원의 정령', en: 'Spirit of Field and Garden', tag: 'FIELD',
    reads: { ko: '베이지, 크림, 연한 노랑', en: 'beige, cream, pale yellow' },
    aura: [{ h: 46, s: 68, l: 76 }, { h: 38, s: 42, l: 86 }],
    motion: { size: 5,  radial: 0.3,  swirl: 0,    grav: 8,   twinkle: 0.2, 
              dir: [1, 0.15], speed: 28, spread: 1.1, shape: 'seed', origin: 'feet', turb: 0.5, life: 3.0, feedback: { zoom: 1.001, rot: 0 },
              ko: '발밑에서 옆으로 퍼지는 씨앗과 흙먼지', en: 'seeds and soft dust spreading sideways from the feet' },
    note: 'C5',
    reveal: [
      { ko: '무엇이든 자라게 하는 들판의 정령', en: 'The Spirit of the Field, where anything can grow.' },
      { ko: '씨앗 하나도 그냥 두지 않는 정원의 정령이 당신 곁에 있어요.', en: 'The Spirit of the Garden, who lets no seed go to waste, is beside you.' },
      { ko: '모두를 품어 기르는 들판의 정령', en: 'The Spirit of the Field, who holds and raises everyone.' },
    ],
  },
  {
    stem: '庚', romaji: 'gyeong', element: '金', yin: false,
    ko: '바위와 쇠의 정령', en: 'Spirit of Rock and Iron', tag: 'IRON',
    reads: { ko: '회색', en: 'grey' },
    aura: [{ h: 210, s: 10, l: 72 }, { h: 220, s: 14, l: 48 }],
    motion: { size: 13, radial: 0.6,  swirl: 0,    grav: 0,   twinkle: 0.1, 
              dir: [0, -0.3], speed: 30, spread: 1.4, shape: 'shard', origin: 'body', turb: 0.1, life: 3.5, feedback: { zoom: 1.0, rot: 0 },
              ko: '각진 조각이 몸을 둘러 갑옷처럼 선다', en: 'angular shards standing round the body like armour' },
    note: 'D3',
    reveal: [
      { ko: '단단하게 곁을 지키는 쇠의 정령', en: 'The Spirit of Iron, who stands firm beside you.' },
      { ko: '어떤 바람에도 물러서지 않는 바위의 정령이 당신을 지켜요.', en: 'The Spirit of Rock, who never steps back from any wind, guards you.' },
      { ko: '한번 정한 길을 끝까지 가는 쇠의 정령', en: 'The Spirit of Iron, who walks the chosen road to the end.' },
    ],
  },
  {
    stem: '辛', romaji: 'sin', element: '金', yin: true,
    ko: '보석의 정령', en: 'Spirit of the Jewel', tag: 'JEWEL',
    reads: { ko: '흰색, 아이보리, 연한 회색', en: 'white, ivory, light grey' },
    aura: [{ h: 40, s: 32, l: 95 }, { h: 200, s: 28, l: 86 }],
    motion: { size: 10, radial: 0.5,  swirl: 0.1,  grav: -4,  twinkle: 1,   
              dir: [0, -0.4], speed: 26, spread: 0.9, shape: 'crystal', origin: 'body', turb: 0.35, life: 2.4, feedback: { zoom: 1.002, rot: -0.002 },
              ko: '작은 결정이 반짝이며 빛을 산란시킨다', en: 'tiny crystals glinting and scattering light' },
    note: 'D5',
    reveal: [
      { ko: '작지만 가장 맑게 빛나는 보석의 정령', en: 'The Spirit of the Jewel, small but the clearest light.' },
      { ko: '닦을수록 더 빛나는 보석의 정령이 당신 안에 있어요.', en: 'The Spirit of the Jewel, who shines brighter the more it is polished, is within you.' },
      { ko: '빛을 받아 무지개로 돌려주는 보석의 정령', en: 'The Spirit of the Jewel, who takes in light and gives back rainbows.' },
    ],
  },
  {
    stem: '壬', romaji: 'im', element: '水', yin: false,
    ko: '바다와 큰 강의 정령', en: 'Spirit of Ocean and Great River', tag: 'OCEAN',
    reads: { ko: '검정, 남색', en: 'black, navy' },
    aura: [{ h: 205, s: 85, l: 56 }, { h: 226, s: 80, l: 30 }],
    motion: { size: 18, radial: 0.15, swirl: 1,    grav: 6,   twinkle: 0,   
              dir: [0.6, 0.4], speed: 60, spread: 1.8, shape: 'ribbon', origin: 'body', turb: 0.45, life: 3.6, feedback: { zoom: 1.004, rot: 0.006 },
              ko: '몸을 크게 감고 도는 물결 리본', en: 'wave ribbons circling widely round the body' },
    note: 'A3',
    reveal: [
      { ko: '모든 것을 품고 흐르는 바다의 정령', en: 'The Spirit of the Ocean, who carries everything along.' },
      { ko: '막혀도 돌아서 끝내 바다에 닿는 큰 강의 정령이 당신과 흘러요.', en: 'The Spirit of the Great River, who flows round every rock to reach the sea, flows with you.' },
      { ko: '깊고 넓게 모두를 안는 바다의 정령', en: 'The Spirit of the Ocean, deep and wide enough to hold everyone.' },
    ],
  },
  {
    stem: '癸', romaji: 'gye', element: '水', yin: true,
    ko: '비와 이슬의 정령', en: 'Spirit of Rain and Dew', tag: 'RAIN',
    reads: { ko: '차콜, 빛바랜 검정, 연한 남보라', en: 'charcoal, washed black, pale periwinkle' },
    aura: [{ h: 196, s: 55, l: 78 }, { h: 214, s: 40, l: 54 }],
    motion: { size: 8,  radial: 0.1,  swirl: 0,    grav: 50,  twinkle: 0.3, 
              dir: [0, 1], speed: 45, spread: 1.0, shape: 'drop', origin: 'body', turb: 0.3, life: 2.2, feedback: { zoom: 0.998, rot: 0 },
              ko: '방울이 맺혀 떨어지고 안개가 퍼진다', en: 'drops gather and fall while mist spreads' },
    note: 'A5',
    reveal: [
      { ko: '조용히 모두를 적셔 주는 비의 정령', en: 'The Spirit of Rain, who quietly nourishes all.' },
      { ko: '아침마다 풀잎에 맺히는 이슬의 정령이 당신 곁에 있어요.', en: 'The Spirit of Dew, who gathers on the grass every morning, is beside you.' },
      { ko: '소리 없이 내려 모든 것을 자라게 하는 비의 정령', en: 'The Spirit of Rain, who falls without a sound and makes everything grow.' },
    ],
  },
];

// UI rule: visitors read English; hanja appear only when a spirit is named, always as
// stem + element (丁火, not 丁) — e.g. "丁火 CANDLE".
for (const s of STEMS) s.hanja = s.stem + s.element;

export const STEM_ORDER = STEMS.map(s => s.stem);   // 甲乙丙丁戊己庚辛壬癸
export const STEM = Object.fromEntries(STEMS.map(s => [s.stem, s]));

/** 陽/陰 + element → stem, e.g. stemOf('木', false) → '甲' */
export function stemOf(element, yin){
  const s = STEMS.find(x => x.element === element && x.yin === !!yin);
  if (!s) throw new Error(`unknown element ${element}`);
  return s.stem;
}

/** "그 안에 나무의 기운이 스며 있어요 · with a trace of Wood" (PLAN §3) */
export function traceLine(element){
  const e = ELEMENTS[element];
  return { ko: `그 안에 ${e.ko}의 기운이 스며 있어요`, en: `with a trace of ${e.en}` };
}

/** Rotate the 3 reveal variants so the same stem twice in a row reads differently. */
const revealCount = {};
export function nextReveal(stem){
  const n = revealCount[stem] = ((revealCount[stem] ?? -1) + 1) % STEM[stem].reveal.length;
  return STEM[stem].reveal[n];
}

// ───────────────────────── relations ─────────────────────────
// First match wins: 天干合 > signature pairs > 沖 > 相生 > 相剋 > 比和 (PLAN §3).
// Every pair also gets the shared base connection line underneath (aura.html C4).
export const RELATION_RANK = { 合: 1, sig: 2, 沖: 3, 生: 4, 剋: 5, 比和: 6 };
// English names shown on screen (hanja are kept for spirit names only)
export const RELATION_LABEL = { 合: 'UNION', sig: 'BOND', 沖: 'SPARK', 生: 'NOURISH', 剋: 'BALANCE', 比和: 'KIN' };

// 天干合: the pair transforms into a third element (合化)
export const HAP = [
  { a: '甲', b: '己', into: '土' },
  { a: '乙', b: '庚', into: '金' },
  { a: '丙', b: '辛', into: '水' },
  { a: '丁', b: '壬', into: '木' },
  { a: '戊', b: '癸', into: '火' },
];

// Signature pairs (窮通寶鑑-inspired). a / b keep the table's roles; fx / giver come from v0.4
// aura.html (which effect plays, and whose particles flow into whom).
// "丙 + 甲 / 乙" is one row in PLAN but two stem pairs, so 11 entries here.
export const SIGNATURES = [
  { id: 'sun-grows-tree',     a: '丙', b: '甲', fx: 'rays', giver: '丙', classic: '木火通明', ko: '태양이 나무를 키웁니다', en: 'The Sun helps the Tree grow',
    effect: '태양의 빛줄기가 나무 쪽으로 기울고, 나무의 가지가 자라 꽃을 피운다' },
  { id: 'sun-grows-vine',     a: '丙', b: '乙', fx: 'rays', giver: '丙', classic: '木火通明', ko: '태양이 나무를 키웁니다', en: 'The Sun helps the Tree grow',
    effect: '태양의 빛줄기가 덩굴 쪽으로 기울고, 덩굴이 자라 꽃을 피운다' },
  { id: 'tree-feeds-candle',  a: '丁', b: '甲', fx: 'fuel', giver: '甲', classic: '甲木引丁', ko: '나무가 제 몸을 내어 불을 밝힙니다', en: 'The Tree gives itself to keep the flame alive',
    effect: '나무의 입자가 불티로 바뀌며 촛불 쪽으로 빨려 들어가고, 촛불이 크고 따뜻하게 타오른다' },
  { id: 'fire-forges-iron',   a: '庚', b: '丁', fx: 'forge', giver: '丁', classic: '丁火鍛庚', ko: '불이 쇠를 빛나게 벼려냅니다', en: 'Fire forges Iron into light',
    effect: '대장간 불꽃이 튀고, 회색 쇠 조각이 달궈진 주황으로 빛난다' },
  { id: 'axe-shapes-tree',    a: '庚', b: '甲', fx: 'carve', giver: '庚', classic: '劈甲',     ko: '쇠가 나무를 재목으로 다듬습니다', en: 'Iron shapes the Tree into timber',
    effect: '충 이펙트 뒤, 거친 나무 가지가 깔끔한 재목의 선으로 정리된다' },
  { id: 'sun-on-sea',         a: '壬', b: '丙', fx: 'sunsea', giver: '丙', classic: '江輝相映', ko: '바다에 햇빛이 내려앉습니다', en: 'Sunlight dances on the sea',
    effect: '물결 리본 위로 햇빛 윤슬이 반짝이며 두 사람 사이에 눈부신 수면이 생긴다' },
  { id: 'sea-washes-jewel',   a: '辛', b: '壬', fx: 'wash', giver: '壬', classic: '金白水清', ko: '물이 보석을 맑게 씻어 줍니다', en: 'The sea washes the Jewel clear',
    effect: '물결이 결정을 스치고 지나갈 때마다 보석이 더 맑게 빛난다' },
  { id: 'rain-opens-flowers', a: '癸', b: '乙', fx: 'rain', giver: '癸', classic: '',         ko: '비가 내려 꽃이 핍니다', en: 'Rain falls, flowers open',
    effect: '빗방울이 덩굴 위로 떨어질 때마다 꽃봉오리가 하나씩 핀다' },
  { id: 'mountain-holds-lake', a: '戊', b: '壬', fx: 'lake', giver: '戊', classic: '',        ko: '산이 바다를 안아 호수가 됩니다', en: 'The Mountain holds the sea into a lake',
    effect: '능선이 밀려드는 물결을 둘러싸 고요한 호수가 된다' },
  { id: 'field-reveals-jewel', a: '己', b: '辛', fx: 'gem', giver: '己', classic: '',        ko: '들판이 숨겨둔 보석을 내어 보입니다', en: 'The Field reveals its hidden Jewel',
    effect: '들판의 흙먼지가 걷히며 그 아래에서 결정이 하나씩 떠오른다' },
  { id: 'tree-greens-mountain', a: '甲', b: '戊', fx: 'grow', giver: '甲', classic: '',       ko: '나무가 산을 푸르게 합니다', en: 'The Tree turns the Mountain green',
    effect: '능선 위로 큰 나무가 뿌리를 내리고, 산이 초록으로 물든다' },
];

// 天干沖 (only these four among stems)
export const CHUNG = [['甲', '庚'], ['乙', '辛'], ['丙', '壬'], ['丁', '癸']];

// 相生 lines, keyed by giver element
export const SAENG_TEXT = {
  木: { ko: '나무가 제 몸으로 불을 키웁니다', en: 'Wood gives itself to the fire' },
  火: { ko: '타고 남은 재가 흙이 됩니다',   en: 'Ash settles into the earth' },
  土: { ko: '흙이 쇠를 품습니다',           en: 'Earth cradles Metal' },
  金: { ko: '차가운 쇠에 이슬이 맺힙니다',   en: 'Dew gathers on cold metal' },
  水: { ko: '나무가 물을 마십니다',         en: 'The tree drinks the water' },
};
// 相剋 lines, keyed by the element that holds the other back: what actually happens, not a word for it
export const GEUK_TEXT = {
  木: { ko: '뿌리가 흙을 가릅니다',   en: 'Roots break open the earth' },
  火: { ko: '불이 쇠를 녹입니다',     en: 'Fire softens the metal' },
  土: { ko: '흙이 물길을 막아 줍니다', en: 'Earth holds back the water' },
  金: { ko: '쇠가 나무를 다듬습니다', en: 'Metal prunes the tree' },
  水: { ko: '물이 불을 잠재웁니다',   en: 'Water quiets the fire' },
};
// 比和 lines, keyed by element
export const BIHWA_TEXT = {
  木: { ko: '같은 숲의 나무입니다',         en: 'Trees of the same forest' },
  火: { ko: '한 화로의 불꽃입니다',         en: 'Flames of the same hearth' },
  土: { ko: '같은 땅을 나눈 흙입니다',      en: 'Soil of the same land' },
  金: { ko: '같은 광맥에서 난 쇠입니다',    en: 'Metal from the same vein' },
  水: { ko: '같은 바다로 흐르는 물입니다',  en: 'Waters flowing to the same sea' },
};

const same = (x, y, a, b) => (x === a && y === b) || (x === b && y === a);

/**
 * relation(a, b) → the one effect two spirits make when they meet.
 * a, b: stem characters ('甲'…'癸'). Order does not change the type.
 * Returns { type, rank, a, b, from, to, fx, into?, mode?, id, text:{ko,en}, effect? }
 *   fx: which v0.4 effect plays — merge · rays fuel forge carve sunsea wash rain lake gem grow · spark · flow · orbit · twin · braid
 *   type: '合' | 'sig' | '沖' | '生' | '剋' | '比和'
 *   from/to: direction of the effect (giver → receiver, controller → controlled,
 *            signature giver → the other). For 合 / 沖 / 比和 it's just the inputs.
 *   into: 合化 element for 合.  mode: 'merge' (same stem) | 'braid' (yin/yang) for 比和.
 */
export function relation(a, b){
  const A = STEM[a], B = STEM[b];
  if (!A || !B) throw new Error(`unknown stem: ${a} ${b}`);
  const base = { a, b, from: a, to: b };

  const hap = HAP.find(h => same(a, b, h.a, h.b));
  if (hap){
    const e = ELEMENTS[hap.into];
    return { ...base, type: '合', rank: 1, id: `hap-${e.key}`, into: hap.into, fx: 'merge',
             text: { ko: `두 사람이 만나 새로운 ${e.ko_subj} 됩니다`, en: `Together you become ${e.en}` } };
  }

  const sig = SIGNATURES.find(s => same(a, b, s.a, s.b));
  if (sig){
    return { ...base, type: 'sig', rank: 2, id: sig.id, from: sig.giver, to: sig.giver === sig.a ? sig.b : sig.a, fx: sig.fx,
             text: { ko: sig.ko, en: sig.en }, effect: sig.effect, classic: sig.classic };
  }

  if (CHUNG.some(([x, y]) => same(a, b, x, y))){
    return { ...base, type: '沖', rank: 3, id: 'chung', fx: 'spark',
             text: { ko: '부딪혀 서로를 깨웁니다', en: 'You wake each other up' } };
  }

  const ea = A.element, eb = B.element;
  if (GENERATES[ea] === eb || GENERATES[eb] === ea){
    const [from, to] = GENERATES[ea] === eb ? [a, b] : [b, a];
    const giver = STEM[from].element;
    return { ...base, type: '生', rank: 4, id: `saeng-${ELEMENTS[giver].key}`, from, to, fx: 'flow', text: SAENG_TEXT[giver] };
  }

  if (CONTROLS[ea] === eb || CONTROLS[eb] === ea){
    const [from, to] = CONTROLS[ea] === eb ? [a, b] : [b, a];
    return { ...base, type: '剋', rank: 5, id: `geuk-${ELEMENTS[STEM[from].element].key}`, from, to, fx: 'orbit',
             text: GEUK_TEXT[STEM[from].element] };
  }

  if (ea === eb){
    return { ...base, type: '比和', rank: 6, id: `bihwa-${ELEMENTS[ea].key}`, mode: a === b ? 'merge' : 'braid', fx: a === b ? 'twin' : 'braid', text: BIHWA_TEXT[ea] };
  }

  // unreachable: any two of the five elements are either same, 生, or 剋
  throw new Error(`no relation for ${a} ${b}`);
}

/** All 55 unordered pairs (same stem included), in STEM_ORDER. */
export function allPairs(){
  const out = [];
  for (let i = 0; i < STEM_ORDER.length; i++)
    for (let j = i; j < STEM_ORDER.length; j++) out.push([STEM_ORDER[i], STEM_ORDER[j]]);
  return out;
}
