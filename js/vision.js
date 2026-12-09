// Unseen Chorus v2 — Step 1 vision (PLAN §3, §4).
// Camera frame → people (pose + per-person mask) → stable ids → upper-body colour vote.
// Privacy: frames live only in memory on this machine. Nothing here stores or sends
// pixels; downstream code only ever sees keypoints, masks-as-labels and the reading.
import { STEM_ORDER, ELEMENT_ORDER, ELEMENT_HUES } from './elements.js';

export const CONFIG = {
  maxPeople: 5,          // Step 1 limit: up to 5 faces wear their aura on the idle screen (Hayeon, 7 Dec 21:44); a reading is still for 1–2
  detectW: 384,          // width the pose model sees (frame is scaled down to this)
  sampleW: 128,          // width of the colour-sampling grid and the label map
  minVis: 0.5,           // keypoint visibility needed to trust it
  smooth: 0.55,          // keypoint EMA (1 = no smoothing)
  detectInterval: 66,    // ms between pose detections. It blocks the page while it runs, and every frame was the camera screen's stutter. 15 a second follows a person well enough
  colourEvery: 200,      // ms between readings of clothes colour, which are slow to change anyway
  lostSec: 0.6,          // missing this long near a frame edge = walked out
  lostMidSec: 2.5,       // missing mid-frame (hidden behind someone) waits longer before counting as gone
  edgeX: 0.12,
  matchDist: 0.2,        // max centre jump between frames (× frame width) for the same id
  // several people at once (Hayeon, 9 Nov 13:16 — two people kept 'switching'). The pose model squeezes its input into a small square, so in a tall
  // camera frame each person is tiny and only the clearest one is found, frame by frame. The model now sees a square crop of the frame where people
  // stand (the top of a portrait frame, the middle of a landscape one) at a higher resolution, and someone the model skips for a frame stays present.
  detectCrop: false, cropTop: 0.03, detW: 512,   // (on for the aura screen: camera-new.js) square crop starting this far down a tall frame; the crop is scaled to detW × detW
  poseMode: 'VIDEO',     // 'IMAGE' (the aura screen): a fresh detection every time. In VIDEO mode MediaPipe follows the people it already has
                         // and finds a second one only now and then, so two people took turns being seen (Hayeon, 9 Nov 13:21)
  tiles: false,          // (camera-new: on) cover the part of the frame on screen with square tiles, one detection each, merged
  minRel: 0.3,           // a body narrower than this share of the widest one is someone far behind (or a face on a phone): not a visitor (9 Dec: was .45 — several people at different distances should all show)
  faceAssist: true,      // (9 Dec 08:45) a second look for faces alone (vendor/models/face_landmarker.task): a face low in the picture, or one the pose model misses, still counts
  minBw: 0.035,          // and never narrower than this share of the frame width (9 Dec: .05 — groups further back were dropped)
  presentHold: 0.8,     // s: not found for a moment still counts as present (the model often finds people on alternate frames)
  voteSmooth: 0.12,      // colour vote EMA per detection
  minPixels: 24,         // fewer sampled pixels than this → keep the previous reading
  traceMin: 0.1,         // second element shown as "a trace of…" above this share
  torsoTop: 0.12,        // sample region starts this far (× shoulder width) below the shoulders (skip neck)
  torsoLen: 1.35,        // torso length (× shoulder width) when hips are not visible
  torsoInset: 0.08,      // pull the sample region in from the shoulder edges
  faceExpand: 1.4,       // face exclusion circle, × face radius
  skin: { cb: [78, 126], cr: [134, 172], minY: 45, tolerance: 10, minFacePixels: 6, maxShare: 0.45, faceInner: 0.55, ease: .1 },
  light: { strength: 0.75, min: 0.78, max: 1.28, ease: .03, stride: 3 },
  accent: { greyMin: 0.55, min: 0.12, chroma: 0.28, lMin: 18, lMax: 86, blackKeep: 0.45 },   // Version B: a strong colour on colourless clothes
  second: 0.1,           // a second clothing colour needs this share to be remembered
  hair: { band: 0.45, minPixels: 3 },   // band at the top of the head, × head radius. Colour only; never skin (hairFrom)
  // Hayeon: Wood and Water hardly ever came up. So the colours follow 오방색: 靑 (blue and green together) is Wood, 黑 is Water.
  colour: {
    achroma: 0.12,       // chroma below this = grey / white / black
    black: 20,           // anything this dark → 壬, whatever tint the webcam gives it
    dark: 34,            // colourless and darker than this = charcoal, washed black → 癸. Lighter = grey → 庚
    dullDark: { l: 28, s: 40 },                   // dark and barely tinted is still black → 壬 (black clothes under warm or cool light)
    navy: { h: [195, 285], l: 28 },               // dark blue counts with black → 壬
    woodH: [70, 250],    // green through blue → 木. 250–285 (indigo, periwinkle) stays 水
    yinL: 60,            // the one yin/yang rule: lighter than this = 陰, for every element and for greys
    yinDullS: 28, yinDullL: 45,                   // … or greyed out and not dark (dusty pink, slate) = 陰
    brownH: [8, 50], brownL: 38,                  // dark orange/yellow = brown → 戊
  },
  gain: { 木: 1.2, 火: .92, 土: .88, 金: 1, 水: 1.2 },   // how much a share of each element counts when they compete (admin.html)
  mediapipe: {                // local copies first (offline after install), CDN as a fallback
    local: './vendor/tasks-vision', localPose: './vendor/models/pose_landmarker_lite.task',
    cdn: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',
    pose: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
    // ?pose=full: the larger model, better with several people (needs vendor/models/pose_landmarker_full.task, or the internet)
    localFull: './vendor/models/pose_landmarker_full.task', poseFull: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
  },
  // NOTE: MoveNet loads its model from tfhub.dev, which no longer serves it (404, Nov 2026).
  // ?model=movenet is kept for comparison only; MediaPipe is the exhibition model.
  movenet: [
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-core@4.10.0/dist/tf-core.min.js',
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-converter@4.10.0/dist/tf-converter.min.js',
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-webgl@4.10.0/dist/tf-backend-webgl.min.js',
    'https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.0/dist/pose-detection.min.js',
  ],
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ───────────────────────── colour reading (pure) ─────────────────────────
export function rgbToHsl(r, g, b){
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn){
    const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s * 100, l * 100];
}
export function hslToRgb(h, s, l){
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
const inRanges = (h, ranges) => ranges.some(([a, b]) => h >= a && h < b);

/**
 * One rule for yin and yang, for every element: 진하면 陽, 연하면 陰. A deep or vivid colour is Yang,
 * a pale or dusty one is Yin. Light enough (l ≥ yinL), or greyed out and not dark (s < yinDullS, l ≥ yinDullL).
 */
export function isYin(l, s, C = CONFIG.colour){ return l >= C.yinL || (s < C.yinDullS && l >= C.yinDullL); }

/**
 * One pixel → stem index 0–9 (STEM_ORDER). Stems are ordered element × (陽, 陰), so
 * index = element * 2 + yin with elements 木火土金水.
 * Colourless: black is the deep end of Water (壬), charcoal its faded end (癸), grey Yang Metal (庚), white and light grey Yin Metal (辛).
 */
export function classifyPixel(r, g, b, C = CONFIG.colour){
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255;
  const chroma = mx - mn, l = (mx + mn) * 50;
  if (l < C.black) return 8;                                                // 壬 black
  if (chroma < C.achroma) return l < C.dark ? 9 : l >= C.yinL ? 7 : 6;      // 癸 charcoal / 辛 white, light grey / 庚 grey
  const [h, s] = rgbToHsl(r, g, b), yin = isYin(l, s, C) ? 1 : 0;
  if (l < C.dullDark.l && s < C.dullDark.s) return 8;                       // 壬 black in tinted light
  if (l < C.navy.l && h >= C.navy.h[0] && h < C.navy.h[1]) return 8;        // 壬 navy
  if (h >= C.brownH[0] && h < C.brownH[1] && l < C.brownL) return 4;        // 戊 brown
  if (inRanges(h, ELEMENT_HUES.火)) return 2 + yin;
  if (inRanges(h, ELEMENT_HUES.土)) return 4 + yin;
  if (h >= C.woodH[0] && h < C.woodH[1]) return 0 + yin;                    // 木 green, teal, blue
  return 8 + yin;                                                           // 水 indigo, periwinkle
}
/** colourless pixel? (black, grey, white) */
export function isAchromatic(r, g, b, C = CONFIG.colour){ const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255; return mx - mn < C.achroma || (mx + mn) * 50 < C.black; }

// ───────────────────────── skin and light (pure) ─────────────────────────
// A warm skin tone in the sampled area pulled most readings to Fire and Earth. Skin is dropped from the vote:
// the person's own face colour gives a tight model, a general range is the fallback. It is used for this one
// calculation in memory and is never stored or sent. If nearly the whole body looks like skin, those are
// skin-coloured clothes (beige, tan), so they count after all.
export function toChroma(r, g, b){ return { y: .299 * r + .587 * g + .114 * b, cb: 128 - .169 * r - .331 * g + .5 * b, cr: 128 + .5 * r - .419 * g - .081 * b }; }
export function inSkinRange(r, g, b, C = CONFIG.skin){ const { y, cb, cr } = toChroma(r, g, b); return y > C.minY && r > g && g >= b * .92 && cb >= C.cb[0] && cb <= C.cb[1] && cr >= C.cr[0] && cr <= C.cr[1]; }
/** median chroma of face pixels, or null when they are not skin (a face mask, a hand, a bad frame) */
export function skinModelFrom(pixels, C = CONFIG.skin){
  if (pixels.length < C.minFacePixels) return null;
  const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1], ch = pixels.map(p => toChroma(p[0], p[1], p[2]));
  const m = { cb: mid(ch.map(c => c.cb)), cr: mid(ch.map(c => c.cr)) };
  return m.cb >= C.cb[0] && m.cb <= C.cb[1] && m.cr >= C.cr[0] && m.cr <= C.cr[1] ? m : null;
}
export function isSkinPixel(r, g, b, model, C = CONFIG.skin){
  if (!model) return inSkinRange(r, g, b, C);
  const { y, cb, cr } = toChroma(r, g, b);
  return y > C.minY && Math.hypot(cb - model.cb, cr - model.cr) < C.tolerance;
}
/**
 * Warm or cool room light would tint everything. Mean colour of the background → channel gains that pull it
 * partway to neutral (grey world), limited so a strongly coloured wall can't shift clothes too far.
 */
export function whiteBalanceGains(r, g, b, C = CONFIG.light){
  const m = (r + g + b) / 3; if (!(m > 8) || !r || !g || !b) return [1, 1, 1];
  return [r, g, b].map(v => Math.max(C.min, Math.min(C.max, 1 + (m / v - 1) * C.strength)));
}

/**
 * Ten stem bins (counts or shares) → reading. The element with the most votes wins;
 * 陰 if its 陰 bin outweighs its 陽 bin. The runner-up is the trace (PLAN §3 rules 2–3).
 */
export function readStem(bins, traceMin = CONFIG.traceMin, gain = null){
  const el = ELEMENT_ORDER.map((_, i) => bins[i * 2] + bins[i * 2 + 1]);
  const total = el.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return null;
  const weigh = i => el[i] * (gain ? gain[ELEMENT_ORDER[i]] ?? 1 : 1);   // the gains decide who wins; the ratio on the card stays true
  const order = el.map((v, i) => i).sort((a, b) => weigh(b) - weigh(a));
  const top = order[0], yin = bins[top * 2 + 1] > bins[top * 2];
  const ratio = order.filter(i => el[i] > 0).map(i => [ELEMENT_ORDER[i], el[i] / total]);
  return {
    element: ELEMENT_ORDER[top], yin, stem: STEM_ORDER[top * 2 + (yin ? 1 : 0)],
    ratio, trace: ratio[1] && ratio[1][1] >= traceMin ? ratio[1][0] : null,
  };
}

// Version B: black, grey and white clothes would put most winter visitors in two or three spirits.
// When the clothes are mostly colourless and there is a clear strong colour on them (scarf, bag, print),
// that colour names the spirit, and the colourless part stays in the ratio.
/** bins: all pixels · vivid: only strongly coloured pixels · grey: share of colourless pixels (all shares of the body) */
export function readWithAccent(bins, vivid, grey, C = CONFIG){
  const r = readStem(bins, C.traceMin, C.gain); if (!r) return null;
  const el = ELEMENT_ORDER.map((_, i) => vivid[i * 2] + vivid[i * 2 + 1]);
  let top = 0; for (let i = 1; i < el.length; i++) if (el[i] > el[top]) top = i;
  if (grey < C.accent.greyMin || el[top] < C.accent.min) return r;
  // mostly black is Water, whatever small colour is on it. An accent only names grey and white clothes.
  const total = bins.reduce((a, b) => a + b, 0);
  if (total > 0 && (bins[8] + bins[9]) / total >= C.accent.blackKeep) return r;
  const yin = vivid[top * 2 + 1] > vivid[top * 2], element = ELEMENT_ORDER[top];
  return { ...r, element, yin, stem: STEM_ORDER[top * 2 + (yin ? 1 : 0)], accent: true, trace: r.element !== element ? r.element : r.trace };
}

/**
 * Mean colour above the forehead → a hair colour, or null if it could be skin (bald, hat off, forehead).
 * Skin-like colours are thrown away on purpose: skin tone is never read, stored or sent.
 */
export function hairFrom(h, s, l){
  const skinLike = h >= 5 && h < 50 && l > 42 && s > 12;
  if (skinLike) return null;
  if (l < 20) return { h: 20, s: 12, l: 16 };
  if (s < 16) return { h: Math.round(h), s: Math.round(s), l: Math.round(l) };   // grey, silver
  return { h: Math.round(h), s: Math.round(Math.min(s, 70)), l: Math.round(Math.min(l, 62)) };   // brown, dyed
}

// ───────────────────────── frame geometry (pure) ─────────────────────────
/**
 * Video pixel → frame pixel, as a canvas matrix [a,b,c,d,e,f]. The frame is what the
 * visitor sees: rotated (camera mounted sideways for a portrait monitor) and mirrored.
 */
export function frameMatrix(vw, vh, rot = 0, mirror = true){
  let m, fw = vw, fh = vh;
  if (rot === 90){ m = [0, 1, -1, 0, vh, 0]; fw = vh; fh = vw; }
  else if (rot === -90 || rot === 270){ m = [0, -1, 1, 0, 0, vw]; fw = vh; fh = vw; }
  // (QA 10 Dec) the upside-down mount (Shift+Alt+U adds 180) fell through to the identity: the flip did nothing
  else if (rot === 180 || rot === -180){ m = [-1, 0, 0, -1, vw, vh]; }
  else m = [1, 0, 0, 1, 0, 0];
  if (mirror) m = [-m[0], m[1], -m[2], m[3], fw - m[4], m[5]];
  return { m, fw, fh };
}

export const KP = ['nose', 'leye', 'reye', 'lear', 'rear', 'lsh', 'rsh', 'lel', 'rel', 'lwr', 'rwr', 'lhip', 'rhip'];
const MP_INDEX = { nose: 0, leye: 2, reye: 5, lear: 7, rear: 8, lsh: 11, rsh: 12, lel: 13, rel: 14, lwr: 15, rwr: 16, lhip: 23, rhip: 24 };
const MN_NAME = { nose: 'nose', leye: 'left_eye', reye: 'right_eye', lear: 'left_ear', rear: 'right_ear', lsh: 'left_shoulder', rsh: 'right_shoulder',
  lel: 'left_elbow', rel: 'right_elbow', lwr: 'left_wrist', rwr: 'right_wrist', lhip: 'left_hip', rhip: 'right_hip' };
const FACE_KP = ['nose', 'leye', 'reye', 'lear', 'rear'];

/**
 * Keypoints (normalized frame coords) → body geometry in frame pixels:
 * shoulder centre, shoulder width, torso sample quad, face circle, hands-up 0–1.
 */
export function bodyGeometry(kp, fw, fh, C = CONFIG){
  const P = n => kp[n] && kp[n].v >= C.minVis ? [kp[n].x * fw, kp[n].y * fh] : null;
  let ls = P('lsh'), rs = P('rsh');
  /* (Hayeon, 9 Dec 08:45: "얼굴 인식이 잘 안 되는 사람 — 얼굴이 카메라 아래쪽에 있어도 되면") a face low in the picture leaves the shoulders
     outside it, and without both shoulders nobody was found. Now a face is enough: the missing shoulder mirrors the other across
     the nose, and with none, both are set where a body would be under that face (they may lie below the picture). */
  if (!ls || !rs){ const n = P('nose'), le = P('leye'), re = P('reye'), la = P('lear'), ra = P('rear');
    const span = la && ra ? Math.hypot(ra[0] - la[0], ra[1] - la[1]) : le && re ? Math.hypot(re[0] - le[0], re[1] - le[1]) * 2.3 : 0;
    if (n && span > 4){ const fwid = span * 1.15;
      if (ls && !rs) rs = [2 * n[0] - ls[0], ls[1]]; else if (rs && !ls) ls = [2 * n[0] - rs[0], rs[1]];
      else { const y = n[1] + fwid * 1.25; ls = [n[0] - fwid * 1.05, y]; rs = [n[0] + fwid * 1.05, y]; if ((le && re && le[0] > re[0]) || (la && ra && la[0] > ra[0])){ const t = ls; ls = rs; rs = t; } } } }
  if (!ls || !rs) return null;
  const bw = Math.hypot(rs[0] - ls[0], rs[1] - ls[1]); if (bw < 4) return null;
  const cx = (ls[0] + rs[0]) / 2, cy = (ls[1] + rs[1]) / 2;
  const sx = (rs[0] - ls[0]) / bw, sy = (rs[1] - ls[1]) / bw;     // along the shoulders
  let ux = -sy, uy = sx; if (uy < 0){ ux = -ux; uy = -uy; }        // down the body
  const lh = P('lhip'), rh = P('rhip');
  const len = lh && rh ? Math.hypot((lh[0] + rh[0]) / 2 - cx, (lh[1] + rh[1]) / 2 - cy) : bw * C.torsoLen;
  const L = clamp(len, bw * .8, bw * 1.8), top = C.torsoTop * bw;
  const half = bw / 2 * (1 - C.torsoInset), hip = bw * .42;
  const quad = [
    [cx - sx * half + ux * top, cy - sy * half + uy * top], [cx + sx * half + ux * top, cy + sy * half + uy * top],
    [cx + sx * hip + ux * L, cy + sy * hip + uy * L],       [cx - sx * hip + ux * L, cy - sy * hip + uy * L],
  ];
  const fp = FACE_KP.map(P).filter(Boolean);
  let face;
  if (fp.length){
    const fx = fp.reduce((a, p) => a + p[0], 0) / fp.length, fy = fp.reduce((a, p) => a + p[1], 0) / fp.length;
    const spread = Math.max(...fp.map(p => Math.hypot(p[0] - fx, p[1] - fy)));
    face = { x: fx, y: fy, r: Math.max(bw * .3, spread * 1.3) * C.faceExpand };
  } else face = { x: cx - ux * bw * .8, y: cy - uy * bw * .8, r: bw * .35 * C.faceExpand };
  let up = 0;
  for (const w of ['lwr', 'rwr']){ const p = P(w); if (!p) continue; const d = ((p[0] - cx) * ux + (p[1] - cy) * uy) / bw; up += clamp((-d - .1) / .9, 0, 1); }
  return { cx, cy, bw, ux, uy, quad, face, faceSeen: fp.length >= 2, handsUp: up / 2, L };
}

function inQuad(x, y, q){
  let sign = 0;
  for (let i = 0; i < 4; i++){
    const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (c !== 0){ if (sign && Math.sign(c) !== sign) return false; sign = Math.sign(c); }
  }
  return true;
}

// ───────────────────────── sim people (?sim=N) ─────────────────────────
// A stand-in for the camera: drawn figures wearing a shirt that reads as a given stem,
// with a band of a second colour (the trace). They go through the same colour vote.
export const SIM_SHIRTS = {
  甲: [125, 55, 30], 乙: [95, 60, 72], 丙: [8, 85, 50], 丁: [335, 60, 74], 戊: [42, 70, 42],
  己: [44, 55, 80], 庚: [210, 5, 42], 辛: [40, 20, 92], 壬: [226, 45, 14], 癸: [268, 55, 76],
};
const css = ([h, s, l]) => `hsl(${h},${s}%,${l}%)`;

function simKp(f, fw, fh){
  const B = f.bw * fw, x = f.x * fw, y = f.y * fh, t = f.hands;
  const P = (dx, dy) => ({ x: (x + dx * B) / fw, y: (y + dy * B) / fh, v: 1 });
  const m = (a, b) => lerp(a, b, t);
  return {
    nose: P(0, -.78), leye: P(-.12, -.86), reye: P(.12, -.86), lear: P(-.25, -.8), rear: P(.25, -.8),
    lsh: P(-.5, 0), rsh: P(.5, 0), lel: P(m(-.64, -.8), m(.75, -.3)), rel: P(m(.64, .8), m(.75, -.3)),
    lwr: P(m(-.68, -.66), m(1.45, -1.15)), rwr: P(m(.68, .66), m(1.45, -1.15)), lhip: P(-.4, 1.45), rhip: P(.4, 1.45),
  };
}
// Sim figure for display and for the sample frame (not used in world.html — no ctx.arc rule there)
function drawSimFigure(g, kp, fw, fh, st){
  const p = n => [kp[n].x * fw, kp[n].y * fh];
  const ls = p('lsh'), rs = p('rsh'), lh = p('lhip'), rh = p('rhip'), nose = p('nose');
  const B = Math.hypot(rs[0] - ls[0], rs[1] - ls[1]), cx = (ls[0] + rs[0]) / 2, cy = (ls[1] + rs[1]) / 2;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = st.skin; g.fillRect(cx - B * .1, nose[1], B * .2, cy - nose[1] + B * .06);   // neck
  g.strokeStyle = st.shirt; g.lineWidth = B * .24;                                       // arms
  for (const s of ['l', 'r']){ const a = p(s + 'sh'), e = p(s + 'el'), w = p(s + 'wr'); g.beginPath(); g.moveTo(...a); g.lineTo(...e); g.lineTo(...w); g.stroke();
    g.fillStyle = st.skin; g.beginPath(); g.ellipse(w[0], w[1], B * .1, B * .11, 0, 0, TAU); g.fill(); }
  const torso = new Path2D();
  torso.moveTo(ls[0] - B * .08, ls[1]); torso.quadraticCurveTo(cx, cy - B * .14, rs[0] + B * .08, rs[1]);
  torso.lineTo(rh[0] + B * .06, rh[1]); torso.lineTo(lh[0] - B * .06, lh[1]); torso.closePath();
  g.fillStyle = st.shirt; g.fill(torso);
  g.save(); g.clip(torso); g.fillStyle = st.trace; g.fillRect(cx - B, cy + B * .42, B * 2, B * .38); g.restore();
  const hx = (p('leye')[0] + p('reye')[0]) / 2, hy = nose[1] - B * .04;
  g.fillStyle = st.skin; g.beginPath(); g.ellipse(hx, hy, B * .27, B * .33, 0, 0, TAU); g.fill();
  g.fillStyle = st.hair; g.beginPath(); g.ellipse(hx, hy - B * .1, B * .29, B * .26, 0, Math.PI, TAU); g.fill();
  g.restore();
}
// Silhouette for the label map when there is no segmentation (sim, MoveNet)
function drawLabelFigure(g, kp, geo, fw, fh, C){
  const { cx, cy, bw, ux, uy, L, face } = geo, sx = uy, sy = -ux;
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - sx * bw * .58 - ux * bw * .05, cy - sy * bw * .58 - uy * bw * .05); g.lineTo(cx + sx * bw * .58 - ux * bw * .05, cy + sy * bw * .58 - uy * bw * .05);
  g.lineTo(cx + sx * bw * .48 + ux * L, cy + sy * bw * .48 + uy * L); g.lineTo(cx - sx * bw * .48 + ux * L, cy - sy * bw * .48 + uy * L); g.fill();
  g.beginPath(); g.ellipse(face.x, face.y, face.r / C.faceExpand * 1.05, face.r / C.faceExpand * 1.25, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(cx - ux * bw * .2, cy - uy * bw * .2); g.lineTo(face.x, face.y); g.lineWidth = bw * .25; g.stroke();
  g.lineWidth = bw * .24;
  for (const s of ['l', 'r']){
    const pts = [s + 'sh', s + 'el', s + 'wr'].map(n => kp[n] && kp[n].v >= C.minVis ? [kp[n].x * fw, kp[n].y * fh] : null);
    if (!pts[0] || !pts[1]) continue;
    g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); if (pts[2]) g.lineTo(...pts[2]); g.stroke();
  }
}

function loadScript(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load failed: ' + src)); document.head.appendChild(s); }); }

// ───────────────────────── Vision ─────────────────────────
/**
 * const v = new Vision({ model: 'mediapipe' | 'movenet' | 'sim', rotate, mirror, sim: N, stems: ['丙','甲'] });
 * await v.init(videoEl)        // or v.init(null) + v.setSimSize(w, h) for sim
 * v.step(now) → people         // call every animation frame
 * Each person: { id, present, kp, center{x,y}, bw, face{x,y,r}, handsUp, seenFor, reading }
 * Coordinates are normalized to the frame (mirrored / rotated as shown); r and bw are × frame width.
 * v.labels = { w, h, data } — Uint8 map, value = index in people + 1 (0 = background), for aura-gl.js.
 */
export class Vision {
  constructor(opts = {}){
    this.C = { ...CONFIG, ...(opts.config || {}) };
    this.model = opts.model || 'mediapipe'; this.poseSize = opts.poseSize || 'lite';
    this.rotate = opts.rotate || 0; this.mirror = opts.mirror ?? true;
    this.onEnter = opts.onEnter || null; this.onLeave = opts.onLeave || null;
    this.people = []; this.nextId = 1;
    this.fw = 0; this.fh = 0; this.m = [1, 0, 0, 1, 0, 0];
    this.labels = { w: 0, h: 0, data: new Uint8Array(0) };
    this.stats = { model: this.model, state: 'idle', detectMs: 0, detectFps: 0, error: null };
    this.ready = false; this._busy = false; this._lastTs = 0; this._lastDetect = -1e9; this._fpsN = 0; this._fpsT = 0;
    this.simLight = !!opts.simLight;   // Version NEW: the simulated room is pale, like the gallery (the sim figures are unchanged)
    this.accentOn = opts.accent ?? this.model !== 'sim';
    this.wbOn = this.model !== 'sim'; this.gains = [1, 1, 1];   // sim scenes are drawn in true colour
    if (this.model === 'sim'){
      const n = clamp(opts.sim || 1, 1, this.C.maxPeople);
      this.simStems = opts.stems || [];
      this.sim = []; for (let i = 0; i < n; i++) this.simAdd();
      this.sim.forEach((f, j) => { f.x = (j + 1) / (n + 1); });
      // ?a=丙&b=甲 — start the pair side by side so their relation shows at once (v0.4)
      if (n === 2 && this.simStems.length >= 2){ this.sim[0].x = .38; this.sim[1].x = .62; }
      this._drag = null;
    }
  }

  async init(video){
    this.video = video;
    this.frameCv = document.createElement('canvas'); this.frameG = this.frameCv.getContext('2d', { willReadFrequently: true });
    this.detCv = document.createElement('canvas'); this.detG = this.detCv.getContext('2d');
    this.sampleCv = document.createElement('canvas'); this.sampleG = this.sampleCv.getContext('2d', { willReadFrequently: true });
    this.labCv = document.createElement('canvas'); this.labG = this.labCv.getContext('2d', { willReadFrequently: true });
    if (this.model === 'sim'){ this.stats.state = 'ready'; this.ready = true; return; }
    this._fitVideo();
    this.stats.state = 'loading';
    try {
      if (this.model === 'movenet') await this._loadMoveNet(); else await this._loadMediaPipe();
      this.stats.state = 'ready'; this.ready = true;
    } catch (e){ console.warn('vision model failed', e); this.stats.state = 'error'; this.stats.error = String(e.message || e); }
  }

  async _loadMediaPipe(){
    const M = this.C.mediapipe;
    const full = this.poseSize === 'full';
    // (QA 10 Dec) the vendored files are found from this module (js/ → the repo root), not from the page: a page in another folder (tests/) used to
    // miss them, fall back to the internet and lose the face model
    const ROOT = new URL('../', import.meta.url);
    let base = new URL(M.local, ROOT).href, pose = new URL(full ? M.localFull : M.localPose, ROOT).href, vision;
    try { vision = await import(`${base}/vision_bundle.mjs`); const r = await fetch(pose, { method: 'HEAD' }); if (!r.ok) throw new Error('no local model'); this.stats.source = 'local'; }
    catch (e){ try { vision = vision || await import(`${base}/vision_bundle.mjs`); } catch (e2){ base = M.cdn; vision = await import(`${base}/vision_bundle.mjs`); } pose = full ? M.poseFull : M.pose; this.stats.source = 'cdn model'; }
    this.stats.pose = full ? 'full' : 'lite';
    const fileset = await vision.FilesetResolver.forVisionTasks(`${base}/wasm`);
    this.tasks = { vision, fileset };   // js/smile.js shares the loaded runtime
    const opts = delegate => ({
      baseOptions: { modelAssetPath: pose, delegate }, runningMode: this.C.poseMode, numPoses: this.C.maxPeople,
      minPoseDetectionConfidence: this._wantConf ?? .5, minPosePresenceConfidence: this._wantConf ?? .5, minTrackingConfidence: this._wantConf ?? .5, outputSegmentationMasks: true,
    });
    try { this.pose = await vision.PoseLandmarker.createFromOptions(fileset, opts('GPU')); this.stats.delegate = 'GPU'; }
    catch (e){ console.warn('GPU delegate failed, using CPU', e); this.pose = await vision.PoseLandmarker.createFromOptions(fileset, opts('CPU')); this.stats.delegate = 'CPU'; }
    if (this.C.faceAssist) try {   // never in the way: without the model the pose model alone works as before
      const fm = new URL('./vendor/models/face_landmarker.task', ROOT).href, fo = d => ({ baseOptions: { modelAssetPath: fm, delegate: d }, runningMode: 'IMAGE', numFaces: this.C.maxPeople,   /* IMAGE: it takes turns over different squares, nothing to follow */ minFaceDetectionConfidence: .7, minFacePresenceConfidence: .7 });   /* 9 Dec 09:37: things taken for faces → .7 */
      try { this.faceLm = await vision.FaceLandmarker.createFromOptions(fileset, fo('GPU')); } catch (_) { this.faceLm = await vision.FaceLandmarker.createFromOptions(fileset, fo('CPU')); }
      this.stats.faceAssist = 'on'; } catch (e){ console.warn('face assist off', e); this.stats.faceAssist = 'off'; }
  }
  async _loadMoveNet(){
    for (const src of this.C.movenet) await loadScript(src);
    const tf = window.tf, pd = window.poseDetection;
    await tf.setBackend('webgl'); await tf.ready();
    this.mn = await pd.createDetector(pd.SupportedModels.MoveNet, { modelType: pd.movenet.modelType.MULTIPOSE_LIGHTNING, enableSmoothing: true, minPoseScore: .3 });
    this.stats.delegate = 'webgl';
  }

  _size(fw, fh){
    if (fw === this.fw && fh === this.fh) return;
    this.fw = fw; this.fh = fh;
    this.frameCv.width = this.C.detectW; this.frameCv.height = Math.round(fh * this.C.detectW / fw);
    // the square the pose model sees, in frame px
    this._tiles();
    const sw = this.C.sampleW, sh = Math.max(8, Math.round(fh * sw / fw));
    this.sampleCv.width = this.labCv.width = sw; this.sampleCv.height = this.labCv.height = sh;
    this.labels = { w: sw, h: sh, data: new Uint8Array(sw * sh) };
    this._best = new Float32Array(sw * sh);
  }
  _fitVideo(){
    const v = this.video; if (!v || !v.videoWidth) return false;
    const { m, fw, fh } = frameMatrix(v.videoWidth, v.videoHeight, this.rotate, this.mirror);
    this.m = m; this._size(fw, fh); return true;
  }
  /** the part of the frame that is on screen (frame px), from the page; the tiles cover it */
  setVisible(r){ const v = this.visible, R = { x: Math.max(0, r.x), y: Math.max(0, r.y), w: Math.min(this.fw, r.x + r.w) - Math.max(0, r.x), h: Math.min(this.fh, r.y + r.h) - Math.max(0, r.y) };
    if (v && Math.abs(v.x - R.x) < 2 && Math.abs(v.y - R.y) < 2 && Math.abs(v.w - R.w) < 2 && Math.abs(v.h - R.h) < 2) return; this.visible = R; this._tiles(); }
  // square tiles over what is on screen: a tall view → one square at the top (where heads and shoulders are); a wide view → as many squares
  // side by side as it takes, overlapping evenly; without tiles → one square from the middle (detectCrop) or the whole frame
  _tiles(){
    const fw = this.fw, fh = this.fh; if (!fw) return;
    const V = this.C.tiles && this.visible && this.visible.w > 0 ? this.visible : { x: 0, y: 0, w: fw, h: fh }, T = [];
    if (!this.C.tiles && !this.C.detectCrop) T.push({ x: 0, y: 0, w: fw, h: fh });
    else if (V.h > V.w * 1.15){ const sd = V.w; T.push({ x: V.x, y: V.y + Math.min(V.h - sd, V.h * this.C.cropTop), w: sd, h: sd });
      /* (Hayeon, 9 Dec 08:45: a face low in the picture was never found) the lower part of a tall view had no tile at all: a second
         square from the bottom, overlapping the first (people seen in both are kept once) */
      if (this.C.tiles !== false && V.h - sd > sd * .15) T.push({ x: V.x, y: V.y + V.h - sd, w: sd, h: sd }); }
    else if (V.w > V.h * 1.15){ const sd = V.h, n = this.C.tiles ? Math.ceil(V.w / sd - .05) : 1;   // (a landscape window is only for testing; the exhibition screen is portrait = one tile)
      if (n === 1) T.push({ x: V.x + (V.w - sd) / 2, y: V.y, w: sd, h: sd });
      else for (let i = 0; i < n; i++) T.push({ x: V.x + i * (V.w - sd) / (n - 1), y: V.y, w: sd, h: sd }); }
    else T.push({ ...V });
    this.tiles = T; this.crop = T[0];
    if (this.detCv){ this.detCv.width = this.C.detW; this.detCv.height = Math.round(this.C.detW * T[0].h / T[0].w); }
  }
  /** sim frame = the screen (in CSS px), so the sim maps 1:1 */
  setSimSize(w, h){ if (this.frameCv) this._size(Math.round(w), Math.round(h)); }

  /** Draw what the visitor sees (camera or sim scene) into ctx, frame → screen = scale S + offset (ox, oy). */
  drawSource(ctx, S, ox, oy, dpr = 1){
    if (this.model === 'sim'){ ctx.setTransform(dpr * S, 0, 0, dpr * S, dpr * ox, dpr * oy); this._drawSimScene(ctx); }
    else if (this.video && this.video.readyState >= 2){ const [a, b, c, d, e, f] = this.m; ctx.setTransform(dpr * S * a, dpr * S * b, dpr * S * c, dpr * S * d, dpr * (S * e + ox), dpr * (S * f + oy)); ctx.drawImage(this.video, 0, 0); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  step(now){
    if (!this.ready || !this.fw && this.model !== 'sim') { if (this.video) this._fitVideo(); return this.people; }
    if (!this.fw) return this.people;
    const g = this.frameG, k = this.frameCv.width / this.fw;
    if (this.model === 'sim'){
      this._simTick(now);
      g.setTransform(k, 0, 0, k, 0, 0); this._drawSimScene(g);
      const t0 = performance.now();
      const cands = this.sim.filter(f => f.present && f.x > 0 && f.x < 1).map(f => ({ kp: simKp(f, this.fw, this.fh), sim: f }));
      this._process(cands, now); this._tick(performance.now() - t0, now);
      return this.people;
    }
    if (!this._fitVideo() || this.video.readyState < 2 || now - this._lastDetect < this.C.detectInterval) return this.people;
    this._lastDetect = now;
    const [a, b, c, d, e, f] = this.m;
    g.setTransform(k * a, k * b, k * c, k * d, k * e, k * f); g.drawImage(this.video, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    const ts = Math.max(now, this._lastTs + 1); this._lastTs = ts;
    // the crop the model sees (drawn straight from the video, at its own resolution)
    const cr = this.crop, D = this.detCv;
    this.detG.setTransform(1, 0, 0, 1, 0, 0); this.detG.setTransform(a * D.width / cr.w, b * D.width / cr.w, c * D.width / cr.w, d * D.width / cr.w, (e - cr.x) * D.width / cr.w, (f - cr.y) * D.width / cr.w);
    this.detG.drawImage(this.video, 0, 0); this.detG.setTransform(1, 0, 0, 1, 0, 0);
    const mapX = x => (cr.x + x * cr.w) / this.fw, mapY = y => (cr.y + y * cr.h) / this.fh;
    if (this.model === 'movenet'){
      if (this._busy) return this.people;
      this._busy = true; const t0 = performance.now(), W = D.width, H = D.height;
      this.mn.estimatePoses(D).then(poses => {
        const cands = poses.map(p => { const kp = {}; for (const n of KP){ const q = p.keypoints.find(k => k.name === MN_NAME[n]); if (q) kp[n] = { x: mapX(q.x / W), y: mapY(q.y / H), v: q.score ?? 0 }; } return { kp }; });
        this._process(cands, performance.now()); this._tick(performance.now() - t0, performance.now());
      }).catch(err => { this.stats.error = String(err.message || err); this._process([], performance.now()); }).finally(() => { this._busy = false; });
      return this.people;
    }
    const t0 = performance.now(), image = this.C.poseMode === 'IMAGE';
    const run = (rect, canvas) => {   // detect on canvas (= rect of the frame) → candidates in frame coordinates, each with its own crop for the mask
      const res = image ? this.pose.detect(canvas) : this.pose.detectForVideo(canvas, ts);
      return (res.landmarks || []).map((lm, i) => { const kp = {}; for (const n of KP){ const q = lm[MP_INDEX[n]]; kp[n] = { x: (rect.x + q.x * rect.w) / this.fw, y: (rect.y + q.y * rect.h) / this.fh, v: q.visibility ?? 1 }; }
        return { kp, crop: rect, mask: res.segmentationMasks ? res.segmentationMasks[i] : null }; });
    };
    let cands = [];
    try {
      const tiles = this.tiles && this.tiles.length ? this.tiles : [cr];
      tiles.forEach((rect, ti) => {
        let canvas = D;
        if (ti > 0 || rect !== cr){ const T = this._tileCv || (this._tileCv = document.createElement('canvas')), tg = T.getContext('2d'), sc = this.C.detW / rect.w;
          T.width = this.C.detW; T.height = Math.round(rect.h * sc); tg.setTransform(a * sc, b * sc, c * sc, d * sc, (e - rect.x) * sc, (f - rect.y) * sc); tg.drawImage(this.video, 0, 0); tg.setTransform(1, 0, 0, 1, 0, 0); canvas = T; }
        for (const n of run(rect, canvas)){ n.geo = bodyGeometry(n.kp, this.fw, this.fh, this.C); if (!n.geo){ n.mask && n.mask.close(); continue; }
          // found in two overlapping tiles → keep the one seen more centrally in its tile
          const k = cands.findIndex(o => Math.hypot(o.geo.cx - n.geo.cx, o.geo.cy - n.geo.cy) < Math.max(o.geo.bw, n.geo.bw) * .6 || Math.hypot(o.geo.face.x - n.geo.face.x, o.geo.face.y - n.geo.face.y) < Math.max(o.geo.face.r, n.geo.face.r) * 1.6);
          if (k < 0){ cands.push(n); continue; }
          // keep the one seen more centrally for the landmarks, but keep both masks: a body across two tiles is cut at the tile's edge in each
          // (13:31 — a straight vertical edge of aura across a face)
          const mid = q => Math.abs(q.geo.cx - (q.crop.x + q.crop.w / 2)) / q.crop.w, o = cands[k];
          const keep = mid(n) < mid(o) ? n : o, drop = keep === n ? o : n;
          keep.extra = [...(keep.extra || []), ...(drop.extra || []), ...(drop.mask ? [{ mask: drop.mask, crop: drop.crop }] : [])]; cands[k] = keep; }
      });
      // (Hayeon, 9 Dec 08:45: "얼굴 인식이 잘 안 되는 사람 — 얼굴이 카메라 아래쪽에 있어도") faces the pose model missed, from the face model:
      // each becomes a person with a body set under the face (bodyGeometry), every other detection
      if (this.faceLm){ this._fN = (this._fN || 0) + 1;
        const V = this.visible && this.visible.w > 0 ? this.visible : { x: 0, y: 0, w: this.fw, h: this.fh };   // the whole of what is on screen
        /* (QA 9 Dec, three or four people in one picture: none found) the face model looks at a small copy of what it is given, so a
           far face in the whole view is a few pixels to it. It now takes turns: the whole view (close faces), then small squares over
           it (far faces, groups), one per detection; what each saw is kept 1.2 s. Faces seen in two squares are kept once. */
        if (!this._fTiles || this._fTilesFor !== V.w + 'x' + V.h){ const S = Math.min(V.w, V.h) / 2, T = [V], cols = Math.max(1, Math.ceil((V.w - S * .25) / (S * .75))), rows = Math.max(1, Math.ceil((V.h - S * .25) / (S * .75)));
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) T.push({ x: V.x + (cols > 1 ? c * (V.w - S) / (cols - 1) : (V.w - S) / 2), y: V.y + (rows > 1 ? r * (V.h - S) / (rows - 1) : (V.h - S) / 2), w: S, h: S });
          this._fTiles = T; this._fTilesFor = V.w + 'x' + V.h; this._fSeen = []; }
        { const ti = this._fN % this._fTiles.length, R = this._fTiles[ti];
          try { const F = this._faceCv || (this._faceCv = document.createElement('canvas')), fg = F.getContext('2d'), sc = this.C.detW / R.w;
            F.width = this.C.detW; F.height = Math.round(R.h * sc); fg.setTransform(a * sc, b * sc, c * sc, d * sc, (e - R.x) * sc, (f - R.y) * sc); fg.drawImage(this.video, 0, 0); fg.setTransform(1, 0, 0, 1, 0, 0);
            const fr = this.faceLm.detect(F);
            this._fSeen[ti] = { at: now, list: (fr.faceLandmarks || []).map(lm => lm.map(q => ({ x: (R.x + q.x * R.w - V.x) / V.w, y: (R.y + q.y * R.h - V.y) / V.h, z: q.z }))) }; } catch (_) { this._fSeen[ti] = { at: now, list: [] }; } }
        this._faces = []; for (const sn of this._fSeen) if (sn && now - sn.at < 1200) for (const lm of sn.list){
          const fwid = Math.abs(lm[454].x - lm[234].x), eg = Math.abs(lm[263].x - lm[33].x), fh2 = Math.abs(lm[152].y - lm[10].y) * V.h / V.w;
          if (fwid * V.w < 14 || eg < fwid * .35 || eg > fwid * .85 || fh2 < fwid * .9 || fh2 > fwid * 2.2) continue;   // (9 Dec 09:37: "얼굴 아닌 것도 얼굴로") a face's own proportions, or not a face
          if (!this._faces.some(o => Math.hypot(o[1].x - lm[1].x, (o[1].y - lm[1].y) * V.h / V.w) < Math.max(fwid, Math.abs(o[454].x - o[234].x)) * .5)) this._faces.push(lm); }
        /* and it must hold its place: a face the face model alone sees counts after it was seen three times within two seconds */
        this._fTrack = (this._fTrack || []).filter(t => now - t.last < 2000);
        for (const lm of this._faces){ const t = this._fTrack.find(t => Math.hypot(t.x - lm[1].x, t.y - lm[1].y) < .06); if (t){ if (now - t.last > 40){ t.n++; t.last = now; } t.x = lm[1].x; t.y = lm[1].y; } else this._fTrack.push({ x: lm[1].x, y: lm[1].y, n: 1, last: now }); }
        const steady = lm => { const t = this._fTrack.find(t => Math.hypot(t.x - lm[1].x, t.y - lm[1].y) < .06); return t && t.n >= 3; };
        for (const lm of this._faces){ if (!steady(lm)) continue; const at = i => ({ x: (V.x + lm[i].x * V.w) / this.fw, y: (V.y + lm[i].y * V.h) / this.fh, v: 1 });
          const e1 = at(33), e2 = at(263), a1 = at(234), a2 = at(454), kp = { nose: at(1), leye: e1.x < e2.x ? e1 : e2, reye: e1.x < e2.x ? e2 : e1, lear: a1.x < a2.x ? a1 : a2, rear: a1.x < a2.x ? a2 : a1 };
          for (const n of ['lsh', 'rsh', 'lel', 'rel', 'lwr', 'rwr', 'lhip', 'rhip']) kp[n] = { x: 0, y: 0, v: 0 };
          const nx = kp.nose.x * this.fw, ny = kp.nose.y * this.fh;
          if (cands.some(o => o.geo && Math.hypot(o.geo.face.x - nx, o.geo.face.y - ny) < Math.max(o.geo.face.r * 1.6, o.geo.bw * .5))) continue;   // the pose model has them
          const geo = bodyGeometry(kp, this.fw, this.fh, this.C); if (geo) cands.push({ kp, crop: cr, mask: null, geo, faceOnly: true }); } }
      // someone far behind, or a face on a phone screen, is much narrower than the visitors at the front: leave them out
      const widest = Math.max(0, ...cands.map(c => c.geo.bw));
      cands = cands.filter(c => { const ok = c.geo.bw >= widest * this.C.minRel && c.geo.bw >= this.fw * this.C.minBw; if (!ok){ c.mask && c.mask.close(); (c.extra || []).forEach(x => x.mask.close()); } return ok; });
    } catch (err){ this.stats.error = String(err.message || err); this._process([], now); return this.people; }
    this.stats.found = cands.length;
    this._process(cands, now);
    for (const c of cands){ if (c.mask) c.mask.close(); (c.extra || []).forEach(x => x.mask.close()); }
    this._tick(performance.now() - t0, now);
    return this.people;
  }

  _tick(ms, now){
    this.stats.detectMs = lerp(this.stats.detectMs, ms, .2); this._fpsN++;
    if (now - this._fpsT > 500){ this.stats.detectFps = Math.round(this._fpsN * 1000 / (now - this._fpsT)); this._fpsN = 0; this._fpsT = now; }
  }

  // cands → tracked people → label map → colour vote
  _process(cands, now){
    const C = this.C, fw = this.fw, fh = this.fh;
    for (const c of cands) c.geo = bodyGeometry(c.kp, fw, fh, C);
    let valid = cands.filter(c => c.geo).sort((a, b) => b.geo.bw - a.geo.bw).slice(0, C.maxPeople);
    // greedy nearest match on shoulder centre
    const pairs = [];
    for (const c of valid) for (const p of this.people){
      const d = Math.hypot(c.geo.cx - p.geo.cx, c.geo.cy - p.geo.cy);
      if (d < Math.max(C.matchDist * fw, c.geo.bw * 1.2)) pairs.push([d, c, p]);
    }
    pairs.sort((a, b) => a[0] - b[0]);
    const usedC = new Set(), usedP = new Set();
    for (const [, c, p] of pairs){
      if (usedC.has(c) || usedP.has(p)) continue; usedC.add(c); usedP.add(p);
      for (const n of KP){ const a = p.kp[n], b = c.kp[n]; if (!b) continue; if (!a || a.v < C.minVis) p.kp[n] = { ...b }; else { a.x = lerp(a.x, b.x, C.smooth); a.y = lerp(a.y, b.y, C.smooth); a.v = lerp(a.v, b.v, .5); } }
      p.present = true; p.lastSeen = now; c.person = p; p.byPose = (p.byPose || 0) * .9 + (c.faceOnly ? 0 : .1);   /* how much of it the pose model sees (0…1) */
    }
    for (const c of valid){
      if (usedC.has(c) || !c.geo.faceSeen && !(this.facelessUntil > now) || this.people.length >= C.maxPeople) continue;   // PLAN §4: face + upper body to start (a QR just read: a body is enough, 8 Dec)
      const p = { id: this.nextId++, kp: JSON.parse(JSON.stringify(c.kp)), present: true, firstSeen: now, lastSeen: now, sim: c.sim || null,
        bins: new Float32Array(10), col: Array.from({ length: 10 }, () => [0, 0, 0, 0]), reading: null, byPose: c.faceOnly ? 0 : .1 };
      this.people.push(p); c.person = p; if (this.onEnter) this.onEnter(p);
    }
    for (let i = this.people.length - 1; i >= 0; i--){
      const p = this.people[i];
      if (p.lastSeen !== now) p.present = now - p.lastSeen <= C.presentHold * 1000;   // a frame or two without them is not gone
      const atEdge = !p.center || p.center.x < C.edgeX || p.center.x > 1 - C.edgeX || p.sim;
      if (now - p.lastSeen > (atEdge ? C.lostSec : C.lostMidSec) * 1000 && !(p.holdUntil > now)){ this.people.splice(i, 1); if (this.onLeave) this.onLeave(p); }
    }
    for (const p of this.people){
      const geo = bodyGeometry(p.kp, fw, fh, C); if (geo) p.geo = geo;
      const G = p.geo;
      p.center = { x: G.cx / fw, y: G.cy / fh }; p.bw = G.bw / fw; p.face = { x: G.face.x / fw, y: G.face.y / fh, r: G.face.r / fw };
      p.handsUp = G.handsUp; p.seenFor = (now - p.firstSeen) / 1000;
    }
    // one body tracked twice (two ids close together): keep the older
    for (let i = this.people.length - 1; i >= 0; i--){ const p = this.people[i], G = p.geo; if (!G) continue;
      const twin = this.people.find(o => o !== p && o.id < p.id && o.geo && Math.hypot(o.geo.cx - G.cx, o.geo.cy - G.cy) < Math.max(o.geo.bw, G.bw) * .45);
      if (twin){ this.people.splice(i, 1); for (const c of valid) if (c.person === p) c.person = twin; if (this.onLeave) this.onLeave(p); } }
    valid = valid.filter(c => c.person);
    if (valid.some(c => c.mask)) this._labelsFromMasks(valid); else this._labelsFromFigures();
    if (now - (this._colourAt ?? -1e9) >= this.C.colourEvery){ this._colourAt = now; this._colour(); }
  }

  _labelsFromMasks(cands){
    const { w, h, data } = this.labels, best = this._best;
    data.fill(0); best.fill(.5);
    for (const c0 of cands) for (const c of [c0, ...(c0.extra || []).map(x => ({ ...x, person: c0.person }))]){
      if (!c.mask) continue;
      const slot = this.people.indexOf(c.person) + 1, arr = c.mask.getAsFloat32Array(), mw = c.mask.width, mh = c.mask.height, cr = c.crop || this.crop || { x: 0, y: 0, w: this.fw, h: this.fh };
      for (let y = 0; y < h; y++){
        const my = ((y + .5) / h * this.fh - cr.y) / cr.h; if (my < 0 || my >= 1) continue;   // the mask covers the crop only
        const row = Math.min(mh - 1, Math.floor(my * mh)) * mw;
        for (let x = 0; x < w; x++){ const mx = ((x + .5) / w * this.fw - cr.x) / cr.w; if (mx < 0 || mx >= 1) continue; const v = arr[row + Math.min(mw - 1, Math.floor(mx * mw))], i = y * w + x; if (v > best[i]){ best[i] = v; data[i] = slot; } }
      }
    }
  }
  _labelsFromFigures(){
    const { w, h, data } = this.labels, g = this.labG; data.fill(0);
    this.people.forEach((p, s) => {
      if (!p.present) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w / this.fw, 0, 0, h / this.fh, 0, 0);
      drawLabelFigure(g, p.kp, p.geo, this.fw, this.fh, this.C);
      const d = g.getImageData(0, 0, w, h).data;
      for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 128) data[i] = s + 1;
    });
  }

  // upper body (face excluded, own mask only) → ten stem bins, smoothed over time
  _colour(){
    const { w, h, data: L } = this.labels, C = this.C;
    this.sampleG.drawImage(this.frameCv, 0, 0, w, h);
    const px = this.sampleG.getImageData(0, 0, w, h).data, kx = w / this.fw, ky = h / this.fh;
    if (this.wbOn) this._whiteBalance(px, L, w, h);
    const [gr, gg, gb] = this.gains, cl = v => v > 255 ? 255 : v;
    const bins = new Float32Array(10), vivid = new Float32Array(10), acc = Array.from({ length: 10 }, () => [0, 0, 0, 0]);
    const colourOf = c => ({ h: (Math.atan2(c[1], c[0]) * 180 / Math.PI + 360) % 360, s: c[2], l: c[3] });
    this.people.forEach((p, s) => {
      if (!p.present) return;
      const q = p.geo.quad.map(([x, y]) => [x * kx, y * ky]), fx = p.geo.face.x * kx, fy = p.geo.face.y * ky, fr = p.geo.face.r * kx;
      const x0 = Math.max(0, Math.floor(Math.min(...q.map(v => v[0])))), x1 = Math.min(w - 1, Math.ceil(Math.max(...q.map(v => v[0]))));
      const y0 = Math.max(0, Math.floor(Math.min(...q.map(v => v[1])))), y1 = Math.min(h - 1, Math.ceil(Math.max(...q.map(v => v[1]))));
      bins.fill(0); vivid.fill(0); for (const a of acc) a.fill(0); let n = 0, grey = 0;
      // this person's own skin colour, this frame only, to leave skin out of the vote
      const inner = fr / C.faceExpand * C.skin.faceInner, face = [];
      for (let y = Math.max(0, Math.floor(fy - inner)); y <= Math.min(h - 1, Math.ceil(fy + inner)); y++) for (let x = Math.max(0, Math.floor(fx - inner)); x <= Math.min(w - 1, Math.ceil(fx + inner)); x++){ const i = y * w + x; if (L[i] === s + 1 && Math.hypot(x + .5 - fx, y + .5 - fy) < inner) face.push([cl(px[i * 4] * gr), cl(px[i * 4 + 1] * gg), cl(px[i * 4 + 2] * gb)]); }
      const model = p.geo.faceSeen ? skinModelFrom(face, C.skin) : null;
      const cand = []; let skinN = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++){
        const i = y * w + x, cx = x + .5, cy = y + .5;
        if (L[i] !== s + 1 || !inQuad(cx, cy, q) || Math.hypot(cx - fx, cy - fy) < fr) continue;
        const r = cl(px[i * 4] * gr), g = cl(px[i * 4 + 1] * gg), b = cl(px[i * 4 + 2] * gb), skin = isSkinPixel(r, g, b, model, C.skin);
        if (skin) skinN++; cand.push(r, g, b, skin ? 1 : 0);
      }
      const total = cand.length / 4, keepSkin = total > 0 && skinN / total > C.skin.maxShare;   // nearly all "skin" = skin-coloured clothes
      p.skinShare = total ? (keepSkin ? 0 : skinN / total) : 0;
      for (let c = 0; c < cand.length; c += 4){
        if (cand[c + 3] && !keepSkin) continue;
        const r = cand[c], g = cand[c + 1], b = cand[c + 2], k = classifyPixel(r, g, b, C.colour);
        const [hh, ss, ll] = rgbToHsl(r, g, b);
        bins[k]++; acc[k][0] += Math.cos(hh * Math.PI / 180); acc[k][1] += Math.sin(hh * Math.PI / 180); acc[k][2] += ss; acc[k][3] += ll; n++;
        if (isAchromatic(r, g, b, C.colour)) grey++;
        if ((Math.max(r, g, b) - Math.min(r, g, b)) / 255 >= C.accent.chroma && ll >= C.accent.lMin && ll <= C.accent.lMax) vivid[k]++;
      }
      if (n < C.minPixels) return;
      const t = p.reading ? C.voteSmooth : 1;     // first reading lands at once
      p.vivid = p.vivid || new Float32Array(10);
      p.grey = lerp(p.grey || 0, grey / n, t);
      for (let k = 0; k < 10; k++){
        p.bins[k] = lerp(p.bins[k], bins[k] / n, t);
        p.vivid[k] = lerp(p.vivid[k], vivid[k] / n, t);
        if (bins[k]) for (let j = 0; j < 4; j++) p.col[k][j] = lerp(p.col[k][j], acc[k][j] / bins[k], p.col[k][3] ? t : 1);
      }
      // sim shirts carry a printed band of a second colour, which must not rename a pinned test figure
      const r = this.accentOn ? readWithAccent(p.bins, p.vivid, p.grey, C) : readStem(p.bins, C.traceMin, C.gain);
      if (r){
        const byShare = Array.from(p.bins).map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]);
        r.color = colourOf(p.col[STEM_ORDER.indexOf(r.stem)]);
        r.shirt = colourOf(p.col[byShare[0][1]]);        // what the clothes actually look like
        const second = byShare.find(([v, k]) => k !== byShare[0][1] && v >= C.second);
        r.second = second ? colourOf(p.col[second[1]]) : null;
        if (r.accent){ r.accentColor = r.color; r.second = r.color; }
        p.reading = r;
      }
      p.samples = n;
      this._hair(p, px, w, h, L, s, kx, ky);
    });
  }
  // grey world on the background (people excluded), slowly, so a passing shadow changes nothing
  _whiteBalance(px, L, w, h){
    const C = this.C.light; let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < h; y += C.stride) for (let x = 0; x < w; x += C.stride){ const i = y * w + x; if (L[i]) continue; r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; n++; }
    if (n < 40) return;
    const want = whiteBalanceGains(r / n, g / n, b / n, C);
    this.gains = this.gains.map((v, i) => lerp(v, want[i], C.ease));
  }
  // the band just above the face, own mask only, smoothed. Colour values only (hairFrom drops anything skin-like)
  _hair(p, px, w, h, L, s, kx, ky){
    const C = this.C.hair, f = p.geo.face, R = f.r / this.C.faceExpand * kx, cx = f.x * kx, top = f.y * ky - R * .8;
    let n = 0, a = 0, b = 0, ss = 0, ll = 0;
    for (let y = Math.max(0, Math.floor(top - R * C.band)); y <= Math.min(h - 1, Math.floor(top)); y++)
      for (let x = Math.max(0, Math.floor(cx - R * .7)); x <= Math.min(w - 1, Math.ceil(cx + R * .7)); x++){
        const i = y * w + x; if (L[i] !== s + 1) continue;
        const [hh, sv, lv] = rgbToHsl(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
        a += Math.cos(hh * Math.PI / 180); b += Math.sin(hh * Math.PI / 180); ss += sv; ll += lv; n++;
      }
    if (n < C.minPixels) return;
    p.hair = hairFrom((Math.atan2(b, a) * 180 / Math.PI + 360) % 360, ss / n, ll / n);
  }

  /** admin.html: everything here can change while the camera runs, nothing needs a reload */
  tune(cv = {}){
    const C = this.C, K = C.colour, num = v => typeof v === 'number' && isFinite(v);
    if (num(cv.black)) K.black = cv.black;
    if (num(cv.dark)) K.dark = Math.max(cv.dark, K.black);
    if (num(cv.achroma)) K.achroma = cv.achroma;
    if (num(cv.woodMaxH)) K.woodH = [K.woodH[0], cv.woodMaxH];
    if (num(cv.navyL)) K.navy = { ...K.navy, l: cv.navyL };
    if (num(cv.yinL)) K.yinL = cv.yinL;
    if (cv.gain) C.gain = { ...C.gain, ...cv.gain };
    if (num(cv.accentMin)) C.accent = { ...C.accent, min: cv.accentMin };
    if (num(cv.skinShare)) C.skin = { ...C.skin, maxShare: cv.skinShare };
    if (num(cv.voteSmooth)) C.voteSmooth = cv.voteSmooth;
    if (num(cv.minVis)) C.minVis = cv.minVis;
    if (num(cv.smooth)) C.smooth = cv.smooth;
    if (num(cv.detectInterval)) C.detectInterval = cv.detectInterval;
    if (num(cv.poseConf) && this.pose && cv.poseConf !== this._poseConf){
      this._poseConf = cv.poseConf;
      this.pose.setOptions({ minPoseDetectionConfidence: cv.poseConf, minPosePresenceConfidence: cv.poseConf, minTrackingConfidence: cv.poseConf }).catch(e => console.warn('pose options', e));
    }
    if (num(cv.poseConf) && !this.pose) this._wantConf = cv.poseConf;
  }

  // ── sim controls ──
  simAdd(){
    if (!this.sim || this.sim.length >= this.C.maxPeople) return;
    // ?stem=壬 → everyone 壬 · ?a=丙&b=甲 → first two · otherwise a varied default
    const i = this.sim.length, stem = this.simStems[i] || (this.simStems.length === 1 ? this.simStems[0] : STEM_ORDER[(i * 3 + 8) % 10]);
    const ti = (STEM_ORDER.indexOf(stem) + 3) % 10;
    // a new sim person steps into the widest gap (existing people don't jump — ids stay stable)
    const xs = this.sim.map(f => f.x), x = [.5, .25, .75, .12, .88, .38, .62].reduce((b, c) => Math.min(...xs.map(v => Math.abs(v - c)), 9) > Math.min(...xs.map(v => Math.abs(v - b)), 9) ? c : b);
    this.sim.push({ i, stem, x, y: .46, bw: .2, hands: 0, handsTarget: 0, present: true, phase: i * 1.7,
      style: { shirt: css(SIM_SHIRTS[stem]), trace: css(SIM_SHIRTS[STEM_ORDER[ti]]), skin: ['#e9c6aa', '#d9b08f', '#f1d2bb', '#c99a78'][i % 4], hair: ['#2b2320', '#4a3729', '#1d1a19', '#5c4433'][i % 4] } });
  }
  simRemove(){ if (this.sim && this.sim.length > 1) this.sim.pop(); }
  /** soak test: send sim person i away / back, optionally in a different shirt */
  simSet(i, { present, stem } = {}){
    const f = this.sim && this.sim[i]; if (!f) return;
    if (present != null) f.present = present;
    if (stem && stem !== f.stem){ const ti = (STEM_ORDER.indexOf(stem) + 3) % 10; f.stem = stem; f.style.shirt = css(SIM_SHIRTS[stem]); f.style.trace = css(SIM_SHIRTS[STEM_ORDER[ti]]); }
  }
  simHands(up){ if (this.sim) for (const f of this.sim) f.handsTarget = up ? 1 : 0; }
  /** type: move | down | up | leave | enter; x, y normalized to the frame */
  simPointer(type, x, y){
    if (!this.sim) return;
    const lead = this.sim[0];
    if (type === 'leave'){ lead.present = false; return; }
    if (type === 'enter'){ lead.present = true; return; }
    if (type === 'down'){
      const aspect = this.fh / this.fw; let best = 1e9;
      for (const f of this.sim){ const d = Math.hypot(f.x - x, (f.y + f.bw * .5 / aspect - y) * aspect); if (d < f.bw * 1.2 && d < best){ best = d; this._drag = f; } }
      return;
    }
    if (type === 'up'){ this._drag = null; return; }
    const f = this._drag || lead; f.x = x; f.y = y; f.present = true;
  }
  _simTick(now){
    for (const f of this.sim){
      f.hands = lerp(f.hands, f.handsTarget, .15);
      if (f !== this.sim[0] && f !== this._drag) f.y = .46 + Math.sin(now / 1400 + f.phase) * .004;
      // portrait screens: shoulder width relative to the short side
      f.bw = .2 * Math.min(1, this.fh / this.fw);
    }
  }
  _drawSimScene(g){
    const W = this.fw, H = this.fh, grad = g.createRadialGradient(W * .5, H * .45, 40, W * .5, H * .5, Math.max(W, H) * .75);
    if (this.simLight){ grad.addColorStop(0, '#dcd6cd'); grad.addColorStop(1, '#b9b1a6'); } else { grad.addColorStop(0, '#2a2530'); grad.addColorStop(1, '#0d0b10'); }
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (const f of this.sim) if (f.present) drawSimFigure(g, simKp(f, W, H), W, H, f.style);
  }
}
