// CLOSER · Version NEW — the world's art: palette, soft sprites, element faces, aura-character bodies.
// Ported from design/version-new/world-proto.html (v2). Pure drawing helpers, no world state.
// ═══════════════ the dark theme (Hayeon, 19 Nov: "프로젝션 맵핑엔 배경 검은색, 오브젝트만 쨍한 컬러 — 채도 높게, 밝게") ═══════════════
// world.html?theme=dark. Every soft point goes through vivid() when the sprite is made: colours are pushed to full saturation and lifted, the
// paper-coloured lights become dark, and the grey crowd sinks back so only the people with an aura glow. Nothing else in the drawing changes.
let DARK = false;
export const isDark = () => DARK;
export function vivid(c) {
  if (!DARK) return c;
  const [h, s, l] = c;
  if (l >= 88 && s <= 34) return [h, Math.min(40, s + 10), 7];          // paper and paper glows → a dark pool
  if (s < 20) return [h, s, Math.round(l * .42)];                        // the grey crowd steps back into the dark
  return [h, Math.min(100, Math.round(s * 1.2 + 18)), Math.round(Math.min(78, 40 + l * .42))];
}
// ═══════════════ the element face — self-contained, copy verbatim into the camera prototype ═══════════════
// drawElementFace(g, stem, x, y, r, t, alpha): the day stem's element where a face would be (or as a halo behind a head).
// Fine, soft particles only. r ≈ the face radius in px.
const FACE_SPRITES = new Map();
function faceSprite(h, s, l) {   // a soft round dot, cached per colour; no hard edge
  const k = h + ',' + s + ',' + l + (DARK ? 'd' : ''); if (FACE_SPRITES.has(k)) return FACE_SPRITES.get(k);
  [h, s, l] = vivid([h, s, l]);
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, `hsla(${h},${s}%,${l}%,1)`); gr.addColorStop(.28, `hsla(${h},${s}%,${l}%,.75)`); gr.addColorStop(1, `hsla(${h},${s}%,${l}%,0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 48, 48); FACE_SPRITES.set(k, c); return c;
}
function faceDot(g, c, x, y, r, a) { if (a <= 0 || r <= 0) return; const k = g.globalAlpha; g.globalAlpha = k * Math.min(1, a); g.drawImage(faceSprite(c[0], c[1], c[2]), x - r, y - r, r * 2, r * 2); g.globalAlpha = k; }
const FACE_COL = { '甲': [158, 52, 46], '乙': [96, 52, 58], '丙': [8, 84, 60], '丁': [26, 92, 64], '戊': [40, 86, 56], '己': [46, 78, 64], '庚': [212, 30, 62], '辛': [336, 40, 80], '壬': [210, 72, 44], '癸': [192, 62, 70] };
function drawElementFace(g, stem, x, y, r, t, alpha = 1) {
  const c = FACE_COL[stem], L = (d) => [c[0], c[1], Math.min(94, c[2] + d)], a = alpha, ph = (x * .013 + y * .007);
  faceDot(g, L(14), x, y, r * 2.1, .28 * a);                                  // the soft glow every face sits in
  switch (stem) {
    case '甲': {  // a green bud of light, two small leaves breathing
      for (let i = 0; i < 6; i++) faceDot(g, i < 3 ? c : L(14), x, y + r * (.55 - i * .26), r * (.62 - i * .06), .55 * a);
      const f = Math.sin(t * 2 + ph) * .12; faceDot(g, L(8), x - r * (.7 + f), y - r * .1, r * .42, .5 * a); faceDot(g, L(8), x + r * (.7 + f), y - r * .25, r * .42, .5 * a); break; }
    case '乙': {  // a curling leaf
      for (let i = 0; i < 9; i++) { const u = i / 8, an = u * 4.2 + t * .6 + ph, rr = r * (.85 - u * .55); faceDot(g, i % 3 ? c : L(16), x + Math.cos(an) * rr, y + Math.sin(an) * rr * .9, r * (.36 - u * .14), .6 * a); } break; }
    case '丙': {  // a flickering red-orange gradient flame
      const fl = (k) => Math.sin(t * 9 + k + ph) * .12 + Math.sin(t * 13.7 + k * 2) * .06;
      faceDot(g, [4, 82, 54], x + r * fl(0) * .5, y + r * .25, r * .95, .7 * a);
      faceDot(g, [14, 92, 60], x + r * fl(1) * .7, y - r * .15, r * .78, .7 * a);
      faceDot(g, [26, 96, 66], x + r * fl(2), y - r * .55, r * .56, .75 * a);
      faceDot(g, [44, 98, 76], x + r * fl(3) * 1.3, y - r * .9, r * .34, .8 * a);
      for (let i = 0; i < 4; i++) { const u = ((t * .9 + i / 4 + ph) % 1); faceDot(g, [30, 96, 70], x + Math.sin(i * 2.1 + t * 3) * r * .4, y - r * (.6 + u * 1.2), r * .12 * (1 - u), .7 * (1 - u) * a); } break; }
    case '丁': {  // a small candle flame, steady at the base
      const fl = Math.sin(t * 8 + ph) * .08; faceDot(g, [20, 90, 58], x, y + r * .2, r * .55, .6 * a);
      faceDot(g, [30, 96, 66], x + r * fl, y - r * .2, r * .42, .75 * a); faceDot(g, [44, 98, 80], x + r * fl * 1.6, y - r * .6, r * .24, .85 * a); faceDot(g, [48, 100, 94], x, y, r * .16, .9 * a); break; }
    case '戊': {  // a warm ochre stone glow
      faceDot(g, c, x - r * .35, y + r * .25, r * .6, .6 * a); faceDot(g, c, x + r * .35, y + r * .25, r * .6, .6 * a); faceDot(g, L(10), x, y - r * .3, r * .62, .65 * a); faceDot(g, L(26), x, y, r * .3, .5 * a); break; }
    case '己': {  // a soft wheat-gold haze with drifting motes
      faceDot(g, c, x, y, r * .95, .5 * a); faceDot(g, L(18), x, y - r * .1, r * .5, .45 * a);
      for (let i = 0; i < 5; i++) { const an = i * 1.26 + t * .4 + ph; faceDot(g, L(22), x + Math.cos(an) * r * 1.1, y + Math.sin(an) * r * .7, r * .13, .7 * a); } break; }
    case '庚': {  // a pale silver facet glow, one glint going round
      faceDot(g, L(10), x, y, r * .55, .55 * a);
      for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + Math.PI / 6; faceDot(g, i % 2 ? c : L(20), x + Math.cos(an) * r * .72, y + Math.sin(an) * r * .72, r * .26, .6 * a); }
      const gl = t * 1.2 + ph; faceDot(g, [210, 30, 96], x + Math.cos(gl) * r * .72, y + Math.sin(gl) * r * .72, r * .2, .9 * a); break; }
    case '辛': {  // a pink-white jewel with a soft four-way sparkle
      faceDot(g, L(8), x, y, r * .45, .8 * a); faceDot(g, [40, 80, 96], x, y, r * .2, .95 * a);
      const tw = .5 + .5 * Math.sin(t * 3 + ph);
      for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + .3; for (let k = 1; k <= 3; k++) faceDot(g, [36, 70, 92], x + Math.cos(an) * r * k * .32, y + Math.sin(an) * r * k * .32, r * (.16 - k * .03), (.8 - k * .2) * tw * a); } break; }
    case '壬': {  // a deep blue orb, a wave band turning across it
      faceDot(g, c, x, y, r * .85, .7 * a);
      for (let i = 0; i < 9; i++) { const u = i / 8 - .5, w = Math.sin(u * 6 + t * 2 + ph) * r * .22; faceDot(g, L(28), x + u * r * 1.5, y + w, r * .16, .7 * a); } break; }
    case '癸': {  // a pale blue dew drop, now and then a drip
      faceDot(g, c, x, y + r * .25, r * .62, .7 * a); faceDot(g, c, x, y - r * .2, r * .38, .65 * a); faceDot(g, c, x, y - r * .55, r * .2, .6 * a);
      faceDot(g, [190, 40, 94], x - r * .18, y + r * .05, r * .14, .9 * a);
      const u = ((t * .35 + ph) % 1); if (u > .6) faceDot(g, c, x, y + r * (.9 + (u - .6) * 3), r * .12, (1 - u) * 2 * a); break; }
  }
}
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════

const UW = 1920, UH = 1080, TAU = Math.PI * 2;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const P = { '甲': [158, 52, 46], '乙': [96, 52, 58], '丙': [8, 84, 60], '丁': [26, 92, 64], '戊': [38, 84, 54], '己': [46, 76, 64], '庚': [210, 24, 62], '辛': [36, 60, 76], '壬': [202, 70, 52], '癸': [186, 66, 62] };   // (Hayeon, 9 Dec 08:28: the avatar in the world in exactly the aura's palette) = the Aurascope's ST[stem][0] (js/camera-aura.js), four were a step off
const KEYS = Object.keys(P), GREY = [222, 8, 66], GREY_D = [222, 8, 50];
const EL = { '甲': 'wood', '乙': 'wood', '丙': 'fire', '丁': 'fire', '戊': 'earth', '己': 'earth', '庚': 'metal', '辛': 'metal', '壬': 'water', '癸': 'water' };
const ELCOL = { wood: P['甲'], fire: P['丙'], earth: P['戊'], metal: P['庚'], water: P['壬'] };
const GEN = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const LIGHT = new Map(), DEEP = new Map();   // memoised colour variants: no new arrays in the draw loop
const light = (c, d) => { const k = ((c[0] * 128 + c[1]) * 128 + c[2]) * 64 + Math.round(d); let v = LIGHT.get(k); if (!v) { v = [c[0], c[1], Math.min(92, c[2] + Math.round(d))]; if (LIGHT.size > 5000) LIGHT.clear(); LIGHT.set(k, v); } return v; };
const deep = c => { const k = (c[0] * 128 + c[1]) * 128 + c[2]; let v = DEEP.get(k); if (!v) { v = [c[0], c[1] * .55, c[2] * .55]; DEEP.set(k, v); } return v; };
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k].map(Math.round);
// all particles soft (the sprite never has a hard core); colours are quantised so the cache stays bounded (BRIEF B7: fine and soft, never obviously large)
const dotC = new Map();
function sprite(c, hard) {   // numeric key, no string building per dot (fewer allocations, steadier frames)
  const h = Math.round(c[0]) % 360, sa = Math.round(c[1] / 2), l = Math.round(c[2] / 2), hd = Math.round(Math.min(.3, hard) * 20), k = ((h * 64 + sa) * 64 + l) * 8 + hd;
  let cv = dotC.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24), q = vivid([h, sa * 2, l * 2]);
  gr.addColorStop(0, hsl(...q, 1)); gr.addColorStop(hd / 20, hsl(...q, .7)); gr.addColorStop(1, hsl(...q, 0)); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); if (dotC.size > 6000) dotC.clear(); dotC.set(k, cv); return cv; }
// ─────────────── the crowd's own light, dark theme (Hayeon, 19 Nov 20:32: "아무도 안 들어와 있을 때 화면에 너무 아무것도 없다 — 기본 NPC들은
// 기본 조명 스포트라이트 같은 걸 받으며 돌아다니는 그림자 실루엣처럼") ───────────────
// A pale, colourless light that is NOT passed through vivid() (which turns pale colours into dark pools): the pool each grey person walks in.
const SPOT_C = [42, 16, 84], SHADE = [222, 8, 10];   // the spotlight; the silhouette's cloth (vivid() takes it down to about 4 % lightness)
const rawC = new Map();
function rawSprite(c, hard) { const hd = Math.round(Math.min(.3, hard) * 20), k = ((c[0] * 128 + c[1]) * 128 + c[2]) * 8 + hd; let cv = rawC.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, hsl(...c, 1)); gr.addColorStop(hd / 20, hsl(...c, .7)); gr.addColorStop(1, hsl(...c, 0)); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); rawC.set(k, cv); return cv; }
function lightE(g, c, x, y, rx, ry, a = 1, hard = .1) { if (a <= 0.003 || rx <= 0) return; const k = g.globalAlpha; g.globalAlpha = Math.min(1, a) * k; g.drawImage(rawSprite(c, hard), x - rx, y - ry, 2 * rx, 2 * ry); g.globalAlpha = k; }
function dot(g, c, x, y, r, a = 1, hard = .25) { if (a <= 0.003 || r <= 0) return; hard = Math.min(.3, hard); const k = g.globalAlpha; g.globalAlpha = Math.min(1, a) * k; g.drawImage(sprite(c, hard), x - r, y - r, 2 * r, 2 * r); g.globalAlpha = k; }
const ELEV = 50 * Math.PI / 180, SQ = Math.sin(ELEV), UP = Math.cos(ELEV);
function dotE(g, c, x, y, rx, ry, a = 1, hard = .25) { if (a <= 0.003 || rx <= 0) return; const k = g.globalAlpha; g.globalAlpha = Math.min(1, a) * k; g.drawImage(sprite(c, Math.min(.3, hard)), x - rx, y - ry, 2 * rx, 2 * ry); g.globalAlpha = k; }   // an ellipse, no save/restore
function floorDot(g, c, x, y, R, a, hard = .25) { dotE(g, c, x, y, R, R * SQ, a, hard); }

// ─────────────── the floor = the camera's environment (Hayeon, 9 Nov) ───────────────
// On the camera the solar term fills the whole background, the month branch is the ground and air, the day branch sits on both sides, the
// year branch above. Here the same colours lie on the floor under each character, so a person who was all red on the camera is red here too.
// TERM: copied from js/camera-aura.js (24 solar terms × [sky, ground] hsl) — keep the two in step.
const TERM_COL = [[[150, 22, 82], [40, 18, 74]], [[160, 30, 78], [120, 20, 70]], [[140, 42, 70], [110, 34, 62]], [[120, 40, 76], [96, 40, 64]], [[150, 48, 78], [110, 46, 62]], [[100, 40, 72], [48, 44, 62]],
  [[60, 60, 76], [30, 60, 66]], [[40, 72, 74], [30, 66, 64]], [[20, 78, 70], [36, 70, 62]], [[8, 80, 64], [30, 82, 60]], [[10, 70, 62], [34, 72, 64]], [[4, 70, 57], [34, 80, 72]],
  [[36, 60, 70], [42, 50, 62]], [[44, 50, 78], [40, 40, 68]], [[48, 20, 90], [40, 20, 78]], [[44, 40, 82], [36, 40, 68]], [[210, 16, 82], [30, 24, 66]], [[214, 18, 86], [26, 18, 62]],
  [[214, 22, 72], [220, 14, 54]], [[206, 30, 80], [214, 18, 64]], [[214, 40, 56], [220, 30, 40]], [[224, 42, 32], [226, 36, 22]], [[222, 34, 26], [220, 30, 18]], [[220, 30, 18], [160, 30, 24]]];
/** env: { term: 0…23 | null, month, side, back } (stem keys: the main hidden stem of the month / day / year branch). lod ≥ 1 skips the side and back tints. */
// 月支's colour as its season's qi (10:37): the solar term's colour, lifted for paper; without a term, the month's stem colour
const seasonCol = (env, fb) => { if (!env || env.term == null) return fb; const c = TERM_COL[env.term][0]; return [c[0], Math.max(c[1], 58), Math.min(70, Math.max(c[2], 60))]; };
function envFloor(g, env, x, y, R, a, lod = 0, t = 0) {
  if (a <= 0) return;
  const tc = env.term != null ? TERM_COL[env.term] : null, mc = P[env.month];
  const lift = c => [c[0], Math.max(c[1], 58), Math.min(70, Math.max(c[2], 60))];   // (10:41) projection: saturated, never washed out   // winter terms are dark on the camera; lifted for the paper floor
  // (10:34, Hayeon) one clear reading: the wide spotlight is the month branch (月支); the day branch (日支) is the aura low on the body and the
  // small circle at the feet (drawn with the body); everything else — the season and the year branch — is small circles of particles around
  // the edge, the season to the left behind, the year branch to the right behind. Each circle sits on a little paper light (10:29).
  const PAPER = [44, 30, 95];
  // 月支 as its season's qi (10:37, Hayeon: 未 in summer is red earth, not plain yellow) — so the spotlight takes the solar term's colours,
  // the same as the camera's whole background; without a birthday it is the month's own stem colour
  if (tc) { floorDot(g, lift(tc[0]), x, y, R * 2.4, .78 * a, .3); floorDot(g, lift(tc[1]), x, y, R * 1.5, .5 * a, .2); }   // a coloured coin of light, like the poster's discs (10:41)
  else floorDot(g, mc, x, y, R * 2.4, .72 * a, .3);
  if (env.side) { floorDot(g, PAPER, x, y, R * .95, .35 * a, .2); floorDot(g, P[env.side], x, y, R * .85, .7 * a, .3); }   // 日支: the small circle at the feet
  // (10:38) one soft blurred circle each, drifting gently — no clusters
  const orbAt = (c, an, ph) => { const bob = Math.sin(t * .8 + ph) * R * .1, cx = x + Math.cos(an) * R * 2.3, cy = y + Math.sin(an) * R * 2.3 * SQ - R * .35 + bob;
    dot(g, c, cx, cy, R * .3, .5 * a, .05); };
  if (!lod && env.back) { orbAt(P[env.back], Math.PI * 1.1, 0); orbAt(P[env.back], Math.PI * 1.9, 2.1); }   // 年支: a soft circle floating at each side, behind
}

// ─────────────── characters ───────────────
const YIN = { '乙': 1, '丁': 1, '己': 1, '辛': 1, '癸': 1 };
const TREE = [[-1, .34, .32, .45, .35], [1, .43, .36, .3, .45], [-1, .57, .26, .55, .5], [1, .66, .22, .25, .7], [-1, .76, .15, .2, .9]];   // 甲's boughs: side, height, length, bend, lift
const FORM = {   // a point of the body in unit height (feet 0, up negative). Smoothed: no spikes.
  // 甲 a tree (Hayeon, 9 Nov: no bulge under the head — branches): a slim trunk with a slight sway, five boughs at uneven heights, each curving out
  // and up and bending its own way, a twig here and there, leaves gathered at the tips around the head. Points stay soft particles along curves.
  '甲': r => { const q = r();
    if (q < .32) { const v = r() * .86, w = .03 + .05 * Math.pow(1 - v, 4); return [(r() * 2 - 1) * w + .025 * Math.sin(v * 5.5), -v]; }
    const [side, h0, L, bend, lift] = TREE[Math.floor(r() * TREE.length)], u = Math.sqrt(r()), j = (r() * 2 - 1) * .01;
    const bx = .025 * Math.sin(h0 * 5.5); let x = bx + side * L * u * (1 - .3 * u), y = -(h0 + L * (lift * u + bend * u * u));
    if (q > .9 && u > .45) { const t = r(); x += side * t * .07 * (.4 + r() * .4); y -= t * .08; }   // a twig, out and up
    else if (u > .78 && r() < .55) { const a = r() * TAU, d = Math.sqrt(r()) * .065; x += Math.cos(a) * d; y += Math.sin(a) * d * .75; }   // leaves at the tip
    return [x + j, y + j]; },
  '乙': r => { if (r() < .2) { const s = r() < .5 ? -1 : 1, a = r() * TAU, d = Math.sqrt(r()) * .07; return [s * .12 + Math.cos(a) * d, -(.42 + (s > 0 ? .18 : 0)) + Math.sin(a) * d]; } const v = r() * .8; return [.06 * Math.sin(v * 7) + (r() * 2 - 1) * .055, -v]; },
  '丙': r => { const a = r() * TAU, d = Math.pow(r(), .55) * .25; return [Math.cos(a) * d, -.4 + Math.sin(a) * d * 1.05]; },
  '丁': r => { const v = r() * .82, k = v / .82, w = .15 * Math.sqrt(Math.max(0, k * (1 - k))) * 2 * (1 - k * .4); return [(r() * 2 - 1) * w, -v]; },
  '戊': r => { const v = r() * .6, k = v / .6, w = .27 * (1 - k) * (1 - k * .15) + .03 * Math.sin(k * Math.PI); return [(r() * 2 - 1) * w, -v]; },
  '己': r => { const v = r() * .48, k = v / .48; return [(r() * 2 - 1) * .29 * Math.sqrt(1 - k * k), -v]; },
  '庚': r => { const v = r() * .78, k = v / .78, w = .15 * (k > .82 ? Math.sqrt(1 - ((k - .82) / .18) ** 2) : 1); return [(r() * 2 - 1) * w, -v]; },
  '辛': r => { const v = r() * .82, k = v / .82, w = .17 * Math.pow(1 - Math.abs(2 * k - 1), .8); return [(r() * 2 - 1) * w, -v]; },
  '壬': r => { const v = r() * .78, w = .11 + .035 * Math.sin(v * 6); return [(r() * 2 - 1) * w + (v > .6 ? (v - .6) * .9 : 0), -v]; },
  '癸': r => { const v = r() * .76, k = v / .76, w = .16 * (k < .4 ? Math.sqrt(1 - ((.4 - k) / .4) ** 2) : (1 - k) / .6); return [(r() * 2 - 1) * Math.max(.012, w), -v]; },
  grey: r => { const v = r() * .78, k = v / .78, w = .1 * Math.sqrt(1 - Math.pow(Math.abs(2 * k - 1), 6)) + .02; return [(r() * 2 - 1) * w, -v]; },
};
const TOP = { '甲': .86, '乙': .82, '丙': .67, '丁': .84, '戊': .62, '己': .5, '庚': .8, '辛': .84, '壬': .8, '癸': .78, grey: .8 };
const PATTERN = { wood: (x, y) => Math.floor(x * 44 + 10) % 2 === 0, fire: (x, y, k) => k < .22, earth: (x, y) => Math.floor(-y * 26) % 2 === 0,
  metal: (x, y) => (Math.floor(x * 30 + 10) + Math.floor(-y * 30)) % 2 === 0, water: (x, y) => Math.floor((-y + .03 * Math.sin(x * 40)) * 24) % 2 === 0 };
// each body is drawn once into a small bitmap (fast: one drawImage per person per frame); the motion moves the bitmap
const BU = 120, BW = 90, BH = 140;   // bitmap: unit height in px, size
function bodyBitmap(p, kind, RS) {
  const key = kind + RS; p.bmp = p.bmp || {}; if (p.bmp[key]) return p.bmp[key];
  const q = Math.min(2.4, RS * 1.05), c = document.createElement('canvas');   // 7 Dec: drawn at the size it is shown at (was RS × .6), so a 4K panel shows every small dot c.width = Math.ceil(BW * q); c.height = Math.ceil(BH * q); const g = c.getContext('2d'); g.scale(q, q);   // about the size it is shown at
  const grey = kind !== 'aura', shade = kind === 'shadow';   // 'grey' the paper theme's crowd · 'shadow' the dark theme's silhouette (the same form, the same seed)
  const r = rng(p.seed + (grey ? 7 : 3)), form = grey ? 'grey' : p.day, f = FORM[form], k = YIN[form] ? .9 : 1, sx = .9 + p.wide * .25, sy = .9 + p.tall * .2;
  const n = grey ? (shade ? 420 : 140) : (YIN[form] ? 240 : 210), pat = grey ? null : PATTERN[EL[p.year]];
  const cloth = shade ? SHADE : grey ? GREY_D : deep(P[p.year]), trim = shade ? SHADE : grey ? GREY : light(seasonCol(p.env, P[p.month]), 6);   // the stripes: 月支 as its season
  for (let i = 0; i < n; i++) { const [x, y] = f(r), on = pat ? pat(x, y, r()) : r() < .3;
    dot(g, on ? trim : cloth, BW / 2 + x * k * sx * BU, BH - 6 + y * k * sy * BU, shade ? 5.4 : grey ? 3.6 : 3.9, shade ? 1 : .9, shade ? .3 : .22); }
  p.bmp[key] = c; p.headU = -(TOP[form] * k * sy + .1); return c;
}


// ═══════════════ 7 Dec, pass 2: the world at 4K (Hayeon: "희끄무레하고 밍밍한 색채는 안된다 … 작은 점까지 제대로") ═══════════════
// VIVID: the ten spirits as deep pigment, for what colours the field (fieldSources) and the pools behind the figures.
// (12:38, Hayeon: 丹靑 / 오방색 pigments — "진하되 형광은 아닌 세련된": clean deep red, cobalt, deep green, earth yellow, ink, peony pink accents)
export const VIVID = { '甲': [152, 62, 28], '乙': [128, 44, 40], '丙': [356, 78, 44], '丁': [12, 82, 50], '戊': [40, 72, 46], '己': [34, 60, 56], '庚': [212, 26, 38], '辛': [336, 62, 56], '壬': [222, 78, 36], '癸': [226, 52, 20] };
// The crowd that has not been found yet, as a stippled ink figure (淸明上河圖's ink crowd, a pen-and-ink etching): no colour of its own,
// so the colour still comes only from people, but sharp and drawn — one to two device pixels a dot, denser at the contour, a stippled head.
// The box is figure.js's sprite box (w 230 × h 300, feet at 268, S 150), so it is drawn exactly where the figures of light are drawn.
const INKC = new Map();
export function inkCrowdSprite(i, q) {
  q = Math.max(.25, Math.round(q * 8) / 8); const key = (i % 6) + '|' + q; let s = INKC.get(key); if (s) return s;
  const w = 230, h = 300, footY = 268, S = 150, c = document.createElement('canvas'); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q);
  const g = c.getContext('2d'), r = rng(9173 + i * 7919), grow = [.9, 1, 1.07, .96, 1.03, .93][i % 6], hgt = S * 1.12 * grow, hw = S * .15 * .95, lean = (r() - .5) * .05;
  const halfW = k => hw * (.74 + .3 * Math.sin(k * Math.PI * .8)) * (k > .9 ? Math.sqrt(Math.max(0, 1 - ((k - .9) / .1) ** 2)) : 1);   // k: 0 feet … 1 shoulders
  const hy = hgt * 1.17, hr = S * .1 * grow, P2 = [new Path2D(), new Path2D()], px = 1 / q;
  const put = (x, y, rad, k) => { const X = (w / 2 + x + y * lean) * q, Y = (footY - y) * q, R = Math.max(.42, rad * q); P2[k].moveTo(X + R, Y); P2[k].arc(X, Y, R, 0, Math.PI * 2); };
  const area = hgt * hw * 1.6 + hr * hr * 3.2, n = Math.round(area * q * q / 2.4);
  for (let j = 0; j < n; j++) { const v = r(), hwv = halfW(v); if (hwv <= 0) continue; const u = r() * 2 - 1, edge = Math.abs(u);
    if (r() > .5 + .5 * Math.pow(edge, 2)) continue;   // stipple: densest at the contour, a little lighter inside (light falls on the middle)
    put(u * hwv, v * hgt, (.5 + r() * .45) * px, edge > .8 ? 0 : 1); }
  for (let j = 0; j < Math.round(hr * hr * q * q * 1.6); j++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); if (r() > .5 + .5 * d * d) continue; put(Math.cos(a) * d * hr, hy + Math.sin(a) * d * hr, (.5 + r() * .4) * px, d > .75 ? 0 : 1); }
  g.fillStyle = 'hsla(232,40%,10%,.95)'; g.fill(P2[0]); g.fillStyle = 'hsla(232,34%,15%,.72)'; g.fill(P2[1]);
  s = { c, w, h, footY, S, top: hy + hr }; INKC.set(key, s); return s;
}

export function setDark(v) { DARK = !!v; dotC.clear(); FACE_SPRITES.clear(); }
export { envFloor, seasonCol, TERM_COL, FACE_COL, faceSprite, faceDot, drawElementFace, UW, UH, TAU, hsl, rng, P, KEYS, GREY, GREY_D, EL, ELCOL, GEN, light, deep, mixc, sprite, dot, ELEV, SQ, UP, dotE, floorDot,
  YIN, FORM, TOP, PATTERN, BU, BW, BH, bodyBitmap, SPOT_C, SHADE, lightE };
