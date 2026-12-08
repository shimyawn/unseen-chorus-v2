// 氣色 — aura ink: the world's ground, painted only by the auras of the people in it (7 Dec 2026, 13:03).
// Hayeon: "철저하게 월드 속 아바타들을 감싸는 각각의 아우라 그 자체에서 뻗어나간 컬러가 섞이는 식으로 트랜지션해서 연출해라 엄청 섬세하게."
// Every colour on the ground comes out of one person's aura, as ink comes out of a drop on water (墨流し, suminagashi):
//   - each aura keeps giving its own pigment — the day stem in the heart, the month stem in its ring — and pushes the ink outward;
//   - where two auras meet, their inks press against each other and mix only along a thin seam, never into mud;
//   - a newcomer's aura blooms and spreads; a walker leaves a trail that slowly gives way to its neighbours;
//   - grey people carry no colour, but they part the ink as they pass;
//   - on the stage, 生 is a current from the giver into the receiver; a winner's aura grows, a loser's thins.
// Ten pigment channels (one per heavenly stem) live in three half-float textures and are carried by a gentle velocity field
// (semi-Lagrangian advection), diffused a little, renewed at each aura and slowly fade. They are mixed for display in OKLab with
// the chroma kept (pigments, not lights: red and blue make a clear violet, not grey). The display adds very fine grain, so a 4K
// panel shows the ink is made of tiny dots.
//
//   const I = createAuraInk(canvas, { fixed: [w, h], paper: [246,244,239], palette: [[h,s,l] × 10] });
//   I.setSources([{ x, y (0..1 of the frame), r (share of the height), w (0..1), stem: 0..9, ring: 0..9, bloom: 0..1 }, …]);
//   I.setPushers([{ x, y, r, w }]);   I.setStream({ ax, ay, bx, by, k } | null);   I.frame(dt);   I.setLevel(k);   I.destroy();
const MAX_SRC = 32, MAX_PUSH = 32;
const DANCHEONG = [[150, 62, 30], [104, 48, 40], [356, 72, 46], [16, 80, 52], [44, 84, 54], [30, 62, 44], [212, 42, 42], [345, 58, 68], [222, 66, 36], [192, 62, 40]];
const hsl2rgb = ([h, s, l]) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; };
// a person's colour as ink: the same hue, deep and clean, never neon, never pale (Hayeon: "진하되 형광은 아닌 세련된", "희끄무레는 절대 안되고")
export const inkOf = ([h, s, l]) => [h, Math.max(40, Math.min(58, s)), Math.max(34, Math.min(50, l - 6))];   // the world's screen grade adds ×1.25 saturation on top

const NOISE = `
float hash(float n){ return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; } vec2 mod289(vec2 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x){ return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec2 v){ const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);   // Ashima, MIT
  vec2 i = floor(v + dot(v, C.yy)), x0 = v - i + dot(i, C.xx), i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0); vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)), m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0); m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0, h = abs(x) - 0.5, ox = floor(x + 0.5), a0 = x - ox; m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw; return 130.0 * dot(m, g); }
`;
const QUAD_VS = `#version 300 es
in vec2 aQ; out vec2 vUv; void main(){ vUv = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;

// one step of the ink: carry, spread, renew at each aura, fade
const STEP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
uniform sampler2D uC0, uC1, uC2; uniform vec2 uTx; uniform float uT, uDt, uAspect, uFade, uDiff, uFlow;
uniform int uN, uNP; uniform vec4 uS[${MAX_SRC}]; uniform vec4 uM0[${MAX_SRC}], uM1[${MAX_SRC}], uM2[${MAX_SRC}]; uniform float uBloom[${MAX_SRC}];
uniform vec4 uP[${MAX_PUSH}]; uniform vec4 uStream; uniform float uStreamK;
${NOISE}
vec2 curl(vec2 p, float t){ float e = 0.002; return vec2(snoise(vec2(p.x, p.y + e) + t) - snoise(vec2(p.x, p.y - e) + t), -(snoise(vec2(p.x + e, p.y) + t) - snoise(vec2(p.x - e, p.y) + t))) / (2.0 * e); }
// p in frame units: x 0..aspect, y 0..1; the floor is seen from high above at 50°, so an aura's disc is an ellipse (y × .62)
vec2 vel(vec2 p){
  vec2 v = curl(p * 1.7, uT * 0.02) * 0.0035 + curl(p * 5.0 + 3.0, uT * 0.035) * 0.0012;   // the water's own slow life
  for (int i = 0; i < ${MAX_SRC}; i++){ if (i >= uN) break; vec4 S = uS[i]; vec2 d = p - S.xy; d.y /= 0.62; float r = length(d) + 1e-4, R = S.z;
    float push = S.w * (0.016 + 0.05 * uBloom[i]) * smoothstep(0.0, R * 0.6, r) * exp(-max(0.0, r - R) / (R * 7.0));   // ink leaves the aura and keeps going
    float turn = S.w * 0.006 * exp(-r / (R * 1.6)) * (mod(float(i), 2.0) < 1.0 ? 1.0 : -1.0);                       // and turns a little, each its own way
    vec2 u = d / r; v += vec2(u.x, u.y * 0.62) * push + vec2(-u.y, u.x * 0.62) * turn; }
  for (int i = 0; i < ${MAX_PUSH}; i++){ if (i >= uNP) break; vec4 Q = uP[i]; vec2 d = p - Q.xy; d.y /= 0.62; float r = length(d) + 1e-4;
    v += vec2(d.x, d.y * 0.62) / r * Q.w * 0.01 * exp(-r / Q.z); }                                                   // a grey person parts the ink
  if (uStreamK > 0.0){ vec2 a = uStream.xy, b = uStream.zw, ab = b - a; float L = length(ab) + 1e-4; vec2 dir = ab / L;
    float s = clamp(dot(p - a, dir) / L, -0.1, 1.1); vec2 q = a + dir * s * L; float w = exp(-pow(length(p - q) / 0.035, 2.0)) * smoothstep(-0.1, 0.1, s) * (1.0 - smoothstep(0.95, 1.1, s));
    v += dir * w * 0.06 * uStreamK; }                                                                                 // 生: the giver's ink runs into the receiver
  return v * uFlow; }
void main(){
  vec2 p = vec2(vUv.x * uAspect, 1.0 - vUv.y), v = vel(p), q = p - v * uDt;
  vec2 uv = vec2(q.x / uAspect, 1.0 - q.y);
  vec4 a0 = texture(uC0, uv), a1 = texture(uC1, uv), a2 = texture(uC2, uv);
  // spread: a little of the neighbours, so seams stay fine
  vec2 dx = vec2(uTx.x, 0.0), dy = vec2(0.0, uTx.y);
  vec4 n0 = (texture(uC0, uv + dx) + texture(uC0, uv - dx) + texture(uC0, uv + dy) + texture(uC0, uv - dy)) * 0.25;
  vec4 n1 = (texture(uC1, uv + dx) + texture(uC1, uv - dx) + texture(uC1, uv + dy) + texture(uC1, uv - dy)) * 0.25;
  vec4 n2 = (texture(uC2, uv + dx) + texture(uC2, uv - dx) + texture(uC2, uv + dy) + texture(uC2, uv - dy)) * 0.25;
  float k = uDiff * uDt * 60.0; a0 = mix(a0, n0, k); a1 = mix(a1, n1, k); a2 = mix(a2, n2, k);
  // renew at each aura: its own pigment in, the others pressed out, so each aura stays clean near its person
  for (int i = 0; i < ${MAX_SRC}; i++){ if (i >= uN) break; vec4 S = uS[i]; vec2 d = p - S.xy; d.y /= 0.62; float r = length(d), R = S.z;
    float e = S.w * smoothstep(R, R * 0.35, r) * (1.0 + snoise(vec2(atan(d.y, d.x) * 2.0 + float(i) * 3.1, uT * 0.4)) * 0.25);   // a living edge, not a stamped disc
    float rate = clamp(e * uDt * (2.4 + 5.0 * uBloom[i]), 0.0, 1.0);
    a0 = mix(a0, uM0[i], rate); a1 = mix(a1, uM1[i], rate); a2 = mix(a2, uM2[i], rate); }
  // fade, slowly (minutes): a room stays painted after people leave it; and never more than full
  float f = 1.0 - uFade * uDt; a0 *= f; a1 *= f; a2 *= f;
  float tot = dot(a0, vec4(1.0)) + dot(a1, vec4(1.0)) + a2.x + a2.y; if (tot > 1.0){ a0 /= tot; a1 /= tot; a2 /= tot; }
  o0 = max(a0, 0.0); o1 = max(a1, 0.0); o2 = vec4(max(a2.xy, 0.0), 0.0, 1.0); }`;

// the ink, as pigment on paper, at the panel's own pixels
const SHOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uC0, uC1, uC2, uF0, uF1, uF2; uniform vec3 uLab[10]; uniform vec3 uPaper; uniform float uLevel, uT, uGrain, uCover, uAspect; uniform vec2 uTx;
uniform int uN; uniform vec4 uS[32]; uniform vec2 uSt[32]; uniform float uBloom[32];
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); } vec3 srgb(vec3 c){ return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
vec3 lab2rgb(vec3 L){ float l = L.x + 0.3963377774 * L.y + 0.2158037573 * L.z, m = L.x - 0.1055613458 * L.y - 0.0638541728 * L.z, s = L.x - 0.0894841775 * L.y - 1.2914855480 * L.z;
  l = l * l * l; m = m * m * m; s = s * s * s; return vec3(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s); }
vec3 rgb2lab(vec3 c){ float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b, m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b, s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  l = pow(l, 1.0 / 3.0); m = pow(m, 1.0 / 3.0); s = pow(s, 1.0 / 3.0); return vec3(0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float hg(vec2 p){ uvec2 q = uvec2(ivec2(mod(p, 65536.0))); q = q * uvec2(1664525u, 1013904223u) + uvec2(1013904223u, 1664525u); q.x += q.y * 1664525u; q.y += q.x * 1013904223u; q ^= q >> 16u; q.x += q.y * 1664525u; q.y += q.x * 1013904223u; q ^= q >> 16u; return float(q.x ^ q.y) * (1.0 / 4294967295.0); }   /* (8 Dec 14:07, Hayeon: diagonal lines on the TV) an integer hash: fract(sin(…)) at pixel-sized inputs drew diagonal stripes on the Mac's GPU */
// ten inks → one colour: the stronger ink leads (power g), pigments mix in OKLab with their chroma kept (red and blue → a clear violet)
vec3 inkColour(vec4 a0, vec4 a1, vec4 a2, float g, out float tot){
  float w[10]; w[0] = a0.x; w[1] = a0.y; w[2] = a0.z; w[3] = a0.w; w[4] = a1.x; w[5] = a1.y; w[6] = a1.z; w[7] = a1.w; w[8] = a2.x; w[9] = a2.y;
  tot = 0.0; float sw = 0.0, chroma = 0.0; vec3 L = vec3(0.0);
  for (int i = 0; i < 10; i++){ float q = pow(max(w[i], 0.0), g); tot += w[i]; sw += q; L += uLab[i] * q; chroma += length(uLab[i].yz) * q; }
  if (sw < 1e-6) return uPaper; L /= sw; chroma /= sw; float cab = length(L.yz); L.yz *= min(1.0 + 0.45 * (chroma / max(cab, 1e-4) - 1.0), 1.7);   // keep some chroma where opposite hues meet, capped so the hue never flips across a seam
  return clamp(srgb(lab2rgb(L)), 0.0, 1.0); }
void main(){
  // two readings of the same ink: near (fine marbling, a soft 9-tap) and far (the small mip levels — a wide, smooth light that
  // reaches every corner, so the paper never shows bare: everything on the ground is still some aura's colour, only further away)
  vec4 n0 = vec4(0.0), n1 = vec4(0.0), n2 = vec4(0.0); float kw = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 o2 = vec2(float(i), float(j)) * uTx * 2.4; float k = (i == 0 && j == 0) ? 4.0 : (i == 0 || j == 0) ? 2.0 : 1.0;
    n0 += texture(uC0, vUv + o2) * k; n1 += texture(uC1, vUv + o2) * k; n2 += texture(uC2, vUv + o2) * k; kw += k; }
  n0 /= kw; n1 /= kw; n2 /= kw;
  vec4 f0 = texture(uF0, vUv), f1 = texture(uF1, vUv), f2 = texture(uF2, vUv);
  float ntot, ftot; vec3 near = inkColour(n0, n1, n2, 1.7, ntot), far = inkColour(f0, f1, f2, 2.2, ftot);   // far: the strongest nearby aura leads (a high power), so two far colours meet as neighbours and never average to grey
  float farCover = smoothstep(0.0, 0.05, ftot * 6.0), nearCover = smoothstep(0.0, 0.9, 1.0 - exp(-ntot * uCover));
  far = srgb(lab2rgb(rgb2lab(lin(far)) * vec3(0.9, 1.0, 1.0)));   // the distance a little deeper and richer, not paler
  vec3 c = mix(uPaper, far, farCover * 0.97);                       // the wide light
  c = mix(c, near, nearCover);                                       // the ink itself, its seams and marbling
  c *= 0.94 + 0.08 * (1.0 - smoothstep(0.3, 1.0, ntot));             // pooling: thick ink a touch deeper
  // each person's own aura, where the ink comes from: a heart of the day stem's colour, a ring of the month stem's, a soft halo
  vec2 p = vec2(vUv.x * uAspect, 1.0 - vUv.y);
  for (int i = 0; i < 32; i++){ if (i >= uN) break; vec4 S = uS[i]; vec2 d = p - S.xy; d.y /= 0.62; float r = length(d) / (S.z * (1.9 + 0.5 * uBloom[i]));
    if (r > 1.6) continue; int a = int(uSt[i].x), b = int(uSt[i].y);
    vec3 A = clamp(srgb(lab2rgb(uLab[a])), 0.0, 1.0), B = clamp(srgb(lab2rgb(uLab[b])), 0.0, 1.0);
    // a soft aura gradient, as in the poster and her board: the heart's colour melting into the ring's, a faint warm light at the centre
    vec3 orb = mix(A, B, smoothstep(0.15, 0.95, r)); orb = mix(orb, mix(A, vec3(1.0, 0.96, 0.88), 0.35), exp(-r * r / 0.02) * 0.8);
    float al = S.w * exp(-pow(r / 0.95, 2.6)) * 0.88; c = mix(c, orb, al); }
  vec2 g = floor(gl_FragCoord.xy / uGrain); c += (hg(g + vec2(floor(uT * 10.0) * 37.0, floor(uT * 10.0) * 91.0)) - 0.5) * 0.05;   // very fine grain, alive
  o = vec4(mix(uPaper, c, uLevel), 1.0); }`;

// the far light: shrink the ink (4 × 4 linear taps over each small pixel's footprint), then blur it (a 3 × 3 at 1.5 px), twice
const FAR_FS = `#version 300 es
precision highp float; in vec2 vUv;
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
uniform sampler2D uC0, uC1, uC2; uniform vec2 uStep; uniform int uTaps;
void main(){ vec4 a = vec4(0.0), b = vec4(0.0), c = vec4(0.0); float n = 0.0;
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++){ if (i >= uTaps || j >= uTaps) continue; vec2 o = (vec2(float(i), float(j)) - (float(uTaps) - 1.0) * 0.5) * uStep;
    a += texture(uC0, vUv + o); b += texture(uC1, vUv + o); c += texture(uC2, vUv + o); n += 1.0; }
  o0 = a / n; o1 = b / n; o2 = c / n; }`;
function prog(gl, vs, fs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aQ'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++){ const u = gl.getActiveUniform(p, i); U[u.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, u.name); }
  return { p, U };
}
const toLab = rgb => { const [r, g, b] = rgb.map(v => Math.pow(v, 2.2)); let l = .4122214708 * r + .5363325363 * g + .0514459929 * b, m = .2119034982 * r + .6806995451 * g + .1073969566 * b, s = .0883024619 * r + .2817188376 * g + .6299787005 * b;
  l = Math.cbrt(l); m = Math.cbrt(m); s = Math.cbrt(s); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };

export function createAuraInk(canvas, opt = {}) {
  const O = { paper: [246, 244, 239], sim: 1 / 2, fade: 1 / 240, diff: .06, cover: 3.2, flow: 1, ...opt };
  let gl; try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { console.warn('[aura-ink] needs WebGL2 with float targets'); return null; }
  let step, show, farP; try { step = prog(gl, QUAD_VS, STEP_FS); show = prog(gl, QUAD_VS, SHOW_FS); farP = prog(gl, QUAD_VS, FAR_FS); } catch (e) { console.warn('[aura-ink] off:', e.message); return null; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const paper = O.paper.map(v => v / 255);
  let palette = (O.palette || DANCHEONG).map(c => inkOf(c)), labF = new Float32Array(palette.flatMap(c => toLab(hsl2rgb(c))));
  let W = 0, H = 0, SW = 0, SH = 0, aspect = 1, t = 0, level = 1, levelTo = 1, src = [], push = [], stream = null, cur = 0;
  let tex = [[], []], fbs = [], ftex = [[], []], ffbs = [], FW = 0, FH = 0;
  const S = new Float32Array(MAX_SRC * 4), M0 = new Float32Array(MAX_SRC * 4), M1 = new Float32Array(MAX_SRC * 4), M2 = new Float32Array(MAX_SRC * 4), BL = new Float32Array(MAX_SRC), ST = new Float32Array(MAX_SRC * 2), PU = new Float32Array(MAX_PUSH * 4);
  function makeTex(w, h) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; }
  function build(keep) {
    if (O.fixed) [W, H] = O.fixed; else { const d = Math.min(devicePixelRatio || 1, 3); W = Math.round((canvas.clientWidth || innerWidth) * d); H = Math.round((canvas.clientHeight || innerHeight) * d); }
    W = Math.min(W, 3840); H = Math.min(H, 3840); canvas.width = W; canvas.height = H; aspect = W / H;
    const sw = Math.max(64, Math.round(Math.min(W, 1920 * aspect / (16 / 9)) * O.sim)), sh = Math.max(64, Math.round(sw / aspect));
    if (keep && sw === SW && sh === SH) return; SW = sw; SH = sh;
    tex.flat().forEach(x => gl.deleteTexture(x)); fbs.forEach(f => gl.deleteFramebuffer(f)); tex = [[], []]; fbs = [];
    for (let k = 0; k < 2; k++){ const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      for (let j = 0; j < 3; j++){ const x = makeTex(SW, SH); tex[k].push(x); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + j, gl.TEXTURE_2D, x, 0); }
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); fbs.push(fb); }
    ftex.flat().forEach(x => gl.deleteTexture(x)); ffbs.forEach(f => gl.deleteFramebuffer(f)); ftex = [[], []]; ffbs = []; FW = Math.max(8, Math.round(SW / 24)); FH = Math.max(8, Math.round(SH / 24));
    for (let k = 0; k < 2; k++){ const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      for (let j = 0; j < 3; j++){ const x = makeTex(FW, FH); ftex[k].push(x); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + j, gl.TEXTURE_2D, x, 0); }
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]); gl.clear(gl.COLOR_BUFFER_BIT); ffbs.push(fb); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  build(false);
  const onResize = () => { if (!O.fixed) build(true); }; addEventListener('resize', onResize);
  const draw = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); };
  function farPass() {
    const run = (srcT, dst, taps, stepX, stepY) => { gl.bindFramebuffer(gl.FRAMEBUFFER, ffbs[dst]); gl.viewport(0, 0, FW, FH); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
      gl.useProgram(farP.p); ['uC0', 'uC1', 'uC2'].forEach((n, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, srcT[j]); gl.uniform1i(farP.U[n], j); });
      gl.uniform1i(farP.U.uTaps, taps); gl.uniform2f(farP.U.uStep, stepX, stepY); draw(); };
    run(tex[cur], 0, 4, 6 / SW, 6 / SH);                 // shrink: 4 × 4 taps, 6 ink pixels apart
    for (const k of [1.5, 2, 3, 4]){ run(ftex[0], 1, 3, k / FW, k / FH); run(ftex[1], 0, 3, k / FW, k / FH); }   // blur, wider each time: a light that reaches the corners
    run(ftex[0], 1, 3, 2 / FW, 2 / FH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  const bind = (P, k) => { ['uC0', 'uC1', 'uC2'].forEach((n, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, tex[k][j]); gl.uniform1i(P.U[n], j); }); };

  function stepOnce(dt) {
    const n = Math.min(MAX_SRC, src.length), np = Math.min(MAX_PUSH, push.length);
    S.fill(0); M0.fill(0); M1.fill(0); M2.fill(0); BL.fill(0); PU.fill(0);
    for (let i = 0; i < n; i++){ const s = src[i], m = new Float32Array(12); const st = ((s.stem | 0) % 10 + 10) % 10, rg = s.ring == null ? st : ((s.ring | 0) % 10 + 10) % 10;
      m[st] += 1; if (rg !== st){ m[rg] += .42; m[st] -= .0; }   // the heart's colour, with the ring's colour in it (it separates as it spreads)
      const tot = m.reduce((a, b) => a + b, 0); for (let j = 0; j < 12; j++) m[j] /= tot;
      S.set([s.x * aspect, s.y, Math.max(.02, s.r || .06), s.w ?? 1], i * 4); M0.set(m.slice(0, 4), i * 4); M1.set(m.slice(4, 8), i * 4); M2.set([m[8], m[9], 0, 0], i * 4); BL[i] = s.bloom || 0; ST.set([st, rg], i * 2); }
    for (let i = 0; i < np; i++){ const q = push[i]; PU.set([q.x * aspect, q.y, Math.max(.01, q.r || .02), q.w ?? 1], i * 4); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbs[1 - cur]); gl.viewport(0, 0, SW, SH); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
    gl.useProgram(step.p); bind(step, cur);
    gl.uniform2f(step.U.uTx, 1 / SW, 1 / SH); gl.uniform1f(step.U.uT, t); gl.uniform1f(step.U.uDt, dt); gl.uniform1f(step.U.uAspect, aspect);
    gl.uniform1f(step.U.uFade, O.fade); gl.uniform1f(step.U.uDiff, O.diff); gl.uniform1f(step.U.uFlow, O.flow);
    gl.uniform1i(step.U.uN, n); gl.uniform1i(step.U.uNP, np); gl.uniform4fv(step.U.uS, S); gl.uniform4fv(step.U.uM0, M0); gl.uniform4fv(step.U.uM1, M1); gl.uniform4fv(step.U.uM2, M2);
    gl.uniform1fv(step.U.uBloom, BL); gl.uniform4fv(step.U.uP, PU);
    if (stream){ gl.uniform4f(step.U.uStream, stream.ax * aspect, stream.ay, stream.bx * aspect, stream.by); gl.uniform1f(step.U.uStreamK, stream.k ?? 1); } else gl.uniform1f(step.U.uStreamK, 0);
    draw(); cur = 1 - cur;
  }
  function frame(dt, steps = 1) {
    dt = Math.min(.05, Math.max(0, dt || 1 / 60)); level += (levelTo - level) * Math.min(1, dt * 1.5);
    for (let k = 0; k < steps; k++){ t += dt; stepOnce(dt); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    farPass();   // the wide light: the ink, shrunk and blurred (no mipmaps: half-float mipmaps are not everywhere)
    gl.viewport(0, 0, W, H); gl.useProgram(show.p); bind(show, cur);
    ['uF0', 'uF1', 'uF2'].forEach((n, j) => { gl.activeTexture(gl.TEXTURE3 + j); gl.bindTexture(gl.TEXTURE_2D, ftex[1][j]); gl.uniform1i(show.U[n], 3 + j); });
    gl.uniform3fv(show.U.uLab, labF); gl.uniform3f(show.U.uPaper, paper[0], paper[1], paper[2]); gl.uniform1f(show.U.uLevel, level); gl.uniform1f(show.U.uT, t);
    gl.uniform1f(show.U.uGrain, Math.max(1, Math.round(Math.max(W, H) / 1920))); gl.uniform1f(show.U.uCover, O.cover); gl.uniform2f(show.U.uTx, 1 / SW, 1 / SH); gl.uniform1f(show.U.uAspect, aspect); gl.uniform1i(show.U.uN, O.orbs === false ? 0 : Math.min(MAX_SRC, src.length)); /* orbs: false where the page draws each aura disc itself (the world) */ gl.uniform4fv(show.U.uS, S); gl.uniform2fv(show.U.uSt, ST); gl.uniform1fv(show.U.uBloom, BL);
    draw();
  }
  return {
    frame, get size() { return [W, H, SW, SH]; }, get level() { return level; },
    setSources(list) { src = (list || []).slice(0, MAX_SRC); },
    setPushers(list) { push = (list || []).slice(0, MAX_PUSH); },
    setStream(s) { stream = s || null; },
    setPalette(p) { palette = p.map(c => inkOf(c)); labF = new Float32Array(palette.flatMap(c => toLab(hsl2rgb(c)))); },
    setLevel(k, now = false) { levelTo = Math.max(0, Math.min(1, k)); if (now) level = levelTo; },
    setSize(w, h) { w = Math.round(w); h = Math.round(h); if (O.fixed && O.fixed[0] === w && O.fixed[1] === h) return; O.fixed = [w, h]; build(true); },
    clear() { for (const fb of fbs){ gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); },
    destroy() { removeEventListener('resize', onResize); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
