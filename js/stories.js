// Unseen Chorus — Version B: who you are, told in images (물상). Saju reads each of the ten stems as a thing in nature:
// 甲 the great tree, 癸 the rain. These words reach the visitor's phone, and the world uses them to say what their avatar is up to.
// No dependencies but elements.js: name.html loads this file on the phone.
import { STEM, ELEMENTS, GENERATES, CONTROLS } from './elements.js';

const STORY = {
  甲: { noun: 'a great tree', doing: 'Walking straight ahead, planting saplings', image: 'You are the great tree on the hill: one trunk, rising straight. You grow slowly and you do not bend easily, and in your shade others find their place. A storm can take a branch. It rarely takes the tree.' },
  乙: { noun: 'a vine', doing: 'Winding along, leaving flowers behind', image: 'You are the vine and the wild flower. Where a tree would break, you go round. You find the crack in the wall and bloom in it, and you climb by holding on to others. What looks soft in you is the part that never gives up.' },
  丙: { noun: 'the sun', doing: 'Shining on everyone you pass', image: 'You are the midday sun. You don\'t choose who gets your light, and nothing in you is hidden. People feel warmer when you come in, often before they know why. Even you have to set, and you always come up again.' },
  丁: { noun: 'a candle', doing: 'Carrying a flame, sharing it with passers-by', image: 'You are the candle in the dark room and the star far off. A small light, but the one people look for at night. You burn close, for those near you, and lighting another flame takes nothing away from yours.' },
  戊: { noun: 'a mountain', doing: 'Moving slowly, and people gather where you stop', image: 'You are the mountain. You don\'t go to anyone. They come to you, and rest on you, and leave lighter. Weather passes over you and you stay. Inside, under all that stillness, you are holding more than anyone has seen.' },
  己: { noun: 'a field', doing: 'Sowing seeds as you go', image: 'You are the field and the garden, soft earth that has been worked by hand. Whatever is given to you, you grow. You rarely get the credit for the harvest and you don\'t much mind. Everything here started somewhere like you.' },
  庚: { noun: 'iron', doing: 'Marching straight, striking sparks', image: 'You are raw iron, the rock before it is a blade. You are honest to the point of being hard, and you keep your word because you can\'t do otherwise. Fire doesn\'t ruin you. Fire is how you become what you are for.' },
  辛: { noun: 'a jewel', doing: 'Stopping to flash, so everything near you glints', image: 'You are the cut jewel. Small, exact, and clearer than anything around you. You feel every scratch, and you shine the more you are polished. You take in plain light and hand it back as colour.' },
  壬: { noun: 'the ocean', doing: 'Rolling like a tide, colouring the street', image: 'You are the ocean and the great river. Nothing stops you for long: you go round it, or under it, or you wait and wear it away. You carry everything, you are wider than you look, and no one has seen how deep you go.' },
  癸: { noun: 'the rain', doing: 'Surfing your own wake through the crowd', image: 'You are the rain, the dew and the morning mist. You arrive quietly and everything grows afterwards. You slip through the gaps other people don\'t see, and you make your own way. Nobody thanks the dew, and nothing would be green without it.' },
};
/** the spirit as a thing, for sentences: 'a great tree' */
export const nounOf = stem => STORY[stem].noun;
/** what the avatar is doing when nothing else is happening */
export const doingOf = stem => STORY[stem].doing;

const elementOf = stem => STEM[stem].element, enOf = el => ELEMENTS[el].en;
const feederOf = el => Object.keys(GENERATES).find(e => GENERATES[e] === el), keeperOf = el => Object.keys(CONTROLS).find(e => CONTROLS[e] === el);

/**
 * { how, image, ties }: how we know, who you are, how you stand with the others.
 * born: from a birthday. Otherwise reason says what was read from their clothes.
 */
export function storyFor(stem, { born = false, reason = '' } = {}){
  const S = STEM[stem], el = elementOf(stem);
  const how = born
    ? `You were born on a ${S.hanja} day. In the old calendar every day has its own character, and the one you were born on is called the self: the part of a chart that is you.`
    : `${reason ? reason + '. ' : ''}A birthday would tell who you are for life. Today, what you came in wearing says this.`;
  const ties = `${enOf(feederOf(el))} feeds you, and you feed ${enOf(GENERATES[el])}. ${enOf(keeperOf(el))} keeps you in shape, and you keep ${enOf(CONTROLS[el])} in shape. Other ${enOf(el)} spirits are your kin.`;
  return { how, image: STORY[stem].image, ties };
}

/** what happened when my avatar met someone: { title, text } for the phone. They: their name if they have one. */
export function meetingStory(mine, theirs, rel, { name = '' } = {}){
  const noun = nounOf(theirs), title = name ? `You met ${noun}: ${name}!` : `You met ${noun}!`, gave = rel.from === mine, line = rel.text.en;
  if (rel.type === '生') return { title, text: `${gave ? 'You give it your energy.' : 'It gives you its energy.'} ${line}.` };
  if (rel.type === '剋') return { title, text: `${gave ? 'You hold it in check.' : 'It holds you in check.'} ${line}.` };
  if (rel.type === 'sig') return { title, text: `${gave ? 'You have something it needs.' : 'It has something you need.'} ${line}.` };
  return { title, text: `${line}.` };
}
