// Unseen Chorus — Version B: the world's sound, moved out of world.html (v0.3 / v0.4 graph unchanged:
// reverb, delay, city ambience, 76 bpm step scheduler). What changed and why:
//  · a spirit keeps its own voice: same timbre and notes as on the aura screen (Version A picked them from the
//    shirt hue and random numbers, so "my sound" did not survive the trip to the world)
//  · pickVoices: a new arrival is always heard (Version A went silent after 12 residents)
//  · an actual choir for the grand chorus: formant synthesis, one vowel per element
import { synthNote, stemMidi, TIMBRE } from './audio.js';
import { STEM } from './elements.js';
import { pickVoices } from './lifecycle.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function seeded(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Stacked fifths: C G D A E is the pentatonic itself, so all five elements together are an open, wide chord.
export const CHOIR = {
  midi: { 土: 48, 火: 55, 金: 62, 水: 69, 木: 76 },         // 宮 C3 · 徵 G3 · 商 D4 · 羽 A4 · 角 E5
  vowel: { 土: [570, 840, 2410], 火: [730, 1090, 2440], 金: [530, 1840, 2480], 水: [390, 1990, 2550], 木: [440, 1020, 2240] },   // oh · ah · eh · ih · oo
  gain: .5, attack: 2.6, release: 8, detuneCents: 6, vibratoHz: 4.8, vibratoCents: 9,
};
export const choirMidi = el => CHOIR.midi[el];

export class WorldAudio {
  constructor(config){ this.C = config; this.AC = null; this.mute = 1; this.nextStep = 0; this.step = 0; }
  get state(){ return this.AC ? this.AC.state : 'off'; }

  init(){
    if (this.AC) return; try { this.AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e){ return; }
    const AC = this.AC;
    const master = this.master = AC.createGain(); master.gain.value = this.C.volume;
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(AC.destination);
    this.analyser = AC.createAnalyser(); this.analyser.fftSize = 2048; comp.connect(this.analyser);
    // 리버브
    const len = AC.sampleRate * 3.2, ir = AC.createBuffer(2, len, AC.sampleRate);
    for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const conv = AC.createConvolver(); conv.buffer = ir; const wet = this.wet = AC.createGain(); wet.gain.value = 1;
    const rv = AC.createGain(); rv.gain.value = .55; wet.connect(conv); conv.connect(rv); rv.connect(master);
    // 딜레이
    const dl = AC.createDelay(2); dl.delayTime.value = 60 / this.C.bpm * .75; const fb = AC.createGain(); fb.gain.value = .32; const dlOut = AC.createGain(); dlOut.gain.value = .3;
    wet.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dlOut); dlOut.connect(master);
    // 도시 앰비언스 (노이즈)
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), nd = nb.getChannelData(0); let last = 0;
    for (let i = 0; i < nd.length; i++){ last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
    const ns = AC.createBufferSource(); ns.buffer = nb; ns.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
    this.amb = AC.createGain(); this.amb.gain.value = 0; ns.connect(lp); lp.connect(this.amb); this.amb.connect(master); ns.start();
    this.nextStep = AC.currentTime + .1;
  }
  resume(){ if (this.AC && this.AC.state === 'suspended') this.AC.resume(); }
  setVolume(v){ this.C.volume = v; if (this.master) this.master.gain.value = v; }
  /** RMS of what reaches the speakers, for the debug panel and for checking the chorus really gets bigger */
  level(){ if (!this.analyser) return 0; const b = new Float32Array(this.analyser.fftSize); this.analyser.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; return Math.sqrt(s / b.length); }

  note(midi, when, vel, timbre, pan = 0, dur = 1.2){
    const AC = this.AC; if (!AC || AC.state !== 'running') return;
    const t = when ?? AC.currentTime + .02;
    if (AC.createStereoPanner){ const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -.9, .9); p.connect(this.master); p.connect(this.wet); synthNote(AC, [p], midi, t, vel, timbre, dur); }
    else synthNote(AC, [this.master, this.wet], midi, t, vel, timbre, dur);
  }
  /** a spirit's note, step pentatonic steps up, in its own timbre */
  sing(stem, step, delay, vel, pan = 0, dur = 1.6){ if (this.AC) this.note(stemMidi(stem, step), this.AC.currentTime + .02 + delay, vel, TIMBRE[STEM[stem].element], pan, dur); }

  /** the little loop a person sings while walking: their spirit's scale, their own pattern (seed, how lively they are) */
  voice(p, stem){
    if (p.voice && p.voice.stem === stem) return p.voice;
    const rr = seeded(p.t.seed * 7 + 3), lively = p.resident && p.resident.motion ? p.resident.motion.energy : .3;
    const density = .3 + rr() * .2 + lively * .25, steps = [];
    for (let i = 0; i < 8; i++) steps.push(rr() < density || i === 0 ? Math.floor(rr() * 7) : -1);
    return p.voice = { stem, timbre: TIMBRE[STEM[stem].element], steps };
  }

  /** v0.4 scheduler — call every frame. stemOf: person → spirit */
  tick(people, harmony, W, stemOf){
    const AC = this.AC; if (!AC || AC.state !== 'running') return;
    const stepDur = 60 / this.C.bpm / 2;
    if (this.nextStep < AC.currentTime) this.nextStep = AC.currentTime + .05;   // after a hidden tab / sleep: don't replay the missed steps
    while (this.nextStep < AC.currentTime + .12){
      if (this.mute > .01){
        const act = pickVoices(people, this.C.maxVoices, this.step), anyHeld = act.some(p => p.held);
        for (const p of act){
          const stem = stemOf(p); if (!stem) continue;
          const v = this.voice(p, stem), deg = v.steps[this.step % 8]; if (deg < 0) continue;
          const focus = anyHeld ? (p.held ? 1.6 : .45) : p.stage === 'arrival' ? 1.35 : 1;
          const vel = .11 * p.mix * focus * this.mute / Math.sqrt(Math.max(1, act.length * .5)), pan = (p.x / W) * 1.6 - .8;
          this.note(stemMidi(stem, deg), this.nextStep + Math.random() * .012, vel, v.timbre, pan);
          if (p.hugging) this.note(stemMidi(stem, deg + 2), this.nextStep + .01, vel * .7, v.timbre, pan);   // 안은 사람: 3도 위 화음
        }
        // 하모니가 크면 공통 베이스
        if (harmony > .55 && this.step % 8 === 0){ const root = [48, 45, 43, 48][Math.floor(this.step / 8) % 4]; this.note(root, this.nextStep, .06 * harmony * this.mute, 'marimba'); this.note(root + 7, this.nextStep + .02, .04 * harmony * this.mute, 'bell'); }
      }
      this.nextStep += stepDur; this.step++;
    }
    this.amb.gain.setTargetAtTime(.05 * this.mute * (1 - clamp(harmony * 1.4, 0, 1)), AC.currentTime, .4);
  }

  // ───────── the choir ─────────
  /** one sung note: two detuned saws through three vowel formants, slow attack, vibrato. Returns a handle for choirStop. */
  choirNote(midi, el, gain = CHOIR.gain, attack = CHOIR.attack, pan = 0){
    const AC = this.AC; if (!AC || AC.state !== 'running') return null;
    const t = AC.currentTime, f = 440 * Math.pow(2, (midi - 69) / 12), out = AC.createGain(), oscs = [];
    out.gain.setValueAtTime(.0001, t); out.gain.exponentialRampToValueAtTime(Math.max(gain, .0002), t + attack);
    const sum = AC.createGain(); sum.gain.value = 1;
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = CHOIR.vibratoHz; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(CHOIR.vibratoCents, t + attack * 1.2); lfo.connect(lg); lfo.start(t);
    for (const d of [-CHOIR.detuneCents, CHOIR.detuneCents]){ const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; lg.connect(o.detune); o.connect(sum); o.start(t); oscs.push(o); }
    CHOIR.vowel[el].forEach((hz, i) => { const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = 7 + i * 3; const g = AC.createGain(); g.gain.value = [1, .55, .3][i]; sum.connect(b); b.connect(g); g.connect(out); });
    // the fundamental, so high voices don't vanish above their first formant
    const body = AC.createGain(); body.gain.value = .14; sum.connect(body); body.connect(out);
    let dest = out; if (AC.createStereoPanner){ dest = AC.createStereoPanner(); dest.pan.value = clamp(pan, -.9, .9); out.connect(dest); }
    dest.connect(this.master); dest.connect(this.wet);
    return { out, oscs, lfo };
  }
  choirStop(h, release = CHOIR.release){
    if (!h || !this.AC) return; const t = this.AC.currentTime;
    h.out.gain.cancelScheduledValues(t); h.out.gain.setValueAtTime(Math.max(h.out.gain.value, .0002), t); h.out.gain.linearRampToValueAtTime(.0001, t + release);   // a long breath out, not a drop
    for (const o of h.oscs) o.stop(t + release + .1); h.lfo.stop(t + release + .1);
  }
  /** swell an already sounding note */
  choirGain(h, gain, sec = 3){ if (!h || !this.AC) return; const t = this.AC.currentTime; h.out.gain.cancelScheduledValues(t); h.out.gain.setValueAtTime(Math.max(h.out.gain.value, .0002), t); h.out.gain.exponentialRampToValueAtTime(Math.max(gain, .0002), t + sec); }
}
