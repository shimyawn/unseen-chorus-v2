// 氣色 — js/saju.js against two outside calendars, every day 1920–2020 (7 Dec, Hayeon: "만세력 계산 … 깃헙에서 더 찾아서 설치하고 적용").
//   mkdir -p /tmp/sajutools && (cd /tmp/sajutools && npm init -y && npm i manseryeok lunar-javascript)
//   SAJU_LIBS=/tmp/sajutools/node_modules node tests/saju-crosscheck.mjs
// manseryeok (yhj1024, MIT): KASI solar terms, Korea time. lunar-javascript (6tail, MIT): China time.
// The page asks no hour, so a chart is taken at noon: on a day a 節 falls near noon, minutes decide the month pillar.
// Result on 7 Dec 2026: 36,891 days, year/month/day pillars differ from manseryeok on 2 days (UTC+9) and from lunar-javascript on 2 days (UTC+8),
// all of them 節 days whose term fell within 5 minutes of noon. The day pillar never differs.
import path from 'path';
const LIBS = process.env.SAJU_LIBS; if (!LIBS) { console.log('skip: set SAJU_LIBS (see the top of this file)'); process.exit(0); }
const { SAJU } = await import('../js/saju.js');
const { calculateFourPillars } = await import(path.join(LIBS, 'manseryeok/dist/index.js'));
const { default: lunar } = await import(path.join(LIBS, 'lunar-javascript/index.js'));
let n = 0, dKR = [], dCN = [], dayDiff = 0;
for (let t = Date.UTC(1920, 0, 1); t <= Date.UTC(2020, 11, 31); t += 864e5) { const dt = new Date(t), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(); n++;
  const p = c => ['year', 'month', 'day'].map(k => c.pillars[k].join(''));
  const kr = calculateFourPillars({ year: y, month: m, day: d, hour: 12, minute: 0 }).toHanjaObject(), krv = [kr.year.hanja, kr.month.hanja, kr.day.hanja];
  const ec = lunar.Solar.fromYmdHms(y, m, d, 12, 0, 0).getLunar().getEightChar(), cnv = [ec.getYear(), ec.getMonth(), ec.getDay()];
  const o9 = p(SAJU.chart(y, m, d, null, 0, 9)), o8 = p(SAJU.chart(y, m, d, null, 0, 8));
  if (o9.join() !== krv.join()) dKR.push([y, m, d]); if (o8.join() !== cnv.join()) dCN.push([y, m, d]); if (o9[2] !== krv[2] || o8[2] !== cnv[2]) dayDiff++; }
console.log(`${n} days · differ from manseryeok (UTC+9): ${dKR.length} · from lunar-javascript (UTC+8): ${dCN.length} · day pillar: ${dayDiff}`);
if (dayDiff || dKR.length > 5 || dCN.length > 5) { console.log('FAIL', dKR.slice(0, 10), dCN.slice(0, 10)); process.exit(1); } else console.log('PASS');
