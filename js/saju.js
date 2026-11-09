// CLOSER — Version NEW · chart and meeting logic.
// Pure functions, no DOM. Lift into js/saju.js (Version NEW step N1).
// A birthday is used in memory only and dropped once the chart is worked out (CLAUDE.md, privacy).
// Ported from design/version-new/saju-logic.js (Version NEW). ES module.
{
  const STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  const EL = ['wood', 'fire', 'earth', 'metal', 'water'];
  const stemEl = s => EL[Math.floor(STEMS.indexOf(s) / 2)];
  const stemYang = s => STEMS.indexOf(s) % 2 === 0;
  const BR_EL = { 子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire', 午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water' };
  const GEN = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };   // 生: A feeds B
  const CTRL = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };  // 剋: A presses B
  // hidden stems, residual · middle · main (weights .3 · .5 · 1)
  const HIDDEN = { 子: ['壬', '癸'], 丑: ['癸', '辛', '己'], 寅: ['戊', '丙', '甲'], 卯: ['甲', '乙'], 辰: ['乙', '癸', '戊'], 巳: ['戊', '庚', '丙'],
    午: ['丙', '己', '丁'], 未: ['丁', '乙', '己'], 申: ['戊', '壬', '庚'], 酉: ['庚', '辛'], 戌: ['辛', '丁', '戊'], 亥: ['戊', '甲', '壬'] };
  const hiddenWeights = b => HIDDEN[b].length === 2 ? [.3, 1] : [.3, .5, 1];
  // the 24 solar terms from 立春 (sun at 315°), 15° apart
  const TERMS = ['立春', '雨水', '驚蟄', '春分', '清明', '穀雨', '立夏', '小滿', '芒種', '夏至', '小暑', '大暑',
    '立秋', '處暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];
  const TERMS_EN = ['Spring begins', 'Rain water', 'Insects wake', 'Spring equinox', 'Clear and bright', 'Grain rain', 'Summer begins', 'Grain fills', 'Grain in ear', 'Summer solstice', 'Lesser heat', 'Great heat',
    'Autumn begins', 'Heat ends', 'White dew', 'Autumn equinox', 'Cold dew', 'Frost falls', 'Winter begins', 'Lesser snow', 'Great snow', 'Winter solstice', 'Lesser cold', 'Great cold'];
  // plain words for the visitors (Hayeon, 9 Nov: the term names are too technical) — used wherever a visitor reads their season
  const TERMS_PLAIN = ['the first days of spring', 'early spring, when the rain comes', 'spring, as the earth wakes', 'the middle of spring', 'bright spring days', 'the last rains of spring',
    'the start of summer', 'early summer', 'early summer, in full green', 'midsummer', 'the first heat of summer', 'the height of summer',
    'the start of autumn', 'late summer, as it cools', 'early autumn, with dew', 'the middle of autumn', 'autumn, with cold dew', 'late autumn, at first frost',
    'the start of winter', 'early winter, at first snow', 'deep winter snow', 'midwinter', 'the first cold of winter', 'the depth of winter'];

  // ── the sun's apparent longitude (low precision, ~0.01°: good to a few minutes at a term boundary) ──
  function sunLongitude(utcMs) {
    const JD = utcMs / 864e5 + 2440587.5, T = (JD - 2451545) / 36525, rad = Math.PI / 180;
    const L0 = 280.46646 + 36000.76983 * T, M = (357.52911 + 35999.05029 * T) * rad;
    const C = (1.914602 - .004817 * T) * Math.sin(M) + .019993 * Math.sin(2 * M) + .000289 * Math.sin(3 * M);
    const om = (125.04 - 1934.136 * T) * rad;
    return (((L0 + C - .00569 - .00478 * Math.sin(om)) % 360) + 360) % 360;
  }

  // ── the chart. CLOSER asks only the date: three pillars (year, month, day) + the solar term. The hour is supported but not used. ──
  // Conventions (open questions in PLAN-VERSION-NEW.md): no true-solar-time correction; 23:00 starts the next day (子 hour).
  function chart(y, m, d, hour = null, minute = 0, tz = 9) {   // hour stays null in CLOSER
    const h = hour == null ? 12 : hour;
    const utc = Date.UTC(y, m - 1, d, h - tz, minute);
    const lam = sunLongitude(utc), fromSpring = (lam - 315 + 360) % 360;
    const term = Math.floor(fromSpring / 15), monthIdx = Math.floor(fromSpring / 30);    // monthIdx 0 = 寅
    let sy = y; if (m <= 2 && monthIdx >= 10) sy -= 1;                                     // before 立春: last year
    const yS = ((sy - 4) % 10 + 10) % 10, yB = ((sy - 4) % 12 + 12) % 12;
    const mS = ([2, 4, 6, 8, 0][yS % 5] + monthIdx) % 10, mB = (2 + monthIdx) % 12;     // 五虎遁
    let dayMs = Date.UTC(y, m - 1, d); if (hour != null && hour >= 23) dayMs += 864e5;   // 子 hour belongs to the next day
    const di = ((Math.round((dayMs - Date.UTC(1949, 9, 1)) / 864e5) % 60) + 60) % 60;    // 1949-10-01 = 甲子
    const dS = di % 10, dB = di % 12;
    let hourP = null;
    if (hour != null) { const hB = Math.floor((hour + 1) / 2) % 12, hS = ([0, 2, 4, 6, 8][dS % 5] + hB) % 10; hourP = [STEMS[hS], BRANCHES[hB]]; }  // 五鼠遁
    const C = { pillars: { year: [STEMS[yS], BRANCHES[yB]], month: [STEMS[mS], BRANCHES[mB]], day: [STEMS[dS], BRANCHES[dB]], hour: hourP },
      term: { i: term, hz: TERMS[term], en: TERMS_EN[term] }, sunLongitude: +lam.toFixed(2) };
    C.balance = balance(C); C.strong = isStrong(C); C.useful = usefulStem(C);
    return C;
  }
  const pillarList = C => ['year', 'month', 'day', 'hour'].map(k => C.pillars[k]).filter(Boolean);
  const branchesOf = C => pillarList(C).map(p => p[1]);

  // ── five-element balance: each stem 1, hidden stems by weight ──
  function balance(C) {
    const b = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    pillarList(C).forEach(([s, br]) => { b[stemEl(s)] += 1; HIDDEN[br].forEach((h, i) => b[stemEl(h)] += hiddenWeights(br)[i]); });
    return b;
  }
  // ── strength (simple rule): support = own element + the element that feeds it; the month branch counts double ──
  function isStrong(C) {
    const me = stemEl(C.pillars.day[0]), feeder = Object.keys(GEN).find(k => GEN[k] === me), w = { ...C.balance };
    const mb = C.pillars.month[1]; HIDDEN[mb].forEach((h, i) => w[stemEl(h)] += hiddenWeights(mb)[i]);
    const total = Object.values(w).reduce((a, b) => a + b, 0);
    return (w[me] + w[feeder]) / total >= .4;
  }
  // ── useful element 用神 (simple rule, not a full reading) ──
  // 1 調候: born in summer (巳午未) with little Water → 癸 (rain cools); in winter (亥子丑) with little Fire → 丙 (sun warms).
  // 2 otherwise: strong → the element the self feeds (it lets the strength out); weak → the element that feeds the self.
  //   the stem keeps the day stem's yin/yang.
  function usefulStem(C) {
    const mb = C.pillars.month[1], me = stemEl(C.pillars.day[0]);
    if ('巳午未'.includes(mb) && C.balance.water < 1) return '癸';
    if ('亥子丑'.includes(mb) && C.balance.fire < 1) return '丙';
    const el = C.strong ? GEN[me] : Object.keys(GEN).find(k => GEN[k] === me);
    return STEMS[EL.indexOf(el) * 2 + (stemYang(C.pillars.day[0]) ? 0 : 1)];
  }

  // ── relation tables ──
  const key = (a, b) => [a, b].sort().join('');
  const T = (pairs) => Object.fromEntries(pairs.map(([p, v]) => [key(p[0], p[1]), v]));
  const STEM_HE = T([['甲己', 'earth'], ['乙庚', 'metal'], ['丙辛', 'water'], ['丁壬', 'wood'], ['戊癸', 'fire']]);
  const STEM_CHONG = T([['甲庚', 1], ['乙辛', 1], ['丙壬', 1], ['丁癸', 1]]);
  const LIUHE = T([['子丑', 'earth'], ['寅亥', 'wood'], ['卯戌', 'fire'], ['辰酉', 'metal'], ['巳申', 'water'], ['午未', 'fire']]);
  const TRIADS = [['申子辰', 'water'], ['亥卯未', 'wood'], ['寅午戌', 'fire'], ['巳酉丑', 'metal']];      // 三合 (middle = the peak)
  const DIRS = [['寅卯辰', 'wood', 'East'], ['巳午未', 'fire', 'South'], ['申酉戌', 'metal', 'West'], ['亥子丑', 'water', 'North']];  // 方合
  const CHONG = T([['子午', 1], ['丑未', 1], ['寅申', 1], ['卯酉', 1], ['辰戌', 1], ['巳亥', 1]]);
  const XING = T([['寅巳', 'ungrateful'], ['巳申', 'ungrateful'], ['寅申', 'ungrateful'], ['丑戌', 'power'], ['戌未', 'power'], ['丑未', 'power'], ['子卯', 'rude']]);
  const SELF_XING = '辰午酉亥';
  const PO = T([['子酉', 1], ['午卯', 1], ['寅亥', 1], ['巳申', 1], ['辰丑', 1], ['戌未', 1]]);
  const HAI = T([['子未', 1], ['丑午', 1], ['寅巳', 1], ['卯辰', 1], ['申亥', 1], ['酉戌', 1]]);
  const GUIREN = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 辛: '寅午', 壬: '巳卯', 癸: '巳卯' };   // 天乙貴人

  // ── outer layer: day stem × day stem. First match wins: 合 > 沖 > 生 > 剋 > 比和 ──
  // (the Version B build also has ten "signature pairs" between 合 and 沖; keep them there.)
  function stemRelation(a, b) {
    const k = key(a, b), ea = stemEl(a), eb = stemEl(b);
    if (STEM_HE[k]) return { type: '合', name: 'Union', into: STEM_HE[k] };
    if (STEM_CHONG[k]) return { type: '沖', name: 'Clash' };
    if (GEN[ea] === eb) return { type: '生', name: 'Feeding', from: 'A', to: 'B' };
    if (GEN[eb] === ea) return { type: '生', name: 'Feeding', from: 'B', to: 'A' };
    if (CTRL[ea] === eb) return { type: '剋', name: 'Pressing', from: 'A', to: 'B' };
    if (CTRL[eb] === ea) return { type: '剋', name: 'Pressing', from: 'B', to: 'A' };
    return { type: '比和', name: 'Resonance' };
  }
  // ── inner layer: day branch × day branch. Every relation the pair holds, strongest first; the first is the event, the rest are undertones ──
  function branchRelations(x, y) {
    const k = key(x, y), out = [];
    if (LIUHE[k]) out.push({ type: '六合', name: 'Pair union', into: LIUHE[k] });
    TRIADS.forEach(([t, el]) => { if (x !== y && t.includes(x) && t.includes(y) && (x === t[1] || y === t[1])) out.push({ type: '半合', name: 'Half triad', into: el, triad: t }); });
    DIRS.forEach(([t, el, dir]) => { if (x !== y && t.includes(x) && t.includes(y)) out.push({ type: '方合', name: 'Direction', into: el, dir }); });
    if (CHONG[k]) out.push({ type: '沖', name: 'Clash' });
    if (XING[k]) out.push({ type: '刑', name: 'Friction', kind: XING[k] });
    if (x === y && SELF_XING.includes(x)) out.push({ type: '自刑', name: 'Self-friction' });
    if (PO[k]) out.push({ type: '破', name: 'Break' });
    if (HAI[k]) out.push({ type: '害', name: 'Drain' });
    if (!out.length) { const ea = BR_EL[x], eb = BR_EL[y];
      out.push(ea === eb ? { type: '比和', name: 'Resonance' } : GEN[ea] === eb ? { type: '生', name: 'Feeding', from: 'A', to: 'B' } : GEN[eb] === ea ? { type: '生', name: 'Feeding', from: 'B', to: 'A' }
        : CTRL[ea] === eb ? { type: '剋', name: 'Pressing', from: 'A', to: 'B' } : { type: '剋', name: 'Pressing', from: 'B', to: 'A' }); }
    return out;
  }
  // ── the meeting: outer + inner at once, then the extra events ──
  function meet(A, B) {
    const ev = { outer: stemRelation(A.pillars.day[0], B.pillars.day[0]) };
    const inner = branchRelations(A.pillars.day[1], B.pillars.day[1]); ev.inner = inner[0]; ev.undertones = inner.slice(1);
    ev.extra = [];
    const bA = branchesOf(A), bB = branchesOf(B), both = new Set([...bA, ...bB]);
    TRIADS.forEach(([t, el]) => { const full = s => [...t].every(c => s.has(c));
      const inA = full(new Set(bA)), inB = full(new Set(bB));
      if (inA && inB) ev.extra.push({ type: '三合', name: 'Shared triad', triad: t, into: el });                  // both hold it: two rings ring together
      else if (full(both) && !inA && !inB) ev.extra.push({ type: '三合', name: 'Triad across both', triad: t, into: el });   // only together
      else if (inA !== inB && [...t].some(c => (inA ? bB : bA).includes(c))) ev.extra.push({ type: '三合', name: 'Taken into a triad', triad: t, into: el, holder: inA ? 'A' : 'B' }); });   // one holds it, the other shares a branch of it
    DIRS.forEach(([t, el, dir]) => { const full = s => [...t].every(c => s.has(c));
      if (full(both) && !full(new Set(bA)) && !full(new Set(bB))) ev.extra.push({ type: '方合', name: 'Direction across both', triad: t, into: el, dir }); });
    const g = (self, other) => other.filter(b => GUIREN[self.pillars.day[0]].includes(b));
    const gA = g(A, bB), gB = g(B, bA);   // gA: branches of B that guard A
    if (gA.length) ev.extra.push({ type: '天乙貴人', name: 'Guardian', guard: 'B', of: 'A', via: [...new Set(gA)] });
    if (gB.length) ev.extra.push({ type: '天乙貴人', name: 'Guardian', guard: 'A', of: 'B', via: [...new Set(gB)] });
    return ev;
  }
  // public API
  globalThis.__SAJU_API = { STEMS, BRANCHES, EL, HIDDEN, TERMS, TERMS_EN, TERMS_PLAIN, BR_EL, GEN, CTRL, GUIREN, stemEl, stemYang, sunLongitude, chart, balance, stemRelation, branchRelations, meet,
    tables: { STEM_HE, STEM_CHONG, LIUHE, TRIADS, DIRS, CHONG, XING, PO, HAI } };

}
export const SAJU = globalThis.__SAJU_API;
export default SAJU;
