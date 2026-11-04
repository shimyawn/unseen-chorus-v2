// Unseen Chorus — Version B: what makes a resident "me".
// Pure (no DOM) so it can be tested in node. Everything here is a number or a word derived from
// clothing colour and body movement: no image, no face, no skin tone.
import { STEM } from './elements.js';

export const TRAITS_CONFIG = {
  minKpVis: 0.5,
  maxSpeed: 6,           // shoulder-widths per second; faster is tracking noise
  energyFull: 1.8,       // mean limb speed that counts as "full of movement"
  waveMinSpeed: 0.9,     // a hand above the shoulder moving this fast can count as a wave stroke
  waveMinTravel: 0.22,   // shoulder-widths travelled between two direction changes
  waveCount: 3,          // direction changes needed to be "waving"
  raiseMinSec: 0.5,      // both hands up for at least this long
  dancingAt: 0.55, livelyAt: 0.22,
  smileAt: 0.5,
};

// walking style in the world. speed and pause multiply the crowd's values; bounce is in body heights.
export const PERSONAS = {
  waving:   { adj: 'Waving',   gesture: 'wave',  speed: 1.05, bounce: .55, pause: .12 },
  reaching: { adj: 'Reaching', gesture: 'raise', speed: 1.0,  bounce: .45, pause: .14 },
  dancing:  { adj: 'Dancing',  gesture: 'raise', speed: 1.35, bounce: 1.5, pause: .05 },
  smiling:  { adj: 'Smiling',  gesture: 'none',  speed: 1.1,  bounce: .9,  pause: .1  },
  lively:   { adj: 'Lively',   gesture: 'none',  speed: 1.2,  bounce: .7,  pause: .08 },
  quiet:    { adj: 'Quiet',    gesture: 'none',  speed: .72,  bounce: .15, pause: .24 },
};
export const PERSONA_KEYS = Object.keys(PERSONAS);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ───────────────────────── movement while standing at the aura screen ─────────────────────────
export function newMotion(){
  return { sumSpeed: 0, sumSec: 0, energy: 0, waves: 0, raises: 0, upSec: 0, smile: 0, _prev: {}, _dirL: 0, _dirR: 0, _runL: 0, _runR: 0, _up: false };
}
const LIMBS = ['lwr', 'rwr', 'lel', 'rel'];
/**
 * One detection. kp: normalized keypoints, bw: shoulder width × frame width, aspect: frame h / w,
 * handsUp: 0–1 from bodyGeometry. Returns the same state.
 */
export function trackMotion(m, kp, bw, aspect, handsUp, dt, C = TRAITS_CONFIG){
  if (!(dt > 0) || !(bw > 0)) return m;
  // measured against the shoulders: walking past the camera is not the same as moving your arms
  const ls = kp.lsh, rs = kp.rsh, cx = ls && rs ? (ls.x + rs.x) / 2 : 0, cy = ls && rs ? (ls.y + rs.y) / 2 : 0;
  let sum = 0, n = 0;
  for (const name of LIMBS){
    const a = kp[name]; if (!a || a.v < C.minKpVis){ delete m._prev[name]; continue; }
    const x = a.x - cx, y = a.y - cy, b = m._prev[name];
    if (b){ sum += Math.min(C.maxSpeed, Math.hypot(x - b.x, (y - b.y) * aspect) / bw / dt); n++; }
    m._prev[name] = { x, y };
  }
  if (n){ m.sumSpeed += sum / n * dt; m.sumSec += dt; m.energy = clamp(m.sumSpeed / m.sumSec / C.energyFull, 0, 1); }
  for (const [wr, sh, dir, run] of [['lwr', 'lsh', '_dirL', '_runL'], ['rwr', 'rsh', '_dirR', '_runR']]){
    const w = kp[wr], s = kp[sh], prev = m['_w' + wr];
    if (w && s && w.v >= C.minKpVis && w.y < s.y && prev != null){
      const dx = (w.x - cx - prev) / bw, sp = Math.abs(dx) / dt;
      if (sp >= C.waveMinSpeed){
        const d = Math.sign(dx);
        if (m[dir] && d !== m[dir] && m[run] >= C.waveMinTravel){ m.waves++; m[run] = 0; }
        m[dir] = d; m[run] += Math.abs(dx);
      }
    } else { m[dir] = 0; m[run] = 0; }
    m['_w' + wr] = w && w.v >= C.minKpVis ? w.x - cx : null;
  }
  const up = handsUp > .5;
  if (up) m.upSec += dt;
  if (up && !m._up) m.raises++;
  m._up = up;
  return m;
}
export function personaOf(m, C = TRAITS_CONFIG){
  if (m.waves >= C.waveCount) return 'waving';
  if (m.raises >= 1 && m.upSec >= C.raiseMinSec) return 'reaching';
  if (m.energy >= C.dancingAt) return 'dancing';
  if (m.smile >= C.smileAt) return 'smiling';
  if (m.energy >= C.livelyAt) return 'lively';
  return 'quiet';
}
/** what crosses to the world: a few rounded numbers and one word */
export function motionSummary(m, C = TRAITS_CONFIG){
  return { persona: personaOf(m, C), energy: Math.round(m.energy * 100) / 100, smile: m.smile >= C.smileAt };
}

// ───────────────────────── names: no typing, the name is what you did ─────────────────────────
// A name made of images: what you did + your spirit, in the place or season your clothes suggest.
// 'Waving Sun of Summer' · '여름의 손 흔드는 태양'. Same colour words as the reveal card (colourWord).
export const NAME_NOUNS = {
  甲: [['Great Tree', '큰 나무'], ['Pine', '소나무'], ['Oak', '참나무']],
  乙: [['Vine', '덩굴'], ['Wildflower', '들꽃'], ['Willow', '버들']],
  丙: [['Sun', '태양'], ['Sunbeam', '햇살'], ['Blaze', '불길']],
  丁: [['Candle', '촛불'], ['Starlight', '별빛'], ['Firefly', '반딧불']],
  戊: [['Mountain', '산'], ['Ridge', '능선'], ['Great Rock', '큰 바위']],
  己: [['Field', '들판'], ['Garden', '정원'], ['Meadow', '풀밭']],
  庚: [['Iron', '무쇠'], ['Blade', '칼날'], ['Bell', '종']],
  辛: [['Jewel', '보석'], ['Pearl', '진주'], ['Crystal', '수정']],
  壬: [['Ocean', '바다'], ['River', '큰 강'], ['Waterfall', '폭포']],
  癸: [['Rain', '비'], ['Dew', '이슬'], ['Oasis', '오아시스']],
};
export const NAME_SETTINGS = {
  black: ['Midnight', '한밤'], charcoal: ['the Winter Night', '겨울밤'], grey: ['the Rainy Day', '비 오는 날'], 'light grey': ['the Morning Mist', '아침 안개'], white: ['First Snow', '첫눈'],
  burgundy: ['Late Autumn', '늦가을'], red: ['Summer', '여름'], pink: ['Cherry Blossoms', '벚꽃'], magenta: ['the Evening Glow', '저녁노을'],
  brown: ['the Autumn Earth', '가을 땅'], orange: ['Sunset', '해 질 녘'], peach: ['Daybreak', '새벽녘'], beige: ['the Desert', '사막'],
  mustard: ['the Harvest', '추수'], yellow: ['High Noon', '한낮'], 'pale yellow': ['Early Spring', '이른 봄'], cream: ['the Sandy Shore', '모래사장'],
  olive: ['the Old Hills', '옛 언덕'], 'deep green': ['the Deep Forest', '깊은 숲'], green: ['Midsummer', '한여름'], mint: ['the Spring Breeze', '봄바람'],
  teal: ['the Hidden Lagoon', '숨은 호수'], 'pale teal': ['the Clear Stream', '맑은 시내'],
  navy: ['the Deep Sea', '깊은 바다'], blue: ['the Clear Sky', '맑은 하늘'], 'sky blue': ['the Morning Sky', '아침 하늘'], 'slate blue': ['the Dusk', '해거름'],
  purple: ['Twilight', '황혼'], lilac: ['the Dawn', '동틀 녘'],
};
const ADJ_KO = { waving: '손 흔드는', reaching: '하늘로 뻗은', dancing: '춤추는', smiling: '웃는', lively: '뛰노는', quiet: '고요한' };
const hashOf = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
/**
 * autoName('丙', 'waving', { shirt: red }) → 'Waving Sun of Summer'. lang 'ko' → '여름의 손 흔드는 태양'.
 * key: anything stable for this person (their code), so two people in the same colours rarely share a name.
 */
export function autoName(stem, persona, { shirt = null, key = '', lang = 'en' } = {}){
  const key2 = PERSONAS[persona] ? persona : 'quiet', list = NAME_NOUNS[stem], noun = list[key === '' ? 0 : hashOf(key) % list.length];
  const place = shirt ? NAME_SETTINGS[colourWord(shirt)] : null;
  if (lang === 'ko') return `${place ? place[1] + '의 ' : ''}${ADJ_KO[key2]} ${noun[1]}`;
  return `${PERSONAS[key2].adj} ${noun[0]}${place ? ' of ' + place[0] : ''}`;
}
/** the name tag: '丁火 Waving Candle' */
export function nameTag(stem, name){ return `${STEM[stem].hanja} ${name}`; }
/** today's visitor number; storage is localStorage or anything with getItem / setItem */
export function nextDayNumber(storage, now = new Date(), key = 'uc-day-count'){
  const day = now.toDateString(); let rec = { day, n: 0 };
  try { const old = JSON.parse(storage.getItem(key) || 'null'); if (old && old.day === day) rec = old; } catch (_){}
  rec.n++;
  try { storage.setItem(key, JSON.stringify(rec)); } catch (_){}
  return rec.n;
}

// ───────────────────────── colours ─────────────────────────
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** 0 same … about 1 very different. Greys ignore hue. Used to find "my" character at the wall. */
export function colourDistance(a, b){
  if (!a || !b) return 1;
  const chroma = Math.min(a.s, b.s) / 100 * (1 - Math.abs(Math.min(a.l, b.l) - 50) / 50);
  const greyGap = Math.abs((a.s < 15) - (b.s < 15)) * .35;
  return clamp(hueDist(a.h, b.h) / 180 * Math.min(1, chroma * 2.5) * .7 + Math.abs(a.l - b.l) / 100 * .6 + greyGap, 0, 1);
}
/** a real clothing colour → one the hand-drawn figure can wear (stays that colour, keeps ink visible) */
export function wearable(c){ return { h: Math.round(c.h), s: Math.round(clamp(c.s, 0, 86)), l: Math.round(clamp(c.l, 15, 92)) }; }
/** colour → plain word, for "why this spirit" on the reveal card */
export function colourWord({ h, s, l }){
  if (l < 14 || (s < 14 && l < 24)) return 'black';
  if (s < 14) return l > 82 ? 'white' : l > 58 ? 'light grey' : l > 34 ? 'grey' : 'charcoal';
  if (l > 92) return 'white';
  if (h < 15 || h >= 345) return l < 30 ? 'burgundy' : l > 74 ? 'pink' : 'red';
  if (h < 40) return l < 38 ? 'brown' : l > 76 ? (s < 55 ? 'beige' : 'peach') : 'orange';
  if (h < 70) return l < 42 ? 'mustard' : l > 74 ? (s < 60 ? 'cream' : 'pale yellow') : 'yellow';
  if (h < 170) return l > 70 ? 'mint' : l < 30 ? 'deep green' : (h < 100 && s < 50 ? 'olive' : 'green');
  if (h < 200) return l > 70 ? 'pale teal' : 'teal';
  if (h < 250) return l < 30 ? 'navy' : l > 70 ? 'sky blue' : s < 30 ? 'slate blue' : 'blue';
  if (h < 300) return l > 70 ? 'lilac' : 'purple';
  return l > 70 ? 'pink' : l < 32 ? 'burgundy' : 'magenta';
}
/** reading from vision.js → one line that says where the spirit came from */
export function readingReason(r){
  if (!r) return '';
  if (r.accent && r.accentColor && r.shirt) return `Read from the ${colourWord(r.accentColor)} in your ${colourWord(r.shirt)} clothes`;
  return `Read from your ${colourWord(r.color || r.shirt)} clothes`;
}

// ───────────────────────── a stand-in visitor (demo arrivals, operator simulate, benchmark) ─────────────────────────
export function randomTraits(stem, rand = Math.random){
  const a = STEM[stem].aura[0], persona = PERSONA_KEYS[Math.floor(rand() * PERSONA_KEYS.length)];
  const shirt = { h: (a.h + (rand() - .5) * 24 + 360) % 360, s: clamp(a.s + (rand() - .5) * 20, 8, 90), l: clamp(a.l + (rand() - .5) * 16, 15, 90) };
  return {
    shirt,
    accent: rand() < .5 ? { h: rand() * 360, s: 50 + rand() * 30, l: 45 + rand() * 25 } : null,
    hair: null,
    motion: { persona, energy: Math.round(rand() * 100) / 100, smile: rand() < .3 },
    name: autoName(stem, persona, { shirt, key: rand() }),
  };
}
