// Version B aura screen, moved out of aura.html unchanged (Version NEW is the default; aura.html?v=b loads this).
// Step 1 — Aura screen. Built from Hayeon's previous versions:
//   CLOSER.html  → visuals: mirror camera, warm body glow, harmony curves, head halo, rising orbs /
//                  petals / rings, embrace bloom + ripples, black-box UI
//   v0.4 aura    → experience + sound: detect → reveal → linger, reveal card, tags, hands up,
//                  base connection strands, relation effects + box, seeds sent to the world,
//                  Web Audio per element (js/audio.js)
//   v2 additions → vision.js (pose + masks + colour vote), aura-gl.js (TouchDesigner-style particles)
import { Vision } from './vision.js';
import { AuraGL } from './aura-gl.js';
import { SoftAura } from './aura-soft.js';
import { Chorus, stemMidi, TIMBRE } from './audio.js';
import { createChannel, arrivalMessage } from './channel.js';
import { loadSettings } from './settings.js';
import { STEM, ELEMENTS, ELEMENT_ORDER, STEM_ORDER, nextReveal, traceLine, relation, RELATION_LABEL } from './elements.js';
import { newMotion, trackMotion, personaOf, motionSummary, autoName, nameTag, nextDayNumber, readingReason } from './traits.js';
import { SmileReader } from './smile.js';
import { artFor, drawRelationArt, ART_SEC } from './relation-art.js';
import { newNameCode, followNames, phoneAddress, escapeHtml, tellPhone, recordVisit } from './names.js';
import { Voice } from './voice.js';
import { BirthPad, padAction } from './keypad.js';
import { assignSpeakers, turnOf, revealNow, goingNow, clickReady, forgetNow, birthdayLabel } from './birthday.js';
import { drawQR } from './qr.js';

const q = new URLSearchParams(location.search);
const NAME_LANG = q.get('namelang') === 'ko' ? 'ko' : 'en';   // automatic names: English (the visitor UI rule) or ?namelang=ko
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const stemParam = k => STEM[q.get(k)] ? q.get(k) : null;

const CONFIG = {
  overlay: 0.18,                       // dark film over the camera — keep ≤ 0.2 (CLAUDE.md)
  camera: { width: 1280, height: 720 },
  rotate: +(q.get('rotate') || 0),     // 90 / -90 when the webcam is mounted sideways for the portrait monitor
  mirror: q.get('mirror') !== '0',
  model: q.has('sim') ? 'sim' : (q.get('model') === 'movenet' ? 'movenet' : 'mediapipe'),
  sim: clamp(+(q.get('sim') || 1), 1, 4),
  stems: stemParam('stem') ? [stemParam('stem')] : [stemParam('a'), stemParam('b')].filter(Boolean),
  debug: q.has('debug'),
  labelAlpha: 0.38,                    // debug mask tint
  gl: q.get('gl') === '1',             // the first builds' fire-like particle layer, kept to compare: ?gl=1
  soft: q.get('soft') !== '0' && q.get('gl') !== '1',         // swaying blur and floating motifs (js/aura-soft.js); ?soft=0 = the first builds' warm glow
  glGain: 0.22,
  flow: {                              // PLAN §4 / v0.4
    readSec: 1.6,                      // first seen → the colour reading can be final
    listenSec: 8,                      // first seen → stop waiting for a birthday (admin.html)
    nextSec: 3,                        // the next person's turn, if nobody has pressed anything (admin.html)
    padIdleSec: 8,                     // a half-pressed date clears after this long (admin.html)
    holdSec: 30,                       // the longest anyone waits while someone is in the middle of giving a birthday
    shotSec: 3,                        // spirit decided → 3, 2, 1 → click: time for the aura to bloom before the photo (admin.html)
    returnSec: 6,                      // after someone enters, the camera ignores newcomers while the screen goes back to Come closer (admin.html)
    autoSendSec: 60,                   // photo taken → goes to the world even if the visitor stays (admin.html)
    revealSec: 2.2,                    // reveal → linger
    rereadSec: 3,                      // a different reading this long (jacket off) → reveal again
    pairWithinSec: 4,                  // linked this recently when leaving = arrive together (> vision lostMidSec)
  },
  qrAfterSec: .7,                      // the QR fades in this long after the click
  smileAt: .5,                         // how big a smile counts (admin.html)
  caption: { heardSec: 4.5 },
  artEvery: 9,                         // seconds between replays of the relation picture while two people stay together
  arrow: { chevrons: 5, reach: .42, particleRate: .45, speed: 1.1 },   // Version B: fills during the 5 s, then flows toward the world
  worldSide: q.get('side') === 'left' ? 'left' : 'right',   // which edge faces the projection (PLAN §7)
  seedSec: 1.3,                        // flight time of a seed to the edge
  closer: {                            // CLOSER visual layer
    maxRising: 220, spawn: 0.65,
  },
  fxBudget: 1400,                      // v0.4 relation-effect particles
  shakeDecay: 0.85,
  glowGain: 2,                         // how many times the soft glow is laid over itself on a real camera picture, which is far brighter than the simulation
  hug: { close: .75, holdSec: 8 },     // this close (0–1) counts as a hug · how long someone hidden in it stays
  connectFactor: 2.2,                  // v0.4: connect when torso distance < mean shoulder width × this
  fadeIn: 0.5, fadeOut: 1.2, boostEase: 4, burstSec: 1.2,
};
// camera mode: ?stem=壬 pins every spirit (sim mode dresses the figures instead)
let override = CONFIG.model !== 'sim' ? stemParam('stem') : null;

const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d', { alpha: false });
const artCv = $('art'), artCtx = artCv.getContext('2d'); let artShown = false;
const video = $('cam');
let W = 0, H = 0, DPR = 1, U = 1, view = { S: 1, ox: 0, oy: 0 }, noCamera = false;
let debugOn = CONFIG.debug;
$('debug').classList.toggle('on', debugOn); $('top').classList.toggle('on', debugOn);
const aura = CONFIG.gl ? new AuraGL($('gl'), { gain: CONFIG.glGain }) : { C: {}, ok: false, error: 'off (?gl=1 turns it on)', resize(){}, frame(){} };
const soft = new SoftAura();
if (!CONFIG.gl && !CONFIG.soft) $('gl').style.display = 'none';
const GLOW_SCALE = .5;   // the soft aura's blur canvas, in CSS pixels
const glowCtx = !CONFIG.gl && CONFIG.soft ? $('gl').getContext('2d') : null;
const chorus = new Chorus({ sink: q.get('sink') });
// 8-hour day: if the GPU drops the aura layer or the webcam disconnects, start the page again
aura.onLost = () => setTimeout(() => location.reload(), 2000);
// the world window answers our pings with 'city-hello' (v0.3 / v0.4 protocol)
let worldAlive = 0, sentCount = 0;
const padSeen = new Set();
const channel = createChannel({ onMessage: m => {
  if (m.type === 'city-hello') worldAlive = Date.now();
  // the keypad types into whichever window has focus, so the world passes its keys on (the channel can deliver twice)
  if (m.type === 'pad-key' && !padSeen.has(m.id)){ padSeen.add(m.id); if (padSeen.size > 40) padSeen.delete(padSeen.values().next().value); padKey(m.action); }
} });
setInterval(() => {
  channel.post({ type: 'join-ping' });
  const on = Date.now() - worldAlive < 4000, el = $('link');
  el.textContent = on ? 'WORLD ● CONNECTED' : 'WORLD ○ OFFLINE'; el.classList.toggle('on', on);
}, 1500);
const fmt2 = n => String(n).padStart(2, '0');
const nowSec = () => performance.now() / 1000;

// operator settings from admin.html (saved in this browser, pushed live)
function applySettings(S){
  chorus.setVolume(S.auraVolume); aura.C.gain = S.glGain; CONFIG.overlay = Math.min(.2, S.overlay);
  Object.assign(CONFIG.flow, S.flow); CONFIG.smileAt = S.smileAt; CONFIG.keepPhotos = S.keepPhotos !== false;
  if (typeof vision !== 'undefined') vision.tune(S.cv);
  if (typeof voice !== 'undefined' && voice) voice.tune(S.voice);
}
const adminCh = createChannel({ name: 'unseen-chorus-admin', onMessage: m => { if (m.type === 'config' && m.settings) applySettings(m.settings); } });

const vision = new Vision({
  model: CONFIG.model, rotate: CONFIG.rotate, mirror: CONFIG.mirror, sim: CONFIG.sim, stems: CONFIG.stems,
  accent: q.has('accent') ? q.get('accent') !== '0' : undefined,
  onLeave: p => leave(p),
});
// Hayeon tried speaking a birthday and it wasn't dependable, so visitors enter it on their phone. Voice stays as an option:
// ?voice=1 listens for a spoken birthday, and turns on the face model for "or just smile" and for telling two speakers apart.
// In the simulation ?voice=1 needs no microphone, and window.__aura.hear('March 12 1995') stands in for speech.
const VOICE_ON = q.get('voice') === '1', SIM_VOICE = CONFIG.model === 'sim' && VOICE_ON;
const smile = (q.has('smile') ? q.get('smile') !== '0' : VOICE_ON) && CONFIG.model !== 'sim' ? new SmileReader(vision) : null;
const voice = VOICE_ON ? new Voice({
  config: q.get('voicemodel') ? { model: q.get('voicemodel') } : {},
  begin: () => { const sentence = { mouth: new Map() }; if (smile) smile.sentence = sentence; return sentence; },
  on: {
    speech: open => { if (!open && smile) smile.sentence = null; },
    heard: (dates, sentence) => onBirthdays(dates, sentence),
    part: text => { heardCaption = { main: text, sub: '', until: nowSec() + 8 }; },
  },
}) : null;
if (SIM_VOICE) voice.state = 'listening';
let heardCaption = null;
// A birthday pressed on a keypad in the gallery (js/keypad.js): a Stream Deck sending digits, or a USB number pad.
// On at the installation; ?pad=0 turns it off. In the simulation ?pad=1 turns it on, and the keyboard is the keypad.
const pad = (CONFIG.model === 'sim' ? q.get('pad') === '1' : q.get('pad') !== '0') ? new BirthPad() : null;
let padAsking = null, padTurnId = null, padTargetId = null, padUsedAt = -99, padAt = -99, padErrorUntil = 0, padErrorText = '';
function padWho(){
  const here = vision.people.filter(p => p.present && p.geo && !p.ghost).sort((a, b) => a.geo.cx - b.geo.cx);
  return here.find(p => p.id === padTargetId && pad.active) || (padAsking && here.includes(padAsking) ? padAsking : null)
    || here.find(p => !p.locked) || here.find(p => p.birthAt == null) || here.slice().sort((a, b) => b.birthAt - a.birthAt)[0] || null;
}
function padTone(step, vel = .1, timbre = 'bell'){ if (chorus.AC) chorus.note(stemMidi('己', step), chorus.AC.currentTime + .005, vel, timbre, .7); }
function padRefuse(text){ const el = $('pad'); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); padTone(-6, .07, 'pluck'); if (text){ padErrorText = text; padErrorUntil = nowSec() + 2.6; } }
function padKey(action){
  if (!pad) return;
  const p = padWho(), t = nowSec(); if (!p) return;
  // the camera can lose someone for a moment and find them under a new number: the digits stay until the pad goes idle
  padTargetId = p.id;
  padUsedAt = padAt = t;
  if (action.kind === 'clear') return pad.clear();
  if (action.kind === 'back') return pad.back();
  if (action.kind === 'lunar') return pad.toggleLunar();
  const r = pad.press(action.digit);
  if (!r.ok) return padRefuse(r.why);
  padErrorUntil = 0; padTone(pad.digits.length || 8);
  if (r.date) giveBirth(p, r.date, t);
}
function giveBirth(p, date, t){
  p.birthStem = date.stem; p.birthAt = t;   // only the stem stays: the date is gone with the keypad's digits
  // with someone still waiting the big words stay on them, and the answer goes above the head of the one who just pressed
  if (vision.people.some(q => q !== p && q.present && !q.ghost && !q.locked)){ p.heardLabel = STEM[date.stem].hanja; p.heardUntil = t + CONFIG.caption.heardSec; }
  else heardCaption = { main: STEM[date.stem].hanja, sub: 'from the day you were born', until: t + CONFIG.caption.heardSec };
  if (p.sent) channel.post({ type: 'pad-birth', code: p.nameCode, stem: date.stem });   // already walking in the world
}
function padLine(people, t){
  if (!pad) return null;
  const a = people.filter(p => p.present && p.geo && !p.ghost && (!p.state || p.state === 'detect') && wantedStem(p)).sort((x, y) => x.geo.cx - y.geo.cx)[0] || null;
  if ((a ? a.id : null) !== padTurnId){
    if (a) a.turnAt = padTurnId == null ? t - (a.seenFor - (a.seenBase || 0)) : t - padUsedAt < 15 ? t : t - (CONFIG.flow.listenSec - CONFIG.flow.nextSec);
    padTurnId = a ? a.id : null;
  }
  return padAsking = a;
}
// 3, 2, 1: each with its own rising note, and the last note is the highest before the shutter
let countShown = 0;
function updateCount(people, t){
  const holding = people.filter(p => p.shotDue != null && p.present && !p.ghost && p.locked), n = holding.length ? Math.max(1, Math.ceil(Math.min(...holding.map(p => p.shotDue)) - t)) : 0;
  if (n === countShown) return; countShown = n; const el = $('count');
  el.classList.remove('tick'); if (!n) return;
  el.textContent = n; void el.offsetWidth; el.classList.add('tick');
  if (chorus.AC) chorus.note(stemMidi(holding[0].locked.stem, 6 - Math.min(n, 5)), chorus.AC.currentTime + .005, .17, 'bell', .8);
}
function updatePad(people, t){
  if (!pad) return;
  const el = $('pad'), who = padWho();
  if (pad.active && t - padAt > CONFIG.flow.padIdleSec) pad.clear();
  // visible as long as someone is being asked, not only once they press something
  const typing = pad.active, err = t < padErrorUntil, on = !!who && (typing || err || !who.locked);
  el.classList.toggle('on', on); document.body.classList.toggle('typing', on && !!who && !!who.locked); if (!on) return;
  const key = pad.digits + (pad.lunar ? 'L' : '') + (err ? 'E' + padErrorText : '');
  if (el.dataset.key !== key){
    el.dataset.key = key;
    const hint = 'YYYYMMDD';
    el.querySelector('.slots').innerHTML = pad.slots().map((d, i) => `<span class="${d ? '' : 'empty'}${i === 4 || i === 6 ? ' gap' : ''}">${d || hint[i]}</span>`).join('');
    const foot = el.querySelector('.foot'); foot.classList.toggle('err', err);
    foot.textContent = err ? padErrorText : pad.lunar ? 'Lunar calendar' : 'Solar calendar';
  }
  const left = typing ? 1 - (t - padAt) / CONFIG.flow.padIdleSec : who.turnAt != null ? 1 - (t - who.turnAt) / CONFIG.flow.listenSec : 1;
  el.querySelector('.bar').style.transform = `scaleX(${clamp(left, 0, 1)})`;
}
function onBirthdays(dates, sentence){
  const t = nowSec(), here = vision.people.filter(p => p.present && p.geo && !p.sent);
  const picks = assignSpeakers(dates, here.map(p => ({ id: p.id, x: p.geo.cx, mouth: sentence && sentence.mouth ? sentence.mouth.get(p.id) || 0 : 0, birthAt: p.birthAt ?? null })));
  const texts = [];
  for (const { id, date } of picks){
    const p = here.find(x => x.id === id);
    p.birthStem = date.stem; p.birthAt = t; p.heardLabel = birthdayLabel(date).toUpperCase(); p.heardUntil = t + CONFIG.caption.heardSec;   // the date itself goes no further than this label, and that fades
    texts.push(`${birthdayLabel(date)} · ${STEM[date.stem].hanja}`);
  }
  if (texts.length) heardCaption = { main: texts.map(x => x.split(' · ')[1]).join('  '), sub: texts.map(x => x.split(' · ')[0]).join('   '), until: t + CONFIG.caption.heardSec };
}
applySettings(loadSettings());

function resize(){
  DPR = 1;   // a 720p webcam gains nothing on a retina canvas, and filling one was a large part of the stutter. Words and the QR stay sharp: they aren't on it
  W = innerWidth; H = innerHeight; U = Math.min(W, H) / 800;
  cv.width = artCv.width = Math.round(W * DPR); cv.height = artCv.height = Math.round(H * DPR);
  if (CONFIG.model === 'sim') vision.setSimSize(W, H);
  aura.resize(W, H, DPR);
  if (glowCtx){ $('gl').width = Math.round(W * GLOW_SCALE); $('gl').height = Math.round(H * GLOW_SCALE); }
}
addEventListener('resize', resize);

// frame (cover-fit, like CLOSER) ↔ screen
function fitView(){
  if (!vision.fw) return;
  const S = Math.max(W / vision.fw, H / vision.fh);
  view = { S, ox: (W - vision.fw * S) / 2, oy: (H - vision.fh * S) / 2 };
}
const toScreen = (nx, ny) => [view.ox + nx * vision.fw * view.S, view.oy + ny * vision.fh * view.S];
const toFrame = (sx, sy) => [(sx - view.ox) / view.S / vision.fw, (sy - view.oy) / view.S / vision.fh];
// CLOSER geometry in screen px: head, torso (a little below the shoulders), aura radius
function screenBody(p){
  const g = p.geo, S = view.S;
  return {
    head: { x: view.ox + g.face.x * S, y: view.oy + g.face.y * S },
    torso: { x: view.ox + (g.cx + g.ux * g.bw * .55) * S, y: view.oy + (g.cy + g.uy * g.bw * .55) * S },
    bw: g.bw * S, r: Math.max(70 * U, g.bw * S * .95), faceR: g.face.r / 1.4 * S,
  };
}
function colours(stem, heat = 0){
  const [a, b] = STEM[stem].aura, k = clamp(heat, 0, 1);
  const c = { h: a.h, s: a.s, l: clamp(a.l, 55, 80), h2: b.h, s2: b.s, l2: clamp(b.l, 55, 84) };
  if (k > .01){ c.h = lerp(c.h, 28, k); c.s = lerp(c.s, 95, k); c.h2 = lerp(c.h2, 40, k); c.s2 = lerp(c.s2, 95, k); }   // forged iron
  return c;
}
const hsla = (h, s, l, a) => `hsla(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%,${a})`;

// ───────── camera ─────────
async function startCamera(){
  try {
    const want = { width: { ideal: CONFIG.camera.width }, height: { ideal: CONFIG.camera.height } };
    if (q.get('cam')){
      // ?cam=<part of the label> — so the floor camera never gets picked by accident
      const tmp = await navigator.mediaDevices.getUserMedia({ video: true }); tmp.getTracks().forEach(t => t.stop());
      const cam = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'videoinput' && d.label.toLowerCase().includes(q.get('cam').toLowerCase()));
      if (cam) want.deviceId = { exact: cam.deviceId };
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: false });
    video.srcObject = stream;
    await new Promise(ok => { if (video.readyState >= 1) ok(); else video.onloadedmetadata = ok; });
    await video.play().catch(() => {});
    stream.getVideoTracks().forEach(tr => tr.addEventListener('ended', () => setTimeout(() => location.reload(), 3000)));
    return true;
  } catch (e){
    noCamera = true;
    console.warn('camera failed', e, '— test without a camera: aura.html?sim=2');
    showMsg('ONE MOMENT', 'The camera is waking up. This screen will try again by itself.');
    setTimeout(() => location.reload(), 10000);   // unplugged / not allowed yet: keep trying
    return false;
  }
}
function showMsg(title, html){ $('msg').innerHTML = `<b>${title}</b>${html}`; $('msg').classList.add('on'); }

// ───────── flow (v0.4: detect → reveal → linger; leaving after the reveal sends) ─────────
function wantedStem(p){ return override || p.birthStem || (p.reading && p.reading.stem) || null; }
function reveal(p, stem, t){
  const d = new Date(), born = !override && p.birthStem === stem, r = !born && p.reading && p.reading.stem === stem ? p.reading : null;
  const el = STEM[stem].element;
  p.locked = {
    stem, line: nextReveal(stem), time: `${fmt2(d.getHours())}:${fmt2(d.getMinutes())}`, born,
    ratio: r ? Object.fromEntries(r.ratio) : { [el]: 1 }, trace: r ? r.trace : null,
    reason: born ? 'Read from the day you were born' : r ? readingReason(r) : '',
  };
  // the figure in the world always wears their real clothes, whatever decided the spirit
  p.nameCode = p.nameCode || newNameCode(); p.locked.shirt = p.reading && p.reading.shirt ? { ...p.reading.shirt } : null;
  p.state = 'reveal'; p.revealAt = t; p.firstRevealAt = p.firstRevealAt ?? t; p.burst = 1; p.diffSince = null; p.cardDirty = true;
  p.stem = stem;
  // the click comes after the aura has bloomed, and once everyone here has been decided: two people, one click, one picture (updateClick)
  p.shotDue = null; p.shotWanted = true;
  chorus.reveal(stem);
  for (let i = 0; i < 30; i++) spawnRising(p, true);
}
// Someone who has entered the world is done here: no light, no words, even if they are still standing in the frame.
// And while the screen goes back to Come closer, nobody new is read yet.
function markGhosts(people, t){
  for (const p of people){
    p.appearedAt = p.appearedAt ?? t;
    p.ghost = !!p.sent || (t < restUntil && p.appearedAt >= restFrom);
    if (p.ghost && !p.sent) p.seenBase = p.seenFor;
  }
}
const AGAIN_SEC = 15;
function updateClick(people, t){
  const waiting = people.filter(p => p.shotWanted && p.present && !p.ghost); if (!waiting.length) return;
  if (!clickReady(people.map(p => ({ here: p.present && !p.ghost, deciding: p.state === 'detect' && !!wantedStem(p) })))) return;
  const running = people.find(p => p.shotDue != null), due = running ? running.shotDue : t + CONFIG.flow.shotSec;
  for (const p of waiting){ p.shotDue = due; p.shotWanted = false; }
}
function updateFlow(people, t, dt){
  markGhosts(people, t);
  const asking = padLine(people, t);
  for (const p of people){
    if (!p.state){ p.state = 'detect'; p.raised = false; }
    // how this person moves: what their character will do in the world (numbers only)
    p.motion = p.motion || newMotion();
    if (p.present) trackMotion(p.motion, p.kp, p.bw, vision.fh / vision.fw, p.handsUp || 0, dt);
    if (p.sim) p.motion.smile = simSmile ? 1 : 0;
    const want = wantedStem(p);
    if (p.state === 'detect'){
      if (p.present && !p.ghost && want && revealNow({ birth: !!p.birthStem, pinned: !!override, seenFor: p.seenFor - (p.seenBase || 0), hasReading: !!want, waited: pad ? (p === asking ? t - p.turnAt : 0) : undefined, smiled: p.motion.smile >= CONFIG.smileAt, voiceReady: !!(voice && voice.ready) || !!pad, busy: !!(voice && voice.busy) || !!(pad && pad.active) }, CONFIG.flow)) reveal(p, want, t);
    } else {
      if (p.state === 'reveal' && t - p.revealAt > CONFIG.flow.revealSec) p.state = 'linger';
      // a birthday always wins, at once, even after the character has gone (the world changes it too, and the photo is retaken).
      // Otherwise jacket off → a new spirit (pinned stems switch at once), but only until the character is in the world.
      if (p.birthStem && !override && (want !== p.locked.stem || !p.locked.born)) reveal(p, want, t);
      else if (!p.sent && want && want !== p.locked.stem){
        p.diffSince = p.diffSince ?? t;
        if (override || t - p.diffSince > CONFIG.flow.rereadSec) reveal(p, want, t);
      } else p.diffSince = null;
      if (!p.sent && p.present && p.shotAt != null && t - p.shotAt > CONFIG.flow.autoSendSec) sendToWorld(p);
      // hands up: aura grows, a higher bell rings (v0.4)
      const up = (p.handsUp || 0) > .5;
      if (p.state === 'linger'){ if (up && !p.raised) chorus.raise(p.locked.stem); p.raised = up; }
      else p.raised = false;   // hands already up at the reveal ring once the reveal settles
    }
    p.stem = p.locked ? p.locked.stem : null;
    const on = p.present && !p.ghost && p.state !== 'detect';
    p.intensity = lerp(p.intensity || 0, on ? 1 : 0, Math.min(1, dt / (on ? CONFIG.fadeIn : CONFIG.fadeOut) * 3));
    p.gather = lerp(p.gather || 0, p.present && !p.ghost && p.state === 'detect' ? 1 : 0, Math.min(1, dt * 3));
    p.burst = Math.max(0, (p.burst || 0) - dt / CONFIG.burstSec);
    p.handBoost = lerp(p.handBoost || 0, p.raised ? 1 : 0, Math.min(1, dt * CONFIG.boostEase));
    p.fxBoost = lerp(p.fxBoost || 0, 0, Math.min(1, dt * .6));    // relation effects make an aura bigger for a while
    p.heat = (p.heat || 0) * Math.pow(.995, dt * 60);              // 丁火鍛庚: iron glows orange, then cools
    p.boost = Math.max(p.handBoost, Math.min(.9, p.fxBoost));
  }
  updateClick(people, t);
  // Whoever has entered is let go of. The camera can lose someone for a moment and find them again: if that person stayed
  // "already entered" they would stand there with no light and no words for as long as they stayed. Found again, they are read as someone new.
  for (const p of people.filter(p => forgetNow({ sent: p.sent, present: p.present, sentFor: t - (p.sentAt ?? t) }, AGAIN_SEC))){ people.splice(people.indexOf(p), 1); leave(p); }
}
function leave(p){
  removeDom(p);
  for (const [k, L] of links) if (L.a === p || L.b === p) links.delete(k);
  // Hayeon: once the click has happened, walking away is entering. Their card and QR go with them.
  if (p.locked && !p.sent && p.shotAt != null) sendToWorld(p);
}

// ───────── the click: a picture of the visitor with their aura, for their phone only ─────────
// Not the card or the QR: only the three light layers, with a strip of paper at the bottom. Held in the server's memory
// for 15 minutes under the visitor's code (scripts/serve.py). Never saved to disk, and nothing is taken with phones off.
const shotCv = document.createElement('canvas'), SHOT_MAX = 1280;
function shutterSound(){
  const AC = chorus.AC; if (!AC || AC.state !== 'running') return;
  const when = AC.currentTime + .01, len = Math.floor(AC.sampleRate * .05), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  for (const [at, gain, f] of [[0, .32, 3200], [.075, .24, 1900]]){
    const src = AC.createBufferSource(), g = AC.createGain(), hp = AC.createBiquadFilter();
    src.buffer = buf; hp.type = 'highpass'; hp.frequency.value = f; g.gain.value = gain;
    src.connect(hp); hp.connect(g); g.connect(chorus.master); src.start(when + at);
  }
}
function flash(){
  const el = $('flash'); el.style.transition = 'none'; el.style.opacity = .85;
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'opacity .5s ease-out'; el.style.opacity = 0; }));
}
// the exhibition's record: never the date, only what it came to
function visitRecord(p, event){
  const S = STEM[p.locked.stem], c = p.reading && p.reading.shirt;
  return { event, code: p.nameCode, no: p.dayNo || null, stem: p.locked.stem, hanja: S.hanja, element: S.element, yin: S.yin, born: !!p.locked.born, name: fullName(p), persona: personaOf(p.motion || newMotion()), clothes: c ? `hsl(${Math.round(c.h)} ${Math.round(c.s)}% ${Math.round(c.l)}%)` : null };
}
function takeShots(people, t){
  const due = people.filter(p => p.shotDue != null && p.shotDue <= t && p.present && !p.ghost && p.locked);
  if (!due.length) return;
  for (const p of due){ p.shotDue = null; p.shotAt = t; p.cardDirty = true; }
  heardCaption = null;   // the click ends whatever was being said on the screen
  flash(); shutterSound();
  for (const p of due) recordVisit(visitRecord(p, 'shot'));
  for (const p of due) tellPhone(p.nameCode, { ...(p.sent ? {} : { state: 'here' }), stem: p.locked.stem, hanja: STEM[p.locked.stem].hanja, spirit: STEM[p.locked.stem].en, name: fullName(p), born: !!p.locked.born, reason: p.locked.reason });
  if (!phoneBase) return;
  const k = Math.min(1, SHOT_MAX / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), strip = Math.round(Math.max(w, h) * .07);
  shotCv.width = w; shotCv.height = h + strip;
  const g = shotCv.getContext('2d'), st = STEM[due[0].locked.stem];
  g.drawImage(cv, 0, 0, w, h);
  if (glowCtx){ g.globalCompositeOperation = 'screen'; g.drawImage($('gl'), 0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  g.fillStyle = '#f2ebdd'; g.fillRect(0, h, w, strip);
  const size = strip * .36; g.textBaseline = 'middle'; g.fillStyle = '#27211b';
  g.textAlign = 'left'; g.font = `900 ${size * 1.25}px 'Noto Serif KR', serif`; const names = due.map(p => STEM[p.locked.stem].hanja).join('  ');
  g.fillText(names, strip * .3, h + strip / 2);
  g.textAlign = 'right'; g.fillStyle = '#6c6252'; g.font = `600 ${size * .62}px Inter, sans-serif`; g.fillText('UNSEEN CHORUS', w - strip * .3, h + strip / 2);
  const codes = due.map(p => [p.nameCode, p.locked.stem]), keep = CONFIG.keepPhotos ? '&keep=1' : '';
  shotCv.toBlob(blob => { if (blob) for (const [c, stem] of codes) fetch(`/api/photo?c=${c}&stem=${encodeURIComponent(stem)}${keep}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob }).catch(() => {}); }, 'image/jpeg', .84);
}

// ───────── send to the world (v0.4 sendToWorld): the aura shrinks to a seed and flies to the projection ─────────
const seeds = [];
let joinedAt = -99, restFrom = -99, restUntil = -99;
let simSmile = false;
// the name: what the visitor typed on their phone, otherwise one made from their colours and movement
const typedNames = new Map(); let phoneBase = null;
const fullName = p => typedNames.get(p.nameCode) || autoName(p.locked.stem, personaOf(p.motion || newMotion()), { shirt: p.locked.shirt, key: p.nameCode, lang: NAME_LANG });
if (q.get('names') !== '0'){
  phoneAddress().then(base => { phoneBase = base; });
  followNames((code, name) => { typedNames.set(code, name); tellPhone(code, { name, typedName: name }); }, {
    enter: code => { const p = vision.people.find(x => x.nameCode === code && x.locked && !x.sent); if (p) sendToWorld(p); },
  });
}
function sendToWorld(p){
  p.sent = true; p.sentAt = nowSec(); p.shotDue = null; p.shotWanted = false;
  // however they entered (walking off, the phone, waiting): the words melt into Come closer, and the camera rests meanwhile
  const el = $('joined'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  const now0 = nowSec(); joinedAt = restFrom = now0; restUntil = now0 + CONFIG.flow.returnSec;
  const t = now0, together = p.connStem && t - p.connAt < CONFIG.flow.pairWithinSec;
  const rel = together ? relation(p.locked.stem, p.connStem) : null;
  const motion = motionSummary(p.motion || newMotion()), name = fullName(p), read = p.reading;
  p.dayNo = nextDayNumber(localStorage); recordVisit(visitRecord(p, 'entered'));
  const msg = channel.post(arrivalMessage({
    id: 'a' + Date.now().toString(36) + p.id, stem: p.locked.stem, ratio: p.locked.ratio, bw: p.bw,
    time: p.locked.time, pairId: together ? p.pairId : null, rel,
    name, code: p.nameCode, no: p.dayNo, motion, hair: p.hair || null,
    shirt: read && read.shirt, accent: read && (read.accentColor || read.second),
  }));
  sentCount++; chorus.send(p.locked.stem);
  console.info('arrival →', msg.tag, msg.partner ? 'with ' + msg.partner : 'alone');
  // the seed: starts at the chest, arcs to the world-side edge
  const B = p.geo ? screenBody(p) : { torso: { x: W / 2, y: H / 2 } }, right = CONFIG.worldSide === 'right';
  const seed = { x: B.torso.x, y: B.torso.y, sx: B.torso.x, sy: B.torso.y, ex: right ? W + 60 : -60, ey: H * .35, t: 0,
    c: stemCol(p.locked.stem), c2: stemCol(p.locked.stem, true), pairId: msg.partner, braid: 0, trail: [] };
  // two people who leave together fly as two intertwined seeds (PLAN §4)
  const mate = msg.partner && seeds.find(s => s.pairId === msg.partner && s.t < .6);
  if (mate){ mate.braid = 1; seed.braid = -1; seed.t = Math.max(0, mate.t - .08); }
  seeds.push(seed);
  // the aura gathers into the seed
  if (p.geo) for (let i = 0; i < 40; i++){ const bp = bodyPoint(p); spawn({ x: bp.x, y: bp.y, vx: rnd(-1, 1), vy: rnd(-1, 1), type: 'dot', size: rnd(2, 5), life: 1, decay: .02, c: Math.random() < .5 ? seed.c : seed.c2, sp: rnd(6, 10), target: () => seed }); }
}
function drawSeeds(dt){
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = seeds.length - 1; i >= 0; i--){
    const s = seeds[i]; s.t += dt / CONFIG.seedSec;
    const k = s.t * s.t;
    s.x = lerp(s.sx, s.ex, k);
    s.y = lerp(s.sy, s.ey, s.t) - Math.sin(Math.min(1, s.t) * Math.PI) * 80 * U + Math.sin(s.t * Math.PI * 3) * 22 * U * s.braid;
    s.trail.push([s.x, s.y]); if (s.trail.length > 16) s.trail.shift();
    s.trail.forEach(([x, y], j) => { const a = j / s.trail.length, R = 10 * U * a; ctx.globalAlpha = .5 * a; ctx.drawImage(glow(j % 2 ? s.c2 : s.c), x - R, y - R, R * 2, R * 2); });
    const R = 26 * U * (1 - Math.min(1, s.t) * .4); ctx.globalAlpha = 1; ctx.drawImage(glow(s.c), s.x - R, s.y - R, R * 2, R * 2);
    if (s.t >= 1.05) seeds.splice(i, 1);
  }
  ctx.restore();
}

// ───────── Version B: the way to the world ─────────
// After the click, leaving the frame sends them. The arrow appears at the click, flows, and carries their own aura.
const ARROW_PARTICLE = { 甲: 'streak', 乙: 'petal', 丙: 'streak', 丁: 'ember', 戊: 'dot', 己: 'dot', 庚: 'shard', 辛: 'spark', 壬: 'streak', 癸: 'drop' };
function arrowCharge(p){ return p.shotAt == null ? 0 : 1; }   // Hayeon: right after the click, the way is open
function drawArrow(p, B, t){
  const k = arrowCharge(p); if (k <= 0 || !p.present || p.ghost || p.shotDue != null) return;
  const A = CONFIG.arrow, dir = CONFIG.worldSide === 'right' ? 1 : -1, y = B.torso.y + B.bw * .9;
  const x0 = B.torso.x + dir * B.bw * .85, far = dir > 0 ? W - 24 * U : 24 * U, len = Math.min(Math.abs(far - x0), W * A.reach);
  if (len < 40 * U) return;
  const c = stemCol(p.locked.stem), full = k >= 1, n = A.chevrons, s = 22 * U * (1 + (full ? .12 * Math.sin(t * 4) : 0));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 5 * U;
  for (let i = 0; i < n; i++){
    const lit = clamp(k * n - i, 0, 1), travel = full ? ((t * A.speed + i / n) % 1) : (i + .5) / n, x = x0 + dir * len * travel;
    const a = full ? Math.sin(travel * Math.PI) * .62 : .1 + lit * .42;
    ctx.globalAlpha = a; ctx.strokeStyle = hslStr(c, 1, 10);
    ctx.beginPath(); ctx.moveTo(x - dir * s * .5, y - s * .8); ctx.lineTo(x + dir * s * .5, y); ctx.lineTo(x - dir * s * .5, y + s * .8); ctx.stroke();
  }
  ctx.restore();
  if (full && Math.random() < A.particleRate) spawn({ x: x0, y: y + rnd(-B.bw * .3, B.bw * .3), vx: dir * rnd(2.4, 4.2), vy: rnd(-.25, .25), type: ARROW_PARTICLE[p.locked.stem], size: rnd(2.5, 5), len: 14, life: 1, decay: .012, c: Math.random() < .6 ? c : stemCol(p.locked.stem, true), flick: rnd(TAU), tw: rnd(TAU) });
}

// ───────── connections (v0.4 links: every close pair, relation effect on the strongest) ─────────
const links = new Map();   // "a-b" → { a, b, rel, since, last, close, strength }
let shake = 0;
function updateLinks(people, t){
  const ps = people.filter(p => (p.present || p.holdUntil > t * 1000) && p.locked && p.geo && !p.ghost), seen = new Set();
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++){
    const a = ps[i], b = ps[j], A = screenBody(a), B = screenBody(b);
    const d = Math.hypot(A.torso.x - B.torso.x, A.torso.y - B.torso.y), th = (A.bw + B.bw) * CONFIG.connectFactor * .5;
    if (d >= th) continue;
    const key = a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id; seen.add(key);
    let L = links.get(key);
    if (!L){ L = { key, a, b, since: t, strength: 0, pairId: 'pair-' + Date.now().toString(36) + Math.floor(Math.random() * 999) }; links.set(key, L); chorus.connect(a.locked.stem, b.locked.stem); }
    if (L.sa !== a.locked.stem || L.sb !== b.locked.stem){ L.rel = relation(a.locked.stem, b.locked.stem); L.sa = a.locked.stem; L.sb = b.locked.stem; }
    const touch = (A.bw + B.bw) * .45;
    L.close = clamp(1 - (d - touch) / (th - touch), 0, 1); L.last = t; L.strength = lerp(L.strength, .35 + L.close * .65, .08);
    // A hug: the camera often loses one of them behind the other, which mustn't count as walking away. And it plays their picture again, now
    if (L.close > CONFIG.hug.close && a.present && b.present) a.holdUntil = b.holdUntil = t * 1000 + CONFIG.hug.holdSec * 1000;
    if (L.close > CONFIG.hug.close){ if (!L.hugged){ L.hugged = true; L.artAt = -99; } } else if (L.close < .4) L.hugged = false;
  }
  // the pair travels on together if they leave while linked (C5): each person keeps the id of
  // their closest live link only, so an old partner's id is never handed on to someone new
  const taken = new Set();
  for (const L of [...links.values()].filter(L => seen.has(L.key)).sort((x, y) => y.close - x.close)){
    for (const [p, q] of [[L.a, L.b], [L.b, L.a]]){
      if (taken.has(p)) continue; taken.add(p);
      p.pairId = L.pairId; p.connAt = t; p.connTo = q.id; p.connStem = q.locked.stem;
    }
  }
  for (const [k, L] of links){
    if (!people.includes(L.a) || !people.includes(L.b)){ links.delete(k); continue; }
    if (!seen.has(k)){ L.strength = lerp(L.strength, 0, .08); if (L.strength < .02) links.delete(k); }
  }
  return [...links.values()];
}
// PLAN §3: the highest-ranked relation wins; ties go to the closer pair
function bestLink(all){ let best = null; for (const L of all){ if (L.strength < .2) continue; if (!best || L.rel.rank < best.rel.rank || (L.rel.rank === best.rel.rank && L.close > best.close)) best = L; } return best; }

// ───────── v0.4 fx particles (base-line motes + relation effects), ported from v0.4 aura.html ─────────
const parts = [], glowCache = new Map();
const hslStr = (c, a = 1, dl = 0) => `hsla(${Math.round(c.h)},${Math.round(c.s)}%,${clamp(c.l + dl, 0, 100)}%,${a})`;
const stemCol = (stem, alt) => { const c = STEM[stem].aura[alt ? 1 : 0]; return { h: c.h, s: c.s, l: clamp(c.l, 52, 82) }; };
const colorOf = (p, alt) => stemCol(p.locked.stem, alt);
const elCol = e => { const c = ELEMENTS[e].aura[0]; return { h: c.h, s: c.s, l: clamp(c.l, 52, 80) }; };
function glow(c){
  const k = `${Math.round(c.h / 6)}_${Math.round(c.s / 10)}_${Math.round(c.l / 8)}`; let g = glowCache.get(k); if (g) return g;
  g = document.createElement('canvas'); g.width = g.height = 64; const x = g.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, hslStr(c, .95, 22)); gr.addColorStop(.22, hslStr(c, .8, 8)); gr.addColorStop(.55, hslStr(c, .25)); gr.addColorStop(1, hslStr(c, 0));
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glowCache.set(k, g); return g;
}
function field(x, y, t){ return (Math.sin(x * .0042 + t * .6) + Math.cos(y * .0051 - t * .45) + Math.sin((x + y) * .0023 + t * .3)) * 1.05; }
function spawn(o){
  if (parts.length >= CONFIG.fxBudget) parts.splice(0, 40);
  o.size = (o.size || 1) * U; if (o.len) o.len *= U; o.vx *= U; o.vy *= U; if (o.sp) o.sp *= U;
  parts.push(o);
}
const BONES = [['lsh', 'rsh'], ['lsh', 'lel'], ['lel', 'lwr'], ['rsh', 'rel'], ['rel', 'rwr'], ['lsh', 'lhip'], ['rsh', 'rhip'], ['lhip', 'rhip']];
function kpS(p, n){ const a = p.kp[n]; if (!a || a.v < .5) return null; const [x, y] = toScreen(a.x, a.y); return { x, y }; }
// a random point on the skeleton — effects follow the body, not a circle
function bodyPoint(p){
  const B = screenBody(p), bn = BONES[Math.floor(Math.random() * BONES.length)], P = kpS(p, bn[0]), Q = kpS(p, bn[1]);
  if (!P || !Q) return { x: B.torso.x + rnd(-B.bw * .5, B.bw * .5), y: B.torso.y + rnd(-B.bw * .6, B.bw * .6) };
  const t = Math.random(), off = B.bw * .22; return { x: lerp(P.x, Q.x, t) + rnd(-off, off), y: lerp(P.y, Q.y, t) + rnd(-off, off) };
}
function strandPoint(A, B, t, i, time, amp){
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 - Math.abs(A.x - B.x) * .12, off = Math.sin(time * 1.3 + i * 1.7) * amp * (i - 2.5) / 2.5;
  const u = 1 - t; return { x: u * u * A.x + 2 * u * t * mx + t * t * B.x, y: u * u * A.y + 2 * u * t * (my + off) + t * t * B.y };
}
// shared base line under every pair (PLAN §4): 4–8 noisy strands in both colours, motes travelling both ways
function drawBaseLine(L, time){
  const A = screenBody(L.a).torso, B = screenBody(L.b).torso, ca = colorOf(L.a), cb = colorOf(L.b), s = L.strength, n = 4 + Math.round(s * 4), amp = (26 + 34 * s) * U;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1.3 * U;
  const gr = ctx.createLinearGradient(A.x, A.y, B.x, B.y); gr.addColorStop(0, hslStr(ca, .5 * s, 8)); gr.addColorStop(.5, `rgba(255,255,255,${.3 * s})`); gr.addColorStop(1, hslStr(cb, .5 * s, 8)); ctx.strokeStyle = gr;
  for (let i = 0; i < n; i++){ ctx.beginPath(); for (let k = 0; k <= 24; k++){ const q = strandPoint(A, B, k / 24, i, time, amp); k ? ctx.lineTo(q.x + Math.sin(time * 3 + k * .7 + i) * 2 * U, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); }
  ctx.restore();
  if (Math.random() < .6 * s){ const i = Math.floor(rnd(n)), dir = Math.random() < .5;
    spawn({ x: A.x, y: A.y, vx: 0, vy: 0, type: 'dot', size: rnd(2, 4), life: 1, decay: .018, c: dir ? ca : cb, path: { L, i, u: dir ? 0 : 1, du: (dir ? 1 : -1) * rnd(.012, .022) } }); }
}
// CLOSER: the warm bloom between two people who come close (the scene the professor liked)
function drawEmbraceCloud(L, t){
  const A = screenBody(L.a), B = screenBody(L.b), ca = colours(L.a.stem), cb = colours(L.b.stem), k = L.close * Math.min(1, L.strength * 1.3);
  const midX = (A.torso.x + B.torso.x) / 2, midY = (A.torso.y + B.torso.y) / 2;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const R = (100 + L.close * 110) * U, g = ctx.createRadialGradient(midX, midY, 10, midX, midY, R);
  g.addColorStop(0, `rgba(255,250,240,${.42 * k})`); g.addColorStop(.35, hsla(ca.h, ca.s, ca.l, .3 * k)); g.addColorStop(.7, hsla(cb.h, cb.s, cb.l, .22 * k)); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(midX, midY, R, 0, TAU); ctx.fill(); ctx.restore();
  if (Math.random() < .35 * k){ spawnRising(L.a, true); spawnRising(L.b, true); }
  if (k > .25 && t - (L.ripple || 0) > 2.2){ L.ripple = t; ripples.push({ x: midX, y: midY, r: 30 * U, maxR: 320 * U, h: ca.h, s: ca.s, l: ca.l, life: 1 }); }
}
// v0.4 relationFx — what happens between the two (PLAN §3 table)
function relationFx(L, time){
  const r = L.rel, rate = L.strength, A = L.a, B = L.b, SA = screenBody(A), SB = screenBody(B);
  const M = { x: (SA.torso.x + SB.torso.x) / 2, y: (SA.torso.y + SB.torso.y) / 2 };
  const P = st => st === A.locked.stem ? A : B, giver = P(r.from), recv = giver === A ? B : A;
  const G = giver === A ? SA : SB, R = recv === A ? SA : SB, recvTorso = () => screenBody(recv).torso;
  switch (r.fx){
    case 'merge': {   // 合: both auras spiral in and turn into a third colour
      const rc = elCol(r.into);
      if (Math.random() < .9 * rate) for (let i = 0; i < 3; i++){ const a = rnd(TAU), rr = rnd(60, 160) * U; spawn({ x: M.x + Math.cos(a) * rr, y: M.y + Math.sin(a) * rr, vx: 0, vy: 0, type: 'dot', size: rnd(3, 7), life: 1, decay: .012, c: Math.random() < .5 ? rc : (Math.random() < .5 ? colorOf(A) : colorOf(B)), orbit: { cx: M, a, r: rr, w: .04, flat: 1 }, shrink: true }); }
      for (const o of parts) if (o.shrink && o.orbit) o.orbit.r *= .985;
      break; }
    case 'flow': case 'fuel': case 'wash': case 'gem': case 'grow': case 'rays': {   // 生 and the giving signatures
      if (Math.random() < .8 * rate){
        const bp = bodyPoint(giver); let c = colorOf(giver, Math.random() < .3), type = 'dot';
        if (r.fx === 'fuel'){ c = { h: 28, s: 95, l: 62 }; type = 'ember'; }
        if (r.fx === 'wash') type = 'drop';
        if (r.fx === 'rays'){ const a = Math.atan2(R.torso.y - G.torso.y, R.torso.x - G.torso.x) + rnd(-.25, .25); spawn({ x: G.torso.x, y: G.torso.y, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, type: 'streak', len: 30, size: 2, life: 1, decay: .02, c }); }
        else spawn({ x: bp.x, y: bp.y, vx: rnd(-1, 1), vy: rnd(-1, 1), type, size: rnd(3, 6), len: 10, life: 1, decay: .01, c, sp: rnd(3, 5), flick: rnd(TAU), target: recvTorso, onHit: () => { recv.fxBoost = Math.min(.9, (recv.fxBoost || 0) + .02); } });
      }
      recv.fxBoost = Math.min(.8, (recv.fxBoost || 0) + .004 * rate);
      if (r.fx === 'gem' && Math.random() < .5 * rate) spawn({ x: R.torso.x + rnd(-R.bw, R.bw), y: R.torso.y + R.bw * 1.4, vx: 0, vy: rnd(-1.6, -.8), type: 'spark', size: rnd(4, 9), life: 1, decay: .014, c: { h: rnd(360), s: 60, l: 86 }, tw: rnd(TAU) });
      if (r.fx === 'grow' && Math.random() < .5 * rate) spawn({ x: R.torso.x + rnd(-R.bw, R.bw), y: R.torso.y + R.bw * 1.2, vx: rnd(-.2, .2), vy: rnd(-2.4, -1.2), type: 'streak', len: 16, size: 1.6, life: 1, decay: .016, c: stemCol('甲'), curl: .3 });
      break; }
    case 'rain': {   // 癸 + 乙: rain falls, flowers open
      if (Math.random() < .9 * rate) spawn({ x: R.torso.x + rnd(-R.bw, R.bw), y: R.head.y - R.bw * 1.5, vx: 0, vy: rnd(2.6, 4), type: 'drop', len: 14, size: 1.4, life: 1, decay: .018, c: stemCol('癸') });
      if (Math.random() < .25 * rate){ const bp = bodyPoint(recv); spawn({ x: bp.x, y: bp.y, vx: 0, vy: -.3, type: 'petal', size: rnd(5, 10), life: 1, decay: .012, c: stemCol('乙', true) }); }
      break; }
    case 'sunsea': {   // 壬 + 丙: sunlight glitters on the water between them
      if (Math.random() < .8 * rate) spawn({ x: lerp(SA.torso.x, SB.torso.x, Math.random()) + rnd(-60, 60) * U, y: M.y + rnd(20, 90) * U, vx: rnd(-.5, .5), vy: 0, type: 'spark', size: rnd(4, 10), life: 1, decay: .03, c: { h: 45, s: 95, l: 75 }, tw: rnd(TAU) });
      break; }
    case 'forge': case 'carve': case 'spark': {   // 沖, the forge and the axe: sparks fly, the screen shakes
      L.tick = (L.tick || 0) + rate;
      if (L.tick > (r.fx === 'spark' ? 26 : 18)){
        L.tick = 0; shake = 6 * rate * U;
        for (let i = 0; i < 70; i++){ const a = rnd(TAU), sp = rnd(2, 8); spawn({ x: M.x, y: M.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, type: r.fx === 'carve' ? 'shard' : 'streak', len: rnd(6, 16), size: 1.5, life: 1, decay: rnd(.02, .04), c: r.fx === 'forge' ? { h: rnd(20, 45), s: 95, l: 65 } : { h: 50, s: 30, l: 92 }, drag: .95 }); }
        if (r.fx === 'spark'){ A.fxBoost = Math.min(.9, (A.fxBoost || 0) + .35); B.fxBoost = Math.min(.9, (B.fxBoost || 0) + .35); }   // and wake up brighter
      }
      if (r.fx === 'forge'){ const iron = A.locked.stem === '庚' ? A : B.locked.stem === '庚' ? B : null; if (iron) iron.heat = Math.min(1, (iron.heat || 0) + .01 * rate); }
      break; }
    case 'orbit': case 'lake': {   // 剋: a calm round dance · 戊 + 壬: the mountain rings the sea into a lake
      if (Math.random() < .7 * rate){ const a = rnd(TAU), rr = Math.hypot(SA.torso.x - SB.torso.x, SA.torso.y - SB.torso.y) * .5 + rnd(50, 110) * U;
        spawn({ x: M.x, y: M.y, vx: 0, vy: 0, type: r.fx === 'lake' ? 'streak' : 'dot', len: 14, size: rnd(2, 5), life: 1, decay: .01, c: Math.random() < .5 ? colorOf(A) : colorOf(B), orbit: { cx: { x: M.x, y: M.y + (r.fx === 'lake' ? 60 * U : 0) }, a, r: rr, w: .012, flat: r.fx === 'lake' ? .3 : .7 } }); }
      break; }
    case 'twin': {   // the same spirit twice: both grow, one aura
      A.fxBoost = Math.min(.7, (A.fxBoost || 0) + .006 * rate); B.fxBoost = Math.min(.7, (B.fxBoost || 0) + .006 * rate);
      if (Math.random() < .6 * rate) spawn({ x: M.x + rnd(-40, 40) * U, y: M.y + rnd(-40, 40) * U, vx: 0, vy: -1, type: 'dot', size: rnd(5, 12), life: 1, decay: .012, c: colorOf(A) });
      break; }
    case 'braid': break;   // drawn as interlaced strands in drawRelationOverlay
  }
}
function drawRelationOverlay(L, time){
  const r = L.rel, s = L.strength, A = screenBody(L.a).torso, B = screenBody(L.b).torso;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (r.fx === 'merge'){ const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, R = (50 + 90 * s) * U; ctx.globalAlpha = .7 * s; ctx.drawImage(glow(elCol(r.into)), M.x - R, M.y - R, R * 2, R * 2); ctx.globalAlpha = 1; }
  if (r.fx === 'braid' || r.fx === 'twin'){
    ctx.lineWidth = 2.4 * U;
    for (let k = 0; k < 2; k++){ ctx.strokeStyle = hslStr(k ? colorOf(L.b) : colorOf(L.a), .7 * s, 10); ctx.beginPath();
      for (let i = 0; i <= 40; i++){ const t = i / 40, x = lerp(A.x, B.x, t), y = lerp(A.y, B.y, t) + Math.sin(t * Math.PI * 4 + time * 3 + k * Math.PI) * 22 * U * Math.sin(t * Math.PI); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); }
  }
  ctx.restore();
}
function updParts(t){
  for (let i = parts.length - 1; i >= 0; i--){
    const o = parts[i]; o.life -= o.decay; if (o.life <= 0){ parts.splice(i, 1); continue; }
    if (o.path){ const pa = o.path; pa.u += pa.du; if (pa.u < 0 || pa.u > 1 || !links.has(pa.L.key)){ parts.splice(i, 1); continue; }
      const q = strandPoint(screenBody(pa.L.a).torso, screenBody(pa.L.b).torso, pa.u, pa.i, t, (26 + 34 * pa.L.strength) * U); o.x = q.x; o.y = q.y; continue; }
    if (o.orbit){ const ob = o.orbit, c = ob.cx; ob.a += ob.w; const fl = ob.flat || 1.3; const nx = c.x + Math.cos(ob.a) * ob.r, ny = c.y + (ob.dy || 0) + Math.sin(ob.a) * ob.r * fl; o.vx = nx - o.x; o.vy = ny - o.y; o.x = nx; o.y = ny; continue; }
    if (o.target){ const tg = o.target(), dx = tg.x - o.x, dy = tg.y - o.y, d = Math.hypot(dx, dy) || 1; o.vx = lerp(o.vx, dx / d * o.sp, .08); o.vy = lerp(o.vy, dy / d * o.sp, .08); if (d < 14 * U){ o.life = Math.min(o.life, .15); if (o.onHit){ o.onHit(); o.onHit = null; } } }
    if (o.curl){ const a = field(o.x, o.y, t) * o.curl; o.vx += Math.cos(a) * .05; }
    else if (!o.target && o.type !== 'drop' && o.type !== 'shard'){ const a = field(o.x, o.y, t); o.vx += Math.cos(a) * .035; o.vy += Math.sin(a) * .035; }
    if (o.drag){ o.vx *= o.drag; o.vy *= o.drag; }
    o.x += o.vx; o.y += o.vy;
  }
}
function drawParts(t){
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const o of parts){
    const a = Math.sin(clamp(o.life, 0, 1) * Math.PI) * .62; if (a <= .01) continue; ctx.globalAlpha = a;
    switch (o.type){
      case 'dot': case 'petal': { const s = o.size * (o.type === 'petal' ? 1.6 : 2.2); ctx.drawImage(glow(o.c), o.x - s, o.y - s, s * 2, s * 2); break; }
      case 'ember': { const s = o.size * (1.6 + Math.sin(t * 18 + o.flick) * .5); ctx.drawImage(glow(o.c), o.x - s, o.y - s, s * 2, s * 2); break; }
      case 'spark': { const s = o.size * (.6 + .4 * Math.sin(t * 6 + o.tw)); ctx.strokeStyle = hslStr(o.c, 1, 8); ctx.lineWidth = 1.1 * U; ctx.beginPath(); ctx.moveTo(o.x - s, o.y); ctx.lineTo(o.x + s, o.y); ctx.moveTo(o.x, o.y - s); ctx.lineTo(o.x, o.y + s); ctx.stroke(); ctx.drawImage(glow(o.c), o.x - s * .6, o.y - s * .6, s * 1.2, s * 1.2); break; }
      default: { const sp = Math.hypot(o.vx, o.vy) || 1, Ln = o.len || 10; ctx.strokeStyle = hslStr(o.c, 1, 6); ctx.lineWidth = o.size; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - o.vx / sp * Ln, o.y - o.vy / sp * Ln); ctx.stroke(); }
    }
  }
  ctx.restore();
}
// the picture of what these two spirits do to each other: the same illustrations as the world, large
function relationArt(L, t){
  const sa = L.a.locked.stem, sb = L.b.locked.stem, art = artFor(sa, sb);
  if (L.artId !== art.id || t - L.artAt > CONFIG.artEvery){
    L.artId = art.id; L.artAt = t;
    if (chorus.AC) chorus.note(stemMidi(art.to, 5), chorus.AC.currentTime + ART_SEC * .42, .12, TIMBRE[STEM[art.to].element], 1.2);
  }
  const k = (t - L.artAt) / ART_SEC; if (k >= 1) return; artShown = true;
  const giver = sa === art.from ? L.a : L.b, other = giver === L.a ? L.b : L.a, G = screenBody(giver), O = screenBody(other);
  const size = clamp(Math.hypot(G.torso.x - O.torso.x, G.torso.y - O.torso.y) * 1.1, 240 * U, Math.min(W * .6, 500 * U));
  // below both faces
  const faceEnd = Math.max(G.head.y + G.faceR * 1.4, O.head.y + O.faceR * 1.4);
  const x = clamp((G.torso.x + O.torso.x) / 2, size * .42, W - size * .42), y = clamp(faceEnd + size * .46, size * .5, H - size * .5);
  artCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawRelationArt(artCtx, art.id, k, x, y, size, { flip: G.torso.x > O.torso.x, theme: 'camera', t });
}
function updateRelBox(L){
  const el = $('relbox');
  const a = L ? clamp(L.strength * 1.4 - .2, 0, 1) : 0;
  el.style.opacity = a; if (!L || a <= 0) return;
  const key = L.key + L.rel.id;
  if (el.dataset.key !== key){
    el.dataset.key = key;
    el.querySelector('.kind').textContent = RELATION_LABEL[L.rel.type];
    el.querySelector('.txt').textContent = L.rel.text.en;
  }
  const A = screenBody(L.a), B = screenBody(L.b), [l, r] = A.head.x <= B.head.x ? [L.a, L.b] : [L.b, L.a];
  const pair = `${STEM[l.locked.stem].hanja}<em>·</em>${STEM[r.locked.stem].hanja}`;
  if (el.dataset.pair !== pair){ el.dataset.pair = pair; el.querySelector('.pair').innerHTML = pair; }
  // above the two heads, but never under the status bar or off the screen
  const top = Math.max(Math.min(A.head.y, B.head.y) - Math.max(A.bw, B.bw) * 1.15, el.offsetHeight + 14);
  el.style.left = clamp((A.head.x + B.head.x) / 2, el.offsetWidth / 2 + 12, W - el.offsetWidth / 2 - 12) + 'px';
  el.style.top = top + 'px';
}

// ───────── CLOSER visual layer (ported from reference/CLOSER.html §5–6) ─────────
const rising = [], ripples = [];
function spawnRising(p, big = false){
  if (CONFIG.soft){ if (big) soft.burst(p.id); return; }
  if (!p.geo || !p.stem) return;
  if (rising.length >= CONFIG.closer.maxRising) rising.shift();
  const B = screenBody(p), c = colours(p.stem), spread = B.r * (big ? 1.35 : .95) * (1 + (p.boost || 0) * .3);
  const prim = Math.random() < .6;
  rising.push({
    x: B.torso.x + (Math.random() - .5) * spread * 1.6, y: B.torso.y + (Math.random() - .3) * spread,
    vx: (Math.random() - .5) * .8 * U, vy: -(0.9 + Math.random() * (big ? 2.6 : 1.6)) * U,
    swayAmp: (.4 + Math.random() * 1.1) * U, swaySpeed: .02 + Math.random() * .03, phase: rnd(TAU),
    size: ((big ? 14 : 8) + Math.random() * 18) * U,
    hue: prim ? c.h : c.h2, sat: prim ? c.s : c.s2, lit: prim ? c.l : c.l2,
    shape: Math.floor(Math.random() * 3), rot: rnd(TAU), rotSpeed: (Math.random() - .5) * .015,
    life: 1, decay: .008 + Math.random() * .007,
  });
}
function drawWarmAura(p, B){
  const k = p.intensity, c = colours(p.stem, p.heat), r = B.r * (1 + (p.boost || 0) * .35), { x: hx, y: hy } = B.head, { x: tx, y: ty } = B.torso;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const body = ctx.createRadialGradient(tx, ty, r * .1, tx, ty, r * 1.55);
  body.addColorStop(0, hsla(c.h, c.s, c.l, .5 * k)); body.addColorStop(.5, hsla(c.h2, c.s2, c.l2, .25 * k)); body.addColorStop(1, hsla(c.h, c.s, c.l, 0));
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(tx, ty, r * 1.55, 0, TAU); ctx.fill();
  const head = ctx.createRadialGradient(hx, hy, 5, hx, hy, r * .9);
  head.addColorStop(0, hsla(c.h2, c.s2, Math.min(90, c.l2 + 8), .38 * k));   // softer than CLOSER's .55 so the face stays readable on camera
  head.addColorStop(1, hsla(c.h, c.s, c.l, 0));
  ctx.fillStyle = head; ctx.beginPath(); ctx.arc(hx, hy, r * .9, 0, TAU); ctx.fill();
  // organic harmony curves round the body
  ctx.translate(tx, ty); ctx.strokeStyle = hsla(c.h, c.s * .9, Math.min(88, c.l + 10), .45 * k); ctx.lineWidth = 1.8 * U;
  for (let layer = 0; layer < 2; layer++){
    ctx.beginPath();
    for (let i = 0; i <= 48; i++){
      const a = i / 48 * TAU, wave = Math.sin(a * 3 + p.phase * (layer ? -1.2 : 1.5)) * 14 * U, rad = r * (.72 + layer * .18) + wave;
      i ? ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
  // halo round the face
  ctx.save(); ctx.strokeStyle = hsla(c.h2, c.s2, Math.min(90, c.l2 + 8), .75 * k); ctx.lineWidth = 1.5 * U;
  ctx.beginPath(); ctx.arc(hx, hy, Math.max(B.faceR * 1.25, r * .42) + Math.sin(p.phase * 2) * 4 * U, 0, TAU); ctx.stroke(); ctx.restore();
}
function drawReadingHalo(p, B, t){
  // before the reveal: a white scanning halo (CLOSER's face ring) filling up while it reads
  const k = clamp(p.seenFor / CONFIG.flow.readSec, 0, 1), R = Math.max(B.faceR * 1.25, B.r * .42);
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${.35 + .4 * Math.sin(t * 6) ** 2})`; ctx.lineWidth = 1.5 * U;
  ctx.beginPath(); ctx.arc(B.head.x, B.head.y, R + Math.sin(t * 3) * 3 * U, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.2 * U;
  ctx.beginPath(); ctx.arc(B.head.x, B.head.y, R + 8 * U, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  ctx.restore();
}
// the ring round the face closes once a second, in time with the numbers
function drawCountRing(p, B, t){
  const left = p.shotDue - t; if (left <= 0) return; const u = left - Math.floor(left), R = Math.max(B.faceR * 1.3, B.r * .44), r = R * (1 + u * .55);
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${.35 + (1 - u) * .6})`; ctx.lineWidth = (1.5 + (1 - u) * 2.5) * U; ctx.beginPath(); ctx.arc(B.head.x, B.head.y, r, 0, TAU); ctx.stroke(); ctx.restore();
}
function drawRisingAndRipples(){
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = ripples.length - 1; i >= 0; i--){
    const rp = ripples[i]; rp.r += (rp.maxR - rp.r) * .05; rp.life -= .018;
    if (rp.life <= 0){ ripples.splice(i, 1); continue; }
    ctx.globalAlpha = rp.life * .65; ctx.strokeStyle = hsla(rp.h, rp.s, Math.min(85, rp.l + 8), 1); ctx.lineWidth = 2 * U;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, TAU); ctx.stroke();
  }
  for (let i = rising.length - 1; i >= 0; i--){
    const o = rising[i]; o.phase += o.swaySpeed; o.x += o.vx + Math.sin(o.phase) * o.swayAmp; o.y += o.vy; o.rot += o.rotSpeed; o.life -= o.decay;
    if (o.life <= 0){ rising.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = Math.sin(o.life * Math.PI) * .85; ctx.translate(o.x, o.y); ctx.rotate(o.rot);
    const col = hsla(o.hue, o.sat, o.lit, 1);
    if (o.shape === 0){ const g = ctx.createRadialGradient(0, 0, 1, 0, 0, o.size); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, col); g.addColorStop(1, hsla(o.hue, o.sat, o.lit, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, o.size, 0, TAU); ctx.fill(); }
    else if (o.shape === 1){ ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, o.size * .75, o.size * .38, 0, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = col; ctx.lineWidth = 1.8 * U; ctx.beginPath(); ctx.arc(0, 0, o.size * .65, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}

// ───────── people overlay: tags + reveal cards (DOM, above every light layer) ─────────
const dom = new Map();
function domFor(p){
  let d = dom.get(p.id); if (d) return d;
  const tag = document.createElement('div'); tag.className = 'tag';
  const card = document.createElement('div'); card.className = 'card';
  card.innerHTML = `<div class="in"><div class="big hz"></div><div class="tx"><div class="you"><i></i>You are</div><div class="name"></div><div class="walk"></div><div class="line"></div><div class="why"></div></div><div class="qr"><canvas></canvas><span class="wifi"></span></div></div>`;
  $('people').append(tag, card); d = { tag, card, tagKey: '' }; dom.set(p.id, d); return d;
}
function removeDom(p){ const d = dom.get(p.id); if (!d) return; d.tag.remove(); d.card.classList.remove('on'); setTimeout(() => d.card.remove(), 700); dom.delete(p.id); }
function fillCard(d, p){
  const L = p.locked, st = STEM[L.stem], q$ = s => d.card.querySelector(s);
  const c = st.aura[0]; q$('.big').style.color = `hsl(${c.h},${Math.min(92, c.s + 8)}%,${clamp(c.l, 70, 90)}%)`;   // the one touch of colour: the spirit's own
  q$('.big').textContent = st.hanja; q$('.name').textContent = st.en;
  q$('.line').textContent = L.line.en; q$('.why').textContent = L.reason || '';
  fillName(d, p);
}
// pale enough to read as paper to a phone, coloured enough to belong to this spirit
const qrTile = (stem, a = 1) => { const c = STEM[stem].aura[0]; return `hsla(${c.h},${Math.min(70, c.s)}%,86%,${a})`; };
// the name grows out of what the visitor does while standing here, so it can change until they leave
function fillName(d, p){
  const stem = p.locked.stem, name = fullName(p), typed = typedNames.has(p.nameCode), base = typed ? null : phoneBase;
  // a phone that has already named this spirit doesn't need the code any more
  if (d.qrFor !== (base ? base + p.nameCode + stem : '')){
    d.qrFor = base ? base + p.nameCode + stem : '';
    const box = d.card.querySelector('.qr'); box.classList.toggle('on', !!base); box.classList.remove('show');
    if (base){ drawQR(box.querySelector('canvas'), `${base}/name.html?c=${p.nameCode}`, Math.max(96, Math.min(W, H) * .12), { dark: `hsl(${STEM[stem].aura[0].h},48%,13%)`, light: null, dpr: devicePixelRatio || 1, dots: true, minCell: 3 }); box.style.setProperty('--tile', qrTile(stem)); box.style.setProperty('--tileGlow', qrTile(stem, .62)); box.querySelector('.wifi').textContent = q.get('wifi') ? `Photo and name. Wi-Fi: ${q.get('wifi')}` : 'Photo and name'; }
  }
  // it arrives after the spirit has had its moment
  if (base && p.shotAt != null && performance.now() / 1000 - p.shotAt > CONFIG.qrAfterSec) d.card.querySelector('.qr').classList.add('show');
  if (d.nameKey === stem + name) return; d.nameKey = stem + name;
  d.card.querySelector('.walk').textContent = name;
}
function updateDom(people, rel){
  const revealed = people.filter(p => p.locked && p.shotAt != null && p.shotDue == null && p.present && !p.ghost && p.geo).sort((a, b) => a.geo.cx - b.geo.cx);
  const t = nowSec(), asking = pad ? padAsking : voice && voice.ready ? turnOf(people.filter(p => p.present && p.geo && !p.sent).map(p => ({ id: p.id, x: p.geo.cx, birthAt: p.birthAt ?? null }))) : null;
  const n = Math.max(1, revealed.length), gap = 12, cw = Math.min(640 * Math.max(1, U * .9), (W - 32 - (n - 1) * gap) / n);
  const x0 = (W - (revealed.length * cw + (revealed.length - 1) * gap)) / 2;
  for (const p of people){
    if (!p.geo) continue;
    const d = domFor(p), B = screenBody(p);
    // above the head, only when there is something the big words can't say: whose turn it is
    let key = '', html = '';
    if (p.heardUntil > t){ key = 'h' + p.heardLabel; html = escapeHtml(p.heardLabel); }
    else if (!p.locked && !p.ghost && (pad || (voice && voice.ready))){
      const n = people.filter(x => x.present && x.geo && !x.ghost).length, here = asking && asking.id === p.id, speaking = voice && voice.speaking;
      if (speaking && here){ key = 'l'; html = 'LISTENING…'; } else if (n > 1){ key = here ? 'a' : 'w'; html = here ? '<i></i>Your turn' : ''; }
    }
    if (key !== d.tagKey){ d.tag.innerHTML = html; d.tagKey = key; d.tag.style.display = html ? '' : 'none'; }
    d.tagX = B.head.x; d.tagY = B.head.y - Math.max(B.faceR * 1.6, B.r * .55) - 10 * U;
    // the relation box names both spirits, so their own tags step aside while it shows
    d.tag.style.opacity = rel && (rel.a === p || rel.b === p) ? 0 : p.present ? 1 : .3;
    d.tagOn = !(rel && (rel.a === p || rel.b === p));
    // card along the bottom, one slot per revealed person, left to right
    const i = revealed.indexOf(p);
    if (i >= 0){
      if (p.cardDirty){ fillCard(d, p); p.cardDirty = false; } else fillName(d, p);
      d.card.style.setProperty('--cw', cw + 'px'); d.card.style.left = (x0 + i * (cw + gap) + cw / 2) + 'px';
      d.card.classList.add('on');
      // keep the face clear: a face low in the frame leaves room for the essentials only
      const top = H - d.card.offsetHeight - guideH - H * .03 - 8, faceEnd = Math.max(...revealed.map(q => { const b = screenBody(q); return b.head.y + b.faceR * 1.25; }));
      if (faceEnd > top - (d.compact ? 0 : -30)) d.compact = true; else if (faceEnd < top - 90) d.compact = false;
      d.card.classList.toggle('compact', !!d.compact);
    } else d.card.classList.remove('on');
  }
  updatePad(people, t);
  updateCount(people, t);
  // two heads close together: lift the right-hand tag so the tags never overlap
  const tags = people.filter(p => p.geo && dom.has(p.id)).map(p => dom.get(p.id)).sort((a, b) => a.tagX - b.tagX);
  let prev = null;
  for (const d of tags){
    const w = d.tag.offsetWidth, h = d.tag.offsetHeight;
    if (prev && d.tagOn && prev.tagOn && d.tagX - w / 2 < prev.tagX + prev.w / 2 + 6 && Math.abs(d.tagY - prev.tagY) < h + 4) d.tagY = prev.tagY - h - 6;
    d.tag.style.left = d.tagX + 'px'; d.tag.style.top = d.tagY + 'px'; d.w = w;
    if (d.tagOn) prev = d;
  }
}

// ───────── debug overlay ─────────
let labelCv = null, labelImg = null;
function hslRgb(h, s, l){ s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
function drawDebug(people){
  const { w, h, data } = vision.labels;
  if (w){
    if (!labelCv || labelCv.width !== w || labelCv.height !== h){ labelCv = document.createElement('canvas'); labelCv.width = w; labelCv.height = h; labelImg = labelCv.getContext('2d').createImageData(w, h); }
    const tint = people.map(p => { const c = p.reading ? STEM[p.reading.stem].aura[0] : { h: 0, s: 0, l: 80 }; return hslRgb(c.h, c.s, Math.max(45, c.l)); });
    const d = labelImg.data;
    for (let i = 0; i < w * h; i++){ const s = data[i]; if (s && tint[s - 1]){ const t = tint[s - 1]; d[i * 4] = t[0]; d[i * 4 + 1] = t[1]; d[i * 4 + 2] = t[2]; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; }
    labelCv.getContext('2d').putImageData(labelImg, 0, 0);
    ctx.save(); ctx.globalAlpha = CONFIG.labelAlpha; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(labelCv, view.ox, view.oy, vision.fw * view.S, vision.fh * view.S); ctx.restore();
  }
  const k = view.S;
  for (const p of people){
    if (!p.geo) continue;
    ctx.save(); ctx.globalAlpha = p.present ? 1 : .35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
    const sp = (x, y) => [view.ox + x * k, view.oy + y * k];
    ctx.beginPath(); p.geo.quad.forEach(([x, y], i) => { const [sx, sy] = sp(x, y); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath(); ctx.stroke();
    const [fx, fy] = sp(p.geo.face.x, p.geo.face.y);
    ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(fx, fy, p.geo.face.r * k, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    for (const n in p.kp){ const a = p.kp[n]; if (a.v < .5) continue; const [x, y] = toScreen(a.x, a.y); ctx.fillRect(x - 2, y - 2, 4, 4); }
    ctx.restore();
  }
}

// ───────── the big words, and the HUD (v0.4 wording, English) ─────────
let capKey = '', guideH = 120, capMode = '';
function setCaption(main, sub, mode){
  const el = $('caption'), key = `${main}|${mode}|${sub}`; if (key === capKey) return; capMode = mode;
  const sameLine = capKey.split('|').slice(0, 2).join('|') === `${main}|${mode}`; capKey = key;
  el.querySelector('.main').textContent = main; el.querySelector('.sub').textContent = sub;
  el.className = mode; if (el.classList.contains('hide')) el.classList.remove('hide');
  if (!sameLine && !mode.startsWith('idle') && main){ void el.offsetWidth; el.classList.add('fresh'); }
  guideH = mode.startsWith('idle') ? 0 : el.offsetHeight; document.documentElement.style.setProperty('--guide', guideH + 'px');
}
let fps = 60, fpsN = 0, fpsT = 0, hudT = 0;
function hud(t, people, links){
  const here = people.filter(p => p.present && !p.ghost), revealed = here.filter(p => p.locked), st = vision.stats.state;
  let status, cap = '';
  if (noCamera) status = 'NO CAMERA';
  else if (st === 'loading') status = 'WAKING UP THE CAMERA';
  else if (st === 'error') status = 'CAMERA MODEL UNAVAILABLE';
  else if (!here.length) status = 'STEP CLOSER TO SEE YOUR AURA';
  else if (here.some(p => !p.locked)) status = 'READING YOUR AURA';
  else if (links.length){ const b = bestLink(links) || links[0]; status = `CONNECTED · ${RELATION_LABEL[b.rel.type]} · ${here.length} PEOPLE`; }
  else status = `AURA REVEALED · ${here.length} ${here.length > 1 ? 'PEOPLE' : 'PERSON'}`;
  // one thing to read at a time, large. The click ends the asking: from there on the only instruction is to walk.
  const listening = !!(voice && voice.ready), asks = here.some(p => !p.locked), holding = here.filter(p => p.shotDue != null), right = CONFIG.worldSide === 'right';
  let main = '', sub = '', mode = '';
  // out of sight after the click: tracking takes up to 2.5 s to call them gone, and until it does the words stay, so the goodbye always comes before Come closer
  const going = !here.length && people.some(p => goingNow({ present: p.present, shot: p.shotAt != null, sent: p.sent }));
  if (going){ main = 'Walk this way'; sub = 'to enter the world'; mode = right ? 'walk' : 'walk left'; }
  else if (!here.length){ main = 'Come closer'; sub = 'alone or with a friend'; mode = t - joinedAt < 6 ? 'idle arrive' : capMode === 'idle arrive' ? 'idle arrive' : 'idle'; }
  else if (pad && pad.active){ main = 'Enter your birthday'; }
  else if (listening && voice.speaking && here.some(p => !p.birthAt)) main = 'Listening…';
  else if (holding.length){ main = 'Hold still'; sub = heardCaption && heardCaption.until > t && heardCaption.main ? `${heardCaption.main} ${heardCaption.sub}` : ''; }
  else if (heardCaption && heardCaption.until > t){ main = heardCaption.main; sub = heardCaption.sub; }
  else if (here.some(p => !p.locked && !p.reading && p.seenFor > CONFIG.flow.readSec + 3)){ main = 'Step back a little'; sub = 'so we can see your clothes'; }
  else if (listening && asks){ main = 'Say your birthday'; sub = 'or just smile'; }
  else if (asks && pad){ main = 'Enter your birthday'; sub = 'or stand still'; }
  else if (asks){ main = 'Stand still'; }
  else if (here.some(p => p.shotAt != null)){ main = 'Walk this way'; sub = 'to enter the world'; mode = right ? 'walk' : 'walk left'; }
  setCaption(main, sub, mode);
  $('scrim').classList.toggle('on', here.length > 0);
  $('status').textContent = status;
  $('soundNote').classList.toggle('on', chorus.state !== 'running');
  if (!debugOn || BENCH) return;   // the benchmark owns the debug panel
  const s = vision.stats;
  $('debug').textContent = [
    `AURA        fps ${fps} · work ${workMs.toFixed(1)} ms a frame`,
    `detect      ${s.detectFps} fps · ${s.detectMs.toFixed(1)} ms`,
    `model       ${s.model}${s.delegate ? ' (' + s.delegate + ')' : ''} · ${s.state}`,
    `frame       ${vision.fw}×${vision.fh} rot ${CONFIG.rotate}${CONFIG.mirror ? ' mirror' : ''}`,
    `gl          ${aura.ok ? (CONFIG.gl ? 'on' : 'hidden') : 'off · ' + aura.error}${override ? ' · pinned ' + STEM[override].hanja : ''}`,
    `audio       ${chorus.state}`,
    `world       ${Date.now() - worldAlive < 4000 ? 'connected' : 'offline'} · sent ${sentCount} · side ${CONFIG.worldSide}`,
    SOAK ? `soak        up ${((performance.now() / 1000 - soak.start) / 60).toFixed(1)} min · min fps ${soak.minFps === 999 ? '-' : soak.minFps}${performance.memory ? ' · heap ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : ''}` : '',
    `people      ${here.length} / ${people.length} · links ${links.length}${links.length ? ' · best ' + (bestLink(links)?.rel.id || '-') : ''} · fx ${parts.length}`,
    ...people.map(p => `  #${p.id} ${p.present ? '●' : '○'} ${p.state || '-'} ${p.locked ? STEM[p.locked.stem].hanja + ' ' + p.locked.time : '··'}`
      + ` read ${p.reading ? STEM[p.reading.stem].hanja : '··'} up ${(p.handsUp || 0).toFixed(1)} t ${(p.seenFor || 0).toFixed(1)}s`
      + (p.motion ? ` · ${personaOf(p.motion)} e${p.motion.energy.toFixed(2)} w${p.motion.waves} r${p.motion.raises}${p.reading && p.reading.accent ? ' accent' : ''} skin ${Math.round((p.skinShare || 0) * 100)}%` : '')),
    `light       ${vision.gains ? vision.gains.map(v => v.toFixed(2)).join(' ') : '-'}`,
    smile ? `smile       ${smile.state}` : '',
    voice ? `voice       ${voice.state}${voice.device ? ' · ' + voice.device : ''}${voice.detail ? ' · ' + voice.detail : ''} · level ${voice.level.toFixed(3)} / ${voice.gate.threshold.toFixed(3)}${voice.lastMs ? ' · ' + voice.lastMs + ' ms' : ''}` : '',
    s.error ? `error       ${s.error}` : '',
    `\nkeys: alt+1–9, alt+0 = pin 甲木…癸水 · alt+backspace = unpin · d = debug · f = fullscreen${pad ? ' · digits, backspace, esc, l = birthday keypad' : ''}`,
    CONFIG.model === 'sim' ? `sim: mouse = #1 · drag others · space = hands up · s = smile ${simSmile ? 'on' : 'off'} · +/- people` : '',
  ].filter(Boolean).join('\n');
}

// what the soft aura needs to know about each person
function softItems(people){
  const R = { x: view.ox, y: view.oy, w: vision.fw * view.S, h: vision.fh * view.S };
  const out = [];
  for (const p of people){
    if (!p.geo) continue;
    // someone standing close has shoulders wider than the room for effects, and a body below the frame: effects go by what can be seen
    const B = screenBody(p), bw = Math.min(B.bw, Math.min(W, H) * .3), hands = ['lwr', 'rwr'].map(n => kpS(p, n)).filter(h => h && h.x > 0 && h.x < W && h.y > 0 && h.y < H), base = { boost: p.boost || 0, present: !!p.present, mask: vision.labels, slot: vision.people.indexOf(p) + 1, rect: R, screen: { w: W, h: H }, body: { bw, head: B.head, torso: { x: clamp(B.torso.x, bw * .5, W - bw * .5), y: Math.min(B.torso.y, H - bw * .8) }, hands, faceR: B.faceR } };
    // everyone the camera can see shines, in a neutral light, until their own spirit takes over
    if ((p.gather || 0) > .01) out.push({ ...base, id: 'n' + p.id, stem: 'neutral', k: p.gather, boost: 0 });
    if (p.stem && p.intensity > .01) out.push({ ...base, id: p.id, stem: p.stem, k: p.intensity });
  }
  return out;
}

// ───────── frame ─────────
let lastNow = performance.now(), adminT = 0, domT = 0, workMs = 0, frameStart = 0;
// 60 fps is enough for the camera (usually 30) and the particles; a 120 Hz screen would otherwise double the heat. ?fps=0 = no cap
const FPS_CAP = q.has('bench') ? 0 : +(q.get('fps') ?? 60);
function frame(now){
  // aim for 60. If a frame's work doesn't fit, a steady 30 looks smoother than a stuttering 45
  const cap = FPS_CAP ? Math.min(FPS_CAP, workMs > 13 ? 30 : FPS_CAP) : 0;
  if (cap && now - lastNow < 1000 / cap - 2){ requestAnimationFrame(frame); return; }
  const dt = Math.min(.1, (now - lastNow) / 1000); lastNow = now, frameStart = performance.now();
  const t = now / 1000;
  const people = vision.step(now);
  fitView();
  if (smile) smile.step(now, people);
  updateFlow(people, t, dt);
  const all = updateLinks(people, t), linked = all.filter(L => L.last === t), best = bestLink(all);
  if (CONFIG.gl) aura.frame({ now, dt, people, labels: vision.labels, view, fw: vision.fw, fh: vision.fh });

  // 沖 / forge / axe: the screen shakes for a moment (camera, glow and particles together)
  const sx = shake > .1 ? rnd(-shake, shake) : 0, sy = shake > .1 ? rnd(-shake, shake) : 0; shake *= CONFIG.shakeDecay;
  cv.style.transform = $('gl').style.transform = shake > .1 ? `translate(${sx}px,${sy}px)` : '';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  vision.drawSource(ctx, view.S, view.ox, view.oy, DPR);
  ctx.fillStyle = `rgba(14,10,16,${Math.min(.2, CONFIG.overlay)})`; ctx.fillRect(0, 0, W, H);
  if (debugOn) drawDebug(people);
  if (CONFIG.soft){
    if (glowCtx){ glowCtx.setTransform(GLOW_SCALE, 0, 0, GLOW_SCALE, 0, 0); glowCtx.clearRect(0, 0, W, H); }
    soft.draw(ctx, softItems(people), dt, t, glowCtx, people.filter(p => p.present && p.geo).map(p => { const b = screenBody(p); return { x: b.head.x, y: b.head.y, r: b.faceR }; }), CONFIG.model === 'sim' ? 1 : CONFIG.glowGain);
  }
  for (const p of people){
    if (!p.geo) continue;
    p.phase = (p.phase || rnd(TAU)) + .02;
    const B = screenBody(p);
    if (p.present && !p.locked && !p.ghost) drawReadingHalo(p, B, t);
    if (p.shotDue != null && p.present && !p.ghost) drawCountRing(p, B, t);
    if (!CONFIG.soft && p.stem && p.intensity > .01){ drawWarmAura(p, B); if (p.present && Math.random() < CONFIG.closer.spawn * p.intensity) spawnRising(p); }
    if (p.locked) drawArrow(p, B, t);
  }
  for (const L of all) if (L.strength > .05){ drawEmbraceCloud(L, t); drawBaseLine(L, t); }
  if (best) relationFx(best, t);
  updParts(t);
  drawRisingAndRipples();
  for (const L of all) if (L.strength > .05) drawRelationOverlay(L, t);
  drawParts(t);
  drawSeeds(dt);
  const shownRel = best && best.strength > .25 ? best : null;
  if (artShown){ artCtx.setTransform(1, 0, 0, 1, 0, 0); artCtx.clearRect(0, 0, artCv.width, artCv.height); artShown = false; }
  // no picture over the two of them while the count runs, or in the photo
  if (shownRel && !people.some(p => p.shotDue != null)) relationArt(shownRel, t);
  takeShots(people, t);
  // words and positions need no more than the camera's own detail: measuring them forces the browser to lay out the page
  if (now - domT > 66){ domT = now; updateDom(people, shownRel); updateRelBox(shownRel); }

  // sound: everyone revealed plays; the closest pair sets the pad
  chorus.setVoices(people.filter(p => p.present && p.locked && !p.ghost).map(p => ({ id: p.id, stem: p.locked.stem, boost: 1 + (p.boost || 0) * .8, raised: p.raised })));
  chorus.setLink(best ? { a: best.a.locked.stem, b: best.b.locked.stem, strength: best.strength, into: best.rel.into || null } : null);
  chorus.tick();

  fpsN++; if (now - fpsT > 500){ fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; }
  if (now - hudT > 200){ hudT = now; hud(t, people, linked); }
  benchTick(dt, people); soakTick(t);
  workMs += (performance.now() - frameStart - workMs) * .05;
  if (now - adminT > 500){ adminT = now; adminCh.post({ type: 'cv-live', fps, detectMs: vision.stats.detectMs, gains: vision.gains, voice: voice ? { state: voice.state, device: voice.device, detail: voice.detail, level: voice.level, threshold: voice.gate.threshold, speaking: voice.speaking, ms: voice.lastMs } : null, smile: smile ? smile.state : 'off', people: people.filter(p => p.present).map(p => ({ id: p.id, stem: p.stem, read: p.reading && p.reading.stem, born: !!p.birthStem, shares: p.bins ? Array.from(p.bins, v => Math.round(v * 100)) : null, skin: Math.round((p.skinShare || 0) * 100), smile: Math.round((p.motion ? p.motion.smile : 0) * 100), seen: +(p.seenFor || 0).toFixed(1) })) }); }
  requestAnimationFrame(frame);
}

// ───────── ?bench=1 (sim): fps with 1–4 people · ?soak=1 (sim): visitors come and go on their own ─────────
const BENCH = q.has('bench') && CONFIG.model === 'sim', SOAK = q.has('soak') && CONFIG.model === 'sim';
const bench = { i: 0, t: 0, n: 0, acc: 0, det: 0, rows: [], done: false };
function benchTick(dt, people){
  if (!BENCH || bench.done) return;
  bench.t += dt; if (bench.t > 3){ bench.acc += dt; bench.n++; bench.det += vision.stats.detectMs; }
  if (bench.t > 9){
    bench.rows.push({ people: people.length, fps: Math.round(bench.n / bench.acc), detectMs: +(bench.det / bench.n).toFixed(1), screen: `${Math.round(W * DPR)}×${Math.round(H * DPR)}` });
    bench.t = bench.n = bench.acc = bench.det = 0;
    if (people.length >= 4){ bench.done = true; console.log('AURA BENCHMARK\n' + JSON.stringify(bench.rows)); } else vision.simAdd();
  }
  if (!debugOn){ debugOn = true; $('debug').classList.add('on'); }
  $('debug').textContent = ['AURA BENCHMARK', 'people  fps  detect ms  screen', ...bench.rows.map(r => `${String(r.people).padStart(6)}  ${String(r.fps).padStart(3)}  ${String(r.detectMs).padStart(9)}  ${r.screen}`), bench.done ? 'done' : `measuring ${people.length}…`].join('\n');
}
const soak = { start: performance.now() / 1000, next: [], minFps: 999 };
function soakTick(t){
  if (!SOAK) return;
  if (t - soak.start > 10) soak.minFps = Math.min(soak.minFps, fps);
  (vision.sim || []).forEach((f, i) => {
    if (soak.next[i] == null) soak.next[i] = t + 12 + Math.random() * 20;
    if (t < soak.next[i]) return;
    if (f.present){ vision.simSet(i, { present: false }); soak.next[i] = t + 4 + Math.random() * 6; }
    else { vision.simSet(i, { present: true, stem: STEM_ORDER[Math.floor(Math.random() * 10)] }); f.x = .15 + Math.random() * .7; soak.next[i] = t + 15 + Math.random() * 25; }
  });
  // wander so pairs meet and part
  (vision.sim || []).forEach((f, i) => { if (f !== vision._drag) f.x = Math.max(.08, Math.min(.92, f.x + Math.sin(t * .23 + i * 2) * .0008)); });
}

// ───────── input (operator + sim only; visitors never touch anything) ─────────
const unlock = () => chorus.start();
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
addEventListener('keydown', e => {
  if (e.key === 'd' || e.key === 'D'){ debugOn = !debugOn; $('debug').classList.toggle('on', debugOn); $('top').classList.toggle('on', debugOn); }
  // the digits belong to the visitors' keypad now, so the operator's check is on alt: alt+1 = 甲木 … alt+0 = 癸水
  const opDigit = e.altKey && /^Digit([0-9])$/.exec(e.code || '');
  if (opDigit) override = STEM_ORDER[(+opDigit[1] + 9) % 10];
  if (e.altKey && e.code === 'Backspace') override = null;
  const action = pad && padAction(e); if (action){ e.preventDefault(); padKey(action); }
  if (e.key === 'f') document.documentElement.requestFullscreen?.().catch(() => {});
  if (CONFIG.model !== 'sim') return;
  if (e.code === 'Space'){ vision.simHands(true); e.preventDefault(); }
  if (e.key === 's' || e.key === 'S') simSmile = !simSmile;
  if ((e.key === 'b' || e.key === 'B') && SIM_VOICE) voice.hear(['March 12, 1995'], null);
  if (e.key === '+' || e.key === '='){ vision.simAdd(); }
  if (e.key === '-'){ vision.simRemove(); }
});
addEventListener('keyup', e => { if (CONFIG.model === 'sim' && e.code === 'Space') vision.simHands(false); });
if (CONFIG.model === 'sim'){
  const at = (type, e) => vision.simPointer(type, ...toFrame(e.clientX, e.clientY));
  addEventListener('pointermove', e => at('move', e));
  addEventListener('pointerdown', e => at('down', e));
  addEventListener('pointerup', e => at('up', e));
  document.documentElement.addEventListener('mouseleave', () => vision.simPointer('leave'));
  document.documentElement.addEventListener('mouseenter', () => vision.simPointer('enter'));
}

// ───────── boot ─────────
resize();
chorus.start();      // runs at once under the kiosk autoplay flag; otherwise the first click resumes it
if (CONFIG.model === 'sim'){ await vision.init(null); vision.setSimSize(W, H); }
else if (await startCamera()) vision.init(video).then(() => { vision.tune(loadSettings().cv); if (vision.stats.state === 'error') setTimeout(() => location.reload(), 30000); });
if (voice && !SIM_VOICE) voice.start();
if (CONFIG.debug) window.__aura = { people: () => vision.people, voice, pad, hear: (text, sentence) => voice && voice.hear([].concat(text), sentence || null), config: CONFIG, sentToWorld: () => sentCount };
requestAnimationFrame(frame);
