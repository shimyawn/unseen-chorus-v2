// Unseen Chorus v2 — Step 1 sound.
// Ported from v0.4 aura.html (Hayeon's previous version): Web Audio, C pentatonic only,
// one timbre per element (木 flute · 火 bell · 土 pad · 金 bowl · 水 pluck), a lookahead step
// scheduler at 76 bpm, convolution reverb + compressor. 陽 low octave, 陰 high (STEM[].note).
import { STEM, ELEMENTS } from './elements.js';

export const AUDIO_CONFIG = {
  bpm: 76,
  volume: 0.7,
  reverb: 0.6,
  loopVel: 0.05,       // each person's arpeggio
  revealVel: 0.12,
  raiseVel: 0.08,      // hands up
  connectVel: 0.09,
  pairVel: 0.05,       // pad under the closest connected pair
  sendVel: 0.06,
  restChance: 0.25,    // random rests in each person's pattern
};
export const TIMBRE = { 木: 'flute', 火: 'bell', 土: 'pad', 金: 'bowl', 水: 'pluck' };

const SCALE = ['C', 'D', 'E', 'G', 'A'], SEMI = { C: 0, D: 2, E: 4, G: 7, A: 9 };
/** Move along the C pentatonic: pentaStep('E3', 2) → 'A3', pentaStep('A3', 1) → 'C4'. */
export function pentaStep(note, steps){
  const m = /^([A-G])(-?\d)$/.exec(note);
  if (!m || !SCALE.includes(m[1])) throw new Error('not a C pentatonic note: ' + note);
  let i = SCALE.indexOf(m[1]) + steps, oct = +m[2];
  oct += Math.floor(i / 5); i = ((i % 5) + 5) % 5;
  return SCALE[i] + oct;
}
export const noteMidi = note => { const m = /^([A-G])(-?\d)$/.exec(note); return 12 * (+m[2] + 1) + SEMI[m[1]]; };
/** v0.4 stemMidi: the spirit's note moved `step` pentatonic steps */
export const stemMidi = (stem, step = 0) => noteMidi(pentaStep(STEM[stem].note, step));
const timbreOf = stem => TIMBRE[STEM[stem].element];
const PATTERN = [0, -1, 2, -1, 4, 2, -1, 1];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

/** ?sink=<part of an output device label> — Step 1 to its own small speaker (PLAN §7). Chrome 110+. */
export async function routeAudio(ac, label){
  try {
    if (!ac.setSinkId) return false;
    const out = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'audiooutput' && d.label.toLowerCase().includes(label.toLowerCase()));
    if (out){ await ac.setSinkId(out.deviceId); return true; }
  } catch (e){ console.warn('audio output not changed', e); }
  return false;
}

/**
 * One note in one of the element timbres (v0.4 note()), shared by both screens so a spirit sounds the
 * same on the aura screen and in the world. outs: nodes the note feeds. Extra timbre: marimba (the city's bass).
 */
export function synthNote(AC, outs, m, when, vel, timbre, dur = 1.2){
  const o = AC.createOscillator(), g = AC.createGain(); let d = dur;
  if (timbre === 'bowl' || timbre === 'bell'){
    o.type = 'sine'; const mo = AC.createOscillator(), mg = AC.createGain();
    mo.frequency.value = hz(m) * (timbre === 'bowl' ? 2.76 : 3.5);
    mg.gain.setValueAtTime(hz(m) * (timbre === 'bowl' ? .6 : 1.4), when); mg.gain.exponentialRampToValueAtTime(1, when + d);
    mo.connect(mg); mg.connect(o.frequency); mo.start(when); mo.stop(when + d + .1); d *= timbre === 'bowl' ? 2.2 : 1.3;
  } else if (timbre === 'pad'){ o.type = 'triangle'; d *= 2; }
  else if (timbre === 'flute'){
    o.type = 'sine'; const n = AC.createOscillator(), ng = AC.createGain(); n.type = 'triangle'; n.frequency.value = hz(m) * 2.01;
    ng.gain.value = vel * .15; n.connect(ng); ng.connect(g); n.start(when); n.stop(when + d + .1);
  } else if (timbre === 'marimba'){ o.type = 'sine'; d *= .75; }
  else { o.type = 'triangle'; d *= .8; }
  o.frequency.value = hz(m); const atk = timbre === 'pad' || timbre === 'flute' ? .18 : .01;
  g.gain.setValueAtTime(.0001, when); g.gain.exponentialRampToValueAtTime(Math.max(vel, .0002), when + atk); g.gain.exponentialRampToValueAtTime(.0001, when + d);
  o.connect(g); for (const out of outs) g.connect(out); o.start(when); o.stop(when + d + .05);
}

export class Chorus {
  constructor(config = {}){
    this.C = { ...AUDIO_CONFIG, ...config };
    this.AC = null; this.voices = []; this.link = null; this.pats = new Map(); this.nextT = 0; this.stepI = 0;
  }
  get state(){ return this.AC ? this.AC.state : 'off'; }

  /** create the graph (v0.4 initAudio); call again from a user gesture to resume */
  start(){
    if (!this.AC){
      try { this.AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e){ return; }
      const AC = this.AC;
      this.master = AC.createGain(); this.master.gain.value = this.C.volume;
      const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; this.master.connect(comp); comp.connect(AC.destination);
      const len = AC.sampleRate * 3, ir = AC.createBuffer(2, len, AC.sampleRate);
      for (let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
      const conv = AC.createConvolver(); conv.buffer = ir; this.wet = AC.createGain(); this.wet.gain.value = .9;
      const rg = AC.createGain(); rg.gain.value = this.C.reverb; this.wet.connect(conv); conv.connect(rg); rg.connect(this.master);
      if (this.C.sink) routeAudio(AC, this.C.sink);
    }
    if (this.AC.state === 'suspended') this.AC.resume();
  }
  setVolume(v){ this.C.volume = v; if (this.master) this.master.gain.value = v; }

  /** one note (v0.4 note()) */
  note(m, when, vel, timbre, dur = 1.2){
    const AC = this.AC; if (!AC || AC.state !== 'running') return;   // suspended (no autoplay yet): don't pile up nodes
    synthNote(AC, [this.master, this.wet], m, when, vel, timbre, dur);
  }

  /** reveal: root – third – fifth of the spirit's note */
  reveal(stem){ if (!this.AC) return; const t = this.AC.currentTime + .03; [0, 2, 4].forEach((st, i) => this.note(stemMidi(stem, st), t + i * .14, this.C.revealVel, timbreOf(stem), 1.6)); }
  /** hands up: a bell one octave of pentatonic steps higher */
  raise(stem){ if (this.AC) this.note(stemMidi(stem, 5), this.AC.currentTime + .01, this.C.raiseVel, 'bell', 1.4); }
  /** two people link up (v0.4 onConnect) */
  connect(a, b){ if (!this.AC) return; const t = this.AC.currentTime + .02; this.note(stemMidi(a, 0), t, this.C.connectVel, timbreOf(a), 2); this.note(stemMidi(b, 2), t + .12, this.C.connectVel * .9, timbreOf(b), 2); }
  /** leaving for the world: a falling bell figure */
  send(stem){ if (!this.AC) return; const t = this.AC.currentTime + .02; [4, 2, 0].forEach((st, i) => this.note(stemMidi(stem, st) + 12, t + i * .09, this.C.sendVel, 'bell', 1.4)); }

  /** who plays in the loop: [{ id, stem, boost 1–1.9, raised }] */
  setVoices(list){ this.voices = list; }
  /** the strongest connected pair: { a, b, strength 0–1, into? (合化 element) } or null */
  setLink(link){ this.link = link; }

  /** v0.4 scheduler — call every frame */
  tick(){
    const AC = this.AC; if (!AC || AC.state !== 'running') return;
    const step = 60 / this.C.bpm / 2;
    if (this.nextT < AC.currentTime) this.nextT = AC.currentTime + .05;
    while (this.nextT < AC.currentTime + .12){
      const ps = this.voices;
      ps.forEach((p, idx) => {
        let pat = this.pats.get(p.id);
        if (!pat){ pat = PATTERN.map(v => v < 0 || Math.random() < this.C.restChance ? -1 : v); this.pats.set(p.id, pat); }
        const st = pat[(this.stepI + idx * 3) % 8]; if (st < 0) return;
        this.note(stemMidi(p.stem, st + (p.raised ? 5 : 0)), this.nextT, this.C.loopVel * (p.boost || 1) / Math.sqrt(ps.length), timbreOf(p.stem), 1.1);
      });
      const L = this.link;
      if (L && this.stepI % 8 === 0){
        this.note(stemMidi(L.a, 0) - 12, this.nextT, this.C.pairVel * L.strength, 'pad', 2.4);
        this.note(stemMidi(L.b, 2) - 12, this.nextT + .02, this.C.pairVel * .9 * L.strength, 'pad', 2.4);
        if (L.into) this.note(60 + SEMI[ELEMENTS[L.into].pitch], this.nextT + .4, .07 * L.strength, 'bell', 2);   // 合 resolves to the new element's note
      }
      this.nextT += step; this.stepI++;
    }
    if (this.pats.size > 32) this.pats.clear();
  }
}
