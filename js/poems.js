// CLOSER — Version NEW: the words that go with the phone's artworks (Hayeon, 13 Nov: "당신은 겨울의 태양입니다. 사람들을 따뜻하게 해주는 게 소명입니다.").
// Who you are = your day stem (日干) seen in the season you were born in (月支): ten images × four seasons, each with its calling.
// Then how strongly your season holds you, and what you need (用神). For two people: what their two day stems do together.
// Pure data and functions (no DOM): js/aura-art.js draws the same thing these lines say.
import { SAJU } from './saju.js';

const BR = '子丑寅卯辰巳午未申酉戌亥';
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/** the month's index from 寅 (0) to 丑 (11), from any chart the phone may hold: the phone's (with branches), a kept one (term) or a code's (mi) */
export function monthIndex(chart) {
  if (!chart) return null;
  if (Number.isInteger(chart.mi)) return chart.mi;
  if (chart.month && chart.month[1] && BR.includes(chart.month[1])) return (BR.indexOf(chart.month[1]) + 10) % 12;
  const t = chart.term == null ? null : Number.isInteger(chart.term) ? chart.term : chart.term.i;
  return Number.isInteger(t) ? Math.floor(t / 2) : null;
}
export const monthBranch = mi => BR[(mi + 2) % 12];
export function seasonOf(chart) { const mi = monthIndex(chart); return mi == null ? null : SEASONS[Math.floor(mi / 3)]; }
/** 2 = born in your own element's season, 1 = the season feeds you, 0 = you shine against it */
export function tierOf(stem, chart) {
  const mi = monthIndex(chart); if (mi == null) return null;
  const me = SAJU.stemEl(stem), mo = SAJU.BR_EL[monthBranch(mi)];
  return mo === me ? 2 : SAJU.GEN[mo] === me ? 1 : 0;
}

export const IMAGE = { 甲: 'the tree', 乙: 'the flower', 丙: 'the sun', 丁: 'the flame', 戊: 'the mountain', 己: 'the field', 庚: 'the iron', 辛: 'the jewel', 壬: 'the sea', 癸: 'the rain' };
// [title, calling] for spring, summer, autumn, winter; and for no season known (a reading from clothes)
const SELF = {
  甲: [['You are a young tree in spring.', 'Your calling is to grow toward the light, and let others grow in your shade.'],
       ['You are a great tree in full leaf.', 'Your calling is to give shade: people rest beneath you without knowing why.'],
       ['You are a tree in autumn, heavy with fruit.', 'Your calling is to let go of what you have ripened, so that others are fed.'],
       ['You are a tree standing in the snow.', 'Your calling is to wait with deep roots: your spring is already inside you.'],
       ['You are a tall tree.', 'Your calling is to grow upright, and to shelter what grows below.']],
  乙: [['You are a flower opening in spring.', 'Your calling is to make the world softer, one small bloom at a time.'],
       ['You are a vine climbing toward the summer sun.', 'Your calling is to find a way around every wall.'],
       ['You are the last flower of autumn.', 'Your calling is to be beautiful when no one expects it anymore.'],
       ['You are a plum blossom in the snow.', 'Your calling is to tell others that the cold will end.'],
       ['You are a flowering vine.', 'Your calling is to bend without breaking, and to bloom wherever you are put.']],
  丙: [['You are the morning sun of spring.', 'Your calling is to wake things up.'],
       ['You are the noon sun of midsummer.', 'Your calling is to shine without holding back — and to learn when to give shade.'],
       ['You are the setting sun of autumn.', 'Your calling is to turn the ordinary to gold, if only for a moment.'],
       ['You are the winter sun.', 'Your calling is to warm people: they turn toward you without knowing why.'],
       ['You are the sun.', 'Your calling is to shine on everyone alike.']],
  丁: [['You are a lantern in the spring night.', 'Your calling is to light the way for one person at a time.'],
       ['You are a firefly in the summer dark.', 'Your calling is to be small and bright, and to be found.'],
       ['You are a candle in an autumn window.', 'Your calling is to tell travellers that someone is home.'],
       ['You are a fire in a winter hearth.', 'Your calling is to gather people close.'],
       ['You are a candle flame.', 'Your calling is to burn steadily, close to the people who need you.']],
  戊: [['You are a mountain turning green.', 'Your calling is to be the place others return to.'],
       ['You are a mountain in the summer haze.', 'Your calling is to stay still, so that others can find their bearings.'],
       ['You are a mountain in autumn colour.', 'Your calling is to hold many lives on your slopes.'],
       ['You are a snow-covered peak.', 'Your calling is to keep what is precious safe until it is needed.'],
       ['You are a mountain.', 'Your calling is to stand firm, so that others can lean on you.']],
  己: [['You are a field ready for seed.', 'Your calling is to make room for other people’s beginnings.'],
       ['You are a garden in full bloom.', 'Your calling is to tend: things flourish wherever you have been.'],
       ['You are a field at harvest.', 'Your calling is to gather, and to share.'],
       ['You are a garden resting under frost.', 'Your calling is to keep next year’s seeds warm.'],
       ['You are a garden.', 'Your calling is to nourish what is planted in you.']],
  庚: [['You are an iron plough in the spring earth.', 'Your calling is to open the way for what will grow.'],
       ['You are steel in the forge.', 'Your calling is to be shaped by the heat into something true.'],
       ['You are a blade in the autumn wind.', 'Your calling is to cut cleanly, to decide, to begin again.'],
       ['You are a cold stone under the stars.', 'Your calling is to stay unbroken, so that others can lean on you.'],
       ['You are iron and rock.', 'Your calling is to be strong where others are not.']],
  辛: [['You are a jewel in the spring rain.', 'Your calling is to catch the light and pass it on.'],
       ['You are a jewel in the summer sun.', 'Your calling is to stay clear when everything burns.'],
       ['You are a jewel washed clean by the autumn rain.', 'Your calling is to show others what is precious in them.'],
       ['You are a jewel of frost.', 'Your calling is to make the cold look beautiful.'],
       ['You are a jewel.', 'Your calling is to be polished by what you go through, and to shine.']],
  壬: [['You are a river swollen with spring.', 'Your calling is to carry everything to where it needs to go.'],
       ['You are the summer sea.', 'Your calling is to cool, to hold, to make wide room.'],
       ['You are a river running clear in autumn.', 'Your calling is to reflect: people see themselves in you.'],
       ['You are the deep winter ocean.', 'Your calling is to keep moving underneath, even when the surface freezes.'],
       ['You are the sea.', 'Your calling is to hold more than anyone can see.']],
  癸: [['You are spring rain.', 'Your calling is to make things grow, quietly.'],
       ['You are rain on a summer afternoon.', 'Your calling is to bring relief at the moment it is needed.'],
       ['You are the morning dew of autumn.', 'Your calling is to notice what everyone else misses.'],
       ['You are the first snow.', 'Your calling is to make the world new, softly, overnight.'],
       ['You are the rain.', 'Your calling is to reach the places no one else can.']],
};
const TIER = ['Born out of your season, you shine against it — and that is your beauty.',
  'Your season feeds you: you grow easily, carried by it.',
  'Born in your own season, you are at your full strength.'];
const NEED = { wood: 'a little wood — something to grow toward', fire: 'a little fire — a warmth that wakes you', earth: 'a little earth — ground to stand on',
  metal: 'a little metal — an edge that gives you shape', water: 'a little water — a rest that cools and restores' };

/** who you are, in a few lines: { title, calling, season, tier, need } (need/tier may be '') */
export function identityOf(stem, chart = null) {
  if (!SELF[stem]) return null;
  const s = seasonOf(chart), [title, calling] = SELF[stem][s ? SEASONS.indexOf(s) : 4], tier = tierOf(stem, chart);
  const useful = chart && chart.useful && SAJU.STEMS.includes(chart.useful) ? chart.useful : null;
  return { title, calling, season: s, tier: tier == null ? '' : TIER[tier], need: useful ? `What you need is ${NEED[SAJU.stemEl(useful)]}.` : '' };
}

// ───────── two people ─────────
const FUSE = { 甲己: 'The tree takes root in the field, and together they become earth: a home that lasts.',
  乙庚: 'The flower winds around the iron, and together they become metal: gentleness given a spine.',
  丙辛: 'The sun shines into the jewel, and together they become water: light poured into a stream.',
  丁壬: 'The flame is mirrored in the sea, and together they become wood: something alive begins between you.',
  戊癸: 'Rain falls on the mountain, and together they become fire: a warmth neither of you could make alone.' };
const CLASH = { 甲庚: 'The iron meets the tree: a clean cut, and something new can grow from it.',
  乙辛: 'The jewel and the flower strike sparks — two kinds of beauty, neither one willing to bend.',
  丙壬: 'Sun and sea meet at the horizon: steam, light, a rainbow. Never calm, never dull.',
  丁癸: 'Rain meets the flame: a hiss, a flicker, and both of you are wide awake.' };
const FEED = { wood: 'Wood feeds fire: the flame grows tall on what is given.', fire: 'Fire feeds earth: ash becomes soil, and soil becomes home.',
  earth: 'Earth feeds metal: the mountain gives up its ore.', metal: 'Metal feeds water: cold stone gathers the dew.', water: 'Water feeds wood: the rain reaches the roots.' };
const HOLD = { wood: 'Roots hold the soil together.', earth: 'The riverbank gives the river its shape.', water: 'Water tempers the flame.',
  fire: 'Fire forges the metal.', metal: 'The blade prunes the tree, and it grows back stronger.' };
const SAME = { wood: 'Two trees side by side: a forest begins.', fire: 'Two fires together: a light seen from far away.', earth: 'Two mountains: a range, a horizon.',
  metal: 'Two blades in one hand: twice as sure.', water: 'Two rivers meet: one current, deeper than before.' };
const pairKey = (a, b, table) => table[a + b] ? a + b : table[b + a] ? b + a : null;
const cap = s => s[0].toUpperCase() + s.slice(1);

/** what two day stems do together, seen from the first person: { type, line, into? } */
export function pairPoem(me, them) {
  const o = SAJU.stemRelation(me, them), el = SAJU.stemEl(me), te = SAJU.stemEl(them);
  if (o.type === '合') return { type: o.type, into: o.into, line: FUSE[pairKey(me, them, FUSE)] };
  if (o.type === '沖') return { type: o.type, line: CLASH[pairKey(me, them, CLASH)] };
  if (o.type === '生') { const from = o.from === 'A' ? el : te;
    return { type: o.type, from: o.from, line: FEED[from] + ' ' + (o.from === 'A' ? `You are ${IMAGE[me]} that feeds ${IMAGE[them]}.` : `${cap(IMAGE[them])} feeds you, ${IMAGE[me]}.`) }; }
  if (o.type === '剋') { const from = o.from === 'A' ? el : te;
    return { type: o.type, from: o.from, line: HOLD[from] + ' ' + (o.from === 'A' ? 'You give them shape.' : 'They give you shape.') }; }
  return { type: o.type, line: SAME[el] };
}
