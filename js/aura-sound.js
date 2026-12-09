// CLOSER — Version NEW · the sound engine (Tone.js 14.8). One key, one room, one pulse.
// Every sound is synthesised: no samples, no voices, no animal recordings.
//   colour → timbre (the element's material)   ·   五音 → pitch (宮C 商D 角E 徵G 羽A)   ·   yin/yang → register
//   the day branch's animal → a short rhythmic gesture (how it moves, never how it sounds)
// Usage: await AURA_SOUND.start(); AURA_SOUND.call('甲', '申'); AURA_SOUND.relation(evOuter, A, B) …
// For offline rendering: AURA_SOUND.build() inside Tone.Offline, then schedule with explicit times.
// Ported from design/version-new/aura-sound.js (Version NEW). ES module; vendor/Tone.js must be loaded first as a classic script (window.Tone).
const root = globalThis;
{
  const STEMS = '甲乙丙丁戊己庚辛壬癸';
  const EL = s => ['wood', 'fire', 'earth', 'metal', 'water'][Math.floor(STEMS.indexOf(s) / 2)];
  const YANG = s => STEMS.indexOf(s) % 2 === 0;
  const NOTE = { earth: 'C', metal: 'D', wood: 'E', fire: 'G', water: 'A' };             // 五音
  const PENT = []; for (let o = 1; o <= 7; o++) ['C', 'D', 'E', 'G', 'A'].forEach(n => PENT.push(n + o));
  const step = (note, k) => PENT[Math.max(0, Math.min(PENT.length - 1, PENT.indexOf(note) + k))];
  const rootOf = (stem, shift = 0) => NOTE[EL(stem)] + ((YANG(stem) ? 3 : 4) + shift);   // yang low, yin an octave up
  const BPM = 66, E8 = 60 / BPM / 2;                                                       // one eighth note, in seconds

  // the twelve branches: how each animal moves, as [pentatonic step, length in eighths, velocity]
  const GESTURE = {
    '子': [[0, .5, .6], [0, .5, .45], [1, .5, .6], [0, 1, .5]],                 // rat: quick small steps
    '丑': [[0, 2, .75], [-1, 3, .65]],                                         // ox: two slow, heavy steps
    '寅': [[0, .5, .45], [0, .5, .45], [4, 2.5, .85]],                         // tiger: crouch, crouch, pounce
    '卯': [[0, .75, .55], [1, .5, .6], [2, 1.75, .7]],                         // rabbit: hop, hop, land
    '辰': [[0, .5, .45], [1, .5, .5], [2, .5, .58], [3, .5, .66], [4, 3, .78]],  // dragon: a long rising swell
    '巳': [[0, 1, .55], [1, .5, .55], [0, .5, .5], [-1, .5, .5], [0, 1.5, .6]],  // snake: an S-curve
    '午': [[0, .33, .7], [0, .33, .45], [1, .84, .75], [0, .33, .7], [0, .33, .45], [2, 1.5, .78]],  // horse: a gallop
    '未': [[0, 1.5, .55], [0, .5, .38], [-1, 2.5, .5]],                        // goat: a soft waver, then down
    '申': [[0, .5, .6], [2, .5, .6], [1, .5, .58], [3, .5, .66], [2, 1.25, .6]],  // monkey: zigzag skips
    '酉': [[0, .5, .75], [3, 2, .78]],                                         // rooster: one bright call
    '戌': [[0, .5, .65], [0, .5, .6], [-1, 1.75, .58]],                        // dog: a friendly pair, then down
    '亥': [[0, .75, .55], [2, .75, .58], [0, 2, .55]],                         // pig: a round bounce
  };
  const len = g => g.reduce((a, x) => a + x[1], 0) * E8;

  let V = null, T = () => root.Tone;
  // ── build the room and the five materials (call inside Tone.Offline for rendering) ──
  async function build() {
    const Tone = T();
    const out = new Tone.Limiter(-2).toDestination(), hp = new Tone.Filter(85, 'highpass').connect(out);
    const comp = new Tone.Compressor({ threshold: -20, ratio: 3, attack: .02, release: .3 }).connect(hp);
    const verb = new Tone.Reverb({ decay: 3.2, preDelay: .02, wet: .3 }).connect(comp); await verb.ready;
    const warm = new Tone.Filter(4200, 'lowpass').connect(verb);                               // nothing too bright
    const vol = (db, n) => new Tone.Volume(db).connect(n || warm);
    const wood = new Tone.PolySynth(Tone.FMSynth, { harmonicity: 3.01, modulationIndex: 2.2, oscillator: { type: 'sine' }, modulation: { type: 'sine' },
      envelope: { attack: .006, decay: .42, sustain: 0, release: .5 }, modulationEnvelope: { attack: .004, decay: .14, sustain: 0, release: .1 } }).connect(vol(-9));
    const trem = new Tone.Tremolo(4.5, .28).start().connect(vol(-12));
    const fire = new Tone.PolySynth(Tone.FMSynth, { harmonicity: 1, modulationIndex: 3.2, oscillator: { type: 'sine' }, modulation: { type: 'sine' },
      envelope: { attack: .018, decay: 1.3, sustain: .12, release: 1.4 }, modulationEnvelope: { attack: .01, decay: .7, sustain: .08, release: .8 } }).connect(trem);
    const felt = new Tone.Filter(1300, 'lowpass').connect(vol(-6));
    const earth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: .035, decay: .55, sustain: .08, release: .9 } }).connect(felt);
    const chorus = new Tone.Chorus(2.2, 2.4, .35).start().connect(vol(-14));
    const metal = new Tone.PolySynth(Tone.FMSynth, { harmonicity: 3.49, modulationIndex: 1.3, oscillator: { type: 'sine' }, modulation: { type: 'sine' },
      envelope: { attack: .003, decay: 2.6, sustain: 0, release: 2.6 }, modulationEnvelope: { attack: .002, decay: 1.2, sustain: 0, release: 1 } }).connect(chorus);
    const drops = Array.from({ length: 6 }, () => new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .008, decay: .7, sustain: 0, release: .6 } }).connect(vol(-8)));
    const padF = new Tone.Filter(900, 'lowpass').connect(vol(-16));
    const pad = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsine', count: 2, spread: 7 }, envelope: { attack: 2.5, decay: .1, sustain: 1, release: 4.5 } }).connect(padF);
    V = { wood, fire, earth, metal, drops, di: 0, pad, padF, Tone };
    return V;
  }
  async function start() { const Tone = T(); await Tone.start(); if (!V) await build(); return V; }
  const now = () => T().now() + .06;

  // ── one note in an element's material ──
  function hit(el, note, dur, at, vel = .6) {
    const Tone = V.Tone, f = Tone.Frequency(note).toFrequency();
    if (el === 'water') { const s = V.drops[V.di++ % V.drops.length]; s.triggerAttackRelease(f, dur, at, vel); s.frequency.setValueAtTime(f * 1.32, at); s.frequency.exponentialRampToValueAtTime(f, at + .08); return; }
    V[el].triggerAttackRelease(note, dur, at, vel);
  }
  // ── a person's call: their day stem's material plays their day branch's gesture, from their own note ──
  function call(stem, branch, at = now(), opts = {}) {
    const el = EL(stem), r0 = rootOf(stem, opts.shift || 0), g = GESTURE[branch]; let t = at;
    g.forEach(([k, l, v]) => { hit(opts.el || el, step(r0, k), Math.max(.12, l * E8 * .95), t, v * (opts.vel ?? 1)); t += l * E8; });
    return t;
  }
  // ── relations: each kind has one shape, so it can be told apart without words ──
  function relation(o, A, B, at = now()) {   // A, B: { day:'甲', branch:'申' }; o from SAJU.stemRelation / meet().outer
    const nA = rootOf(A.day), nB = rootOf(B.day);
    if (o.type === '合') {                     // both speak, then a third voice appears: the merged element, a resolved chord
      const t1 = call(A.day, A.branch, at), t2 = call(B.day, B.branch, at + E8 * 3), tc = Math.max(t1, t2) + E8;
      const nC = NOTE[o.into] + 4; hit(EL(A.day), nA, 3, tc, .5); hit(EL(B.day), nB, 3, tc, .5); hit(o.into, nC, 3.4, tc + E8 * .5, .6); return tc + 3.4;
    }
    if (o.type === '生') {                     // the giver leads, a line climbs over, the receiver answers brighter
      const [g, r] = o.from === 'A' ? [A, B] : [B, A], ng = rootOf(g.day), nr = rootOf(r.day, 1);
      let t = call(g.day, g.branch, at, { vel: .8 }) + E8 * .5; for (let k = 1; k <= 3; k++) { hit(EL(g.day), step(ng, k * 2), E8, t, .45 + k * .08); t += E8; }
      t = call(r.day, r.branch, t, { shift: 1, vel: 1.15 }); hit(EL(r.day), nr, 2.4, t, .7); return t + 2.4;
    }
    if (o.type === '剋') {                     // the winner speaks low and full; the loser answers small and muted; the winner ends it
      const [w, l] = o.from === 'A' ? [A, B] : [B, A];
      let t = call(w.day, w.branch, at, { shift: -1, vel: 1.1 }) + E8 * .5; t = call(l.day, l.branch, t, { vel: .35 }) + E8 * .5;
      hit(EL(w.day), rootOf(w.day, -1), 2.6, t, .8); hit(EL(w.day), rootOf(w.day), 2.6, t + .02, .5); return t + 2.6;
    }
    if (o.type === '比和') {                   // the same element: they speak together and land on one note
      const t1 = call(A.day, A.branch, at), t2 = call(B.day, B.branch, at); const t = Math.max(t1, t2) + E8 * .5;
      hit(EL(A.day), nA, 2.6, t, .6); hit(EL(B.day), nB, 2.6, t, .6); return t + 2.6;
    }
    if (o.type === '沖') {                     // call and answer, faster and faster, never resolving
      let t = at; [1.5, 1, .75, .5, .5, .5].forEach((l, i) => { const [p, n] = i % 2 ? [B, nB] : [A, nA]; hit(EL(p.day), step(n, i % 3), l * E8, t, .65); t += l * E8; });
      return t + .6;
    }
    return at;
  }
  // ── the inner layer (branches): softer, underneath ──
  function inner(ri, A, B, at = now(), w = 1) {
    const el = ri.into || EL(A.day);
    if (ri.type === '六合') { V.pad.triggerAttackRelease([NOTE[el] + 3, step(NOTE[el] + 3, 3)], 5, at, .35 * w); return at + 5; }
    if (ri.type === '半合' || ri.type === '方合') { V.pad.triggerAttackRelease([NOTE[el] + 3, NOTE[el] + 4], 4, at, .3 * w); return at + 4; }
    if (ri.type === '沖') { hit('earth', 'C3', .3, at, .6 * w); hit('earth', 'G2', .3, at + E8 * .5, .5 * w); return at + 1; }
    if (ri.type === '刑' || ri.type === '自刑') { for (let k = 0; k < 10; k++) hit('metal', 'E5', .08, at + k * .07, (.25 - k * .015) * w); return at + 1; }
    if (ri.type === '破') { for (let k = 0; k < 6; k++) hit('metal', step('A5', -k), .1, at + k * .05, .3 * w); return at + 1; }
    if (ri.type === '害') { for (let k = 0; k < 5; k++) hit(EL(A.day), rootOf(A.day), .4, at + k * E8, (.45 - k * .08) * w); return at + 5 * E8; }
    V.pad.triggerAttackRelease([NOTE[EL(A.day)] + 3], 3, at, .25 * w); return at + 3;
  }
  function extra(x, at = now()) {
    if (x.type === '三合' || x.type === '方合') { const n = NOTE[x.into]; [n + 3, n + 4, n + 5].forEach((q, i) => hit(x.into, q, 2, at + i * E8 * 1.5, .5)); return at + 4; }
    if (x.type === '天乙貴人') { ['E5', 'G5', 'A5', 'C6'].forEach((q, i) => hit('metal', q, 1.6, at + i * E8 * .75, .32)); return at + 3; }
    return at;
  }
  // the whole stage meeting, as world.html plays it: outer and inner together, then the extras
  function meeting(ev, A, B, at = now()) {
    const tO = relation(ev.outer, A, B, at); inner(ev.inner, A, B, at + 6 * E8);
    ev.undertones.forEach((u, i) => inner(u, A, B, at + (10 + i * 4) * E8, .35));
    let t = Math.max(tO, at + 8); ev.extra.forEach(x => { t = extra(x, t) + .2; }); return t;
  }

  // ── the camera screen ──
  const UI = {
    breathe(at = now(), cycles = 2) { for (let c = 0; c < cycles; c++) V.pad.triggerAttackRelease(['C3', 'G3', 'E4'], 4, at + c * 10, .5); return at + cycles * 10; },
    noticed(at = now()) { V.padF.frequency.setValueAtTime(900, at); V.padF.frequency.linearRampToValueAtTime(1900, at + 2); hit('metal', 'G5', 1.4, at + .2, .18); return at + 2; },
    digit(i, at = now()) { hit('earth', PENT[PENT.indexOf('C4') + i], .25, at, .3); return at + .25; },
    date(C, at = now()) { const p = C.pillars; [p.year[0], p.month[0], p.day[0]].forEach((s, i) => hit(EL(s), rootOf(s), i === 2 ? 1.6 : .5, at + i * E8 * 1.2, .5 + i * .1)); return at + 3 * E8 * 1.2 + 1; },
    season(C, at = now(), dur = 6) { const el = { 子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire', 午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water' }[C.pillars.month[1]];
      V.pad.triggerAttackRelease([NOTE[el] + 3, step(NOTE[el] + 3, 3), NOTE[el] + 4], dur, at, .4); return at + dur; },
    count(n, at = now()) { hit('earth', n > 0 ? 'C3' : 'G3', .4, at, n > 0 ? .45 : .6); if (n === 0) hit('wood', 'E5', .3, at + .02, .35); return at + .5; },
    reveal(C, at = now()) { UI.season(C, at, 7); const t = call(C.pillars.day[0], C.pillars.day[1], at + 2.2); hit(EL(C.useful), rootOf(C.useful, 1), 2.4, t + E8, .45); return t + 3; },
    // 2 Dec (Hayeon: "빛공 먼저 뿅뿅뿅뿅"): one soft pluck per light as it appears, walking up the stem's own pentatonic
    pop(stem, i, at = now()) { hit(EL(stem), step(rootOf(stem, 1), i % 6), .22, at, .16 + .05 * (i % 3)); return at + .22; },
    walk(stem, at = now()) { [3, 2, 0].forEach((k, i) => hit(EL(stem), step(rootOf(stem, 1), k), .8, at + i * E8 * 1.4, .4 - i * .1)); return at + 2.5; },
  };
  // public API
  // the ground's soft chord (js/world-music.js, 9 Dec)
  function pad(chord, dur, at = now(), vel = .3) { if (V) V.pad.triggerAttackRelease(chord, dur, at, vel); }
  globalThis.__AURA_SOUND_API = { STEMS, EL, YANG, NOTE, GESTURE, BPM, E8, build, start, hit, call, pad, relation, inner, extra, meeting, UI, rootOf, step, len, get ready() { return !!V; } };

}
export const AURA_SOUND = globalThis.__AURA_SOUND_API;
export default AURA_SOUND;
