// 氣色 — the field of qi (7 Dec 2026, Hayeon: "대기화면은 굉장히 아티스틱하고 그래픽디자인 + 로비 LED월 미디어아트 … 최소 65인치 4K …
// 컬러가 시각적으로 와우 … 파티클 같은 거 크면 안 되고").
// Tens of thousands of fine dots (1–2.5 device px, never large) drawn by a flow field and left as thin trails, like silk thread or a
// brush with very few hairs. The colour is pigment from people: each aura in the room tints the dots near it and turns them around
// itself (Refik Anadol's "data as pigment"); with nobody there, the ten spirits' colours drift in slow bands across the picture
// (Tyler Hobbs's colour arrangement by gradient rather than at random, his non-colliding flow-field curves); everything moves its
// own way (Universal Everything's crowds). Runs on the GPU (WebGL2): positions move by transform feedback, the trails build up in a
// half-float buffer that fades back to the paper. Nothing here reads or keeps anything about a visitor except where an aura is.
//
//   const F = createQiField(canvas, { paper: [246,244,239], mode: 'world' | 'portrait', maxW: 3840, maxH: 2160 });
//   F.setSources([{ x: 0..1, y: 0..1, r: 0..1 (share of the height), w: 0..1, c: [h, s, l] }, …]);   // up to 24
//   F.setLevel(0..1);   F.frame(dtSeconds);   F.destroy();
// Returns null where WebGL2 is not available (the page then simply has no field).
const MAX_SRC = 24;
const TEN = [[160, 92, 34], [92, 82, 42], [356, 92, 50], [22, 100, 52], [44, 100, 50], [330, 80, 52], [226, 86, 46], [276, 70, 52], [206, 100, 42], [186, 100, 40]];   // 甲乙丙丁戊己庚辛壬癸 as full pigment (7 Dec, Hayeon: "희끄무레하고 밍밍한 색채는 안된다"): deep and saturated, never pastel

// pass 2: the bands run round the colour wheel (丙 丁 戊 乙 甲 癸 壬 庚 辛 己), so neighbours are always kin: three or four analogous spirits share
// the wall at a time and slowly hand over (no red beside green)
const WHEEL = [2, 3, 4, 1, 0, 9, 8, 6, 7, 5];
const hsl2rgb = ([h, s, l]) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; };

const NOISE = `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 perm(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec3 v){   // Ashima / Ian McEwan, MIT
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy; i = mod289(i);
  vec4 p = perm(perm(perm(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857; vec3 ns = n_ * D.wyz - D.xzx; vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_); vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw); vec4 s0 = floor(b0) * 2.0 + 1.0; vec4 s1 = floor(b1) * 2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)); p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3))); }
float hash(float n){ return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
`;

// space: y in 0..1 (top to bottom), x in 0..aspect — so a circle is a circle
const UPDATE_VS = `#version 300 es
precision highp float;
in vec4 aP;            // x, y, life, seed
out vec4 vP;
uniform float uT, uDt, uAspect, uSpeed, uScale, uPortrait, uRise;
uniform int uN; uniform vec4 uSrc[${MAX_SRC}];   // x (0..aspect), y, r, w
${NOISE}
vec2 curl(vec2 p, float t){ float e = 0.01;
  float n1 = snoise(vec3(p.x, p.y + e, t)), n2 = snoise(vec3(p.x, p.y - e, t)), n3 = snoise(vec3(p.x + e, p.y, t)), n4 = snoise(vec3(p.x - e, p.y, t));
  return vec2(n1 - n2, -(n3 - n4)) / (2.0 * e); }
vec2 spawn(float s){
  float a = hash(s * 1.37), b = hash(s * 7.11 + 3.0), c = hash(s * 3.3 + 9.0);
  if (uN > 0 && c < 0.62){   // most dots are born in someone's aura: that is where the colour is
    int i = int(floor(hash(s * 5.9 + 1.0) * float(uN))); vec4 S = uSrc[min(i, uN - 1)];
    float ang = a * 6.2831853, rad = S.z * sqrt(b) * 1.15; return vec2(S.x + cos(ang) * rad, S.y + sin(ang) * rad * 0.62); }
  if (uPortrait > 0.5 && c < 0.85) return vec2(a * uAspect, 1.02 - b * 0.18);   // portrait: rising from the floor
  return vec2(a * uAspect, b); }
void main(){
  vec2 p = aP.xy; float life = aP.z, seed = aP.w;
  life -= uDt;
  bool out1 = p.x < -0.05 || p.x > uAspect + 0.05 || p.y < -0.05 || p.y > 1.05;
  if (life <= 0.0 || out1){ float s = seed + floor(uT * 7.0) * 0.137 + hash(seed) * 17.0; p = spawn(s); life = 2.5 + 6.5 * hash(s * 2.9); vP = vec4(p, life, seed); return; }
  vec2 v = curl(p * uScale, uT * 0.03) * 0.016 + curl(p * uScale * 2.7 + 11.0, uT * 0.05) * 0.004;
  v += vec2(0.006, 0.0) * snoise(vec3(p * 0.35, uT * 0.01));   // a long drift: currents, not cells
  for (int i = 0; i < ${MAX_SRC}; i++){ if (i >= uN) break; vec4 S = uSrc[i];
    vec2 d = p - S.xy; d.y /= 0.62; float dist = length(d) + 1e-4, k = S.w * exp(-pow(dist / (S.z * 1.9), 2.0));
    vec2 tang = vec2(-d.y, d.x) / dist; float sgn = mod(float(i), 2.0) < 1.0 ? 1.0 : -1.0;
    v += (tang * sgn * 0.05 + (d / dist) * (S.z * 0.9 - dist) * 0.25) * k; }
  v.y -= uRise * (0.016 + 0.01 * hash(seed * 4.0));
  p += v * uSpeed * uDt * 2.2;
  vP = vec4(p, life, seed); }`;
const UPDATE_FS = `#version 300 es
precision highp float; out vec4 o; void main(){ o = vec4(0.0); }`;

const DRAW_VS = `#version 300 es
precision highp float;
in vec4 aP;
out vec4 vC;
uniform float uT, uAspect, uPx, uAlpha;
uniform int uN; uniform vec4 uSrc[${MAX_SRC}]; uniform vec3 uCol[${MAX_SRC}]; uniform vec3 uTen[10];
${NOISE}
vec3 ten(float f){ f = fract(f) * 10.0; int i = int(floor(f)); vec3 a = uTen[i], b = uTen[(i + 1) - (i + 1) / 10 * 10]; return mix(a, b, smoothstep(0.0, 1.0, fract(f))); }
void main(){
  vec2 p = aP.xy; float life = aP.z, seed = aP.w;
  gl_Position = vec4(p.x / uAspect * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  vec3 c = vec3(0.0); float ws = 0.0, cw = 0.0;
  for (int i = 0; i < ${MAX_SRC}; i++){ if (i >= uN) break; vec4 S = uSrc[i]; vec2 d = p - S.xy; d.y /= 0.62;
    float w = S.w * exp(-pow(length(d) / (S.z * 1.7), 2.0)); float w4 = w * w * w + 1e-6; c += uCol[i] * w4; cw += w4; ws += w; }   // pass 2: the nearest aura's colour wins (w³): two auras side by side never average to grey
  // the slow bands of the ten spirits: a gradient that drifts, not a random colour per dot
  float band = p.x * 0.13 + p.y * 0.09 + snoise(vec3(p * 0.62, uT * 0.01)) * 0.2 + uT * 0.0045 + hash(seed) * 0.02;   // pass 2: wider bands, so three or four spirits share the wall at a time (a palette, not a rainbow)
  vec3 bg = ten(band);
  float own = clamp(ws * 1.6, 0.0, 1.0); c = ws > 0.0 ? c / cw : bg; c = mix(bg, c, own);
  float tone = hash(seed * 9.7); c = tone < 0.2 ? c * 0.55 : (tone > 0.72 ? c + (vec3(1.0) - c) * (tone > 0.93 ? 0.55 : 0.3) : c);   // pass 2: deep threads, pigment threads and lit threads of the same hue — silk catching light on a deeper ground
  float fade = smoothstep(0.0, 0.8, life) * smoothstep(9.0, 7.5, life);
  vC = vec4(c, min(1.0, (uAlpha + 0.4 * own) * fade));
  gl_PointSize = uPx * (0.75 + 0.7 * hash(seed * 3.1)) * (1.0 + 0.35 * own); }`;
const DRAW_FS = `#version 300 es
precision highp float; in vec4 vC; uniform float uPre; out vec4 o;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float a = vC.a * (1.0 - r * 0.6); o = uPre > 0.5 ? vec4(vC.rgb * a, a) : vec4(vC.rgb, a); }`;

const QUAD_VS = `#version 300 es
in vec2 aQ; out vec2 vUv; void main(){ vUv = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
const FADE_FS = `#version 300 es
precision highp float; uniform vec4 uPaper; out vec4 o; void main(){ o = uPaper; }`;
// 7 Dec, pass 2 (Hayeon: "희끄무레하고 밍밍한 색채는 안된다"): where the threads are sparse the picture no longer falls back to the paper:
// it falls to the ground, the ten spirits' bands themselves (the same gradient the dots are painted from), so no whitish patch is
// left anywhere; the threads lie over it, denser and deeper. uLevel < 1 (a stage meeting) deepens the field instead of paling it.
const SHOW_FS = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec3 uPaper; uniform float uLevel, uT, uFT, uAspect, uGround; uniform vec3 uTen[10]; out vec4 o;
${NOISE}
vec3 ten(float f){ f = fract(f) * 10.0; int i = int(floor(f)); vec3 a = uTen[i], b = uTen[(i + 1) - (i + 1) / 10 * 10]; return mix(a, b, smoothstep(0.0, 1.0, fract(f))); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT) * 43758.5453); }
void main(){ vec3 c;
  if (uGround > 0.5){   // world: the buffer holds pigment and coverage (premultiplied), not a picture on paper
    vec4 T = texture(uTex, vUv); vec3 pig = T.rgb / max(T.a, 0.002); float y = dot(pig, vec3(0.2126, 0.7152, 0.0722)); pig = clamp(mix(vec3(y), pig, 1.3), 0.0, 1.0);
    vec2 p = vec2(vUv.x * uAspect, 1.0 - vUv.y);
    float band = p.x * 0.13 + p.y * 0.09 + snoise(vec3(p * 0.62, uFT * 0.01)) * 0.2 + uFT * 0.0045;
    vec3 g = ten(band); g = clamp(mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, 1.2), 0.0, 1.0); g = g * 0.72;   // the ground: the same bands, a step deeper than the threads, so they shine on it
    c = mix(g, pig, smoothstep(0.0, 0.5, T.a));
    c *= mix(0.6, 1.0, uLevel); }   // a stage meeting deepens the field (darker, the same hues), never pales it
  else { c = texture(uTex, vUv).rgb; float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = clamp(mix(vec3(y), c, 1.35), 0.0, 1.0);
    vec3 d = uPaper - c; c = uPaper - d * 1.18; c = clamp(c, 0.0, 1.0); c = mix(uPaper, c, uLevel); }
  c += (h(gl_FragCoord.xy) - 0.5) / 255.0 * 1.5;   // dither: no banding on a big panel
  o = vec4(c, 1.0); }`;

function prog(gl, vs, fs, tf) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aP'); if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++){ const u = gl.getActiveUniform(p, i), name = u.name.replace(/\[0\]$/, ''); U[name] = gl.getUniformLocation(p, u.name); }
  return { p, U };
}

export function createQiField(canvas, opt = {}) {
  const O = { paper: [246, 244, 239], mode: 'world', density: 1, ...opt }; O.maxW ??= O.mode === 'portrait' ? 2160 : 3840; O.maxH ??= O.mode === 'portrait' ? 3840 : 2160;
  let gl; try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
  if (!gl) return null;
  const half = !!gl.getExtension('EXT_color_buffer_float');
  let up, draw, fade, show;
  try { up = prog(gl, UPDATE_VS, UPDATE_FS, ['vP']); draw = prog(gl, DRAW_VS, DRAW_FS); fade = prog(gl, QUAD_VS, FADE_FS); show = prog(gl, QUAD_VS, SHOW_FS); }
  catch (e) { console.warn('[qi-field] off:', e.message); return null; }
  const paper = O.paper.map(v => v / 255), GROUND = O.ground ?? O.mode === 'world';   // GROUND: the buffer keeps pigment + coverage, shown over the bands (no paper anywhere)
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  let W = 0, H = 0, N = 0, bufs = [], vaos = [], tfs = [], cur = 0, tex = null, fb = null, t = 0, level = 1, levelTo = 1, src = [], aspect = 1;
  const srcF = new Float32Array(MAX_SRC * 4), colF = new Float32Array(MAX_SRC * 3), tenF = new Float32Array(WHEEL.map(i => TEN[i]).flatMap(hsl2rgb));

  function build() {
    if (O.fixed){ [W, H] = O.fixed; }   // a canvas off the page (the world draws it as its ground): the size it is told
    else { const dpr = Math.min(window.devicePixelRatio || 1, 3), cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
      const s = Math.min(dpr, O.maxW / cw, O.maxH / ch); W = Math.max(64, Math.round(cw * s)); H = Math.max(64, Math.round(ch * s)); }
    canvas.width = W; canvas.height = H; aspect = W / H;
    // about one dot for every 90 device pixels: ~92 000 on a 4K panel, the same look at any size
    const n = Math.round(Math.min(160000, W * H / 90 * O.density));
    if (n !== N){ N = n; bufs.forEach(b => gl.deleteBuffer(b)); vaos.forEach(v => gl.deleteVertexArray(v)); tfs.forEach(x => gl.deleteTransformFeedback(x)); bufs = []; vaos = []; tfs = [];
      const init = new Float32Array(N * 4); for (let i = 0; i < N; i++){ init[i * 4] = Math.random() * aspect; init[i * 4 + 1] = Math.random(); init[i * 4 + 2] = Math.random() * 8; init[i * 4 + 3] = Math.random() * 1000; }
      for (let k = 0; k < 2; k++){ const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, init, gl.DYNAMIC_COPY); bufs.push(b);
        const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); vaos.push(v);
        const x = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, x); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, b); tfs.push(x); }
      gl.bindVertexArray(null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); }
    if (tex) gl.deleteTexture(tex); if (fb) gl.deleteFramebuffer(fb);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, W, H, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (GROUND) gl.clearColor(0, 0, 0, 0); else gl.clearColor(paper[0], paper[1], paper[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  build();
  const onResize = () => { if (!O.fixed) build(); }; addEventListener('resize', onResize);

  function quadDraw(P) { gl.bindBuffer(gl.ARRAY_BUFFER, quad); const loc = gl.getAttribLocation(P.p, 'aQ'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(loc); }

  function frame(dt) {
    dt = Math.min(.05, Math.max(0, dt || 1 / 60)); t += dt; level += (levelTo - level) * Math.min(1, dt * 1.5);
    const n = Math.min(MAX_SRC, src.length);
    for (let i = 0; i < n; i++){ const s = src[i], c = hsl2rgb(s.c); srcF.set([s.x * aspect, s.y, s.r, s.w ?? 1], i * 4); colF.set(c, i * 3); }
    // 1. move
    gl.useProgram(up.p); gl.uniform1f(up.U.uT, t); gl.uniform1f(up.U.uDt, dt); gl.uniform1f(up.U.uAspect, aspect); gl.uniform1f(up.U.uSpeed, O.speed ?? 1);
    gl.uniform1f(up.U.uScale, O.mode === 'portrait' ? 1.5 : 1.6); gl.uniform1f(up.U.uPortrait, O.mode === 'portrait' ? 1 : 0); gl.uniform1f(up.U.uRise, O.mode === 'portrait' ? 1 : .15);
    gl.uniform1i(up.U.uN, n); gl.uniform4fv(up.U.uSrc, srcF);
    gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.enable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(vaos[cur]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tfs[1 - cur]);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, N); gl.endTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); cur = 1 - cur;
    // 2. the trails fade back to the paper, then the dots are laid on
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); if (GROUND) gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(fade.p); gl.uniform4f(fade.U.uPaper, paper[0], paper[1], paper[2], Math.min(1, (half ? (O.fade ?? .008) : .04) * dt * 60)); gl.bindVertexArray(null); quadDraw(fade);
    if (GROUND) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(draw.p); gl.uniform1f(draw.U.uPre, GROUND ? 1 : 0); gl.uniform1f(draw.U.uT, t); gl.uniform1f(draw.U.uAspect, aspect); gl.uniform1f(draw.U.uPx, Math.max(1, Math.max(W, H) / 3840 * 2.4)); gl.uniform1f(draw.U.uAlpha, O.alpha ?? .5);
    gl.uniform1i(draw.U.uN, n); gl.uniform4fv(draw.U.uSrc, srcF); gl.uniform3fv(draw.U.uCol, colF); gl.uniform3fv(draw.U.uTen, tenF);
    gl.bindVertexArray(vaos[cur]); gl.drawArrays(gl.POINTS, 0, N); gl.bindVertexArray(null);
    // 3. show
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(show.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(show.U.uTex, 0);
    gl.uniform3f(show.U.uPaper, paper[0], paper[1], paper[2]); gl.uniform1f(show.U.uLevel, level); gl.uniform1f(show.U.uFT, t); gl.uniform1f(show.U.uAspect, aspect); gl.uniform1f(show.U.uGround, GROUND ? 1 : 0); gl.uniform3fv(show.U.uTen, tenF); gl.uniform1f(show.U.uT, t % 100); quadDraw(show);
  }
  return {
    frame, get level() { return level; }, get size() { return [W, H, N]; },
    setSources(list) { src = (list || []).slice(0, MAX_SRC); },
    setLevel(k, now = false) { levelTo = Math.max(0, Math.min(1, k)); if (now) level = levelTo; },
    resize: build, setSize(w, h) { w = Math.round(w); h = Math.round(h); if (O.fixed && O.fixed[0] === w && O.fixed[1] === h) return; O.fixed = [w, h]; build(); },
    destroy() { removeEventListener('resize', onResize); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
export { TEN as QI_TEN, hsl2rgb as qiRGB };
