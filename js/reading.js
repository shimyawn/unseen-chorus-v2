// CLOSER — Version NEW: why your aura looks the way it does, told on the phone (name.html).
// From the three pillars (year · month · day) and the solar term — never the birth date, which the phone never sees.
// A picture of the day you arrived, not a prediction. English; hanja only as stem + element (甲木).
import { SAJU } from './saju.js';
import { nounOf } from './stories.js';

const ELHZ = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const GEN = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
export const stemName = s => s + ELHZ[SAJU.stemEl(s)];          // 甲 → 甲木

// the season ground: one line per solar term (sky, light, what moves) — the same table as design/version-new/aura-logic.html §04
const TERM_LIGHT = [
  'a thaw under a low, pale sun, meltwater and first buds', 'soft, wet light and fine rain', 'a sudden brightness, thunder, insects waking',
  'even light, day and night in balance', 'clear, bright air and falling petals', 'warm rain falling into the fields',
  'longer, warmer days', 'full, humid air, grain swelling', 'strong light and a glare on the awns',
  'the sun straight above, no shadow at all', 'heavy heat and a shimmer over everything', 'the hottest light of the year, hot dust under a high sun',
  'the first cool evening wind', 'heat leaving, dust settling, a mellow light', 'pale, clear light and white dew',
  'even, golden light, the harvest in the air', 'cool, slanting light and cold dew', 'thin light and frost on everything',
  'low grey light and bare branches', 'a dim light and a few first flakes', 'a deep, quiet snow',
  'the longest night, and one spark of returning light', 'hard cold and glints of ice', 'the deepest cold, a green seed waiting under the black',
];
// the branches as places around you (物象, said in English on the phone)
const BRANCH_IMAGE = { 子: 'midnight water', 丑: 'a frozen field', 寅: 'a forest in early spring', 卯: 'spring blossom', 辰: 'rain over the wetlands', 巳: 'rising heat, coiled',
  午: 'the sun at its height', 未: 'a dry summer garden', 申: 'ore and rock, with a spring inside', 酉: 'a jewel, the harvest', 戌: 'a hill at dusk, with embers', 亥: 'deep water, the sea' };
// what each stem becomes when it is carried or worn
export const OBJECT = {
  甲: { hand: 'a staff of living wood', worn: 'a leaf crown' }, 乙: { hand: 'a flowering branch', worn: 'a garland' },
  丙: { hand: 'a small sun', worn: 'a sun halo' }, 丁: { hand: 'a lamp', worn: 'a string of embers' },
  戊: { hand: 'a stone seal', worn: 'a heavy ring' }, 己: { hand: 'a pouch of seeds', worn: 'a sash of soft earth' },
  庚: { hand: 'a broad sword', worn: 'a shard of armour' }, 辛: { hand: 'a jewelled blade', worn: 'a jewel at the brow' },
  壬: { hand: 'a ribbon of river', worn: 'a wave scarf' }, 癸: { hand: 'a drop of rain', worn: 'a veil of mist' },
};
const mainOf = b => SAJU.HIDDEN[b][SAJU.HIDDEN[b].length - 1];

/** how strongly the self shows: 2 the month is its own element (旺), 1 the month feeds it (相), 0 otherwise */
export function seasonTier(chart){
  if (!chart || !chart.month) return 1;
  if (!chart.month[1]) return chart.tier ?? 1;   // a kept link (js/keep.js): no branches, the tier travels with it
  const me = SAJU.stemEl(chart.day[0]), m = SAJU.stemEl(mainOf(chart.month[1]));
  return m === me ? 2 : GEN[m] === me ? 1 : 0;
}

/**
 * chart: the `chart` of the enter message (year/month/day pairs, term, useful) — or null (read from clothes).
 * → { title, lines: [string], closing }
 */
export function readingFor(chart, { stem = null } = {}){
  if (!chart || !chart.day) {
    const s = stem || '甲';
    return { title: `${stemName(s)} · ${nounOf(s)}`, lines: [
      `Without a birthday, the camera read the colour you came in wearing: today you are ${nounOf(s)}, ${stemName(s)}.`,
      'A birthday would show the season you were born into and the places around you. Come back with one, or with a friend.',
    ], closing: 'A picture of today, not a prediction.' };
  }
  const self = chart.day[0], tier = seasonTier(chart), term = chart.term || {}, light = TERM_LIGHT[term.i] ?? '';
  const lines = [];
  lines.push(`You were born at ${term.hz ? term.hz + ', ' : ''}${(term.en || 'your season').toLowerCase()}: ${light}. That light is the ground your aura stands on.`);
  lines.push(`At the centre is ${stemName(self)}, ${nounOf(self)}. ` + (tier === 2 ? 'Born in its own season, it shines at full strength: your aura, your crown and the ground beneath you take its colour.'
    : tier === 1 ? 'The season feeds it, so its colour comes through clearly.' : 'Born outside its season, it glows quietly, and the season colours the space around you.'));
  const ms = chart.month[0], use = chart.useful;
  lines.push(`In one hand you carry ${stemName(ms)}, ${OBJECT[ms].hand} — what you show others.` + (use ? ` In the other you hold ${stemName(use)}, ${OBJECT[use].hand} — what you need, kept close.` : ''));
  lines.push(`You wear ${OBJECT[chart.year[0]].worn}: ${stemName(chart.year[0])}, from the year you were born.`);
  if (chart.year[1] && chart.day[1] && chart.month[1]) lines.push(`Above you, ${BRANCH_IMAGE[chart.year[1]]}. On either side, ${BRANCH_IMAGE[chart.day[1]]}. Underfoot, ${BRANCH_IMAGE[chart.month[1]]}.`);
  return { title: `${stemName(self)} · ${nounOf(self)}`, lines, closing: 'A picture of the day you arrived, not a prediction.' };
}

/**
 * What happened when my avatar met someone at the centre of the world.
 * met: { name?, stem, outer:{type, from?, to?, into?}, inner?:{type}, extra?:[{type, guard?, of?}], me: 'A'|'B' }
 */
export function meetLine(met){
  const o = met.outer || {}, me = met.me || 'A', them = met.name || (met.stem ? nounOf(met.stem) : 'someone'), into = o.into ? ELHZ[o.into] + ' ' + o.into[0].toUpperCase() + o.into.slice(1) : '';
  let s;
  if (o.type === '合') s = `You and ${them} fused into ${into || 'something new'}.`;
  else if (o.type === '生') s = o.from === me ? `You fed ${them}'s light, and it bloomed.` : `${them} fed your light, and you bloomed.`;
  else if (o.type === '剋') s = o.from === me ? `Your colour held ${them}'s.` : `${them}'s colour held yours.`;
  else if (o.type === '比和') s = `You and ${them} are the same element: you pulsed as one.`;
  else if (o.type === '沖') s = `You and ${them} sprang apart — and sparked.`;
  else s = `You met ${them}.`;
  const g = (met.extra || []).filter(x => x.type === '天乙貴人');
  if (g.length === 2) s += ' And you guard each other.';
  else if (g.length === 1) s += g[0].guard === me ? ' And you watch over them.' : ' And they watch over you.';
  if ((met.extra || []).some(x => x.type === '三合')) s += ' Together you close a circle.';
  return s;
}

/**
 * The aura of fate (Hayeon, 9 Nov): who goes well with you, said as an aura you could see.
 * First the stem that fuses with yours (天干合: 甲己 乙庚 丙辛 丁壬 戊癸 — together a new element),
 * then, with a chart, the element you need (用神) as a second kind of person to look for.
 * → { title, lines: [string], partner, need }
 */
const FUSE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
const INTO = { 甲: 'Earth', 己: 'Earth', 乙: 'Metal', 庚: 'Metal', 丙: 'Water', 辛: 'Water', 丁: 'Wood', 壬: 'Wood', 戊: 'Fire', 癸: 'Fire' };
const LOOK = { wood: 'green', fire: 'red', earth: 'golden', metal: 'silver-white', water: 'blue' };
const ELN = { wood: 'wood', fire: 'fire', earth: 'earth', metal: 'metal', water: 'water' };
const auraOf = s => `a ${SAJU.stemYang(s) ? 'bright' : 'soft'} ${LOOK[SAJU.stemEl(s)]} aura of ${ELN[SAJU.stemEl(s)]} — ${stemName(s)}, ${nounOf(s)}`;
export function fateFor(chart, { stem = null } = {}){
  const self = chart && chart.day ? chart.day[0] : (stem || '甲'), partner = FUSE[self], need = chart && chart.useful ? chart.useful : null;
  const lines = [`You go well with someone who carries ${auraOf(partner)}. Stand close, and your two auras fuse into ${INTO[self]}.`];
  if (need && SAJU.stemEl(need) !== SAJU.stemEl(partner)) lines.push(`And look for ${auraOf(need)}: what you need, close by.`);
  return { title: 'Your aura of fate', lines, partner, need };
}
