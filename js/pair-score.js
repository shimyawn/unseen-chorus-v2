// 氣色 — js/pair-score.js: the chemistry of two auras as one number (Hayeon, 9 Dec 08:04: "두 명이 같이 서거나 같이 QR을 보여줬을 때 궁합 점수처럼 퍼센티지로 —
// 카메라에서도, 월드에서도"). Shared by the Aurascope and the world so the same two people get the same number on both screens.
// The day stems' relation sets the base (合 highest, 沖 lowest; every relation is a good one to have, so nothing goes under 60),
// the charts, when both are known, move it a little (the day branches, a triad or a guardian across the two), and a small
// fixed offset from the pair keeps different pairs from reading the same.
import { SAJU } from './saju.js';

const BASE = { '合': 92, sig: 88, '生': 84, '比和': 76, '剋': 68, '沖': 62 };
const INNER = { '六合': 4, '半合': 2, '方合': 2, '沖': -3, '刑': -2, '破': -1, '害': -2 };

// (Hayeon, 9 Dec 10:24: an easter egg) these two always read 100%. Kept as their three pillars, never as dates: together the year,
// month and day pillars name one day, so nothing else can match them.
const EGG = [{ year: '辛巳', month: '癸巳', day: '丙戌' }, { year: '辛巳', month: '乙未', day: '甲申' }];
const pil = (c, k) => { const v = c && c.pillars && c.pillars[k]; return v ? (Array.isArray(v) ? v.join('') : String(v)) : ''; };
const isEgg = (c, e) => pil(c, 'year') === e.year && pil(c, 'month') === e.month && pil(c, 'day') === e.day;
export function pairScore(a, b, chartA = null, chartB = null, rel = null){
  if ((isEgg(chartA, EGG[0]) && isEgg(chartB, EGG[1])) || (isEgg(chartA, EGG[1]) && isEgg(chartB, EGG[0]))) return 100;
  let s = BASE[rel && rel.type] ?? BASE[(SAJU.stemRelation(a, b) || {}).type] ?? 74;
  if (chartA && chartB && chartA.pillars && chartB.pillars){
    try { const ev = SAJU.meet(chartA, chartB);
      if (ev.inner) s += INNER[ev.inner.type] || 0;
      for (const x of ev.extra || []) s += x.type === '天乙貴人' ? 2 : 3;
    } catch (_) {}
    const key = [chartA.pillars.day, chartB.pillars.day].sort().join(''); let h = 0; for (const c of key) h = (h * 31 + c.codePointAt(0)) >>> 0; s += (h % 5) - 2;
  } else { let h = 0; for (const c of [a, b].sort().join('')) h = (h * 31 + c.codePointAt(0)) >>> 0; s += (h % 5) - 2; }
  return Math.max(55, Math.min(99, Math.round(s)));
}
