// Unseen Chorus: hands microphone sound to js/voice.js in steady 32 ms blocks. Keeps nothing.
class UcVoice extends AudioWorkletProcessor {
  constructor(){ super(); this.size = Math.round(sampleRate * .032); this.buf = new Float32Array(this.size); this.n = 0; this.silence = new Float32Array(128); }
  process(inputs){
    // no input at all (a muted or lost track) counts as silence, so a sentence in progress can still end
    const ch = (inputs[0] && inputs[0][0]) || this.silence;
    for (let i = 0; i < ch.length; i++){
      this.buf[this.n++] = ch[i];
      if (this.n === this.size){ this.port.postMessage(this.buf.slice(0)); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('uc-voice', UcVoice);
