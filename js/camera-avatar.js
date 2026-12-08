// 氣色 — the Auravatar on the camera screen (7 Dec 2026, Hayeon: "사진 찍고 나면 내 모습이 그대로 아우라바타가 되어 내 움직임을 따라하게").
// After the photo, each visitor's own silhouette is re-drawn as a dense figure of fine coloured dots in their spirit's colours, moving
// exactly with them (the person mask the page already computes), like people on a white LED wall made of many small marks. The dots react
// to motion: where the body has just been they linger as a trail that drifts up (qi rising); a fast move scatters them; standing still they
// settle back onto a quiet grid and twinkle. Two people: each their own colours, and while they stand close a stream of both colours flows
// between their hearts (the pair relation: the giver's colour leads). On 'walk' the dots stream out toward the world ("your aura goes first").
//
// All on the GPU (WebGL2), three small passes:
//   1. history  (2× the label map, ~256×456): per person, the mask now (bilinear one-hot from vision.labels) max'd with the last frame's
//               presence × decay (the trail), and a motion energy (|now − before|, smoothed).
//   2. cells    (one texel per dot cell, ~270×480 at 4K): presence, owner, motion, and the bridge / wake / birth for that cell.
//   3. dots     (device pixels): each pixel looks at its 3×3 neighbouring cells and draws their dots, anti-aliased, premultiplied.
// JS work per frame: one texSubImage2D of the label map (~30 KB) and a few uniforms. Nothing per pixel in JS.
//
//   const A = createAuravatarFX(canvas);          // null where WebGL2 is not available
//   A.frame(dt, { people: [...], map, bridge, holes, wind });   A.clear();   A.destroy();
// The canvas is laid over the camera canvas with mix-blend-mode: multiply (aura.html #avf), so ink words stay ink and the dots read as pigment.

const VS = `#version 300 es
in vec2 aQ; void main(){ gl_Position = vec4(aQ, 0.0, 1.0); }`;
const HASH = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 17.31)); }`;

// 1. history: R,G = presence of person A, B (with trail) · B,A = their motion energy
const HIST_FS = `#version 300 es
precision highp float; precision highp usampler2D;
uniform usampler2D uLab; uniform sampler2D uPrev; uniform ivec2 uLabSize; uniform vec2 uSize; uniform uvec2 uSlot; uniform float uDecay, uMDecay, uRise;
out vec4 o;
vec2 oneHot(vec2 uv){   // bilinear one-hot of the two slots, so edges are smooth though the label map is coarse
  vec2 p = uv * vec2(uLabSize) - 0.5, f = fract(p); ivec2 i = ivec2(floor(p)); vec2 s = vec2(0.0);
  for (int k = 0; k < 4; k++){ ivec2 d = ivec2(k & 1, k >> 1); ivec2 q = clamp(i + d, ivec2(0), uLabSize - 1); uint L = texelFetch(uLab, q, 0).r;
    float w = (d.x == 1 ? f.x : 1.0 - f.x) * (d.y == 1 ? f.y : 1.0 - f.y);
    s += w * vec2(uSlot.x > 0u && L == uSlot.x ? 1.0 : 0.0, uSlot.y > 0u && L == uSlot.y ? 1.0 : 0.0); }
  return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / uSize; vec2 now = oneHot(uv);
  vec4 prev = texture(uPrev, uv + vec2(0.0, uRise));   // the trail drifts up a little (rows run top-down: sampling below moves the trail up, so uRise > 0)
  vec2 pres = max(now, prev.rg * uDecay);
  vec2 mot = max(clamp(abs(now - prev.rg) * 2.5, 0.0, 1.0), prev.ba * uMDecay);
  o = vec4(pres, mot); }`;

// 2. cells: x = presence, y = owner (0 = A, 1 = B, .5 = the bridge), z = motion, w = kind (0 body, .5 trail/wake, 1 bridge)
const CELL_FS = `#version 300 es
precision highp float;
uniform sampler2D uHist; uniform vec2 uCells; uniform vec4 uMap; uniform float uT;
uniform vec2 uK; uniform vec4 uBirth;            // per person: visibility · (heart x, y) for A in uBirth.xy, B in uBirth.zw (screen uv)
uniform vec2 uGrow;                              // per person: how far the birth has spread (0..1)
uniform float uMode;                             // 0 dots · 1 thermal (7 Dec 21:09)
uniform vec4 uBridge; uniform vec3 uBridgeK;     // hearts A (xy) and B (zw) in screen uv · (strength, direction ±1, sag)
uniform vec2 uWind; uniform float uAspect; uniform vec2 uOrb;   // the aura orb: radius (screen heights), lift above the heart       // walk: dots stream toward the world (x direction, strength)
uniform vec4 uFace[2];                           // face ellipses (x, y, rx, ry) in screen uv — no dots on the element face
out vec4 o;
${HASH}
vec2 frameUV(vec2 s){ return vec2(s.x * uMap.x + uMap.y, s.y * uMap.z + uMap.w); }
float bez(vec2 p, vec2 a, vec2 c, vec2 b, out float s){ float best = 1e9; s = 0.0;
  for (int i = 0; i <= 20; i++){ float t = float(i) / 20.0; vec2 q = mix(mix(a, c, t), mix(c, b, t), t); vec2 d = (p - q) * vec2(uAspect, 1.0); float e = dot(d, d); if (e < best){ best = e; s = t; } }
  return sqrt(best); }
void main(){
  vec2 cell = floor(gl_FragCoord.xy), uv = (cell + 0.5) / uCells;   // screen uv, y down (cell rows are counted from the top)
  vec4 H = texture(uHist, frameUV(uv));
  float hs = h1(cell * 1.7 + 3.1);
  // the birth: from the heart outward, with a ragged front
  vec2 dA = (uv - uBirth.xy) * vec2(uAspect, 1.0), dB = (uv - uBirth.zw) * vec2(uAspect, 1.0);
  float bA = step(hs * 0.35 + length(dA) * 1.25, uGrow.x * 1.6), bB = step(hs * 0.35 + length(dB) * 1.25, uGrow.y * 1.6);
  float pA = H.r * uK.x * bA, pB = H.g * uK.y * bB, mA = H.b * uK.x, mB = H.a * uK.y;
  float owner = pB > pA ? 1.0 : 0.0, p = max(pA, pB), m = owner > 0.5 ? mB : mA, kind = 0.0;
  // 12:53 (Hayeon: the aura is an orb of light — a colour core, a ring of another colour, a soft edge — made of tiny dots up close):
  // around each figure a big orb of dots, densest at the heart, thinning to its edge, breathing; the body sits in it, deeper
  // (15:06, Hayeon: "얼굴에만 동그라미가 붙은 듯 · 사람 몸통 모양대로 전부 따서 아우라가 움직여야") the aura is no circle any more: it is the body's own
  // outline, widened — dots densest right at the silhouette and thinning outward, so it has the person's shape and moves exactly as they do
  if (p < 0.5){ float R = uOrb.x * 0.5 * (1.0 + 0.06 * sin(uT * 1.3)), hA = 0.0, hB = 0.0;
    for (int r = 1; r <= 4; r++) for (int j = 0; j < 8; j++){ float an = float(j) * 0.7853982 + float(r) * 0.39, fr = float(r) / 4.0;
      vec4 S = texture(uHist, frameUV(uv + vec2(cos(an) / uAspect, sin(an)) * R * fr)); float f = 1.0 - fr * 0.86; hA = max(hA, S.r * f); hB = max(hB, S.g * f); }
    hA *= uK.x * smoothstep(0.0, 0.6, uGrow.x); hB *= uK.y * smoothstep(0.0, 0.6, uGrow.y);
    float dens = max(hA, hB), show = uMode > 0.5 ? 1.0 : step(hs, 0.06 + 0.9 * dens * dens);
    float a = uMode > 0.5 ? 0.72 * dens * step(0.02, dens) : show * (0.35 + 0.65 * dens) * step(0.02, dens) * (1.0 - smoothstep(0.72, 0.88, uv.y));
    if (a > p){ p = a; owner = hB > hA ? 1.0 : 0.0; kind = dens > 0.55 ? 0.25 : 0.75; m = 0.0; } }
  // thermal (7 Dec 21:54, Hayeon: "전신 보여도 바스트에서 잘려 · 화면 맨 아래까지 쭉 아우라"): the person mask often ends at the chest, so the
  // body's presence is carried straight down to the bottom of the screen, a little narrower and softer as it falls, like a robe of heat
  if (uMode > 0.5){ float dA = 0.0, dB = 0.0;
    for (int s = 1; s <= 12; s++){ float fs = float(s); vec4 S = texture(uHist, frameUV(uv - vec2(0.0, 0.055 * fs))); float f = 1.0 - 0.035 * fs; dA = max(dA, S.r * f); dB = max(dB, S.g * f); }
    dA *= uK.x * smoothstep(0.0, 0.6, uGrow.x); dB *= uK.y * smoothstep(0.0, 0.6, uGrow.y);
    float ex = max(dA, dB) * 0.9; if (ex > p){ p = ex; owner = dB > dA ? 1.0 : 0.0; kind = 0.0; m = 0.0; } }
  // walk: a wake streams out of the figure toward the world — "your aura goes first"
  if (uWind.y > 0.0){ float L = fract(uT * 0.45 + hs) * 0.22 * uWind.y; vec2 back = uv - vec2(uWind.x * L / uAspect, -L * 0.15);
    vec4 W = texture(uHist, frameUV(back)); float w = max(W.r * uK.x, W.g * uK.y) * (1.0 - L / (0.22 * uWind.y + 1e-4)) * step(0.55, h1(cell + 9.0));
    if (w > p){ p = w * 0.85; owner = W.g * uK.y > W.r * uK.x ? 1.0 : 0.0; m = 0.6; kind = 0.5; } }
  // the pair: a stream of both colours between the hearts, sagging, flowing from the giver
  if (uBridgeK.x > 0.0){ vec2 a = uBridge.xy, b = uBridge.zw, c = (a + b) * 0.5 + vec2(0.0, uBridgeK.z); float s; float d = bez(uv, a, c, b, s);
    float wdt = 0.016 + 0.014 * sin(s * 3.14159);
    float flow = 0.5 + 0.5 * sin((s * 26.0 - uT * 5.0 * uBridgeK.y) + hs * 2.0);
    float bp = uBridgeK.x * exp(-pow(d / wdt, 2.0)) * smoothstep(0.25, 0.9, flow) * step(0.35, h1(cell + 4.0)) * smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.92, 1.0, s));
    if (bp > p * 0.7){ p = max(p, bp); owner = uBridgeK.y > 0.0 ? (s < 0.62 ? 0.0 : 1.0) : (s > 0.38 ? 1.0 : 0.0); kind = 1.0; m = 0.25; } }
  // a trail (presence left behind, not the body now) is marked by its motion
  if (kind == 0.0 && m > 0.35 && p < 0.85) kind = 0.5;   // (the orb's own kinds, .25 core and .75 ring, are set above)
  // the element face sits where the face is: keep the dots off it, with a soft rim
  // dots mode: keep off the face (the element face sits there). Thermal (7 Dec 21:32, Hayeon: "얼굴에 동동 뜨는 흰 가면 마스크 안 나오게"): the person
  // mask leaves the face out, which showed as a white mask — so the face ellipse is filled in as body, the head is the same heat as the rest
  for (int i = 0; i < 2; i++){ vec4 F = uFace[i]; if (F.z <= 0.0) continue; vec2 q = (uv - F.xy) / F.zw; float e = length(q);
    if (uMode > 0.5){ float kf = (i == 0 ? uK.x : uK.y) * (1.0 - smoothstep(1.05, 1.35, e)); if (kf > p){ p = kf; owner = float(i); kind = 0.0; m = 0.0; } }
    else p *= smoothstep(0.82, 1.02, e); }
  o = vec4(p, owner, m, kind); }`;

// 3. the dots, at device resolution, premultiplied
const DOT_FS = `#version 300 es
precision highp float;
uniform sampler2D uCell; uniform ivec2 uCellN; uniform float uC, uR, uT, uHd;
uniform vec3 uPal[8];                            // four colours per person: A = 0..3, B = 4..7
uniform vec4 uHole[3];                           // rects (x0, y0, x1, y1) in device px, y down: the QR tiles and the photo
uniform float uFill, uMode; uniform vec4 uVeil;   // (8 Dec) device px rect where the words sit: the figure thins there
uniform vec3 uFld[8];                            // (8 Dec) the orbs that move inside the body: the quiet screen's colours
out vec4 o;
${HASH}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uHd - gl_FragCoord.y);   // device px, y down
  float hole = 1.0; for (int i = 0; i < 3; i++){ vec4 R = uHole[i]; if (R.z <= R.x) continue; vec2 q = max(vec2(R.x, R.y) - px, px - vec2(R.z, R.w)); float sd = max(q.x, q.y);
    hole = min(hole, smoothstep(0.0, 64.0, sd)); }   // soft edges: the orb fades around the QR and the photo instead of stopping at a line
  if (hole <= 0.0){ o = vec4(0.0); return; }
  if (uVeil.z > uVeil.x){ vec2 q = max(uVeil.xy - px, px - uVeil.zw); hole *= mix(0.22, 1.0, smoothstep(-40.0, 90.0, max(q.x, q.y))); }   /* the words stay readable over the figure */
  if (uMode > 0.5){
    // (7 Dec 21:09, Hayeon: "대기화면처럼 · 적외선 그라데이션 아우라 느낌 · 단 개별 아우라 스타일로") the figure as heat: the body is hottest at its
    // middle, cooling through the person's own colour to a ring of the spirit that feeds them, then nothing — one soft aura in the shape of
    // the body, with the idle screen's glowing heart and grain. Two blurs of the same map: a wide one for the heat inside, a near one for the edge.
    vec2 uvc = px / (uC * vec2(uCellN)), tx = 1.0 / vec2(uCellN); vec4 nr = vec4(0.0), wd = vec4(0.0); float wn = 0.0, ww = 0.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){ vec2 q = vec2(float(i), float(j)); float w = exp(-dot(q, q) / 3.0);
      nr += texture(uCell, uvc + q * tx * 1.3) * w; wn += w; wd += texture(uCell, uvc + q * tx * 4.5) * w; ww += w; }
    nr /= wn; wd /= ww; float v = clamp(0.62 * nr.x + 0.38 * wd.x * 1.15, 0.0, 1.0), ow = nr.y;   /* (8 Dec) more of the near map: the body's shape reads */
    if (v < 0.012){ o = vec4(0.0); return; }
    vec3 core = mix(uPal[0], uPal[4], ow), body = mix(uPal[1], uPal[5], ow), ring = mix(uPal[2], uPal[6], ow), edge = mix(uPal[3], uPal[7], ow);
    vec3 col = mix(edge, ring, smoothstep(0.04, 0.22, v)); col = mix(col, body, smoothstep(0.22, 0.55, v)); col = mix(col, body, smoothstep(0.55, 0.9, v));   /* (8 Dec 09:54) no dark core in the middle */
    // (Hayeon, 8 Dec 09:14: "단색인 게 보기 힘들다 · 대기화면 알록달록 그라데이션 수준") inside the body, the quiet screen's layered orbs drift:
    // each a colour with a ring of another, overlapping and mixing; the body's own colour stays at the edge so the figure still reads as one.
    { float asp = uC * float(uCellN.x) / uHd; vec2 pu = px / uHd; vec3 acc = vec3(0.0); float ws = 0.0;
      for (int i = 0; i < 8; i++){ float fi = float(i);
        vec2 c = vec2((0.12 + 0.76 * h1(vec2(fi, 1.3))) * asp, 0.06 + 0.92 * h1(vec2(fi, 7.1)));
        c += vec2(sin(uT * (0.13 + 0.031 * fi) + fi * 2.1), cos(uT * (0.11 + 0.027 * fi) + fi * 1.7)) * vec2(0.10 * asp, 0.09);
        float r = 0.08 + 0.08 * h1(vec2(fi, 4.4)), dd = length(pu - c) / r, w = exp(-dd * dd * 1.3);
        vec3 oc = uFld[i]; float rg = exp(-pow((dd - 0.8) / 0.14, 2.0)); oc = mix(oc, uFld[(i + 3) - 8 * ((i + 3) / 8)], rg * 0.7);
        oc = mix(oc, clamp(oc * 1.22 + 0.05, 0.0, 1.0), exp(-dd * dd * 14.0) * 0.55);   /* each orb with a light heart of its own colour, as on the quiet screen */
        acc += oc * w; ws += w; }
      vec3 fc = acc / max(ws, 1e-4); float fk = smoothstep(0.3, 0.62, v) * step(0.001, dot(uFld[0], vec3(1.0)));
      col = mix(col, fc, fk * 0.92); }
    { float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = clamp(mix(vec3(lum), col, 1.25) * 1.06, 0.0, 1.0); }   /* (Hayeon, 8 Dec 09:44) the figure brighter and richer than the ground behind it */
    /* (Hayeon, 8 Dec 08:53: "얼굴에 흰점") no white or warm light anywhere in the figure: the middle stays its deepest colour */
    float a = smoothstep(0.1, 0.34, 0.8 * nr.x + 0.2 * wd.x);   /* (8 Dec 10:06) the alpha is the body's shape: head, shoulders, arms read clearly; the colour inside comes from the quiet screen */
    float n = h1(floor(px / max(1.0, uHd / 1920.0)) + floor(uT * 14.0) * 0.371) - 0.5;   /* the idle screen's grain */
    col = clamp(col + n * 0.09, 0.0, 1.0); o = vec4(col * a, a) * hole; return; }
  ivec2 c0 = ivec2(floor(px / uC)); vec4 acc = vec4(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    ivec2 c = c0 + ivec2(i, j); if (c.x < 0 || c.y < 0 || c.x >= uCellN.x || c.y >= uCellN.y) continue;
    vec4 D = texelFetch(uCell, c, 0); float p = D.x; if (p < 0.03) continue;
    vec2 cf = vec2(c); float hs = h1(cf * 1.7 + 3.1); if (hs < 0.08) continue;   // a few empty cells: the figure breathes
    vec2 r2 = h2(cf + 11.0) - 0.5, r3 = h2(cf + 37.0 + floor(uT * 1.5)) - 0.5;
    float m = D.z, kind = D.w;
    // settled: a quiet grid with a little jitter · moving: scattered, the trail drifting up
    vec2 off = r2 * uC * (0.22 + 0.5 * m) + r3 * uC * 0.55 * m + vec2(0.0, -uC * 0.35 * step(0.4, kind) * fract(uT * 0.7 + hs));
    float rad = uR * (0.55 + 0.6 * h1(cf + 5.0)) * (0.65 + 0.35 * p) * (kind == 1.0 ? 0.85 : kind == 0.25 || kind == 0.75 ? 0.72 : 1.0);
    float lim = uC * 0.95 - rad; if (length(off) > lim) off *= lim / max(1e-3, length(off));
    vec2 ctr = (cf + 0.5) * uC + off; float d = length(px - ctr);
    float cov = clamp(rad + 0.5 - d, 0.0, 1.0);
    if (cov <= 0.0) continue;
    float hc = h1(cf + 23.0); int ci = kind == 0.25 ? (hc < 0.7 ? 0 : 1) : kind == 0.75 ? (hc < 0.75 ? 2 : 3) : (hc < 0.55 ? 0 : hc < 0.85 ? 1 : 2);   // body: the self; orb: core, then the ring
    ci += D.y > 0.75 ? 4 : (D.y > 0.25 ? (h1(cf + 2.0) < 0.5 ? 0 : 4) : 0);
    vec3 col = uPal[ci];
    float tw = 0.78 + 0.22 * sin(uT * (1.5 + 2.5 * hs) + hs * 40.0);
    float a = cov * clamp((kind == 0.25 || kind == 0.75) ? p : p * 1.4, 0.0, 1.0) * tw * (kind == 0.5 ? 0.8 : 1.0);
    acc += vec4(col * a, a) * (1.0 - acc.a); }
  // a faint wash of colour under the dots, so the figure has mass from across the room (the cell map, filtered)
  vec4 cs = texture(uCell, px / (uC * vec2(uCellN))); float fa = uFill * smoothstep(0.05, 0.7, cs.x) * (cs.w > 0.9 ? 0.4 : cs.w > 0.2 ? 0.75 : 1.0);
  vec3 wa = mix(uPal[0], uPal[2], smoothstep(0.3, 0.7, cs.w) * step(cs.w, 0.9)), wb = mix(uPal[4], uPal[6], smoothstep(0.3, 0.7, cs.w) * step(cs.w, 0.9));
  acc += vec4(mix(wa, wb, cs.y) * fa, fa) * (1.0 - acc.a);
  o = acc * hole; }`;

function prog(gl, fs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aQ'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++){ const u = gl.getActiveUniform(p, i); U[u.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, u.name); }
  return { p, U };
}
const hsl2rgb = ([h, s, l]) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; };

export function createAuravatarFX(canvas, opt = {}) {
  const O = { maxW: 2160, maxH: 3840, cellPx: 8, ...opt };
  let gl; try { gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
  if (!gl) return null;
  const half = !!gl.getExtension('EXT_color_buffer_float');
  let H, C, D; try { H = prog(gl, HIST_FS); C = prog(gl, CELL_FS); D = prog(gl, DOT_FS); } catch (e) { console.warn('[auravatar] off:', e.message); return null; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const tex = (w, h, fmt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (fmt === 'u8') gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, w, h, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    const f = fmt === 'lin' ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const fbo = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return f; };
  let Wd = 0, Hd = 0, cellPx = 8, NX = 0, NY = 0, labW = 0, labH = 0, labT = null, hist = [], histF = [], hw = 0, hh = 0, cellT = null, cellF = null, cur = 0, t = 0, live = false;
    function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, s = Math.min(dpr, O.maxW / cw, O.maxH / ch);
    const w = Math.max(64, Math.round(cw * s)), h = Math.max(64, Math.round(ch * s)); if (w === Wd && h === Hd) return;
    Wd = canvas.width = w; Hd = canvas.height = h;
    cellPx = Math.max(4, Math.round(O.cellPx * Math.max(w, h) / 3840)); NX = Math.ceil(w / cellPx); NY = Math.ceil(h / cellPx);
    if (cellT) { gl.deleteTexture(cellT); gl.deleteFramebuffer(cellF); } cellT = tex(NX, NY, 'lin'); cellF = fbo(cellT);
  }
  function labels(L) {
    if (!L || !L.w || !L.h) return false;
    if (L.w !== labW || L.h !== labH) {
      labW = L.w; labH = L.h; if (labT) gl.deleteTexture(labT); labT = tex(labW, labH, 'u8');
      hist.forEach(x => gl.deleteTexture(x)); histF.forEach(x => gl.deleteFramebuffer(x)); hw = labW * 2; hh = labH * 2;
      hist = [tex(hw, hh, 'lin'), tex(hw, hh, 'lin')]; histF = hist.map(fbo); }
    gl.bindTexture(gl.TEXTURE_2D, labT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, labW, labH, gl.RED_INTEGER, gl.UNSIGNED_BYTE, L.data);
    return true;
  }
  const fld = new Float32Array(24), pal = new Float32Array(24), faces = new Float32Array(8), holes = new Float32Array(12);
  /**
   * dt in s. o = {
   *   labels: vision.labels, map: [ax, bx, ay, by] screen uv → frame uv,
   *   people: up to two { slot (label value), k (0..1), grow (0..1), heart: [x, y] (uv), face: { x, y, rx, ry } (uv) | null, colors: [[h, s, l] × 4] },
   *   bridge: { a: [x, y], b: [x, y], k, dir: ±1 } | null, wind: [dirX, k], holes: [[x0, y0, x1, y1] css-uv] }
   */
  function frame(dt, o) {
    t += Math.min(.1, dt || 0); size();
    const ps = (o.people || []).slice(0, 2), on = ps.some(p => p.k > .002) && labels(o.labels);
    if (!on) { if (live) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, Wd, Hd); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); live = false; } return false; }
    live = true; const map = o.map || [1, 0, 1, 0];
    gl.bindVertexArray(vao); gl.disable(gl.BLEND);
    // 1. history
    gl.useProgram(H.p); gl.bindFramebuffer(gl.FRAMEBUFFER, histF[1 - cur]); gl.viewport(0, 0, hw, hh);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, labT); gl.uniform1i(H.U.uLab, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hist[cur]); gl.uniform1i(H.U.uPrev, 1);
    gl.uniform2i(H.U.uLabSize, labW, labH); gl.uniform2f(H.U.uSize, hw, hh);
    gl.uniform2ui(H.U.uSlot, ps[0] ? ps[0].slot : 0, ps[1] ? ps[1].slot : 0);
    gl.uniform1f(H.U.uDecay, Math.exp(-dt / .28)); gl.uniform1f(H.U.uMDecay, Math.exp(-dt / .35)); gl.uniform1f(H.U.uRise, .0012 * dt * 60);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); cur = 1 - cur;
    // 2. cells
    gl.useProgram(C.p); gl.bindFramebuffer(gl.FRAMEBUFFER, cellF); gl.viewport(0, 0, NX, NY);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hist[cur]); gl.uniform1i(C.U.uHist, 0);
    gl.uniform2f(C.U.uCells, Wd / cellPx, Hd / cellPx);
    gl.uniform1f(C.U.uMode, O.mode === 'dots' ? 0 : 1); gl.uniform4f(C.U.uMap, ...map); gl.uniform1f(C.U.uT, t); gl.uniform1f(C.U.uAspect, Wd / Hd);
    const A = ps[0] || { k: 0, grow: 0, heart: [.5, .5] }, B = ps[1] || { k: 0, grow: 0, heart: [.5, .5] };
    gl.uniform2f(C.U.uK, A.k, B.k); gl.uniform2f(C.U.uGrow, A.grow ?? 1, B.grow ?? 1); gl.uniform4f(C.U.uBirth, A.heart[0], A.heart[1], B.heart[0], B.heart[1]);
    const br = o.bridge; if (br && br.k > 0) { gl.uniform4f(C.U.uBridge, br.a[0], br.a[1], br.b[0], br.b[1]); gl.uniform3f(C.U.uBridgeK, br.k, br.dir || 1, -(.05 + Math.abs(br.b[0] - br.a[0]) * .35)); } else gl.uniform3f(C.U.uBridgeK, 0, 1, 0);
    const wind = o.wind || [1, 0]; gl.uniform2f(C.U.uWind, wind[0], wind[1]); gl.uniform2f(C.U.uOrb, O.orb ?? .27, O.orbLift ?? .06);
    faces.fill(0); ps.forEach((p, i) => { if (p.face) faces.set([p.face.x, p.face.y, p.face.rx, p.face.ry], i * 4); }); gl.uniform4fv(C.U.uFace, faces);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 3. dots
    gl.useProgram(D.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, Wd, Hd); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cellT); gl.uniform1i(D.U.uCell, 0);
    gl.uniform2i(D.U.uCellN, NX, NY); gl.uniform1f(D.U.uC, cellPx); gl.uniform1f(D.U.uR, cellPx * .44); gl.uniform1f(D.U.uT, t); gl.uniform1f(D.U.uHd, Hd);
    gl.uniform1f(D.U.uFill, O.fill ?? .3); gl.uniform1f(D.U.uMode, O.mode === 'dots' ? 0 : 1);
    pal.fill(0); ps.forEach((p, i) => (p.colors || []).slice(0, 4).forEach((c, j) => pal.set(hsl2rgb(c), (i * 4 + j) * 3)));
    if (ps.length === 1) pal.copyWithin(12, 0, 12);
    gl.uniform3fv(D.U.uPal, pal);
    fld.fill(0); { const F = [...((ps[0] && ps[0].field) || []), ...((ps[1] && ps[1].field) || [])]; const pick = ps[1] && ps[1].field ? [0, 8, 1, 9, 2, 10, 3, 11] : [0, 1, 2, 3, 4, 5, 6, 7]; pick.forEach((k, i) => { if (F[k]) fld.set(hsl2rgb(F[k]), i * 3); }); } gl.uniform3fv(D.U.uFld, fld);
    holes.fill(0); (o.holes || []).slice(0, 3).forEach((r, i) => holes.set([r[0] * Wd, r[1] * Hd, r[2] * Wd, r[3] * Hd], i * 4)); gl.uniform4fv(D.U.uHole, holes); { const v = o.veil; gl.uniform4f(D.U.uVeil, v ? v[0] * Wd : 0, v ? v[1] * Hd : 0, v ? v[2] * Wd : 0, v ? v[3] * Hd : 0); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
    return true;
  }
  return {
    frame, get size() { return [Wd, Hd, NX, NY, cellPx]; },
    clear() { if (hist.length) for (const f of histF) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); },
    destroy() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
