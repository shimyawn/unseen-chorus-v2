// 氣色 — the aura field (7 Dec 2026, second direction). Hayeon, 12:38–12:53: "희끄무레는 절대 안되고 · keep moving · 핀터레퍼 꼭 ·
// 우리 포스터 에스테틱이랑 같은 결 · 진하되 형광은 아닌 세련된" and, of the first try with threads: "aura라는 컨셉이랑은 모르겠는데?"
// Her saved board (Pinterest "CLOSER — aura screen & warm inner light") is orbs of light: a core of one colour, a ring of another,
// a soft edge — aura gradients, grids of blurred dots (HfG poster, Jerry-Lee Bosmans), ringed circles, people standing in coloured
// discs, and the poster itself. So the screen is filled, edge to edge, with aura orbs that breathe, drift, overlap and merge, in the
// five colours as 丹靑 paints them. Up close on a 4K panel every orb is made of very fine grain; from across the room it is light.
//
// The same calls as js/qi-field.js (which hands over to this file unless asked for style: 'threads'):
//   const F = createAuraField(canvas, { mode: 'world' | 'portrait', paper: [r,g,b], fixed: [w,h] });
//   F.setSources([{ x, y (0..1), r (share of the height), w (0..1), c: [h,s,l] }])   // people: the biggest, brightest orbs
//   F.setLevel(0..1) · F.frame(dt) · F.setChapter(n | null) · F.setSize(w, h) · F.destroy()
// Pictures (chapters, crossfading every ~45 s): 0 格 a grid of blurred aura dots · 1 雲 a drifting crowd of auras · 2 波 concentric
// ripples, aura-photograph rings · 3 五方 five directions round a yellow centre · 4 會 everyone's aura gathering (the people in the room).
const MAX_SRC = 24, N = 168;
// 甲乙丙丁戊己庚辛壬癸 — clean 丹靑 pigments (her reference 12:47: red, cobalt, deep green, earth yellow, ink, peony pink), deep, never neon
const TEN = [[150, 62, 30], [104, 48, 40], [356, 72, 46], [16, 80, 52], [44, 84, 54], [30, 62, 44], [212, 42, 42], [345, 58, 68], [222, 66, 36], [192, 62, 40]];
const mineral = ([h, s, l]) => [h, Math.min(64, s), Math.max(36, Math.min(54, l - 6))];
const hsl2rgb = ([h, s, l]) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; };

const COMMON = `
float hash(float n){ return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash(i.x + i.y * 57.0), b = hash(i.x + 1.0 + i.y * 57.0), c = hash(i.x + (i.y + 1.0) * 57.0), d = hash(i.x + 1.0 + (i.y + 1.0) * 57.0);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y) * 2.0 - 1.0; }
`;
// one orb per instance; everything about it is worked out here from its number, the picture and the time (nothing kept per orb)
const ORB_VS = `#version 300 es
precision highp float;
in vec2 aQ;
out vec2 vUv; out vec3 vA; out vec3 vB; out float vAl; out float vRing; out float vCore;
uniform float uT, uAspect, uFade, uPortrait, uCalm, uDis; uniform int uCh, uPass, uN; uniform vec3 uTen[10];
uniform vec4 uSrc[${MAX_SRC}]; uniform vec3 uCol[${MAX_SRC}]; uniform vec3 uCol2[${MAX_SRC}];
${COMMON}
vec3 ten(float f){ f = fract(f) * 10.0; int i = int(floor(f)); return uTen[i]; }
vec3 gen(float f){ f = fract(f) * 10.0; int i = int(floor(f)); return uTen[(i + 2) - (i + 2) / 10 * 10]; }   // the element it feeds (相生, two stems on): the ring
void main(){
  float i = float(gl_InstanceID), h1 = hash(i * 1.7 + 0.3), h2 = hash(i * 3.1 + 1.1), h3 = hash(i * 5.3 + 2.7), h4 = hash(i * 7.9 + 4.2), t = uT;
  vec2 c = vec2(0.5 * uAspect, 0.5); float r = 0.1, al = 0.9, ring = 0.55, core = 0.0; vec3 A, B;
  if (uPass == 2){   // the wash under every picture: big, deep, slow — the paper never shows through (Hayeon: "희끄무레는 절대 안되고")
    float nx = uCalm > 0.5 ? 4.0 : 6.0, ny = uCalm > 0.5 ? 3.0 : 4.0;   // calm (the world, Hayeon 14:19): a few huge soft fields, like her orb-with-grain crop
    float gx = mod(i, nx), gy = floor(i / nx); if (gy > ny - 1.0){ gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
    c = vec2((gx + 0.5) / nx * uAspect, (gy + 0.5) / ny) + vec2(vnoise(vec2(i, t * 0.03)), vnoise(vec2(i + 9.0, t * 0.03))) * (uCalm > 0.5 ? 0.2 : 0.12);
    r = uCalm > 0.5 ? 0.62 + 0.18 * h1 : 0.42 + 0.12 * h1; A = ten(h2 * 0.6 + gx * 0.08 + t * 0.004); B = ten(h2 * 0.6 + gx * 0.08 + 0.1 + t * 0.004); B = mix(B, A, 0.4); al = 1.0; ring = 0.7; core = 0.0;
  } else if (uPass == 1){   // people
    if (gl_InstanceID >= uN){ gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
    vec4 S = uSrc[gl_InstanceID]; c = vec2(S.x, S.y); r = S.z * (1.0 + 0.06 * sin(t * 1.3 + i)); A = uCol[gl_InstanceID]; B = uCol2[gl_InstanceID]; al = S.w; ring = 0.5; core = 1.0;
  } else if (uCh == 0){   // 格 a grid of blurred aura dots, a wave of colour running through it
    float cols = uPortrait > 0.5 ? 8.0 : 14.0, rows = floor(cols / uAspect + 0.5), k = i;
    if (k >= cols * rows){ gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
    float gx = mod(k, cols), gy = floor(k / cols), cell = uAspect / cols;
    c = vec2((gx + 0.5) * cell, (gy + 0.5) / rows); float w = sin(gx * 0.55 + gy * 0.8 - t * 0.6) * 0.5 + 0.5;
    r = cell * (0.62 + 0.3 * w + 0.08 * sin(t * 1.7 + h1 * 6.3)); A = ten(gx * 0.045 + gy * 0.07 + t * 0.012 + h1 * 0.12); B = gen(gx * 0.045 + gy * 0.07 + t * 0.012 + h2 * 0.2); ring = 0.45 + 0.25 * w; core = step(0.8, h3);
  } else if (uCh == 1){   // 雲 a drifting crowd of auras, as on the poster, but filling the frame
    vec2 b = vec2(h1 * (uAspect + 0.4) - 0.2, h2 * 1.4 - 0.2); c = b + vec2(vnoise(b * 2.0 + t * 0.05), vnoise(b * 2.0 + 7.0 + t * 0.05)) * 0.18 + vec2(t * 0.006 * (h3 - 0.3), 0.0);
    c.x = mod(c.x + 0.2, uAspect + 0.4) - 0.2;
    r = 0.08 + 0.2 * h3 + 0.02 * sin(t * 0.9 + h4 * 6.3); A = ten(h4 + c.x * 0.05); B = gen(h4 + 0.1 + c.y * 0.1); ring = 0.4 + 0.3 * h1; core = step(0.7, h2);
  } else if (uCh == 2){   // 波 ripples: a few centres, rings of colour spreading out of each like an aura photograph
    float ctr = floor(i / 24.0), k = mod(i, 24.0); if (ctr > 5.0){ gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
    vec2 cc = vec2(hash(ctr * 9.1) * uAspect, hash(ctr * 4.7 + 1.0)); cc += vec2(sin(t * 0.07 + ctr), cos(t * 0.06 + ctr * 2.0)) * 0.08;
    float ph = fract(k / 24.0 + t * 0.03); c = cc; r = 0.02 + ph * 0.62; al = 0.9 * smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.75, 1.0, ph));
    A = ten(ctr * 0.23 + mod(k, 3.0) * 0.2); B = A; ring = 2.0; core = 0.0;   // three colours a centre, not a rainbow: calmer, more refined   // ring > 1: an annulus, drawn as a thin band of light
  } else if (uCh == 3){   // 五方 the five directions: centre 黃, east 靑, south 赤, west 白 (slate, peony), north 黑 (cobalt ink)
    float ang = h1 * 6.2831853 + t * 0.02 * (h3 - 0.5), d = sqrt(h2) * 1.05; c = vec2(0.5 * uAspect, 0.5) + vec2(cos(ang) * uAspect * 0.6, sin(ang) * 0.6) * d;
    c += vec2(vnoise(c * 3.0 + t * 0.06), vnoise(c * 3.0 + 9.0 + t * 0.06)) * 0.04; r = 0.06 + 0.16 * h4 * (0.6 + d);
    float a = fract(atan(c.y - 0.5, c.x - 0.5 * uAspect) / 6.2831853);
    int q = d < 0.17 ? 4 : (a < 0.125 || a >= 0.875) ? 0 : a < 0.375 ? 2 : a < 0.625 ? 6 : 8;   // stems: 甲 east · 丙 south · 庚 west · 壬 north · 戊 centre
    A = uTen[q + (h3 < 0.5 ? 0 : 1)]; B = uTen[(q + (h3 < 0.5 ? 1 : 0))]; B = mix(B, uTen[(q + 2) - (q + 2) / 10 * 10], 0.5); ring = 0.5; core = step(0.85, h2);
  } else {   // 會 gathering: auras circling the people in the room (or five meeting points when the room is empty)
    int n = max(uN, 0); vec2 hub; vec3 hc;
    if (n > 0){ int s = int(floor(h1 * float(n))); vec4 S = uSrc[s]; hub = S.xy; hc = uCol[s]; } else { float m = floor(h1 * 5.0); hub = vec2((0.15 + 0.7 * hash(m * 3.3)) * uAspect, 0.2 + 0.6 * hash(m * 7.7)); hc = ten(m * 0.2); }
    float ang = h2 * 6.2831853 + t * (0.05 + 0.1 * h3) * (h4 < 0.5 ? 1.0 : -1.0), d = 0.06 + 0.45 * h3; c = hub + vec2(cos(ang), sin(ang) * 0.7) * d;
    if (h4 > 0.55){ vec2 b = vec2(h2 * uAspect, h3); c = b + vec2(vnoise(b * 2.0 + t * 0.04), vnoise(b * 2.0 + 5.0 + t * 0.04)) * 0.1; }
    r = 0.05 + 0.14 * (1.0 - h3) * (0.5 + h4); A = mix(hc, ten(h4), 0.35 + 0.4 * h3); B = gen(h4 + h2 * 0.2); ring = 0.5; core = step(0.8, h2);
  }
  // (7 Dec 20:04, Hayeon: "흰색에서 컬러 될 때처럼 … 파티클들이 하나하나 서서히") nothing fades as a whole: each orb has its own moment, so a picture
  // arrives and leaves orb by orb — between chapters (uFade) and when the screen comes or goes (uDis)
  float thF = hash(i * 7.31 + float(uCh) * 3.3 + float(uPass) * 1.7) * 0.8, thD = uPass == 2 ? hash(i * 3.97) * 0.32 : 0.1 + hash(i * 3.97 + float(uPass) * 5.1) * 0.7;   /* (Hayeon, 8 Dec 10:22) the wide coloured ground comes first and leaves last, orb by orb over the camera: it never passes through white */
  float fadeK = uFade >= 1.0 ? 1.0 : smoothstep(thF, thF + 0.2, uFade), disK = uDis >= 1.0 ? 1.0 : smoothstep(thD, thD + 0.2, uDis);
  vA = A; vB = B; vAl = al * fadeK * disK; vRing = ring; vCore = core; vUv = aQ;
  vec2 p = c + aQ * r; gl_Position = vec4(p.x / uAspect * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0); }`;
const ORB_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vA; in vec3 vB; in float vAl; in float vRing; in float vCore; out vec4 o;
void main(){ float d = length(vUv); if (d > 1.0) discard;
  if (vRing > 1.5){ float a = vAl * exp(-pow((d - 0.86) / 0.07, 2.0)); o = vec4(vA * a, a); return; }   // a ripple ring
  // aura profile: core colour → a ring of the second colour → a soft edge; a small light in the middle of some (the poster's glowing hearts)
  vec3 c = mix(vA, vB, smoothstep(vRing - 0.32, vRing + 0.12, d));
  c = mix(c, mix(vA, vec3(1.0, 0.97, 0.9), 0.55), vCore * (1.0 - smoothstep(0.0, 0.16, d)));
  float a = vAl * (1.0 - smoothstep(0.55, 1.0, d)) * (0.75 + 0.25 * (1.0 - d));
  o = vec4(c * a, a); }`;   // premultiplied
const QUAD_VS = `#version 300 es
in vec2 aQ; out vec2 vUv; void main(){ vUv = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
const PAPER_FS = `#version 300 es
precision highp float; uniform vec4 uPaper; out vec4 o; void main(){ o = uPaper; }`;
// at the panel's own pixels: the light, sampled smoothly, broken into very fine grain — a 4K screen shows it is made of dots
const SHOW_FS = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec3 uPaper; uniform float uLevel, uT, uGrain, uGrainK; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float hg(vec2 p){ uvec2 q = uvec2(ivec2(mod(p, 65536.0))); q = q * uvec2(1664525u, 1013904223u) + uvec2(1013904223u, 1664525u); q.x += q.y * 1664525u; q.y += q.x * 1013904223u; q ^= q >> 16u; q.x += q.y * 1664525u; q.y += q.x * 1013904223u; q ^= q >> 16u; return float(q.x ^ q.y) * (1.0 / 4294967295.0); }   /* (8 Dec 14:07, Hayeon: diagonal lines on the TV) an integer hash: fract(sin(…)) at pixel-sized inputs drew diagonal stripes on the Mac's GPU */
void main(){ vec3 c = texture(uTex, vUv).rgb;
  vec2 g = floor(gl_FragCoord.xy / uGrain); float n = hg(g + vec2(floor(uT * 12.0) * 37.0, floor(uT * 12.0) * 91.0)) - 0.5;   // fine grain, alive
  float lum = dot(c, vec3(0.299, 0.587, 0.114)); c = clamp(mix(vec3(lum), c, 1.06), 0.0, 1.0);
  c += n * uGrainK * (0.6 + 0.4 * (1.0 - lum)); c = mix(uPaper, c, uLevel);
  o = vec4(c, 1.0); }`;

function prog(gl, vs, fs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aQ'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++){ const u = gl.getActiveUniform(p, i); U[u.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, u.name); }
  return { p, U };
}

export function createAuraField(canvas, opt = {}) {
  const O = { paper: [246, 244, 239], mode: 'world', ...opt }; O.maxW ??= O.mode === 'portrait' ? 2160 : 3840; O.maxH ??= O.mode === 'portrait' ? 3840 : 2160;
  let gl; try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
  if (!gl) return null;
  let orb, paperP, show; try { orb = prog(gl, ORB_VS, ORB_FS); paperP = prog(gl, QUAD_VS, PAPER_FS); show = prog(gl, QUAD_VS, SHOW_FS); } catch (e) { console.warn('[aura-field] off:', e.message); return null; }
  const paper = O.paper.map(v => v / 255);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const CH = O.chapters || [0, 1, 2, 3, 4], SEC = O.chapterSec ?? 45, XF = O.chapterFade ?? 8;
  let chI = Math.floor(Math.random() * CH.length), chT = XF, pinned = null, dis = 1;
  let W = 0, H = 0, LW = 0, LH = 0, tex = null, fb = null, t = Math.random() * 100, level = 1, levelTo = 1, src = [], aspect = 1;
  const srcF = new Float32Array(MAX_SRC * 4), colF = new Float32Array(MAX_SRC * 3), col2F = new Float32Array(MAX_SRC * 3), tenF = new Float32Array(TEN.flatMap(hsl2rgb));
  function build() {
    if (O.fixed) [W, H] = O.fixed;
    else { const dpr = Math.min(window.devicePixelRatio || 1, 3), cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight, s = Math.min(dpr, O.maxW / cw, O.maxH / ch); W = Math.max(64, Math.round(cw * s)); H = Math.max(64, Math.round(ch * s)); }
    canvas.width = W; canvas.height = H; aspect = W / H;
    LW = Math.max(64, Math.round(W / 2)); LH = Math.max(64, Math.round(H / 2));   // the light itself is soft: half the pixels, upscaled smoothly
    if (tex) gl.deleteTexture(tex); if (fb) gl.deleteFramebuffer(fb);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LW, LH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  build();
  const onResize = () => { if (!O.fixed) build(); }; addEventListener('resize', onResize);
  const quadDraw = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function orbs(ch, fade, pass) {
    gl.uniform1i(orb.U.uCh, ch); gl.uniform1i(orb.U.uPass, pass); gl.uniform1f(orb.U.uFade, fade);
    gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pass === 1 ? Math.max(1, Math.min(MAX_SRC, src.length)) : pass === 2 ? 24 : N); }
  function frame(dt) {
    dt = Math.min(.05, Math.max(0, dt || 1 / 60)); t += dt; chT += dt; level += (levelTo - level) * Math.min(1, dt * 1.5);
    if (pinned === null && chT > SEC){ chT = 0; chI = (chI + 1) % CH.length; }
    const chA = pinned ?? CH[(chI + CH.length - 1) % CH.length], chB = pinned ?? CH[chI], m = pinned !== null ? 1 : Math.min(1, chT / XF), mix = m * m * (3 - 2 * m);
    const n = Math.min(MAX_SRC, src.length);
    for (let i = 0; i < n; i++){ const s = src[i], c = mineral(s.c), c2 = [(c[0] + 40) % 360, Math.max(30, c[1] - 10), Math.min(62, c[2] + 8)];   // the ring: a neighbouring hue
      srcF.set([s.x * aspect, s.y, Math.max(.05, (s.r || .06) * 2.4), s.w ?? 1], i * 4); colF.set(hsl2rgb(c), i * 3); col2F.set(hsl2rgb(c2), i * 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, LW, LH); gl.disable(gl.BLEND);
    gl.useProgram(paperP.p); gl.uniform4f(paperP.U.uPaper, paper[0], paper[1], paper[2], 1); quadDraw();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(orb.p); gl.uniform1f(orb.U.uT, t); gl.uniform1f(orb.U.uAspect, aspect); gl.uniform1f(orb.U.uPortrait, O.mode === 'portrait' ? 1 : 0);
    gl.uniform3fv(orb.U.uTen, tenF); gl.uniform1i(orb.U.uN, n); gl.uniform4fv(orb.U.uSrc, srcF); gl.uniform3fv(orb.U.uCol, colF); gl.uniform3fv(orb.U.uCol2, col2F);
    gl.uniform1f(orb.U.uCalm, O.calm ? 1 : 0); gl.uniform1f(orb.U.uDis, dis); gl.uniform1i(orb.U.uCh, 0); orbs(0, 1, 2);
    if (!O.calm){ if (chA !== chB && mix < 1) orbs(chA, 1 - mix, 0);   // the old picture leaves orb by orb while the new one arrives orb by orb: no pop at the end
      orbs(chB, chA !== chB ? mix : 1, 0); }   // calm: no chapter patterns — only the wide fields and the people's own auras
    if (n) orbs(0, 1, 1);   // the people's own auras, on top
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(show.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(show.U.uTex, 0);
    gl.uniform3f(show.U.uPaper, paper[0], paper[1], paper[2]); gl.uniform1f(show.U.uLevel, level); gl.uniform1f(show.U.uT, t); gl.uniform1f(show.U.uGrain, Math.max(1, Math.round(Math.max(W, H) / 1920)) * (O.calm ? 2 : 1)); gl.uniform1f(show.U.uGrainK, O.calm ? 0.13 : 0.07); quadDraw();
    gl.bindVertexArray(null);
  }
  return {
    frame, get level() { return level; }, get size() { return [W, H, N]; },
    get chapter() { return pinned ?? CH[chI]; }, setChapter(c) { pinned = c === null || c === undefined ? null : +c; },
    setSources(list) { src = (list || []).slice(0, MAX_SRC); },
    setDissolve(k) { dis = Math.max(0, Math.min(1, k)); },
    setLevel(k, now = false) { levelTo = Math.max(0, Math.min(1, k)); if (now) level = levelTo; },
    resize: build, setSize(w, h) { w = Math.round(w); h = Math.round(h); if (O.fixed && O.fixed[0] === w && O.fixed[1] === h) return; O.fixed = [w, h]; build(); },
    destroy() { removeEventListener('resize', onResize); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
export { TEN as AURA_TEN };
