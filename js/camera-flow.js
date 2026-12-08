// CLOSER Version NEW — the aura screen's visitor flow, as a pure state machine (no DOM, no camera).
// js/camera-new.js feeds it who the camera sees and what the keyboard/keypad typed; it answers with states and events.
//
//   idle ─(10–20 s nobody)→ loop (10 s instruction loop) → idle
//   idle/loop ─(SPACE pressed, someone seen)→ noticed 1.4 s → mission 3.4 s → [per person, from the left: name → birth] → pose 2.6 s → count 3 s
//   → click 0.7 s (everyone in the session together) → reveal 9 s (8 s for two) → card 6 s → walk (until they leave) → cool 2 s → idle
//
// Session (Hayeon, 9 Nov 12:45): nothing starts by itself. Everyone seen gets a neutral shimmer; SPACE starts, and whoever the camera sees at
// that moment is the session (up to maxAsk), numbered from the left and asked in turn. While they type, nobody is dropped for being hidden
// (one leans over the keypad and covers the other): a person who comes back is joined to their seat again by position ('relink').
// At the pose the camera waits for everyone (up to seatGrace s); whoever is still missing then is dropped. After the click, leaving the frame is entering the world ('send'),
// as is the phone's button or autoSendSec after the click. A person with no birthday (nothing typed for askTimeout s)
// falls back to the colour of their clothes ('fallback' event: the page answers with useStem). While the screen
// returns to Come closer (returnSec), nobody new is taken.
export const FLOW = {
  choose: 15, reading: 0, photo: 0, read: 0, readPair: 0,   // 0 = skipped; the page turns them on (NEW_STEPS below)   // 20 Nov (Hayeon): choose one / two · the reading of the birthday · the photo with the QR · the big reading
  noticed: 1.4, mission: 3.4, pose: 2.6, count: 3, click: .7, reveal: 11, revealPair: 10, card: 6, cool: 3.6, meet: 3.6,   // reveal 11 s: the captions pile up and stay to be read (Hayeon, 9 Nov 12:57);   // cool: the exit wash fills the screen and fades (Hayeon, 9 Nov)
  idleBeforeLoop: 20, loop: 10,      // camera teaser: nobody there this long → the 10 s instruction loop (settings vnew.camTeaserIdleSec)
  askTimeout: 16, askExtend: 6,      // birthday: nothing typed this long → read the clothes instead; no reading yet → wait this much more
  nameIdle: 10, restAfterIdle: 10,   // nothing typed at all this long (name, or birthday with no key yet) → let them go, back to Come closer (Hayeon, 9 Nov: 10 s); nobody new for a moment
  lostGrace: 1.2,                    // missing this long (after vision's own grace) counts as gone
  returnSec: 6, autoSendSec: 60,     // settings flow.returnSec / flow.autoSendSec
  maxAsk: 4, nameMax: 12,
  passRead: 4, nextHold: 90, look: 2.4, bloom: 3.4, bloomPair: 4,   /* (Hayeon, 8 Dec 17:47: too slow to wait) was 6 / 3 / 4.6 / 5.2 */   // bloom: the lights pop in one by one (≈62%), then the mist fills (Hayeon 2 Dec 23:55)
   blessMax: 48,   // look: the signal for someone standing still (a friend can still join)         // 2 Dec: a QR shown while someone else is being read waits this long for its turn                       // QR first (27 Nov): after a pass is read, this long for the greeting — and for a second person to show theirs
  seatGrace: 15, relinkX: .2,
  leaveGrace: 2.5, walkMax: 20,     // after the click (Hayeon, 9 Nov 14:14): only once they are asked to walk does leaving count, and only
                                    // after 2.5 s out of sight — a flicker no longer ends it; walkMax s after 'walk this way', it ends anyway       // the pose waits this long for a hidden seat; a returning body within this share of the screen width takes its seat back
};
export const NEW_STEPS = { reading: 4.6, photo: 3.6, read: 10, readPair: 10 };   // 2 Dec (QA): ≤ 45 s for one visitor   // 20 Nov: the reading of the birthday · the photo with the QR · the big reading
const ASKING = new Set(['noticed', 'mission', 'name', 'birth', 'reading']);
const BEFORE_CLICK = new Set(['noticed', 'mission', 'name', 'birth', 'reading', 'pose', 'count']);
const AFTER_CLICK = new Set(['click', 'photo', 'reveal', 'meet', 'read', 'card', 'walk']);

export class CameraFlow {
  constructor(cfg = {}){ this.C = { ...FLOW, ...cfg }; this.restUntil = -1e9; this.reset(); }
  tune(cfg = {}){ Object.assign(this.C, cfg); }
  reset(){ this.state = 'idle'; this.t = 0; this.idleT = 0; this.session = []; this.ask = -1; this.events = []; }
  go(st){ this.state = st; this.t = 0; if (st === 'bless') this.blessDone = false; this.events.push({ type: 'state', state: st }); }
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
    if (!left.length){ this.ask = -1; this.go(this.C.reading > 0 ? 'reading' : 'pose'); return; }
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
    // a hidden seat whose body comes back under a new id (the camera lost them for a moment): join it again, nearest first
    if (BEFORE_CLICK.has(this.state) || (AFTER_CLICK.has(this.state) && this.state !== 'walk')) for (const e of this.session) if (e.missing > 0 && !e.sent){
      const free = cands.filter(c => !this.entry(c.id)).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
      if (free && Math.abs(free.x - e.x) < C.relinkX * (C.frameW || 1)){ this.events.push({ type: 'relink', from: e.id, to: free.id }); e.id = free.id; e.x = free.x; e.missing = 0; } }
    const fresh = cands.filter(c => !this.entry(c.id)).sort((a, b) => a.x - b.x);
    const st = this.state;
    if (st === 'idle' || st === 'loop'){
      this.seen = cands.length;
      if (st === 'idle'){ this.idleT = cands.length ? 0 : this.idleT + dt; if (this.idleT > C.idleBeforeLoop){ this.idleT = 0; this.go('loop'); } }
      else if (this.t > C.loop || cands.length){ this.idleT = 0; this.go('idle'); }   // the loop gives way as soon as someone is seen
      return this.events;
    }
    if (st === 'choose'){
      this.chooseLost = cands.length ? 0 : (this.chooseLost || 0) + dt;
      if (this.t > C.choose || this.chooseLost > 4){ this.session = []; this.idleT = 0; this.go('idle'); }
      this.seen = cands.length; return this.events;
    }
    if (BEFORE_CLICK.has(st)){
      // while asking, a hidden seat is kept (the keypad is the input, not the body); from the pose on, it may be missing at most seatGrace s
      // (Hayeon, 8 Dec 17:57: "this is your aura" → "let's keep this one photo" spoken, but the screen fell back to SHOW YOUR QR) the QR /
      // stand-still way never drops a seat at the photo: the camera may have lost them during the blessing; the photo is taken anyway
      // and leaving afterwards sends them to the world as usual
      if (!ASKING.has(st) && !(this.passMode && st === 'count')) for (const e of [...this.session]) if (e.missing > C.seatGrace) this._drop(e);
      if (!this.session.length){ this.idleT = 0; this.go('idle'); return this.events; }
    } else if (AFTER_CLICK.has(st)){
      if (st === 'walk') for (const e of this.session) if (!e.sent && e.missing > C.leaveGrace) this._send(e, 'left', now);
      for (const e of this.session) if (!e.sent && e.clickAt != null && now - e.clickAt > C.autoSendSec) this._send(e, 'auto', now);
      if (st === 'walk' && this.t > C.walkMax) for (const e of this.session) if (!e.sent) this._send(e, 'auto', now);   // in any case, back to the start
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
      // 2 Dec (Hayeon): one way through for a QR and for standing still — the signal (who you are, a seat for a friend) → the aura
      // blooms as a swarm of lights → the blessing, spoken and captioned → one photo → walk. The keypad path keeps the older steps.
      case 'reading': if (this.t > (this.passMode ? (this.session.every(e => e.still) ? C.look : C.passRead) : C.reading)) this.go(this.passMode ? 'bloom' : 'pose'); break;
      case 'bloom': if (this.t > (this.session.length > 1 ? C.bloomPair : C.bloom)) this.go('bless'); break;
      case 'bless': if (this.blessDone || this.t > C.blessMax) this.go('count'); break;
      case 'pose': if (this.t > C.pose && this.session.every(e => e.missing === 0)) this.go('count'); break;   // everyone back in the frame first
      case 'count': if (this.t > C.count){ for (const e of this.session) e.clickAt = now; this.go('click'); } break;
      case 'click': if (this.t > C.click) this.go(C.photo > 0 ? 'photo' : 'reveal'); break;
      case 'photo': if (this.t > C.photo) this.go(this.passMode ? 'card' : 'reveal'); break;
      case 'reveal': if (this.t > (this.session.length > 1 ? C.revealPair : C.reveal)) this.go(this.session.length > 1 ? 'meet' : C.read > 0 ? 'read' : 'card'); break;
      case 'read': if (this.t > (this.session.length > 1 ? C.readPair : C.read)) this.go('card'); break;
      // two or more (Hayeon, 9 Nov 13:36): their orbs play their relation, and nothing moves on until it has played (at least 3 s)
      case 'meet': if (this.t > C.meet) this.go(C.readPair > 0 ? 'read' : 'card'); break;
      case 'card': if (this.t > C.card) this.go('walk'); break;
      case 'cool': if (this.t > C.cool){ this.session = []; this.idleT = 0; this.go('idle'); } break;
    }
    if (AFTER_CLICK.has(this.state) && this.session.length && this.session.every(e => e.sent)){ this.restUntil = now + C.returnSec; this.go('cool'); }
    return this.events;
  }

  // ── input from the page ──
  /** SPACE (Hayeon, 9 Nov 12:45): start with everyone the camera sees now, numbered from the left. Nobody seen → a 'nobody' event. */
  start(now, cands, opts){
    if (this.state !== 'idle' && this.state !== 'loop') return false;
    if (!cands.length){ this.events.push({ type: 'nobody' }); return false; }
    this.passMode = false;
    if (opts && opts.choose){ this.session = []; this.mode = null; this.chooseLost = 0; this.ask = -1; this.idleT = 0; this.go('choose'); return true; }   // the page asks first: one or two (20 Nov)
    this.session = [...cands].sort((a, b) => a.x - b.x).slice(0, this.C.maxAsk).map((c, i) => Object.assign(this._mk(c), { no: i + 1 }));
    this.ask = -1; this.idleT = 0; this.go('noticed'); return true;
  }
  /** 20 Nov (Hayeon): 'one' = my aura (only the person nearest the middle, even if two are seen) · 'two' = our chemistry (the two nearest the middle).
   *  → true, or false with a 'needTwo' event when only one person is seen */
  choose(mode, now, cands){
    if (this.state !== 'choose') return false;
    const mid = (this.C.frameW || 1) / 2, near = [...cands].sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid));
    if (!near.length) return false;
    if (mode === 'two' && near.length < 2){ this.events.push({ type: 'needTwo' }); return false; }
    this.mode = mode;
    this.session = near.slice(0, mode === 'two' ? 2 : 1).sort((a, b) => a.x - b.x).map((c, i) => Object.assign(this._mk(c), { no: i + 1 }));
    this.go('noticed'); return true;
  }
  /** QR first (27 Nov, docs/QR-FIRST.md): a pass was shown to the camera. The person nearest to it (cand) is seated with the chart and the
   *  name the pass carries: no choosing, no name, no keypad. From Come closer it starts the session; while the first pass is still being
   *  greeted, a second person's pass makes it a pair. → the seat, or null if it cannot be taken now */
  pass(now, cand, chart, name, stem, still = false){   // 2 Dec: a clothes pass (QI0) or a still visitor carries only a stem (chart null); a stem null = read the clothes now
    if (!cand || (chart && !chart.pillars)) return null; const st = this.state, C = this.C;
    if (st === 'idle' || st === 'loop' || st === 'choose'){ if (now < this.restUntil) return null; this.session = []; this.ask = -1; this.idleT = 0; this.mode = 'one'; }
    else if (!(st === 'reading' && this.passMode && this.session.length < 2)) return null;
    if (this.entry(cand.id)) return null;
    const st0 = chart ? chart.pillars.day[0] : (stem || null);
    const e = Object.assign(this._mk(cand), { name: String(name || '').slice(0, C.nameMax), chart: chart || null, stem: st0, born: !!chart, done: true, touched: true, byPass: true, still });
    this.session.push(e); this.session.sort((a, b) => a.x - b.x).forEach((x, i) => { x.no = i + 1; }); this.passMode = true; if (this.session.length > 1) this.mode = 'two';
    this.events.push({ type: 'pass', id: e.id }); this.go('reading'); return e;
  }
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
