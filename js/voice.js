// Unseen Chorus — Version B: the microphone. Listens for someone saying their birthday, in the browser and on this
// computer only: the sound stays in memory for the length of one sentence and goes no further than js/speech-worker.js.
// Anything that fails here (no microphone, permission refused, model missing) just turns the voice off: the colour reading
// carries on exactly as if this file did not exist.
import { readBirthday, joinParts, askNext } from './birthday.js';

export const VOICE = {
  model: 'whisper-base',   // 16 of 18 test sentences, about 1.3 s each on this Mac's GPU (tests/speech-test.html)
  sampleRate: 16000,
  blockSec: .032,
  minRms: .012,          // never treat anything quieter than this as speech (admin.html: voice sensitivity)
  ratio: 2.6,            // … and it must be this much louder than the room
  startBlocks: 4,        // this many loud blocks in a row start a sentence (about 0.13 s)
  preRollSec: .35,       // kept from before it started, so the first word isn't cut
  endSilenceSec: .8,     // this much quiet ends a sentence
  minSec: .55, maxSec: 9,
  floorUp: .002, floorDown: .05,   // how fast the idea of "the room" follows: up slowly, so a voice can't raise it
  partSec: 12,           // "March 12"… how long to wait for "1995"
  queue: 2,              // sentences waiting for the model; more than this and the oldest goes
};

/** Pure: loudness in, sentence boundaries out. feed() returns 'start', 'end', 'drop' or null. */
export class SpeechGate {
  constructor(C = VOICE){ this.C = C; this.floor = C.minRms / 2; this.loud = 0; this.quiet = 0; this.open = false; this.len = 0; }
  get threshold(){ return Math.max(this.C.minRms, this.floor * this.C.ratio); }
  feed(rms){
    const C = this.C, hot = rms > this.threshold;
    if (!this.open) this.floor += (rms - this.floor) * (rms > this.floor ? C.floorUp : C.floorDown);
    if (!this.open){
      this.loud = hot ? this.loud + 1 : 0;
      if (this.loud >= C.startBlocks){ this.open = true; this.quiet = 0; this.len = this.loud; return 'start'; }
      return null;
    }
    this.len++; this.quiet = hot ? 0 : this.quiet + 1;
    const sec = this.len * C.blockSec;
    if (this.quiet * C.blockSec >= C.endSilenceSec || sec >= C.maxSec){
      this.open = false; this.loud = 0;
      return sec - this.quiet * C.blockSec >= C.minSec ? 'end' : 'drop';
    }
    return null;
  }
}
/** Pure: what several written versions of one sentence add up to. The first one holding a whole date wins. */
export function readTexts(texts, opts){
  const reads = texts.map(t => readBirthday(t, opts)), hit = reads.find(r => r.dates.length);
  if (hit) return { dates: hit.dates, part: null };
  // half a date: a part with month and day beats a lone number, which is often noise written out
  const parts = reads.filter(r => r.part), best = parts.find(r => r.part.m && r.part.d) || parts.find(r => r.part.m) || parts[0];
  return { dates: [], part: best ? best.part : null, lunar: best ? best.lunar : false };
}

export class Voice {
  /**
   * on.speech(open): someone started or stopped talking · on.heard(dates, sentence): whole dates from one sentence
   * on.part(text): half a date, and what to ask · on.state(): the state changed
   * sentence = whatever begin() returned when the sentence started: the screen keeps mouth movement there.
   */
  constructor({ on = {}, config = {}, begin = () => null } = {}){
    this.C = { ...VOICE, ...config }; this.on = on; this.begin = begin;
    this.state = 'off'; this.detail = ''; this.device = ''; this.lastMs = 0; this.speaking = false; this.waiting = 0; this.level = 0;
    this.gate = new SpeechGate(this.C); this.part = null; this.partAt = 0; this.queue = []; this.nextId = 1;
  }
  /** ready to act on what it hears? */
  get ready(){ return this.state === 'listening'; }
  /** in the middle of something the screen should wait for */
  get busy(){ return this.speaking || this.waiting > 0 || !!(this.part && performance.now() / 1000 - this.partAt < this.C.partSec); }
  tune({ minRms, ratio } = {}){ if (minRms > 0) this.C.minRms = minRms; if (ratio > 0) this.C.ratio = ratio; }
  _set(state, detail = ''){ this.state = state; this.detail = detail; this.on.state && this.on.state(); }

  async start(){
    if (this.state !== 'off') return;
    this._set('starting');
    try {
      this._worker();
      await this._mic();
    } catch (e){ this.stop(); this._set('off', String(e && e.message || e)); console.info('voice off:', this.detail); }
  }
  stop(){
    try { this.stream && this.stream.getTracks().forEach(t => t.stop()); this.ac && this.ac.close(); this.w && this.w.terminate(); } catch (_){}
    this.stream = this.ac = this.w = null; this.speaking = false; this.waiting = 0; this.queue.length = 0;
  }
  _worker(){
    this.w = new Worker(new URL('./speech-worker.js', import.meta.url), { type: 'module' });
    this.w.onerror = e => { this._fail(e.message || 'speech model did not load'); };
    this.w.onmessage = ({ data: m }) => {
      if (m.type === 'ready'){ this.device = m.device; this.modelReady = true; if (this.micReady) this._set('listening'); }
      else if (m.type === 'heard') this._heard(m);
      else if (m.type === 'error'){
        if (!this.modelReady) return this._fail(m.error);
        console.warn('speech', m.error); this._done(m.id);
      }
    };
    this.w.postMessage({ type: 'load', model: this.C.model });
  }
  _fail(why){ this.stop(); this._set('off', why); console.info('voice off:', why); }
  async _mic(){
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    this.stream = stream;
    const ac = this.ac = new AudioContext({ sampleRate: this.C.sampleRate });
    await ac.audioWorklet.addModule(new URL('./voice-worklet.js', import.meta.url));
    const src = ac.createMediaStreamSource(stream), node = new AudioWorkletNode(ac, 'uc-voice', { numberOfOutputs: 0 });
    src.connect(node);
    node.port.onmessage = ({ data }) => this._block(data);
    stream.getAudioTracks().forEach(t => t.addEventListener('ended', () => this._fail('microphone unplugged')));
    if (ac.state !== 'running') ac.resume().catch(() => {});
    this.micReady = true; if (this.modelReady) this._set('listening');
  }
  // every 32 ms. The ring holds the moments before a sentence begins; a sentence's blocks are only ever in this one array.
  _block(block){
    let sum = 0; for (let i = 0; i < block.length; i++) sum += block[i] * block[i];
    const rms = Math.sqrt(sum / block.length); this.level = rms;
    this.ring = this.ring || []; this.ring.push(block);
    const keep = Math.ceil(this.C.preRollSec / this.C.blockSec) + this.C.startBlocks; if (this.ring.length > keep) this.ring.shift();
    if (this.taking) this.taking.push(block);
    const ev = this.gate.feed(rms);
    if (ev === 'start'){ this.taking = this.ring.slice(); this.speaking = true; this.sentence = this.begin(); this.on.speech && this.on.speech(true); }
    if (ev === 'end' || ev === 'drop'){
      const blocks = this.taking; this.taking = null; this.speaking = false; const sentence = this.sentence; this.sentence = null;
      this.on.speech && this.on.speech(false, sentence);
      if (ev === 'end' && this.ready) this._enqueue(blocks, sentence);
    }
  }
  _enqueue(blocks, sentence){
    const n = blocks.reduce((a, b) => a + b.length, 0), audio = new Float32Array(n); let at = 0;
    for (const b of blocks){ audio.set(b, at); at += b.length; }
    this.queue.push({ id: this.nextId++, audio, sentence });
    while (this.queue.length > this.C.queue) this.queue.shift();
    this.waiting = this.queue.length + (this.current ? 1 : 0);
    this._pump();
  }
  _pump(){
    if (this.current || !this.queue.length || !this.w) return;
    this.current = this.queue.shift(); const audio = this.current.audio; this.current.audio = null;
    this.w.postMessage({ type: 'hear', id: this.current.id, audio }, [audio.buffer]);
  }
  _done(){ this.current = null; this.waiting = this.queue.length; this._pump(); }
  _heard(m){
    const sentence = this.current && this.current.sentence;
    this.lastMs = m.ms; this.lastTexts = m.texts;
    this._done();
    this.hear(m.texts, sentence);
  }
  /** what the model wrote down, or typed text in the simulation */
  hear(texts, sentence){
    const r = readTexts(texts), now = performance.now() / 1000;
    if (this.part && now - this.partAt > this.C.partSec) this.part = null;
    if (r.dates.length){ this.part = null; this.on.heard && this.on.heard(r.dates, sentence); return; }
    if (!r.part) return;
    const joined = joinParts(this.part, r.part, { lunar: r.lunar });
    if (joined.date){ this.part = null; this.on.heard && this.on.heard([joined.date], sentence); return; }
    this.part = joined.part; this.partAt = now;
    this.on.part && this.on.part(askNext(this.part));
  }
}
