// Unseen Chorus — Version B: a spoken birthday decides the spirit.
// The spirit is the stem of the day you were born (日干), from the 60-day cycle, which has run unbroken for
// centuries. The birth hour is not asked, so someone born after 23:00 may belong to the next day by some traditions.
// Text comes from a speech model, so this reads English, Mandarin and Cantonese, and forgives the usual
// mishearings (月 and 越 sound the same in Cantonese, 號 is often written 好). Nothing here is stored.
import { STEM_ORDER } from './elements.js';

export const BIRTHDAY = { minYear: 1900, minMouth: .35, mouthLead: 1.6 };

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ───────── the day stem ─────────
function julianDay(y, m, d){
  const a = Math.floor((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3;
  return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
}
/** Gregorian date → its stem, e.g. 2000-01-01 → '戊' (a 戊午 day) */
export function dayStem(y, m, d){ return STEM_ORDER[(julianDay(y, m, d) + 49) % 10]; }

const realDate = (y, m, d) => { const D = new Date(Date.UTC(y, m - 1, d)); return D.getUTCFullYear() === y && D.getUTCMonth() === m - 1 && D.getUTCDate() === d; };
const fullYear = (yy, now) => yy >= 100 ? yy : (yy <= now.getFullYear() % 100 ? 2000 + yy : 1900 + yy);

/** A lunar birthday (農曆) → Gregorian, using the browser's own Chinese calendar. Leap months count as the plain month. */
export function lunarToSolar(y, m, d){
  const f = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  for (let t = Date.UTC(y, 0, 1), end = Date.UTC(y + 1, 2, 1); t < end; t += 864e5){
    const P = Object.fromEntries(f.formatToParts(t).map(x => [x.type, x.value]));
    if (+P.relatedYear === y && P.month === String(m) && +P.day === d){ const D = new Date(t); return { y: D.getUTCFullYear(), m: D.getUTCMonth() + 1, d: D.getUTCDate() }; }
  }
  return null;
}

function finish(parts, lunar, now){
  const y = fullYear(parts.y, now); let { m, d } = parts, sy = y;
  if (lunar){ const s = lunarToSolar(y, m, d); if (!s) return null; sy = s.y; m = s.m; d = s.d; }
  if (y < BIRTHDAY.minYear || !realDate(sy, m, d) || Date.UTC(sy, m - 1, d) > now.getTime()) return null;
  return { y: sy, m, d, stem: dayStem(sy, m, d), lunar: !!lunar, said: lunar ? { y, m: parts.m, d: parts.d } : null };
}
/** A date typed on the phone → the same result as a spoken one, or null if it isn't a real day in the past. */
export function birthFromParts(y, m, d, { lunar = false, now = new Date() } = {}){
  if (![y, m, d].every(Number.isInteger) || y < 100) return null;
  try { return finish({ y, m, d }, lunar, now); } catch (_){ return null; }
}
/** For the screen, so visitors can check what was heard. */
export function birthdayLabel(b){ const s = b.said || b; return `${MONTH_NAMES[s.m - 1]} ${s.d}, ${s.y}${b.lunar ? ' (lunar)' : ''}`; }

// ───────── Chinese: 一九九五年三月十二號 · 95年3月12日 · 十二月廿三 ─────────
const ZH_NUM = '[0-9]+|[零〇○一二两兩三四五六七八九十廿卅百千]+';
const ZH_DIGIT = { 零: 0, '〇': 0, '○': 0, 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
function zhNumber(s){
  if (/^[0-9]+$/.test(s)) return +s;
  if (!/[十廿卅百千]/.test(s)) return +[...s].map(c => ZH_DIGIT[c]).join('');
  let total = 0, cur = 0;
  for (const c of s){
    if (c === '廿'){ total += 20; cur = 0; } else if (c === '卅'){ total += 30; cur = 0; }
    else if (c === '千'){ total += (cur || 1) * 1000; cur = 0; } else if (c === '百'){ total += (cur || 1) * 100; cur = 0; } else if (c === '十'){ total += (cur || 1) * 10; cur = 0; }
    else cur = ZH_DIGIT[c];
  }
  return total + cur;
}
function readChinese(text){
  const years = [], mds = [];
  const rest = text.replace(new RegExp(`(${ZH_NUM})\\s*年|([0-9]{4}|[零〇○一二两兩三四五六七八九]{4})(?=\\s*[0-9零〇○一二两兩三四五六七八九十]{1,3}\\s*[月越粤粵])`, 'g'), (all, a, b, at) => {
    years.push({ y: zhNumber(a || b), at }); return ' '.repeat(all.length);
  });
  for (const x of rest.matchAll(new RegExp(`(${ZH_NUM})\\s*[月越粤粵]\\s*(${ZH_NUM})?`, 'g'))){
    const m = zhNumber(x[1]), d = x[2] ? zhNumber(x[2]) : null;
    if (m >= 1 && m <= 12) mds.push({ m, d, at: x.index });
  }
  return pairUp(years, mds);
}
function pairUp(years, mds){
  const whole = [], free = [...years]; let part = null;
  for (const md of mds){
    if (!md.d){ part = part || { m: md.m }; continue; }
    if (free.length){ free.sort((a, b) => Math.abs(a.at - md.at) - Math.abs(b.at - md.at)); whole.push({ y: free.shift().y, m: md.m, d: md.d }); }
    else part = part || { m: md.m, d: md.d };
  }
  if (!whole.length && !part && years.length) part = { y: years[0].y };
  else if (part && !part.d && free.length) part.y = free[0].y;
  return { whole, part };
}

// ───────── English: March 12th 1995 · the twelfth of March, nineteen ninety five · 3/12/95 ─────────
const UNIT = { zero: 0, oh: 0, o: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const TEEN = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
const FILLER = new Set(['the', 'of', 'and', 'in', 'year', 'on', 'day', 'a']);
const MONTH_AT = t => { const i = t.length >= 3 ? MONTH_NAMES.findIndex(n => n.toLowerCase().startsWith(t.slice(0, 3)) && (n.toLowerCase().startsWith(t) || t === 'sept')) : -1; return t === 'may' ? 5 : i >= 0 ? i + 1 : 0; };

function tokens(text){
  return (text.toLowerCase().match(/\d+(?:st|nd|rd|th)?|[a-z]+/g) || []).filter(w => !FILLER.has(w)).map(w => {
    const dig = w.match(/^(\d+)(st|nd|rd|th)?$/);
    if (dig) return { dig: +dig[1], len: dig[1].length, ord: !!dig[2] };
    const month = MONTH_AT(w); if (month) return { month };
    if (w in UNIT) return { unit: UNIT[w] };
    if (w in TEEN) return { teen: TEEN[w] };
    if (w in TENS) return { tens: TENS[w] };
    if (w in ORD) return { ordn: ORD[w] };
    if (w === 'hundred' || w === 'thousand') return { [w]: true };
    return { other: true };
  });
}
function readDay(T, i){
  const a = T[i], b = T[i + 1]; if (!a) return null;
  if (a.dig != null) return a.len <= 2 && a.dig >= 1 && a.dig <= 31 ? { v: a.dig, n: 1 } : null;
  if (a.tens && a.tens <= 30){
    const more = b && (b.unit || b.ordn);
    if (more && more < 10) return { v: a.tens + more, n: 2 };
    return { v: a.tens, n: 1 };
  }
  if (a.ordn) return { v: a.ordn, n: 1 };
  if (a.teen) return { v: a.teen, n: 1 };
  if (a.unit) return { v: a.unit, n: 1 };
  return null;
}
// "ninety five", "twelve", "oh three": the last two digits of a year
function twoDigits(T, i){
  const a = T[i], b = T[i + 1]; if (!a) return null;
  if (a.tens) return b && b.unit ? { v: a.tens + b.unit, n: 2 } : { v: a.tens, n: 1 };
  if (a.teen) return { v: a.teen, n: 1 };
  if (a.unit === 0 && b && b.unit != null) return { v: b.unit, n: 2 };
  return null;
}
function readYear(T, i){
  const a = T[i], b = T[i + 1]; if (!a) return null;
  if (a.dig != null){
    if (a.len === 4) return { v: a.dig, n: 1 };
    if (a.len === 2 && b && b.dig != null && b.len === 2 && (a.dig === 19 || a.dig === 20)) return { v: a.dig * 100 + b.dig, n: 2 };
    return a.len === 2 ? { v: a.dig, n: 1, short: true } : null;
  }
  if (a.unit === 2 && b && b.thousand){ const r = T[i + 2] && (twoDigits(T, i + 2) || (T[i + 2].unit ? { v: T[i + 2].unit, n: 1 } : null)); return { v: 2000 + (r ? r.v : 0), n: r ? 2 + r.n : 2 }; }
  if (a.teen === 19 || a.tens === 20){
    const c = a.teen === 19 ? 1900 : 2000;
    if (b && b.hundred) return { v: c, n: 2 };
    const r = twoDigits(T, i + 1); if (r) return { v: c + r.v, n: 1 + r.n };
  }
  // one nine nine five · nine five
  if (a.unit != null && b && b.unit != null){
    const run = []; for (let k = i; k < i + 4 && T[k] && T[k].unit != null; k++) run.push(T[k].unit);
    if (run.length === 4) return { v: +run.join(''), n: 4 };
    if (run.length === 2) return { v: +run.join(''), n: 2, short: true };
    return null;
  }
  const r = twoDigits(T, i); return r ? { ...r, short: true } : null;
}
function readEnglish(text){
  const T = tokens(text), whole = []; let part = null;
  // a speech model lost in a language it doesn't know writes runs of numbers: 8-8-9-10-10-10…
  const garbled = T.filter(t => t.dig != null).length > 4;
  for (let i = 0; i < T.length;){
    const t = T[i];
    // March 12 (1995)
    if (t.month){
      const d = readDay(T, i + 1);
      if (d){
        const y = readYear(T, i + 1 + d.n);
        if (y){ whole.push({ y: y.v, m: t.month, d: d.v }); i += 1 + d.n + y.n; continue; }
        // a year said just before it: 1995 March 12
        const back = readYear(T, Math.max(0, i - 1)), back2 = readYear(T, Math.max(0, i - 2));
        const before = i >= 2 && back2 && back2.n === 2 ? back2 : i >= 1 && back && back.n === 1 ? back : null;
        if (before){ whole.push({ y: before.v, m: t.month, d: d.v }); i += 1 + d.n; continue; }
        part = part || { m: t.month, d: d.v }; i += 1 + d.n; continue;
      }
      const y = readYear(T, i + 1);
      if (y && !y.short) { part = part || { m: t.month, y: y.v }; i += 1 + y.n; continue; }
      part = part || { m: t.month }; i++; continue;
    }
    // 12 March (1995)
    const d = readDay(T, i);
    if (d && T[i + d.n] && T[i + d.n].month){
      const m = T[i + d.n].month, y = readYear(T, i + d.n + 1);
      if (y){ whole.push({ y: y.v, m, d: d.v }); i += d.n + 1 + y.n; continue; }
      part = part || { m, d: d.v }; i += d.n + 1; continue;
    }
    // 1995-03-12 · 3/12/95 · 12 25 1995: month first, unless the first number can't be a month
    if (garbled){ i++; continue; }
    if (t.dig != null && t.len === 4){
      const m = readDay(T, i + 1), dd = m && readDay(T, i + 1 + m.n);
      if (m && dd && m.v <= 12){ whole.push({ y: t.dig, m: m.v, d: dd.v }); i += 1 + m.n + dd.n; continue; }
    }
    if (d && !T[i + d.n]?.month){
      const b = readDay(T, i + d.n), y = b && readYear(T, i + d.n + b.n);
      if (b && y && (d.v <= 12 || b.v <= 12)){
        const dayFirst = d.v > 12;
        whole.push({ y: y.v, m: dayFirst ? b.v : d.v, d: dayFirst ? d.v : b.v }); i += d.n + b.n + y.n; continue;
      }
    }
    // a year alone answers "and the year?"
    const y = readYear(T, i);
    if (y && !y.short && !part) part = { y: y.v };
    i += y ? y.n : 1;
  }
  return { whole, part };
}

// ───────── both together ─────────
/**
 * text → { dates: [{ y, m, d, stem, lunar, said }], part }
 * dates are real days in the past; part is what was heard of an unfinished one ({ m, d }, { y }, { m }).
 */
export function readBirthday(text, { now = new Date() } = {}){
  const s = String(text || '').normalize('NFKC'), lunar = /农历|農曆|农曆|阴历|陰曆|阴曆|旧历|舊曆|舊历|lunar/i.test(s);
  const zh = /[一-鿿]/.test(s) ? readChinese(s) : { whole: [], part: null }, en = readEnglish(s);
  const dates = [], seen = new Set();
  for (const w of [...zh.whole, ...en.whole]){
    const b = finish(w, lunar, now); if (!b) continue;
    const k = `${b.y}-${b.m}-${b.d}`; if (!seen.has(k)){ seen.add(k); dates.push(b); }
  }
  return { dates, part: dates.length ? null : (zh.part || en.part), lunar };
}
/** "March 12" now and "1995" a moment later make one date. Returns { date } or { part }. */
export function joinParts(a, b, { lunar = false, now = new Date() } = {}){
  const P = { ...(a || {}), ...(b || {}) };
  if (P.y != null && P.m && P.d){ const date = finish(P, lunar, now); return date ? { date } : { part: b }; }
  return { part: P };
}
/** What to ask next, for the caption. */
export function askNext(part){
  if (!part) return '';
  if (part.m && part.d) return `${MONTH_NAMES[part.m - 1]} ${part.d} — and the year?`;
  if (part.m) return `${MONTH_NAMES[part.m - 1]}${part.y ? ` ${part.y}` : ''} — and the day?`;
  return `${part.y} — and the month and day?`;
}

// ───────── two people, one microphone ─────────
/**
 * Who said it? people: [{ id, x, mouth, birthAt }] on screen now. mouth = how much their jaw moved during the speech;
 * birthAt = when they last gave a birthday, or null.
 * 1. one person: them. 2. one mouth clearly moved most: them. 3. taking turns: the leftmost who hasn't said it yet.
 * 4. everyone has said it: whoever said it last is probably correcting a mishearing.
 * Returns [{ id, date }]. A breath with two dates goes to two people.
 */
export function assignSpeakers(dates, people, C = BIRTHDAY){
  const out = [], left = [...people].sort((a, b) => a.x - b.x);
  for (const date of dates){
    if (!left.length) break;
    const byMouth = [...left].sort((a, b) => (b.mouth || 0) - (a.mouth || 0)), top = byMouth[0], next = byMouth[1];
    let who;
    if (left.length === 1) who = left[0];
    else if ((top.mouth || 0) >= C.minMouth && (top.mouth || 0) >= (next.mouth || 0) * C.mouthLead) who = top;
    else who = left.find(p => p.birthAt == null) || [...left].sort((a, b) => b.birthAt - a.birthAt)[0];
    out.push({ id: who.id, date }); left.splice(left.indexOf(who), 1);
  }
  return out;
}
/** Whose turn the screen is asking: the leftmost person here who hasn't given a birthday. */
export function turnOf(people){ return [...people].filter(p => p.birthAt == null).sort((a, b) => a.x - b.x)[0] || null; }

// ───────── when does the spirit appear ─────────
/**
 * Birthday given: at once. Otherwise the colour reading waits for a smile, or for the short asking time to pass,
 * and longer while someone is in the middle of giving it. Nothing to ask with: no wait at all.
 * waited: how long this person has been asked. Two people are asked one at a time, so the other's clock stays at 0.
 */
/** Someone in the world is dropped as soon as they're out of sight, or after a while if they stay: seen again, they are someone new */
export const forgetNow = ({ sent, present, sentFor = 0 }, sec = 15) => !!sent && (!present || sentFor >= sec);
/** Two people, one click: the shutter waits while anyone here is still being decided. people: [{ here, deciding }] */
export const clickReady = people => !people.some(p => p.here && p.deciding);
/** After the click, walking away is entering. True while they're out of sight and not yet in the world: the screen waits, so Come closer can't come before the goodbye */
export const goingNow = ({ present, shot, sent }) => !!shot && !sent && !present;
export function revealNow({ birth, pinned, seenFor, waited = seenFor, hasReading, smiled, voiceReady, busy }, C){
  if (birth) return true;
  if (seenFor < C.readSec || !(hasReading || pinned)) return false;
  if (pinned || !voiceReady || smiled) return true;
  if (waited < C.listenSec) return false;
  return !(busy && waited < C.holdSec);
}
