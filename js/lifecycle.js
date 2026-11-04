// Unseen Chorus — Version B: how a resident settles into the city. Pure, tested in node.
// A newcomer is large and named; later visitors push them down to a coloured citizen who still sings;
// the oldest rise as stars during the chorus. The size change is also protected by time, so a school
// group arriving together never shrinks someone who is still looking for themselves.
export const LIFECYCLE = {
  protectSec: 120,        // always full size for this long after arriving
  settledCount: 20,       // the newest N stay at "settled" size
  scale: { arrival: 1.5, settled: 1.2, citizen: 1 },   // close to the crowd: colour, name and movement mark a newcomer, not size
  tagSec: { arrival: Infinity, settled: 600, citizen: 0 },
};

/** ageSec: seconds since arriving · rank: 0 = newest resident */
export function stageFor(ageSec, rank, C = LIFECYCLE){
  if (ageSec < C.protectSec) return 'arrival';
  if (rank < C.settledCount) return 'settled';
  return 'citizen';
}
/** list: [{ arrT }] · sets .stage on each and returns the list */
export function assignStages(list, nowSec, C = LIFECYCLE){
  const byNew = list.slice().sort((a, b) => b.arrT - a.arrT);
  byNew.forEach((p, i) => { p.stage = stageFor(nowSec - p.arrT, i, C); });
  return list;
}
/** the oldest walkers beyond the limit — they become stars */
export function dueForStars(list, max){
  if (list.length <= max) return [];
  return list.slice().sort((a, b) => a.arrT - b.arrT).slice(0, list.length - max);
}

// ───────────────────────── who gets one of the limited voices ─────────────────────────
// Version A filled the voices from the front of the list, so once 12 residents were singing a new
// arrival was silent. Newcomers always come first; everyone else takes turns.
export function voiceScore(p){
  let v = p.mix || 0;
  if (p.held) v += 2;
  if ((p.singT || 0) > 0) v += 2;
  if (p.meet) v += 1.5;
  if (p.stage === 'arrival') v += 3; else if (p.stage === 'settled') v += 1;
  return v;
}
export function pickVoices(list, n, step = 0){
  const turn = Math.floor(step / 16) * 7919;
  return list.filter(p => (p.mix || 0) > .04)
    .map(p => ({ p, s: voiceScore(p), k: ((p.id || 0) * 2654435761 + turn) % 1009 }))
    .sort((a, b) => b.s - a.s || a.k - b.k).slice(0, n).map(o => o.p);
}
