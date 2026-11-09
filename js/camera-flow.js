// CLOSER Version NEW — the aura screen's visitor flow, as a pure state machine (no DOM, no camera).
// js/camera-new.js feeds it who the camera sees and what the keyboard/keypad typed; it answers with states and events.
//
//   idle ─(10–20 s nobody)→ loop (10 s instruction loop, cut at once by anyone) → idle
//   idle/loop ─(someone)→ noticed 1.4 s → mission 3.4 s → [per person, from the left: name → birth] → pose 2.6 s → count 3 s
//   → click 0.7 s (everyone in the session together) → reveal 9 s (8 s for two) → card 6 s → walk (until they leave) → cool 2 s → idle
//
// Session: up to two people, taken when noticed and until the asking ends; asked in turn from the left.
// Before the click, someone who walks off is dropped. After the click, leaving the frame is entering the world ('send'),
// as is the phone's button or autoSendSec after the click. A person with no birthday (nothing typed for askTimeout s)
// falls back to the colour of their clothes ('fallback' event: the page answers with useStem). While the screen
// returns to Come closer (returnSec), nobody new is taken.
export const FLOW = {
  noticed: 1.4, mission: 3.4, pose: 2.6, count: 3, click: .7, reveal: 9, revealPair: 8, card: 6, cool: 3.6,   // cool: the exit wash fills the screen and fades (Hayeon, 9 Nov)
  idleBeforeLoop: 20, loop: 10,      // camera teaser: nobody there this long → the 10 s instruction loop (settings vnew.camTeaserIdleSec)
  askTimeout: 16, askExtend: 6,      // birthday: nothing typed this long → read the clothes instead; no reading yet → wait this much more
  nameIdle: 10, restAfterIdle: 10,   // nothing typed at all this long (name, or birthday with no key yet) → let them go, back to Come closer (Hayeon, 9 Nov: 10 s); nobody new for a moment
  lostGrace: 1.2,                    // missing this long (after vision's own grace) counts as gone
  returnSec: 6, autoSendSec: 60,     // settings flow.returnSec / flow.autoSendSec
  maxAsk: 2, nameMax: 12,
};
const ASKING = new Set(['noticed', 'mission', 'name', 'birth']);
const BEFORE_CLICK = new Set(['noticed', 'mission', 'name', 'birth', 'pose', 'count']);
const AFTER_CLICK = new Set(['click', 'reveal', 'card', 'walk']);

export class CameraFlow {
  constructor(cfg = {}){ this.C = { ...FLOW, ...cfg }; this.restUntil = -1e9; this.reset(); }
  tune(cfg = {}){ Object.assign(this.C, cfg); }
  reset(){ this.state = 'idle'; this.t = 0; this.idleT = 0; this.session = []; this.ask = -1; this.events = []; }
  go(st){ this.state = st; this.t = 0; this.events.push({ type: 'state', state: st }); }
  entry(id){ return this.session.find(e => e.id === id) || null; }
  /** the person being asked (name / birth), or null */
  current(){ return (this.state === 'name' || this.state === 'birth') ? this.session[this.ask] || null : null; }
  /** take the events since the last call */
  drain(){ const e = this.events; this.events = []; return e; }

  _mk(c){ return { id: c.id, x: c.x, missing: 0, name: '', chart: null, stem: null, born: false, done: false, askT: 0, askLimit: this.C.askTimeout, clickAt: null, sent: false, sentAt: null, why: null }; }
  _drop(e){
    const i = this.session.indexOf(e); if (i < 0) return;
    const wasCurrent = i === this.ask && (this.state === 'name' || this.state === 'birth');
    this.session.splice(i, 1); if (i < this.ask) this.ask--;
    this.events.push({ type: 'drop', id: e.id });
    if (wasCurrent && this.session.length) this._askNext();
  }
  _askNext(){
    // ask in turn from the left, among those not answered yet
    const left = this.session.map((e, i) => [e, i]).filter(([e]) => !e.done).sort((a, b) => a[0].x - b[0].x);
    if (!left.length){ this.ask = -1; this.go('pose'); return; }
    const [e, i] = left[0]; this.ask = i; e.askT = 0; e.askLimit = this.C.askTimeout; this.go('name');
  }
  _send(e, why, now){ if (e.sent) return; e.sent = true; e.sentAt = now; e.why = why; this.events.push({ type: 'send', id: e.id, why }); }

  /**
   * dt, now in seconds. cands: the people the camera can read now — [{ id, x }] (present, face seen, not already entered).
   * Returns the events of this step (also kept for drain()).
   */
  update(dt, now, cands){
    const C = this.C; this.t += dt;
    const here = new Map(cands.map(c => [c.id, c]));
    for (const e of this.session){ const c = here.get(e.id); if (c){ e.missing = 0; e.x = c.x; } else e.missing += dt; }
    const fresh = cands.filter(c => !this.entry(c.id)).sort((a, b) => a.x - b.x);
    const st = this.state;
    if (st === 'idle' || st === 'loop'){
      if (fresh.length && now >= this.restUntil){ this.session = fresh.slice(0, C.maxAsk).map(c => this._mk(c)); this.ask = -1; this.idleT = 0; this.go('noticed'); return this.events; }
      if (st === 'idle'){ this.idleT += dt; if (this.idleT > C.idleBeforeLoop){ this.idleT = 0; this.go('loop'); } }
      else if (this.t > C.loop){ this.idleT = 0; this.go('idle'); }
      return this.events;
    }
    if (BEFORE_CLICK.has(st)){
      for (const e of [...this.session]) if (e.missing > C.lostGrace) this._drop(e);
      if (!this.session.length){ this.idleT = 0; this.go('idle'); return this.events; }
      if (ASKING.has(st)) for (const c of fresh) if (this.session.length < C.maxAsk && now >= this.restUntil) this.session.push(this._mk(c));
    } else if (AFTER_CLICK.has(st)){
      for (const e of this.session) if (!e.sent && e.missing > C.lostGrace) this._send(e, 'left', now);
      for (const e of this.session) if (!e.sent && e.clickAt != null && now - e.clickAt > C.autoSendSec) this._send(e, 'auto', now);
    }
    switch (this.state){
      case 'noticed': if (this.t > C.noticed) this.go('mission'); break;
      case 'mission': if (this.t > C.mission) this._askNext(); break;
      case 'name': case 'birth': {
        const e = this.session[this.ask]; if (!e || e.done){ this._askNext(); break; }
        e.askT += dt;
        // nothing typed at all (no key for the name, none for the birthday): this person is let go; nobody left → back to Come closer
        if ((this.state === 'name' || !e.touched) && e.askT > C.nameIdle){ this.session.splice(this.ask, 1); this.events.push({ type: 'drop', id: e.id, why: 'noName' });
          if (!this.session.some(x => x.done)){ this.session = []; this.ask = -1; this.idleT = 0; this.restUntil = now + C.restAfterIdle; this.go('idle'); } else this._askNext();
          break; }
        if (this.state === 'name') break;
        if (e.askT > e.askLimit){ e.askLimit += C.askExtend; this.events.push({ type: 'fallback', id: e.id }); }
        break; }
      case 'pose': if (this.t > C.pose) this.go('count'); break;
      case 'count': if (this.t > C.count){ for (const e of this.session) e.clickAt = now; this.go('click'); } break;
      case 'click': if (this.t > C.click) this.go('reveal'); break;
      case 'reveal': if (this.t > (this.session.length > 1 ? C.revealPair : C.reveal)) this.go('card'); break;
      case 'card': if (this.t > C.card) this.go('walk'); break;
      case 'cool': if (this.t > C.cool){ this.session = []; this.idleT = 0; this.go('idle'); } break;
    }
    if (AFTER_CLICK.has(this.state) && this.session.length && this.session.every(e => e.sent)){ this.restUntil = now + C.returnSec; this.go('cool'); }
    return this.events;
  }

  // ── input from the page ──
  /** any key from the person being asked: their time to answer starts again */
  typed(){ const e = this.current(); if (e){ e.askT = 0; e.touched = true; } }
  /** the name is confirmed (or skipped with ''): on to the birthday */
  nameDone(name){ const e = this.current(); if (!e || this.state !== 'name') return; e.name = String(name || '').slice(0, this.C.nameMax); e.askT = 0; e.touched = true; this.go('birth'); }
  /** a digit arrived during the name: skip the name, start the birthday */
  toBirth(){ if (this.state === 'name'){ const e = this.current(); if (e){ e.askT = 0; e.touched = true; } this.go('birth'); } }
  /** a whole, real birthday: the chart (SAJU.chart). The date itself is not kept here. */
  birthDone(chart){ const e = this.current(); if (!e) return null; e.chart = chart; e.stem = chart.pillars.day[0]; e.born = true; e.done = true; this._askNext(); return e; }
  /** no birthday: the stem read from their clothes (answer to a 'fallback' event) */
  useStem(id, stem){ const e = this.entry(id); if (!e || e.done || !stem) return null; e.stem = stem; e.chart = null; e.born = false; e.done = true; if (this.session[this.ask] === e && (this.state === 'name' || this.state === 'birth')) this._askNext(); return e; }
  /** the phone's button: enter now (only after the click) */
  sendNow(id, now){ const e = this.entry(id); if (e && !e.sent && e.clickAt != null) this._send(e, 'phone', now); }
  /** operator (Shift+Alt+T): play the instruction loop now, if nobody is being read */
  playLoop(){ if (this.state === 'idle' || this.state === 'loop'){ this.idleT = 0; this.go('loop'); return true; } return false; }
  /** operator (Shift+Alt+R): drop everyone in front of the camera and go back to Come closer (reset() above is the constructor's) */
  opReset(){ this.session = []; this.ask = -1; this.idleT = 0; this.restUntil = -1e9; this.go('idle'); }
  /** vision lost this person for good */
  left(id){ const e = this.entry(id); if (e) e.missing = Infinity; }
}
