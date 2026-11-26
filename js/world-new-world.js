// CLOSER · Version NEW — the world: grey crowd, arrivals, the centre stage and its queue, lifecycle, teaser.
// Ported from design/version-new/world-proto.html (v2); spec BRIEF-2026-11-09.md (B3, B4, C). See docs/WORLD-NEW.md.
// createWorld({ SAJU, sound, storage, onEvent }) → world. The page (world.html) owns the canvas, keys, channel and loop.
import { figureOf, figureSprite, crowdSprite, interactionOf } from './figure.js';
const FIG = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('people') !== 'dots';   // (20 Nov) the people are the figures of light; world.html?people=dots = the dotted bodies of before
import { FACE_COL, faceSprite, faceDot, drawElementFace, UW, UH, TAU, hsl, rng, P, KEYS, GREY, GREY_D, EL, ELCOL, GEN, light, deep, mixc, sprite, dot, ELEV, SQ, UP, dotE, floorDot, envFloor, seasonCol,
  YIN, FORM, TOP, PATTERN, BU, BW, BH, bodyBitmap, isDark, SPOT_C, SHADE, lightE } from './world-new-art.js';
// the ink of words and lines: dark on paper, warm white on the dark theme
const INK = (a = 1) => isDark() ? `rgba(243,240,232,${a})` : `rgba(20,24,36,${a})`;

export function createWorld({ SAJU, sound = null, storage = null, onEvent = () => {}, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) } = {}) {
// sound adapter: { on, call(day, branch, opts), noticed(), meeting(S) } — silent if null
const SOUND = { get on() { return !!(sound && sound.on); } };
const AURA_SOUND = { call: (...a) => sound && sound.call(...a), UI: { noticed: () => sound && sound.noticed() } };
function soundMeeting(S) { if (sound) sound.meeting(S); }
const dbg = { on: false, fps: 0, frameMs: 0 };

// ─────────────── config (all timings in seconds) ───────────────
const CFG = {
  greyMin: 34, greyMax: 62, totalCap: 120, greyEvery: 2.2, greyLeaveRate: 1 / 120,
  auraCap: 60, lifetime: 25 * 60, leaveEvery: 2,
  walk: [8, 15], walkIn: 80, stageWalk: 220, convert: 3,
  meet: 12, meetBusy: 8, queueBusy: 2, queueCap: 6, solo: 7, soloShort: 4, part: 1.4,
  crowdMeet: 10, idleWait: 3, partnerCooldown: 30,
  teaserLen: 14, teaserGap: 300, teaserQuiet: 20,
  welcomeLen: 5.5, welcomeGap: 20,   // the welcome that covers the wall once a newcomer has entered (Hayeon, 9 Nov); closer together → words only
  snapshotEvery: 3, beat: 60 / 66,
};
const MEET = [960, 520], LINE_A = [-40, 1120], LINE_B = [1960, -80], SPOT = 64, STAGE_R = 230;
const DIR = (() => { const dx = LINE_B[0] - LINE_A[0], dy = LINE_B[1] - LINE_A[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
const fdist = (x, y, a, b) => Math.hypot(x - a, (y - b) / SQ);   // distance on the floor
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const back = k => { k = Math.max(0, Math.min(1, k)); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };   // snap with a small overshoot
const win = (e, a, b, r = .5) => ease((e - a) / r) * (1 - ease((e - (b - r)) / r));
// ─────────────── people ───────────────
let W = null, clearPaper = false;
function newId(prefix) { return prefix + (W.nextId++).toString(36); }
function makeGrey(x, y, ang) { const r = W.r;
  return { kind: 'grey', id: newId('g'), x, y, ang, v: CFG.walk[0] + r() * (CFG.walk[1] - CFG.walk[0]), s: .95 + r() * .25, sT: 1, state: 'wander', seed: Math.floor(r() * 1e9),
    wide: r(), tall: r(), ph: r() * 6, turnAt: W.t + 3 + r() * 6 }; }
function auraFrom(p, chart, name) {   // turn a person record into an aura-holder (three pillars)
  const pl = chart.pillars, full = !!(pl.month && pl.year && pl.day && pl.day[1]);
  const mb = full ? pl.month[1] : null, mainOf = b => SAJU.HIDDEN[b][SAJU.HIDDEN[b].length - 1];
  Object.assign(p, { kind: 'aura', chart, full, name: name || null, day: pl.day[0], branch: full ? pl.day[1] : null,
    month: full ? mainOf(mb) : pl.day[0], mstem: full ? pl.month[0] : pl.day[0], year: full ? pl.year[0] : pl.day[0], guard: chart.useful || pl.day[0],
    gifts: [], met: new Set(), specks: Array.from({ length: 10 }, () => [W.r() * TAU, Math.sqrt(W.r()), W.r() * 6]), rise: Array.from({ length: 24 }, () => [W.r() * 2 - 1, W.r(), W.r() * 2 + 2, W.r()]), side: W.r() < .5 ? -1 : 1 });
  p.tier = !full ? 1 : EL[p.month] === EL[p.day] ? 2 : GEN[EL[p.month]] === EL[p.day] ? 1 : 0;
  const ti = chart.term && Number.isInteger(chart.term.i) ? chart.term.i : null;   // the camera's environment, laid on the floor
  p.env = { term: ti, month: p.month, side: full ? mainOf(pl.day[1]) : null, back: full ? mainOf(pl.year[1]) : null };
  p.bmp = null; return p;
}
const auraHolders = () => W.people.filter(p => p.kind === 'aura' && p.state !== 'convert');
const greys = () => W.people.filter(p => p.kind === 'grey');

// ─────────────── the world ───────────────
function reset(opts = {}) {
  const seed = opts.seed ?? 2026;
  W = { r: rng(seed), t: 0, people: [], queue: [], pending: [], seen: new Set(), nextId: 1, stage: { state: 'idle', since: 0 }, lastArrival: -99, lastLeave: 0, lastGrey: 0,
    teaser: { on: false, t0: 0, last: -CFG.teaserGap + 60 }, errors: [], lod: 0, started: now(), notes: [], script: opts.script || null, snapAt: 0 };
  const r = W.r; let tries = 0;
  while (greys().length < (CFG.greyMin + CFG.greyMax) / 2 && tries++ < 5000) { const x = r() * UW, y = 40 + r() * (UH - 80);
    if (fdist(x, y, ...MEET) < STAGE_R + 60 || W.people.some(q => fdist(x, y, q.x, q.y) < 90)) continue; W.people.push(makeGrey(x, y, r() * TAU)); }
  if (opts.residents) for (let i = 0; i < opts.residents; i++) {   // script mode: a few who came earlier
    let x, y, k = 0; do { x = 120 + r() * (UW - 240); y = 80 + r() * (UH - 160); } while ((fdist(x, y, ...MEET) < STAGE_R + 80 || W.people.some(q => fdist(x, y, q.x, q.y) < 110)) && k++ < 400);
    const p = makeGrey(x, y, r() * TAU); auraFrom(p, randomChart(r), null); p.created = Date.now() - (opts.residents - i) * 600e3; p.born = -(opts.residents - i) * 120; p.base = 1.05; p.sT = p.s = 1.05; W.people.push(p); }
}
function randomChart(r) { const y = 1955 + Math.floor(r() * 54), m = 1 + Math.floor(r() * 12), d = 1 + Math.floor(r() * 28); return compactChart(SAJU.chart(y, m, d)); }
const compactChart = C => ({ pillars: { year: C.pillars.year, month: C.pillars.month, day: C.pillars.day }, term: C.term, useful: C.useful, strong: C.strong });

// an arrival from the camera screen: {type:'enter', id, name, chart:{pillars,term,useful}} (or {birthday:'YYYY-MM-DD'} for tests only)
function enter(msg) {
  if (!W || !msg || !msg.id || W.seen.has(msg.id)) return false;
  W.seen.add(msg.id);
  let chart = msg.chart || null;
  if (chart && !chart.pillars && chart.day) chart = { pillars: { year: chart.year, month: chart.month, day: chart.day }, term: chart.term, useful: chart.useful, strong: chart.strong, balance: chart.balance };   // the enter message (js/channel.js)
  if (!chart && msg.birthday) { const [y, m, d] = msg.birthday.split('-').map(Number); chart = compactChart(SAJU.chart(y, m, d)); }
  if (!chart && msg.stem) chart = { pillars: { day: [msg.stem, null] }, useful: msg.stem };   // clothing colour only: a self, no pillars
  if (!chart) chart = randomChart(W.r);
  const a = { id: msg.id, chart, name: msg.name || null, at: W.t, code: msg.code || null, no: msg.no ?? null, pairId: msg.pairId || null, photo: !!msg.photo };
  if (W.teaser.on) { W.pending.push(a); return true; }   // queued while the teaser plays
  startArrival(a); return true;
}
function startArrival(a) {   // a grey walks in from the bottom edge (the side of the camera screen) and lights up
  const r = W.r, x = MEET[0] + (r() - .5) * 700, p = makeGrey(x, UH + 50, -Math.PI / 2);
  Object.assign(p, { state: 'enterNew', tx: x, ty: UH - 150 - r() * 60, pend: a, s: 1, sT: 1 }); p.id = a.id; W.people.push(p); W.lastArrival = W.t;
  if (!W.queue.includes(a.id)) W.queue.push(a.id);   // the place in the queue is kept from the moment of arrival (first come, first served)
}
function convert(p) {   // the grey person takes on the new aura
  const a = p.pend || {}; p.created = Date.now(); p.born = W.t; p.isNew = true; p.base = 1.2; p.sT = 1.5; p.noteAt = W.t; p.code = a.code || null; p.no = a.no ?? null; p.pairId = a.pairId || null; delete p.pend;
  onEvent('arrived', p);
  if (!W.teaser.on) { const big = W.t - (W.welcomeLast ?? -99) > CFG.welcomeGap; W.welcome = { t0: W.t, id: p.id, name: p.name || '', day: p.day, x: p.x, y: p.y, big }; W.welcomeLast = W.t; }
  p.state = 'queue'; if (!W.queue.includes(p.id)) W.queue.push(p.id); placeQueue();
  if (SOUND.on && p.branch) AURA_SOUND.call(p.day, p.branch, undefined, { vel: .55 });
}
function slotOf(i, n) { const x = MEET[0] + (i - (n - 1) / 2) * Math.min(82, 1500 / Math.max(1, n)), y = MEET[1] + STAGE_R * SQ + 78 + Math.abs(i - (n - 1) / 2) ** 1.6 * 6; return [x, y]; }
function placeQueue() { W.queue = W.queue.filter(id => byId(id)); const n = W.queue.length; W.queue.forEach((id, i) => { const p = byId(id); if (!p || p.state === 'enterNew' || p.state === 'convert') return; [p.tx, p.ty] = slotOf(i, n); if (p.state !== 'go' && p.state !== 'wait') p.state = 'go'; if (p.state === 'wait' && fdist(p.x, p.y, p.tx, p.ty) > 4) p.state = 'go'; p.goSpeed = 120; }); }
const byId = id => W.people.find(p => p.id === id);
function wanderingAuras() { return W.people.filter(p => p.kind === 'aura' && p.state === 'wander'); }
function nearestTo(list, x, y) { return list.slice().sort((a, b) => fdist(a.x, a.y, x, y) - fdist(b.x, b.y, x, y)); }

// ─────────────── the stage ───────────────
function begin(a, b, isNew, mode = 'meet') {
  const S = W.stage; Object.assign(S, { state: 'gather', a, b, isNew, mode, since: W.t, ev: null, played: false, gagX: null, gag: null });
  if (mode === 'solo') { a.state = 'go'; a.tx = MEET[0]; a.ty = MEET[1]; a.goSpeed = CFG.stageWalk; a.sT = 2.1; return; }
  [[a, -1], [b, 1]].forEach(([p, k]) => { p.state = 'go'; p.tx = MEET[0] + DIR[0] * SPOT * k; p.ty = MEET[1] + DIR[1] * SPOT * k * SQ; p.goSpeed = CFG.stageWalk; p.sT = 2.1; });
}
function meetEv(A, B) { if (A.full && B.full) return SAJU.meet(A.chart, B.chart); return { outer: SAJU.stemRelation(A.day, B.day), inner: null, undertones: [], extra: [] }; }
function stageLen() { const S = W.stage; if (S.mode === 'solo') return S.short ? CFG.soloShort : CFG.solo; if (!S.isNew) return CFG.crowdMeet; return W.queue.length >= CFG.queueBusy ? CFG.meetBusy : CFG.meet; }
function stageStep() {
  const S = W.stage, t = W.t;
  if (W.teaser.on) return;
  if (S.state === 'idle') {
    const head = W.queue.length ? byId(W.queue[0]) : null;
    if (head && (head.state === 'wait' || head.state === 'go' || head.state === 'queue')) {
      W.queue.shift(); placeQueue(); if (head.waitTold) { head.waitTold = false; onEvent('waiting', head, false); }
      const short = W.queue.length >= CFG.queueCap;                                 // the queue must never run away
      const partner = short ? null : nearestTo(wanderingAuras().filter(p => !p.isNew && t - (p.leftStage ?? -99) > CFG.partnerCooldown && !p.met.has(head.id)), ...MEET)[0];
      const relaxed = partner || short ? partner : nearestTo(wanderingAuras().filter(p => t - (p.leftStage ?? -99) > 8 && !p.met.has(head.id)), ...MEET)[0];   // rather a meeting than a solo
      if (relaxed) begin(head, relaxed, true); else { begin(head, null, true, 'solo'); S.short = short; }
    } else if (!W.queue.length && t - S.since > CFG.idleWait) {
      const two = nearestTo(wanderingAuras().filter(p => t - (p.leftStage ?? -99) > CFG.partnerCooldown), ...MEET).slice(0, 2);
      if (two.length === 2) begin(two[0], two[1], false); else S.since = t;
    }
  } else if (S.state === 'gather') {
    const ps = S.mode === 'solo' ? [S.a] : [S.a, S.b];
    if (ps.some(p => !byId(p.id))) { endStage(); return; }
    if (ps.every(p => fdist(p.x, p.y, p.tx, p.ty) < 3) || t - S.since > 8) {
      ps.forEach(p => { p.x = p.tx; p.y = p.ty; p.state = 'stage'; });
      Object.assign(S, { state: S.mode === 'solo' ? 'solo' : 'meet', since: t, ev: S.mode === 'solo' ? null : meetEv(S.a, S.b), len: 0 }); S.len = stageLen(); S.pick = Math.floor(W.r() * 1e6);
      onEvent(S.mode === 'solo' ? 'solo' : 'meet', S.a, S.b, S.ev);
      if (SOUND.on) { if (S.mode === 'solo') S.a.branch && AURA_SOUND.call(S.a.day, S.a.branch); else soundMeeting(S); }
    }
  } else if (S.state === 'meet' || S.state === 'solo') {
    const e = t - S.since;
    if (!S.isNew && W.queue.length && e > 2) S.len = Math.min(S.len, e + 1.2);   // a crowd pair gives way to a newcomer
    if (S.isNew && S.mode !== 'solo' && W.queue.length >= CFG.queueBusy) S.len = Math.min(S.len, Math.max(e + 2, CFG.meetBusy));   // the queue grew: keep it moving
    if (e > S.len) Object.assign(S, { state: 'part', since: t });
  } else if (S.state === 'part' && t - S.since > CFG.part) {
    const ps = S.mode === 'solo' ? [S.a] : [S.a, S.b];
    if (S.mode !== 'solo') [[S.a, S.b], [S.b, S.a]].forEach(([p, o]) => { p.gifts.push(o.day); if (p.gifts.length > 6) p.gifts.shift(); p.met.add(o.id); p.lastMet = { id: o.id, name: o.name, day: o.day, outer: S.ev && S.ev.outer, me: p === S.a ? 'A' : 'B' };
      const ch = o.full ? { year: o.chart.pillars.year, month: o.chart.pillars.month, day: o.chart.pillars.day, term: o.chart.term, useful: o.chart.useful } : null;
      (p.metList = p.metList || []).unshift({ name: o.name || null, stem: o.day, chart: ch, outer: S.ev ? S.ev.outer : null, inner: S.ev ? S.ev.inner : null, extra: S.ev ? S.ev.extra : [], me: p === S.a ? 'A' : 'B', at: new Date().toISOString() });
      if (p.metList.length > 5) p.metList.length = 5; });
    ps.forEach(p => { const an = Math.atan2(p.y - MEET[1], p.x - MEET[0] + (p === S.a ? -1 : 1)) + (W.r() - .5) * .5;   // step briskly off the stage, then wander
      p.state = 'exit'; p.tx = MEET[0] + Math.cos(an) * (STAGE_R + 150); p.ty = MEET[1] + Math.sin(an) * (STAGE_R + 150) * SQ; p.goSpeed = 140;
      p.leftStage = t; p.sT = p.isNew ? 1.2 : (p.base || 1); p.ang = an; p.v = CFG.walk[1]; p.fx = null; });
    const pa = S.a, pb = S.b, wasMeet = S.mode !== 'solo';
    endStage(); if (wasMeet) onEvent('parted', pa, pb);
  }
}
function endStage() { Object.assign(W.stage, { state: 'idle', since: W.t, a: null, b: null, ev: null, mode: 'meet', short: false }); }

// ─────────────── the step ───────────────
function step(dt) {
  W.t += dt; const t = W.t, r = W.r;
  // scripted arrivals (exports, tests)
  if (W.script) while (W.script.length && W.script[0][0] <= t) { const [, msg] = W.script.shift(); enter(msg); }
  // teaser: only in a quiet moment (or from the operator menu)
  if (W.teaser.on && t - W.teaser.t0 > CFG.teaserLen) { W.teaser.on = false; W.teaser.last = t; const p = W.pending.splice(0); p.forEach(startArrival); onEvent('teaser', false); }
  if (!W.teaser.on && W.autoTeaser !== false && !W.queue.length && W.stage.state === 'idle' && t - W.teaser.last > CFG.teaserGap && t - W.lastArrival > CFG.teaserQuiet && !W.people.some(p => p.state === 'enterNew' || p.state === 'convert')) playTeaser();
  stageStep();
  // the grey crowd: keep it between min and max, and below the total
  const nA = auraHolders().length, nG = greys().length, target = Math.max(CFG.greyMin, Math.min(CFG.greyMax, CFG.totalCap - nA));
  if (nG < target && t - W.lastGrey > CFG.greyEvery) { W.lastGrey = t; const e = edgePoint(r); const p = makeGrey(e[0], e[1], 0); p.state = 'enter'; [p.tx, p.ty] = interiorPoint(r); W.people.push(p); }
  if (nG > target + 2 && t - W.lastGrey > CFG.greyEvery) { W.lastGrey = t; const g = greys().find(p => p.state === 'wander'); if (g) leave(g); }
  // the oldest aura-holders walk out: past their lifetime, or over the cap
  if (t - W.lastLeave > CFG.leaveEvery) { const wand = auraHolders().filter(p => p.state === 'wander').sort((a, b) => a.born - b.born);
    const over = nA - CFG.auraCap, old = wand.find(p => t - p.born > CFG.lifetime);
    if ((over > 0 || old) && wand.length) { leave(over > 0 ? wand[0] : old); W.lastLeave = t; } }
  // people
  const stageBusy = W.stage.state !== 'idle' || W.queue.length;
  for (const p of W.people) {
    p.s += (p.sT - p.s) * Math.min(1, dt * (p.state === 'stage' || p.state === 'go' && p.goSpeed === CFG.stageWalk ? 3 : .8));
    if (p.isNew && p.state === 'wander' && t - p.leftStage > 14) { p.sT = 1; p.isNew = false; p.base = 1; }
    if (p.state === 'wander') {
      if (t > p.turnAt) { p.ang += (r() - .5) * 1.2; p.turnAt = t + 4 + r() * 8; if (p.kind === 'grey' && r() < CFG.greyLeaveRate * 8 && nG > CFG.greyMin) leave(p); }
      const m = 60; if (p.x < m) p.ang = 0 + (r() - .5); if (p.x > UW - m) p.ang = Math.PI + (r() - .5); if (p.y < m) p.ang = Math.PI / 2 + (r() - .5); if (p.y > UH - m) p.ang = -Math.PI / 2 + (r() - .5);
      const d = fdist(p.x, p.y, ...MEET); if (stageBusy && d < STAGE_R + 110) { const away = Math.atan2(p.y - MEET[1], p.x - MEET[0]); p.ang += Math.sin(away - p.ang) * dt * 4;
        if (d < STAGE_R + 30) { p.x += Math.cos(away) * 40 * dt; p.y += Math.sin(away) * 40 * dt * SQ; } }   // the stage is kept clear
      p.x += Math.cos(p.ang) * p.v * dt; p.y += Math.sin(p.ang) * p.v * dt * SQ;
    } else if (p.state === 'go' || p.state === 'exit' || p.state === 'enter' || p.state === 'enterNew' || p.state === 'leave') {
      const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy), sp = p.state === 'go' || p.state === 'exit' ? Math.min(p.goSpeed || 120, Math.max(40, l * 4)) : p.state === 'leave' ? 40 : CFG.walkIn;
      const v = Math.min(l, sp * dt); if (l > .5) { p.x += dx / l * v; p.y += dy / l * v; p.ang = Math.atan2(dy / SQ, dx); }
      if (l < 2) {
        if (p.state === 'enter' || p.state === 'exit') p.state = 'wander';
        else if (p.state === 'enterNew') { auraFrom(p, p.pend.chart, p.pend.name); p.state = 'convert'; p.convAt = t; if (SOUND.on) AURA_SOUND.UI.noticed(); }
        else if (p.state === 'leave') { p.gone = true; if (p.kind === 'aura') onEvent('left', p); }
        else if (p.state === 'go' && W.queue.includes(p.id)) { p.state = 'wait'; if (!p.waitTold) { p.waitTold = true; onEvent('waiting', p, true); } }
      }
    } else if (p.state === 'convert' && t - p.convAt > CFG.convert) convert(p);
  }
  // remove those who walked out; prune caches
  if (W.people.some(p => p.gone)) { W.people.filter(p => p.gone).forEach(p => { p.bmp = null; for (const k of relCache.keys()) if (k.includes(p.id)) relCache.delete(k); }); W.people = W.people.filter(p => !p.gone); }
  if (t - W.snapAt > CFG.snapshotEvery && !W.script) { W.snapAt = t; saveSnapshot(); }
}
function edgePoint(r) { const e = Math.floor(r() * 4); return e === 0 ? [-50, 60 + r() * (UH - 120)] : e === 1 ? [UW + 50, 60 + r() * (UH - 120)] : e === 2 ? [100 + r() * (UW - 200), -50] : [100 + r() * (UW - 200), UH + 50]; }
function interiorPoint(r) { let x, y, k = 0; do { x = 120 + r() * (UW - 240); y = 90 + r() * (UH - 180); } while (fdist(x, y, ...MEET) < STAGE_R + 80 && k++ < 50); return [x, y]; }
function leave(p) { const opts = [[-80, p.y], [UW + 80, p.y], [p.x, -80], [p.x, UH + 80]], d = [p.x, UW - p.x, p.y / SQ, (UH - p.y) / SQ], i = d.indexOf(Math.min(...d)); p.state = 'leave'; [p.tx, p.ty] = opts[i]; }

// ─────────────── drawing ───────────────
const R_OF = p => 30 * p.s, H_OF = p => 92 * p.s * UP;
// the dark theme's crowd (19 Nov 20:32): everyone not yet lit by an aura walks in a plain pool of light, a dark figure against it. The pool lies on the
// floor a little behind the feet (up the picture, in this oblique view), so the standing body is seen against it. Colourless, so an aura still
// reads at once as "this one has been found".
function spotFloor(g, p, a) {
  if (a <= 0) return; const s = p.s, y = p.y - 6 * s;
  if (FIG) { disc(g, discSprite('dusk', [42, 14, 78], [224, 30, 46], 0), p.x, y, 40 * s, .3 * a); if (W.lod < 2) ripple(g, ringSprite('dusk', [225, 22, 78]), p, y, 12 * s, 58 * s, .5 * a, W.t, W.lod ? 1 : 2); return; }   // (16:15) a small quiet disc with one thin ring: the crowd is there, the colours carry the picture
  if (W.lod < 2) lightE(g, SPOT_C, p.x, y, 96 * s, 96 * s * SQ, .22 * a, .05);
  lightE(g, SPOT_C, p.x, y, 54 * s, 54 * s * SQ, .42 * a, .3);
}
// the spotlight each person stands in, as on the posters (Hayeon, 20 Nov 16:12: "조명 스포트라이트처럼 비추는 거는 유지 — 포스터 에스테틱처럼"):
// a disc of light with a clear edge lying on the floor, bright at the feet, in the visitor's own two colours (their figure's pool: the solar term),
// with a thin ring per element in the chart. The crowd's is plain: white on the dark floor, a pale disc with a grey rim on paper.
const discC = new Map();
function discSprite(key, c0, c1, rings) { let c = discC.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), h = (c, a) => `hsla(${Math.round(c[0])},${Math.round(c[1])}%,${Math.round(c[2])}%,${a})`;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 126); gr.addColorStop(0, h([c0[0], c0[1], 94], .95)); gr.addColorStop(.3, h(c0, .85)); gr.addColorStop(.7, h(c1, .6)); gr.addColorStop(.86, h(c1, .5)); gr.addColorStop(.93, h(c1, .12)); gr.addColorStop(1, h(c1, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); for (let i = 1; i <= rings; i++) { g.strokeStyle = h([c0[0], 50, 96], .55 - i * .07); g.lineWidth = 1.6; g.beginPath(); g.arc(128, 128, 126 * (.26 + i * .12), 0, TAU); g.stroke(); }
  if (discC.size > 400) discC.clear(); discC.set(key, c); return c; }
const figF = p => { if (!p.figF || p.figFk !== p.day) { const c = p.chart, pl = c && c.pillars; p.figFk = p.day; p.figF = figureOf({ stem: p.day, chart: pl ? { year: pl.year, month: pl.month, day: pl.day, term: c.term, useful: c.useful, strong: c.strong, balance: c.balance } : { year: [p.year, null], month: [p.month, null] } }, p.seed % 9973); } return p.figF; };
// (16:42, Hayeon: "파동 있는 느낌 좋다 — 가만있는 군중들도 무채색 파동 느낌으로") rings that spread from the feet and fade, like a slow wave
function ringSprite(key, c) { let s = discC.get('r' + key); if (s) return s; s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d'); g.strokeStyle = `hsla(${c[0]},${c[1]}%,${c[2]}%,1)`; g.lineWidth = 2.2; g.beginPath(); g.arc(64, 64, 61, 0, TAU); g.stroke();
  g.globalAlpha = .35; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 59, 0, TAU); g.stroke(); discC.set('r' + key, s); return s; }
function ripple(g, sp, p, y, r0, r1, a, t, n = 2, speed = .28) { for (let k = 0; k < n; k++) { const u = ((t * speed + p.ph * .37 + k / n) % 1); disc(g, sp, p.x, y, r0 + (r1 - r0) * u, a * Math.sin(u * Math.PI) * (1 - u * .4)); } }
function disc(g, sp, x, y, r, a) { if (a <= .004) return; const k = g.globalAlpha; g.globalAlpha = k * Math.min(1, a); g.drawImage(sp, x - r, y - r * SQ, 2 * r, 2 * r * SQ); g.globalAlpha = k; }
function drawFloor(g, p, t, alpha = 1) {
  const tz = W.teaser.on ? teaserMix(t) : null;
  if (tz && tz.dress > 0 && p.tStem) { const c = P[p.tStem]; floorDot(g, c, p.x, p.y, 40 * p.s, .62 * tz.dress * alpha); floorDot(g, light(c, 12), p.x, p.y, 16 * p.s, .5 * tz.dress * alpha); }
  if (p.kind === 'grey') { if (isDark()) spotFloor(g, p, alpha); else { if (FIG) { disc(g, discSprite('paper', [40, 20, 98], [225, 12, 84], 0), p.x, p.y - 4 * p.s, 34 * p.s, .6 * alpha); if (W.lod < 2) ripple(g, ringSprite('paper', [225, 12, 62]), p, p.y - 4 * p.s, 10 * p.s, 48 * p.s, .4 * alpha, W.t, W.lod ? 1 : 2); } else floorDot(g, GREY, p.x, p.y, 20 * p.s, .22 * alpha); } return; }
  if (isDark() && p.state === 'convert') spotFloor(g, p, alpha * (1 - Math.min(1, (t - p.convAt) / CFG.convert)));   // the plain light gives way as the aura comes
  if (tz && tz.strip > 0) alpha *= 1 - tz.strip;
  const R = R_OF(p) * (p.fx?.scale || 1), conv = p.state === 'convert' ? 0 : 1, a = alpha * (p.fx ? 1 - (p.fx.pale || 0) * .5 : 1);
  if (p.state === 'wander' && W.lod < 2) { const dx = Math.cos(p.ang), dy = Math.sin(p.ang) * SQ; for (let k = 3; k >= 1; k--) floorDot(g, P[p.year], p.x - dx * k * 12 * p.s, p.y - dy * k * 12 * p.s, (20 - k * 3) * p.s, .08 * a); }
  // the pool of light that follows each person, like the poster's discs (Hayeon, 9 Nov): a wide soft halo, a deep core, the self's light inside
  // (9 Nov, later) its colours are the camera's environment: the solar term wide, the day branch at the sides, the year branch behind, the month branch underfoot
  envFloor(g, p.env || { term: null, month: p.month }, p.x, p.y, R, a * conv, W.lod, t + p.ph);
  if (FIG) { const F = figF(p); disc(g, discSprite('a' + F.pool[0].join() + F.pool[1].join() + F.rings, F.pool[0], F.pool[1], F.rings), p.x, p.y - 3 * p.s, R * (p.state === 'stage' ? 2.05 : 1.55) * (1 + .03 * Math.sin(t * 1.4 + p.ph)), .9 * a * conv);
    if (W.lod < 2) ripple(g, ringSprite('a' + F.pool[0].join(), [F.pool[0][0], 70, 88]), p, p.y - 3 * p.s, R * .5, R * (p.state === 'stage' ? 2.9 : 2.1), .6 * a * conv, t, 2, .22); }   // the poster's disc of light, in their own colours
  if (!p.env || !p.env.side) floorDot(g, light(P[p.day], 8), p.x, p.y, R * .75, .6 * a * conv, .2);   // without a day branch (clothes only), the self's light at the feet
  if (!W.lod) p.specks.forEach(([an, d, ph], i) => { if (i % 3) return; dot(g, light(seasonCol(p.env, P[p.month]), 14), p.x + Math.cos(an) * d * R * .8, p.y + Math.sin(an) * d * R * .8 * SQ, 1.3 * p.s, (.3 + .3 * Math.sin(t * 2 + ph)) * a, .2); });
  p.gifts.forEach((k, i) => { const an = t * .5 + i * 1.7 + p.ph; dot(g, P[k], p.x + Math.cos(an) * R * .95, p.y + Math.sin(an) * R * .95 * SQ, 1.8 * p.s, .8 * a, .2); });
}
function drawFigure(g, p, t, RS, alpha = 1) {
  const fx = p.fx || {}, sc = p.s * (fx.scale || 1), H = 92 * sc * UP, ph = t + p.ph, still = p.state === 'stage' || p.state === 'wait' || p.state === 'convert', amp = still ? .3 : 1;
  const tz = W.teaser.on ? teaserMix(t) : null;
  let conv = p.state === 'convert' ? Math.min(1, (t - p.convAt) / CFG.convert) : p.kind === 'aura' ? 1 : 0;
  if (tz && tz.strip > 0) conv *= 1 - tz.strip;   // the teaser: every aura fades away for a moment
  const el = p.kind === 'aura' ? EL[p.day] : 'grey', tier = p.tier ?? 0, find = p.findUntil > t ? 1 : 0;
  let bob = 0, sx = 1, sy = 1, skew = 0;
  if (el === 'fire') bob = Math.abs(Math.sin(ph * 6)) * .03 * amp; if (el === 'metal') bob = Math.pow(Math.abs(Math.sin(ph * 3.2)), 3) * .07 * amp;
  if (el === 'earth') { sy = 1 - .05 * Math.abs(Math.sin(ph * 3)) * amp; sx = 2 - sy; } if (el === 'wood') skew = Math.sin(ph * 1.8) * .06 * amp; if (el === 'water') skew = Math.sin(ph * 3) * .04 * amp;
  if (el === 'grey') bob = Math.abs(Math.sin(ph * 5)) * .012 * amp;
  if (find) bob += Math.abs(Math.sin(t * 7)) * .12;
  if (fx.pulse) { sx *= 1 + fx.pulse; sy *= 1 + fx.pulse; }
  const lean = (p.lean || 0) * .18 + (fx.bow || 0) * .32 * (fx.bowDir || 1);
  g.globalAlpha = alpha;
  if (tz && tz.dress > 0 && p.tStem) { const c = P[p.tStem], k = tz.dress;   // the teaser: everyone wears an aura for a moment, like the poster
    dotE(g, light(c, 6), p.x, p.y - H * .5, H * .5, H * .95, .5 * k, .2);
    for (let i = 0; i < 10; i++) { const u = ((t * .5 + i / 10 + p.ph) % 1); dot(g, i % 2 ? c : light(c, 14), p.x + Math.sin(i * 2.3 + p.ph) * H * .22, p.y - H * (.2 + u * 1.1), 1.8, .8 * Math.sin(u * Math.PI) * k, .2); } }
  // the self's aura around the body, by season tier (grey: none)
  if (conv > 0) { const glow = (.32 + tier * .2) * (fx.glow || 1) * conv * (1 - (fx.pale || 0) * .6), gr = H * (.78 + tier * .18) * (fx.glow > 1 ? 1.2 : 1);   /* stronger and wider, as on the camera (Hayeon, 9 Nov) */ dotE(g, light(P[p.day], 6), p.x, p.y - H * .62, gr * (.5 + tier * .08), gr * .82, glow, .2);   // 日干 around the head and chest
    if (p.env && p.env.side) dotE(g, light(P[p.env.side], 4), p.x, p.y - H * .2, gr * .42, gr * .4, glow * .9, .2); }   // 日支: the aura low on the body (10:34)
  if (p.state === 'convert') { const k = Math.sin(conv * Math.PI); dot(g, [44, 96, 84], p.x, p.y - H * .5, H * (.6 + conv * .8), .55 * k, .2); for (let i = 0; i < 14; i++) { const u = (conv * 2 + i / 14) % 1; dot(g, [44, 92, 78], p.x + Math.sin(i * 2.3) * H * .3, p.y - H * (.2 + u * .9), 1.6, .8 * Math.sin(u * Math.PI) * k, .2); } }
  // the body: one bitmap, moved and shaped by its element
  const draw = (bmp, a) => { if (a <= 0) return; g.save(); g.globalAlpha = alpha * a; g.translate(p.x, p.y - bob * H); g.transform(sx, 0, -(skew + lean), sy, 0, 0); const k = H / (BU * UP) * UP / 1; const s2 = (92 * sc * UP) / BU; g.scale(s2, s2); g.drawImage(bmp, -BW / 2, -BH + 6, BW, BH); g.restore(); };
  const dark = isDark();
  if (FIG) {   // the figure of light: the body and its head in one bitmap
    const q = Math.max(.5, Math.min(2, RS * .7)), put = (sp, a) => { if (a <= 0) return; g.save(); g.globalAlpha = alpha * a * (fx.alpha ?? 1); g.translate(p.x, p.y - (bob + (fx.lift || 0)) * H); g.transform(sx, 0, -(skew + lean), sy * (fx.squash || 1), 0, 0); const big = p.state === 'stage' || p.state === 'convert' || p.state === 'enterNew' || (p.state === 'go' && p.goSpeed === CFG.stageWalk), s2 = H * (big ? 1.12 : .86) / 190, thin = big ? 1 : .82;   // (16:15) walking among the others they are small and slender; at the centre, full
      g.drawImage(sp.c, -sp.w / 2 * s2 * thin, -sp.footY * s2, sp.w * s2 * thin, sp.h * s2); g.restore(); };
    if (conv < 1) put(crowdSprite(p.seed % 4, q, dark), (1 - conv) * (dark ? .9 : .75));
    if (conv > 0) { if (!p.fig || p.figKey !== p.day + q) { p.figKey = p.day + q; p.fig = figureSprite(figF(p), q); }
      if (fx.pale) g.filter = `saturate(${1 - fx.pale * .85}) brightness(${1 + fx.pale * .18})`; put(p.fig, conv); g.filter = 'none'; }
    p.headU = -1.15;
  } else {
  if (conv < 1) draw(bodyBitmap(p, dark ? 'shadow' : 'grey', RS), (1 - conv) * (dark ? .92 : .6));   // the grey crowd steps back so the colours carry the picture (10:41); on the dark theme a silhouette in its pool of light (19 Nov)
  if (conv > 0) { if (fx.pale) g.filter = `saturate(${1 - fx.pale * .85}) brightness(${1 + fx.pale * .18})`; draw(bodyBitmap(p, 'aura', RS), conv); g.filter = 'none'; }
  // the face: the day stem's element (grey: a soft grey blob)
  const hu = p.headU ?? -.88, hx = p.x - hu * (skew + lean) * H, hy = p.y + hu * H * sy - bob * H, fr = H * .1;
  if (conv < 1) { const dk = tz && p.kind === 'grey' && p.tStem ? tz.dress : 0;
    if (dark) { dot(g, SHADE, hx, hy, fr * 1.3, .95 * (1 - conv) * (1 - dk), .3); lightE(g, SPOT_C, hx, hy - fr * .8, fr * .75, fr * .4, .34 * (1 - conv) * (1 - dk), .1); }   // a dark head, the light catching the top of it
    else { dot(g, [222, 8, 74], hx, hy, fr * 1.5, .7 * (1 - conv) * (1 - dk), .2); dot(g, [222, 8, 60], hx, hy, fr, .6 * (1 - conv) * (1 - dk), .2); }
    if (dk > 0) drawElementFace(g, p.tStem, hx, hy, fr, t, dk); }
  if (conv > 0 && W.lod >= 2 && p.state !== 'stage') dot(g, light(P[p.day], 12), hx, hy, fr * 1.4, .8 * conv, .2);
  else if (conv > 0) drawElementFace(g, p.day, hx, hy, fr * (1 + tier * .12) * (1 + (fx.bloom || 0) * .4), t, conv * (.75 + tier * .12) * (1 - (fx.pale || 0) * .55));
  }
  if (p.kind === 'aura' && conv >= 1) {
    // rising particles of the self (more in season, doubled in a bloom)
    const nRise = W.lod >= 2 ? 0 : Math.min(18, Math.round((4 + tier * 4) * (fx.glow || 1) * (W.lod ? .5 : 1)));
    for (let i = 0; i < nRise; i++) { const [ox, ph2, life, w] = p.rise[i % p.rise.length], u = ((t / life + ph2 + i * .13) % 1), bx = p.x + ox * H * .17, by = p.y - H * (.15 + w * .7);
      let x = bx, y = by; if (el === 'wood') { y -= u * H * .6; x += Math.sin(u * 5 + ph2 * 9) * 4; } if (el === 'fire') { y -= u * u * H * .7; x += Math.sin(t * 6 + ph2 * 9) * 2; }
      if (el === 'water') { y += u * H * .35; x += ox * u * 14; } if (el === 'earth') { y += u * (p.y - by); x += ox * Math.sin(u * Math.PI) * 10; } if (el === 'metal') { x = p.x + ox * H * .17 * (1 + (1 - u) * .9); y = by - (1 - u) * 6; }
      dot(g, tier === 0 && i % 2 ? seasonCol(p.env, P[p.month]) : w < .3 ? P[p.day] : light(P[p.day], 14), x, y, 1.7 * p.s * (1 - u * .4), Math.sin(u * Math.PI) * .8 * (1 - (fx.pale || 0) * .7), .2); }
    // the familiar (month stem) beside, the satellite (useful) circling
    const fa = ph * 1.3, mx = p.x + (p.side * .27 + Math.cos(fa) * .03) * H, my = p.y - (.5 + Math.sin(fa) * .05 + bob) * H;
    dot(g, light(P[p.mstem], 12), mx, my, 5 * p.s, .35, .2); dot(g, P[p.mstem], mx, my, 2 * p.s, .9, .25);
    const ga = t * .5 + p.ph, gx = p.x + Math.cos(ga) * R_OF(p) * 1.1, gy = p.y - H * .72 + Math.sin(ga) * R_OF(p) * 1.1 * SQ;
    dot(g, light(P[p.guard], 12), gx, gy, 6 * p.s, .3, .2); dot(g, P[p.guard], gx, gy, 2.4 * p.s, .85, .25);
  }
  g.globalAlpha = 1;
}

// the centre stage, large and on the beat
const LENS = rng(77), LENS_PTS = Array.from({ length: 700 }, () => [LENS() - .5, LENS() - .5, 1.3 + LENS() * 2.2, LENS() * 6]);
const heart = p => [p.x, p.y - H_OF(p) * (p.fx?.scale || 1) * .55];
function stageEffects(t) {   // per-person pose effects for this frame (scale, glow, pale, bow, pulse)
  const S = W.stage; W.people.forEach(p => { if (p.state !== 'stage') p.fx = null; });
  if (!S.a || (S.state !== 'meet' && S.state !== 'part' && S.state !== 'solo')) return;
  const e = t - S.since, B = CFG.beat, D = S.len || 10, partK = S.state === 'part' ? 1 - ease((t - S.since) / CFG.part) : 1, beatK = Math.exp(-((e % B) / B) * 5);
  if (S.mode === 'solo') { S.a.fx = { scale: 1 + .1 * back(e / (B * .6)) * partK, glow: 1 + 1.2 * partK, bloom: beatK * partK }; return; }
  const oA = (S.state === 'part' ? partK : win(e, B, D - B * .5)), o = S.ev.outer, a = S.a, b = S.b;
  a.fx = { scale: 1, glow: 1 }; b.fx = { scale: 1, glow: 1 };
  if (o.type === '生') { const [gv, rc] = o.from === 'A' ? [a, b] : [b, a]; rc.fx.scale = 1 + .2 * oA; rc.fx.glow = 1 + 1.4 * oA; rc.fx.bloom = oA * (.6 + .4 * beatK); gv.fx.glow = 1 - .25 * oA; }
  if (o.type === '剋') { const [w, l] = o.from === 'A' ? [a, b] : [b, a]; w.fx.scale = 1 + .16 * oA; w.fx.glow = 1 + .5 * oA; l.fx.scale = 1 - .16 * oA; l.fx.pale = .7 * oA; l.fx.bow = oA; l.fx.bowDir = l.x < w.x ? -1 : 1; }
  if (o.type === '比和') { const pu = .06 * Math.sin(e / B * TAU) * oA; a.fx.pulse = pu; b.fx.pulse = pu; a.fx.glow = b.fx.glow = 1 + .4 * oA; }
  if (o.type === '合') { a.fx.glow = b.fx.glow = 1 + .5 * oA; }
  if (FIG) stageGag(S, t, e, partK);
}
// (20 Nov 16:12, Hayeon: "월드에도 가급적 같은 연출") the phone's seven scenes, played once on the stage by the two figures (js/figure.js interactionOf):
// twin hop · lean · feed (above) · fuse · clash: crash + bonk + stars · gulp: swallowed, hehe, popped out · pat: two taps. The stronger one gets a crown of light.
const sg = (ph, a, b) => ease((ph - a) / (b - a));
function stageGag(S, t, e, partK) {
  const a = S.a, b = S.b, X = S.gagX || (S.gagX = interactionOf(a.day, b.day)), gap = Math.abs(b.tx - a.tx) || 120, ph = Math.min(1, e / Math.min(7, Math.max(4, (S.len || 10) - 1.5)));
  const w = X.strong === 'B' ? b : a, l = w === a ? b : a, dir = Math.sign(l.tx - w.tx) || 1, off = new Map([[a, 0], [b, 0]]), G = S.gag = { kind: X.kind, w: X.strong ? w : null, l, stars: 0, crown: 0, tap: 0, belly: 0, burst: 0 };
  const toward = (p, d) => off.set(p, off.get(p) + d * (p === w ? dir : -dir));
  if (X.kind === 'twin') { const hop = Math.abs(Math.sin(e * 2.6)) * .16 * partK; a.fx.lift = b.fx.lift = hop; toward(a, gap * .16 * partK); toward(b, gap * .16 * partK); G.stars = hop > .11 ? .8 : 0; G.mid = true; }
  if (X.kind === 'lean') { const k = ease(e / 1.6) * partK; toward(l, gap * .42 * k); l.fx.bow = .95 * k; l.fx.bowDir = -dir; l.fx.scale = 1 - .08 * k; w.fx.scale = 1 + .1 * k; G.crown = k; }
  if (X.kind === 'fuse') { const k = (.5 + .5 * Math.sin(e * .8 - 1.2)) * ease(e / 1.2) * partK; toward(a, gap * .2 * k); toward(b, gap * .2 * k); }
  if (X.kind === 'feed') G.crown = 0;
  if (X.kind === 'clash') { const backK = sg(ph, 0, .2) * (1 - sg(ph, .24, .34)), hit = sg(ph, .24, .34) * (1 - sg(ph, .46, .6)), bonk = Math.max(0, Math.sin(sg(ph, .5, .64) * Math.PI)), dizzy = sg(ph, .58, .66) * partK, hehe = sg(ph, .64, .7) * partK;
    for (const p of [a, b]) toward(p, gap * (-.14 * backK + .3 * hit)); w.fx.bow = (-.3 * backK + .5 * hit + .8 * bonk); w.fx.bowDir = -dir * -1; l.fx.bow = .35 * backK; l.fx.bowDir = -dir;
    w.fx.lift = bonk * .5 + hehe * Math.abs(Math.sin(t * 9)) * .16; l.fx.squash = 1 - .32 * Math.max(bonk, dizzy * .5); l.fx.pale = .45 * dizzy; l.fx.scale = 1 - .08 * dizzy; w.fx.scale = 1 + .1 * hehe; G.stars = dizzy; G.crown = hehe; G.burst = sg(ph, .32, .37) * (1 - sg(ph, .4, .56)); G.tap = bonk; }
  if (X.kind === 'gulp') { const open = sg(ph, .08, .26) * (1 - sg(ph, .8, .92)), eat = sg(ph, .24, .42) * (1 - sg(ph, .76, .86)), hehe = sg(ph, .44, .5) * (1 - sg(ph, .72, .78)), pop = Math.max(0, Math.sin(sg(ph, .78, .94) * Math.PI));
    w.fx.scale = 1 + .32 * open; w.fx.pulse = .04 * hehe * Math.sin(t * 10); toward(w, gap * .22 * open); w.fx.bow = .4 * open * (1 - eat) + hehe * Math.sin(t * 10) * .2; w.fx.bowDir = dir; toward(l, gap * .55 * eat); l.fx.scale = 1 - .7 * eat; l.fx.alpha = 1 - .9 * eat; l.fx.lift = eat * .5 + pop * .4;
    G.belly = Math.max(eat * .6, hehe); G.crown = Math.max(hehe, sg(ph, .9, 1) * partK); G.stars = pop > .2 ? .7 : 0; }
  if (X.kind === 'pat') { const over = sg(ph, .1, .28) * (1 - sg(ph, .66, .8)), tap = Math.max(0, Math.sin(sg(ph, .3, .44) * Math.PI)) + Math.max(0, Math.sin(sg(ph, .46, .6) * Math.PI));
    toward(w, gap * .16 * over); w.fx.bow = .6 * over; w.fx.bowDir = dir; w.fx.scale = 1 + .08 * partK; l.fx.squash = 1 - .12 * tap; l.fx.scale = 1 - .06 * partK; delete l.fx.pale; delete l.fx.bow; G.tap = tap * over; G.hand = over; G.crown = partK; G.stars = tap > .7 ? .6 : 0; }
  for (const p of [a, b]) p.x = p.tx + off.get(p) * (S.state === 'part' ? partK : 1);
}
function drawStageGag(g, t) {
  const S = W.stage, G = S.gag; if (!FIG || !G || !S.a || !S.b || S.mode === 'solo' || (S.state !== 'meet' && S.state !== 'part')) return;
  const head = p => { const sc = p.s * (p.fx?.scale || 1), H = 92 * sc * UP; return [p.x, p.y - H * 1.3 * (p.fx?.squash || 1) - (p.fx?.lift || 0) * H, H]; }, gold = [46, 100, 68];
  if (G.w && G.crown > .05) { const [x, y, H] = head(G.w); for (let i = -1; i <= 1; i++) dot(g, gold, x + i * H * .13, y - H * .1 - (i ? 0 : H * .08) + Math.sin(t * 3 + i) * 2, H * .05, .95 * G.crown, .3); }
  if (G.stars > .05) { const [x, y, H] = head(G.mid ? { ...S.a, x: (S.a.x + S.b.x) / 2 } : G.l); for (let i = 0; i < 5; i++) { const an = t * 3 + i / 5 * TAU; dot(g, gold, x + Math.cos(an) * H * .3, y + Math.sin(an) * H * .1, H * .04, .95 * G.stars, .3); } }
  if (G.tap > .05) { const [x, y, H] = head(G.l); dot(g, gold, x, y - H * .05, H * .22 * G.tap, .8 * G.tap, .2); }
  if (G.hand > .05) { const [x, y, H] = head(G.l); dot(g, light(P[G.w.day], 10), x, y - H * .1 - (1 - Math.min(1, G.tap)) * H * .3 * G.hand, H * .1, .95 * G.hand, .3); }
  if (G.burst > .02) { const mx = (S.a.x + S.b.x) / 2, [, y, H] = head(S.a), my = y + H * .7, r = rng(7); dot(g, gold, mx, my, H * .5 * G.burst, .5 * G.burst, .1); for (let i = 0; i < 20; i++) { const an = r() * TAU, d = H * (.2 + r() * .9) * G.burst; dot(g, i % 2 ? P[S.a.day] : P[S.b.day], mx + Math.cos(an) * d, my + Math.sin(an) * d * .7, H * .035, G.burst, .3); } }
  if (G.belly > .05 && G.w) { const sc = G.w.s * (G.w.fx?.scale || 1), H = 92 * sc * UP; for (let i = 0; i < 3; i++) dot(g, light(P[G.l.day], 8), G.w.x + Math.sin(t * 5 + i * 2) * H * .1, G.w.y - H * .42 + Math.cos(t * 4 + i) * H * .07, H * .06, .85 * G.belly, .3); }
}
function drawStage(g, t, layer) {
  const S = W.stage; if (!S.a || (S.state !== 'meet' && S.state !== 'part' && S.state !== 'solo')) return;
  const e = t - S.since, B = CFG.beat, D = S.len || 10, partK = S.state === 'part' ? 1 - ease((t - S.since) / CFG.part) : 1, snap = back(e / (B * .6)) * partK, beatK = Math.exp(-((e % B) / B) * 5);
  if (S.mode === 'solo') { const p = S.a;
    if (layer === 'floor') { floorDot(g, P[p.day], p.x, p.y, 150 * snap, .55, .3); for (let k = 0; k < 3; k++) { const u = ((e / B / 2 + k / 3) % 1); ring(g, P[p.day], p.x, p.y, 60 + u * 260, 90, .55 * (1 - u) * partK, 0); } }
    return; }
  const a = S.a, b = S.b, ev = S.ev, o = ev.outer;
  const oA = S.state === 'part' ? partK : win(e, B, D - B * .5), oI = S.state === 'part' ? partK * .6 : win(e, B * 3, D - B * .3) * .8;
  const xStart = Math.max(B * 5, D * .55), slot = (D - B * .5 - xStart) / Math.max(1, ev.extra.length);
  if (layer === 'floor') {
    let ra = 150 * snap, rb = 150 * snap;
    const sa = a.fx?.scale || 1, sb = b.fx?.scale || 1; ra *= sa; rb *= sb;
    const pa = [a.x - DIR[0] * 18, a.y - DIR[1] * 18 * SQ], pb = [b.x + DIR[0] * 18, b.y + DIR[1] * 18 * SQ];
    floorDot(g, P[b.day], pb[0], pb[1], rb, .5 * (b.fx?.pale ? 1 - b.fx.pale * .6 : 1), .3); floorDot(g, P[a.day], pa[0], pa[1], ra, .45 * (a.fx?.pale ? 1 - a.fx.pale * .6 : 1), .3);
    const inBoth = (x, y) => fdist(x, y, ...pa) < ra * .86 && fdist(x, y, ...pb) < rb * .86;
    LENS_PTS.forEach(([fx, fy, rad, ph], i) => { const x = MEET[0] + fx * 360, y = MEET[1] + fy * 360 * SQ; if (!inBoth(x, y)) return;
      if (o.type === '合') dot(g, light(ELCOL[o.into], 8), x, y, rad * 1.1, (.55 + .35 * Math.sin(t * 2 + ph)) * oA, .2);
      else if (i % 3 === 0) dot(g, [44 + rad * 2, 94, 62], x, y, rad * .8, (.45 + .3 * beatK) * oA, .2); });
    if (o.type === '比和') ring(g, light(P[a.day], 8), MEET[0], MEET[1], 230 + 12 * beatK, 140, .7 * oA, 0);
    ev.extra.forEach((x, i) => { const k = win(e, xStart + i * slot, xStart + (i + 1) * slot + B) * partK; if (!k) return;
      if (x.type === '三合' || x.type === '方合') ring(g, ELCOL[x.into], MEET[0], MEET[1], 300 + 10 * beatK, 160, .7 * k, t * .2); });
    return;
  }
  const ha = heart(a), hb = heart(b), mid = [(ha[0] + hb[0]) / 2, (ha[1] + hb[1]) / 2];
  if (o.type === '生') { const [gv, rc] = o.from === 'A' ? [a, b] : [b, a], hg = heart(gv), hr = [rc.x, rc.y - H_OF(rc) * (rc.fx?.scale || 1) * .85];   // into the receiver's face
    for (let k = 0; k < 46; k++) { const u = ((e * .9 + k / 46) % 1); dot(g, light(P[gv.day], 6 + 10 * beatK), hg[0] + (hr[0] - hg[0]) * u, hg[1] + (hr[1] - hg[1]) * u - Math.sin(u * Math.PI) * 34, 2 + 1.2 * Math.sin(u * Math.PI), Math.sin(u * Math.PI) * oA, .22); } }
  if (o.type === '剋') { const [w, l] = o.from === 'A' ? [a, b] : [b, a], cy = l.y - H_OF(l) * .45, rx = H_OF(l) * .45;   // the winner's colour wraps the loser
    for (let k = 0; k < 70; k++) { const an = k / 70 * TAU + e * 2.2; dot(g, P[w.day], l.x + Math.cos(an) * rx, cy + Math.sin(an) * rx * .45 + Math.sin(an * 3 + e) * 4, 1.9, (.55 + .35 * beatK) * oA, .22); } }
  if (o.type === '比和') for (let k = 0; k < 40; k++) { const an = k / 40 * TAU + e * 1.4, rx = Math.abs(hb[0] - ha[0]) / 2 + 60; dot(g, light(P[a.day], 10), mid[0] + Math.cos(an) * rx, mid[1] + Math.sin(an) * 36, 1.8, (.6 + .3 * beatK) * oA, .22); }
  if (o.type === '合') { dot(g, light(ELCOL[o.into], 10), mid[0], mid[1] - 20, 30 + 26 * oA + 8 * beatK, .5 * oA, .2); for (let k = 0; k < 30; k++) { const u = ((e * .5 + k / 30) % 1), fromA = k % 2 === 0, [s0, s1] = fromA ? [ha, hb] : [hb, ha];
      dot(g, Math.abs(u - .5) < .18 ? light(ELCOL[o.into], 10) : P[fromA ? a.day : b.day], s0[0] + (s1[0] - s0[0]) * u, s0[1] + (s1[1] - s0[1]) * u - Math.sin(u * Math.PI) * 28, 2, Math.sin(u * Math.PI) * oA, .22); } }
  if (o.type === '沖') for (let k = 0; k < 30; k++) { const u = ((e * 1.6 + k / 30) % 1), an = k * 2.4, d = u * 70; dot(g, [44, 96, 70], mid[0] + Math.cos(an) * d * .7, mid[1] + Math.sin(an) * d * .6, 1.8 * (1 - u) + .4, (1 - u) * oA * (.5 + .5 * beatK), .22); }
  const inner = (ri, w) => { const k = oI * w; if (!k || !ri) return;
    if (ri.type === '六合') for (let j = 0; j < 44; j++) { const an = j / 44 * TAU + e * 1.6; dot(g, light(ELCOL[ri.into], 8), mid[0] + Math.cos(an) * (Math.abs(hb[0] - ha[0]) / 2 + 30), mid[1] + 24 + Math.sin(an) * 22, 1.6, .75 * k, .22); }
    if (ri.type === '半合' || ri.type === '方合') for (let j = 0; j < 40; j++) { const u = j / 39; dot(g, ELCOL[ri.into], ha[0] + (hb[0] - ha[0]) * u, ha[1] + (hb[1] - ha[1]) * u - Math.sin(u * Math.PI) * (ri.type === '半合' ? 80 : 46), 1.7, .8 * k * (.6 + .4 * Math.sin(e * 4 + j)), .22); }
    if (ri.type === '沖') for (let q = 0; q < 12; q++) dot(g, [44, 96, 74], mid[0] + Math.sin(q * 7.7 + e * 30) * 16, mid[1] + Math.cos(q * 3.3 + e * 30) * 16, 1.5, .8 * k * beatK, .22);
    if (ri.type === '刑' || ri.type === '自刑') for (let q = 0; q < 16; q++) dot(g, [270, 26, 64], mid[0] + Math.sin(q * 7.3 + Math.floor(e * 8)) * 50, mid[1] + Math.cos(q * 3.1 + Math.floor(e * 8)) * 34, 1.6, .7 * k, .25);
    if (ri.type === '破') { const u = (e / B / 2) % 1, burst = Math.sin(u * Math.PI); for (let q = 0; q < 30; q++) { const an = q * 2.4; dot(g, P[b.day], hb[0] + Math.cos(an) * burst * 44, hb[1] + Math.sin(an) * burst * 34, 1.6, .8 * k, .22); } }
    if (ri.type === '害') for (let q = 0; q < 20; q++) { const u = ((e * .6 + q / 20) % 1); dot(g, P[a.day], ha[0] + (hb[0] - ha[0]) * u, ha[1] + (hb[1] - ha[1]) * u + 18, 1.2, .7 * k, .22); }
    if (ri.type === '生' || ri.type === '剋' || ri.type === '比和') dot(g, light(ELCOL[SAJU.BR_EL[a.branch]] || P[a.day], 10), mid[0], mid[1] + 20, 14 * (.5 + .5 * beatK) + 4, .45 * k, .2); };
  inner(ev.inner, 1); (ev.undertones || []).forEach(u => inner(u, .3));
  ev.extra.forEach((x, i) => { if (x.type !== '天乙貴人') return; const k = win(e, xStart + i * slot, xStart + (i + 1) * slot + B) * partK; if (!k) return;
    const [gd, gp] = x.guard === 'A' ? [a, b] : [b, a], hs = heart(gd), ht = [gp.x, gp.y - H_OF(gp) * 1.05], st = e - (xStart + i * slot);
    for (let q = 0; q < 12; q++) { const u = Math.min(1, st * .6 + q * .02), an = q / 12 * TAU + e * 1.6;
      const x2 = u < 1 ? hs[0] + (ht[0] - hs[0]) * u : ht[0] + Math.cos(an) * 26, y2 = u < 1 ? hs[1] + (ht[1] - hs[1]) * u - Math.sin(u * Math.PI) * 46 : ht[1] + Math.sin(an) * 9;
      dot(g, [44, 92, 64], x2, y2, 1.9, .95 * k, .25); } });
  if (S.state === 'part') { const u = ease((t - S.since) / CFG.part); for (let q = 0; q < 8; q++) {
    dot(g, P[b.day], hb[0] + (ha[0] - hb[0]) * u + Math.sin(q) * 10, hb[1] + (ha[1] - hb[1]) * u - Math.sin(u * Math.PI) * 40 + Math.cos(q) * 8, 2, 1 - u * .5, .22);
    dot(g, P[a.day], ha[0] + (hb[0] - ha[0]) * u + Math.cos(q) * 10, ha[1] + (hb[1] - ha[1]) * u - Math.sin(u * Math.PI) * 40 + Math.sin(q) * 8, 2, 1 - u * .5, .22); } }
}
function ring(g, c, x, y, R, n, a, rot) { for (let k = 0; k < n; k++) { const an = k / n * TAU + rot; dot(g, c, x + Math.cos(an) * R, y + Math.sin(an) * R * SQ, 1.8, a * (.6 + .4 * Math.sin(an * 5)), .22); } }

// faint meetings elsewhere, found with a spatial grid
const relCache = new Map();
function smallMeetings(g, t) {
  const cell = 110, grid = new Map(), L = W.people.filter(p => p.kind === 'aura' && p.state === 'wander');
  L.forEach(p => { const k = Math.floor(p.x / cell) + ',' + Math.floor(p.y / cell); (grid.get(k) || grid.set(k, []).get(k)).push(p); });
  for (const a of L) { const cx = Math.floor(a.x / cell), cy = Math.floor(a.y / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of grid.get((cx + i) + ',' + (cy + j)) || []) {
      if (b.id <= a.id) continue; const d = fdist(a.x, a.y, b.x, b.y), R = R_OF(a) + R_OF(b); if (d > R * .95) continue;
      const key = a.id + '|' + b.id; if (!relCache.has(key)) relCache.set(key, SAJU.stemRelation(a.day, b.day)); const o = relCache.get(key), k = (1 - d / (R * .95)) * .55;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, col = o.type === '合' ? ELCOL[o.into] : o.type === '沖' ? [44, 96, 66] : P[o.from === 'B' ? b.day : a.day];
      for (let q = 0; q < 14; q++) { const an = q * 2.4 + t * (o.type === '沖' ? 3 : .6), rr = 4 + (q % 5) * 3; dot(g, col, mx + Math.cos(an) * rr, my + Math.sin(an) * rr * SQ, 1.4, k, .22); } } }
  if (relCache.size > 5000) relCache.clear();
}

// the teaser (BRIEF C; three cuts, Hayeon 9 Nov 09:39): (1) every aura on — grey people too, each given a random colour — like the poster,
// with the slogan; (2) every aura off, one line about the work; (3) every aura on again with the visitors' names above them, and the invitation.
// Then the world returns as it was. Timings are tenths of CFG.teaserLen (14 s).
const TEASER_LINES = [
  [0.5, 3.6, 'slogan'], [3.9, 6.3, 'Everyone carries an aura. Most of us never see it.'], [6.5, 8.0, 'Find the camera. Tell it your birthday. Walk in.'],
  [8.0, 8.95, 'dates'], [8.95, 10, 'artist'] ];   // the end, one card at a time (Hayeon, 9 Nov 09:40): the invitation / the dates / SHIM YEON ⏎ 심연
function teaserMix(t) { if (!W.teaser.on) return null; const e = t - W.teaser.t0, L = CFG.teaserLen / 10;
  return { e, dress: Math.min(1, win(e, .2 * L, 3.7 * L, .9 * L) + win(e, 6.3 * L, 10 * L, .9 * L)), strip: win(e, 3.8 * L, 6.3 * L, .6 * L), names: win(e, 6.6 * L, 9.8 * L, .7 * L) }; }
function drawTeaser(g, t) {
  const e = t - W.teaser.t0, L = CFG.teaserLen / 10;
  for (const [a, b, line] of TEASER_LINES) { const k = win(e, a * L, b * L, (b - a < 1.2 ? .25 : .6) * L); if (!k) continue;
    const cy = line === 'slogan' ? 300 : 260; dotE(g, [44, 30, 96], UW / 2, cy - 10, 720, 150, .85 * k, .2);   // a soft paper glow keeps the words legible
    g.globalAlpha = k; g.fillStyle = INK(); g.textAlign = 'center';
    if (line === 'slogan') { g.font = '700 150px "Qi Title", "Noto Serif KR", serif'; g.fillText('氣色', UW / 2, cy - 14); g.font = '600 32px Inter, "Qi Title", sans-serif'; g.fillText('기색 · The Colour of Qi', UW / 2, cy + 38); g.font = 'italic 46px "Instrument Serif"'; g.fillText('everybody has their own aura', UW / 2, cy + 96); }
    else if (line === 'dates') { g.font = '500 40px "IBM Plex Mono"'; g.fillText('2026.12.10. – 2026.12.18.', UW / 2, cy + 34); }
    else if (line === 'artist') { g.font = '600 64px Inter, sans-serif'; g.fillText('SHIM YEON', UW / 2, cy + 6); g.font = '500 46px Inter, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; g.fillText('심연', UW / 2, cy + 66); }
    else { g.font = 'italic 56px "Instrument Serif"'; g.fillText(line, UW / 2, cy + 20); }
    g.textAlign = 'left'; g.globalAlpha = 1; }
}
// the welcome (Hayeon, 9 Nov): once a newcomer has entered, their colour washes over the wall for a moment with three lines —
// they are in; look into the others' auras and meet one; come back with a friend. When arrivals come close together,
// only the words show, smaller, so the wall is not covered again and again.
function drawWelcome(g, t) {
  const w = W.welcome, e = t - w.t0, L = CFG.welcomeLen; if (e > L) { W.welcome = null; return; }
  const k = win(e, 0, L, .9), c = P[w.day] || P['甲'];
  if (w.big) { const grow = Math.min(1, e / 1.6), R = 300 + grow * 1500;
    dotE(g, light(c, 18), w.x, w.y, R, R * .8, .62 * k, .12); dotE(g, light(c, 30), w.x, w.y, R * .6, R * .5, .5 * k, .12);
    for (let i = 0; i < 90; i++) { const an = i * 2.39996, d = (.15 + (i % 11) / 11) * R * .9; dot(g, light(c, 8 + (i % 3) * 8), w.x + Math.cos(an + e * .15) * d, w.y + Math.sin(an + e * .15) * d * .8, 1.6 + (i % 4) * .6, .6 * k, .2); } }
  const cy = w.big ? 430 : 150, s = w.big ? 1 : .62, name = (w.name || '').trim();
  dotE(g, [44, 30, 96], UW / 2, cy + 40 * s, 820 * s, 170 * s, .8 * k, .2);   // a soft paper glow behind the words
  g.globalAlpha = k; g.fillStyle = INK(); g.textAlign = 'center';
  g.font = `italic ${Math.round(64 * s)}px "Instrument Serif"`; g.fillText(name ? `${name}, your aura is in the world.` : 'A new aura is in the world.', UW / 2, cy);
  g.globalAlpha = k * win(e, .8, L, .7); g.font = `italic ${Math.round(42 * s)}px "Instrument Serif"`; g.fillText('Look into the auras around you — meet one.', UW / 2, cy + 62 * s);
  g.globalAlpha = k * win(e, 1.6, L, .7); g.font = `500 ${Math.round(18 * s)}px "IBM Plex Mono"`; g.fillText('COME BACK WITH A FRIEND · STAND TOGETHER AT THE CAMERA', UW / 2, cy + 112 * s);
  g.textAlign = 'left'; g.globalAlpha = 1;
}
function playTeaser() { if (W.teaser.on) return; W.teaser.on = true; W.teaser.t0 = W.t; const r = W.r; for (const p of W.people) p.tStem = p.kind === 'aura' ? p.day : KEYS[Math.floor(r() * 10)]; onEvent('teaser', true); }

// the words at the centre (Hayeon, 9 Nov 09:45): the two names, what their meeting means, and one line chosen from a few — warm, never a verdict.
// {A} {B}: the two; {G}/{R}: who gives / who receives (生); {W}/{L}: who holds / who is held (剋); {I}: what two become (合).
const NOUN_W = { '甲': 'a great tree', '乙': 'a vine in blossom', '丙': 'the sun', '丁': 'a candle', '戊': 'a mountain', '己': 'a garden', '庚': 'a rock', '辛': 'a jewel', '壬': 'a river', '癸': 'a drop of rain' };
const INTO_W = { wood: 'a forest', fire: 'a fire', earth: 'a field', metal: 'a blade of light', water: 'the sea' };
const MEANING = {   // short on purpose (Hayeon, 9 Nov 09:48: not too big, not too long)
  '生': ['ONE GIVES LIFE TO THE OTHER', ['{G} keeps {R} alight.', '{R} blooms beside {G}.', 'What {G} gives, {R} grows from.']],
  '剋': ['ONE GIVES THE OTHER ITS SHAPE', ['{W} holds {L} together.', '{L} finds its shape in {W}.', 'Held, not defeated.']],
  '比和': ['THE SAME LIGHT', ['Made of the same light.', 'Two of a kind.', 'No words needed.']],
  '合': ['TWO BECOME ONE', ['Together, {I}.', 'Alone, themselves. Together, {I}.', 'Two lights, one {I}.']],
  '沖': ['OPPOSITES THAT WAKE EACH OTHER', ['Far apart, and sparking.', 'Each wakes the other.', 'Opposites, wide awake.']],
};
const whoOf = p => (p.name && p.name.trim()) || NOUN_W[p.day] || 'someone';
// (20 Nov 16:12, "더 명확한 상호작용 문장들") with the figures, the words say plainly who does what to whom, and who is stronger
const EL_W = { wood: 'wood', fire: 'fire', earth: 'earth', metal: 'metal', water: 'water' };
const GAG_WORDS = {
  twin: ['THE SAME LIGHT, TWICE', '{A} and {B} are the same {ea} — one beat, two bodies.'],
  lean: ['ONE LEANS · ONE HOLDS', '{L} leans on {W}. The same {ea}: the smaller rests on the greater.'],
  vine: ['藤蘿繫甲 · THE VINE ON THE TREE', '{L} climbs {W} like a vine up a great tree — and reaches the light.'],
  feed: ['ONE FEEDS THE OTHER', '{G}’s {eg} feeds {R}’s {er}: {R} grows.'],
  fuse: ['TWO BECOME ONE', '{A} and {B} fuse — together they become {I}.'],
  clash: ['CRASH! · THEN A BONK', '{W}’s {ew} beats {L}’s {el}. {W} wins this round!'],
  gulp: ['GULP!', '{W}’s {ew} swallows {L}’s {el} whole — then lets go. {W} is the stronger.'],
  pat: ['A GENTLE TAP ON THE HEAD', '{W}’s {ew} settles {L}’s {el}. {W} leads, gently.'],
};
function stageWords(S) {
  if (FIG && S.a && S.b) { const X = interactionOf(S.a.day, S.b.day), A = whoOf(S.a), B = whoOf(S.b), wn = X.strong === 'B' ? S.b : S.a, ls = wn === S.a ? S.b : S.a, key = X.kind === 'lean' && EL[S.a.day] === 'wood' ? 'vine' : X.kind, [head, line] = GAG_WORDS[key];
    const giver = X.kind === 'feed' ? ls : wn, recv = X.kind === 'feed' ? wn : ls, o = S.ev && S.ev.outer;
    const fill = line.replace(/\{A\}/g, A).replace(/\{B\}/g, B).replace(/\{W\}/g, whoOf(wn)).replace(/\{L\}/g, whoOf(ls)).replace(/\{G\}/g, whoOf(giver)).replace(/\{R\}/g, whoOf(recv))
      .replace(/\{ea\}/g, EL_W[EL[S.a.day]]).replace(/\{ew\}/g, EL_W[EL[wn.day]]).replace(/\{el\}/g, EL_W[EL[ls.day]]).replace(/\{eg\}/g, EL_W[EL[giver.day]]).replace(/\{er\}/g, EL_W[EL[recv.day]]).replace(/\{I\}/g, INTO_W[(o && o.into) || X.into] || 'something new');
    return { head, line: (fill.charAt(0).toUpperCase() + fill.slice(1)).replace(/([.!] )([a-z])/g, (m, x, y) => x + y.toUpperCase()) }; }
  const o = S.ev && S.ev.outer; if (!o || !MEANING[o.type]) return null;
  const [head, lines] = MEANING[o.type], line = lines[(S.pick || 0) % lines.length];
  const A = whoOf(S.a), B = whoOf(S.b), [G, R] = o.from === 'B' ? [B, A] : [A, B];
  const fill = line.replace(/\{A\}/g, A).replace(/\{B\}/g, B).replace(/\{G\}/g, G).replace(/\{R\}/g, R).replace(/\{W\}/g, G).replace(/\{L\}/g, R).replace(/\{I\}/g, INTO_W[o.into] || 'something new');
  return { head, line: fill.charAt(0).toUpperCase() + fill.slice(1) };
}
function drawStageWords(g, t) {
  const S = W.stage; if (!S.a || !S.b || S.mode === 'solo' || (S.state !== 'meet' && S.state !== 'part')) return;
  const e = t - S.since, B = CFG.beat; let k = S.state === 'part' ? Math.max(0, 1 - (t - S.since) / CFG.part) : win(e, B * 1.5, (S.len || 10) + 2, .8); if (k <= 0) return;
  if (S._wordsKey !== S.pick) { S._words = stageWords(S); S._wordsKey = S.pick; } const w = S._words; if (!w) return;
  g.textAlign = 'center'; g.fillStyle = INK();
  const [L, Rr] = S.a.x <= S.b.x ? [S.a, S.b] : [S.b, S.a], ny = Math.min(L.y - H_OF(L) * (L.fx?.scale || 1), Rr.y - H_OF(Rr) * (Rr.fx?.scale || 1)) * 1 - 22;
  g.globalAlpha = .85 * k; g.font = 'italic 30px "Instrument Serif"';   // the two names, handwritten, above them — each leaning outward so they never sit on each other
  { const mid = (L.x + Rr.x) / 2, gap = 16;   // (27 Nov) the two names never run together ("a candlejewel"): each keeps to its own side of the middle
    g.textAlign = 'right'; g.fillText(whoOf(L), Math.min(L.x + 24, mid - gap), ny); g.textAlign = 'left'; g.fillText(whoOf(Rr), Math.max(Rr.x - 24, mid + gap), ny); } g.textAlign = 'center';
  S.wordsA = (S.wordsA ?? 0) + ((W.welcome ? 0 : 1) - (S.wordsA ?? 0)) * .06; k *= S.wordsA;   // after the welcome, never under it
  const cy = MEET[1] - STAGE_R * SQ - 90;   // above the stage: the queue waits below it
  dotE(g, [44, 30, 96], MEET[0], cy - 10, 560, 80, .75 * k, .2);   // a soft paper glow keeps the words legible
  g.globalAlpha = k * .6; g.font = '500 13px "IBM Plex Mono"'; g.fillText(w.head, MEET[0], cy - 28);
  g.globalAlpha = S.state === 'part' ? k : k * win(e, B * 2.5, (S.len || 10) + 2, .9); g.font = 'italic 32px "Instrument Serif"'; let fs = 32; while (g.measureText(w.line).width > 860 && fs > 22) { fs -= 2; g.font = `italic ${fs}px "Instrument Serif"`; } g.fillText(w.line, MEET[0], cy + 16);
  g.globalAlpha = 1; g.textAlign = 'left';
}

function drawScene(g, t, RS = 1) {
  // with the projector colour lift on (a CSS filter on the canvas), the paper is left transparent so the page's own #F6F4EF shows through
  // unchanged — the same cream as the poster (10:46); exports and ?grade=0 paint the paper as before
  if (clearPaper && !W.exportMode) g.clearRect(0, 0, UW, UH); else { g.fillStyle = isDark() ? '#040508' : '#F6F4EF'; g.fillRect(0, 0, UW, UH); }
  const S = W.stage, on = S.a && S.b && (S.state === 'meet' || S.state === 'part');
  const gap = 150, seg = (p0, p1, c) => { g.strokeStyle = c; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke(); };
  seg(LINE_A, [MEET[0] - DIR[0] * (SPOT + gap), MEET[1] - DIR[1] * (SPOT + gap) * SQ], on ? hsl(P[S.a.day][0], P[S.a.day][1], 42, .5) : INK(.14));
  seg([MEET[0] + DIR[0] * (SPOT + gap), MEET[1] + DIR[1] * (SPOT + gap) * SQ], LINE_B, on ? hsl(P[S.b.day][0], P[S.b.day][1], 46, .5) : INK(.14));
  stageEffects(t);
  for (const p of W.people) if (p.state !== 'stage') drawFloor(g, p, t);
  smallMeetings(g, t);
  drawStage(g, t, 'floor');
  for (const p of W.people) if (p.state === 'stage') drawFloor(g, p, t);
  const all = W.people.slice().sort((a, b) => a.y - b.y);
  for (const p of all) drawFigure(g, p, t, RS, p.state === 'leave' ? Math.max(0, Math.min(1, Math.min(p.x + 60, UW + 60 - p.x, p.y + 60, UH + 60 - p.y) / 80)) : 1);
  drawStage(g, t, 'air');
  // notes: a newcomer's name, handwritten, for a few seconds; and when they ask the phone to "find me"
  const notes = [], tzN = W.teaser.on ? teaserMix(t).names : 0; g.font = 'italic 30px "Instrument Serif"';   // the teaser's third cut: every visitor's name
  for (const p of W.people) { if (p.kind !== 'aura' || !p.name || ((p === W.stage.a || p === W.stage.b) && (W.stage.state === 'meet' || W.stage.state === 'part'))) continue; const age = t - (p.noteAt ?? -99), k = Math.max(win(age, 0, 7), p.findUntil > t ? 1 : 0, tzN); if (!k) continue;
    const w = g.measureText(p.name).width; let y = p.y - H_OF(p) * 1.3 - 14; while (notes.some(n => Math.abs(n.x - p.x) < (n.w + w) / 2 + 12 && Math.abs(n.y - y) < 32)) y -= 34; notes.push({ x: p.x, y, w, k, name: p.name }); }
  notes.forEach(n => { g.globalAlpha = .8 * n.k; g.fillStyle = INK(); g.textAlign = 'center'; g.fillText(n.name, n.x, n.y); }); g.textAlign = 'left'; g.globalAlpha = 1;
  drawStageGag(g, t);
  if (!W.teaser.on) drawStageWords(g, t);
  if (W.welcome && !W.teaser.on) drawWelcome(g, t);
  if (W.teaser.on) drawTeaser(g, t);
  if (dbg.on) { g.fillStyle = INK(.82); g.font = '500 14px "IBM Plex Mono"'; const ev = S.ev, nA = auraHolders().length;
    [`t ${t.toFixed(1)} · ${dbg.fps.toFixed(0)} fps · frame ${dbg.frameMs.toFixed(1)} ms · lod ${W.lod} · grey ${W.people.length - nA} · aura ${nA}/${CFG.auraCap} · queue ${W.queue.length}${W.pending.length ? ' (+' + W.pending.length + ' held)' : ''}`,
      `stage ${S.state}${S.mode === 'solo' ? ' solo' + (S.short ? ' short' : '') : ''}${S.isNew ? ' · newcomer' : ''}${S.a ? ' · A ' + S.a.day + (S.a.branch || '') : ''}${S.b ? ' · B ' + S.b.day + (S.b.branch || '') : ''}${S.len ? ' · ' + S.len.toFixed(0) + ' s' : ''}`,
      ev ? `outer ${ev.outer.type}${ev.outer.from ? ' (' + ev.outer.from + '→)' : ''} · inner ${ev.inner ? ev.inner.type : '—'} · ${ev.extra.map(x => x.type).join(' ') || 'no extra'}` : '',
      `teaser ${W.teaser.on ? 'playing' : 'next in ' + Math.max(0, CFG.teaserGap - (t - W.teaser.last)).toFixed(0) + ' s if quiet'} · errors ${W.errors.length} · sound ${SOUND.on ? 'on' : 'off'}`,
      'N newcomer · D this panel · S sound · Shift+Alt+O operator'].forEach((l, i) => g.fillText(l, 30, 44 + i * 21)); }
}
function drawFooter(g) { g.fillStyle = INK(.7); g.font = '500 15px "IBM Plex Mono", "Qi Title"'; g.fillText('氣色 THE COLOUR OF QI · everybody has their own aura', 40, UH - 36); g.textAlign = 'right'; g.fillText('SHIM YEON 심연', UW - 40, UH - 36); g.textAlign = 'left'; }
// ─────────────── persistence: a snapshot every few seconds; restore on load ───────────────
const SNAP_V = 3;
function snapshotData() { return { v: SNAP_V, savedAt: new Date().toISOString(), t: W.t, seen: [...W.seen].slice(-800),
  people: auraHolders().map(p => ({ id: p.id, name: p.name, code: p.code || null, no: p.no ?? null, chart: p.chart, created: p.created, age: W.t - p.born, x: Math.round(p.x), y: Math.round(p.y), gifts: p.gifts, met: [...p.met].slice(-20), metList: p.metList || [], seed: p.seed, wide: p.wide, tall: p.tall })),
  queue: W.queue.slice(), arriving: W.people.filter(p => p.pend).map(p => p.pend).concat(W.pending) }; }
function saveSnapshot() { try { storage && storage.save(snapshotData()); } catch (e) { /* storage full or blocked: keep running */ } }
function restoreSnapshot(data) {
  try { const d = data || (storage && storage.load()); if (!d || d.v !== SNAP_V) return false;
    reset({ seed: Date.now() % 100000 }); d.seen.forEach(id => W.seen.add(id));
    d.people.forEach(q => { const p = makeGrey(q.x, q.y, W.r() * TAU); Object.assign(p, { id: q.id, seed: q.seed ?? p.seed, wide: q.wide ?? p.wide, tall: q.tall ?? p.tall }); auraFrom(p, q.chart, q.name);
      Object.assign(p, { created: q.created, born: -q.age, code: q.code || null, no: q.no ?? null, gifts: q.gifts || [], met: new Set(q.met || []), metList: q.metList || [], base: 1, s: 1, sT: 1 });
      if (d.queue.includes(q.id)) { p.isNew = true; p.base = 1.2; p.s = p.sT = 1.5; p.state = 'go'; } W.people.push(p); });
    W.queue = d.queue.filter(id => byId(id)); placeQueue(); (d.arriving || []).forEach(a => startArrival(a)); return true;
  } catch (e) { console.warn('restore failed', e); return false; }
}

// ─────────────── the API the page uses ───────────────
function find(key) { return W.people.find(p => p.kind === 'aura' && (p.code === key || p.id === key)); }
function findMe(key, sec = 5) { const p = find(key); if (!p || W.teaser.on) return false; p.findUntil = W.t + sec; p.noteAt = Math.max(p.noteAt ?? -99, W.t - 1); return true; }
function rename(key, name) { const p = find(key); if (!p) return false; p.name = String(name || '').slice(0, 24) || null; p.noteAt = W.t; return true; }
function hide(id) { const p = find(id); if (!p) return false; if (W.stage.a === p || W.stage.b === p) endStage(); W.queue = W.queue.filter(x => x !== p.id); leave(p); return true; }
function stats() { const nA = auraHolders().length; return { t: W.t, aura: nA, grey: W.people.length - nA, queue: W.queue.length, held: W.pending.length, stage: W.stage.state, teaser: W.teaser.on, errors: W.errors.length, lod: W.lod }; }
function recover() { endStage(); W.people.forEach(p => { if (p.state === 'stage') p.state = 'wander'; p.fx = null; }); }
function applySettings(o = {}) { for (const k of Object.keys(o)) if (k in CFG && typeof o[k] === typeof CFG[k] && Number.isFinite(o[k])) CFG[k] = o[k]; }
// settings.vnew (js/settings.js) → CFG; CFG keeps the defaults for anything missing
function applyVnew(v = {}) { const n = x => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
  applySettings({ auraCap: n(v.auraCap), lifetime: v.lifetimeMin != null ? n(v.lifetimeMin * 60) : undefined, greyMin: n(v.greyMin), greyMax: n(v.greyMax), totalCap: n(v.totalCap),
    meet: n(v.meetSec), meetBusy: n(v.meetBusySec), crowdMeet: n(v.crowdMeetSec), queueCap: n(v.queueCap), idleWait: n(v.idleWaitSec),
    teaserGap: v.teaserEveryMin != null ? n(v.teaserEveryMin * 60) : undefined, teaserQuiet: n(v.teaserQuietSec) }); }
return { CFG, dbg, get W() { return W; }, setClearPaper(v) { clearPaper = !!v; }, reset, enter, step, drawScene, drawFooter, playTeaser, snapshotData, saveSnapshot, restoreSnapshot, find, findMe, rename, hide, stats, recover, applySettings, applyVnew, endStage, byId, auraHolders };
}
