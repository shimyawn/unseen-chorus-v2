// 氣色 — the world's own music: a slow mix that the town's auras play together (Hayeon, 9 Dec 09:46: "각 아우라마다 악기나 조건 설정해서
// 아우라 조합에 따라 계속 다르게 djing 되게 배경음악"). Same room, key and pulse as js/aura-sound.js (C pentatonic, 66 BPM), and its five materials:
//   ground   a soft pad, always (four pentatonic chords, two bars each) — the town breathes even before anyone has come
//   Earth 土  felt bass on the beat        Wood 木  a mallet arpeggio in eighths      Fire 火  a warm bell melody, sparse
//   Metal 金  glass chimes on the offbeats  Water 水  dew drops, scattered high
// Each element plays only when someone of it is in the town, louder and busier the larger its share; yang leans low, yin high.
// From three auras a soft pulse joins (a felt kick and a breath of hat), and every eight bars the patterns are dealt again from
// who is there — so the mix keeps changing as people arrive and leave. A meeting or an arrival plays over it (world-new-ops).
//   WORLD_MUSIC.start(() => [{ day: '甲' }, …]); WORLD_MUSIC.stop(); WORLD_MUSIC.level(0..1)
import { AURA_SOUND } from './aura-sound.js';
const STEMS = '甲乙丙丁戊己庚辛壬癸', ELS = ['wood', 'fire', 'earth', 'metal', 'water'];
const EL = s => ELS[Math.floor(STEMS.indexOf(s) / 2)], YANG = s => STEMS.indexOf(s) % 2 === 0;
const SCALE = ['C', 'D', 'E', 'G', 'A'], note = (i, oct) => SCALE[((i % 5) + 5) % 5] + (oct + Math.floor(i / 5));
const CHORDS = [['C3', 'G3', 'D4', 'E4'], ['A2', 'E3', 'C4', 'D4'], ['D3', 'A3', 'E4', 'G4'], ['G2', 'D3', 'A3', 'C4']];
const ROOT = ['C2', 'A1', 'D2', 'G1'];
const S16 = 60 / 66 / 4;   // a sixteenth at 66 BPM

function rng(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

export const WORLD_MUSIC = (() => {
  let timer = null, who = () => [], next = 0, step = 0, deal = null, extra = null, gain = 1, padOn = -1;
  function mixOf(){ const l = who() || [], n = l.length, c = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 }, y = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    for (const p of l){ const e = EL(p.day); if (!e) continue; c[e]++; if (YANG(p.day)) y[e]++; }
    return { n, share: Object.fromEntries(ELS.map(e => [e, n ? c[e] / n : 0])), yang: Object.fromEntries(ELS.map(e => [e, c[e] ? y[e] / c[e] : .5])), key: ELS.map(e => c[e]).join('') }; }
  // the patterns for the next eight bars, dealt from who is there
  function dealFor(m, bar){ const r = rng(bar * 7919 + [...m.key].reduce((a, ch) => a * 31 + +ch, 7)), pat = k => Array.from({ length: 16 }, () => r() < k);
    return { wood: pat(.5), fire: pat(.18), metal: pat(.3).map((v, i) => v && i % 2 === 1), water: pat(.22), earth: [0, 8].concat(r() < .5 ? [6] : [10, 14]),
      arp: Array.from({ length: 16 }, () => Math.floor(r() * 7)), mel: Array.from({ length: 16 }, () => Math.floor(r() * 5)), swing: r() < .5 }; }
  function tick(){ const V = AURA_SOUND.ready && globalThis.Tone, Tone = globalThis.Tone; if (!V) return;
    const horizon = Tone.now() + .25;
    if (!next || next < Tone.now()) next = Tone.now() + .08;
    while (next < horizon){ const s = step % 16, bar = Math.floor(step / 16), m = mixOf();
      if (s === 0 && (bar % 8 === 0 || !deal || deal.key !== m.key)){ deal = dealFor(m, bar); deal.key = m.key; }
      const at = next + (deal.swing && s % 2 ? S16 * .18 : 0), ch = Math.floor(bar / 2) % 4, g = gain, busy = Math.min(1, m.n / 6);
      // the ground: a soft chord every two bars, always
      if (s === 0 && bar % 2 === 0 && padOn !== bar){ padOn = bar; try { AURA_SOUND.pad && AURA_SOUND.pad(CHORDS[ch], S16 * 16 * 2.1, at, .32 * g); } catch (_) {} }
      const on = e => m.share[e] > 0, k = e => (.35 + .65 * m.share[e]) * g, oct = (e, lo, hi) => (m.yang[e] >= .5 ? lo : hi);
      if (on('earth') && deal.earth.includes(s)) AURA_SOUND.hit('earth', ROOT[ch].replace(/\d/, d => +d + 1), S16 * 3, at, .5 * k('earth'));
      if (on('wood') && deal.wood[s] && Math.random() < .55 + .45 * m.share.wood) AURA_SOUND.hit('wood', note(deal.arp[s], oct('wood', 4, 5)), S16 * 1.6, at, .38 * k('wood'));
      if (on('fire') && deal.fire[s]) AURA_SOUND.hit('fire', note(deal.mel[s] + 2, oct('fire', 4, 5)), S16 * 5, at, .3 * k('fire'));
      if (on('metal') && deal.metal[s]) AURA_SOUND.hit('metal', note(deal.mel[(s + 5) % 16], oct('metal', 5, 6)), S16 * 6, at, .22 * k('metal'));
      if (on('water') && deal.water[s] && Math.random() < .6 + .4 * m.share.water) AURA_SOUND.hit('water', note(Math.floor(Math.random() * 6), oct('water', 5, 6)), S16 * 2, at, .3 * k('water'));
      // the pulse, from three auras: felt kick on 1 and 3, a breath of hat on the offbeats
      if (m.n >= 3 && extra){ if (s === 0 || s === 8) extra.kick.triggerAttackRelease('C1', .25, at, .35 * busy * g); if (s % 4 === 2) extra.hat.triggerAttackRelease(.04, at, .12 * busy * g); }
      step++; next += S16; } }
  async function start(list){ who = list || who; await AURA_SOUND.start(); const Tone = globalThis.Tone;
    if (!extra){ const out = new Tone.Volume(-20).toDestination(), lp = new Tone.Filter(1800, 'lowpass').connect(out);
      extra = { kick: new Tone.MembraneSynth({ pitchDecay: .04, octaves: 4, envelope: { attack: .002, decay: .35, sustain: 0, release: .2 } }).connect(lp),
                hat: new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: .002, decay: .06, sustain: 0 } }).connect(new Tone.Filter(6000, 'highpass').connect(new Tone.Volume(-14).toDestination())) }; }
    if (!timer) timer = setInterval(tick, 60); }
  function stop(){ clearInterval(timer); timer = null; next = 0; }
  return { start, stop, level(v){ gain = Math.max(0, Math.min(1.5, v)); }, get playing(){ return !!timer; } };
})();
