// CLOSER Version NEW — the aura screen (aura.html, the default; aura.html?v=b is Version B).
// The camera and its reading are Version B's (js/vision.js: pose, person masks, clothes colour, ?sim=N); the flow, the words
// and the picture are Version NEW (design/version-new/camera-proto.html, BRIEF-2026-11-09):
//   Come closer → Hello → There is an aura asleep in you → name (keyboard) → birthday (keypad) → Stand easy → 3-2-1 → click
//   → the reveal (season veil, 年支 above, 日支 sides, 月支 ground + air, 日干 halo, 月干 / 用神 at the hands, 年干 crown, the name)
//   → card + QR → Walk this way → leaving the frame sends them into the world (channel 'enter', js/channel.js enterMessage).
// Two people: each has their own aura; when they stand close their auras connect and their meeting plays between them
// (SAJU.meet); stepping apart breaks it and leaves a fading trace; leaving while connected = arriving together (pairId).
// No birthday (nothing typed for a while): the colour of their clothes decides the spirit, as in Version B.
// Privacy: the birthday is used here only to compute the chart and is dropped at once; the world gets the pillars, not the date.
import { Vision, frameMatrix, bodyGeometry } from './vision.js';
import { readQRText, newKey, passUrl, encodeClothesPass } from './pass.js';
import { blessing, LINES as BLESS_LINES, seasonOfTerm } from './bless.js';
import { qiConfig } from './qi-config.js';
import { readQR, findQRZones } from './pass-reader.js';
import { createChannel, enterMessage } from './channel.js';
import { loadSettings } from './settings.js';
import { bindOperatorKeys, clearAndRestart, KEEP_ON_CLEAR } from './operator-keys.js';
import { STEM, STEM_ORDER, ELEMENT_ORDER, relation } from './elements.js';
import { newMotion, trackMotion, personaOf, motionSummary, autoName, nextDayNumber, readingReason } from './traits.js';
import { newNameCode, followNames, phoneAddress, tellPhone, recordVisit, cleanName } from './names.js';
import { BirthPad, padAction } from './keypad.js';
import { drawQR } from './qr.js';
import { drawQRLink, qrReady } from './qr-link.js';   // 2 Dec: links with Korean or Chinese names go past js/qr.js's 106 bytes
let qrLinkOK = false; qrReady.then(ok => { qrLinkOK = !!ok; });
import { SAJU } from './saju.js';
import { AURA_SOUND } from './aura-sound.js';
import { CameraFlow, NEW_STEPS } from './camera-flow.js';
import { questOf, fateLine } from './quest.js';
import { chemistryOf } from './chemistry.js';
import { pairScore } from './pair-score.js';
import { createFaceId } from './face-id.js';   // 9 Dec: a QR visitor's face, remembered until tonight (memory only)   // 9 Dec: the same number on the camera and in the world
import { identityOf } from './poems.js';
import { figureOf, drawBody } from './figure.js';
import { mountIdle, IDLE_HSL, createAuraIdle } from './idle-screen.js';
import { createQiField } from './qi-field.js';   // 7 Dec: the empty screen's ground (or js/aura-ink.js when it is there, see fieldSources)
import { createAuravatarFX } from './camera-avatar.js';   // 7 Dec: the Auravatar of fine dots after the photo
import { drawElementFace } from './camera-face.js';
import { CameraAura, makeLayers, voice, mono, haloText, pairLine, closeness, nextConnected, PAIR, ST, SPIRIT, ELHZ, EL, ease, lerp, lt, hsl, INK, TERM, dot, TAU, rng } from './camera-aura.js';

const q = new URLSearchParams(location.search);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const stemParam = k => STEM[q.get(k)] ? q.get(k) : null;
const CONFIG = {
  camera: { width: +(q.get('camw') || 1920), height: +(q.get('camh') || 1080) },   // (7 Dec 21:21, Mac mini: the face looked soft) the C615's full 1080p, not 720p; ?camw=1280&camh=720 for a slow PC
  rotate: (() => { let r = q.has('rotate') ? +q.get('rotate') : 0; try { if (localStorage.getItem('qi-cam-flip') === '1') r += 180; } catch (_) {} return ((r % 360) + 360) % 360; })(),   /* (Hayeon, 9 Dec 08:23) the webcam is mounted level again: 0 by default. Shift+Alt+U turns it half a turn on site (kept) */
  mirror: q.get('mirror') !== '0',
  model: q.has('sim') ? 'sim' : (q.get('model') === 'movenet' ? 'movenet' : 'mediapipe'),
  sim: clamp(+(q.get('sim') || 1), 1, 5),
  stems: stemParam('stem') ? [stemParam('stem')] : [stemParam('a'), stemParam('b')].filter(Boolean),
  worldSide: q.get('side') === 'left' ? 'left' : 'right',
  nameLang: q.get('namelang') === 'ko' ? 'ko' : 'en',
  keepPhotos: true, keepPillars: false, soundVolume: .7,
  // 2 Dec (Hayeon: "사람 얼굴 인식되고 그 얼굴로 몇 초 이상 있으면"): no QR → stand still facing the screen. A face at least `face` of the frame wide,
  // its centre within the middle `zone` of the frame, moving less than `move` (share of the frame) for `sec` seconds starts a clothes reading.
  // Tuned on site: admin.html sliders (settings.dwell) and aura.html?tune=1 (Shift+Alt+V) draws the zone, each face and its ring.
  dwell: { face: .075, zone: .6, move: .04, sec: 3 },
  // (7 Dec 21:58, Hayeon: "같은 얼굴이 몇 초 잡혀야 사진 찍히는 걸로 · 오래") no birthday: the face auras play, and the same face held in front
  // of the screen for `hold` seconds goes on to the photo. Drifting a little is fine (the anchor follows slowly); leaving the zone starts over.
  // ?hold=20 changes it; ?hold=0 = never (face auras only)
  hold: Math.max(0, q.has('hold') ? +q.get('hold') : 15),
  still: q.get('still') === '1',   // (7 Dec 21:44, Hayeon: no birthday → no reading, only the face's aura around each face) ?still=1 = standing still starts a reading again
  forgetSec: 15,            // someone who entered and is still standing here this long is read as someone new (Version B)
  pairWithinSec: 4,         // connected this recently when leaving = arriving together
  maskEvery: 50,            // ms between rebuilds of the people masks and edges
  handClear: clamp(q.has('hands') ? +q.get('hands') : 1, 0, 2),
  autoNames: q.get('names') === 'auto',
  orbAt: q.get('orb') === 'heart' ? 'heart' : 'head',   // where the orb floats: above the head (like the Sims) or ?orb=heart on the chest (13:41)
  groupOrbs: q.get('group') === 'orbs',   // groups get the full aura again (13:55); ?group=orbs = only the big orbs
  orbsBefore: q.get('fog') !== '1',
  cloud: q.get('bg') === 'orbs',   // (14:14) back to the full fill by default, rising from the ground; ?bg=orbs = only orbs around each person.   // the aura as soft orbs around each person, not a background fill cut by the (rough) person mask (14:03); ?bg=fill = before   // before the reveal only the orbs, no neutral fog around the body (Hayeon, 9 Nov 13:50); ?fog=1 brings it back   // two or more people: just big orbs above the heads, no background colour (Hayeon, 9 Nov 13:41); ?group=full = the whole aura
  glow: clamp(q.has('glow') ? +q.get('glow') : 0, 0, .6),   // the face's soft glow (뽀샤시, not too much — Hayeon, 10:20); ?glow=0 turns it off
  grade: q.get('grade') !== '0',   // a slight contrast and saturation lift over the whole screen (GPU, CSS filter); ?grade=0 turns it off   // size of the hands' clear zones (photos: V signs, hearts, a phone); ?hands=0 turns them off
  field: q.get('field') !== '0',           // 7 Dec: the field of qi on the empty idle screen (js/qi-field.js); ?field=0 turns it off
  avatarFx: q.get('avatarfx') !== '0',     // 7 Dec: after the photo the visitor becomes a figure of dots (js/camera-avatar.js); ?avatarfx=0 = the hopping Auravatar as before
  avatarMode: ['dots', 'fill'].includes(q.get('avatar')) ? q.get('avatar') : 'thermal',   // (7 Dec 21:09) the Auravatar as a heat-gradient aura in the idle screen's colours; ?avatar=dots = the fine dots
  avatarFace: q.get('avatarface') === '1', // (15:06, Hayeon: it read as a circle stuck on the face) off: the head is dots like the rest of the body; ?avatarface=1 = the element face on the head
  avatarGhost: clamp(q.has('ghost') ? +q.get('ghost') : .06, 0, 1),   // how much of the camera picture stays under the Auravatar
  feather: clamp(+(q.get('feather') || 4), 0, 12),   // px at quarter resolution (×4 on screen): how softly the aura fades into hair, hats and edges (Hayeon, 9 Nov)
};
const STAGES = { veil: [0, .14], above: [.12, .26], sides: [.24, .38], ground: [.36, .5], halo: [.48, .62], hands: [.6, .74], crown: [.7, .82], name: [.78, .95] };
const STEP_OF = { name: '01', birth: '02', reading: '02', bloom: '03', bless: '04', pose: '03', count: '03', click: '03', photo: '03', reveal: '04', meet: '04', read: '04', card: '05', walk: '05' };

const $ = id => document.getElementById(id);
const cv = $('nw'), g = cv.getContext('2d', { alpha: false });
const GRADE = 'contrast(1.07) saturate(1.14)';   // done by the compositor, so it costs nothing per frame; the saved photo gets the same filter
if (CONFIG.grade) cv.style.filter = GRADE;
const video = $('cam');
let W = 0, H = 0, u = 1, view = { S: 1, ox: 0, oy: 0 }, noCamera = false, debugOn = q.has('debug');
const R = new CameraAura();
const flow = new CameraFlow(NEW_STEPS);
const pad = new BirthPad();
let override = CONFIG.model !== 'sim' ? stemParam('stem') : null;
const nowSec = () => performance.now() / 1000;
const TODAY_TERM = (() => { try { const d = new Date(); return SAJU.chart(d.getFullYear(), d.getMonth() + 1, d.getDate()).term.i; } catch (_){ return 18; } })();

// ───────── the world link and the operator's settings ─────────
let worldAlive = 0, sentCount = 0;
const padSeen = new Set();
const channel = createChannel({ onMessage: m => {
  if (m.type === 'city-hello') worldAlive = Date.now();
  if (m.type === 'pad-key' && !padSeen.has(m.id)){ padSeen.add(m.id); if (padSeen.size > 40) padSeen.delete(padSeen.values().next().value); if (m.action) inputAction(m.action); }
} });
setInterval(() => channel.post({ type: 'join-ping' }), 1500);
function applySettings(S){
  if (S.cv && typeof vision !== 'undefined') vision.tune(S.cv);
  const F = S.flow || {}, N = S.vnew || {};
  flow.tune({ ...(F.returnSec != null ? { returnSec: F.returnSec } : {}), ...(F.autoSendSec != null ? { autoSendSec: F.autoSendSec } : {}), ...(N.camTeaserIdleSec != null ? { idleBeforeLoop: N.camTeaserIdleSec } : {}) });
  CONFIG.keepPhotos = S.keepPhotos !== false; CONFIG.keepPillars = !!N.keepPillars; if (S.dwell) Object.assign(CONFIG.dwell, S.dwell);
  if (N.soundVolume != null){ CONFIG.soundVolume = N.soundVolume; setVolume(); }
}
const adminCh = createChannel({ name: 'unseen-chorus-admin', onMessage: m => { if (m.type === 'config' && m.settings) applySettings(m.settings);
  if (m.type === 'op' && m.from !== 'camera' && typeof runOp === 'function') runOp(m.act, { remote: true }); } });   // a key pressed on the world

// ───────── sound (Tone.js, after the first key or click; the kiosk flag lets it start at once) ─────────
let soundOn = false, muted = false, lastBreathe = -99;
function setVolume(){ try { if (window.Tone) Tone.Destination.volume.value = muted ? -Infinity : 20 * Math.log10(Math.max(.001, CONFIG.soundVolume)); } catch (_){} }
function startSound(){ if (soundOn || !window.Tone) return; AURA_SOUND.start().then(() => { soundOn = Tone.context.state === 'running'; setVolume(); }).catch(() => {}); }
const snd = f => { if (soundOn && !muted && AURA_SOUND.ready) try { f(AURA_SOUND); } catch (e){ console.warn('sound', e); } };

// ───────── the camera (Version B's reading) ─────────
const vision = new Vision({ model: CONFIG.model, rotate: CONFIG.rotate, mirror: CONFIG.mirror, sim: CONFIG.sim, stems: CONFIG.stems, simLight: true,
  config: { detectCrop: q.get('crop') !== '0', poseMode: q.get('posemode') === 'video' ? 'VIDEO' : 'IMAGE', tiles: q.get('tiles') !== '0' }, poseSize: q.get('pose') === 'full' ? 'full' : 'lite',   // several people (9 Nov 13:16): the model sees a square crop; ?crop=0 the whole frame; ?pose=full the larger model
  accent: q.has('accent') ? q.get('accent') !== '0' : undefined, onLeave: p => { flow.left(p.id); } });
applySettings(loadSettings());

function resize(){ W = innerWidth; H = innerHeight; u = Math.min(W / 1080, H / 1920); cv.width = W; cv.height = H; R.resize(W, H); maskQ.width = Math.max(8, Math.round(W / 4)); maskQ.height = Math.max(8, Math.round(H / 4)); if (CONFIG.model === 'sim') vision.setSimSize(W, H); flow.tune({ frameW: W }); }
addEventListener('resize', resize);
function fitView(){ if (!vision.fw) return; const S = Math.max(W / vision.fw, H / vision.fh); view = { S, ox: (W - vision.fw * S) / 2, oy: (H - vision.fh * S) / 2 };
  vision.setVisible({ x: -view.ox / S, y: -view.oy / S, w: W / S, h: H / S }); }   // the pose model looks only at what is on screen (in square tiles)
const toScreen = (fx, fy) => [view.ox + fx * view.S, view.oy + fy * view.S];          // frame px → screen
const toFrame = (sx, sy) => [(sx - view.ox) / view.S / vision.fw, (sy - view.oy) / view.S / vision.fh];   // screen → normalized frame
const camState = { list: [], using: '', note: '' };
async function startCamera(){
  try {
    const want = { width: { ideal: CONFIG.camera.width }, height: { ideal: CONFIG.camera.height } };
    /* (Hayeon, 9 Dec 08:00: "웹캠을 다른 걸 써봤는데도 연결이 잘 안 돼 — 웹캠 사용을 반드시") the USB webcam, whichever it is: the one named in
       ?cam if it is there, else any camera that is not the Mac's own (FaceTime / built-in / iPhone / virtual). Never the Mac's own camera
       unless ?cam=any; with no webcam the page waits as an empty room and tries again every 5 s. */
    const pickCam = async () => { let list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      if (list.every(d => !d.label)){ const tmp = await navigator.mediaDevices.getUserMedia({ video: true }); tmp.getTracks().forEach(t => t.stop()); list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); }
      const w = (q.get('cam') || '').toLowerCase(), own = /facetime|built-?in|macbook|iphone|ipad|continuity|desk view|virtual|obs|snap camera|zoom/i;
      const c = (w && w !== 'any' && list.find(d => d.label.toLowerCase().includes(w))) || list.find(d => !own.test(d.label)) || (w === 'any' ? list[0] : null);
      camState.list = list.map(d => d.label || '?'); camState.using = c ? c.label : '';
      if (!c) throw new Error('no USB webcam (have: ' + camState.list.join(' · ') + ')');
      return c.deviceId; };
    want.deviceId = { exact: await pickCam() };
    const stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: false });
    video.srcObject = stream; await new Promise(ok => { if (video.readyState >= 1) ok(); else video.onloadedmetadata = ok; }); await video.play().catch(() => {});
    /* (Hayeon, 8 Dec 15:10: "a blackout once every loop") a page reload is a black screen for seconds, so it is the last resort.
       A picture that stops: play() again → after 8 s take the webcam again in place (the screen keeps drawing) → only after 40 s reload.
       The video is kept on the page (aura.html #cam), so Chrome never pauses it as an unseen muted video. Each step goes to localStorage 'qi-cam-log'. */
    const camLog = m => { try { const l = JSON.parse(localStorage.getItem('qi-cam-log') || '[]'); l.push(new Date().toTimeString().slice(0, 8) + ' ' + m); localStorage.setItem('qi-cam-log', JSON.stringify(l.slice(-30))); } catch (_) {} console.warn('camera:', m); };
    let cur = stream, regrabbing = false;
    const regrab = async why => { if (regrabbing) return; regrabbing = true; camLog('take the webcam again (' + why + ')');
      try { cur.getTracks().forEach(t => t.stop()); const s2 = await navigator.mediaDevices.getUserMedia({ video: want, audio: false }); cur = s2; video.srcObject = s2; await video.play().catch(() => {}); watchEnd(s2); if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(onF); }
      catch (e){ camLog('webcam not back yet: ' + (e && e.name)); try { want.deviceId = { exact: await pickCam() }; } catch (_) {} } regrabbing = false; };   // plugged into another port: a new id
    const watchEnd = s => s.getVideoTracks().forEach(tr => tr.addEventListener('ended', () => regrab('track ended')));
    watchEnd(stream);
    video.addEventListener('pause', () => video.play().catch(() => {}));
    /* a stopped webcam can keep currentTime moving in Chrome: count real frames where the browser can */
    let frames = 0; const onF = () => { frames++; video.requestVideoFrameCallback(onF); }; if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(onF);
    const tick = () => video.requestVideoFrameCallback ? frames : video.currentTime;
    let lastT = -1, stuck = 0; setInterval(() => { if (document.hidden) return; if (tick() === lastT){ stuck += 2;
        if (stuck === 2) video.play().catch(() => {}); if (stuck === 8 || stuck === 20) regrab('picture stopped ' + stuck + ' s'); if (stuck >= 40){ camLog('reload: picture stopped 40 s'); location.reload(); } }
      else { if (stuck >= 4) camLog('picture back after ' + stuck + ' s'); stuck = 0; } lastT = tick(); }, 2000);
    navigator.mediaDevices.addEventListener('devicechange', async () => { const lab = (cur.getVideoTracks()[0] || {}).label || '', w = (q.get('cam') || '').toLowerCase();
      const live = cur.getVideoTracks().some(t => t.readyState === 'live'); if (!live) return regrab('device change, track not live');   /* a TV's HDMI sound coming and going also fires this: only act when the camera is really gone */
      void lab; void w; });
    return true;
  } catch (e){ noCamera = true; camState.note = String(e && e.message || e); console.warn('camera failed', e, '— test without a camera: aura.html?sim=2'); return false; }   /* (8 Dec 15:50) no reload here: a reload is a black screen, and it kept the quiet screen from ever coming — see cameraLoop */
}

// ───────── the people masks and edges (from vision's label map, every few frames) ─────────
const labCv = document.createElement('canvas'), labG = labCv.getContext('2d'), maskQ = document.createElement('canvas'), maskG = maskQ.getContext('2d');
let maskAt = -1e9, maskImg = null; const edges = new Map();   // person id → [[x, y, nx, ny]] in screen px
function rebuildMasks(now){
  const L = vision.labels; if (!L || !L.w || !vision.fw) return; maskAt = now;
  if (labCv.width !== L.w || labCv.height !== L.h){ labCv.width = L.w; labCv.height = L.h; maskImg = labG.createImageData(L.w, L.h); }
  const d = maskImg.data, lab = L.data, w = L.w, h = L.h;
  for (let i = 0; i < lab.length; i++){ const o = i * 4; d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = lab[i] ? 255 : 0; }
  labG.putImageData(maskImg, 0, 0);
  /* (Hayeon, 9 Dec 22:07, a photo of the screen: the waiting aura stopped at a straight line in the top right) the segmentation took a
     dark panel of the room for a person, and the aura was cut out there along the edge of the model's view. Only what is around a
     person the pose model really follows keeps the cut: from above the head to the bottom, a body and a half to each side */
  labG.save(); labG.globalCompositeOperation = 'destination-in'; labG.fillStyle = '#fff'; labG.beginPath(); const sx = w / vision.fw, sy = h / vision.fh; let anyP = false;
  for (const p of vision.people){ if (!p.present || !p.geo) continue; const G = p.geo, bw = Math.max(G.bw, (G.face && G.face.r) ? G.face.r * 3 : 0), top = G.face ? G.face.y - G.face.r * 2.4 : G.cy - bw * 2;
    labG.rect((G.cx - bw * 1.6) * sx, top * sy, bw * 3.2 * sx, (vision.fh - top) * sy); anyP = true; }
  if (anyP) labG.fill(); else labG.clearRect(0, 0, w, h); labG.restore();
  maskG.setTransform(1, 0, 0, 1, 0, 0); maskG.clearRect(0, 0, maskQ.width, maskQ.height); maskG.imageSmoothingEnabled = true;
  const k = maskQ.width / W, x0 = view.ox * k, y0 = view.oy * k, ww = vision.fw * view.S * k, hh = vision.fh * view.S * k;
  // a soft border: a wide, blurred, slightly grown silhouette first — the aura fades into hair, hats and odd shapes instead of
  // stopping at a line — then the person's core on top, so nothing is ever drawn over a face or hair
  const fr = CONFIG.feather; if (fr > 0){ maskG.filter = `blur(${fr}px)`; for (let i = 0; i < 8; i++){ const an = i / 8 * Math.PI * 2; maskG.drawImage(labCv, x0 + Math.cos(an) * fr * .45, y0 + Math.sin(an) * fr * .45 - fr * .25, ww, hh); } }
  maskG.filter = 'blur(1.5px)'; for (const [dx, dy] of [[0, 0], [1.2, 0], [-1.2, 0], [0, -1.6]]) maskG.drawImage(labCv, x0 + dx, y0 + dy, ww, hh); maskG.filter = 'none';
  // the hands' clear zones join the mask, so nothing behind is drawn over a hand, its fingers or a phone it holds
  maskG.filter = `blur(${Math.max(2, fr)}px)`; maskG.strokeStyle = '#000'; maskG.lineCap = 'round';
  for (const p of vision.people){ if (!p.present || !p.geo || !p.geo.faceSeen || (p.byPose ?? 1) < .5 || p.bgLike) continue; const G = geomOf(p); if (!G) continue;
    for (const z of G.zones){ maskG.lineWidth = z.r * 2 * k; maskG.beginPath(); maskG.moveTo(z.x0 * k, z.y0 * k); maskG.lineTo(z.x1 * k, z.y1 * k); maskG.stroke(); } }
  maskG.filter = 'none';
  // edges, per person slot (slot = index in vision.people + 1, as vision labels them)
  edges.clear(); const cx = vision.fw / w, cy = vision.fh / h;
  vision.people.forEach((p, s) => {
    const slot = s + 1, E = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++){ const i = y * w + x; if (lab[i] !== slot) continue;
      let nx = 0, ny = 0, out = 0; for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++){ if (!ox && !oy) continue; if (lab[i + oy * w + ox] !== slot){ nx += ox; ny += oy; out++; } }
      if (out < 2 || out > 7) continue; const l = Math.hypot(nx, ny) || 1, [sx, sy] = toScreen((x + .5) * cx, (y + .5) * cy); E.push([sx, sy, nx / l, ny / l]); }
    edges.set(p.id, E);
  });
}
function insideFor(p){ const s = vision.people.indexOf(p) + 1, L = vision.labels; return (x, y) => { if (!L || !L.w || !s) return false; const [fx, fy] = toFrame(x, y), lx = Math.floor(fx * L.w), ly = Math.floor(fy * L.h); return lx >= 0 && ly >= 0 && lx < L.w && ly < L.h && L.data[ly * L.w + lx] === s; }; }

// ───────── per-visitor records (kept across frames by vision id) ─────────
const V = new Map();   // id → { id, code, name, typed, chart, stem, born, layers, motion, sent, sentAt, pairId, pairAt, no, qr }
function rec(id){ let r = V.get(id); if (!r){ r = { id, code: null, name: '', typed: null, chart: null, stem: null, born: false, layers: null, motion: newMotion(), sent: false, sentAt: null, pairId: null, pairAt: -99, no: null, qr: null, out: 1 }; V.set(id, r); } return r; }
const personOf = id => vision.people.find(p => p.id === id) || (phantom && phantom.id === id ? phantomPerson() : null);
/* the stand-in seat's body: a figure standing where the QR was, so the lights and the aura have somewhere to be (8 Dec 16:57) */
function phantomPerson(){ if (!vision.fw) return null; const ph = phantom; if (ph.person && ph.person.x === ph.x) return ph.person;
  const [fx] = toFrame(ph.x, H * .42), x = clamp(fx, .2, .8), bw = .3, y = .4, Pt = (dx, dy) => ({ x: x + dx * bw, y: y + dy * bw * vision.fw / vision.fh, v: 1 });
  const kp = { nose: Pt(0, -.78), leye: Pt(-.12, -.86), reye: Pt(.12, -.86), lear: Pt(-.25, -.8), rear: Pt(.25, -.8), lsh: Pt(-.5, 0), rsh: Pt(.5, 0),
    lel: Pt(-.64, .75), rel: Pt(.64, .75), lwr: Pt(-.68, 1.45), rwr: Pt(.68, 1.45), lhip: Pt(-.4, 1.45), rhip: Pt(.4, 1.45) };
  const geo = bodyGeometry(kp, vision.fw, vision.fh); if (!geo) return null;
  return ph.person = { id: ph.id, kp, geo, present: true, phantom: true, reading: null, firstSeen: 0, lastSeen: performance.now(), x: ph.x }; }
const typedNames = new Map(); let phoneBase = null;
// no name typed → a plain pseudonym, numbered through the day: "Anonymous 1", "Anonymous 2"… (Hayeon, 9 Nov 10:25). ?names=auto brings back
// the automatic image names (traits.js autoName). The phone can still change it.
const displayName = r => typedNames.get(r.code) || r.name || (!r.stem ? '' : CONFIG.autoNames ? autoName(r.stem, personaOf(r.motion), { shirt: shirtOf(r), key: r.code || String(r.id), lang: CONFIG.nameLang })
  : AURA_NAME[r.stem]);   // 2 Dec (QA, Hayeon: "고쳐 전부"): a nameless visitor is called by their aura, not "Anonymous 1"
const shirtOf = r => { const p = personOf(r.id); return p && p.reading && p.reading.shirt ? p.reading.shirt : r.shirt || null; };
if (q.get('names') !== '0'){
  phoneAddress().then(base => { phoneBase = base || (q.has('qrlocal') ? location.origin : null); });   // ?qrlocal: a QR to this computer itself, for testing without Wi-Fi
  followNames((code, name) => { typedNames.set(code, name); tellPhone(code, { name, typedName: name }); }, {
    enter: code => { for (const r of V.values()) if (r.code === code && !r.sent) flow.sendNow(r.id, nowSec()); },
  });
}
function geomOf(p){
  if (!p || !p.geo) return null; const G = p.geo, S = view.S, [cx, cy] = toScreen(G.cx, G.cy), bw = G.bw * S;
  const [fx, fy] = toScreen(G.face.x, G.face.y), fr = G.face.r / 1.4 * S, face = { x: fx, y: fy - fr * .12, rx: fr * 1.0, ry: fr * 1.32 };
  const crown = { x: fx, y: face.y - face.ry * .95, rx: fr * 1.18, ry: fr * .8 };
  const heart = [cx + G.ux * bw * .75, cy + G.uy * bw * .75];
  const kpS = n => { const a = p.kp[n]; if (!a || a.v < .5) return null; const [x, y] = toScreen(a.x * vision.fw, a.y * vision.fh); return [x, y]; };
  const lim = y => Math.min(y, H - 380 * u);
  // hands are for photos (Hayeon, 9 Nov 10:02: V signs, finger hearts, a phone held up for a mirror selfie). Each hand gets a clear zone — a capsule
  // from the wrist along the forearm, wide enough for the fingers and a phone — that the aura never covers; the hand's object floats beside it.
  const zones = [], ext = CONFIG.handClear;
  if (ext > 0) for (const [wn, en] of [['lwr', 'lel'], ['rwr', 'rel']]){ const w = kpS(wn); if (!w) continue; const el = kpS(en);
    let dx = 0, dy = -1; if (el){ const l = Math.hypot(w[0] - el[0], w[1] - el[1]) || 1; dx = (w[0] - el[0]) / l; dy = (w[1] - el[1]) / l; }
    const up = dy < -.2;   // forearm pointing up: a hand raised for a pose or holding a phone — a longer, wider zone
    const L = fr * (up ? 1.85 : 1.15) * ext, rr = fr * (up ? 1.2 : .95) * ext;   // about a face's worth of room around the hand (10:07: not wider; 10:19: a little more — phones were cut)
    zones.push({ x0: w[0] - dx * fr * .2, y0: w[1] - dy * fr * .2, x1: w[0] + dx * L, y1: w[1] + dy * L, r: rr, up, wx: w[0] }); }
  // the objects are held in the hands (moodboard: 月干 in one hand, 用神 in the other). A raised hand is posing or holding a phone:
  // its object fades away (h[2] = 1) and comes back when the arm comes down (10:19 — floating beside the hands they read as stray sparkles)
  let hs = [kpS('lwr'), kpS('rwr')].map((h, i) => h ? [h[0], h[1], zones.find(z => z.wx === h[0] && z.up) ? 1 : 0] : null);
  const fb = side => [cx + side * bw * .62, cy + bw * 1.5, 0];
  hs = hs.map((h, i) => h || fb(i ? 1 : -1)).sort((a, b) => a[0] - b[0]).map(h => [h[0], lim(h[1] - 40 * u), h[2]]);
  return { cx, cy, bw, face, crown, heart, hands: { L: hs[0], R: hs[1] }, zones };
}
function visitRecord(r, event){
  const S = STEM[r.stem], c = shirtOf(r);
  const o = { event, code: r.code, no: r.no || null, stem: r.stem, hanja: S.hanja, element: S.element, yin: S.yin, born: !!r.born, name: displayName(r), persona: personaOf(r.motion), clothes: c ? `hsl(${Math.round(c.h)} ${Math.round(c.s)}% ${Math.round(c.l)}%)` : null, term: r.chart ? r.chart.term.hz : null };
  o.chart = chartOut(r); o.keepPillars = !!CONFIG.keepPillars; if (r.key) o.key = r.key;   // serve.py keeps only a 12-character hash of it (rec)   // the server keeps the pillars only when keepPillars is on (docs/SETTINGS-NEW.md)
  return o;
}
const chartOut = r => r.chart ? enterMessage({ id: 'x', chart: r.chart }).chart : null;   // the same chart object the world gets: pillars, term, useful, strong, balance — never the date
// who you are, said as a sentence (Hayeon, 9 Nov 09:47: it stays on through the card, with "Your aura is on its way" added below it)
function whoLine(r){ if (!r || !r.stem) return ''; const s = r.stem, n = SPIRIT[s]; return r.chart ? `You are ${n}, ${s}${ELHZ[EL(s)]} — born in ${SAJU.TERMS_PLAIN[r.chart.term.i]}.` : `You are ${n}, ${s}${ELHZ[EL(s)]} — read from your clothes today.`; }
function reasonOf(r){ if (!r.stem) return ''; const s = r.stem; return r.chart ? `${s}${ELHZ[EL(s)]} · ${SPIRIT[s]}, born in ${SAJU.TERMS_PLAIN[r.chart.term.i]}` : `${s}${ELHZ[EL(s)]} · ${SPIRIT[s]}, read from your clothes`; }

// ───────── input: the keyboard (name) and the keypad (birthday); operator keys on alt ─────────
let nameBuf = '', padErr = 0, padErrText = '';
function inputAction(a){   // keypad actions, from this window or relayed by the world window
  const st = flow.state;
  if (st === 'choose'){ if (a.kind === 'digit' && (a.digit === 1 || a.digit === 2)) doChoose(a.digit === 2 ? 'two' : 'one'); return; }
  if (st === 'name' && a.kind === 'digit'){ flow.toBirth(); pad.clear(); }
  if (flow.state !== 'birth') return;
  flow.typed();
  if (a.kind === 'clear') return pad.clear();
  if (a.kind === 'back') return pad.back();
  if (a.kind === 'lunar') return pad.toggleLunar();
  const r = pad.press(a.digit);
  if (!r.ok){ if (r.why){ padErr = 2.6; padErrText = r.why; } return; }
  padErr = 0; snd(A => A.UI.digit(Math.max(0, pad.digits.length - 1)));
  if (r.date){
    const chart = SAJU.chart(r.date.y, r.date.m, r.date.d);   // the date itself goes no further than this line
    const e = flow.birthDone(chart); if (!e) return; const rr = rec(e.id); rr.chart = chart; rr.stem = chart.pillars.day[0]; rr.born = true; rr.name = e.name; rr.code = rr.code || newNameCode();
    rr.layers = makeLayers(chart, rr.stem, e.id * 31 + chart.term.i * 7 + 11); snd(A => A.UI.date(chart)); nameBuf = '';
  }
}
const randomChart = () => { const r = Math.random; return SAJU.chart(1955 + Math.floor(r() * 54), 1 + Math.floor(r() * 12), 1 + Math.floor(r() * 28)); };
function testBirth(){   // operator test: the person being asked gets a random birthday, as if typed on the keypad
  const chart = randomChart(), e = flow.birthDone(chart); if (!e) return false; const rr = rec(e.id); rr.chart = chart; rr.stem = chart.pillars.day[0]; rr.born = true; rr.name = e.name; rr.code = rr.code || newNameCode();
  rr.layers = makeLayers(chart, rr.stem, e.id * 31 + chart.term.i * 7 + 11); snd(A => A.UI.date(chart)); nameBuf = ''; pad.clear(); return true; }

// ───────── operator keys, Shift+Alt+… (js/operator-keys.js · docs/OPERATOR-KEYS.md). T, L and R also reach the world. ─────────
const shareOp = act => adminCh.post({ type: 'op', act, from: 'camera' });
const runOp = bindOperatorKeys({
  teaser: ({ remote }) => { if (!remote) shareOp('teaser'); const ok = flow.playLoop(); return remote ? null : ok ? 'Teaser playing (camera loop + world)' : 'World teaser playing · the camera loop waits until nobody is being read'; },
  /* (Hayeon, 9 Dec 22:26: "영점 맞추기 — 기본 배경은 인식 안 되게, 인간으로든 QR 유사로든") Shift+Option+Z with the room empty: the picture now is the
     room. It is also learned by itself whenever nobody moving is there; the key makes it certain and at once. */
  zero: () => { const cur = bgGrab(); if (!cur) return 'No camera picture yet'; bg = cur; bgN = 40; for (const p of vision.people) p.bgMovedAt = 0;
    try { localStorage.setItem('qi-bg', JSON.stringify({ w: BG_W, v: Array.from(bg, x => Math.round(x)) })); } catch (_) {} return 'Zeroed: this empty room is the background now'; },
  latest: ({ remote }) => { if (!remote) shareOp('latest'); applySettings(loadSettings()); return remote ? null : 'Settings reloaded · the world is loading its latest data'; },
  reset: ({ remote }) => { if (!remote) shareOp('reset'); flow.opReset(); V.clear(); nameBuf = ''; pad.clear(); try { localStorage.removeItem('uc-day-count'); localStorage.removeItem('uc-anon-count'); } catch (e){}
    // (9 Dec 11:57) the faces remembered so far are set aside too (kept under qi-face-mem-aside, the last set-aside only), memory starts empty
    try { const m = localStorage.getItem('qi-face-mem'); if (m){ localStorage.removeItem('qi-face-mem'); localStorage.setItem('qi-face-mem-aside', m); } } catch (e){} if (faceId) faceId.clear();
    return remote ? null : 'Restarted from 0 visitors (camera and world) · today\'s record and face memory set aside, nothing deleted'; },
  test: () => { if ((flow.state === 'name' || flow.state === 'birth') && testBirth()) return 'Test: a random birthday for the person being asked';
    const chart = randomChart(); channel.post(enterMessage({ id: 't' + Date.now().toString(36), name: null, chart, stem: chart.pillars.day[0] })); return 'Test: a random visitor sent to the world'; },
  clear: () => { clearAndRestart('aura.html' + location.search, KEEP_ON_CLEAR); return 'Clearing the cache and restarting…'; },
}, { title: 'Camera' });
addEventListener('pointerdown', startSound);
addEventListener('keydown', e => {
  startSound();
  const st = flow.state, k = e.key;
  // operator: alt+1…alt+0 pin 甲木…癸水 (used when there is no birthday) · alt+backspace unpins · alt+d debug · alt+m sound · alt+f fullscreen
  const op = e.altKey && /^Digit([0-9])$/.exec(e.code || ''); if (op){ override = STEM_ORDER[(+op[1] + 9) % 10]; e.preventDefault(); return; }
  if (e.altKey && e.code === 'Backspace'){ override = null; return; }
  if (e.altKey && e.shiftKey && e.code === 'KeyV'){ tuneOn = !tuneOn; return; }
  if (e.altKey && e.shiftKey && e.code === 'KeyU'){ try { localStorage.setItem('qi-cam-flip', localStorage.getItem('qi-cam-flip') === '1' ? '0' : '1'); localStorage.removeItem('qi-cam-rotate'); } catch (_) {} location.reload(); return; }   // the webcam upside down: half a turn, kept
  if (e.altKey && e.code === 'KeyD' || (st !== 'name' && (k === 'd' || k === 'D'))){ debugOn = !debugOn; $('debug').classList.toggle('on', debugOn); return; }
  if (e.altKey && e.code === 'KeyM' || (st !== 'name' && st !== 'birth' && (k === 'm' || k === 'M'))){ muted = !muted; setVolume(); return; }
  if (e.altKey && e.code === 'KeyF' || (st !== 'name' && k === 'f')){ document.documentElement.requestFullscreen?.().catch(() => {}); return; }
  // SPACE starts (Hayeon, 9 Nov 12:45): whoever the camera sees now is the session, numbered from the left
  if (e.code === 'Space' && (st === 'idle' || st === 'loop')){ e.preventDefault();
    if (flow.start(nowSec(), seenNow(), { choose: true })) snd(A => A.UI.noticed()); return; }
  // 20 Nov (Hayeon): choose — 1 my aura (just me, even with a friend in the frame) · 2 our chemistry; ← → and enter work too
  if (st === 'choose'){ e.preventDefault();
    if (k === '1' || e.code === 'Numpad1') return doChoose('one');
    if (k === '2' || e.code === 'Numpad2') return doChoose('two');
    if (k === 'ArrowLeft' || k === 'ArrowUp'){ chooseSel = 'one'; snd(A => A.hit('wood', 'E5', .12, Tone.now(), .1)); return; }
    if (k === 'ArrowRight' || k === 'ArrowDown'){ chooseSel = 'two'; snd(A => A.hit('wood', 'G5', .12, Tone.now(), .1)); return; }
    if (k === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') return doChoose(chooseSel);
    if (k === 'Escape'){ flow.opReset(); return; }
    return; }
  if (st === 'name'){
    flow.typed();
    if (k === 'Enter'){ const e2 = flow.current(); const nm = cleanName(nameBuf) || ''; flow.nameDone(nm); if (e2) rec(e2.id).name = nm; nameBuf = ''; pad.clear(); e.preventDefault(); return; }
    if (k === 'Backspace'){ nameBuf = nameBuf.slice(0, -1); e.preventDefault(); return; }
    const a = padAction(e); if (a && a.kind === 'digit'){ inputAction(a); e.preventDefault(); return; }
    if (k.length === 1 && /[\p{L} .'’-]/u.test(k) && nameBuf.length < flow.C.nameMax){ nameBuf += k; snd(A => A.hit('wood', 'E5', .15, Tone.now(), .12)); e.preventDefault(); }
    return;
  }
  const a = padAction(e); if (a){ if (st === 'birth'){ e.preventDefault(); inputAction(a); } return; }
  if (CONFIG.model !== 'sim') return;
  if (k === 'h' || k === 'H'){ vision.simHands(true); e.preventDefault(); }
  if (k === '+' || k === '='){ vision.simAdd(); }
  if (k === '-'){ vision.simRemove(); }
});
addEventListener('keyup', e => { if (CONFIG.model === 'sim' && (e.key === 'h' || e.key === 'H')) vision.simHands(false); });
if (CONFIG.model === 'sim'){
  const at = (type, e) => vision.simPointer(type, ...toFrame(e.clientX, e.clientY));
  addEventListener('pointermove', e => at('move', e)); addEventListener('pointerdown', e => at('down', e)); addEventListener('pointerup', e => at('up', e));
  document.documentElement.addEventListener('mouseleave', () => vision.simPointer('leave')); document.documentElement.addEventListener('mouseenter', () => vision.simPointer('enter'));
}

// ───────── flow events ─────────
const recentSeen = new Map();
// everyone seen in the last 1.5 s counts, not only this frame's — the camera can miss someone for a moment (14:03: two people, one read)
function seenNow(){ const ts = nowSec(), alive = new Set(vision.people.filter(p => !p.nwSent).map(p => p.id)); return [...recentSeen.entries()].filter(([id, v]) => ts - v.t < 1.5 && alive.has(id)).map(([id, v]) => ({ id, x: v.x })); }
let closerK = 0, chooseSel = 'one', needTwoAt = -99, chosenAt = -99;
function doChoose(mode){ chooseSel = mode; if (flow.choose(mode, nowSec(), seenNow())){ chosenAt = nowSec(); snd(A => A.UI.noticed()); } }
let cardHold = null, sessionNo = 0, meet = { pairs: [], line: null, at: -99 }, endAt = 0, lastCands = [], nobodyAt = -99, seenBodies = 0, seenFaces = 0;
let flash = 0, photoDone = false, revealSoundAt = -1, pairState = { on: false, k: 0, ev: null, a: null, b: null, at: -99, e: 0, playedAt: -99, key: '' };
// ───────── QR first (27 Nov, Hayeon: "패스에 사주를 담는 방식이 좋군!" · docs/QR-FIRST.md) ─────────
// A pass held up to the camera is read from the camera picture itself (js/pass-reader.js) and seats the person standing nearest to it:
// no space bar, no choosing, no name, no keypad. A second pass while the first is being greeted makes a pair. The space bar and the
// keypad still work as before, for a visitor without a phone and for the operator.
const QI = qiConfig();   // 2 Dec: where the visitor's page lives (the one QR points there) — js/qi-config.js
const passFx = { busy: false, at: 0, used: new Map(), pending: null, hintAt: -99, lastName: '', seenAt: -99, next: null, nextSaidAt: -99 };
// Q = readQRText(…): { pass, key, P } — P.chart for a birthday pass, P.chart null + P.stem for a clothes pass (QI0)
/* (Hayeon, 8 Dec 16:57: "얼굴 말고 QR만 인식되었을 때도 체험이 되면 — 웹캠이 흐려서 잘 못 잡거나 얼굴을 가릴 만큼 가까이 QR 드는 경우")
   a QR is enough. Who it belongs to: a face → else a body (the phone hides the face; vision may start a person without a face for a while)
   → else, after a moment, a stand-in seat where the QR was (`phantom`): the visit goes on with the card and the QR, and the seat moves
   to the real person as soon as the camera finds them. */
let phantom = null, phantomN = 0;
const bodiesNow = () => vision.people.filter(p => p.present && p.geo && !p.nwSent).map(p => { const G = geomOf(p); return { id: p.id, x: G ? G.cx : W / 2 }; });
let seatByFace = false;   // (Hayeon, 10 Dec 10:45) a seat made from face memory, not from a QR shown now
function seatPass(Q, sx, ts, text){ const P = Q.P, taken0 = new Set(flow.session.map(e => e.id)); let cands = seenNow();
  // (QA 9 Dec) the same QR shown again in one visit (held up twice, or read twice) is the same person: never a second seat
  if (flow.session.some(e => { const r = V.get ? V.get(e.id) : null; return (r && r.Q && r.Q.key && r.Q.key === Q.key) || (r && r.qtext === text); })) return true;
  if (!cands.some(c => !taken0.has(c.id))){ vision.facelessUntil = performance.now() + 8000; cands = bodiesNow(); }
  if (!cands.some(c => !taken0.has(c.id))){ const p0 = passFx.pending && passFx.pending.text === text ? passFx.pending : null;
    if (!p0 || ts - p0.ts < (CONFIG.phantomAfter ?? 1.5)){ if (!p0) passFx.pending = { Q, sx, ts, text }; passFx.hintAt = ts; return false; }
    phantom = { id: -(++phantomN), x: Math.max(W * .2, Math.min(W * .8, sx)), at: ts }; cands = [{ id: phantom.id, x: phantom.x }]; }
  const taken = new Set(flow.session.map(e => e.id)), free = cands.filter(c => !taken.has(c.id)).sort((a, b) => Math.abs(a.x - sx) - Math.abs(b.x - sx))[0]; if (!free) return false;
  const e = flow.pass(ts, free, P.chart, P.name, P.stem); if (!e) return false; const rr = rec(e.id); rr.chart = P.chart; rr.stem = P.stem; rr.born = !!P.chart; rr.name = e.name; rr.code = rr.code || newNameCode();
  rr.Q = Q; rr.qtext = text; lastSeated.set(Q.key || text, nowSec());
  rr.byPass = true; rr.byFace = seatByFace; rr.byClothes = !P.chart; rr.pass = Q.pass; rr.key = Q.key || newKey(); rr.vid = String(Date.now()); rr.showQR = false;   /* (Hayeon, 8 Dec 17:47: "이미 QR로 체험한 사람한테 왜 또 QR") they already have theirs: the end shows the photo, never a QR */   // an old pass without a key gets one here, and its QR at the end
  rr.layers = makeLayers(P.chart, rr.stem, e.id * 31 + (P.chart ? P.chart.term.i * 7 : 3) + 11); if (P.chart) snd(A => A.UI.date(P.chart)); passFx.used.set(text, ts); passFx.pending = null; passFx.lastName = e.name; passFx.seenAt = ts; nameBuf = ''; pad.clear(); return true; }
/* (Hayeon, 9 Dec 08:49–08:54: "한 번 코드 찍고 얼굴 찍었으면 얼굴 기억해서 다시 친구 데려오면 내 얼굴은 다시 인식" — told at the start, with what it
   is for) a QR visitor's face is remembered until tonight (js/face-id.js: numbers only, this page's memory, never a file, never sent).
   Seen again in front of the screen, they are seated as if they had shown their QR; a friend beside them joins as usual. ?facemem=0 = off */
const faceId = q.get('facemem') === '0' ? null : createFaceId(vision), lastSeated = new Map(), fidHits = new Map(); let fidAt = 0; window.__faceId = faceId;   // tests only
/* (QA 10 Dec) a visitor who deleted their page gets a fresh key on their phone, but this memory still held the old one: coming back
   without showing the QR, they were seated under a record the service refuses (410) and their photos went nowhere. The computer keeps
   the hashes of every key that is gone (/api/deleted); any remembered face under such a key is forgotten, so they are asked for their QR. */
async function forgetDeleted(){ if (!faceId || !crypto.subtle) return; try {
  const r = await fetch('/api/deleted', { cache: 'no-store' }); if (!r.ok) return; const gone = new Set((await r.json()).recs || []); if (!gone.size) return;
  for (const key of faceId.keys()){ const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
    if (gone.has(h)){ faceId.forget(key); console.info('[face-id] forgot a deleted record'); } } } catch (_) {} }
setTimeout(forgetDeleted, 15000); setInterval(forgetDeleted, 10 * 60 * 1000);
function faceOfPerson(p){ if (!faceId || !p || !p.geo || !p.geo.face) return null; const F = p.geo.face;
  let best = null, bd = 1e9; for (const f of faceId.facesNow()){ const d = Math.hypot(f.nose[0] - F.x, f.nose[1] - F.y); if (d < bd){ bd = d; best = f; } }
  return best && bd < Math.max(F.r * 1.8, 40) ? best : null; }
/* (Hayeon, 9 Dec 21:33: "감지는 옷 참고하더라도 기억은 꼭 얼굴 단위로 — 생년월일 인식하면 얼굴에 그 아우라 저장, 얼굴·옷 인식으로 해도 그 얼굴에 아우라 저장")
   every visitor's face keeps their aura: a QR visitor's pass, a keypad birthday's pass (the link of their photo page), or a face-only
   spirit. One face, one memory: the newest visit replaces what that face had (js/face-id.js remember). */
async function rememberFace(r){ if (!faceId || !r || !r.stem) return; const p = personOf(r.id), f = faceOfPerson(p); if (!f) return;
  const e = await faceId.embedFor(f); if (!e) return;
  if (r.byPass && r.qtext) faceId.remember(r.Q && r.Q.key || r.qtext, { text: r.qtext, stem: r.stem }, e);
  else if (r.chart && !r.byStill){ const t = qrTextOf(r); if (t) faceId.remember(r.key || t, { text: t, stem: r.stem }, e); }   // a birthday from the keypad
  else if (r.byStill){ const m = faceId.match(e); faceId.remember(m && !m.entry.text ? m.key : 'f:' + r.key, { stem: r.stem }, e); } }   // a face only: its spirit
/* (Hayeon, 9 Dec 09:06: "생년월일 안 기록하고 얼굴만으로 하는 경우에도 같은 얼굴 다시 오면 같은 아우라 — 가급적 얼굴 특징으로 아우라 판별, 기억 다 하든지")
   every face in front of the screen is looked at about once a second (one face a turn, off the page's thread): remembered → its
   spirit as before (a QR visitor is seated again); new → its spirit from the face itself: ten fixed directions in the embedding, the
   strongest picks the stem, so one face keeps one spirit. The waiting aura and a stand-still visit both use it. */
const FACE_DIRS = (() => { const r = rng(20261209), D = []; for (let k = 0; k < 10; k++){ const v = new Float32Array(512); let n = 0; for (let i = 0; i < 512; i++){ const x = r() * 2 - 1; v[i] = x; n += x * x; } n = Math.sqrt(n); for (let i = 0; i < 512; i++) v[i] /= n; D.push(v); } return D; })();
/* (Hayeon, 9 Dec 21:23: "생일 없이 체험하는 사람들은 다 비슷한 오오라 — 나무에 불손?") faces are not spread evenly around zero: what all faces
   share pulled most of them to the same two directions (QA, 40 people: 甲 and 己 took half). Each face is now read against the average
   face, which starts from those 40 people and then learns the room's own (a running mean of every new face, kept in this browser):
   the spirits spread over all ten (QA: nine of ten at once). A face remembered keeps the spirit it was given. */
const FACE_MEAN = (() => { const v = new Float32Array(512), b = atob('JJjbJSEWCFnuxQvbE9jWVupW0vwXy9IKHfzU9QbP6sER+P65+CzmljHPQwvjNA/rOTUZGghe9s2b7k3r+1lC6P7+EMUd4hYG5g7v9yjARwSfLrT/0xchISoGAEdHiRxt+y4/9wTZ8L9NLWctuuALGfcFN9zWEcxN+mnl/isKxMINrirzPfQ/DE4ZNPC2PGYj3wAH+k3s4c4p9wbh8ysPBivc/yS+Gh0Ky+T/BiTBS+QfCLcDVMPKQQvHSkH/MZDjFPoQxygfKPjV4/a2TzUD9h3A6iwfAy8L0wE3KL5X+JeTCcoCJOQSlcYETOYB/PXCNjwCD7lEGwDp/g8/784hM9A01A+z3SHhNwnX08TR3+njDiUs+68YHB8rFfksGv8XMwEc4AI4Gh3TSAP9zu1K0isoHtLA5hBI6A/eGfL7BATgMjIT58IQH40VEAT7EvPvAkDWAdna7dq0A6x/xQnFNuUT9d3iOAABEytKujAB5ykP2+nEoyTFB8gsR9v8IiQEDS+63c06C+JC+879+OMUKvr79zbbLNfpKfkPLuAuZcJUAw7FCRwg/ua8AxgfGwE2ntxbtSEWIOcct9DG0RoK2BsEGCRjCCJCJ9kQKQkDEuvpJdXGHQz+81EUEfM0FNoCtrpL7ixQ5MXD9Pw0GlLvxbzI0RhXAQPgCgYhLRoS5AI='); for (let i = 0; i < 512; i++){ const c = b.charCodeAt(i); v[i] = (c > 127 ? c - 256 : c) * 0.0002856; }
  let n = 40; try { const j = JSON.parse(localStorage.getItem('qi-face-mean') || 'null'); if (j && j.v && j.v.length === 512){ for (let i = 0; i < 512; i++) v[i] = j.v[i]; n = j.n || 40; } } catch (_) {} return { v, n }; })();
function learnFaceMean(e){ const k = 1 / Math.min(FACE_MEAN.n + 1, 400); for (let i = 0; i < 512; i++) FACE_MEAN.v[i] += (e[i] - FACE_MEAN.v[i]) * k; FACE_MEAN.n++;
  if (FACE_MEAN.n % 5 === 0) try { localStorage.setItem('qi-face-mean', JSON.stringify({ n: FACE_MEAN.n, v: Array.from(FACE_MEAN.v, x => +x.toFixed(5)) })); } catch (_) {} }
/* (Hayeon, 10 Dec 10:52: "얼굴만으로 하는 경우 나무가 나오는 비율이 너무 높아 — 컬러들이 고루 나오질 못해") the faces and clothes of a real
   room lean one way. A new spirit (never one a face already has in memory) whose element already came 3 times in the last 10 is moved
   to the element seen least lately, light or dark kept: the colours take turns while each face still keeps the one it was given. */
const recentEl = [];
function balanced(stem){ if (!stem || !STEM[stem] || q.get('balance') === '0') return stem; const el = STEM[stem].element, n = e => recentEl.filter(x => x === e).length;
  let out = stem; if (n(el) >= 3){ const least = Math.min(...ELEMENT_ORDER.map(n)), pick = ELEMENT_ORDER.filter(e => n(e) === least), e2 = pick[Math.floor(Math.random() * pick.length)];
    out = STEM_ORDER[ELEMENT_ORDER.indexOf(e2) * 2 + (STEM_ORDER.indexOf(stem) % 2)]; }
  recentEl.push(STEM[out].element); if (recentEl.length > 10) recentEl.shift(); return out; }
window.__balanced = balanced;   // tests
function stemFromFace(e){ let best = 0, bv = -9; FACE_DIRS.forEach((d, k) => { let s = 0; for (let i = 0; i < 512; i++) s += d[i] * (e[i] - FACE_MEAN.v[i]); if (s > bv){ bv = s; best = k; } }); return STEM_ORDER[best]; }
function faceRecognise(ts){ if (!faceId || ts - fidAt < .9) return; fidAt = ts; const st = flow.state;
  const open = st === 'idle' || st === 'loop' || (st === 'reading' && flow.passMode && flow.session.length < 2);
  const taken = new Set(flow.session.map(e => e.id)), ppl = vision.people.filter(p => p.present && p.geo && p.geo.faceSeen && !p.nwSent && !taken.has(p.id))
    .sort((a, b) => (a.fidAt || 0) - (b.fidAt || 0));   // the one looked at longest ago first
  for (const p of ppl){ const f = faceOfPerson(p); if (!f) continue; p.fidAt = ts;
    faceId.embedFor(f).then(e => { if (!e) return; p.fidEmb = e; const m = faceId.match(e);
      // a new face's own spirit from the mean of its first three looks (QA 9 Dec, 40 people × 10 photos: one look agrees 66%, three 79%),
      // then kept for as long as the camera follows them; a remembered face takes its spirit at once
      if (!p.fidSum){ p.fidSum = new Float32Array(512); p.fidN = 0; } if (p.fidN < 3){ for (let i = 0; i < 512; i++) p.fidSum[i] += e[i]; p.fidN++; }
      const had = p.fidStem, avg = p.fidN >= 3 ? p.fidSum.map(x => x / p.fidN) : null; p.fidStem = (m && m.entry.stem) || p.fidStem || (avg ? balanced(stemFromFace(avg)) : null); if (!had && avg && p.fidStem && !(m && m.entry.stem)) learnFaceMean(avg);
      if (!m){ fidHits.delete(p.id); return; }
      if (!m.entry.text || !open || nowSec() < (flow.restUntil || 0)) return;   // only a QR visitor is seated by their face
      if (nowSec() - (lastSeated.get(m.key) ?? -1e9) < 300) return;   // just here: not again for five minutes
      const h = (fidHits.get(p.id) || 0) + 1; fidHits.set(p.id, h); if (h < 2) return; fidHits.clear();
      let Q = null; try { Q = readQRText(m.entry.text); } catch (_) {} if (!Q || !Q.P) return;
      const G = geomOf(p); let ok = false; seatByFace = true; try { ok = G && seatPass(Q, G.cx, nowSec(), m.entry.text); } finally { seatByFace = false; } if (ok) console.info('[face-id] welcome back', m.sim.toFixed(2)); });
    break; } }   // one face a turn
// standing still (2 Dec): seat a visitor with no QR; their stem comes from the colour of their clothes, and they get their QR at the end
// (7 Dec 21:09, Hayeon: "생일 안 넣고 아우라 감지할 때 … 사람 얼굴 특징에 따라서 바뀌게 — 배경색이나 옷색이 다들 비슷해도 각각 다르게") with no birthday
// the spirit comes half from the clothes (as before) and half from the proportions of the face, read as in 觀相's five face shapes:
// a long, narrow face leans 木, a long face with a small frame 火, a broad, solid one 土, a wide, short one 金, a small, round one 水.
// Three ratios from the pose points only (ears ↔ eyes, nose drop ↔ eyes, shoulders ↔ ears) — never skin, never an image; kept in memory
// for this visit and gone after. They are scored against the visitors seen so far today, so the five stay spread in any crowd.
const FACE_POP = { m: [2.1, .55, 2.3], v: [.0625, .0225, .1225] };
function faceFeat(p){ const k = p.kp; if (!k) return; const V = n => k[n] && k[n].v >= .5 ? [k[n].x * vision.fw, k[n].y * vision.fh] : null;
  const le = V('leye'), re = V('reye'), la = V('lear'), ra = V('rear'), no = V('nose'), ls = V('lsh'), rs = V('rsh'); if (!(le && re && la && ra && no && ls && rs)) return;
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), de = D(le, re), dear = D(la, ra); if (de < 3 || dear < 3) return;
  const f = [dear / de, (no[1] - (le[1] + re[1]) / 2) / de, D(ls, rs) / dear];
  if (!p.faceF){ p.faceF = f; p.faceN = 1; return; } const a = Math.max(.05, 1 / (++p.faceN)); for (let i = 0; i < 3; i++) p.faceF[i] += (f[i] - p.faceF[i]) * a; }
/* (Hayeon, 9 Dec 21:30: "옷 색 참고하더라도 너무 뻔하지 않게 — 파란 옷은 무조건 파랗게 말고, 오히려 파란 옷은 노랗게라든지") the clothes are read for
   what they reach for, not what they are: each colour's element gives way to the element it overcomes (相剋) — blue and green (Wood)
   → yellow (Earth), red (Fire) → white (Metal), yellow (Earth) → black (Water), white (Metal) → green (Wood), black (Water) → red (Fire);
   light or dark (陰陽) stays. So the aura is rarely the colour you wear. */
const reach = stem => { const i = STEM_ORDER.indexOf(stem); return i < 0 ? stem : STEM_ORDER[((Math.floor(i / 2) + 2) % 5) * 2 + (i % 2)]; };
function faceStem(p){ const r = p.reading; if (!r) return null; if (!p.faceF || p.faceN < 8) return reach(r.stem);
  const z = p.faceF.map((x, i) => (x - FACE_POP.m[i]) / Math.sqrt(FACE_POP.v[i]));
  for (let i = 0; i < 3; i++){ const d = p.faceF[i] - FACE_POP.m[i]; FACE_POP.m[i] += d * .08; FACE_POP.v[i] = Math.max(.002, FACE_POP.v[i] + (d * d - FACE_POP.v[i]) * .08); }   // today's visitors
  const [za, zb, zc] = z, sc = [zb - za, zb - zc, za + .8 * zc, za - zb, -za - zb].map(x => Math.exp(1.2 * x)), st = sc.reduce((a, b) => a + b, 0);
  const cloth = ELEMENT_ORDER.map((_, i) => { const el = ELEMENT_ORDER[(i + 3) % 5], q = (r.ratio || []).find(x => x[0] === el); return q ? q[1] : 0; });   // the element each colour overcomes (reach)
  const mix = ELEMENT_ORDER.map((_, i) => .5 * cloth[i] + .5 * sc[i] / st); let top = 0; for (let i = 1; i < 5; i++) if (mix[i] > mix[top]) top = i;
  const yin = ELEMENT_ORDER[(top + 3) % 5] === r.element ? r.yin : zc < 0; return STEM_ORDER[top * 2 + (yin ? 1 : 0)]; }
function seatStill(p, ts){ const c = seenNow().find(x => x.id === p.id);
  // (9 Dec 21:23) with the face model working, a face's own spirit is waited for (three looks, about 3 s, at most 6 s) before the
  // clothes are used: blue and green clothes (Wood) are everywhere, and made too many visitors alike
  if (!override && !p.fidStem && faceId && faceId.ready && p.geo && p.geo.faceSeen){ p.stillWait = p.stillWait || ts; if (ts - p.stillWait < 6) return false; }
  const stem = override || p.fidStem || balanced(faceStem(p)) || null; if (!c || !stem) return false;
  const e = flow.pass(ts, c, null, '', stem, true); if (!e) return false; const rr = rec(e.id); rr.chart = null; rr.stem = stem; rr.born = false; rr.code = rr.code || newNameCode();
  rr.byStill = true; rr.byClothes = true; rr.key = newKey(); rr.vid = String(Date.now()); rr.showQR = true; rr.pass = null; rr.layers = makeLayers(null, stem, e.id * 31 + 5); nameBuf = ''; pad.clear(); return true; }
const isOpen = () => { const st = flow.state; return st === 'idle' || st === 'loop' || st === 'choose' || (st === 'reading' && flow.passMode && flow.session.length < 2); };
function scanPass(now, ts){ const st = flow.state, open = isOpen();
  if (passFx.pending){ if (ts - passFx.pending.ts > 6 || !open) passFx.pending = null; else seatPass(passFx.pending.Q, passFx.pending.sx, ts, passFx.pending.text); }
  // a QR shown while someone else is being read waits its turn (FLOW §1): it starts the next session when the screen is free again
  if (passFx.next){ if (ts - passFx.next.at > flow.C.nextHold) passFx.next = null; else if (open && ts >= flow.restUntil && seatPass(passFx.next.Q, passFx.next.sx, ts, passFx.next.text)) passFx.next = null; }
  const busyRead = !open && flow.session.length && !passFx.next;
  if ((!open && !busyRead) || passFx.busy || now - passFx.at < (open ? 220 : 600) || !vision.video || !vision.video.videoWidth) return; passFx.at = now; passFx.busy = true;
  readQR(vision.video, 720, [...handCrops(), ...(nowSec() - qrRawAt < 1 ? qrRaw : [])]).then(hits => { if (hits.length){ qrReadAt = nowSec(); qrSeenSince = 0; } for (const h of hits){ if (h.w) addQRZone(h.x, h.y, h.w * .7); const Q = readQRText(h.text); if (!Q) continue; const t2 = nowSec(); if (t2 - (passFx.used.get(h.text) ?? -1e9) < 90) continue;   // the same QR is not read twice in a row
      const v = vision.video, { m } = frameMatrix(v.videoWidth, v.videoHeight, CONFIG.rotate, CONFIG.mirror), [sx] = toScreen(m[0] * h.x + m[2] * h.y + m[4], m[1] * h.x + m[3] * h.y + m[5]);
      const claimed = claimShot(Q, sx); if (claimed && !isOpen()){ passFx.used.set(h.text, t2); continue; }   // during the goodbye: only the photo
      // (Hayeon, 9 Dec 22:33: "사진을 아직 안 찍은 사람이면?") the one holding it up is already being read without it: their photo, when it is
      // taken, goes to this QR's page too — no second seat for the same person
      if (linkToSeat(Q, sx, h.text)){ passFx.used.set(h.text, t2); continue; }
      if (isOpen()) seatPass(Q, sx, t2, h.text); else if (!flow.session.some(e => rec(e.id).pass === Q.pass)){ passFx.next = { Q, sx, at: t2, text: h.text }; passFx.nextSaidAt = t2; passFx.used.set(h.text, t2); } } }).catch(() => {}).finally(() => { passFx.busy = false; }); }
/* (Hayeon, 9 Dec 15:44: "QR 위에도 아우라가 떠서 곤란 — QR 비슷한 게 뜨면 완전히 인식하기 전에도 그 부분은 아우라 지워 줘") wherever something
   QR-like is in the picture (its square eyes, js/pass-reader.js findQRZones), and wherever a QR was just read, the plain camera picture
   is drawn back over the aura, a rounded square a little larger than the code; it stays 1.2 s after the code was last seen */
let qrZones = [], qrZoneAt = 0, qrRaw = [], qrRawAt = -9, qrSeenSince = 0, qrReadAt = -9;   // qrRaw: the last zones in the frame's pixels, for readQR
function addQRZone(fx, fy, fs, guess = false){ const v = vision.video; if (!v || !v.videoWidth) return; const { m } = frameMatrix(v.videoWidth, v.videoHeight, CONFIG.rotate, CONFIG.mirror);
  const [x, y] = toScreen(m[0] * fx + m[2] * fy + m[4], m[1] * fx + m[3] * fy + m[5]), r = fs * Math.hypot(m[0], m[1]) * view.S * 1.15, until = nowSec() + 1.2;
  /* (Hayeon, 9 Dec 22:07: "우측 상단에 자꾸 이펙트가 끊겨 보여") something in the room itself (a window grid, a poster) looked like a QR's eyes and
     the aura was cut there: a square that was only guessed (not read) counts only in front of a person — between their shoulders'
     reach and above their hips — where a phone is actually held up */
  if (guess && bgDiff(fx - fs, fy - fs, fx + fs, fy + fs) < 9) return;   // the empty room's own pattern (9 Dec 22:16)
  if (guess && !vision.people.some(p => p.present && !p.ghost && handPoints(p).some(h => Math.hypot(h.x - fx, h.y - fy) < h.r * 2.6 + fs))) return;   // only right at a hand (9 Dec 23:03)
  const near = qrZones.find(z => Math.hypot(z.x - x, z.y - y) < Math.max(z.r, r)); if (near){ near.x += (x - near.x) * .5; near.y += (y - near.y) * .5; near.r += (r - near.r) * .5; near.until = until; } else qrZones.push({ x, y, r: guess ? Math.min(r, 150 * u) : r, until, k: 0, guess }); if (near && !guess) near.guess = false; if (near && near.guess) near.r = Math.min(near.r, 150 * u); return true; }
function scanQRZones(){ const now = performance.now(); if (now - qrZoneAt < 250 || !vision.video || !vision.video.videoWidth || q.get('qrclear') === '0') return; qrZoneAt = now;
  try { const zs = findQRZones(vision.video).filter(z => addQRZone(z.x, z.y, z.s, true)); if (zs.length){ qrRaw = zs.sort((a, b) => b.s - a.s); qrRawAt = nowSec(); if (!qrSeenSince) qrSeenSince = qrRawAt; } else if (nowSec() - qrRawAt > 1.5) qrSeenSince = 0; } catch (_) {} }   // only squares in front of a person count (9 Dec 22:20)
function clearQRZones(){ scanQRZones(); const t = nowSec(); qrZones = qrZones.filter(z => z.until > t - .5); if (!qrZones.length) return;
  for (const z of qrZones) z.k = z.until > t ? 1 : clamp(1 - (t - z.until) / .5);   // by the clock, not by frames
  /* (Hayeon, 10 Dec 10:51: "아우라 감지되고 나서 셀카 찍으려고 폰 꺼내면 그 주위 효과가 너무 넓게 지워져") a square only guessed (not read)
     clears the aura only while a QR is still asked for (the waiting screen and the reading), and never wider than a phone; a QR
     actually read still clears where it is */
  const asking = ['idle', 'loop', 'reading'].includes(flow.state);
  for (const z of qrZones){ if (z.k <= 0 || (z.guess && !asking)) continue; g.save(); g.globalAlpha = z.k; g.beginPath(); g.roundRect(z.x - z.r, z.y - z.r, 2 * z.r, 2 * z.r, z.r * .25); g.clip(); vision.drawSource(g, view.S, view.ox, view.oy, 1); g.restore(); } }
/* (Hayeon, 9 Dec 21:30: "QR 비슷한 게 나오면 화면 밝기를 높이고 더 가까이 보여 주세요 — 자막 + 아이콘") a QR-like square seen for 1.5 s and still
   not read: a small sun (brightness) and an arrow towards the camera above the code, and one line under it */
/* a blurred QR shows no eyes to find: a hand held up in front of the body (forearm pointing up, the way a phone is shown) for 2 s on
   the waiting screen, with nobody read yet, gets the same hint above that hand */
let handUp = { id: null, since: 0 }, qrHintOn = false;
function raisedHand(t){ if (flow.session.length) return null; let best = null;
  for (const p of vision.people){ if (!p.present || !p.geo || !p.geo.faceSeen || (p.byPose ?? 1) < .5 || p.bgLike) continue; const G = geomOf(p); if (!G) continue; const z = G.zones.find(z => z.up && z.y1 < G.face.y + G.face.ry * 1.6); if (z && (!best || z.y1 < best.y)) best = { id: p.id, x: z.x1, y: z.y1, r: G.face.rx * 1.1 }; }
  if (!best){ handUp = { id: null, since: 0 }; return null; } if (handUp.id !== best.id) handUp = { id: best.id, since: t }; return t - handUp.since > 2 ? best : null; }
function drawClaim(){ const k = clamp(1 - (nowSec() - claimSaid - 3) / .8); if (k <= 0) return; voice(g, claimMsg, W / 2, Y(1215), 46 * u, k, 'center'); }
function drawQRHint(){ drawClaim(); const t = nowSec(), st = flow.state; if (!(st === 'idle' || st === 'loop' || st === 'reading') || t - qrReadAt < 3) return;
  let z = null, k = 0;
  if (qrSeenSince && t - qrSeenSince >= 1.5 && qrZones.length){ z = qrZones.reduce((a, b) => (b.until > a.until || (b.until === a.until && b.r > a.r)) ? b : a); k = clamp((t - qrSeenSince - 1.5) / .5) * z.k; }
  else if (st !== 'reading'){ const h = raisedHand(t); if (h){ z = h; k = clamp((t - handUp.since - 2) / .5); } }
  qrHintOn = !!z && k > .02; if (!qrHintOn) return;
  const cx = W / 2, top = Y(1215), br = .85 + .15 * Math.sin(t * 5), R = 22 * u;   // (9 Dec 22:20) one fixed place, above the big lines: it had flown to the top corner
  g.save(); g.globalAlpha = k; g.shadowColor = 'rgba(255,252,246,.95)'; g.shadowBlur = 14 * u; g.strokeStyle = INK; g.fillStyle = '#ffd34d'; g.lineWidth = 3.5 * u; g.lineCap = 'round';
  const sx = cx - 46 * u, sy = top - 30 * u; g.beginPath(); g.arc(sx, sy, R * .55 * br, 0, TAU); g.fill(); g.stroke();
  for (let i = 0; i < 8; i++){ const a = i / 8 * TAU; g.beginPath(); g.moveTo(sx + Math.cos(a) * R * .85, sy + Math.sin(a) * R * .85); g.lineTo(sx + Math.cos(a) * R * 1.25 * br, sy + Math.sin(a) * R * 1.25 * br); g.stroke(); }
  const ax = cx + 36 * u, ay = sy + Math.sin(t * 4) * 5 * u; g.beginPath(); g.moveTo(ax, ay + 22 * u); g.lineTo(ax, ay - 20 * u); g.moveTo(ax - 13 * u, ay - 7 * u); g.lineTo(ax, ay - 20 * u); g.lineTo(ax + 13 * u, ay - 7 * u); g.stroke(); g.restore();
  voice(g, 'Brighter screen · a little closer', cx, top + 14 * u, 40 * u, k, 'center'); }
/* (Hayeon, 9 Dec 22:07) a face appears on the waiting screen after nobody for a while: a little rising run of bells (도로롱) and the
   voice says what to do. Once per arrival: not again for 25 s, nor while anyone is still there */
let greetAt = -99, nobodySince = 0;
/* (Hayeon, 9 Dec 22:16: "저 배경이 기본이라서 저 배경은 사람이나 QR인 줄로 잘못 알지 않았으면") the empty room is learned: while nobody real is in
   front of the camera, a small grey copy of the picture is kept (and slowly follows the light; saved in this browser). Something the
   models call a person, or a QR-like square, that looks just like that empty room in its place is the room itself, and is ignored. */
const BG_W = 128, bgCv = document.createElement('canvas'), bgG = bgCv.getContext('2d', { willReadFrequently: true }); let bg = null, bgN = 0, bgAt = 0, bgCur = null;
try { const j = JSON.parse(localStorage.getItem('qi-bg') || 'null'); if (j && j.w === BG_W){ bg = new Float32Array(j.v); bgN = 30; } } catch (_) {}
function bgGrab(){ const v = vision.video; if (!v || !v.videoWidth) return null; const h = Math.round(BG_W * v.videoHeight / v.videoWidth); if (bgCv.width !== BG_W || bgCv.height !== h){ bgCv.width = BG_W; bgCv.height = h; }
  bgG.drawImage(v, 0, 0, BG_W, h); const d = bgG.getImageData(0, 0, BG_W, h).data, out = new Float32Array(BG_W * h); for (let i = 0, p = 0; i < out.length; i++, p += 4) out[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8; return out; }
function bgDiff(fx0, fy0, fx1, fy1){ if (!bg || bgN < 20 || !bgCur || bg.length !== bgCur.length) return 99; const v = vision.video, k = BG_W / v.videoWidth, h = bgCur.length / BG_W;
  const x0 = Math.max(0, Math.floor(fx0 * k)), x1 = Math.min(BG_W - 1, Math.ceil(fx1 * k)), y0 = Math.max(0, Math.floor(fy0 * k)), y1 = Math.min(h - 1, Math.ceil(fy1 * k)); let s = 0, n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++){ const i = y * BG_W + x; s += Math.abs(bgCur[i] - bg[i]); n++; } return n ? s / n : 99; }
function bgFilter(people, now){ if (now - bgAt < 400) { for (const p of people) if (p.bgLike || p.ghost) p.present = false; return; } try { localStorage.removeItem('qi-bg-old'); } catch (_) {} bgAt = now; bgCur = bgGrab(); if (!bgCur) return;
  const v = vision.video, k = BG_W / v.videoWidth, h = bgCur.length / BG_W, keep = [];   // keep: boxes not learned (people who move, people being read)
  for (const p of people){ if (!p.present || !p.geo) continue; const G = p.geo, r = Math.max(G.bw, G.face ? G.face.r * 2.5 : 0), top = G.face ? G.face.y - G.face.r : G.cy - r;
    const c = [G.cx, G.cy]; if (!p.bgPrev || Math.hypot(c[0] - p.bgPrev[0], c[1] - p.bgPrev[1]) > v.videoWidth * .006){ if (p.bgPrev) p.movedEver = true; p.bgMovedAt = now; } p.bgPrev = c;
    const inVisit = flow.session.some(e => e.id === p.id), d = bgDiff(G.cx - r, top, G.cx + r, G.cy + r * 1.2);
    p.bgLike = !inVisit && d < 9 && q.get('bgpeople') === '1';   // (9 Dec 22:36) the room model never hides people unless asked: it hid real visitors
    /* (Hayeon, 9 Dec 22:37, a photo of the empty room: the white pillars glowed as if someone stood there) a "person" that has never shown
       a face and has not moved for 4 s is a thing in the room — a pillar, a stand — and gets no aura; a real visitor shows a face or moves */
    // a face the face model really finds (not only the pose model's guess of eyes, which a pillar can get) — QA 10 Dec
    if (faceId ? faceOfPerson(p) : G.faceSeen) p.everFace = true; const still = now - (p.bgMovedAt || p.firstSeen || now) > 4000;
    p.ghost = !inVisit && !p.everFace && !p.movedEver && still && q.get('ghosts') !== '1';   // a thing never moves; a visitor has moved at least once (walking in)
    if (p.bgLike || p.ghost) p.present = false;
    // a person who moved in the last 15 s, or is being read, is not learned into the room; something that never moves is
    if (inVisit || now - (p.bgMovedAt || 0) < 15000) keep.push([Math.floor((G.cx - r * 1.3) * k), Math.floor((top - r * .5) * k), Math.ceil((G.cx + r * 1.3) * k), h]); }
  if (q.get('bg') === '0') return;
  if (!bg || bg.length !== bgCur.length){ if (!keep.length){ bg = bgCur.slice(); bgN = 1; } return; }
  const a = bgN < 20 ? 1 / (bgN + 1) : .03; let mask = null;
  if (keep.length){ mask = new Uint8Array(bg.length); for (const [x0, y0, x1, y1] of keep) for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(BG_W, x1); x++) mask[y * BG_W + x] = 1; }
  for (let i = 0; i < bg.length; i++) if (!mask || !mask[i]) bg[i] += (bgCur[i] - bg[i]) * a; bgN++;
  if (bgN % 150 === 20) try { localStorage.setItem('qi-bg', JSON.stringify({ w: BG_W, v: Array.from(bg, x => Math.round(x)) })); } catch (_) {} }
window.__bg = () => ({ n: bgN, people: vision.people.map(p => [p.id, p.present ? 'present' : '-', p.ghost ? 'ghost' : '', p.everFace ? 'face' : '']) });   // tests
function greetCheck(){ const t = nowSec(), face = vision.people.some(p => p.present && p.geo && p.geo.faceSeen);
  if (!face){ if (!nobodySince) nobodySince = t; return; } const away = nobodySince ? t - nobodySince : 0; nobodySince = 0;
  if (flow.state !== 'idle' || flow.session.length || away < 4 || t - greetAt < 25 || q.get('greet') === '0') return; greetAt = t;
  try { if (AURA_SOUND && AURA_SOUND.pop) [0, 1, 2, 3, 5].forEach((i, n) => setTimeout(() => { try { AURA_SOUND.pop('庚', i); } catch (_) {} }, n * 75)); } catch (_) {}
  setTimeout(() => { if (flow.state === 'idle' && !flow.session.length) say('greet'); }, 520); }
window.__qrZones = () => qrZones;   // tests

window.__pass = (text, xn = .5) => { const Q = readQRText(text); if (!Q) return false; const ts = nowSec();   // test hook: a QR shown at this share of the screen's width
  if (isOpen()) return seatPass(Q, xn * W, ts, text); if (flow.session.length){ passFx.next = { Q, sx: xn * W, at: ts, text }; passFx.nextSaidAt = ts; return 'next'; } return false; };
// the dwell (2 Dec): per camera person, how long their face has held still in the zone
const dwell = new Map(); let tuneOn = q.get('tune') === '1';
function holdSec(){ return CONFIG.still ? CONFIG.dwell.sec : CONFIG.hold; }
function dwellCheck(dt, ts){ const longHold = !CONFIG.still; if (longHold && !(CONFIG.hold > 0)){ dwell.clear(); return; } const D = CONFIG.dwell, st0 = flow.state, ss0 = flow.session, need = holdSec();
  // two friends standing still together: the second joins while the first one's signal is on. A friend beside a QR visitor shows their own QR (QA).
  const join = st0 === 'reading' && flow.passMode && ss0.length === 1 && ss0[0].still;
  const open = ((st0 === 'idle' || st0 === 'loop') && ts >= flow.restUntil || join) && !passFx.pending && !passFx.next, live = new Set();   // QA: a friend beside a reading is not taken by standing still — they show their QR
  /* (Hayeon, 9 Dec 09:39: "얼굴 아닌 것도 자꾸 얼굴로 인식해서 지 혼자 사진 찍어") standing still starts a visit only for someone the pose model sees
     as a whole person (not a face the face model alone found), who is a real body — not a picture: a living face never holds
     perfectly still, so one that has not moved at all in the hold is a poster, a screen or a pattern */
  for (const p of vision.people){ if (!p.present || p.nwSent || !p.geo || !p.geo.faceSeen || flow.entry(p.id) || (p.byPose ?? 1) < .5) continue; live.add(p.id);
    const fw = vision.fw || 1, f = p.geo.face, fx = f.x / fw, fy = f.y / fw, size = 2 * f.r / fw, inZone = Math.abs(fx - .5) <= D.zone / 2 && size >= (CONFIG.still ? D.face : D.face * .5);   /* (8 Dec) the long hold also takes someone standing further back, full body in view */
    let d = dwell.get(p.id); if (!d){ d = { t: 0, ax: fx, ay: fy, size, inZone, jit: 0, lx: fx, ly: fy }; dwell.set(p.id, d); }
    d.size = size; d.inZone = inZone; d.fx = fx; d.jit += Math.hypot(fx - d.lx, fy - d.ly) / Math.max(size, .01); d.lx = fx; d.ly = fy;   // how much the face lives, in face widths
    if (longHold && inZone && open){ d.ax += (fx - d.ax) * Math.min(1, dt * 1.2); d.ay += (fy - d.ay) * Math.min(1, dt * 1.2); }   /* a long hold: small sways are fine */
    if (!inZone || !open || Math.hypot(fx - d.ax, fy - d.ay) > D.move * (longHold ? 2.5 : 1)){ d.t = 0; d.jit = 0; d.ax = fx; d.ay = fy; continue; }
    d.t += join ? dt * 2 : dt; if (d.t >= need){ if (vision.model !== 'sim' && !q.has('stillok') && d.jit < .08 * d.t){ d.t = need * .5; continue; }   // never moved: not a person (tests with a still photo: ?stillok)
      if (seatStill(p, ts)){ dwell.clear(); return; } } }   // joining takes half as long: the first one is already lit
  for (const id of [...dwell.keys()]) if (!live.has(id)) dwell.delete(id); }
window.__bless = () => { const c = blessFx.steps[blessFx.i]; return c ? c.id : null; };   // test hook: the line being spoken
window.__dwell = () => [...dwell.entries()].map(([id, d]) => ({ id, t: +d.t.toFixed(2), size: +d.size.toFixed(3), inZone: d.inZone, jit: +(d.jit || 0).toFixed(3) }));
// the dwell ring around a still face, and (?tune=1 · Shift+Alt+V) the zone and every face's numbers for tuning on site
function drawDwell(a){ const D = CONFIG.dwell;
  for (const p of vision.people){ const d = dwell.get(p.id), G = geomOf(p); if (!d || !G) continue; const k = clamp(d.t / holdSec());
    if (k > (CONFIG.still ? .15 : .45) && !tuneOn){ g.save(); g.globalAlpha = a * ease((k - (CONFIG.still ? .15 : .45)) / .3); g.strokeStyle = 'rgba(20,24,36,.55)'; g.lineWidth = Math.max(2, 3 * u); g.lineCap = 'round';
      g.beginPath(); g.arc(G.face.x, G.face.y, G.face.ry * 1.55, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.restore(); }
    if (tuneOn){ g.save(); g.strokeStyle = d.inZone ? 'rgba(40,140,90,.9)' : 'rgba(200,60,40,.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(G.face.x, G.face.y, G.face.rx, G.face.ry, 0, 0, TAU); g.stroke();
      g.beginPath(); g.arc(G.face.x, G.face.y, G.face.ry * 1.55, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.restore();
      mono(g, `face ${(d.size * 100).toFixed(1)}%  ·  ${d.t.toFixed(1)} / ${holdSec()}s  ·  ${d.inZone ? 'in' : 'out'}`, G.face.x, G.face.y - G.face.ry * 1.8, 18 * u, .95, 'center'); } }
  if (tuneOn){ const v = vision.video, fw = vision.fw || 1; const [l] = toScreen(fw * (.5 - D.zone / 2), 0), [r] = toScreen(fw * (.5 + D.zone / 2), 0);
    g.save(); g.setLineDash([10 * u, 8 * u]); g.strokeStyle = 'rgba(20,24,36,.6)'; g.lineWidth = 2; g.strokeRect(Math.min(l, r), 40 * u, Math.abs(r - l), H - 80 * u); g.restore();
    mono(g, `TUNE · face ≥ ${(D.face * 100).toFixed(1)}% of the frame · zone ${(D.zone * 100) | 0}% · move < ${(D.move * 100).toFixed(1)}% · ${holdSec()}s  —  admin.html: Stand still`, X(), 70 * u, 18 * u, .9); void v; } }
function onEvent(ev, now){
  if (ev.type === 'state'){
    const st = ev.state;
    if (st === 'card') endAt = nowSec();
    /* (Hayeon, 9 Dec 10:04: "사진 찍고 나서 — 화면 알록달록으로 물들이고 — 다시 대기화면으로 바로. 사람들도 바로 아 끝났구나 이제 뒤에 뭐 나오나") the Auravatar
       stage is gone: after the photo everyone goes into the world at once — the colour wash on both screens, then the waiting screen
       (?card=1 brings back the card and the Auravatar) */
    /* (Hayeon, 9 Dec 15:20: "사진 받는 QR코드가 너무 금방 사라지네 — 얼굴 감지 중이면 좀 더 넉넉하게 그 상태 보여주다가 물들면") with a photo QR to scan,
       the QR stays while anyone is still in front of the screen (at least 8 s, at most 30 s); the wash comes once they step away. No QR: at once. */
    if (st === 'card' && flow.passMode && !q.has('card')){ if (anyQR()) cardHold = { at: now }; else for (const e of flow.session) flow._send(e, 'done', now); }
    if (st === 'choose'){ chooseSel = seenNow().length >= 2 ? 'two' : 'one'; needTwoAt = -99; }
    if (st === 'click'){ snapPending = true; }
    if (st === 'meet') meetStart(now);
    if (st === 'bloom' && flow.session.length > 1) meetStart(now, true);   /* (QA 8 Dec) the visit no longer passes 'meet': the pair's relation line and the world's pair link are set here, silently */
    if (st === 'noticed'){ sessionNo++; meet = { pairs: [], line: null, at: -99 };
      snd(A => A.UI.noticed()); photoDone = false; nameBuf = ''; pad.clear(); for (const e of flow.session){ const r = rec(e.id); r.code = r.code || newNameCode(); } }
    // (the name buffer and the keypad are cleared where the input moves on — nameDone, toBirth, birthDone — not here: these events arrive a frame late and would eat keys)
    if (st === 'count') [0, 1, 2].forEach(i => setTimeout(() => snd(A => A.UI.count(3 - i)), i * 1000));
    if (st === 'photo') for (const e of flow.session) cloudRecord(rec(e.id), false);
    if (st === 'click'){ flash = 1; snd(A => A.UI.count(0)); for (const e of flow.session){ const r = rec(e.id); if (r.stem) recordVisit(visitRecord(r, 'shot')); } }
    if (st === 'reveal' || st === 'bloom'){ const r0 = rec(flow.session[0] && flow.session[0].id), wait = st === 'bloom' ? (flow.session.length > 1 ? flow.C.bloomPair : flow.C.bloom) * POP_END * 1000 : 0;
      setTimeout(() => snd(A => r0.chart ? A.UI.reveal(r0.chart) : A.call(r0.stem || '甲', '酉')), wait); }   // the swell comes with the mist
    if (flow.passMode) blessOnState(st);
    if (st === 'walk'){ const r0 = rec(flow.session[0] && flow.session[0].id); if (r0.stem) snd(A => A.UI.walk(r0.stem)); }
    if (st === 'idle'){ pairState = { on: false, k: 0, ev: null, a: null, b: null, at: -99, e: 0, playedAt: -99, key: '' }; }
  }
  if (ev.type === 'fallback'){
    const p = personOf(ev.id), stem = override || (p && p.reading && reach(p.reading.stem)) || null;
    if (stem){ const e = flow.useStem(ev.id, stem); if (e){ const r = rec(e.id); r.stem = stem; r.chart = null; r.born = false; r.name = e.name; r.code = r.code || newNameCode(); r.layers = makeLayers(null, stem, e.id * 31 + 5); nameBuf = ''; pad.clear(); } }
  }
  if (ev.type === 'relink'){ const r = V.get(ev.from); if (r){ V.delete(ev.from); r.id = ev.to; r.qr = null; V.set(ev.to, r); } }   // a hidden seat came back under a new camera id
  if (ev.type === 'nobody') nobodyAt = now;
  if (ev.type === 'needTwo') needTwoAt = now;
  if (ev.type === 'drop'){ const r = V.get(ev.id); if (r && !r.sent) V.delete(ev.id); }
  if (ev.type === 'send'){ sendToWorld(ev.id, ev.why, now); cloudRecord(rec(ev.id), true); }
}
// the exit wash (Hayeon, 9 Nov 09:51): when someone walks into the world, their aura fills the whole screen once — the season as the ground,
// the self's colour blooming from where they left, particles rising — then it fades and the screen goes back to Come closer.
const exitFills = [], EXIT = { rise: .7, hold: .7, fade: 2.6 };
// ───────── two or more (Hayeon, 9 Nov 13:36): a little orb of the day stem's colour floats above each head (like the Sims), and once all are
// revealed the orbs play their relation, side by side: 合 they fuse, 生 one feeds the other, 剋 one circles the other, 沖 they bump and spark,
// 比和 they pulse together. The flow holds in 'meet' until it has played.
function meetStart(now, quiet = false){
  const ss = flow.session.map(e => rec(e.id)).filter(r => r.stem).map(r => ({ r, x: (personOf(r.id) && geomOf(personOf(r.id)) || {}).cx || 0 })).sort((a, b) => a.x - b.x);
  meet.pairs = []; for (let i = 0; i + 1 < ss.length; i++){ const a = ss[i].r, b = ss[i + 1].r, ev = a.chart && b.chart ? SAJU.meet(a.chart, b.chart) : { outer: SAJU.stemRelation(a.stem, b.stem), inner: null, undertones: [], extra: [] };
    meet.pairs.push({ a: a.id, b: b.id, ev }); }
  meet.at = now; const p0 = meet.pairs[0];
  if (p0){ const a = rec(p0.a), b = rec(p0.b); meet.line = pairLine(p0.ev, displayName(a), displayName(b), a.stem, b.stem); a.pairId = b.pairId = a.pairId || b.pairId || 'p' + Date.now().toString(36); a.pairSession = b.pairSession = sessionNo;
    if (!quiet) snd(A => A.relation(p0.ev.outer, { day: a.stem, branch: a.chart ? a.chart.pillars.day[1] : '酉' }, { day: b.stem, branch: b.chart ? b.chart.pillars.day[1] : '酉' })); }
}
// a line too long for the width breaks into lines at this size (rather than shrinking); returns the y below the last line
function wrapVoice(txt, x, y, size, a, align = 'left', maxW = W - 2 * X(), lh = 1.08){ g.font = `italic ${size}px "Instrument Serif", Georgia, serif`;
  const words = String(txt).split(' '), lines = []; let cur = '';
  for (const w of words){ const tryL = cur ? cur + ' ' + w : w; if (g.measureText(tryL).width > maxW && cur){ lines.push(cur); cur = w; } else cur = tryL; } if (cur) lines.push(cur);
  lines.forEach((ln, i) => voice(g, ln, x, y + i * size * lh, size, a, align)); return y + (lines.length - 1) * size * lh; }
function fitVoice(txt, x, y, size, a, align = 'left', maxW = W - 2 * X()){ g.font = `italic ${size}px "Instrument Serif", Georgia, serif`; const w = g.measureText(txt).width; voice(g, txt, x, y, w > maxW ? size * maxW / w : size, a, align); }
// the meeting's wash (Hayeon, 9 Nov 13:55): behind the people, the background floods with both colours, big, and the relation shows
// in how they mix — 合 one fused colour blooms from the middle, 生 the giver's colour pours across to the other, 剋 one presses over the
// other's half, 沖 they collide in a bright seam, 比和 both swell together. People stay clear (the person mask is cut out).
const washCv = document.createElement('canvas'), washG = washCv.getContext('2d');
function meetWash(P, ts){
  const me = flow.t, ph = Math.min(1, me / flow.C.meet), env = ease(me / .7) * (1 - ease((me - flow.C.meet + .6) / .6)); if (env <= 0) return;
  const ww = Math.max(8, Math.round(W / 3)), hh = Math.max(8, Math.round(H / 3)); if (washCv.width !== ww || washCv.height !== hh){ washCv.width = ww; washCv.height = hh; }
  const k = ww / W, G2 = washG; G2.setTransform(1, 0, 0, 1, 0, 0); G2.globalCompositeOperation = 'source-over'; G2.clearRect(0, 0, ww, hh);
  const byId = new Map(P.map(p => [p.id, p])), blob = (x, y, r, c, a) => { const gr = G2.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k); gr.addColorStop(0, hsl(...c, a)); gr.addColorStop(.55, hsl(...c, a * .6)); gr.addColorStop(1, hsl(...c, 0)); G2.fillStyle = gr; G2.fillRect(0, 0, ww, hh); };
  const R0 = Math.hypot(W, H) * .55, cloudy = CONFIG.cloud, fk = cloudy ? R.bodyK(P, R.faceK(P)) : null, dots = [];
  const blob0 = blob; const blobC = (x, y, r, c, a) => { if (!cloudy) return blob0(x, y, r, c, a); dots.push([x, y, r, c, a]); };
  for (const pr of meet.pairs){ const A = byId.get(pr.a), B = byId.get(pr.b); if (!A || !B) continue;
    const ca = ST[A.stem], cb = ST[B.stem], ax = A.cx, bx = B.cx, mx = (ax + bx) / 2, y = H * .42, o = pr.ev.outer;
    let ra = R0 * .8, rb = R0 * .8, pa = ax, pb = bx;
    if (o.type === '生'){ const gA = o.from === 'A'; if (gA){ pa = lerp(ax, bx, ease(ph)); ra = R0 * (.8 + .5 * ph); } else { pb = lerp(bx, ax, ease(ph)); rb = R0 * (.8 + .5 * ph); } }
    if (o.type === '剋'){ const wA = o.from === 'A'; if (wA){ pa = lerp(ax, bx, .6 * ease(ph)); ra = R0 * (.8 + .6 * ph); rb = R0 * (.8 - .4 * ph); } else { pb = lerp(bx, ax, .6 * ease(ph)); rb = R0 * (.8 + .6 * ph); ra = R0 * (.8 - .4 * ph); } }
    if (o.type === '沖'){ const bump = Math.abs(Math.sin(ph * Math.PI * 2)); pa = lerp(ax, mx, .5 * bump); pb = lerp(bx, mx, .5 * bump); }
    if (o.type === '比和'){ const sw = 1 + .25 * Math.sin(ph * TAU * 2.5); ra *= sw; rb *= sw; }
    blobC(pa, y, ra, lt(ca[0], 6), .9); blobC(pb, y, rb, lt(cb[0], 6), .9);
    if (o.type === '合'){ const into = ST[{ wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' }[o.into] || A.stem]; blobC(mx, y, R0 * (.2 + 1.1 * ease(ph)), lt(into[1], 4), .95); }
    if (o.type === '沖'){ const bump = Math.abs(Math.sin(ph * Math.PI * 2)); blobC(mx, y, R0 * .25 * bump, [50, 100, 92], .9 * bump); }
    blobC(mx, y, R0 * .45, lt(ca[1], 12).map((v, i) => i === 0 ? (ca[1][0] + cb[1][0]) / 2 : v), .35);   // where they meet, a lighter mixed glow
  }
  if (cloudy){   // as many soft orbs (no mask): each blob scatters into orbs that keep off faces and hands
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    dots.forEach(([x, y, r, c, a], j) => { const rr = rng(j * 31 + 5); for (let i = 0; i < 16; i++){ const an = rr() * TAU + ts * .1 * (i % 2 ? 1 : -1), d = Math.sqrt(rr()) * r * .75, px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * 1.2, R2 = r * (.16 + rr() * .22);
      dot(g, lt(c, 4 + (i % 3) * 3), px, py, R2, .55 * a * env * fk(px, py), .02); } });
    g.restore(); return; }
  // people stay clear: cut the person mask out of the wash
  G2.globalCompositeOperation = 'destination-out'; G2.drawImage(maskQ, 0, 0, ww, hh); G2.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .85 * env; g.imageSmoothingQuality = 'high'; g.drawImage(washCv, 0, 0, W, H); g.restore();
}
function orbAt(P, ts){ const bob = Math.sin(ts * 1.8 + (P.id || 0)) * 8 * u;
  if (CONFIG.orbAt === 'heart' && P.heart) return [P.heart[0], P.heart[1] - (P.bw || 200 * u) * .15 + bob];
  const cr = P.crown, x = cr ? cr.x : P.cx; let y = (cr ? cr.y - cr.ry * 2.3 : P.cy - 400 * u) + bob; if (P.face) y = Math.min(y, P.face.y - P.face.ry * 2.9 - 30 * u + bob);   // (27 Nov 15:03, Hayeon: "이마쯤 찍히는 빛공이 어색") never lower than a head's height above the face
  return [x, Math.max(y, 110 * u + bob)]; }   // someone very close: the orb stays on screen
function plumbCol(x, y, c, a, s, ts){ return plumb(x, y, null, a, s, ts, c); }
function plumb(x, y, stem, a, s = 1, ts = 0, col = null){ const c = col || (stem ? ST[stem] : [[40, 30, 88], [42, 40, 96], [250, 30, 86]]), R = 56 * u * s, br = .9 + .1 * Math.sin(ts * 2.4);
  dot(g, lt(c[1], 8), x, y, R * 2.8 * br, .45 * a, .02); dot(g, c[0], x, y, R * 1.3, .95 * a, .06); dot(g, lt(c[1], 10), x, y, R * 1.0, a, .25);
  dot(g, [0, 0, 100], x - R * .3, y - R * .34, R * .32, .85 * a, .35);   // a soft highlight: cute, not a hard bead
  for (let j = 0; j < 5; j++){ const an = ts * .9 + j / 5 * TAU; dot(g, lt(c[1], 14), x + Math.cos(an) * R * 1.7, y + Math.sin(an) * R * .55, 3.2 * u, .7 * a, .3); } }   // a few motes circling it   // a soft highlight: cute, not a hard bead
function drawOrbs(P, ts){
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);
  const rev = P.filter(p => p.layers && p.stem && !p.r.sent), byId = new Map(rev.map(p => [p.id, p])); if (!rev.length) return;
  const st = flow.state, a0 = ease((revealK() - .78) / .12), me = st === 'meet' ? flow.t : -1, mk = me >= 0 ? Math.sin(Math.min(1, me / flow.C.meet) * Math.PI) : 0;
  const pos = new Map(rev.map(p => [p.id, orbAt(p, ts)])), size = new Map(rev.map(p => [p.id, 1]));
  for (const pr of meet.pairs){ const A = byId.get(pr.a), B = byId.get(pr.b); if (!A || !B || mk <= 0) continue;
    const [ax, ay] = pos.get(A.id), [bx, by] = pos.get(B.id), mx = (ax + bx) / 2, my = Math.min(ay, by) - 60 * u, o = pr.ev.outer, ph = me / flow.C.meet;
    if (o.type === '合'){ const kk = Math.sin(Math.min(1, ph * 1.25) * Math.PI); pos.set(A.id, [lerp(ax, mx, kk), lerp(ay, my, kk)]); pos.set(B.id, [lerp(bx, mx, kk), lerp(by, my, kk)]);
      if (kk > .6){ const into = ST[{ wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' }[o.into] || A.stem]; dot(g, lt(into[1], 10), mx, my, 120 * u * kk, .55 * kk, .03); } }
    if (o.type === '生'){ const giver = o.from === 'A' ? A : B, recv = giver === A ? B : A, [gx, gy] = pos.get(giver.id), [rx, ry] = pos.get(recv.id), cg = ST[giver.stem];
      for (let j = 0; j < 14; j++){ const v = (ph * 2.2 + j / 14) % 1; dot(g, lt(cg[1], 8), lerp(gx, rx, v), lerp(gy, ry, v) - Math.sin(v * Math.PI) * 90 * u, 9 * u, .9 * mk * Math.sin(v * Math.PI), .2); }
      size.set(recv.id, 1 + .45 * mk); }
    if (o.type === '剋'){ const w = o.from === 'A' ? A : B, l = w === A ? B : A, [lx, ly] = pos.get(l.id), an = ph * TAU * 1.6;
      pos.set(w.id, [lerp(pos.get(w.id)[0], lx + Math.cos(an) * 90 * u, mk), lerp(pos.get(w.id)[1], ly + Math.sin(an) * 50 * u - 20 * u, mk)]); size.set(l.id, 1 - .3 * mk); }
    if (o.type === '沖'){ const bump = Math.max(0, Math.sin(ph * TAU * 2)), kk = mk * bump; pos.set(A.id, [lerp(ax, mx - 40 * u, kk), ay]); pos.set(B.id, [lerp(bx, mx + 40 * u, kk), by]);
      if (bump > .8) for (let j = 0; j < 18; j++){ const an = j / 18 * TAU; dot(g, [44, 96, 70], mx + Math.cos(an) * 70 * u * bump, ay + Math.sin(an) * 50 * u * bump, 4 * u, .9 * mk, .3); } }
    if (o.type === '比和'){ const pulse = 1 + .3 * Math.sin(ph * TAU * 3) * mk; size.set(A.id, pulse); size.set(B.id, pulse);
      for (let j = 0; j < 40; j++){ const v = j / 39; dot(g, lt(ST[A.stem][1], 10), lerp(ax, bx, v), lerp(ay, by, v) - Math.sin(v * Math.PI) * 50 * u, 3.2 * u, .7 * mk, .3); } }
  }
  const big = CONFIG.groupOrbs ? 1.7 : 1; for (const p of rev){ const [x, y] = pos.get(p.id); plumb(x, y, p.stem, a0 * p.out, size.get(p.id) * big, ts); }
  if (st === 'meet' && meet.line){ const k = ease(me / .6) * (1 - ease((me - flow.C.meet + .5) / .5)), x = X();
    g.save(); g.shadowColor = 'rgba(246,244,239,.9)'; g.shadowBlur = 22 * u; const yb = wrapVoice(meet.line[0], x, Y(1500), 88 * u, k); void yb; g.restore(); }   // QA: one relation at a time
}
function drawExitFills(g, now){
  for (let i = exitFills.length - 1; i >= 0; i--){ const f = exitFills[i], e = now - f.at, L = EXIT.rise + EXIT.hold + EXIT.fade; if (e > L){ exitFills.splice(i, 1); continue; }
    const hold = EXIT.hold + (f.hold || 0), k = e < EXIT.rise ? ease(e / EXIT.rise) : e < EXIT.rise + hold ? 1 : 1 - ease((e - EXIT.rise - hold) / EXIT.fade), c = ST[f.stem], tc = f.term != null ? TERM[f.term] : null;
    if (f.more && f.more.length){   // a pair: their colours mix across the screen, each blooming from where they left, and their relation is told
      const all = [{ stem: f.stem, side: f.side }, ...f.more].sort((p, q) => (p.side ?? 0) - (q.side ?? 0)), lin = g.createLinearGradient(0, 0, W, 0);
      all.forEach((p, i) => { const cc = ST[p.stem]; lin.addColorStop(all.length === 1 ? 0 : i / (all.length - 1), hsl(...lt(cc[1], 6), 1)); });
      g.globalAlpha = .92 * k; g.fillStyle = lin; g.fillRect(0, 0, W, H);
      const mx = W / 2, my = H * .45, R1 = Math.hypot(W, H) * .4, mixed = g.createRadialGradient(mx, my, 0, mx, my, R1); mixed.addColorStop(0, 'rgba(255,250,240,.55)'); mixed.addColorStop(1, 'rgba(255,250,240,0)');
      all.forEach(p => { const cc = ST[p.stem], px = p.side ?? W / 2, rr = g.createRadialGradient(px, my, 0, px, my, R1 * .8); rr.addColorStop(0, hsl(...lt(cc[1], 10), .85)); rr.addColorStop(1, hsl(...cc[0], 0)); g.fillStyle = rr; g.fillRect(0, 0, W, H); });
      g.fillStyle = mixed; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      for (let j = 0; j < 120; j++){ const fr = v => v - Math.floor(v), uu = fr(e * .16 + fr(Math.sin(j * 12.9898) * 43758.5)), x = fr(Math.sin(j * 78.233) * 12345.6) * W, cc = ST[all[j % all.length].stem]; dot(g, j % 3 ? cc[1] : lt(cc[2], 12), x, H * (1.05 - uu * 1.2), (3 + (j % 4)) * u * 1.4, .7 * k * Math.sin(uu * Math.PI), .2); }
      if (f.line){ const lk = k * ease((e - .5) / .8), yb = wrapVoice(f.line[0], W / 2, H * .42, 84 * u, lk, 'center'); void yb; }   // QA: one relation at a time
      continue; }
    const cx = f.side ?? W / 2, cy = H * .45, R0 = Math.hypot(W, H) * (.25 + .4 * ease(Math.min(1, e / (EXIT.rise + .4))));   // the season fills the frame; the self blooms in it
    const lin = g.createLinearGradient(0, 0, 0, H); lin.addColorStop(0, hsl(...(tc ? tc[0] : lt(c[0], 18)), 1)); lin.addColorStop(1, hsl(...(tc ? tc[1] : lt(c[1], 6)), 1));
    g.globalAlpha = .9 * k; g.fillStyle = lin; g.fillRect(0, 0, W, H);
    const rad = g.createRadialGradient(cx, cy, 0, cx, cy, R0); rad.addColorStop(0, hsl(...lt(c[1], 10), .9)); rad.addColorStop(.4, hsl(...c[0], .42)); rad.addColorStop(1, hsl(...c[0], 0));
    g.fillStyle = rad; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    for (let j = 0; j < 90; j++){ const fr = v => v - Math.floor(v), u = fr(e * .18 + fr(Math.sin(j * 12.9898) * 43758.5)), x = fr(Math.sin(j * 78.233) * 12345.6) * W, y = H * (1.05 - u * 1.2); dot(g, j % 3 ? c[1] : lt(c[2] || c[0], 10), x + Math.sin(e + j) * 12 * u, y, (3 + (j % 4)) * u * 1.4, .7 * k * Math.sin(u * Math.PI), .2); } }
}
function sendToWorld(id, why, now){
  const r = rec(id); if (r.sent || !r.stem) return; r.sent = true; r.sentAt = now;
  const nowP = performance.now() / 1000, side = personOf(id) ? personOf(id).cx : null, mate = exitFills.find(f => f.session === sessionNo && nowP - f.at < 4);
  // (8 Dec 00:33, Hayeon) the walk-out wash is the quiet screen's colour auras, their own spirit first, held ~4 s (?wash=flat = the old flat wash)
  if (idleM && idleM.flash && q.get('wash') !== 'flat'){ const pair = flow.session.length > 1 && meet.line, prev = idleM.__fl && nowP - idleM.__fl.at < 12 ? idleM.__fl : null;
    const stems = prev ? [...prev.stems, r.stem] : [r.stem, r.stem]; idleM.__fl = { at: prev ? prev.at : nowP, stems };
    const qrs = []; { const t = qrTextOf(r); if (t){ const c = document.createElement('canvas'); try { if (drawQRLink(c, t, 420, { dark: '#141824', light: 'rgba(0,0,0,0)', minCell: 4 })) qrs.push(c.toDataURL()); } catch (_) {} } }   /* no QR of their own: theirs, in the wash (9 Dec 10:04) */
    idleM.flash(stems, { qr: qrs, hold: qrs.length ? 14 : pair ? (prev ? 5 : 10) : 4.5,   /* (9 Dec 09:42) 4–5 s, unhurried */   /* (QA 8 Dec) the first of a pair holds the wash for the other */ line: pair && prev ? meet.line[0] : pair ? '' : 'Your aura is in the world now.' }); }   /* (QA 8 Dec) the line was hidden under the wash */
  else if (mate && meet.line){ mate.more = [...(mate.more || []), { stem: r.stem, side }]; mate.line = meet.line; mate.at = Math.min(mate.at, nowP - .2); mate.hold = 2.6; }   // the second of a pair joins the first wash: colours mix, their relation is told
  else exitFills.push({ stem: r.stem, term: r.chart ? r.chart.term.i : null, at: nowP, side, session: sessionNo, line: flow.session.length > 1 ? meet.line : null, hold: flow.session.length > 1 ? 2.6 : 0 });   // walking out: the screen fills with their aura once
  const p = personOf(id); if (p){ p.nwSent = true; p.nwSentAt = now; }
  recentAuras.push({ stem: r.stem, x: clamp((side ?? W / 2) / W, .1, .9), at: nowSec() }); if (recentAuras.length > 6) recentAuras.shift();   // their aura lingers on the empty screen
  r.no = nextDayNumber(localStorage); recordVisit(visitRecord(r, 'entered'));
  const together = r.pairId && (pairState.on || now - r.pairAt < CONFIG.pairWithinSec || r.pairSession === sessionNo);   /* (QA 8 Dec) read together = a pair in the world */
  const read = p && p.reading;
  const msg = channel.post(enterMessage({ id: 'n' + Date.now().toString(36) + id, name: displayName(r), code: r.code, no: r.no, chart: r.chart, stem: r.stem, pairId: together ? r.pairId : null,
    shirt: read && read.shirt, accent: read && (read.accentColor || read.second), hair: p && p.hair || null, motion: motionSummary(r.motion), photo: photoDone }));
  sentCount++; console.info('enter →', msg.stem, msg.name, msg.pairId ? 'with ' + msg.pairId : 'alone', why);
}

// ───────── the photo: the camera and the aura, without the words, taken when the reveal is whole ─────────
const shotCv = document.createElement('canvas'), SHOT_MAX = 1080;   // FLOW §3: ≤ 1080 px even without Pillow on the Mac
// the face's soft glow (뽀샤시, Hayeon 10:19–10:20, "not too much"): the face is copied small, blurred, cut to a soft oval and laid back
// over itself with 'screen' — a little brighter, a little softer, the edges of the frame untouched. All on a 96 × 128 canvas: cheap.
const glowA = document.createElement('canvas'), glowB = document.createElement('canvas'); glowA.width = glowB.width = 96; glowA.height = glowB.height = 128;
function softGlow(g, f, k){
  if (k <= .01) return; const w = f.rx * 2.6, h = f.ry * 2.4, x = f.x - w / 2, y = f.y - h / 2; if (w < 8) return;
  const a = glowA.getContext('2d'), b = glowB.getContext('2d');
  a.clearRect(0, 0, 96, 128); a.drawImage(cv, x, y, w, h, 0, 0, 96, 128);
  b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, 96, 128); b.filter = 'blur(3px)'; b.drawImage(glowA, 0, 0); b.filter = 'none';
  const m = b.createRadialGradient(48, 64, 8, 48, 64, 58); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.7, 'rgba(0,0,0,.7)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  b.globalCompositeOperation = 'destination-in'; b.fillStyle = m; b.fillRect(0, 0, 96, 128); b.globalCompositeOperation = 'source-over';
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = k; g.drawImage(glowB, x, y, w, h); g.restore();
}
// ───────── the record, to the visitor's own page (2 Dec, docs/FLOW.md §3): through this computer's server (js/record-cloud.js), never straight out
const cloudMod = import('./record-cloud.js').catch(() => null);
// security review (2 Dec): a QI1 pass narrows to one birth date, so it never goes on a screen or into the cloud. The screen's QR and the
// record carry only the stem (QI0); a QR visitor keeps their own full pass on their phone.
function passOf(r){ return r.pass && r.pass.startsWith('QI0-') ? r.pass : encodeClothesPass(r.stem, r.name || ''); }   // no 'Anonymous 1' baked in: a shorter link, a larger QR module
// a visitor who did not bring a QR has not been told about the photo on a phone yet: theirs is HELD by the service and kept only when
// their QR is scanned within 30 minutes (FLOW §3); otherwise it is deleted
const held = r => !!r.showQR;
// 6 Dec (Hayeon: "추후 촬영 사진까지 같은 QR에"): each reading is one visit, named by the time it was seated; the same QR shown again
// another time is a new visit, kept beside the first on the visitor's page
const vidOf = r => r.vid || (r.vid = String(Date.now()));
/* (Hayeon, 9 Dec 22:25: "생일은 입력했는데 그걸로 체험은 못 했고 그냥 체험만 한 사람이 사진 받으려고 다시 QR을 인식하면 — 아무튼 사진은 받을 수 있게")
   the last photos (15 minutes, in memory only) are kept with the faces in them. When a QR is shown and the face of the one holding it
   is in one of those photos, the photo goes to that QR's page too (a visit of its own); during the photo's own goodbye it does only
   that — no new reading — and says so on the screen. */
const shots = [];
function keepShot(blob, people){ const embs = people.map(r => { const p = personOf(r.id); return p && p.fidEmb ? { emb: p.fidEmb, stem: r.stem, name: displayName(r) } : null; }).filter(Boolean);
  if (!embs.length) return; shots.push({ blob, at: nowSec(), embs, given: new Set() }); while (shots.length > 8 || (shots.length && nowSec() - shots[0].at > 900)) shots.shift(); }
/* (Hayeon, 9 Dec 23:03: "이상한 배경을 QR인 줄 아는 경우는 절대 없게, QR 인식률은 극단적으로 높이는 방법") a QR is held in a hand, so the reader looks
   where the hands are: a square around each raised or forward wrist (and the face, for a phone held up over it) is cut out of the
   full 1080p frame, enlarged and contrast-stretched, and read first, a few times a second (js/pass-reader.js readZones). A read is
   always a real QR (its own checksum, then our pass format), so the room can never be read as one. A QR-like square that is only
   guessed counts only right at a hand. */
function handPoints(p){ const out = []; if (!p.kp || !p.geo) return out; const r = (p.geo.face && p.geo.face.r) || p.geo.bw * .35;
  for (const n of ['lwr', 'rwr']){ const a = p.kp[n]; if (a && a.v >= .3) out.push({ x: a.x * vision.fw, y: a.y * vision.fh - r * .6, r }); } return out; }
function handCrops(){ const out = []; for (const p of vision.people){ if (!p.present || p.ghost) continue; for (const h of handPoints(p)) out.push({ x: h.x, y: h.y, s: h.r * 2.4 });
    if (p.geo && p.geo.face) out.push({ x: p.geo.face.x, y: p.geo.face.y, s: p.geo.face.r * 2.2 }); }
  return out.sort((a, b) => b.s - a.s).slice(0, 4); }
window.__handCrops = handCrops; window.__anyQR = () => anyQR();   // tests
/* (Hayeon, 10 Dec 01:44: "사진 찍기 전, 얼굴 인식된 뒤 멘트 나오는 동안 QR을 보여 주는 경우 — 어디로 넘어가서 재생할지") someone already being read by
   their face shows their birthday QR:
   · while the reading and the blessing still play (reading, look, bloom, bless) and they are on their own — the visit starts again
     from the beginning with their birthday: the voice stops, "Hi, <name>", their birthday aura is read, and the photo goes to their page;
   · from the countdown on (count, click, photo), or with a friend beside them — nothing restarts: the photo about to be taken (or just
     taken) also goes to their QR's page, and the screen says so. */
const RESTART_STATES = new Set(['reading', 'look', 'bloom', 'bless']);
function linkToSeat(Q, sx, text){ const hd = holderAt(sx), e0 = hd && flow.session.find(e => e.id === hd.id); if (!e0 || !Q || !Q.key) return false; const r0 = rec(e0.id);
  /* (Hayeon, 10 Dec 10:45: "생일QR 찍었으면 무조건 그 생일QR 정보가 나와야지, 얼굴 기억은 후순위") someone seated by face memory who shows a
     QR of their own is treated like a face-only visitor: their QR wins (a birthday QR restarts the visit with it) */
  if (r0.byFace && r0.Q && r0.Q.key === Q.key) return false;
  if ((!r0.byStill && !r0.byFace) || (r0.links || []).some(l => l.key === Q.key)) return false;
  // (QA 10 Dec, S35/S36) only a birthday QR restarts, and only when the holder is still seen, so the new seat is sure before the old visit
  // is dropped: a phone over the face used to end the visit with nobody seated
  if (RESTART_STATES.has(flow.state) && flow.session.length === 1 && text && Q.P && Q.P.chart && (seenNow().some(c => c.id === e0.id) || bodiesNow().some(c => c.id === e0.id))){ const ts = nowSec();
    try { if (blessFx.audio) blessFx.audio.pause(); } catch (_) {} blessFx.steps = []; blessFx.i = -1; blessFx.next = 0;
    flow.opReset(); V.delete(e0.id); passFx.used.delete(text); vision.facelessUntil = performance.now() + 8000; if (seatPass(Q, sx, ts, text)) return true; return false; }
  (r0.links ||= []).push({ key: Q.key, pass: Q.pass }); claimSaid = nowSec(); claimMsg = 'Your photo will go to your page too ✓'; return true; }
window.__link = (text, sx = W / 2) => linkToSeat(readQRText(text), sx, text);   // tests
window.__seatFace = (text, sx = W / 2) => { seatByFace = true; try { return seatPass(readQRText(text), sx, nowSec(), text); } finally { seatByFace = false; } };   // tests: a seat from face memory
function holderAt(sx, needEmb = false){ let holder = null, best = 1e9; for (const p of vision.people){ if (!p.present || !p.geo || (needEmb && !p.fidEmb)) continue; const [px] = toScreen(p.geo.cx, p.geo.cy), d = Math.abs(px - sx); if (d < best){ best = d; holder = p; } }
  return holder && best < W * .3 ? holder : null; }
function claimShot(Q, sx){ const t = nowSec(); if (!Q || !Q.key || !shots.length) return false;
  const holder = holderAt(sx, true); if (!holder) return false; const cos = (a, b) => { let s2 = 0; for (let i = 0; i < a.length; i++) s2 += a[i] * b[i]; return s2; };
  for (let i = shots.length - 1; i >= 0; i--){ const S = shots[i]; if (t - S.at > 900 || S.given.has(Q.key)) continue; const hit = S.embs.find(e => cos(e.emb, holder.fidEmb) >= .42); if (!hit) continue;
    S.given.add(Q.key); const vid = String(Date.now());
    cloudMod.then(m => { if (!m) return; m.sendPhoto(Q.key, S.blob, { hold: false, vid }); m.sendRecord(Q.key, m.buildRecord({ stem: hit.stem, name: hit.name, pass: Q.pass, byClothes: true, with: [], entered: false }), { hold: false, vid }); });
    claimSaid = t; claimMsg = 'Your photo is on your page now ✓'; return true; }
  return false; }
let claimSaid = -99, claimMsg = '';
window.__claim = (text, sx = W / 2) => claimShot(readQRText(text), sx);   // tests
function cloudPhoto(blob, people){ cloudMod.then(m => { if (m) for (const r of people) if (r.key) m.sendPhoto(r.key, blob, { hold: held(r), vid: vidOf(r) });
  if (m) for (const r of people) for (const l of r.links || []){ const vid = String(Date.now()); m.sendPhoto(l.key, blob, { hold: false, vid }); m.sendRecord(l.key, m.buildRecord({ stem: r.stem, name: displayName(r), pass: l.pass, byClothes: true, with: [], entered: false }), { hold: false, vid }); } }); }
let m0 = null; cloudMod.then(m => { m0 = m; });
function cloudRecord(r, entered){ if (!r || !r.key || !r.stem) return; const others = flow.session.map(e => rec(e.id)).filter(o => o !== r && o.stem);
  // the partner's name goes into your record only when they came with their own QR (they chose it, and were told)
  const withs = others.map(o => ({ name: o.byPass && !o.showQR ? displayName(o) : '', stem: o.stem, relation: m0 && m0.relationWord(relation(r.stem, o.stem), r.stem) }));
  cloudMod.then(m => { if (m) m.sendRecord(r.key, m.buildRecord({ stem: r.stem, name: displayName(r), pass: passOf(r), byClothes: !r.chart, with: withs, entered }), { hold: held(r), vid: vidOf(r) }); }); }
// the one QR (FLOW §2): a QR visitor already holds theirs, so none is drawn; anyone else gets their own link
function qrTextOf(r){ if (!r || !r.stem || (r.byPass && !r.showQR)) return null; if (!r.key) r.key = newKey(); const p = passOf(r); return p ? passUrl(QI.page, p, r.key) : null; }
const anyQR = () => flow.session.some(e => qrTextOf(rec(e.id)));
function takePhoto(){ photoDone = true; snapshot(true); sendPhoto(); }
// (20 Nov) the QR is shown right after the click, so the phone is told and gets a first photo (the camera alone) at once; the one with the aura replaces it
function sendPhoto(){
  const people = flow.session.map(e => rec(e.id)).filter(r => r.stem);
  for (const r of people) rememberFace(r);   // the face at the photo, the clearest look (every visitor, 9 Dec 21:33; memory only)
  if (!people.length) return;
  for (const r of people) tellPhone(r.code, { state: 'here', stem: r.stem, hanja: STEM[r.stem].hanja, spirit: STEM[r.stem].en, name: displayName(r), born: !!r.born, reason: reasonOf(r), chart: chartOut(r) });
  for (const r of people) if (!r.key){ r.key = newKey(); r.vid = String(Date.now()); }   // everyone read here has a record key (FLOW §2)
  if (!people.length) return;
  const k = Math.min(1, SHOT_MAX / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), strip = Math.round(Math.max(w, h) * .06);
  shotCv.width = w; shotCv.height = h + strip; const s = shotCv.getContext('2d');
  if (CONFIG.grade) s.filter = GRADE; s.drawImage(cv, 0, 0, w, h); s.filter = 'none';
  // QA 2 Dec: only the people being read stay in the photo — anyone else in the frame is covered by paper, so a bystander never goes to a stranger's page
  { const xs = people.map(r => { const p = personOf(r.id), G = p && geomOf(p); return G ? [G.cx - G.bw * 1.3, G.cx + G.bw * 1.3] : null; }).filter(Boolean);
    if (xs.length){ const l = Math.max(0, Math.min(...xs.map(v => v[0])) * k), r2 = Math.min(w, Math.max(...xs.map(v => v[1])) * k);
      s.fillStyle = 'rgba(246,244,239,.97)'; if (l > 0) s.fillRect(0, 0, l, h); if (r2 < w) s.fillRect(r2, 0, w - r2, h); } }
  s.fillStyle = '#F6F4EF'; s.fillRect(0, h, w, strip);
  s.textBaseline = 'middle'; s.fillStyle = INK; s.font = `italic ${strip * .5}px "Instrument Serif", Georgia, serif`; s.fillText(people.map(r => displayName(r)).join('  ·  '), strip * .4, h + strip / 2);
  s.textAlign = 'right'; s.font = `500 ${strip * .26}px "IBM Plex Mono", "Qi Title", monospace`; s.fillText('氣色 · ' + people.map(r => STEM[r.stem].hanja).join(' '), w - strip * .4, h + strip / 2);
  const keep = CONFIG.keepPhotos ? '&keep=1' : '';
  shotCv.toBlob(blob => { if (blob) keepShot(blob, people); if (blob) cloudPhoto(blob, people); if (blob && phoneBase) for (const r of people) fetch(`/api/photo?c=${r.code}&stem=${encodeURIComponent(r.stem)}${keep}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob }).catch(() => {}); }, 'image/jpeg', .86);
}

// ───────── words ─────────
const X = () => 90 * u, Y = y => H - (1920 - y) * u;
// the idle invitation's ghosts (Hayeon, 9 Nov 09:59): a soft, blurred human silhouette — one, then two — rushes up close to the screen and glows
// gently, so the screen itself shows what to do: come closer, alone or with someone.
let ghostCv = null;
function ghostShape(){ if (ghostCv) return ghostCv; const c = document.createElement('canvas'); c.width = 420; c.height = 760; const q = c.getContext('2d');
  q.filter = 'blur(18px)'; q.fillStyle = '#fff3e8';
  q.beginPath(); q.ellipse(210, 170, 78, 96, 0, 0, Math.PI * 2); q.fill();   // head
  q.beginPath(); q.moveTo(160, 268); q.lineTo(260, 268); q.quadraticCurveTo(395, 300, 400, 470); q.lineTo(400, 760); q.lineTo(20, 760); q.lineTo(20, 470); q.quadraticCurveTo(25, 300, 160, 268); q.fill();   // neck, shoulders, body
  return (ghostCv = c); }
function drawGhosts(g, ce, cyc, two, a){
  if (a <= 0) return; const img = ghostShape();
  const n = two ? 2 : 1;
  for (let i = 0; i < n; i++){
    const e = ce - i * .25, come = ease(Math.min(1, Math.max(0, e - .2) / 1.3)), far = 1 - come;   // 훅: far and small → close and large, quickly
    const sc = (.38 + .92 * come) * u * 1.25, w = img.width * sc, h = img.height * sc;
    const cx = W / 2 + (two ? (i ? 1 : -1) * (120 + 140 * come) * u : 0), base = H * (1.04 - .24 * far);
    const blink = .75 + .25 * Math.sin((ce - 1.6) * Math.PI * 1.1);   // a soft pulse once it has arrived
    const al = a * Math.min(1, come * 1.6) * (come > .98 ? blink : 1);
    g.save(); g.globalAlpha = .5 * al; g.filter = `blur(${Math.round(6 + far * 14)}px)`; g.drawImage(img, cx - w / 2, base - h, w, h);
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .16 * al; g.drawImage(img, cx - w / 2 + 6 * u, base - h + 6 * u, w, h); g.restore(); }
}
function drawWords(t, people){
  const st = flow.state, e = flow.t, fadeIn = d => ease(e / d), x = X(), pairN = flow.session.length > 1;
  if (st !== 'idle' && nowSec() - passFx.nextSaidAt < 5) mono(g, 'QR RECEIVED · YOU’RE NEXT — PLEASE WAIT A MOMENT', W / 2, 150 * u, 22 * u, .9 * clamp((5 - (nowSec() - passFx.nextSaidAt)) / .6), 'center');
  if (st !== 'idle'){ mono(g, 'THE COLOUR OF QI', 90 * u, 110 * u, 24 * u, .8); mono(g, 'everybody has their own aura', W - 110 * u, 110 * u, 20 * u, .6, 'right'); }   // (9 Dec 22:06: cut at the top right — TVs crop their edges) further in /* (Hayeon, 8 Dec 17:47: no words the flow doesn't need) no step counter */
  if (st === 'idle'){   // two invitations take turns (Hayeon, 9 Nov)
    const cyc = 6, k = Math.floor(e / cyc) % 2, ce = e % cyc, a = fadeIn(1) * ease(ce / .9) * (1 - ease((ce - cyc + .9) / .9));
    const [l1, sub] = k === 0 ? ['Come closer.', 'stand in front of the screen'] : ['Come with a friend.', 'stand close together — your auras meet'];
    const anyone = seenBodies > 0, n = seenFaces, word = ['', 'one', 'two', 'three', 'four', 'five'][Math.min(5, n)] || String(n);
    // (27 Nov 15:17, Hayeon: "카메라 화면 전체를 대기 때는 다 볼 수 있게") once someone is in the picture the title folds into one small line at the top, and the whole camera picture is theirs
    titleK += ((anyone ? 1 : 0) - titleK) * .06; titleCard(t, fadeIn(1.2) * Math.max(0, 1 - titleK * 2));   /* (QA 8 Dec) one after the other, never both */
    if (titleK > .5){ const al = fadeIn(1.2) * (titleK - .5) * 2; g.save(); g.globalAlpha = al; g.fillStyle = INK; g.font = `700 ${64 * u}px "Qi Title", "Noto Serif KR", serif`; g.fillText('氣色', 60 * u, 116 * u); g.restore(); mono(g, 'THE COLOUR OF QI', 214 * u, 92 * u, 22 * u, .8 * al); mono(g, 'everybody has their own aura', 214 * u, 122 * u, 18 * u, .6 * al); }
    if (!anyone && fieldK < .02) drawGhosts(g, ce, cyc, k === 1, a);   // with the aura ground on, the auras waiting there invite instead
    // the cue takes the place of the line (Hayeon, 9 Nov 12:55); one small line above it says what the camera sees
    const hint = !anyone ? [l1.toLowerCase().replace('.', '') + '  ·  ' + sub, a] : [n < seenBodies ? 'face the screen' : n > 1 ? 'two of you: one QR, then the other' : 'hold still a moment…', .85]   /* (9 Dec 14:56) one short line */;
    if (anyone && !qrHintOn) mono(g, hint[0], x + 4 * u, Y(1220), 28 * u, .8 * hint[1]);   // above the start cue (QA 2 Dec); nobody there: no line (Hayeon, 9 Dec 14:45: only what is needed)
    birthdayHead(t, fadeIn(1)); startCue(t, 1); drawDwell(1); }
  if (st === 'loop') birthdayHead(t, fadeIn(.8));
  if (st === 'loop'){ const beats = [['1', 'Show your QR —', 'or stay a while.'], ['2', 'Stand comfortably,', 'just as you are.'], ['3', 'Then step into the world', '— your aura goes first.']], L = flow.C.loop;
    const bi = Math.min(2, Math.floor(e / (L / 3))), be = e - bi * L / 3, a = ease(be / .6) * (1 - ease((be - L / 3 + .6) / .6)), [n, l1, l2] = beats[bi];
    mono(g, n + ' / 3', x + 4 * u, Y(1540), 22 * u, .6 * a); fitVoice(l1, x, Y(1640), 96 * u, a, 'left', W - x - 250 * u); fitVoice(l2, x, Y(1740), 96 * u, a * .9, 'left', W - x - 250 * u); }   /* (QA 8 Dec) never under the corner QR */
  if (st === 'noticed'){ const n = flow.session.length; voice(g, n > 1 ? `Hello, ${['', '', 'you two', 'you three', 'all four of you', 'all five of you'][Math.min(5, n)]}.` : 'Hello.', x, Y(1680), 120 * u, fadeIn(.6)); }
  // (7 Dec 21:23, Hayeon: the loop's lines were drawn over the QR card — "글자가 겹쳐보이는 이슈") during the 10 s loop its three lines take the card's place
  if (['noticed', 'mission', 'name', 'birth', 'pose'].includes(st) && flow.session.length > 1) seatMarks(t, st);
  if (st === 'mission'){ voice(g, 'Your aura is waking', x, Y(1600), 100 * u, fadeIn(.7)); voice(g, 'asleep in you.', x, Y(1700), 100 * u, fadeIn(1.1)); mono(g, 'we read it from the day you were born —', x + 4 * u, Y(1780), 22 * u, .65 * fadeIn(1.8)); mono(g, 'the five elements of your saju (五行)', x + 4 * u, Y(1814), 22 * u, .65 * fadeIn(2.1)); }
  const cur = flow.current(), nS = flow.session.length, who = nS > 1 && cur ? `${cur.no} of ${nS}  ·  ${cur.no === 1 ? 'on the left' : cur.no === nS ? 'on the right' : 'in the middle'}` : '';
  if (st === 'name'){ if (who) mono(g, who, x + 4 * u, Y(1500), 22 * u, .6); voice(g, 'What should we call you?', x, Y(1590), 76 * u, fadeIn(.5));
    voice(g, nameBuf, x, Y(1720), 120 * u, 1); g.font = `italic ${120 * u}px "Instrument Serif", Georgia, serif`; const w = g.measureText(nameBuf).width; if (Math.floor(t * 2) % 2) voice(g, '|', x + w + 6 * u, Y(1716), 110 * u, .55);
    g.fillStyle = 'rgba(20,24,36,.35)'; g.fillRect(x, Y(1748), 640 * u, Math.max(1, 2 * u)); mono(g, 'type your name  ·  enter ↵   (or just enter)', x + 4 * u, Y(1800), 20 * u, .5); }
  if (st === 'birth'){ if (who) mono(g, who, x + 4 * u, Y(1500), 22 * u, .6); voice(g, 'When were you born?', x, Y(1590), 76 * u, fadeIn(.5));
    const slots = 'YYYYMMDD', d = pad.digits, shake = padErr > 0 ? Math.sin(t * 50) * 10 * u * Math.min(1, padErr) : 0; let xx = x + shake;
    for (let i = 0; i < 8; i++){ const ch = d[i] || slots[i], on = !!d[i]; g.font = `500 ${76 * u}px "IBM Plex Mono", monospace`; g.globalAlpha = on ? .95 : .2; g.fillStyle = INK; g.fillText(ch, xx, Y(1730)); g.globalAlpha = 1;
      g.fillStyle = `rgba(20,24,36,${i === d.length ? .7 : .25})`; g.fillRect(xx, Y(1752), 44 * u, Math.max(1, 2 * u)); xx += (i === 3 || i === 5 ? 96 : 52) * u; }
    mono(g, padErr > 0 ? padErrText : pad.lunar ? 'lunar calendar  ·  L for solar' : 'year · month · day  ·  no birthday? press enter', x + 4 * u, Y(1810), 20 * u, padErr > 0 ? .8 : .5); }
  if (st === 'pose' && flow.session.some(s => s.missing > 0)){ const miss = flow.session.filter(s => s.missing > 0).map(s => s.no).join(' & ');
    voice(g, nS > 1 ? 'Step into the frame together —' : 'Step back into the frame —', x, Y(1620), 80 * u, fadeIn(.4)); mono(g, nS > 1 ? `waiting for ${miss}` : 'waiting for you', x + 4 * u, Y(1690), 22 * u, .6); }
  else if (st === 'pose' && closerK < .05){ voice(g, 'Stand comfortably —', x, Y(1620), 92 * u, fadeIn(.6)); voice(g, 'the way you feel', x, Y(1710), 92 * u, fadeIn(.9)); voice(g, 'most like yourself.', x, Y(1800), 92 * u, fadeIn(1.2)); }
  if (st === 'count'){ const n = 3 - Math.floor(e), k = e % 1; voice(g, String(Math.max(1, n)), x, Y(1760), 220 * u, (1 - k * .6) * .9); mono(g, 'hold still', x + 150 * u, Y(1740), 22 * u, .5); }
  // (Hayeon, 16:06) reading two people's chemistry: STAND CLOSER, large, until they do — hoping the two come nearer
  if (flow.mode === 'two' && flow.session.length === 2 && ['pose', 'count'].includes(st)){   // QA 2 Dec: not over the reveal's words
    const two = flow.session.map(s2 => people.find(P => P.id === s2.id)).filter(Boolean);
    const far = two.length === 2 ? closeness(two[0], two[1]) > PAIR.on : true; closerK = lerp(closerK, far ? 1 : 0, .06);
    if (closerK > .02 && st === 'count') mono(g, '→  closer  ←', W / 2, Y(1480), 30 * u, .9 * closerK, 'center');   // the big cue would sit on the 3-2-1
    else if (closerK > .02){ const br = .72 + .28 * Math.sin(t * 2.6), y = Y(1560);   // QA 2 Dec: below the bodies, not over the heads
      g.save(); g.globalAlpha = closerK * br; g.fillStyle = INK; g.textAlign = 'center'; g.shadowColor = 'rgba(246,244,239,.95)'; g.shadowBlur = 26 * u; g.font = `600 ${118 * u}px Inter, sans-serif`; g.letterSpacing = `${2 * u}px`;
      g.fillText('STAND', W / 2, y); g.fillText('CLOSER', W / 2, y + 122 * u); g.letterSpacing = '0px'; g.restore(); mono(g, '→   ←', W / 2, y + 190 * u, 40 * u, .7 * closerK * br, 'center'); mono(g, 'your auras meet when you do', W / 2, y + 236 * u, 22 * u, .7 * closerK, 'center'); }
    else if (closerK <= .02 && !far && (st === 'pose' || st === 'count')) mono(g, 'closer ✓', W / 2, Y(1560), 26 * u, .6, 'center'); }
  else closerK = 0;
  if (st === 'choose') drawChoose(t, e);
  if (st === 'reading') drawReading(t, e);
  if (st === 'photo') drawPhoto(t, e);
  if (st === 'read') drawRead(t, e);
  // (16:42, Hayeon) once the QR has appeared it stays, until they enter the world
  if (st === 'reveal' || st === 'meet' || st === 'read') keepQR(1);
  const revealed = people.filter(P => P.layers), pairLineOn = pairState.on && pairState.k > .5 && (st === 'card' || st === 'walk' || (st === 'reveal' && revealK() > .95));
  if (st === 'reveal'){ const r = revealK();
    if (!LIGHT && !pairLineOn && revealed.length && !(CONFIG.groupOrbs && flow.session.length > 1)) captions(revealed[0], r, t, 1);   // the light aura needs no callouts: the big reading follows
    const nk = ease((r - STAGES.name[0]) / (STAGES.name[1] - STAGES.name[0]));
    if (revealed.length === 1 && !pairLineOn){ const P = revealed[0], nm = displayName(P.r); if (nk > 0){ g.save(); g.beginPath(); g.rect(0, Y(1600), x + nk * 900 * u, 220 * u); g.clip(); g.font = `italic ${132 * u}px "Instrument Serif", Georgia, serif`; voice(g, nm, x, Y(1720), Math.min(132 * u, 132 * u * (W - x - 60 * u) / Math.max(1, g.measureText(nm).width)), 1); g.restore(); }   // a long automatic name shrinks to fit
      wrapVoice(whoLine(P.r), x, Y(1790), 40 * u, ease((r - .82) / .08) * .9, 'left', W - x - 340 * u); }
    else if (!pairLineOn) revealed.forEach(P => voice(g, displayName(P.r), clamp(P.cx, 160 * u, W - 160 * u), Y(1700), 92 * u, nk, 'center'));
  }
  // QA 2 Dec: the words stay below the hips (no lift onto the chest); "walk this way" is always on; the rotating line sits above it, beside the QR or photo
  const YL = y => Y(y), endQR = anyQR(), colW = W - 2 * x - (pairN ? 0 : endQR ? 400 * u : 310 * u);
  if (pairLineOn && st === 'reveal'){ const [l1] = pairState.line || [''], mw = W - 2 * x - (anyQR() ? 260 * u : 0); wrapVoice(l1, x, YL(1560), 66 * u, pairState.k, 'left', mw); }
  if (st === 'card' || st === 'walk' || st === 'cool'){ const a = st === 'card' ? fadeIn(.8) : st === 'walk' ? 1 : 1 - ease(e / flow.C.cool);
    const arrow = CONFIG.worldSide === 'left' ? '←' : '→', walkY = pairN && endQR ? Y(1830) : Y(1800);
    /* (Hayeon, 9 Dec 15:20, the photo QR held while they stand there) in the Aurascope's own flow the card says only what to do: scan, then walk on */
    if (st !== 'cool' && flow.passMode && !q.has('card')){ const ka = a * ease((nowSec() - endAt) / .6), mw = endQR ? W - x - 470 * u : W - 2 * x;
      wrapVoice(endQR ? (pairN ? 'Scan to keep your photos.' : 'Scan to keep your photo.') : 'Your photo is on your page.', x, Y(1560), 64 * u, ka, 'left', mw);
      wrapVoice('Then walk on — your aura goes into the world.', x, Y(1700), 38 * u, .9 * ka, 'left', mw); }
    else if (st !== 'cool'){ const T = nowSec() - endAt, per = 5, side = Math.floor(T / per) % 2, maxW = pairN ? W - 2 * x : colW;
      const k = a * clamp(Math.min((T % per) / .6, (per - T % per) / .6)), top = pairN && endQR ? Y(1400) : Y(1500);
      if (pairN && endQR){}   // two QR codes on screen: only the codes and the way to walk (the names would sit behind the tiles)
      else if (side === 0){
        if (pairLineOn){ const [l1] = pairState.line || ['']; wrapVoice(l1, x, top + 30 * u, 56 * u, k * pairState.k, 'left', maxW); }
        else if (!pairN && revealed.length === 1){ const r1 = revealed[0].r, nm = displayName(r1); g.font = `italic ${84 * u}px "Instrument Serif", Georgia, serif`;
          voice(g, nm, x, top + 40 * u, Math.min(84 * u, 84 * u * maxW / Math.max(1, g.measureText(nm).width)), k);
          wrapVoice(whoLine(r1), x, top + 104 * u, 36 * u, .9 * k, 'left', maxW); }
        else revealed.forEach(P => { voice(g, displayName(P.r), clamp(P.cx, 170 * u, W - 170 * u), top + 40 * u, 64 * u, k, 'center'); mono(g, `${P.r.stem}${ELHZ[EL(P.r.stem)]}  ·  ${SPIRIT[P.r.stem]}`, clamp(P.cx, 170 * u, W - 170 * u), top + 84 * u, 22 * u, .8 * k, 'center'); });
      } else {
        // the quest (Hayeon, 20 Nov: "find someone with water aura, who will help you grow up")
        const qs = flow.session.map(e => rec(e.id)).filter(r => r.stem).map(r => ({ r, q: questOf(r.stem, r.chart, r.code || String(r.id)) }));
        mono(g, pairN ? 'WHO TO MEET IN THE WORLD' : 'WHO TO MEET IN THE WORLD', x + 4 * u, top, 22 * u, .8 * k);
        if (qs.length === 1){ const yb = wrapVoice(qs[0].q.line, x, top + 60 * u, 56 * u, k, 'left', maxW); wrapVoice(qs[0].q.why, x, yb + 46 * u, 34 * u, .85 * k, 'left', maxW); }
        else { let yy = top + 44 * u; for (const { r, q } of qs){ mono(g, displayName(r).toUpperCase(), x + 4 * u, yy, 20 * u, .7 * k); yy = wrapVoice(q.line, x, yy + 44 * u, 40 * u, k, 'left', maxW) + 26 * u; } } }
      // always on: where to go (QA: visitors were not told to leave)
      /* (Hayeon, 8 Dec 17:23: the screens are not side by side — no big arrow) only the small line; leaving is the colour wash */ void arrow;
      mono(g, endQR ? (pairN ? 'scan your QRs first (30 min)' : 'scan your QR first (30 min)') : (pairN ? 'your photos are on your pages' : 'your photo is waiting on your page'), x + 4 * u, walkY + 44 * u, 22 * u, .85 * a); }
    if (avK > .05 && st !== 'cool') mono(g, pairN ? 'YOUR AURAVATARS  ·  MOVE — THEY MOVE WITH YOU' : 'YOUR AURAVATAR  ·  MOVE — IT MOVES WITH YOU', W / 2, 168 * u, 22 * u, .85 * avK * a, 'center');
    if (st === 'cool' && !pairLineOn){ voice(g, 'Your aura is in the world now.', x, Y(1620), 64 * u, a); voice(g, 'Come back with a friend.', x, Y(1700), 64 * u, a * .85); }
    const show = flow.session.map(e => rec(e.id)).filter(r => r.stem && !r.sent);
    if (show.length === 1){ const r1 = show[0], qs = 340 * u;
      if (qrTextOf(r1)) drawQRAt(r1, W - 70 * u - qs, H - 120 * u - qs, qs, a);
      else polaroid(W - 210 * u, H - 330 * u, 250 * u, a, .045, displayName(r1)); }   // a QR visitor: the photo, which is on their page now
    else show.forEach((r, i) => drawCode(r, i, show.length, a));
  }
}
// QA 2 Dec: square modules, dark on white, a quiet zone — scannable at 1–1.5 m
const QR_OPT = { dark: '#141824', light: '#fff', dots: false };
function drawCode(r, i, n, a){
  const txt = qrTextOf(r); if (!txt) return;
  const size = (n > 1 ? 260 : 340) * u, c = ST[r.stem];
  if (!r.qr || r.qr.size !== Math.round(size) || r.qr.txt !== txt){ const q2 = document.createElement('canvas'); const qo = QR_OPT; let okq = false; try { drawQR(q2, txt, size, qo); okq = true; } catch (_) { okq = qrLinkOK && drawQRLink(q2, txt, size, qo) !== false; } if (!okq) return; r.qr = { cv: q2, size: Math.round(size), txt }; }
  const P = personOf(r.id), G = P && geomOf(P), xc = n > 1 && G ? G.cx : W - 262 * u + size / 2, x = clamp(xc - size / 2, 30 * u, W - size - 30 * u), y = n > 1 ? H - 560 * u : H - 330 * u;
  g.globalAlpha = a; g.fillStyle = hsl(...lt(c[1], 8), .92); g.fillRect(x - 18 * u, y - 18 * u, size + 36 * u, size + 58 * u); qrRects.push([x - 26 * u, y - 52 * u, x + size + 26 * u, y + size + 66 * u]);
  g.drawImage(r.qr.cv, x, y, size, size);
  g.font = `500 ${16 * u}px "IBM Plex Mono", monospace`; g.fillStyle = INK; { const nm = displayName(r); g.fillText(/^Aura of /.test(nm) ? STEM[r.stem].hanja : `${STEM[r.stem].hanja}  ${nm.length > 12 ? nm.slice(0, 11) + '…' : nm}`, x, y + size + 28 * u); }   // QA: no cut-off name
  g.font = `500 ${15 * u}px "IBM Plex Mono", monospace`; g.globalAlpha = a * .75; g.fillText('YOUR QR', x - 18 * u, y - 30 * u); g.globalAlpha = 1;   // the save cue sits on the tile
}
// the reveal's captions (Hayeon, 9 Nov 12:57): each one appears beside the part of the aura it names, larger, and they stay — they pile up,
// so the screen can be read: the season is the whole background, 'where you come from' points at the lights above, and so on
function captions(P, r, t, a0){
  const rr = P.r, season = rr.chart ? SAJU.TERMS_PLAIN[rr.chart.term.i] : 'today’s season', v = H / 1920, nameK = ease((r - STAGES.name[0]) / .06), A = a0 * (1 - .55 * nameK);
  const fx = P.face ? P.face.x : P.cx, fy = P.face ? P.face.y : P.heart[1] - 300 * u, right = fx < W * .62, sx = right ? 1 : -1, al = right ? 'right' : 'left';   // the captions sit on the open side, flush to the edge
  const hand = (sx > 0 ? P.hands.R : P.hands.L) || P.hands.R || P.hands.L, by = P.band ? (P.band[0] + P.band[1]) / 2 : P.cx;
  const C0 = [
    ['veil', 'THE SEASON YOU WERE BORN INTO', season, X(), Y(205), 'left', null],
    ['above', 'ABOVE YOU', 'where you come from', W - 60 * u, Y(330), 'right', [by, 236 * v]],
    ['sides', 'AT YOUR SIDES', 'what stands closest to you', sx > 0 ? W - 60 * u : X(), P.heart[1] - 40 * u, sx > 0 ? 'right' : 'left', null],
    ['ground', 'BENEATH YOU', 'the ground you stand on', X(), Y(1440), 'left', [X() + 120 * u, H - 120 * u]],
    ['halo', 'AROUND YOUR HEAD', 'you — ' + (SPIRIT[rr.stem] || ''), sx > 0 ? W - 60 * u : X(), fy - 60 * u, al, [fx + sx * (P.face ? P.face.rx * 1.25 : 90 * u), fy - 20 * u]],
    ['hands', 'IN YOUR HANDS', 'what you show · what you need', sx > 0 ? W - 60 * u : X(), Math.max(P.heart[1] + 150 * u, hand ? hand[1] + 70 * u : 0), al, hand ? [hand[0] + sx * 30 * u, hand[1]] : null]];
  // cloud mode: the season, the branches and the self are all orbs around the person — the captions name those, not the screen's edges
  const C = (CONFIG.cloud || LIGHT) ? C0.filter(c => ['veil', 'sides', 'halo', 'hands'].includes(c[0])).map(c => c[0] === 'veil' ? [c[0], 'THE COLOURS AROUND YOU — THE SEASON YOU WERE BORN INTO', c[2], c[3], c[4], c[5], [fx - sx * (P.face ? P.face.rx * 2.6 : 200 * u), fy + 40 * u]]
    : c[0] === 'sides' ? [c[0], 'MIXED IN', 'what stands closest to you', c[3], c[4], c[5], [fx + sx * (P.bw || 300 * u) * .85, P.heart[1] - 60 * u]] : c) : C0;
  g.save(); g.shadowColor = 'rgba(246,244,239,.95)'; g.shadowBlur = 16 * u;
  for (const [k, lab, txt, tx, ty, align, to] of C){ const kk = A * ease((r - STAGES[k][0]) / .05); if (kk <= .01) continue;
    if (to){ g.shadowBlur = 0; g.strokeStyle = `rgba(20,24,36,${.35 * kk})`; g.lineWidth = Math.max(1, 1.4 * u); g.beginPath(); g.moveTo(tx + (align === 'left' ? -10 : 10) * u, ty - 14 * u); g.lineTo(to[0], to[1]); g.stroke(); dot(g, [40, 20, 20], to[0], to[1], 5 * u, .5 * kk, .6); g.shadowBlur = 16 * u; }
    mono(g, lab, tx, ty - 44 * u, 18 * u, .6 * kk, align); voice(g, txt, tx, ty, 46 * u, kk, align); }
  g.restore(); }
// (Hayeon, 8 Dec 17:52: "대기화면에서 뭘 해야 하는지 불분명 — '생년월일을 입력하면 당신의 아우라를 보여드립니다' 크게") the one thing to do, large,
// whenever the camera shows (the idle screen and its loop); the colour screen keeps no words
function birthdayHead(t, a){ const x = X(), mw = W - 2 * x; a *= 1 - scoreShow.k;   /* two people's chemistry takes the place */ fitVoice('Show your birthday QR', x, Y(1330), 96 * u, a, 'left', mw); fitVoice('or your face — see your aura.', x, Y(1426), 96 * u, a, 'left', mw); }   /* (9 Dec 14:56) what to do, then what it is */
// 'press space to start', breathing softly (Hayeon, 9 Nov 12:45: nothing starts by itself)
function startCue(t, a){ const y = Y(1560), x = X();   // QA: everything ends ≥ 80 px above the bottom edge
  /* (Hayeon, 9 Dec 14:45 → 14:56) one line under the action, large enough to read across the room; the corner QR says where a birthday QR comes from */
  fitVoice('Come with a friend — see your chemistry.', x, y, 54 * u, a, 'left', W - 2 * x - 260 * u);
  void nobodyAt; if (noCamera) mono(g, 'no webcam — check its USB cable (it connects by itself)', x + 4 * u, y + 70 * u, 22 * u, .8); }   /* for whoever runs the room */
// the title, floating high on the idle screen (Hayeon, 9 Nov 12:55): CLOSER as on the posters, the subtitle, the artist
let titleK = 0;
function titleCard(t, a){ if (a <= .01) return; const x = X(), bob = Math.sin(t * .55) * 7 * u, y = Y(330) + bob;
  /* (Hayeon, 9 Dec 14:56: "작게 쓴 글씨는 안 보이니까 — 컨셉상 필요한 것 말고는 중복 지우고 짧고 정확하게") the title, what it is, and nothing small:
     the Aurascope line, the three-line paragraph and the artist line are gone (the exhibition text carries them); every line on a white halo */
  g.save(); g.globalAlpha = a; g.fillStyle = INK;
  g.font = `700 ${168 * u}px "Qi Title", "Noto Serif KR", serif`; g.letterSpacing = `${6 * u}px`; haloText(g, '氣色', x - 4 * u, y - 58 * u, 168 * u);
  g.letterSpacing = '0px'; g.font = `600 ${44 * u}px Inter, "Qi Title", sans-serif`; haloText(g, '기색 · The Colour of Qi', x, y + 10 * u, 44 * u);
  g.font = `italic ${52 * u}px "Instrument Serif", Georgia, serif`; haloText(g, 'Everybody has their own aura.', x, y + 90 * u, 52 * u); g.restore(); }
// each seat's number floats above its head while there are two or more: bright for the one being asked, faint for the others
// whose turn it is (Hayeon, 9 Nov 13:50): the orb of the person being asked lights up — a pop of warm yellow-green — the others stay pale;
// the seat's number sits in the orb
const TURN = [[72, 92, 58], [62, 96, 70], [84, 80, 46]]; let turnId = null, turnAt = -99;
function seatOrbs(P, ts){ const cur = flow.current(); if ((cur && cur.id) !== turnId){ turnId = cur && cur.id; turnAt = ts; }
  for (const e of flow.session){ const p = P.find(x => x.id === e.id); if (!p || !p.crown) continue; const [x, y] = orbAt(p, ts), on = cur === e, miss = e.missing > 0 ? .35 : 1;
    if (on){ const pk = ts - turnAt, pop = 1 + .55 * Math.exp(-pk * 6) * Math.sin(Math.min(pk * 14, Math.PI)), c = TURN;   // 'ppyong': it springs in
      dot(g, lt(c[1], 6), x, y, 56 * u * 3.2 * pop, .4 * miss, .02); plumbCol(x, y, c, miss, 1.35 * pop, ts); }
    else plumbCol(x, y, null, (e.done ? .8 : .5) * miss, e.done ? 1.05 : .95, ts); } }
function seatMarks(t, st){ const cur = flow.current(), ts = nowSec();
  for (const e of flow.session){ const p = personOf(e.id), G = geomOf(p); if (!G || !G.crown) continue; const on = cur ? cur === e : true, a = (on ? .95 : .5) * (e.missing > 0 ? .3 : 1);
    const [ox, oy] = orbAt(G, ts); voice(g, String(e.no), ox, oy + 16 * u, (on && cur ? 54 : 40) * u, a, 'center');
    if (e.done) mono(g, 'ready', ox, oy + 96 * u, 18 * u, .6, 'center'); } }
// ───────── 2 Dec (Hayeon): the blessing — after the signal the aura comes in as a swarm of blurred lights ("아우라가 수많은 빛의공의 합"),
// then a warm voice and its captions tell you who you are, where your side of the sky is, who is cheering for you, what keeps you and
// what you can do — "너만의 아우라야" — then one photo, and the walk. The same for a QR and for standing still; two people get their own script.
const blessFx = { steps: [], i: -1, next: 0, idx: null, audio: null, lineAt: 0, hello2: false, swarm: new Map() };
window.__blessFx = blessFx;   // tests only
fetch('assets/bless/index.json').then(r => r.ok ? r.json() : null).then(j => { blessFx.idx = j; }).catch(() => {});
const lineSec = id => (blessFx.idx && blessFx.idx[id] && blessFx.idx[id].sec) || Math.max(1.2, (BLESS_LINES[id] || '').length / 14);
function say(id){ try { if (blessFx.audio) blessFx.audio.pause(); const a = new Audio(`assets/bless/${id}.m4a`); a.volume = clamp(CONFIG.soundVolume ?? .7); a.play().catch(() => {}); blessFx.audio = a; } catch (_) {}
  return lineSec(id); }
const sessRecs = () => flow.session.map(e => rec(e.id)).filter(r => r.stem);
function blessOnState(st){ const n = flow.session.length;
  if (st === 'reading'){ blessFx.hello2 = n > 1; say(n > 1 ? 'hello2' : 'hello'); }
  else if (st === 'bless'){ const rs = sessRecs(), rel = rs.length > 1 && m0 ? m0.relationWord(relation(rs[0].stem, rs[1].stem), rs[0].stem) : null;
    blessFx.steps = blessing(rs, rel); blessFx.i = -1; blessFx.next = nowSec() + .45; }
  else if (st === 'count') say(n > 1 ? 'photo2' : 'photo');
  else if (st === 'card') say(n > 1 ? 'walk2' : 'walk');
  else if (st === 'idle' || st === 'cool'){ blessFx.swarm.clear(); } }
function blessTick(){ const st = flow.state, t = nowSec();
  if (st === 'reading' && flow.passMode && flow.session.length > 1 && !blessFx.hello2){ blessFx.hello2 = true; say('hello2'); }   // the friend joined
  if (st !== 'bless') return;
  if (t < blessFx.next) return;
  if (blessFx.i < blessFx.steps.length - 1){ const s = blessFx.steps[++blessFx.i], marker = s.id === 'left' || s.id === 'right', last = blessFx.i === blessFx.steps.length - 1;
    blessFx.lineAt = t; blessFx.next = t + say(s.id) + (marker ? .1 : last ? 1.1 : .3); if (s.id.startsWith('av')) blessFx.next = Math.max(blessFx.next, t + 4); }   /* (Hayeon, 9 Dec 15:20: the Auravatar was hardly seen) it stays at least 4 s */   /* (8 Dec 17:47) tighter: was 1.8 / .62 */
  else if (flow.t >= (blessFx.steps.length < 2 ? 3.5 : 0)) flow.blessDone = true; }   /* one line (no birthday): 3.5 s for the aura to gather (was 6) */   // (21:32) one line (no birthday): the aura still has 6 s to gather around them before the photo
// the swarm: each person's aura arrives as ~64 blurred balls flying out from the heart along curved paths, slowing as they land, and
// staying on as a light drift (the aura IS these balls). With two people, a slow stream of balls crosses between them while the voice speaks of both.
// 2 Dec 23:55 (Hayeon: "빛공 먼저 뿅뿅뿅뿅 나타나고 마지막에 블러안개가 슈우 채워지면"): the lights pop into place one by one — nearest the
// heart first, spiralling outward, each with a small overshoot, a bright core and a soft pluck — and only when they are all there does the
// blurred mist (the round aura) fill in behind them. The lights stay on afterwards, drifting: the aura is these lights.
const POP_END = .62;   // share of the bloom the popping takes; the mist fills the rest
// (7 Dec 21:22, Hayeon: "그 사이 동작감지 아우라 인간형상의 에스테틱이 대기화면과 덜 일치") each light of the aura is now one of the idle
// screen's aura orbs: a deep heart, the body colour, a ring of another spirit, a translucent rim, a small warm light, grain — in three sizes
const ORB_SPR = new Map();
function orbSprite(core, body, ring){ const key = core.join() + '|' + body.join() + '|' + ring.join(); let c = ORB_SPR.get(key); if (c) return c;
  const N = 160, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), m = N / 2;
  const q = x.createRadialGradient(m, m, 0, m, m, m), C = (k, a) => hsl(...k, a);
  q.addColorStop(0, C(core, 1)); q.addColorStop(.16, C(core, 1)); q.addColorStop(.44, C(body, 1)); q.addColorStop(.56, C(body, .95));
  q.addColorStop(.74, C(ring, .7)); q.addColorStop(.86, C(ring, .45)); q.addColorStop(1, C(ring, 0));
  x.fillStyle = q; x.fillRect(0, 0, N, N);
  const w = x.createRadialGradient(m, m, 0, m, m, N * .06); w.addColorStop(0, hsl(core[0], core[1], Math.min(core[2] + 22, 78), .7)); w.addColorStop(1, hsl(core[0], core[1], Math.min(core[2] + 22, 78), 0));   /* (8 Dec 08:53) the light heart takes its own colour, never a white point */ x.fillStyle = w; x.fillRect(0, 0, N, N);
  const d = x.getImageData(0, 0, N, N), r = rng(N + core[0]); for (let i = 0; i < d.data.length; i += 4){ if (!d.data[i + 3]) continue; const n = (r() - .5) * 26; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  x.putImageData(d, 0, 0); ORB_SPR.set(key, cv); return cv; }
function orbDraw(sp, x, y, R, a){ if (a <= .003 || R <= 0) return; const k = g.globalAlpha; g.globalAlpha = clamp(a) * k; g.drawImage(sp, x - R, y - R, R * 2, R * 2); g.globalAlpha = k; }
function swarmOf(p){ let S = blessFx.swarm.get(p.id); if (S) return S; const r = rng(p.id * 977 + S_SEED++), R0 = p.bw || 220 * u;
  const cols = [...paletteOf(p.r), ...energiesOf(p.r).map(e => e.c)], N = 44; S = [];
  const av = avColors(p.r), ringsOf = [av[2], av[3], av[1]];
  for (let i = 0; i < N; i++){ const a = r() * TAU, rr = .22 + .78 * Math.pow(r(), .8), tier = r(), big = tier < .16;
    const sp = orbSprite(i % 4 === 3 ? av[2] : av[0], i % 4 === 3 ? av[1] : av[1], ringsOf[i % 3]);
    S.push({ sp, a, rr, size: (big ? 70 + r() * 40 : tier < .5 ? 32 + r() * 22 : 13 + r() * 12) * u, c: cols[(i * 7 + (r() * 3 | 0)) % cols.length], ph: r() * TAU, vs: .35 + r() * .6, core: r() < .45, o: rr + (a / TAU) * .18 + r() * .08 }); }
  S.sort((x, y) => x.o - y.o); S.forEach((b, i) => { b.at = .12 + (i / S.length) * .88; b.i = i; });   // inner first, then outward in a loose spiral
  blessFx.swarm.set(p.id, S); return S; }
let S_SEED = 1;
const bez = (a, c, b, q) => [(1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * c[0] + q * q * b[0], (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * c[1] + q * q * b[1]];
const popEase = q => q >= 1 ? 1 : 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2);   // back-out: a little past full size, then settle
function drawSwarm(P, ts){ const st = flow.state, C = flow.C, bl = flow.session.length > 1 ? C.bloomPair : C.bloom, popLen = bl * POP_END;
  const T = st === 'bloom' ? flow.t : bl + (st === 'bless' ? flow.t : 30);
  const rev = P.filter(p => p.r && p.r.stem && flow.entry(p.id)); if (!rev.length) return;
  const cur = st === 'bless' ? blessFx.steps[blessFx.i] : null;
  g.save();
  for (const p of rev){ const [cx, cy, rx, ry] = auraBox(p, 1), S = swarmOf(p), idx = rev.indexOf(p), speaking = cur && rev.length > 1 && cur.who === idx, dim = rev.length > 1 && cur && cur.who >= 0 && !speaking;
    for (const b of S){ const t0 = b.at * popLen, q = clamp((T - t0) / .3); if (q <= 0) continue;
      if (!b.popped && st === 'bloom'){ b.popped = true; if (b.i % 3 === 0) snd(A => A.UI.pop(p.r.stem, b.i / 3 | 0)); }   // 뿅 — a pluck every third light, so it sings rather than rattles
      const drift = clamp((T - t0 - .3) / 2), x = cx + Math.cos(b.a) * rx * .6 * b.rr + Math.sin(ts * b.vs + b.ph) * 12 * u * drift, y = cy + Math.sin(b.a) * ry * .54 * b.rr + Math.cos(ts * b.vs * .8 + b.ph) * 14 * u * drift;
      let px = x, py = y; const f = p.face; if (f){ const dx = (px - f.x) / (f.rx * 1.45), dy = (py - f.y) / (f.ry * 1.35), d = Math.hypot(dx, dy); if (d < 1){ const k2 = 1 / Math.max(d, .2); px = f.x + dx * k2 * f.rx * 1.45; py = f.y + dy * k2 * f.ry * 1.35; } }   // no light on a face
      const sc = popEase(q), settle = clamp((T - popLen) / (bl - popLen + .001));   // once the mist is in, the lights soften into it
      const a = (q < 1 ? .95 * q : .9 - .55 * settle) * (speaking ? 1.25 : dim ? .7 : 1);
      orbDraw(b.sp, px, py, b.size * sc * (speaking ? 1.1 : 1), a * .92);
      if (q < 1) dot(g, [0, 0, 100], px, py, b.size * .35 * (1 - q) + 3 * u, .7 * (1 - q), .15); } }   // the pop's flash   // a bright core in some of them
  // two people: a slow stream of their lights crossing, stronger while the voice speaks of them together
  if (rev.length > 1 && (st === 'bless' || st === 'count')){ const [A, B] = rev, ha = A.heart || [A.cx, A.cy], hb = B.heart || [B.cx, B.cy], R0 = Math.max(A.bw || 0, B.bw || 0) || 220 * u;
    const both = !cur || cur.who < 0, k = (st === 'count' ? .5 : both ? 1 : .45) * ease(clamp((T - bl) / 1.2)), ctl = [(ha[0] + hb[0]) / 2, Math.min(ha[1], hb[1]) - R0 * 1.1];
    const ca = paletteOf(A.r), cb = paletteOf(B.r);
    for (let j = 0; j < 18; j++){ const fw = j % 2 === 0, ph = ((ts * .32 + j / 18) % 1), [x, y] = fw ? bez(ha, ctl, hb, ph) : bez(hb, [ctl[0], ctl[1] + R0 * .5], ha, ph);
      dot(g, (fw ? ca : cb)[j % 4], x, y, (14 + 12 * Math.sin(j * 1.7)) * u, .55 * Math.sin(ph * Math.PI) * k, .05); } }
  g.restore(); }
/* (Hayeon, 9 Dec 12:08: "this is your aura 할 때 and your auravatar! + 아우라바타 화면 중앙 아래쪽에 뿅 — 월드 속 아우라바타랑 같다는 게
   매치가 안 돼서") with the line "And this is your Auravatar!" each visitor's Auravatar — the same figure the world and the phone page
   draw (js/figure.js) — pops up in the lower middle of the screen with a small burst of their colours, and stays until the photo countdown. */
const avPopF = new Map();
function drawAvPop(ts){ const st = flow.state; if (!flow.passMode || st !== 'bless') return; const ss = sessRecs(); if (!ss.length) return;
  if (st === 'bless'){ const cur = blessFx.steps[blessFx.i]; if (!cur || !cur.id.startsWith('av')) return; if (blessFx.avAt == null || blessFx.avSess !== blessFx.steps) { blessFx.avAt = blessFx.lineAt; blessFx.avSess = blessFx.steps; } }
  const since = nowSec() - blessFx.avAt, out = 1;
  const n = ss.length, S = (n > 1 ? 210 : 250) * u, feet = Y(1530);
  ss.forEach((r, i) => { if (!r.stem) return; const key = r.id + ':' + r.stem; let F = avPopF.get(key); if (!F){ F = figureOf({ stem: r.stem, chart: r.chart || null }, 7); if (avPopF.size > 40) avPopF.clear(); avPopF.set(key, F); } if (!F) return;
    const t0 = since - i * .18, p = clamp(t0 / .55); if (p <= 0) return;
    const back = 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2), grow = Math.max(.01, p < 1 ? back : 1), cx = n > 1 ? W * (i ? .7 : .3) : W / 2;
    // the burst: a ring of small lights in the spirit's colours, flying out and fading
    const c = ST[r.stem], b = clamp(t0 / 1.1); if (b < 1) for (let j = 0; j < 14; j++){ const a = j / 14 * TAU + i, d = S * (.25 + 1.1 * ease(b)); dot(g, c[j % 2] || c[0], cx + Math.cos(a) * d, feet - S * .55 + Math.sin(a) * d * .8, S * .06 * (1 - b), .9 * (1 - b) * out, .2); }
    g.save(); g.globalAlpha = out; dot(g, c[0], cx, feet - S * .5, S * 1.05 * grow, .28 * out, .05);
    try { drawBody(g, F, cx, feet, S, ts, { grow }); } catch (_) {} g.restore(); }); }

// the captions of the blessing, below the bodies: the line being spoken, the one before it faint above, a small label, and where it is going
function drawBlessWords(){ const st = flow.state; if (!flow.passMode) return; const x = X(), mw = W - 2 * x, ss = sessRecs(); if (!ss.length) return;
  if (st === 'bloom'){ const k = clamp(flow.t / .8) * clamp((flow.C.bloom - flow.t) / .6 + .4); mono(g, ss.length > 1 ? 'YOUR AURAS ARE COMING' : 'YOUR AURA IS COMING', x + 4 * u, Y(1600), 24 * u, .9 * k); return; }
  if (st === 'count'){ voice(g, ss.length > 1 ? 'One photo, together.' : 'Let’s keep this moment — one photo.', x, Y(1490), 52 * u, ease(flow.t / .5)); return; }
  if (st !== 'bless') return; const cur = blessFx.steps[blessFx.i]; if (!cur) return;
  const r0 = ss[0], label = ss.length > 1 ? 'TWO AURAS · LEFT AND RIGHT' : r0.chart ? `READ FROM YOUR BIRTHDAY · ${r0.stem}${ELHZ[EL(r0.stem)]} · BORN IN ${seasonOfTerm(r0.chart.term.i).toUpperCase()}` : `YOUR AURA · ${r0.stem}${ELHZ[EL(r0.stem)]}`;
  const avNow = cur.id.startsWith('av'); if (!avNow) mono(g, label, x + 4 * u, Y(1470), 20 * u, .85);   // the Auravatar stands there (drawAvPop)
  const k = ease((nowSec() - blessFx.lineAt) / .45), prev = blessFx.steps.slice(0, blessFx.i).reverse().find(s => s.id !== 'left' && s.id !== 'right');
  if (prev && !avNow && cur.id !== 'left' && cur.id !== 'right') wrapVoice(prev.text, x, Y(1530), 30 * u, .38 * k + .1, 'left', mw);
  const own = cur.id.startsWith('own') || cur.id.startsWith('av'), marker = cur.id === 'left' || cur.id === 'right';
  if (marker) voice(g, cur.text, x, Y(1610), 44 * u, k);
  else wrapVoice(cur.text, x, Y(own ? 1640 : 1610), (own ? 74 : 54) * u, k, 'left', mw);
  // who it is about, for two: a small word above that person's head
  if (ss.length > 1 && cur.who >= 0){ const e = flow.session[cur.who], pp = e && personOf(e.id), G = pp && geomOf(pp);
    if (G) mono(g, cur.who === 0 ? 'YOU, ON THE LEFT' : 'YOU, ON THE RIGHT', G.face.x, G.face.y - G.face.ry * 2.1, 22 * u, .9 * k, 'center'); }
  // where the voice is: one small dot a line
  const n = blessFx.steps.filter(s => s.id !== 'left' && s.id !== 'right').length, at = blessFx.steps.slice(0, blessFx.i + 1).filter(s => s.id !== 'left' && s.id !== 'right').length;
  for (let i = 0; i < n; i++){ g.fillStyle = `rgba(20,24,36,${i < at ? .8 : .22})`; g.beginPath(); g.arc(W - x - (n - 1 - i) * 18 * u, Y(1470) - 6 * u, 4 * u, 0, TAU); g.fill(); } }

// (7 Dec 21:09, Hayeon: "슬롯머신 돌릴 때처럼 디디디디 — 너무 경박스런 사운드는 X — 여러 색깔 아주 짧게 지나가다가 멈추면서 내 아우라") while the
// aura is read, a soft light behind each person runs through the ten spirits' colours, slowing down, and stops on theirs; each colour is a
// small, quiet note of that spirit (C pentatonic: 宮 C 土, 商 D 金, 角 E 木, 徵 G 火, 羽 A 水; yang low, yin high), the last one held.
const ROLL_HZ = { 木: 329.63, 火: 392.0, 土: 261.63, 金: 293.66, 水: 440.0 };
let rollAC = null;
function rollNote(stem, last){ try { rollAC = rollAC || new (window.AudioContext || window.webkitAudioContext)(); const ac = rollAC, t = ac.currentTime, yin = STEM_ORDER.indexOf(stem) % 2 === 1;
    const f = ROLL_HZ[EL(stem)] * (yin ? 2 : 1), o = ac.createOscillator(), o2 = ac.createOscillator(), gn = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2; lp.type = 'lowpass'; lp.frequency.value = 2200;
    const v = (last ? .16 : .06) * clamp(CONFIG.soundVolume ?? .7), len = last ? 1.6 : .09;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v, t + .008); gn.gain.exponentialRampToValueAtTime(.0005, t + len);
    o.connect(gn); o2.connect(gn); gn.connect(lp); lp.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + len + .05); o2.stop(t + len + .05); } catch (_) {} }
function makeRoll(stem, t0){ const seq = [], times = []; let x = 0, k = 0, prev = null; const N = 16;
  for (let i = 0; i < N; i++){ let s; do { s = STEM_ORDER[Math.floor(Math.random() * 10)]; } while (s === prev || (i === N - 1 ? false : s === stem && i > N - 4)); if (i === N - 1) s = stem;
    seq.push(s); times.push(t0 + x); prev = s; x += .05 + .33 * Math.pow(i / (N - 1), 2.2); k++; }
  return { seq, times, i: -1 }; }
const rollCv = document.createElement('canvas'), rollG = rollCv.getContext('2d');
function drawRoll(P, ts){ if (rollCv.width !== W || rollCv.height !== H){ rollCv.width = W; rollCv.height = H; } rollG.setTransform(1, 0, 0, 1, 0, 0); rollG.clearRect(0, 0, W, H); let any = false;
  for (const x of P){ const r = x.r; if (!r || !r.stem) continue; if (!r.roll) r.roll = makeRoll(r.stem, ts + .15);
    const R_ = r.roll; let i = -1; for (let j = 0; j < R_.seq.length; j++) if (ts >= R_.times[j]) i = j;
    if (i < 0) continue; if (i !== R_.i){ R_.i = i; rollNote(R_.seq[i], i === R_.seq.length - 1); }
    const s = R_.seq[i], c = ST[s], last = i === R_.seq.length - 1, since = ts - R_.times[i], h = x.heart || [x.cx, x.cy], bw = x.bw || 220 * u;
    const pulse = last ? 1 + .06 * Math.exp(-since * 3) : 1, a = last ? Math.min(1, .55 + since) * .62 : .5;
    dot(rollG, c[0], h[0], h[1], bw * 1.7 * pulse, a, .05); dot(rollG, c[1] || c[0], h[0], h[1], bw * 1.05 * pulse, a * .8, .08); any = true; }
  if (!any) return; clearFaces(rollG, P, 1); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(rollCv, 0, 0); g.restore(); }   // never over a face
function revealK(){ const st = flow.state;
  if (flow.passMode){ const C = flow.C;   // the new path: the swarm brings the aura in, the blessing lets the other energies arrive one by one
    if (st === 'bloom'){ const bl = flow.session.length > 1 ? C.bloomPair : C.bloom, t0 = bl * POP_END; return flow.t < t0 ? 0 : .62 * Math.pow(ease((flow.t - t0) / (bl - t0)), 1.6); }   // the mist only after the lights
    if (st === 'bless') return .62 + .58 * clamp(flow.t / 7);
    if (['count', 'click', 'photo', 'card', 'walk', 'cool'].includes(st)) return 1.2; }
  if (st === 'reveal') return flow.t / (flow.session.length > 1 ? flow.C.revealPair : flow.C.reveal); if (['meet', 'read', 'card', 'walk', 'cool'].includes(st)) return 1.2; return 0; }
const lk = name => { const r = revealK(), [a, b] = STAGES[name]; return ease((r - a) / (b - a)); };

// ───────── 20 Nov (Hayeon): the waiting screen — each person's own colour, particles, and a line that mixes when two stand close ─────────
const idleFx = { parts: [], hues: new Map(), links: new Map() };
function idleHue(id){ let h = idleFx.hues.get(id); if (h == null){ const used = [...idleFx.hues.values()].slice(-3); do { h = Math.floor(Math.random() * 360); } while (used.some(x => Math.min(Math.abs(x - h), 360 - Math.abs(x - h)) < 50) && Math.random() < .95); idleFx.hues.set(id, h); if (idleFx.hues.size > 40) idleFx.hues.delete(idleFx.hues.keys().next().value); } return h; }
const idleCol = h => [[h, 92, 56], [h, 96, 70], [h, 74, 86]];
const hueMix = (a, b) => { const x = Math.cos(a * Math.PI / 180) + Math.cos(b * Math.PI / 180), y = Math.sin(a * Math.PI / 180) + Math.sin(b * Math.PI / 180); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
const inFace = (x, y, faces) => faces.some(f => { const dx = (x - f.x) / (f.rx * 1.25), dy = (y - f.y) / (f.ry * 1.3); return dx * dx + dy * dy < 1; });
// (7 Dec 21:44, Hayeon: "생년월일 없이 앞에 서면 — 아우라 측정보다는 얼굴에 따라 감지된 랜덤 아우라가 얼굴 주위 효과로 · 친구가 옆에 서도 · 5명 정도까지")
// everyone in the picture wears an aura chosen from their face (and clothes) — faceStem — settled after a moment so it does not flicker,
// drawn as the idle screen's orbs around the head (a halo behind and a few small orbs drifting), never over a face
function idleStemOf(p){ const v = vision.people.find(q => q.id === p.id) || p; if (v.fidStem) return v.fidStem; if (v.idleStem) return v.idleStem;
  const st = faceStem(v); if (st && v.faceN >= 30) v.idleStem = st; return st || STEM_ORDER[((p.id || 0) * 7) % 10]; }
const haloCv = document.createElement('canvas'), haloG = haloCv.getContext('2d');
// (8 Dec 00:33, Hayeon: "생년월일 없이 감지된 사람도 가능하면 전신 다 빛공이 꾸며주게 · 멀리 서서 전신 보일 때도") light orbs along the whole body:
// shoulders, arms, hands, hips — and the legs, which the pose model doesn't give, carried down from the hips by the torso's length to the
// bottom of the screen. The orbs drift around each joint; their size follows the body, so a far, small person gets small orbs.
function bodyPoints(p, R){ const vp = personOf(p.id); if (!vp || !vp.kp) return []; const fw = vision.fw || 1, fh = vision.fh || 1;
  const k = n => { const a = vp.kp[n]; if (!a || a.v < .4) return null; return toScreen(a.x * fw, a.y * fh); };
  const ls = k('lsh'), rs = k('rsh'); if (!ls || !rs) return [];
  const sw = Math.hypot(ls[0] - rs[0], ls[1] - rs[1]) || R * 2, sh = [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2];
  let lh = k('lhip'), rh = k('rhip'); if (!lh || !rh){ lh = [ls[0], ls[1] + sw * 1.45]; rh = [rs[0], rs[1] + sw * 1.45]; }
  const hp = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2], torso = Math.max(sw, hp[1] - sh[1]), out = [];
  const add = (q, w) => { if (q) out.push([q[0], q[1], w]); };
  add(ls, 1); add(rs, 1); add(k('lel'), .8); add(k('rel'), .8); add(k('lwr'), .7); add(k('rwr'), .7); add(lh, .9); add(rh, .9);
  add([(sh[0] * 2 + hp[0]) / 3, (sh[1] * 2 + hp[1]) / 3], 1.15); add([(sh[0] + hp[0] * 2) / 3, (sh[1] + hp[1] * 2) / 3], 1.05);   // the trunk
  for (const [h, sd] of [[lh, 1], [rh, -1]]) for (let i = 1; i <= 6; i++){ const y = h[1] + torso * .36 * i; if (y > H + R) break; add([h[0] + sd * sw * .04 * i, y], .85 - i * .05); }   // the legs, down to the floor
  return out.map(([x, y, w]) => [x, y, w * Math.max(R * .9, sw * .42)]); }
function bodyOrbs(p, big, small, R, k, ts){ const pts = bodyPoints(p, R);
  pts.forEach(([x, y, s], i) => { const ph = i * 1.7 + p.id, dx = Math.sin(ts * .5 + ph) * s * .35, dy = Math.cos(ts * .43 + ph * 1.3) * s * .3, sz = s * (1.0 + .15 * Math.sin(ts * .9 + ph));
    haloG.globalAlpha = .55 * k; haloG.drawImage(big, x + dx - sz, y + dy - sz, sz * 2, sz * 2);
    const an = ts * (.35 + (i % 4) * .05) + ph, r2 = s * .9, s2 = s * (.22 + .1 * (i % 3));
    haloG.globalAlpha = .85 * k; haloG.drawImage(i % 2 ? small : big, x + Math.cos(an) * r2 - s2, y + Math.sin(an) * r2 * .8 - s2, s2 * 2, s2 * 2); }); }
/* (Hayeon, 9 Dec 10:04: "얼굴 보이면서 아우라일 때 이미 전신 아우라가 되도록 팔다리 몸통 팔로우하는 아우라 공이랑 이펙트를 기존 무드에 맞게") during the
   reading itself the whole body wears the aura: orbs in the person's own colours on the shoulders, elbows, wrists, hips and trunk,
   following every move, with small lights circling them — under the reading's own light, never over a face */
function drawVisitBody(P, ts, k){ const live = P.filter(p => p.r && p.r.stem && p.heart && p.face); if (!live.length || k <= .01) return;
  if (haloCv.width !== W || haloCv.height !== H){ haloCv.width = W; haloCv.height = H; } haloG.setTransform(1, 0, 0, 1, 0, 0); haloG.clearRect(0, 0, W, H);
  for (const p of live){ const av = avColors({ stem: p.r.stem }), R = Math.max(p.face.rx, p.face.ry), big = orbSprite(av[0], av[1], av[2]), small = orbSprite(av[1], av[0], av[3]);
    bodyOrbs(p, big, small, R, k, ts);
    /* (Hayeon, 9 Dec 10:24: "팔(손)에 있는 빛공들은 천간 다른 오행들로") the hands hold the chart's other elements: the year's and the month's
       stems when their element is not the self's (else what feeds the self) — one in each hand, the biggest light stays the self's */
    { const vp = personOf(p.id), fw = vision.fw || 1, fh = vision.fh || 1, ch = p.r.chart, me = SAJU.stemEl(p.r.stem), others = [];
      if (ch && ch.pillars) for (const k2 of ['month', 'year']){ const st2 = ch.pillars[k2] && ch.pillars[k2][0]; if (st2 && SAJU.stemEl(st2) !== me && !others.includes(st2)) others.push(st2); }
      const feed = Object.keys(SAJU.GEN).find(e => SAJU.GEN[e] === me); while (others.length < 2) others.push(STEM_OF_EL[{ wood: '木', fire: '火', earth: '土', metal: '金', water: '水' }[others.length ? SAJU.GEN[me] : feed]] || p.r.stem);
      ['lwr', 'rwr'].forEach((n, i) => { const a2 = vp && vp.kp && vp.kp[n]; if (!a2 || a2.v < .4) return; const [x, y] = toScreen(a2.x * fw, a2.y * fh), oc = avColors({ stem: others[i] }), sp = orbSprite(oc[0], oc[1], oc[2]), sz = R * (.62 + .08 * Math.sin(ts * 1.4 + i * 2));
        haloG.globalAlpha = .95 * k; haloG.drawImage(sp, x - sz, y - sz, sz * 2, sz * 2);
        for (let j = 0; j < 4; j++){ const an = ts * 1.1 + j * TAU / 4 + i, r2 = sz * 1.05, s3 = sz * .2; haloG.globalAlpha = .8 * k; haloG.drawImage(orbSprite(oc[1], oc[0], oc[3]), x + Math.cos(an) * r2 - s3, y + Math.sin(an) * r2 * .8 - s3, s3 * 2, s3 * 2); } }); }
    const pts = bodyPoints(p, R);   // a few sparks drifting up from the hands and the trunk
    pts.forEach(([x, y, s0], i) => { if (i % 2) return; for (let j = 0; j < 3; j++){ const ph = ((ts * .35 + j / 3 + i * .17) % 1), sx = x + Math.sin(ts * 1.3 + i + j * 2) * s0 * .5, sy = y - ph * s0 * 2.2;
      haloG.globalAlpha = .7 * k * Math.sin(ph * Math.PI); const r2 = s0 * .12; haloG.drawImage(j % 2 ? big : small, sx - r2, sy - r2, r2 * 2, r2 * 2); } }); }
  clearFaces(haloG, live, 1); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(haloCv, 0, 0); g.restore();
  /* (9 Dec 10:24: "볼터치가 일지 컬러로") a blush on each cheek in the day branch's element (日支); with no birthday, the self's own colour */
  for (const p of live){ const f = p.face, ch = p.r.chart, br = ch && ch.pillars && ch.pillars.day && ch.pillars.day[1], el = br ? SAJU.BR_EL[br] : SAJU.stemEl(p.r.stem);
    const col = ST[STEM_OF_EL[{ wood: '木', fire: '火', earth: '土', metal: '金', water: '水' }[el]] || p.r.stem][0], c2 = [col[0], Math.min(90, col[1] + 10), Math.min(80, col[2] + 12)];
    for (const sgn of [-1, 1]) dot(g, c2, f.x + sgn * f.rx * .46, f.y + f.ry * .3, f.rx * .26, .3 * k, .12); } }
function drawFaceAuras(P, ts){ const live = P.filter(p => p.shimmer > 0 && p.face); if (!live.length) return;
  if (haloCv.width !== W || haloCv.height !== H){ haloCv.width = W; haloCv.height = H; } haloG.setTransform(1, 0, 0, 1, 0, 0); haloG.clearRect(0, 0, W, H);
  for (const p of live){ const stem = idleStemOf(p), av = avColors({ stem }), f = p.face, R = Math.max(f.rx, f.ry), k = Math.min(1, p.shimmer);
    const big = orbSprite(av[0], av[1], av[2]), small = orbSprite(av[1], av[0], av[3]), bob = Math.sin(ts * 1.1 + p.id) * 6 * u;
    const ka = haloG.globalAlpha; haloG.globalAlpha = .85 * k; haloG.drawImage(big, f.x - R * 3.1, f.y - R * 3.1 + bob, R * 6.2, R * 6.2);
    for (let i = 0; i < 7; i++){ const an = ts * (.25 + i * .03) + i * 0.9 + p.id, rr = R * (1.9 + .5 * Math.sin(ts * .7 + i)), sz = R * (.22 + .14 * ((i * 37) % 5) / 5);
      haloG.globalAlpha = .9 * k; haloG.drawImage(i % 2 ? small : big, f.x + Math.cos(an) * rr * 1.1 - sz, f.y + Math.sin(an) * rr - sz, sz * 2, sz * 2); }
    bodyOrbs(p, big, small, R, k, ts);
    haloG.globalAlpha = ka; }
  clearFaces(haloG, live, 1); { const S = IDLE_QR_PX * u, m = 60 * u; haloG.save(); haloG.globalCompositeOperation = 'destination-out'; haloG.filter = `blur(${Math.round(18 * u)}px)`; haloG.fillStyle = '#000'; haloG.fillRect(W - m - S - 480 * u, H - m - S - 110 * u, S + 500 * u, S + 130 * u); haloG.restore(); }   /* (QA 8 Dec) no light over the corner QR, so phones can scan it */
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(haloCv, 0, 0); g.restore(); }
// (21:44, Hayeon: "화면에 잡힌 사람끼리의 궁합 점수가 우측 하단에 퍼센티지로 연하게 (계속 바뀌면)") everyone in the picture, two or more: their
// spirits' relation sets the score (合 the highest, 沖 the lowest), standing closer raises it, and it breathes a little; one number for all
const REL_SCORE = { '合': 93, '生': 84, '比和': 76, '剋': 63, '沖': 57 }; let chemShown = 0, chemK = 0;
function chemistryNow(live, ts){ let sum = 0, n = 0;
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++){ const a = idleStemOf(live[i]), b = idleStemOf(live[j]); let base = 70;
    try { const r = relation(a, b); base = REL_SCORE[r.type] ?? (r.rank <= 2 ? 88 : 70); } catch (_) {}
    const near = clamp(1 - (closeness(live[i], live[j]) - 1) / 3); sum += base + 7 * near + 3 * Math.sin(ts * .8 + i * 1.3 + j * 2.1); n++; }
  return n ? clamp(sum / n, 1, 99) : 0; }
/* (Hayeon, 9 Dec 08:04: "두 명 같이 서거나 같이 QR 보여줬을 때 궁합 점수처럼 퍼센티지로 + 상호작용 이펙트 화려하게 — 기운 섞이는 거, 상생 주는 거,
   상극 주는 거") two people: their score, large, between them below the faces, counting up when it first shows; under it what their
   relation does, in words. Waiting (from the colours they wear) and during a pair visit (from their birthdays). */
const STEM_OF_EL = { '木': '甲', '火': '丙', '土': '戊', '金': '庚', '水': '壬' };
function stemOfP(p){ return (p.r && p.r.stem) || idleStemOf(p); }
function pairInfo(A, B){ const a = stemOfP(A), b = stemOfP(B), key = a + b + (A.r && A.r.chart ? 'c' : '') + (B.r && B.r.chart ? 'c' : '');
  if (A._pi && A._pi.key === key && A._pi.with === B.id) return A._pi.v;
  let rel = null; try { rel = relation(a, b); } catch (_) {}
  const v = { a, b, rel, score: pairScore(a, b, A.r && A.r.chart, B.r && B.r.chart, rel) }; A._pi = { key, with: B.id, v }; return v; }
let scoreShow = { k: 0, at: 0, key: '', n: 0 };
function drawPairScore(pair, ts, on){ scoreShow.k = clamp(scoreShow.k + (on ? .04 : -.06)); if (scoreShow.k <= .01 || !pair){ if (!on) scoreShow.key = ''; return; }
  const [A, B] = pair, info = pairInfo(A, B), key = A.id + ':' + B.id + ':' + info.score; if (key !== scoreShow.key){ scoreShow = { k: scoreShow.k, at: ts, key, n: 0, rang: false }; }
  const up = ease((ts - scoreShow.at) / 1.8), n = Math.round(info.score * up), a = ease(scoreShow.k);
  if (n > scoreShow.n && up < 1 && n % 7 === 0){ try { AURA_SOUND.tick && AURA_SOUND.tick(); } catch (_) {} } scoreShow.n = n;
  const x = (A.heart[0] + B.heart[0]) / 2, faceLow = Math.max(A.face ? A.face.y + A.face.ry : A.heart[1], B.face ? B.face.y + B.face.ry : B.heart[1]), y = Math.max(faceLow + 170 * u, (A.heart[1] + B.heart[1]) / 2 + 60 * u);
  const ca = ST[info.a] ? ST[info.a][0] : [40, 80, 60], cb = ST[info.b] ? ST[info.b][0] : [200, 80, 60];
  dot(g, ca, x - 70 * u, y - 40 * u, 190 * u, .5 * a, .04); dot(g, cb, x + 70 * u, y - 40 * u, 190 * u, .5 * a, .04);   // the two colours behind the number
  dot(g, [44, 30, 96], x, y - 30 * u, 230 * u, .55 * a, .1);
  mono(g, 'CHEMISTRY', x, y - 150 * u, 20 * u, .75 * a, 'center');
  /* (Hayeon, 9 Dec 14:45: "두 사람 케미 계산 다 하고 나서 퍼센티지 밝게 빛나게 — 계산 끝났다는 표시로") when the count lands: a flash of light
     behind the number, a ring of sparks in both colours flying out, then the number keeps a bright, breathing glow */
  const done = ts - scoreShow.at - 1.8, lit = done > 0 ? clamp(done / .35) : 0, flash = done > 0 ? Math.exp(-done * 2.2) : 0, breathe = .75 + .25 * Math.sin(ts * 3);
  if (done > 0 && !scoreShow.rang){ scoreShow.rang = true; try { AURA_SOUND.tick && AURA_SOUND.tick(); } catch (_) {} }
  if (lit > 0){ dot(g, [46, 95, 72], x, y - 30 * u, (330 + 220 * flash) * u, (.7 * breathe + .3 * flash) * lit * a, .1); dot(g, [48, 90, 90], x, y - 30 * u, 230 * u, (.85 + .15 * flash) * lit * a, .25); dot(g, [44, 40, 100], x, y - 30 * u, 150 * u, lit * a, .4);
    if (done < 1.6){ const k = ease(done / 1.6); for (let j = 0; j < 22; j++){ const an = j / 22 * TAU, d = (120 + 320 * k) * u; dot(g, j % 2 ? ca : cb, x + Math.cos(an) * d, y - 30 * u + Math.sin(an) * d * .75, (14 - 10 * k) * u, .95 * (1 - k) * a, .35); } } }
  g.save(); g.globalAlpha = a; g.fillStyle = INK; g.textAlign = 'center'; g.font = `italic ${170 * u}px "Instrument Serif", Georgia, serif`;
  if (lit > 0){ g.shadowColor = `rgba(255,214,90,${lit})`; g.shadowBlur = (60 + 60 * flash) * u; g.fillText(`${n}%`, x, y + 20 * u); g.fillText(`${n}%`, x, y + 20 * u); g.shadowBlur = (20 + 20 * flash) * u; g.shadowColor = `rgba(255,255,255,${lit})`; }
  g.fillText(`${n}%`, x, y + 20 * u); g.restore();
  const line = info.rel && info.rel.text ? info.rel.text.en : ''; if (line) fitVoice(line, x, y + 84 * u, 46 * u, a * ease((ts - scoreShow.at - 1.2) / .8), 'center', W - 120 * u); }
function chemPair(live){ if (live.length < 2) return null; let best = null, bc = 1e9;
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++){ const c = closeness(live[i], live[j]); if (c < bc){ bc = c; best = live[i].heart[0] <= live[j].heart[0] ? [live[i], live[j]] : [live[j], live[i]]; } }
  return best; }
function drawChemistry(P, ts){ const live = P.filter(p => p.shimmer > 0 && p.face && p.heart); drawPairScore(chemPair(live), ts, live.length >= 2); }
function drawChemistryOld(P, ts){ const live = P.filter(p => p.shimmer > 0 && p.face), on = live.length >= 2;
  chemK = clamp(chemK + (on ? .03 : -.05)); if (chemK <= .01) return; if (on){ const v = chemistryNow(live, ts); chemShown += (v - chemShown) * (chemShown ? .04 : 1); }
  const x = W - 60 * u, y = H - 60 * u - IDLE_QR_PX * u - 40 * u, a = .5 * ease(chemK);
  mono(g, live.length > 2 ? `CHEMISTRY OF ${live.length}` : 'CHEMISTRY', x, y - 64 * u, 18 * u, a, 'right');
  g.save(); g.globalAlpha = a; g.fillStyle = INK; g.textAlign = 'right'; g.font = `italic ${64 * u}px "Instrument Serif", Georgia, serif`; g.fillText(`${Math.round(chemShown)}%`, x, y); g.restore(); }
// (21:44, Hayeon: "대기화면에서는 생년월일 입력하세요 페이지 QR이 상시로, 투명 배경으로 우측 하단에 작게") the visitor page's QR, ink on nothing
const IDLE_QR_PX = 150; let idleQR = null;
function idleQRCanvas(){ if (idleQR) return idleQR; const c = document.createElement('canvas'); try { if (!drawQRLink(c, QI.page, IDLE_QR_PX * 2, { dark: 'rgba(20,24,36,.82)', light: 'rgba(0,0,0,0)', minCell: 3 })) return null; } catch (_) { return null; } return (idleQR = c); }
function drawIdleQR(){ const c = idleQRCanvas(); if (!c || window.__idleOn || window.__idleFlash || flow.state !== 'idle' || flow.t < 1.5) return;   /* (Hayeon, 9 Dec 15:02: after the photo it came too early, over the last words) only on the waiting screen, a moment after it settles */   /* (QA 8 Dec) the quiet screen shows its own QR: never two */ const S = IDLE_QR_PX * u, x = W - 60 * u - S, y = H - 60 * u - S;
  /* (Hayeon, 9 Dec 14:45: "우측 하단 생일 QR코드에 흰 아우라 배경 — 잘 보이게 · 멘트는 write down your birthday here!!!") a soft white aura
     behind the code, so it stands out of any picture and scans well; the line above it in the voice, larger */
  const cx = x + S / 2, cy = y + S / 2, br = .9 + .1 * Math.sin(nowSec() * 1.6);
  dot(g, [40, 30, 99], cx, cy, S * 1.05 * br, .55, .05); dot(g, [40, 25, 99], cx, cy, S * .78, .92, .45);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .95; g.drawImage(c, x, y, S, S); g.restore();
  /* (Hayeon, 9 Dec 15:20: "write down your birthday here! 을 은은하게 반짝이며 크기가 커졌다 작아졌다 살짝 — 사람들이 찍어 보고 싶게") the line breathes
     (±5 %), and a few small lights twinkle around it and the code */
  const tt = nowSec(), sc = 1 + .05 * Math.sin(tt * 2.1), tx = x + S + 20 * u, ty = y - 34 * u, TW = 430 * u;
  for (let j = 0; j < 7; j++){ const ph = (tt * .45 + j * .37) % 1, tw = Math.sin(ph * Math.PI), sx = tx - TW * ((j * .61) % 1) - 10 * u, sy = ty - 34 * u + ((j * 37) % 5) * 14 * u;
    dot(g, [44, 95, 70 + (j % 3) * 8], sx, sy, (5 + 4 * (j % 2)) * u * tw, .85 * tw, .4); dot(g, [48, 30, 100], sx, sy, 2 * u * tw, tw, .6); }
  g.save(); g.translate(tx, ty - 10 * u); g.scale(sc, sc); g.fillStyle = INK; g.textAlign = 'right'; g.font = `${30 * u}px "Instrument Serif", Georgia, serif`; g.shadowColor = `rgba(255,236,170,${.55 + .4 * Math.sin(tt * 2.1)})`; g.shadowBlur = 22 * u; g.fillText('write down your birthday here!!!', 0, 10 * u); g.shadowColor = 'rgba(255,252,245,.95)'; g.shadowBlur = 10 * u; g.fillText('write down your birthday here!!!', 0, 10 * u); g.restore(); }
/* (Hayeon, 8 Dec 17:52: "두 사람이 같이 화면 앞에 섰을 때 서로 가까이 갈수록 뭔가 연결되는 느낌 — 서로의 아우라 공이 섞이면서 막 교환되는 효과")
   the exchange: between every two people, balls of light leave each one's heart in their own colour, arc across and land in the
   other, taking on the colour they arrive in. Far apart: a few, slow. The closer they stand, the more and the faster; very close, a
   shared cloud turns between them in both colours mixed. Never across a face. Waiting in front of the screen and during a visit. */
const exK = new Map();
function exColour(p){ const r = p.r; if (r && r.stem && ST[r.stem]) return ST[r.stem][0]; return [idleHue(p.id), 88, 62]; }
function drawExchange(P, ts, dt){ const live = P.filter(p => p.heart && (p.out ?? 1) > .05); if (live.length < 2){ exK.clear(); return; }
  const faces = live.map(p => p.face).filter(Boolean), off = (x, y) => { let nf = 1; for (const f of faces){ const dx = (x - f.x) / (f.rx * 1.9), dy = (y - f.y) / (f.ry * 1.9); nf = Math.min(nf, clamp((Math.hypot(dx, dy) - .7) / .3)); } return nf; };
  const mix = (a, b, t) => { const q = Math.round(clamp(t) * 6) / 6, dh = ((b[0] - a[0] + 540) % 360) - 180; return [Math.round((a[0] + dh * q + 360) % 360), Math.round(lerp(a[1], b[1], q)), Math.round(lerp(a[2], b[2], q))]; };
  const seen = new Set();
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++){ const A = live[i], B = live[j], key = A.id + ':' + B.id; seen.add(key);
    const c = closeness(A, B), want = Math.max(clamp((3.4 - c) / 2.2), A.r && A.r.stem && B.r && B.r.stem ? .65 : 0),   /* a pair visit: always a full show */ k = exK.get(key) ?? 0, kk = k + (want - k) * Math.min(1, dt * 1.6); exK.set(key, kk); if (kk < .02) continue;
    const pa = A.heart, pb = B.heart, ca = exColour(A), cb = exColour(B), dx = pb[0] - pa[0], dy = pb[1] - pa[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    /* (9 Dec 08:04) the exchange takes the shape of their relation: 生 one gives, the light flows one way and the other fills up ·
       剋 one presses, quick straight darts that break into sparks · 合 the two turn into each other and become a third colour ·
       沖 both rush to the middle and burst apart · 比和 / the rest: an even trade, as before */
    const info = pairInfo(A, B), rel = info.rel || { type: '比和' }, T = rel.type, aFirst = rel.from === info.a;
    const N = Math.round(8 + 34 * kk), sp = (.16 + .5 * kk) * (T === '剋' ? 1.7 : 1), bow = L * (T === '剋' ? .08 : .32 - .12 * kk);
    const intoC = rel.into && STEM_OF_EL[rel.into] && ST[STEM_OF_EL[rel.into]] ? ST[STEM_OF_EL[rel.into]][0] : mix(ca, cb, .5);
    g.save();   /* source-over: on the light paper of the room, 'screen' washed them out */
    const m = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 - 30 * u];
    for (let n = 0; n < N; n++){ const ph = (ts * sp * (.8 + .4 * ((n * 7) % 5) / 4) + n / N) % 1, v = ease(ph), side = (n % 4 < 2 ? 1 : -1) * (.6 + .4 * ((n * 3) % 4) / 3);
      let from = n % 2; if (T === '生' || T === '剋') from = aFirst ? 0 : 1;   // one way only
      const s0 = from ? pb : pa, s1 = from ? pa : pb; let x, y, col, r = (13 + 20 * kk) * u * (.7 + .3 * Math.sin(ph * Math.PI)), al = Math.min(1, .45 + .6 * kk) * Math.pow(Math.sin(ph * Math.PI), .6);
      if (T === '合'){ const an = ph * TAU * 1.5 + n * 2.4 + (from ? Math.PI : 0), rr = (L * .55) * (1 - v * .85) + 20 * u;   // spiralling in, turning into the third colour
        x = m[0] + Math.cos(an) * rr; y = m[1] + Math.sin(an) * rr * .55; col = mix(from ? cb : ca, intoC, v); al = Math.min(1, .5 + .6 * kk) * (1 - Math.pow(v, 3) * .6); }
      else if (T === '沖'){ const half = Math.min(1, v * 2), out = Math.max(0, v * 2 - 1), bx = m[0], by = m[1];   // to the middle, then flung apart
        x = lerp(s0[0], bx, ease(half)) + nx * side * out * L * .5; y = lerp(s0[1], by, ease(half)) + ny * side * out * L * .5 - out * 60 * u; col = from ? cb : ca;
        if (out > 0 && out < .25) dot(g, [44, 95, 82], bx, by, (40 + 90 * out) * u, .5 * (1 - out * 4) * kk * off(bx, by), .2); }
      else { const bx = (s0[0] + s1[0]) / 2 + nx * bow * side, by = (s0[1] + s1[1]) / 2 + ny * bow * side - 40 * u * kk * (T === '剋' ? .2 : 1);
        x = (1 - v) * (1 - v) * s0[0] + 2 * (1 - v) * v * bx + v * v * s1[0]; y = (1 - v) * (1 - v) * s0[1] + 2 * (1 - v) * v * by + v * v * s1[1];
        col = T === '生' || T === '剋' ? (from ? cb : ca) : (from ? mix(cb, ca, v) : mix(ca, cb, v));
        if (T === '剋' && ph > .86){ const q = (ph - .86) / .14; for (let sk = 0; sk < 5; sk++){ const an = sk * TAU / 5 + n; dot(g, lt(col, 22), s1[0] + Math.cos(an) * q * 70 * u, s1[1] + Math.sin(an) * q * 70 * u, 6 * u, (1 - q) * kk * off(s1[0], s1[1]), .5); } } }
      al *= off(x, y); dot(g, col, x, y, r * 2.2, al * .45, .05); dot(g, col, x, y, r, al, .3); dot(g, lt(col, 18), x, y, r * .35, al, .5); }
    if (T === '生'){ const rc = aFirst ? pb : pa, cc = aFirst ? ca : cb, pul = .5 + .5 * Math.sin(ts * 3);   // the one being fed fills with the giver's colour
      dot(g, cc, rc[0], rc[1], (80 + 70 * kk + 20 * pul) * u, (.25 + .3 * kk) * off(rc[0], rc[1]), .04); }
    if (kk > .55 || (T === '合' && kk > .3)){ const kc = ease((kk - (T === '合' ? .3 : .55)) / .45), mc = T === '合' ? intoC : mix(ca, cb, .5);   // very close: one cloud, both colours
      dot(g, mc, m[0], m[1], L * .55 * kc + 60 * u, .32 * kc * off(m[0], m[1]), .04);
      for (let n = 0; n < 14; n++){ const an = ts * (.7 + (n % 3) * .25) * (n % 2 ? 1 : -1) + n * TAU / 14, rr = (L * .28 + 30 * u) * (.5 + .5 * ((n * 5) % 7) / 6), x = m[0] + Math.cos(an) * rr, y = m[1] + Math.sin(an) * rr * .6;
        dot(g, n % 2 ? ca : cb, x, y, (10 + 8 * ((n * 3) % 4) / 3) * u, .8 * kc * off(x, y), .25); } }
    g.restore(); }
  for (const key of [...exK.keys()]) if (!seen.has(key)) exK.delete(key); }
function drawIdle(P, ts, dt){
  drawIdleQR();
  if (!CONFIG.still){ drawFaceAuras(P, ts); drawExchange(P, ts, dt); drawChemistry(P, ts); return; }
  drawExchange(P, ts, dt);
  const live = P.filter(p => p.shimmer > 0 && p.crown), faces = live.map(p => p.face).filter(Boolean), orb = new Map();
  for (const p of live){ const [x, y] = orbAt(p, ts); orb.set(p.id, [x, y - 30 * u]); }
  // close pairs: a line between their orbs that blends their colours; the orbs lean toward each other
  const seen = new Set();
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++){ const a = live[i], b = live[j], key = a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id; seen.add(key);
    const near = closeness(a, b) < 2.1, k = clamp((idleFx.links.get(key) || 0) + (near ? dt / .7 : -dt / 1.2)); idleFx.links.set(key, k); }
  for (const key of [...idleFx.links.keys()]) if (!seen.has(key)) idleFx.links.delete(key);
  for (const [key, k] of idleFx.links){ if (k <= 0) continue; const [ia, ib] = key.split('-').map(Number), A = live.find(p => p.id === ia), B = live.find(p => p.id === ib); if (!A || !B) continue;
    const pa = orb.get(A.id), pb = orb.get(B.id), lean = 40 * u * ease(k); const dx = pb[0] - pa[0], dy = pb[1] - pa[1], L = Math.hypot(dx, dy) || 1;
    pa[0] += dx / L * lean; pa[1] += dy / L * lean; pb[0] -= dx / L * lean; pb[1] -= dy / L * lean;
    const ha = idleHue(A.id), hb = idleHue(B.id), hm = hueMix(ha, hb), sag = 70 * u, mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2 + sag;
    const gr = g.createLinearGradient(pa[0], pa[1], pb[0], pb[1]); gr.addColorStop(0, hsl(ha, 92, 60, .9)); gr.addColorStop(.5, hsl(hm, 96, 62, 1)); gr.addColorStop(1, hsl(hb, 92, 60, .9));
    g.save(); g.globalAlpha = ease(k); g.strokeStyle = gr; g.lineCap = 'round';
    g.lineWidth = 26 * u; g.filter = `blur(${Math.round(10 * u)}px)`; g.beginPath(); g.moveTo(pa[0], pa[1]); g.quadraticCurveTo(mx, my + sag * .3, pb[0], pb[1]); g.stroke(); g.filter = 'none';
    g.lineWidth = 5 * u; g.beginPath(); g.moveTo(pa[0], pa[1]); g.quadraticCurveTo(mx, my + sag * .3, pb[0], pb[1]); g.stroke(); g.restore();
    // motes travel from both ends and take the mixed colour as they pass the middle
    for (let n = 0; n < 16; n++){ const v = (ts * .35 + n / 16) % 1, from = n % 2, t2 = from ? 1 - v : v, qx = (1 - t2) * (1 - t2) * pa[0] + 2 * (1 - t2) * t2 * mx + t2 * t2 * pb[0], qy = (1 - t2) * (1 - t2) * pa[1] + 2 * (1 - t2) * t2 * (my + sag * .3) + t2 * t2 * pb[1];
      const hh = v < .5 ? (from ? hb : ha) : hm; dot(g, [hh, 96, 66], qx, qy, 7 * u, .9 * ease(k) * Math.sin(v * Math.PI), .3); }
    dot(g, [hm, 96, 64], mx, (my + pa[1] + pb[1]) / 3 + sag * .25, 110 * u * ease(k), .5 * ease(k), .04); }
  // particles: born at each body's edge in its own colour, rising and fading
  for (const p of live){ const h = idleHue(p.id), E = p.edge, n = Math.min(4, Math.floor(Math.random() + 28 * dt * p.shimmer)), f = p.face;   // (27 Nov 15:16, Hayeon: "대기에서 너무 아우라가 나오는 거 아냐? 얼굴 주변 아우라가 쎄니까 끊기고 잘려") fewer, fainter, and none born around the head
    for (let i = 0; i < n && idleFx.parts.length < 240; i++){ let x, y, vx, vy;
      if (E && E.length){ const e = E[(Math.random() * E.length) | 0]; if (f && e[1] < f.y + f.ry * 1.7 && Math.abs(e[0] - f.x) < f.rx * 2.6) continue; x = e[0] + e[2] * 14 * u; y = e[1] + e[3] * 14 * u; vx = e[2] * 26 * u; vy = e[3] * 20 * u - 30 * u; }
      else { const an = Math.random() * TAU, rr = (p.bw || 200 * u) * (.7 + Math.random() * .5); x = p.cx + Math.cos(an) * rr; y = p.cy + Math.sin(an) * rr * 1.5; vx = Math.cos(an) * 18 * u; vy = -30 * u; }
      idleFx.parts.push({ x, y, vx, vy, life: 0, max: 1.4 + Math.random() * 1.6, h: (h + (Math.random() - .5) * 26 + 360) % 360, r: (3 + Math.random() * 6) * u }); } }
  for (let i = idleFx.parts.length - 1; i >= 0; i--){ const q = idleFx.parts[i]; q.life += dt; if (q.life > q.max){ idleFx.parts.splice(i, 1); continue; }
    q.vy -= 22 * u * dt; q.vx *= .99; q.x += q.vx * dt + Math.sin(ts * 2 + i) * 6 * u * dt; q.y += q.vy * dt;
    let nf = 1; for (const f of faces){ const dx = (q.x - f.x) / (f.rx * 2.1), dy = (q.y - f.y) / (f.ry * 2.1); nf = Math.min(nf, clamp((Math.hypot(dx, dy) - .62) / .38)); }   // nothing crosses a face, and what drifts near one thins out instead of being cut
    if (nf <= 0) continue; const k = q.life / q.max, a = Math.sin(Math.min(1, k) * Math.PI); dot(g, [q.h, 94, 64], q.x, q.y, q.r * (1 + k * .6), .5 * a * nf, .3); }
  // the orbs, bigger, in the person's own colour
  for (const p of live){ const [x, y] = orb.get(p.id); plumbCol(x, y, idleCol(idleHue(p.id)), Math.min(1, p.shimmer), 1.75, ts); }
}

// ───────── 20 Nov: the photo, shown after the click (a polaroid next to the QR), then again with the aura ─────────
const snapCv = document.createElement('canvas'); let snapPending = false, snapAt = -99, snapHasAura = false;
function snapshot(aura = false){   // a 4:5 crop of the screen around the faces, as it is now
  const w = Math.min(W, H * .8), h = w * 1.25, x = (W - w) / 2, y = Math.max(0, Math.min(H - h, H * .06));
  snapCv.width = 640; snapCv.height = 800; const s = snapCv.getContext('2d'); if (CONFIG.grade) s.filter = GRADE; s.drawImage(cv, x, y, w, h, 0, 0, 640, 800); s.filter = 'none';
  if (!aura) snapAt = nowSec(); snapHasAura = aura; }
function polaroid(cx, cy, w, a, rot, label, dev = 1){
  if (a <= 0 || !snapCv.width) return; const ih = w * 1.25, pad = w * .05, bot = w * .2, fw = w + pad * 2, fh = ih + pad + bot; qrRects.push([cx - fw * .56, cy - fh * .56, cx + fw * .56, cy + fh * .56]);
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(rot); g.shadowColor = 'rgba(20,24,36,.32)'; g.shadowBlur = 40 * u; g.shadowOffsetY = 14 * u;
  g.fillStyle = '#fbfaf6'; g.fillRect(-fw / 2, -fh / 2, fw, fh); g.shadowColor = 'transparent';
  g.drawImage(snapCv, -w / 2, -fh / 2 + pad, w, ih);
  if (dev < 1){ g.globalAlpha = a * (1 - dev); g.fillStyle = '#f4f1ea'; g.fillRect(-w / 2, -fh / 2 + pad, w, ih); g.globalAlpha = a; }   // it develops
  if (label){ g.fillStyle = INK; g.textAlign = 'center'; g.font = `italic ${bot * .42}px "Instrument Serif", Georgia, serif`; g.fillText(label, 0, fh / 2 - bot * .4); }
  g.restore(); g.globalAlpha = 1; }
function drawQRAt(r, x, y, size, a, label = 'YOUR QR'){
  const txt = qrTextOf(r); if (!txt || a <= 0) return; const c = ST[r.stem];
  if (!r.qr || r.qr.size !== Math.round(size) || r.qr.txt !== txt){ const q2 = document.createElement('canvas'); const qo = QR_OPT; let okq = false; try { drawQR(q2, txt, size, qo); okq = true; } catch (_) { okq = qrLinkOK && drawQRLink(q2, txt, size, qo) !== false; } if (!okq) return; r.qr = { cv: q2, size: Math.round(size), txt }; }
  g.globalAlpha = a; g.fillStyle = hsl(...lt(c[1], 8), .94); g.fillRect(x - 16 * u, y - 16 * u, size + 32 * u, size + 54 * u); qrRects.push([x - 24 * u, y - 52 * u, x + size + 24 * u, y + size + 62 * u]);
  g.drawImage(r.qr.cv, x, y, size, size); g.font = `500 ${15 * u}px "IBM Plex Mono", monospace`; g.fillStyle = INK; g.textAlign = 'left'; { const nm = displayName(r), lab = /^Aura of /.test(nm) ? STEM[r.stem].hanja : `${STEM[r.stem].hanja}  ${nm.length > 14 ? nm.slice(0, 13) + '…' : nm}`; g.fillText(lab, x, y + size + 26 * u); }   // QA: no cut-off name under the QR
  g.globalAlpha = a * .8; g.fillText(label, x - 16 * u, y - 28 * u); g.globalAlpha = 1; }
// the five elements of a chart as a bar of colour, with their hanja
const EL5 = ['wood', 'fire', 'earth', 'metal', 'water'], EL5S = { wood: '甲', fire: '丙', earth: '戊', metal: '庚', water: '壬' };
function fiveBar(chart, stem, x, y, w, a, grow = 1){   // the bar grows in (grow 0→1); the five labels sit in even columns under it
  const b = chart && chart.balance ? EL5.map(e => chart.balance[e] || 0) : EL5.map(e => e === EL(stem) ? 3 : 1), sum = b.reduce((s, v) => s + v, 0) || 1; let xx = x;
  b.forEach((v, i) => { const ww = w * v / sum * grow, c = ST[EL5S[EL5[i]]][0]; if (ww > .5){ g.globalAlpha = a; g.fillStyle = hsl(c[0], Math.min(100, c[1] + 12), c[2]); g.fillRect(xx, y, ww, 16 * u); } xx += ww;
    mono(g, ELHZ[EL5[i]] + ' ' + (Math.round(v * 10) / 10), x + w * i / 5, y + 46 * u, 19 * u, (v > 0 ? .8 : .35) * a); });
  g.globalAlpha = 1; }
const pillarsOf = c => c ? [c.pillars.year, c.pillars.month, c.pillars.day].map(p => p.join('')).join('  ·  ') : '';
// the wide paper band the reading sits on: the camera stays visible above, and through it
function readBand(y0, a, up = 220){ const q = g.createLinearGradient(0, y0 - up * u, 0, H); q.addColorStop(0, 'rgba(246,244,239,0)'); q.addColorStop(.25, `rgba(246,244,239,${.42 * a})`); q.addColorStop(1, `rgba(246,244,239,${.6 * a})`);   /* (8 Dec 14:13) less milky */
  g.save(); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, y0 - up * u, W, H - y0 + up * u); g.restore(); }

// ───────── 20 Nov (Hayeon): choose · reading · photo · the big reading ─────────
function drawChoose(t, e){
  const x = X(), a = ease(e / .5), n = seenNow().length, two = n >= 2;
  readBand(Y(1300), a);
  voice(g, 'How would you like to begin?', x, Y(1330), 88 * u, a);
  const opts = [['1', 'My aura', 'just me — even if a friend', 'is in the frame', 'one'], ['2', 'Our chemistry', 'the two of us —', 'how our auras meet', 'two']];
  opts.forEach(([num, title, l1, l2, mode], i) => {
    const ox = x + i * 470 * u, on = chooseSel === mode, dim = mode === 'two' && !two, al = a * (on ? 1 : .42) * (dim ? .6 : 1), br = on ? .85 + .15 * Math.sin(t * 4) : 1;
    g.save(); g.globalAlpha = al; g.fillStyle = INK; g.font = `500 ${120 * u}px "IBM Plex Mono", monospace`; g.textAlign = 'left'; g.fillText(num, ox, Y(1530)); g.restore();
    voice(g, title, ox, Y(1620), 70 * u, al * br); mono(g, l1, ox + 4 * u, Y(1672), 20 * u, .75 * al); mono(g, dim ? 'stand together in the frame' : l2, ox + 4 * u, Y(1700), 20 * u, .75 * al);
    if (on){ g.fillStyle = `rgba(20,24,36,${.8 * a})`; g.fillRect(ox, Y(1730), 380 * u, Math.max(2, 3 * u)); } });
  mono(g, 'press 1 or 2   ·   or ← →  and enter', x + 4 * u, Y(1800), 22 * u, .6 * a);
  if (nowSec() - needTwoAt < 3) mono(g, 'we see only one of you — stand together in the frame', x + 4 * u, Y(1840), 22 * u, .85);
}
// the reading of the birthday: what is being worked out, step by step, with what it found
function drawReading(t, e){
  const x = X(), L = flow.C.reading, ss = flow.session.map(s => rec(s.id)).filter(r => r.stem), r0 = ss[ss.length - 1] || null;
  readBand(Y(1180), ease(e / .4));
  const dots = '.'.repeat(1 + Math.floor(t * 3) % 3);
  if (!(flow.passMode && ss.length && ss.every(r => r.byStill))) mono(g, 'READING YOUR AURA' + (ss.length > 1 ? 'S' : '') + ' ' + dots, x + 4 * u, Y(1170), 24 * u, .8 * ease(e / .3));   /* no birthday: no 'reading' */
  let y = Y(1250);
  if (flow.passMode){ const still = ss.length && ss.every(r => r.byStill), nm = ss.map(r => displayName(r)).join(' & ');
    voice(g, ss.length > 1 ? `Got you both${still ? '' : ', ' + nm}.` : still ? 'Stay a moment.' : `Hello, ${r0 ? displayName(r0) : ''}.`, x, y + 20 * u, 64 * u, ease(e / .4)); y += 70 * u;
    if (ss.length < 2){ const win = flow.session[0] && flow.session[0].still ? flow.C.look : flow.C.passRead, left = clamp(1 - e / win), k = ease((e - .6) / .5) * (left > 0 ? 1 : 0);   // FLOW §1: the second seat, with a ring that shrinks
      /* (Hayeon, 8 Dec 17:54: "내 거 찍었는데 2명도 할 수 있다고 하니까 엥 뭔가 잘못됐나") after a QR: just hello and the reading. A friend's QR
         is still taken in these seconds, silently; that two can come is said on the waiting screen */ void win; void left; void k; }
    y += 40 * u;
    if (still) return; }   /* (Hayeon, 7 Dec 21:09/21:32) no birthday: no measuring, no steps — just 'There you are.' and then the aura */
  const anyBorn = ss.some(r => r.chart);
  const steps = [[anyBorn ? 'Reading the day you were born' : 'Reading the colours you wear', r => r.chart ? pillarsOf(r.chart) : `${r.stem}${ELHZ[EL(r.stem)]} · from your clothes`],
    ...(anyBorn ? [['Finding the season you were born into', r => r.chart ? SAJU.TERMS_PLAIN[r.chart.term.i] : null]] : []),
    ['Balancing your five elements', null],   /* (8 Dec 17:56) the bar below names them; the long line ran under the tick */   /* hanja only as stem + element */
    ['Painting your aura — for you alone', r => ss.length > 1 ? null : `${r.stem}${ELHZ[EL(r.stem)]}  ·  ${SPIRIT[r.stem]}`]];
  if (!flow.passMode) y = Y(1250);
  steps.forEach(([label, val], i) => { const at = i * (flow.passMode ? .7 : L / 4.6), k = ease((e - at) / .35), done = e > at + (flow.passMode ? .6 : .9); if (k <= 0) return;
    voice(g, label + (done ? '' : '…'), x, y, 44 * u, k * (done ? .62 : 1)); mono(g, done ? '✓' : '', W - 90 * u, y - 4 * u, 26 * u, .7 * k, 'right'); y += 52 * u;
    if (i === 2) ss.forEach((r, j) => { const gk = ease((e - at - .2) / 1.2); if (ss.length > 1) mono(g, displayName(r).toUpperCase(), x + 4 * u, y + 8 * u, 18 * u, .6 * k); fiveBar(r.chart, r.stem, x + (ss.length > 1 ? 170 * u : 0), y - 8 * u, (ss.length > 1 ? 730 : 900) * u, k, gk); y += 78 * u; });
    else if (val && done) ss.forEach(r => { if (val(r) == null) return; mono(g, (ss.length > 1 ? displayName(r) + ' — ' : '') + val(r), x + 4 * u, y, 22 * u, .8 * ease((e - at - .9) / .4)); y += 34 * u; });
    y += 22 * u; });
}
const QR_S = () => 200 * u;
function keepQR(a){ const ss = flow.session.map(s => rec(s.id)).filter(r => r.stem && !r.sent && qrTextOf(r)), qs = (ss.length > 1 ? 240 : 300) * u; ss.forEach((r, i) => drawQRAt(r, W - 90 * u - qs, H - 110 * u - qs - i * (qs + 110 * u), qs, a, i ? 'YOUR QR' : 'YOUR QR · YOUR PHOTO + MORE')); }
// right after the click: the photo, developing, beside the QR to keep it
function drawPhoto(t, e){
  const ss = flow.session.map(s => rec(s.id)).filter(r => r.stem), x = X(), drop = ease(e / .7), dev = ease((e - .3) / 1.4);
  // QA 2 Dec: the polaroid sits low and smaller, off the body; "Got you." beside it, not under it; the QR stays large enough to scan
  const pw = (ss.length > 1 ? 300 : 330) * u, cx = x + pw * .55, cy = H - 330 * u + (1 - drop) * 300 * u;
  polaroid(cx, cy, pw, drop, -.05 + (1 - drop) * .12, ss.map(r => displayName(r)).join(' & '), dev);
  voice(g, 'Got you.', x, Y(1330), 70 * u, ease((e - .5) / .5));   /* (Hayeon, 9 Dec 15:08: it sat under the photo QR) above the polaroid, clear of the QR */
  const qs = (ss.length > 1 ? 240 : 300) * u, qa = ease((e - .9) / .6);
  ss.forEach((r, i) => drawQRAt(r, W - 70 * u - qs, H - 110 * u - qs - i * (qs + 110 * u), qs, qa, 'YOUR QR'));
  if (anyQR()) mono(g, 'scan to keep your photo', W - 70 * u, Y(1920 - 110 - (ss.length > 1 ? 2 : 1) * (qs / u + 110) - 10), 24 * u, .85 * qa, 'right');   /* (9 Dec 14:56) short */
  else mono(g, ss.length > 1 ? 'your photo goes to your pages' : 'your photo goes to your page', x + pw * 1.2 + 4 * u, Y(1610), 20 * u, .8 * qa);   // QA: not over a chest
}
// after the reveal (Hayeon, 20 Nov): the reading itself, large and clear over the camera — the season, the aura, who keeps you
function drawRead(t, e){
  const x = X(), ss = flow.session.map(s => rec(s.id)).filter(r => r.stem), out = 1 - ease((e - (ss.length > 1 ? flow.C.readPair : flow.C.read) + .6) / .6), one = ss.length === 1, y0 = Y(one ? 1380 : 1400);   // QA 2 Dec: the pair's reading stays below the bodies too
  // (27 Nov 15:03, Hayeon: "아래 자막 영역이 너무 넓어서 얼굴도 안 보이고") one person: the band starts two thirds down and holds three things — who you are, what that means, what to do; the rest is on the phone
  readBand(y0, ease(e / .6) * out, one ? 120 : 220); const step = (i, d = 1.1) => ease((e - .3 - i * d) / .6) * out, mw = W - 2 * x;
  if (one){ const r = ss[0], fl = fateLine(r.stem), qu = questOf(r.stem, r.chart, r.code || String(r.id)), nw = mw - QR_S() - 70 * u;   // the last lines keep clear of the QR
    mono(g, r.chart ? `READ FROM YOUR BIRTHDAY · ${pillarsOf(r.chart)}` : 'READ FROM THE COLOURS YOU WEAR TODAY', x + 4 * u, y0, 19 * u, .7 * step(0, 0));
    let y = y0 + 84 * u;
    y = wrapVoice(fl.you, x, y, 70 * u, step(0), 'left', mw) + 54 * u;
    y = wrapVoice(fl.so, x, y, 38 * u, step(1), 'left', mw) + 78 * u;
    mono(g, 'NOW — IN THE WORLD', x + 4 * u, y - 34 * u, 17 * u, .6 * step(2)); y = wrapVoice(qu.line + ' ' + qu.why, x, y + 6 * u, 38 * u, step(2), 'left', nw) + 60 * u;
    mono(g, qrTextOf(r) ? 'scan → your page (photo kept only if you scan, 30 min)' : 'your photo and the whole story — on your page', x + 4 * u, Math.min(y, H - 70 * u), 19 * u, .65 * step(3, 1));
  } else if (ss.length >= 2){ const [A, B] = ss, ch = chemistryOf({ stem: A.stem, key: A.code }, { stem: B.stem, key: B.code }), ln = meet.line || pairState.line || ['', ''];
    mono(g, `YOUR CHEMISTRY · ${ch.name.toUpperCase()}`, x + 4 * u, y0, 20 * u, .8 * step(0, 0));   // QA: the relation's name once, as a label — not 'Nourishes — …'
    let y = y0 + 80 * u;
    y = wrapVoice(ln[0], x, y, 60 * u, step(0), 'left', mw) + 54 * u;
    y = wrapVoice(ch.gist, x, y, 38 * u, .9 * step(1), 'left', mw) + 70 * u;
    mono(g, 'DO THIS TOGETHER', x + 4 * u, y - 32 * u, 18 * u, .8 * step(2)); y = wrapVoice(ch.acts[0], x, y + 6 * u, 38 * u, .9 * step(2), 'left', mw) + 60 * u;
    mono(g, 'more on your pages — and try your QR with others', x + 4 * u, Math.min(y, H - 70 * u), 20 * u, .85 * step(3)); }
  void 0;
}

// ───────── 20 Nov (Hayeon, 15:33): the aura as light, not a fill — a glow around the body, clumps of light particles, a sky of particles,
// and feedback: when someone moves, their light stays behind for a moment and streams after them. aura.html?aura=fill = the full fill, to compare.
const LIGHT = q.get('aura') !== 'fill';
const fxCv = document.createElement('canvas'), fxG = fxCv.getContext('2d'), fxOut = document.createElement('canvas'), fxOutG = fxOut.getContext('2d'); let sky = [], lightOn = 0;
function paletteOf(r){ const c = ST[r.stem], out = [c[0], c[1], c[0], c[2]]; const ch = r.chart;
  if (ch){ const t = TERM[ch.term.i]; out.push(t[0], t[1]); for (const s of [ch.pillars.month[0], ch.pillars.year[0], ch.useful]) if (ST[s]) out.push(ST[s][0]); }
  return out.map(k => [k[0], Math.min(100, k[1] + 26), clamp(k[2], 46, 66)]); }   // light: saturated, never muddy
// faces stay untouched: a soft hole around each face (and the hair above it) in a layer drawn at scale k
function clearFaces(c, P, k){ c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; for (const p of P){ const f = p.face; if (!f) continue; const rx = f.rx * 1.7, ry = f.ry * 1.75, gr = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 1);
    c.save(); c.translate(f.x, f.y - f.ry * .1); c.scale(rx, ry); const g2 = c.createRadialGradient(0, 0, .55, 0, 0, 1); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); } c.restore(); }
// (27 Nov 15:03, Hayeon: "여러 기운이 버블 말고 블러공으로, 블러셔처럼 사람 주변 및 볼터치에") every other energy in the chart is a ball of blur:
// the first sits on the cheeks like blusher, the rest on the shoulders, beside the arms and in the air around. They arrive one at a time.
function energiesOf(r){ if (r.energies) return r.energies; const ch = r.chart, sat = k => [k[0], clamp(k[1] + 30, 62, 100), clamp(k[2], 56, 68)], E = [], me = ST[r.stem];
  if (ch){ const tm = TERM[ch.term.i], m = ST[ch.pillars.month[0]], y = ST[ch.pillars.year[0]], us = ST[ch.useful]; if (tm) E.push({ c: sat(tm[0]), label: 'the season you were born into' }); if (m) E.push({ c: sat(m[0]), label: 'the month you were born in' }); if (y) E.push({ c: sat(y[0]), label: 'the year you were born in' }); if (us) E.push({ c: sat(us[0]), label: 'what you need' }); }
  else { const tm = TERM[TODAY_TERM]; if (tm) E.push({ c: sat(tm[0]), label: 'today’s season' }, { c: sat(tm[1] || tm[0]), label: 'the air around you today' }); E.push({ c: sat(me[2] || me[1]), label: 'what you carry' }); }
  return r.energies = E; }
const E0 = .34, EG = .15, eK = i => ease(clamp((revealK() - E0 - i * EG) / .1));
function blush(c, x, y, r, a){ if (a <= .01) return; g.save(); g.globalCompositeOperation = 'soft-light'; dot(g, c, x, y, r, a, .05); g.globalCompositeOperation = 'source-over'; dot(g, lt(c, 6), x, y, r, a * .62, .04); g.restore(); }
function drawBlush(p, F, ts, out, faces){ const E = energiesOf(p.r), R0 = p.bw || 220 * u, f = p.face, hy = p.heart ? p.heart[1] : p.cy, w = (i, m) => Math.sin(ts * (.5 + m * .13) + i * 2.1 + m) * 14 * u;
  E.forEach((e, i) => { const a = eK(i) * out; if (a <= .01) return; const A = [];
    if (i === 0) A.push([p.cx - R0 * 1.25, hy + R0 * .9, R0 * .55, .8], [p.cx + R0 * 1.3, hy - R0 * .2, R0 * .42, .75]);
    else if (i === 1) A.push([p.cx - R0 * .66, hy - R0 * .42, R0 * .46, .8], [p.cx + R0 * .66, hy - R0 * .42, R0 * .46, .8]);
    else if (i === 2) A.push([p.cx - R0 * 1.12, hy + R0 * .25, R0 * .56, .85], [p.cx + R0 * 1.12, hy + R0 * .1, R0 * .5, .85]);
    else A.push([p.cx + R0 * 1.3, hy - R0 * 1.05, R0 * .5, .85], [p.cx - R0 * 1.35, hy - R0 * .55, R0 * .42, .8], [p.cx + R0 * 1.2, hy + R0 * 1.0, R0 * .5, .75]);   // off to the sides, never a pair above the head
    A.forEach(([x, y, r, k], m) => { const cheek = false; blush(e.c, x + (cheek ? 0 : w(i, m)), y + (cheek ? 0 : w(i + 3, m)), r * (.7 + .3 * eK(i)) * (1 + .05 * Math.sin(ts * 1.1 + i + m)), a * k); }); });
  // (27 Nov 15:20, Hayeon: "왜 화장같아졌어? 내 아우라 컬러로 블러셔 점이 여러 개 볼에 찍히는 감성 좋았는데") the cheeks: a few small twinkling dots in the person's own colour, as on 9 Nov — no patch of colour
  if (f){ const kS = ease(clamp((revealK() - .14) / .2)) * out, c = ST[p.r.stem], col = lt(c[1], 4), r = rng((p.id + 2) * 77); for (const sd of [-1, 1]){ const bx = f.x + sd * f.rx * .52, by = f.y + f.ry * .22;
      for (let i = 0; i < 5; i++){ const ox = (r() - .5) * f.rx * .38, oy = (r() - .5) * f.ry * .16, tw = .75 + .25 * Math.sin(ts * 1.6 + i * 2 + sd); dot(g, col, bx + ox, by + oy, f.rx * (.06 + r() * .045), .8 * kS * tw, .18); } } }
  // what is arriving, in one small line at the foot: the screen stays the person's
  if (flow.state === 'reveal'){ const rK = revealK(), names = [['your own colour', ST[p.r.stem][0]], ...E.map(e => [e.label, e.c])], starts = [0, ...E.map((_, i) => E0 + i * EG)], n = Math.max(0, starts.filter(v => rK >= v).length - 1), t0 = starts[n], t1 = starts[n + 1] ?? 1, k = ease(clamp((rK - t0) / .04)) * (1 - ease(clamp((rK - t1 + .03) / .03)));
    if (k > .01 && flow.session.length === 1){ const x = X(), y = Y(1720); dot(g, names[n][1], x + 22 * u, y - 16 * u, 34 * u, k, .1); mono(g, `${n + 1} / ${names.length}`, x + 70 * u, y - 44 * u, 18 * u, .6 * k); voice(g, names[n][0], x + 68 * u, y, 54 * u, k); } } }
// (27 Nov 15:03, Hayeon: "아우라바타가 태어나고 월드로 걸어가면") once the aura is whole, the Auravatar is born from the heart, stands beside its person, and hops off toward the world
function auravatar(p, F, ts, out){ const st = flow.state; if (avFx) return;   // 7 Dec: the visitor's own figure of dots is the Auravatar now (avFrame)
  if (!['card', 'walk', 'cool'].includes(st) || out <= .01) return; const R0 = p.bw || 220 * u, side = CONFIG.worldSide === 'left' ? -1 : 1, hs = clamp(R0 * 1.7, 340 * u, 600 * u);
  // two people: each Auravatar is born on its own person's outer side (left one to the left, right one to the right), not between them
  const ses = flow.session, two = ses.length > 1, mine = two ? (ses.findIndex(e => e.id === p.id) === 0 ? -1 : 1) : side, hs2 = two ? hs * .82 : hs;
  const hx = p.heart ? p.heart[0] : p.cx, hy = p.heart ? p.heart[1] : p.cy, born = st === 'card' ? clamp(flow.t / 1.3) : 1, sx = clamp(p.cx + mine * R0 * 1.45, hs2 * .65, W - hs2 * .65), sy = Math.min(H - 430 * u, hy + R0 * 1.0);
  if (st === 'card' && !p.r.bornFx){ p.r.bornFx = true; const pal = p.r.pal || paletteOf(p.r); for (let i = 0; i < 36; i++){ const an = Math.random() * TAU, v = (60 + Math.random() * 240) * u; sky.push({ x: hx, y: hy, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 40 * u, life: 0, max: .8 + Math.random() * 1.1, c: pal[(Math.random() * pal.length) | 0], r: (3 + Math.random() * 5) * u, spark: true }); } }
  const e = ease(born), pop = born < 1 ? 1 + .25 * Math.sin(born * Math.PI) : 1; let x = lerp(hx, sx, e), y = lerp(hy + hs * .35, sy, e) - Math.sin(born * Math.PI) * R0 * .45, S = hs2 * (.15 + .85 * e) * pop, lean = 0, squash = 1, lift = 0, al = out;
  if (st === 'card' && born >= 1){ const w = flow.t - 1.3; lean = side * .1 * Math.sin(w * 2.2) * clamp(w); lift = Math.abs(Math.sin(w * 2.6)) * 10 * u * clamp(w - 1); }   // it looks about, then toward the world
  if (st === 'walk' || st === 'cool'){ const wt = st === 'walk' ? flow.t : 99, edge = side > 0 ? W - hs * .22 : hs * .22, go = clamp(wt / 3.6), hop = .52, ph = (wt % hop) / hop, moving = go < 1;
    x = lerp(sx, edge, go * go * (3 - 2 * go)); lift = moving ? Math.sin(ph * Math.PI) * hs * .3 : Math.abs(Math.sin(wt * 3)) * hs * .1; squash = moving ? 1 + .14 * Math.sin(ph * Math.PI) - .1 * (ph < .12 ? 1 : 0) : 1; lean = side * (moving ? .16 : .1 * Math.sin(wt * 2.4));
    if (st === 'cool'){ const k = ease(clamp(flow.t / 1.2)); x += side * hs * 1.6 * k; al *= 1 - k * .3; } }
  g.save(); g.globalAlpha = al; drawBody(g, F, x, y, S, ts, { pool: .7 * e, core: 1.25, lean, lift, squash }); g.restore(); }
// (27 Nov 15:27, Hayeon: "사람 윤곽 주변 경계선이 더 풀어져서 멀멀한 블러 느낌 … 네모가 아닌 원형으로") the person's outline is cut out of the light with a blurred
// mask, so colour melts into the edge instead of stopping at a line; and the colour is a big round aura around each person, fading out, not the whole screen
const softC = document.createElement('canvas'), softG = softC.getContext('2d'), roundC = document.createElement('canvas'), roundG = roundC.getContext('2d'); let softAt = -1;
function softMask(fw, fh, ts){ if (softC.width !== fw || softC.height !== fh){ softC.width = fw; softC.height = fh; softAt = -1; } if (ts - softAt < .07) return softC; softAt = ts;
  softG.setTransform(1, 0, 0, 1, 0, 0); softG.globalCompositeOperation = 'copy'; softG.filter = `blur(${Math.round(4 + 13 * u)}px)`; softG.drawImage(maskQ, 0, 0, fw, fh); softG.filter = 'none'; softG.globalCompositeOperation = 'source-over'; return softC; }
const auraBox = (p, grow = 1) => { const R0 = p.bw || 220 * u; return [p.cx, p.cy - R0 * .2, R0 * 2.35 * grow, R0 * 2.95 * grow]; };
const auraK = (x, y, rev) => { let k = 0; for (const p of rev){ const [cx, cy, rx, ry] = auraBox(p), d = Math.hypot((x - cx) / rx, (y - cy) / ry); k = Math.max(k, clamp((1.02 - d) / .5)); } return k; };
function drawLight(P, ts, dt){
  const fw = Math.round(W / 2), fh = Math.round(H / 2); if (fxCv.width !== fw || fxCv.height !== fh){ fxCv.width = fxOut.width = fw; fxCv.height = fxOut.height = fh; }
  const rev = P.filter(p => p.layers && p.stem), k0 = clamp(revealK() / .5), f = fxG, s = .5;
  lightOn = lerp(lightOn, rev.length ? 1 : 0, Math.min(1, dt * 2));
  // (27 Nov 15:03, Hayeon: "내 아우라가 차례로 다 나타나고 나서") in order: the wash of your own colour · the light on your outline · then each other energy, as a soft ball
  const rK = revealK(), kWash = clamp(rK / .16), kSelf = ease(clamp((rK - .14) / .2));
  // feedback: what was drawn stays, drifts up a little, swells a little and fades
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'copy'; f.globalAlpha = Math.pow(.90, dt * 60 / 2.2); f.drawImage(fxCv, -fw * .002, -fh * .002 - .5, fw * 1.004, fh * 1.004);
  f.globalCompositeOperation = 'source-over'; f.globalAlpha = 1; f.setTransform(s, 0, 0, s, 0, 0);   // source-over keeps each colour its own (added light turned everything white)
  for (const p of rev){ if (p.r.fig === undefined){ const c = p.r.chart; try { p.r.fig = figureOf({ stem: p.r.stem, chart: c ? { year: c.pillars.year, month: c.pillars.month, day: c.pillars.day, term: c.term, useful: c.useful, strong: c.strong, balance: c.balance } : null }, p.id * 13 + 5); } catch (e){ console.warn(e); p.r.fig = null; } }
    const pal = p.r.pal || (p.r.pal = avColors(p.r)), out = (p.out ?? 1) * k0, E = p.edge || [], R0 = p.bw || 220 * u, rnd = rng((p.id + 3) * 977);
    // the glow: light sitting on the body's outline
    const n = Math.min(E.length, 110); for (let i = 0; i < n; i++){ const e = E[(i * 37 + Math.floor(ts * 30) * 13) % E.length], c = pal[i % 3];
      dot(f, c, e[0] + e[2] * 18 * u, e[1] + e[3] * 18 * u, (46 + 24 * Math.sin(ts * 1.3 + i)) * u, .11 * out * kSelf, .04); }
    if (p.face) dot(f, lt(pal[1], 10), p.face.x, p.face.y - p.face.ry * .2, p.face.ry * 2.6, .1 * out * kSelf, .02);   // a halo behind the head
    // clumps of light: a few bodies of particles that circle the person, each its own colour (season, roots, what you need)
    for (let j = 0; j < 0; j++){ const c = pal[(j + 3) % pal.length], sp = (.16 + rnd() * .22) * (j % 2 ? 1 : -1), ph = rnd() * TAU, rx = R0 * (.95 + rnd() * .75), ry = R0 * (1.1 + rnd() * 1.1), size = (34 + rnd() * 46) * u;
      const an = ts * sp + ph, cx = p.cx + Math.cos(an) * rx, cy = p.cy - R0 * .5 + Math.sin(an * .83 + j) * ry;
      dot(f, c, cx, cy, size * 1.9, .22 * out, .03); dot(f, lt(c, 8), cx, cy, size * .5, .3 * out, .2);
      for (let m = 0; m < 9; m++){ const a2 = rnd() * TAU + ts * (.6 + rnd()), d = size * (.4 + rnd() * 1.5) * (1 + .2 * Math.sin(ts * 2 + m)); dot(f, lt(c, 10), cx + Math.cos(a2) * d, cy + Math.sin(a2) * d, (2.5 + rnd() * 4) * u, .55 * out, .4); } }
    // the ring of light around the shoulders (Hayeon's filter sketches, 15:57): runners on an ellipse; the feedback turns them into streaks. Back half here, front half over the body below.
    if (p.heart){ const F = p.r.fig, rc = F ? F.pool : [pal[0], pal[1]], ry0 = R0 * .34, rx0 = R0 * 1.45, yy = p.heart[1] + R0 * .55; for (let j = 0; j < 5; j++){ const an = ts * (1.1 + j * .13) + j * 1.4, sy = Math.sin(an); if (sy > 0) continue;
        dot(f, j % 2 ? rc[0] : rc[1], p.cx + Math.cos(an) * rx0 * (1 + j * .06), yy + sy * ry0 + j * 10 * u, (16 + 6 * j) * u, .5 * out, .12); dot(f, [rc[0][0], 60, 94], p.cx + Math.cos(an) * rx0 * (1 + j * .06), yy + sy * ry0 + j * 10 * u, 7 * u, .8 * out, .3); } }
    // sparks leaving the outline
    for (let i = 0; i < 5 && E.length; i++){ const e = E[(Math.random() * E.length) | 0]; sky.push({ x: e[0], y: e[1], vx: e[2] * 30 * u + (Math.random() - .5) * 20 * u, vy: e[3] * 20 * u - (30 + Math.random() * 50) * u, life: 0, max: 1.2 + Math.random() * 1.8, c: pal[(Math.random() * pal.length) | 0], r: (2 + Math.random() * 4) * u, spark: true }); } }
  f.setTransform(1, 0, 0, 1, 0, 0);
  // people stay clear: the light is behind them, and streams out from behind as they move
  const sm = softMask(fw, fh, ts);
  fxOutG.globalCompositeOperation = 'copy'; fxOutG.drawImage(fxCv, 0, 0); fxOutG.globalCompositeOperation = 'destination-out'; fxOutG.drawImage(sm, 0, 0, fw, fh); clearFaces(fxOutG, P, .5); fxOutG.globalCompositeOperation = 'source-over';
  // a faint dusk over the room so the light reads on a bright camera picture
  // the whole picture takes the person's colour, softly (the sketches' pastel wash); people keep most of their own colour
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (rev.length){ const wg = tintG; if (tintC.width !== fw){ tintC.width = fw; tintC.height = fh; } wg.globalCompositeOperation = 'source-over'; wg.clearRect(0, 0, fw, fh);
    const srt = [...rev].sort((a, b) => a.cx - b.cx), gr = wg.createLinearGradient(0, 0, fw, 0), cs = F => `hsl(${Math.round(F.fill.mid[0])},${Math.round(F.fill.mid[1])}%,${Math.round(F.fill.mid[2])}%)`;
    if (srt.length === 1 || !srt.every(p => p.r.fig)){ wg.fillStyle = srt[0].r.fig ? cs(srt[0].r.fig) : hsl(...srt[0].r.pal[1]); }
    else { srt.forEach(p => gr.addColorStop(clamp(p.cx / W, .02, .98), cs(p.r.fig))); wg.fillStyle = gr; }
    wg.fillRect(0, 0, fw, fh); const v = wg.createLinearGradient(0, 0, 0, fh); v.addColorStop(0, 'rgba(255,255,255,.35)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); wg.fillStyle = v; wg.fillRect(0, 0, fw, fh);
    // the round aura: the colour lives inside a soft ellipse around each person and opens outward as it arrives
    if (roundC.width !== fw || roundC.height !== fh){ roundC.width = fw; roundC.height = fh; } roundG.setTransform(1, 0, 0, 1, 0, 0); roundG.clearRect(0, 0, fw, fh);
    for (const p of srt){ const [cx, cy, rx, ry] = auraBox(p, (.4 + .6 * kWash) * (1 + .03 * Math.sin(ts * .9 + p.id))); roundG.save(); roundG.translate(cx * .5, cy * .5); roundG.scale(rx * .5, ry * .5); const rg = roundG.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.5, 'rgba(0,0,0,.95)'); rg.addColorStop(.78, 'rgba(0,0,0,.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); roundG.fillStyle = rg; roundG.beginPath(); roundG.arc(0, 0, 1, 0, TAU); roundG.fill(); roundG.restore(); }
    wg.globalCompositeOperation = 'destination-in'; wg.drawImage(roundC, 0, 0);
    wg.globalCompositeOperation = 'destination-out'; wg.globalAlpha = .9; wg.drawImage(sm, 0, 0, fw, fh); wg.globalAlpha = 1; clearFaces(wg, P, .5);
    // (16:34, Hayeon on the real camera: "안 예쁘고 얼굴이 너무 가려짐") a tint, not a fog: soft-light keeps the room's own contrast, and a thin veil of colour on top
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .85 * lightOn * kWash; g.drawImage(tintC, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .16 * lightOn * kWash; g.drawImage(tintC, 0, 0, W, H); }
  g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(fxOut, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.restore();
  // the sky of particles: the whole background, in the colours of whoever is nearest
  if (rev.length){ const want = Math.round(240 * R.q); while (sky.filter(z => !z.spark).length < want){ const x = Math.random() * W, near = rev.reduce((a, b) => Math.abs(b.cx - x) < Math.abs(a.cx - x) ? b : a), pal = near.r.pal || paletteOf(near.r);
    sky.push({ x, y: Math.random() * H, vx: (Math.random() - .5) * 10 * u, vy: -(6 + Math.random() * 22) * u, life: Math.random() * 3, max: 4 + Math.random() * 5, c: pal[(Math.random() * pal.length) | 0], r: (2 + Math.random() * 6) * Math.max(u, .6), tw: Math.random() * TAU }); } }
  const faces = P.map(p => p.face).filter(Boolean);
  for (let i = sky.length - 1; i >= 0; i--){ const z = sky[i]; z.life += dt; if (z.life > z.max || (!rev.length && !z.spark && z.life > 1)){ sky.splice(i, 1); continue; }
    z.x += (z.vx + Math.sin(ts * .8 + i) * 8 * u) * dt; z.y += z.vy * dt; if (inFace(z.x, z.y, faces)) continue;
    const a = Math.sin(Math.min(1, z.life / z.max) * Math.PI) * (z.spark ? 1 : .7 + .3 * Math.sin(ts * 3 + (z.tw || 0))) * k0;
    const ak = z.spark ? 1 : auraK(z.x, z.y, rev); if (ak <= .01) continue;   // the drifting lights belong to the round aura too
    dot(g, lt(z.c, 8), z.x, z.y, z.r * 2.6, .35 * a * ak, .05); dot(g, lt(z.c, 20), z.x, z.y, z.r, a * ak, .45); }
  // each person's figure of light sits above their head like a crown (the sketches), with its core glowing; bubbles drift around; the ring's front half crosses the chest
  rev.forEach((p, pi) => { const F = p.r.fig, out = (p.out ?? 1) * k0, R0 = p.bw || 220 * u; if (!F) return;
    drawBlush(p, F, ts, out, faces); auravatar(p, F, ts, p.out ?? 1);
    if (false && p.face){ const f = p.face, pop = ease(clamp(revealK() / .35)); let hs = clamp(f.rx * 1.5, 90 * u, 260 * u), fx0 = f.x, fy0 = f.y - f.ry * 1.75;   // its feet rest above the hair, never on the forehead
      const tall = hs * 1.55; if (fy0 - tall < 70 * u){ const room = fy0 - 70 * u; if (room > hs * .9) hs = room / 1.55; else { const side = f.x < W / 2 ? 1 : -1; hs = clamp(f.rx * 1.1, 80 * u, 200 * u); fx0 = clamp(f.x + side * (f.rx * 1.9 + hs * .5), hs * .6, W - hs * .6); fy0 = Math.max(hs * 1.7 + 60 * u, f.y - f.ry * .5); } }   // no room above: it floats beside the head
      g.save(); g.globalAlpha = out; drawBody(g, F, fx0, fy0, hs * pop, ts, { pool: .6, core: 1.3 }); g.restore(); }
    const rb = rng((p.id + 5) * 131); for (let j = 0; j < 0; j++){ const an = rb() * TAU + ts * (.12 + rb() * .1) * (j % 2 ? 1 : -1), d = R0 * (1.1 + rb() * .7), bx = p.cx + Math.cos(an) * d, by = p.cy - R0 * .2 + Math.sin(an * .9 + j) * R0 * 1.2, br = (22 + rb() * 34) * u, c = j % 2 ? F.light : F.pool[0]; if (inFace(bx, by, faces)) continue;
      g.save(); g.globalAlpha = .75 * out; const bg = g.createRadialGradient(bx - br * .3, by - br * .35, br * .05, bx, by, br); bg.addColorStop(0, 'rgba(255,255,255,.85)'); bg.addColorStop(.25, hsl(c[0], c[1], 86, .28)); bg.addColorStop(.85, hsl(c[0], c[1], 72, .32)); bg.addColorStop(1, hsl(c[0], c[1], 90, .7)); g.fillStyle = bg; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); g.restore(); }
    if (p.heart){ const rc = F.pool, ry0 = R0 * .34, rx0 = R0 * 1.45, yy = p.heart[1] + R0 * .55; for (let j = 0; j < 5; j++) for (let q2 = 0; q2 < 9; q2++){ const an = ts * (1.1 + j * .13) + j * 1.4 - q2 * .07, sy = Math.sin(an); if (sy <= 0) continue;
        dot(g, j % 2 ? rc[0] : [rc[0][0], 70, 90], p.cx + Math.cos(an) * rx0 * (1 + j * .06), yy + sy * ry0 + j * 10 * u, (20 - q2 * 1.4) * u, .8 * out * (1 - q2 / 9), .25); } }
    // the name of this aura, as on the sketches' badges
    const nm = AURA_NAME[p.stem]; if (nm && !(snapPending && flow.passMode)){   // not on the photo's frame (6 Dec): the name is already in its strip
      const bx = 60 * u, by = 150 * u + pi * 70 * u, c = F.me; g.save(); g.globalAlpha = .92 * out; g.font = `600 ${26 * u}px Inter, "Noto Sans KR", sans-serif`; const tw = g.measureText(nm).width + 74 * u; g.fillStyle = hsl(c[0], Math.min(90, c[1]), 62, .85); g.beginPath(); g.roundRect(bx, by - 26 * u, tw, 52 * u, 26 * u); g.fill();
      dot(g, [c[0], 70, 92], bx + 28 * u, by, 16 * u, 1, .35); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(nm, bx + 52 * u, by + 1 * u); g.textBaseline = 'alphabetic'; g.restore(); } });
}
// the ten auras' names (Hayeon's photo-filter sketches, 20 Nov 15:57: 심연의 씨앗 · 날개 · 불꽃 · 물방울 · 빛살 · 웅진 · 구슬 · 노을 · 파도 · 안개); English on the visitors' screen
const AURA_NAME = { '甲': 'Aura of a Great Tree', '乙': 'Aura of a Vine in Blossom', '丙': 'Aura of the Sun', '丁': 'Aura of a Candle Flame', '戊': 'Aura of a Mountain', '己': 'Aura of a Garden', '庚': 'Aura of a Rock', '辛': 'Aura of a Jewel', '壬': 'Aura of the Ocean', '癸': 'Aura of Rain' };   // the concept first (Hayeon, 16:06): the names are the ten spirits', the sketches were for style only
const tintC = document.createElement("canvas"), tintG = tintC.getContext("2d");

// ───────── 7 Dec (Hayeon): the field of qi on the empty screen, and the Auravatar of dots after the photo ─────────
// "대기화면은 굉장히 아티스틱하고 … 컬러가 시각적으로 와우 … 희끄무레하고 밍밍한 색채는 안된다 … 파티클 크면 안 되고": with nobody in front of the camera
// the screen is the field of qi (js/qi-field.js, WebGL2, drawn at the panel's own pixels), laid over this canvas with mix-blend-mode:
// multiply (aura.html #qf) — the words stay ink, the room's picture is covered by paper. The moment anyone is seen it is gone within
// a quarter of a second, so no coloured light ever sits on a face. "Come closer": a colour (or two, with a friend) rises from the floor
// and grows, and the threads turn around it.
// (Hayeon, 8 Dec 14:11: the camera screen is now a 40" TV, not 4K — "사알짝 더 쨍하게") the whole Aurascope a touch more vivid and crisp:
// ?vivid=1.12 (saturation; contrast follows at a third of it), ?vivid=1 = as before
{ const v = clamp(+(q.get('vivid') || 1.12), .8, 1.6); if (v !== 1) document.documentElement.style.filter = `saturate(${v}) contrast(${(1 + (v - 1) / 3).toFixed(3)})`; }
const qfCv = $('qf'), avCv = $('avf');
if (CONFIG.avatarMode !== 'dots') avCv.style.mixBlendMode = 'normal';   /* (Hayeon, 8 Dec 09:54: "왜케 어두운지") multiply over a coloured ground darkened the figure; the words get a veil instead */
// 13:03 (Hayeon): no abstract field floating for its own sake — colour comes out of auras and seeps and mixes from there. So the empty
// screen's ground is fed only by aura sources: the last visitors' auras lingering where they stood, and the ten spirits' auras waiting
// along the floor. The ground itself is pluggable: js/aura-ink.js (createAuraInk, the main session's pigment simulation) when it is there,
// else js/qi-field.js (same API: setSources, setLevel, frame).
let idleOnAt = 0, idleOffAt = -1e9, faceT = 0, weakT = 0, calmT = 0, emptyOn = false, leaveFast = true;
let lastDis = 0, busyT = 0, hazeK = 0, cycT = 0, qiField = null, fieldK = 0, fieldT = 0, fieldMs = 0, groundKind = 'none';
const recentAuras = [];   // { stem, x (0..1), at (s) } — pushed in sendToWorld
const QI_SRC_HSL = s => { const c = ST[s] && ST[s][0]; return c ? [c[0], Math.min(100, c[1] + 30), Math.min(52, c[2])] : [0, 0, 50]; };
if (CONFIG.field && qfCv){
  // (14:19, Hayeon: the ink was too busy) the ground is the orb field again; the ink stays only as ?ground=ink
  (q.get('ground') === 'ink' ? import('./aura-ink.js').then(m => m.createAuraInk(qfCv, { mode: 'portrait', paper: [255, 255, 255] })).catch(() => null) : Promise.resolve(null))
    .then(ink => { if (ink){ qiField = ink; groundKind = 'aura-ink'; return; }
      try { qiField = createQiField(qfCv, { mode: 'portrait', paper: [255, 255, 255] }); groundKind = qiField ? 'qi-field' : 'none'; } catch (e){ console.warn('[ground]', e); qiField = null; }
      if (!qiField) qfCv.style.display = 'none'; }); }
else if (qfCv) qfCv.style.display = 'none';
function fieldSources(){   // auras only: who was just here (lingering where they stood), and the ten spirits waiting along the floor
  const ts = nowSec(), out = [];
  for (const a of recentAuras){ const age = ts - a.at, w = Math.max(.35, 1 - age / 600); out.push({ x: a.x, y: .58, r: .14, w, stem: a.stem, ring: GEN[a.stem], c: QI_SRC_HSL(a.stem) }); }
  STEM_ORDER.forEach((st, i) => { const x = .06 + i / 9 * .88, y = .9 + .04 * Math.sin(i * 1.7 + ts * .2); out.push({ x, y, r: .055, w: .55, stem: st, ring: GEN[st], c: QI_SRC_HSL(st) }); });
  return out; }
// (15:08, Hayeon: "사람이나 움직이는 물체 감지되면 … 기존 대기화면으로 곧바로") anything moving in front counts, not only a body the model has
// already found: a 32 × 18 luminance difference of the camera picture, four times a second (kept in memory only, never stored)
const mvC = document.createElement('canvas'); mvC.width = 32; mvC.height = 18; const mvG = mvC.getContext('2d', { willReadFrequently: true }); let mvPrev = null, mvAt = 0, mvLast = -99;
function movedLately(){ const n = performance.now(); if (n - mvAt > 250 && video && video.videoWidth){ mvAt = n; try { mvG.drawImage(video, 0, 0, 32, 18); const d = mvG.getImageData(0, 0, 32, 18).data, cur = new Uint8Array(576); let sum = 0, big = 0;
      for (let i = 0; i < 576; i++){ cur[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; if (mvPrev){ const e = Math.abs(cur[i] - mvPrev[i]); sum += e; if (e > 28) big++; } }
      /* (Hayeon, 8 Dec 13:55) a screen or a flickering light in view kept counting as someone: now a real change (4 % of the picture, or a
         general shift), seen in at least 3 of the last 5 looks (about 1 s), counts — and only for 1.2 s after */
      const moved = mvPrev && (big >= 24 || sum / 576 > 9); mvHist.push(moved ? 1 : 0); if (mvHist.length > 5) mvHist.shift();
      if (mvHist.reduce((a, b) => a + b, 0) >= 3) mvLast = n; mvPrev = cur; } catch (e){} }
  return n - mvLast < 1200; }
const mvHist = [];
let cameraEmpty = false;   // nobody in front, no session: after a few minutes the quiet-moment screen comes (js/idle-screen.js)
let idleM = null;
qrReady.then(() => idleM = mountIdle({ role: 'camera', quiet: () => cameraEmpty, after: EMPTY_FIELD ? null : +(q.get('idlecam') ?? 3), caption: 'Come closer', corner: () => idleQRCanvas() }));   // after the QR library, so its corner QR can be drawn
/* (Hayeon, 8 Dec 15:18: "그라데이션 / 카메라(자막) / 그라데이션 / 카메라(자막) 번갈아가며 … 뚝! 뚝!만 안 되면") an empty room is one layer only:
   the quiet screen's colour auras (idle-screen.js) and the camera with its words, crossfading in turn. The camera's own multiply-blended
   colour field under the words is off (?field=1 brings it back): two loops on top of each other were what cut. */
const EMPTY_FIELD = q.get('field') === '1', HAZE = q.get('haze') === '1';
function stepField(dt){
  const st = flow.state;
  // (8 Dec 00:39, Hayeon: "사람이 안 감지될 때나 애매하게 감지될 때 컬러 아우라에서 카메라 또는 희끄무레로 왔다갔다 끊기더라") one decision, with
  // hysteresis, for the colour field, the haze and the quiet-moment screen. A strong sign (a face held 0.6 s, a visit under way)
  // ends the empty screen at once; a weak one (a body far behind, a shadow, the picture changing) only once it has lasted 1.5 s. Coming back
  // needs 1.5 s of nothing. So a flicker never cuts it, and a real visitor still gets the camera straight away.
  const visit = !(st === 'idle' || st === 'loop') || flow.session.length > 0 || exitFills.length > 0 || window.__idleFlash;
  const tNow = performance.now(), held = vision.people.some(p => p.present && p.geo && p.geo.faceSeen && !p.nwSent && p.lastSeen - p.firstSeen >= 450 && tNow - p.lastSeen < 400);   /* (QA 8 Dec) found again and again over half a second, not one frame kept 'present' for 0.8 s */
  faceT = held ? faceT + dt : Math.max(0, faceT - dt * 2);
  weakT = (seenBodies > 0 || movedLately()) ? weakT + dt : Math.max(0, weakT - dt * 1.5);
  const strong = visit || faceT > .25, busyNow = strong || weakT > 1.5;
  calmT = busyNow ? 0 : calmT + dt; if (busyNow) emptyOn = false; else if (calmT > 1.5) emptyOn = true;
  const empty = emptyOn; cameraEmpty = empty; leaveFast = strong;
  if (!qiField) return;
  // (7 Dec 20:04, Hayeon: "흰색-컬러 됐다가 갑자기 뚝 끊기고 … 완전루핑 · 컬러에서 흰색 갈 때도 파티클들이 하나하나 서서히") a flicker of detection
  // (someone far behind, a shadow) no longer cuts it: it leaves only after 0.5 s of someone really there, and then orb by orb in 0.9 s
  // (still at once for a visitor). It arrives orb by orb over 3 s. The pictures inside loop on their own, each changing orb by orb.
  fieldT = empty ? fieldT + dt : 0; busyT = empty ? 0 : busyT + dt;   /* `empty` already carries the hysteresis above */
  fieldK = empty && EMPTY_FIELD ? Math.min(1, fieldK + dt / 3) : Math.max(0, fieldK - dt / (leaveFast ? .9 : 1.8));   /* orb by orb either way */
  hazeK = empty ? Math.min(1, hazeK + dt / 1.5) : Math.max(0, hazeK - dt / (leaveFast ? .6 : 1.5));
  // the loop: colour arrives orb by orb (4 s), stays (22 s), leaves orb by orb (4 s), the softened camera alone (9 s), again
  cycT = fieldK > .999 ? cycT + dt : 0; const P_ = [4, 22, 4, 9], ph = (cycT + P_[0]) % (P_[0] + P_[1] + P_[2] + P_[3]);   // it has just arrived (fieldK): start in the hold
  const cyc = ph < P_[0] ? ph / P_[0] : ph < P_[0] + P_[1] ? 1 : ph < P_[0] + P_[1] + P_[2] ? 1 - (ph - P_[0] - P_[1]) / P_[2] : 0;
  if (window.__idleOn){ if (!idleOnAt) idleOnAt = performance.now(); idleOffAt = performance.now(); } else idleOnAt = 0; const justBack = performance.now() - idleOffAt < 3000, idleArriving = idleOnAt && performance.now() - idleOnAt < 4500;   /* (QA 8 Dec) the colour below stays while the quiet screen's colour arrives: no white flash */   /* (QA 8 Dec) just after the quiet screen: no faint colour rising under the camera */
  const want = idleArriving ? lastDis : window.__idleOn || justBack ? 0 : ease(fieldK) * cyc;   /* (QA 8 Dec) eased toward: when the quiet screen ends, the colour below doesn't jump in */
  const dis = want < lastDis ? Math.max(want, lastDis - dt / .3) : Math.min(want, lastDis + dt / 1.6); lastDis = dis;   // under the quiet-moment screen: only the softened camera, so it shows when the auras part
  qfCv.style.opacity = dis > .001 ? '1' : '0'; window.__qi = { dis, cycT, fieldK, hazeK };
  if (qiField.setDissolve) qiField.setDissolve(dis); else qfCv.style.opacity = dis.toFixed(3);
  if (fieldK > .002){ const t0 = performance.now(); qiField.setSources(fieldSources()); qiField.frame(dt); fieldMs += (performance.now() - t0 - fieldMs) * .1; }
}
// After the photo ("사진 찍고 나면 내 모습이 그대로 아우라바타가 되어 … 내 움직임을 따라하게"; reference: people on a white LED wall as
// silhouettes of many small coloured marks): each visitor's own silhouette — the person mask this page already makes — is re-drawn as
// a dense figure of fine dots in their spirit's colours (js/camera-avatar.js, WebGL2), moving exactly with them; a trail and a scatter when
// they move, a quiet grid when they stand still. The camera picture fades to paper under it (a ghost of `avatarGhost` stays). The face:
// the photo is already taken, and here the person deliberately becomes their Auravatar, so their head becomes the element face the world
// gives them (drawElementFace, the same picture as in the world) and the dots keep off it — the real face is covered, not lit.
let avFx = null, avK = 0, avMs = 0, avLast = null;
if (CONFIG.avatarFx && avCv){ try { avFx = createAuravatarFX(avCv, { mode: CONFIG.avatarMode }); } catch (e){ console.warn('[auravatar]', e); avFx = null; } }
if (avCv && !avFx) avCv.style.display = 'none';
// (Hayeon, 8 Dec 10:06: "딱 우리 포스터 / 대기화면만큼으로 하라고 · 모양이 인간 모양일 뿐") the Auravatar IS the quiet screen, cut to the shape of
// the body: a second quiet-screen renderer (the visitor's own family of colours in its orbs) is drawn through the figure's silhouette, which
// the thermal pass gives as alpha (holes for the QR and a veil under the words included). The thermal canvas itself is not shown.
let figIdle = null, figDom = null, figG = null;
if (avFx && CONFIG.avatarMode === 'fill'){ try { const c = document.createElement('canvas'); figIdle = createAuraIdle(c, { keep: true, maxSide: 1280, seed: 11 }); figIdle.cv = c;
  figDom = document.createElement('canvas'); figDom.id = 'avfig'; figDom.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;display:block'; avCv.after(figDom); figG = figDom.getContext('2d');
  avCv.style.opacity = '0'; } catch (e){ console.warn('[auravatar idle]', e); figIdle = null; } }
if (avCv && CONFIG.avatarMode === 'thermal') avCv.style.opacity = '0';   /* (8 Dec 10:15) orbs only: the thermal silhouette is not shown (?avatar=fill / dots for the older looks) */
function figCompose(list, dt){ if (!figIdle) return; const on = list.length > 0 && avK > .001;
  if (!on){ if (figDom.width) { figDom.width = 0; } return; }
  const w = Math.max(2, avCv.width >> 1), h = Math.max(2, avCv.height >> 1); if (figDom.width !== w || figDom.height !== h){ figDom.width = w; figDom.height = h; }
  const I = s => Math.max(0, STEM_ORDER.indexOf(s)), fam = r => { const own = I(r.stem), e = own >> 1, mo = ((e + 4) % 5) * 2, ch = ((e + 1) % 5) * 2; return [own, own ^ 1, mo, ch, own, mo + 1, ch + 1, own ^ 1]; };
  const A = fam(list[0].r), B = list[1] ? fam(list[1].r) : A, L = []; for (let i = 0; i < figIdle.N; i++){ const F = i % 2 && list[1] ? B : A; L.push([F[i % 8], F[(i + 3) % 8]]); }
  figIdle.setPeople(L); figIdle.setDissolve(1); figIdle.frame(dt);
  figG.globalCompositeOperation = 'copy'; figG.globalAlpha = 1; figG.drawImage(figIdle.cv, 0, 0, w, h);
  figG.globalCompositeOperation = 'destination-in'; figG.drawImage(avCv, 0, 0, w, h); figG.globalCompositeOperation = 'source-over'; }
const avPhase = st => !!avFx && q.has('card') && (st === 'card' || st === 'walk');   /* the Auravatar only with ?card=1 (9 Dec 10:04) */
// 7 Dec 12:53 (Hayeon): colour = 丹靑 / 오방색 pigments — clean deep red, cobalt, deep green, earth yellow, ink, peony pink accents;
// "진하되 형광은 아닌 세련된" (deep, never fluorescent), never whitish. Per stem: [core, second].
const PIGMENT = { '甲': [[152, 62, 28], [140, 46, 40]], '乙': [[118, 44, 34], [92, 48, 40]], '丙': [[356, 72, 44], [10, 74, 50]], '丁': [[12, 70, 48], [340, 56, 56]],
  '戊': [[38, 72, 42], [28, 58, 34]], '己': [[44, 68, 50], [22, 48, 44]], '庚': [[232, 58, 30], [214, 48, 42]], '辛': [[338, 56, 50], [228, 40, 30]],
  '壬': [[222, 72, 34], [230, 58, 20]], '癸': [[204, 58, 40], [222, 40, 28]] };
const GEN = { '甲': '壬', '乙': '癸', '丙': '甲', '丁': '乙', '戊': '丙', '己': '丁', '庚': '戊', '辛': '己', '壬': '庚', '癸': '辛' };   // the stem that feeds this one (相生)
// (Hayeon, 8 Dec 09:14: "전신이 동작감지 아우라로 물들 때 단색인 게 보기 힘들다 · 대기화면 알록달록 그라데이션 수준은 돼야지") the colours of the
// layered orbs that move inside the Auravatar's body: the visitor's own spirit first (twice), what feeds it, the stems of their chart, then the
// other elements, all from the quiet screen's deep five-colour palette.
function avField(r){ if (r.avFld) return r.avFld; const I = s => STEM_ORDER.indexOf(s), ch = r.chart, own = I(r.stem), out = [];
  const add = s => { const i = typeof s === 'number' ? s : I(s); if (i >= 0) out.push(i); };
  /* its own family only, so the ground behind can take the other colours: self, its twin, the element that feeds it, the one it feeds */
  const e = own >> 1, tw = own ^ 1, mo = ((e + 4) % 5) * 2, ch2 = ((e + 1) % 5) * 2;
  add(own); add(ch && I(ch.useful) >= 0 && [e, (e + 4) % 5, (e + 1) % 5].includes(I(ch.useful) >> 1) ? ch.useful : mo); add(tw); add(mo + 1); add(own); add(ch2); add(tw); add(mo);
  const L = out.slice(0, 8); const lift = ([h, s, l]) => [h, Math.min(95, s + 16), Math.max(46, Math.min(60, l))];   /* rich, not pastel: lightness held in the middle */   /* (Hayeon, 8 Dec 09:54: "왜케 어두운지") body colours lifted, never the dark core */
  return (r.avFld = L.slice(0, 8).map(i => lift(IDLE_HSL.body[i]))); }
function avColors(r){ if (r.avCol) return r.avCol;
  if (CONFIG.avatarMode !== 'dots'){ const I = s => STEM_ORDER.indexOf(s), ch = r.chart, ring = ch && I(ch.useful) >= 0 ? ch.useful : GEN[r.stem], edge = ch && I(ch.pillars.month[0]) >= 0 ? ch.pillars.month[0] : ring;   // (21:09) the idle screen's colours
    return (r.avCol = [IDLE_HSL.core[I(r.stem)], IDLE_HSL.body[I(r.stem)], IDLE_HSL.body[I(ring)], IDLE_HSL.core[I(edge)]]); }
  const me = PIGMENT[r.stem], ch = r.chart;   // [core, core 2, ring, edge]: the body and the heart of the orb are the self; the ring is what feeds or keeps it
  const ring = PIGMENT[ch && PIGMENT[ch.useful] ? ch.useful : GEN[r.stem]], edge = ch && PIGMENT[ch.pillars.month[0]] ? PIGMENT[ch.pillars.month[0]][0] : ring[1];
  return (r.avCol = [me[0], me[1], ring[0], edge]); }
let qrRects = [];   // the QR tiles and the photo drawn this frame: no dots over them (they must scan)
function avPeople(P, ts, dt){   // the people who are their Auravatar now, left to right
  const out = []; if (!avFx) return out; const st = flow.state;
  for (const e of flow.session){ const r = rec(e.id), p = personOf(e.id), x = P.find(y => y.id === e.id); if (!r.stem) continue;
    const want = avPhase(st) && !r.sent && p && p.present ? 1 : 0; if (want && r.avAt == null) r.avAt = ts;
    r.avk = want ? Math.min(1, (r.avk || 0) + dt / 1.2) : Math.max(0, (r.avk || 0) - dt / .9);
    if (r.avk <= 0 || !p || !x) continue;
    out.push({ r, x, slot: vision.people.indexOf(p) + 1, k: r.avk, grow: clamp((ts - (r.avAt ?? ts)) / 1.8) }); }
  return out.sort((a, b) => a.x.cx - b.x.cx).slice(0, 2); }
// (Hayeon, 8 Dec 09:23: "배경 흰색으로 두지 말고 절대 · 다른 색 조합의 그라로") behind the Auravatar: never white paper — a slow gradient of
// soft orbs in another colour combination (the elements the visitor's own spirit meets, not their own), from the quiet screen's palette, so the
// figure stands out against it. Drawn small and scaled up: smooth, cheap.
const avBgCv = document.createElement('canvas'); avBgCv.width = 90; avBgCv.height = 160; const avBgG = avBgCv.getContext('2d');
function avGround(list, ts){ const r = list[0] && list[0].r; groundOf(r ? Math.max(0, STEM_ORDER.indexOf(r.stem)) : 0, ts); }
function groundOf(own, ts, satK = .45){
  const e = own >> 1, a1 = ((e + 2) % 5) * 2, a2 = ((e + 3) % 5) * 2;   /* the two elements outside the figure's family: what it shapes, and what shapes it */
  const S = [a1, a2 + 1, a1 + 1, a2, a1, a2 + 1], w = avBgCv.width, h = avBgCv.height;
  const base = IDLE_HSL.body[a2]; avBgG.globalCompositeOperation = 'source-over'; avBgG.fillStyle = hsl(base[0], base[1] * satK * .9, clamp(base[2] - 4, 46, 58), 1); avBgG.fillRect(0, 0, w, h);
  S.forEach((si, i) => { const c = IDLE_HSL.body[si], x = w * (.2 + .6 * ((i * .37) % 1)) + Math.sin(ts * (.11 + i * .02) + i * 2.1) * w * .18, y = h * (.1 + .8 * ((i * .53 + .2) % 1)) + Math.cos(ts * (.09 + i * .02) + i * 1.3) * h * .12, R = w * (.45 + .2 * ((i * .29) % 1));
    const q = avBgG.createRadialGradient(x, y, 0, x, y, R); const sa = c[1] * satK, li = clamp(c[2] - 2, 48, 60);   /* (Hayeon, 8 Dec 09:44: "background보다 인간 아우라가 더 밝고 진했으면") the ground muted and mid-toned */ q.addColorStop(0, hsl(c[0], sa, li, .95)); q.addColorStop(.55, hsl(c[0], sa, li - 4, .6)); q.addColorStop(1, hsl(c[0], sa, li - 4, 0));   /* a step softer than the figure, never white */
    avBgG.fillStyle = q; avBgG.fillRect(0, 0, w, h); });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(avBgCv, 0, 0, W, H); }
// (Hayeon, 8 Dec 10:15–10:16: "감지된 사람 라인을 딸 필요도 없어 · 그 사람 있는 곳에 아우라 동그라미를 찍는 거야 · 하늘색 부분은 불필요 ·
// 동그라미들이 사람 궤적 따라서 + 팔까지") the Auravatar is the quiet screen's ringed orbs placed on the person: head, shoulders, elbows,
// hands, the trunk, the hips and the legs down to the floor, in the visitor's own family of colours. Each orb leaves a short fading trail as
// the person moves. No silhouette, no fill between the orbs.
const AV_TRAIL = new Map();
function avOrbs(list, ts){ const now = performance.now();
  for (const a of list){ const P0 = a.x, r = a.r; if (!P0 || !r) continue; const R = P0.face ? Math.max(P0.face.rx, P0.face.ry) : (P0.bw || 220 * u) * .3;
    const pts = bodyPoints(P0, R); if (P0.face) pts.unshift([P0.face.x, P0.face.y - P0.face.ry * .1, R * 1.5]);
    const I = s => Math.max(0, STEM_ORDER.indexOf(s)), own = I(r.stem), e = own >> 1, mo = ((e + 4) % 5) * 2, ch = ((e + 1) % 5) * 2, fam = [own, mo, own ^ 1, ch, own, mo + 1, own ^ 1, ch + 1];
    const k = a.k * avK * ease(clamp(((a.grow ?? 1) - .05) / .5));
    let T = AV_TRAIL.get(P0.id); if (!T){ T = []; AV_TRAIL.set(P0.id, T); }
    if (!T.length || now - T[T.length - 1].t > 90){ T.push({ t: now, pts: pts.map(q => [q[0], q[1], q[2]]) }); while (T.length > 9) T.shift(); }
    T.forEach((F, j) => { const age = (now - F.t) / 1000, ka = k * Math.max(0, .32 - age * .38); if (ka <= .01 || j === T.length - 1) return;
      F.pts.forEach(([x, y, s], i) => { const c = fam[i % 8], sp = orbSprite(IDLE_HSL.core[c], IDLE_HSL.body[c], IDLE_HSL.body[fam[(i + 3) % 8]]); orbDraw(sp, x, y, s * .8, ka); }); });
    pts.forEach(([x, y, s], i) => { const c = fam[i % 8], ring = fam[(i + 3) % 8], ph = i * 1.7 + P0.id, dx = Math.sin(ts * .6 + ph) * s * .12, dy = Math.cos(ts * .5 + ph) * s * .1, br = 1 + .06 * Math.sin(ts * 1.3 + ph);
      orbDraw(orbSprite(IDLE_HSL.core[c], IDLE_HSL.body[c], IDLE_HSL.body[ring]), x + dx, y + dy, s * 1.15 * br, .95 * k);
      if (i % 3 === 1){ const c2 = fam[(i + 5) % 8], an = ts * .7 + ph; orbDraw(orbSprite(IDLE_HSL.core[c2], IDLE_HSL.body[c2], IDLE_HSL.body[c]), x + Math.cos(an) * s * .9, y + Math.sin(an) * s * .7, s * .38, .95 * k); } }); } }
function avCover(list, ts){   // on the camera canvas, before the words: the picture fades to paper, and each head becomes its element face
  if (avK <= .001) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  g.globalAlpha = avK * (1 - CONFIG.avatarGhost); avGround(list, ts); g.globalAlpha = 1;
  if (CONFIG.avatarMode === 'thermal') avOrbs(list, ts);
  if (CONFIG.avatarFace) for (const a of list){ const f = a.x.face; if (!f) continue; const k = a.k * ease(clamp((a.grow - .25) / .5)), R = Math.max(f.rx, f.ry);
    const pg = g.createRadialGradient(f.x, f.y, R * .6, f.x, f.y, R * 1.08); pg.addColorStop(0, 'rgba(246,244,239,1)'); pg.addColorStop(1, 'rgba(246,244,239,0)');
    g.globalAlpha = a.k; g.fillStyle = pg; g.fillRect(f.x - R * 1.1, f.y - R * 1.1, R * 2.2, R * 2.2); g.globalAlpha = 1;   // the ghost of the real face is covered, not lit
    drawElementFace(g, a.r.stem, f.x, f.y, R * .78, ts, k); }
  g.restore(); }
function avFrame(list, dt){
  if (!avFx || CONFIG.avatarMode === 'thermal') return;   /* (QA 8 Dec) the orbs Auravatar does not use the WebGL figure: not drawn at all (it stalled the walk-out wash) */ const t0 = performance.now(), st = flow.state;
  const fw = vision.fw || 1, fh = vision.fh || 1, S = view.S || 1, map = [W / (S * fw), -view.ox / (S * fw), H / (S * fh), -view.oy / (S * fh)];
  const people = list.map(a => { const X0 = a.x, f = X0.face; return { slot: a.slot, k: a.k, grow: a.grow, heart: X0.heart ? [X0.heart[0] / W, X0.heart[1] / H] : [X0.cx / W, X0.cy / H],
    face: (CONFIG.avatarFace || CONFIG.avatarMode !== 'dots') && f ? { x: f.x / W, y: f.y / H, rx: f.rx * 1.05 / W, ry: f.ry * 1.05 / H } : null, colors: avColors(a.r), field: avField(a.r) }; });
  let bridge = null; const ps = pairState;
  if (people.length === 2 && ps.k > 0 && ps.ev){ const o = ps.ev.outer || {}; const top = (pp, X0) => X0.x.face ? [X0.x.face.x / W, (X0.x.face.y - X0.x.face.ry * 1.45) / H] : [pp.heart[0], pp.heart[1] - .16];   // over the heads, like a rainbow: bodies that touch would hide a line between the hearts
    bridge = { a: top(people[0], list[0]), b: top(people[1], list[1]), k: ps.k * Math.min(people[0].k, people[1].k), dir: o.from === 'B' ? -1 : 1 }; }
  const wind = [CONFIG.worldSide === 'left' ? -1 : 1, st === 'walk' ? ease(clamp(flow.t / 1.5)) : 0];
  avFx.frame(dt, { labels: vision.labels, map, people, bridge, wind, holes: qrRects.map(([x0, y0, x1, y1]) => [x0 / W, y0 / H, x1 / W, y1 / H]), veil: ['card', 'walk', 'cool'].includes(st) ? [0, (H - 560 * u) / H, (W - 380 * u) / W, 1] : null }); figCompose(list, dt);
  avLast = { n: people.length, bridge, pk: ps.k, ev: !!ps.ev }; avMs += (performance.now() - t0 - avMs) * .1; }

// ───────── frame ─────────
let fps = 60, fpsN = 0, fpsT = 0, workMs = 0, lastNow = performance.now(), hudT = 0, adminT = 0, presence = 0;
const FPS_CAP = q.has('bench') ? 0 : +(q.get('fps') ?? 60);
const BEHIND = q.get('behind') || 'auto'; let slowT = 0;   // ?behind=1 | .5 pins the behind layer's resolution; auto halves it when frames run long
if (BEHIND !== 'auto') R.setBehindScale(+BEHIND === .5 ? .5 : 1);
function frame(now){
  const cap = FPS_CAP ? Math.min(FPS_CAP, workMs > 13 ? 30 : FPS_CAP) : 0;
  if (cap && now - lastNow < 1000 / cap - 2){ requestAnimationFrame(frame); return; }
  const dt = Math.min(.1, (now - lastNow) / 1000); lastNow = now; const t0 = performance.now(), t = now / 1000;
  try { step(now, t, dt); } catch (err){ console.error(err); }
  workMs += (performance.now() - t0 - workMs) * .08;
  R.q = workMs > 14 ? .4 : workMs > 11 ? .6 : workMs < 8 ? 1 : R.q;
  if (BEHIND === 'auto'){ if (workMs > 12) slowT += dt; else if (workMs < 6) slowT -= dt; slowT = clamp(slowT, -3, 3); if (slowT >= 3) R.setBehindScale(.5); if (slowT <= -3) R.setBehindScale(1); }
  fpsN++; if (now - fpsT > 500){ fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; }
  if (debugOn && now - hudT > 200){ hudT = now; hud(); }
  if (now - adminT > 500){ adminT = now; adminCh.post({ type: 'cv-live', fps, detectMs: vision.stats.detectMs, gains: vision.gains, workMs: +workMs.toFixed(1), state: flow.state }); }
  requestAnimationFrame(frame);
}
function step(now, t, dt){
  faceRecognise(nowSec()); if (flow.state === 'bless' && flow.t > 1) for (const e of flow.session){ const r = rec(e.id); if (!r.fid2){ r.fid2 = true; rememberFace(r); } }   // a first look, before the photo
  const people = vision.step(now); bgFilter(people, now); fitView(); for (const p of people) if (p.present && !p.nwSent) faceFeat(p);
  const ts = nowSec(); qrRects = [];
  // someone who entered and is still standing here a while later is read as someone new (Version B)
  for (let i = people.length - 1; i >= 0; i--){ const p = people[i]; if (p.nwSent && p.present && ts - p.nwSentAt > CONFIG.forgetSec){ people.splice(i, 1); V.delete(p.id); } }
  if (now - maskAt > CONFIG.maskEvery) rebuildMasks(now);
  const cands = people.filter(p => p.present && p.geo && p.geo.faceSeen && !p.nwSent).map(p => { const G = geomOf(p); return { id: p.id, x: G ? G.cx : 0 }; });
  lastCands = cands; for (const c of cands) recentSeen.set(c.id, { x: c.x, t: ts }); for (const [id, v] of recentSeen) if (ts - v.t > 5) recentSeen.delete(id);
  seenFaces = cands.length; seenBodies = people.filter(p => p.present && p.geo && !p.nwSent).length;
  if (phantom){ const st = flow.state, inSess = flow.session.some(e => e.id === phantom.id), free = cands.filter(c => !flow.session.some(e => e.id === c.id));
    if (!inSess && phantom.fed || st === 'idle' || st === 'loop' || ts - phantom.at > 150) phantom = null;
    else { phantom.fed = true; if (st === 'walk'){ phantom.walkAt = phantom.walkAt ?? ts; if (ts - phantom.walkAt > 6) phantom.stop = true; }   // the card and QR stay a while, then the seat goes to the world
      if (free.length && ['noticed', 'mission', 'name', 'birth', 'reading', 'pose', 'count', 'click', 'photo', 'reveal', 'meet', 'read', 'card'].includes(st) && !phantom.stop) phantom.stop = true;   // the real person is in view: the seat is handed to them (flow relink)
    } }
  const fc = phantom && !phantom.stop ? [...cands, { id: phantom.id, x: phantom.x }] : cands;
  const evs = flow.update(dt, ts, fc), done = evs.length; for (let i = 0; i < done; i++) onEvent(evs[i], ts);
  if (cardHold && (flow.state === 'card' || flow.state === 'walk')) for (const x of flow.session) x.missing = 0;   // while the QR is held up for them, only the hold below decides when they have gone (QA 10 Dec: the flow's own 2.5 s ended it)
  if (cardHold){ const st = flow.state, e = ts - cardHold.at, here = seenNow().length > 0 || vision.people.some(p => p.present && !p.ghost && p.geo && p.geo.faceSeen); if (here) cardHold.seen = ts;   // (QA 9 Dec 23:40) the pose people too: seenNow() is not kept up after the photo
    if (st !== 'card' && st !== 'walk') cardHold = null;
    else if (e > 30 || (e > 8 && ts - (cardHold.seen ?? cardHold.at) > 1.5)){ cardHold = null; for (const x of flow.session) flow._send(x, 'done', ts); } }
  scanPass(now, ts); dwellCheck(dt, ts); blessTick();
  for (const ev of flow.drain().slice(done)) onEvent(ev, ts);   // a seat made by a QR or by standing still (after the update) is handled too — its 'There you are.' was lost before; each event once
  for (const e of flow.session){ const p = personOf(e.id), r = rec(e.id); if (p && p.present) trackMotion(r.motion, p.kp, p.bw, vision.fh / vision.fw, p.handsUp || 0, dt); if (!r.name && e.name) r.name = e.name; }
  flash = Math.max(0, flash - dt * 2.4); padErr = Math.max(0, padErr - dt);
  // the pictures' records
  const st = flow.state, pre = ['noticed', 'mission', 'name', 'birth', 'reading', 'pose', 'count', 'click', 'photo'].includes(st);
  presence = lerp(presence, st === 'idle' || st === 'loop' || st === 'choose' ? 0 : 1, Math.min(1, dt * 2.2));
  const coolK = st === 'cool' ? 1 - ease(flow.t / flow.C.cool) : 1;
  const P = [];
  for (const e of flow.session){
    const p = personOf(e.id), r = rec(e.id); let G = geomOf(p);
    /* (Hayeon, 8 Dec 17:23: "아우라 계산 중에 얼굴 감지가 끊어지면 … 생화면 나오다 나중에 갑자기 다시 효과") a visitor the camera loses for a moment
       keeps their aura where they last were, until they come back or walk out */
    if (G && p && p.present) r.lastG = G; else if (r.lastG && !r.sent && st !== 'cool') G = r.lastG;
    if (!G) continue;
    if (r.sent) r.out = Math.max(0, r.out - dt / 1.2); else r.out = Math.min(1, r.out + dt);
    const orbsOnly = CONFIG.groupOrbs && flow.session.length > 1;   // two or more (13:41): no background colour, no body aura — just the big orbs
    const rk = r.layers && !orbsOnly ? { veil: lk('veil'), above: lk('above'), sides: lk('sides'), ground: lk('ground'), halo: lk('halo'), crown: lk('crown'), hands: lk('hands') } : { veil: 0, above: 0, sides: 0, ground: 0, halo: 0, crown: 0, hands: 0 };
    r.hu = r.hu || [0, 0]; r.hu = [0, 1].map(i => lerp(r.hu[i], (i ? G.hands.R : G.hands.L)[2] || 0, Math.min(1, dt * 2.5)));   // a raised hand, smoothed
    P.push({ id: e.id, r, handUp: r.hu, stem: r.stem, chart: r.chart, layers: revealK() > 0 ? r.layers : null, ...G, edge: edges.get(e.id) || [], inside: insideFor(p), k: rk, shimmer: pre && p && p.present ? presence * (!flow.current() ? 1 : flow.current() === e ? 1.25 : .4) : 0, out: r.out * coolK, walking: st === 'walk' || st === 'cool' });
  }
  // before SPACE: everyone the camera sees gets the neutral shimmer — faint for a body, full once the face is seen too (so you can tell you were seen)
  if (st === 'idle' || st === 'loop' || st === 'choose') for (const p of people){ if (!p.present || p.nwSent || flow.entry(p.id)) continue; const G = geomOf(p); if (!G) continue;
    const r = rec(p.id); r.idleK = Math.min(1, (r.idleK || 0) + dt * 1.5); const fs = p.geo && p.geo.faceSeen ? 1 : .35;
    P.push({ id: p.id, r, handUp: [0, 0], stem: null, chart: null, layers: null, ...G, edge: edges.get(p.id) || [], inside: insideFor(p), k: { veil: 0, above: 0, sides: 0, ground: 0, halo: 0, crown: 0, hands: 0 }, shimmer: r.idleK * fs, out: 1, walking: false }); }
  for (const p of P) if (p.crown) p.orb = orbAt(p, ts);   // the threads join the orbs
  // the surroundings: each revealed person's band of the screen, split between them
  const rev = P.filter(x => x.layers).sort((a, b) => a.cx - b.cx);
  rev.forEach((x, i) => { const a = i ? (rev[i - 1].cx + x.cx) / 2 : 0, b = i < rev.length - 1 ? (x.cx + rev[i + 1].cx) / 2 : W; x.band = [a, b]; x.sides = rev.length === 1 ? [-1, 1] : i === 0 ? [-1] : i === rev.length - 1 ? [1] : []; });
  for (const x of P) if (!x.band) x.band = [0, W];
  // two people close together: connect
  updatePair(rev, ts, dt);
  // ── draw ──
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, W, H);
  vision.drawSource(g, view.S, view.ox, view.oy, 1);
  // (7 Dec 20:12, Hayeon: "흰색-컬러 반복이 아니라 카메라화면-컬러-카메라화면-컬러 · 카메라화면은 대기때는 뿌얘도 되고 · 제목 등 잘 보이게")
  // the empty room is never covered: it stays the camera, softened (blurred, a thin paper veil) so the words read and a passer-by still sees themself
  /* (Hayeon, 8 Dec 15:22: "그 흰색 블러되는 효과 없어도 돼 카메라 화면에서") the camera stays clear: no softening, no veil, no paper bands (?haze=1 brings them back) */
  if (HAZE && hazeK > .01){ g.save(); g.filter = `blur(${(9 * hazeK * u).toFixed(1)}px)`; g.drawImage(g.canvas, 0, 0); g.restore();
    /* (Hayeon, 8 Dec 10:22: "대기화면 루핑 때 흰색으로 물들며 끊기는") no paper veil: a light lobby wall made the camera part cream-white. The softened
       camera takes a soft tint of the five colours instead (the spirit drifts with time), so it is never a white screen */
    g.globalAlpha = .5 * hazeK; groundOf(Math.floor(performance.now() / 47000) % 10, nowSec(), .8); g.globalAlpha = 1; }
  // (20:15, Hayeon: "컬러부분은 만들어놨던거 너무 좋으니까 그대로") under the colour the room is paper again, exactly as before: the colour is not mixed
  // with the camera picture; the camera shows only in the colourless part of the loop
  /* (8 Dec 10:22) the paper comes only after the coloured ground has covered the camera (the field's ground orbs arrive first now), and
     leaves before it: between, the colour lies over the softened camera — never a white page */
  { const pk = clamp((lastDis - .35) / .5); if (pk > .001){ g.globalAlpha = pk * pk * (3 - 2 * pk); g.fillStyle = '#F6F4EF'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
  const avList = avPeople(P, ts, dt); avK = avList.length ? Math.min(1, avK + dt / 1.2) : Math.max(0, avK - dt / .9);
  const avFull = avK > .999;   // the Auravatar has taken over: the light aura underneath is not drawn at all
  if (CONFIG.glow > 0) for (const x of P) if (x.face) softGlow(g, x.face, CONFIG.glow * (x.out ?? 1));
  // 6 Dec (tests/qr-e2e.py): the keypad's way takes a plain photo here and another with the aura at the reveal; the QR and standing-
  // still way has no second reveal — the aura is already in bloom at the click — so its one photo is taken further down, with the
  // aura and its lights drawn and before the words, from a frame drawn without the viewfinder and the flash
  const shootNow = snapPending && flow.passMode;
  if (snapPending && !shootNow){ snapPending = false; snapshot(); sendPhoto(); }
  const lightNow = LIGHT && revealK() > 0;   // (20 Nov) light and particles in place of the fill
  if (lightNow && !avFull) drawLight(P, ts, dt);
  if (flow.passMode && ['bloom', 'bless', 'count', 'click', 'photo', 'card', 'walk'].includes(st) && !avFull) drawSwarm(P, ts);   // the lights stay: the aura is these lights
  R.draw(g, { noShutter: shootNow, t, u, people: lightNow ? P.map(x => ({ ...x, layers: null, k: { veil: 0, above: 0, sides: 0, ground: 0, halo: 0, crown: 0, hands: 0 }, shimmer: 0 })) : P, cloud: CONFIG.cloud, veilRise: revealK() > 0 ? ease(Math.min(1, revealK() / .34)) : 1, hum: !CONFIG.orbsBefore, shimmer: !CONFIG.orbsBefore, mask: q.get('mask') === '0' ? null : maskQ, todayTerm: TODAY_TERM, veilA: lightNow || LIGHT ? 0 : CONFIG.groupOrbs && flow.session.length > 1 ? 0 : .16,   /* (27 Nov 15:19, Hayeon: "사람 제외한 배경을 채우는 반투명한 흰색 안개가 없어야") no veil over the room while waiting: the camera picture is shown as it is */ idle: (1 - presence) * (P.length ? (CONFIG.orbsBefore ? 0 : .45) : 1), links: revealK() > 0 ? 0 : 1, maskGrow: !CONFIG.groupOrbs && flow.session.length > 1 && revealK() > 0 ? 12 * u : 0, meeting: pairState.k > 0 && pairState.a ? { a: pairState.a, b: pairState.b, ev: pairState.ev, k: pairState.k, e: pairState.e } : null,
    walk: st === 'walk' ? ease(flow.t / 1) : st === 'cool' ? coolK : 0, worldSide: CONFIG.worldSide, finder: ['pose', 'count', 'click'].includes(st) ? (st === 'click' ? 1 - ease(flow.t / flow.C.click) * .3 : 1) : 0, flash });
  if (!(st === 'idle' || st === 'loop' || st === 'choose')) idleFx.parts.length = 0;
  if (flow.state === 'meet' && !LIGHT) meetWash(P, ts);   // the meeting floods the background with both colours (13:55)
  if (st === 'reading' && flow.passMode) drawRoll(P, ts);
  if (revealK() > 0 && ['bloom', 'bless', 'count', 'click', 'photo', 'reveal', 'meet', 'read'].includes(st)) drawVisitBody(P, ts, Math.min(1, revealK() / .62));
  { const sp = flow.session.length > 1 && ['bless', 'count', 'meet', 'read', 'card'].includes(st) ? P.filter(p => p.heart && p.r && p.r.stem) : []; if (!['idle', 'loop', 'choose'].includes(st)) drawPairScore(sp.length >= 2 ? chemPair(sp) : null, ts, sp.length >= 2 && !avFull); }
  if (flow.session.length > 1 && revealK() > 0){ drawOrbs(P, ts); if (!avFull) drawExchange(P, ts, dt); }
  else if (st === 'idle' || st === 'loop' || st === 'choose'){ g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);   // (20 Nov) a big orb in each person's own colour, particles, and a line that mixes when two stand close
    drawIdle(P, ts, dt); }
  else if (revealK() === 0 && flow.session.length && !flow.passMode){   /* (Hayeon, 8 Dec 08:53: "얼굴에 흰점") the pale seat orb above the head is gone from the QR / stand-still path */ g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); seatOrbs(P, ts); }
  if (st === 'reveal' && !photoDone && revealK() > .97) takePhoto();
  if (shootNow){ snapPending = false; photoDone = true; snapshot(true); sendPhoto(); }
  avCover(avList, ts);
  if (exitFills.length) drawExitFills(g, performance.now() / 1000);
  greetCheck(); clearQRZones(); if (HAZE) R.paper(g, u); R.grain(g); drawWords(t, P); drawQRHint(); drawAvPop(ts); drawBlessWords();
  avFrame(avList, dt); stepField(dt);
  if (st === 'idle' && soundOn && ts - lastBreathe > 20){ lastBreathe = ts; snd(A => A.UI.breathe(Tone.now() + .05, 1)); }
}
function updatePair(rev, ts, dt){
  const S = pairState, live = rev.filter(x => !x.r.sent && x.out > .5);
  if (live.length >= 2){
    const [a, b] = live, ratio = closeness(a, b), key = a.id + '-' + b.id;
    if (key !== S.key){ S.key = key; S.on = false; S.ev = null; }
    const was = S.on; S.on = nextConnected(S.on, ratio); S.a = a; S.b = b;
    if (S.on && !was){
      S.ev = a.chart && b.chart ? SAJU.meet(a.chart, b.chart) : { outer: SAJU.stemRelation(a.stem, b.stem), inner: null, undertones: [], extra: [] };
      S.line = pairLine(S.ev, displayName(a.r), displayName(b.r), a.stem, b.stem); S.at = ts; S.e = 0;
      const id = a.r.pairId || b.r.pairId || 'p' + Date.now().toString(36); a.r.pairId = b.r.pairId = id;
      if (ts - S.playedAt > 6){ S.playedAt = ts; snd(A => A.relation(S.ev.outer, { day: a.stem, branch: a.chart ? a.chart.pillars.day[1] : '酉' }, { day: b.stem, branch: b.chart ? b.chart.pillars.day[1] : '酉' })); }
    }
    if (S.on){ a.r.pairAt = b.r.pairAt = ts; S.e += dt; }
  } else { S.on = false; if (S.a && live.length >= 1){ const keep = live.find(x => x.id === S.a.id || x.id === S.b.id); if (keep){ if (keep.id === S.a.id) S.a = keep; else S.b = keep; } } }
  S.k = S.on ? Math.min(1, S.k + dt / PAIR.fadeIn) : Math.max(0, S.k - dt / PAIR.fadeOut);   // stepping apart leaves a fading trace
  if (S.k <= 0 && !S.on){ S.a = S.b = null; S.ev = null; }
  if (S.k > 0 && S.a && S.b){ const fa = rev.find(x => x.id === S.a.id), fb = rev.find(x => x.id === S.b.id); if (fa) S.a = fa; if (fb) S.b = fb; }
}
function hud(){
  const s = vision.stats, people = vision.people;
  $('debug').textContent = [
    `CLOSER · aura (Version NEW)   fps ${fps} · work ${workMs.toFixed(1)} ms a frame · lod ${R.q} · behind ${R.bs}×`,
    `detect      ${s.detectFps} fps · ${s.detectMs.toFixed(1)} ms · ${s.model}${s.delegate ? ' (' + s.delegate + ')' : ''} · ${s.state}${noCamera ? ' · NO CAMERA' : ''}`,
    `found       ${s.found ?? '—'} this frame · ${vision.people.filter(p => p.present).length} present · ${vision.C.poseMode}${vision.C.tiles ? ' + tiles' : ''} · ${s.pose || 'lite'} · tiles ${(vision.tiles || []).map(t => Math.round(t.w) + '×' + Math.round(t.h)).join(' + ') || '—'}`,
    `camera      ${camState.using || '—'}${camState.note ? ' · ' + camState.note : ''}`,
    `sound       ${(window.__soundOut && window.__soundOut.note) || "-"}`,
    `frame       ${vision.fw}×${vision.fh} rot ${CONFIG.rotate}${CONFIG.mirror ? ' mirror' : ''} · screen ${W}×${H} · u ${u.toFixed(2)}`,
    `flow        ${flow.state} ${flow.t.toFixed(1)}s · session ${flow.session.map(e => '#' + e.id + (e.done ? (e.chart ? ' ' + e.chart.pillars.day.join('') : ' ' + (e.stem || '?')) : ' …') + (e.sent ? ' sent' : '')).join(', ') || '—'}`,
    `pair        ${pairState.on ? 'connected' : pairState.k > 0 ? 'trace' : '—'}${pairState.ev ? ' · ' + pairState.ev.outer.type + (pairState.ev.inner ? ' / ' + pairState.ev.inner.type : '') : ''} · k ${pairState.k.toFixed(2)}`,
    `world       ${Date.now() - worldAlive < 4000 ? 'connected' : 'offline'} · sent ${sentCount} · side ${CONFIG.worldSide} · phones ${phoneBase || 'off'}`,
    `qi          ground ${qiField ? groundKind + ' k ' + fieldK.toFixed(2) + ' · ' + fieldMs.toFixed(1) + ' ms cpu · ' + qiField.size.join('×') : 'off'} · auravatar ${avFx ? 'k ' + avK.toFixed(2) + ' · ' + avMs.toFixed(1) + ' ms cpu · ' + avFx.size.slice(0, 2).join('×') : 'off'}`,
    `sound       ${soundOn ? (muted ? 'muted' : 'on') : 'off (press a key)'}${override ? ' · pinned ' + STEM[override].hanja : ''}`,
    `people      ${people.length} · ` + people.map(p => `#${p.id}${p.present ? '●' : '○'}${p.reading ? STEM[p.reading.stem].hanja : '··'}${p.nwSent ? ' entered' : ''}`).join('  '),
    '', 'keys: letters/enter name · digits birthday (backspace, esc, L lunar) · d debug · m sound · f fullscreen (alt+ while typing)',
    'operator: alt+1–9, alt+0 pin 甲木…癸水 · alt+backspace unpin' + (CONFIG.model === 'sim' ? ' · sim: mouse = #1, drag others, +/- people, space hands' : ''),
  ].join('\n');
}

// ───────── boot ─────────
resize();
if (debugOn) $('debug').classList.add('on');
startSound();
Promise.all(['italic 100px "Instrument Serif"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).catch(() => {});
if (CONFIG.model === 'sim'){ await vision.init(null); vision.setSimSize(W, H); }
else {   /* (Hayeon, 8 Dec 15:50: no webcam → a blackout every 5 s, never the quiet screen) the page keeps running without a camera (an empty room:
     colour / words in turn) and asks for the webcam again every 5 s or when a device is plugged in, in place */
  const goVision = () => vision.init(video).then(() => { vision.tune(loadSettings().cv); if (vision.stats.state === 'error') setTimeout(() => location.reload(), 30000); });
  let trying = false; const tryCam = async () => { if (trying || !noCamera) return; trying = true; noCamera = false; if (await startCamera()) goVision(); trying = false; };
  if (await startCamera()) goVision();
  else { setInterval(tryCam, 5000); navigator.mediaDevices.addEventListener && navigator.mediaDevices.addEventListener('devicechange', () => setTimeout(tryCam, 800)); } }
window.__aura = { R, flow, vision, rebuildMasks, drawWords, V, pad, pairState: () => pairState, people: () => vision.people, sent: () => sentCount, workMs: () => workMs, fps: () => fps, version: 'new', field: () => ({ on: !!qiField, k: fieldK, ms: fieldMs }), avatar: () => ({ on: !!avFx, k: avK, ms: avMs, last: avLast }) };
requestAnimationFrame(frame);
