// Unseen Chorus v2 — Step 1 aura renderer (PLAN §4, "TouchDesigner feel"):
// ① GPU particles on a curl-noise flow field, born on each person's mask edge
// ② feedback trails (last frame, slightly zoomed / rotated, fading)
// ③ additive blending + bloom, plus a soft rim of light just outside the body.
// Raw WebGL2. The canvas sits over the camera with CSS mix-blend-mode: screen.
// Each spirit only changes parameters (elements.js STEMS[].motion + aura colours).
import { STEM, ELEMENTS, ELEMENT_ORDER } from './elements.js';

export const AURA_CONFIG = {
  stateW: 128, stateH: 128,  // particle count = stateW × stateH (16k)
  emitW: 512,                // edge points kept per person per frame
  maxDpr: 1.5,               // render resolution cap
  decay: 0.86,               // trail persistence per frame at 60 fps
  gain: 0.35,                // particle brightness
  bloom: 0.6, bloomThreshold: 0.2,
  bodyClear: 0.75,           // how much the aura is held off the body itself (the person stays the subject)
  feedbackRot: 0.4,          // scales each spirit's feedback rotation
  rim: 0.6, rimRadius: 14,   // px at 1080p
  respawn: 3,                // dead particles come back ~this many times per second
  idleShare: 0.12,           // spawn weight of the drifting five-colour particles while people are here
  idleAlpha: 0.32, idleSize: 4,
  noiseScale: 220,           // px at 1080p per noise cell
  fadeOut: 3,                // particles of someone who left age this much faster
  slotHold: 1.5,             // s before a freed slot is reused (lets its particles fade)
};
export const SHAPES = ['branch', 'petal', 'ray', 'ember', 'ridge', 'seed', 'shard', 'crystal', 'ribbon', 'drop'];

// ───────────────────────── shaders ─────────────────────────
const FULLSCREEN_VS = `#version 300 es
out vec2 vUv;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const NOISE = `
vec3 mod289(vec3 x){ return x - floor(x * (1. / 289.)) * 289.; }
vec4 mod289(vec4 x){ return x - floor(x * (1. / 289.)) * 289.; }
vec4 permute(vec4 x){ return mod289(((x * 34.) + 1.) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1. / 6., 1. / 3.); const vec4 D = vec4(0., .5, 1., 2.);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1. - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
  float n_ = .142857142857; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49. * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7. * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1. - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2. + 1.; vec4 s1 = floor(b1) * 2. + 1.; vec4 sh = -step(h, vec4(0.));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.); m = m * m;
  return 42. * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
// divergence-free 2D flow: curl of a noise potential
vec2 curl(vec2 p, float t){
  const float e = .08;
  float a = snoise(vec3(p.x, p.y + e, t)) - snoise(vec3(p.x, p.y - e, t));
  float b = snoise(vec3(p.x + e, p.y, t)) - snoise(vec3(p.x - e, p.y, t));
  return vec2(a, -b) / (2. * e) * .35;
}
float h1(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }`;

// particle state: pos (xy, CSS px, y down) + vel (zw); meta: life, maxLife, owner, seed
// owner 0–3 = person slot, −1…−5 = idle drifter of element 0–4
const UPDATE_FS = `#version 300 es
precision highp float;
uniform sampler2D uPos, uMeta, uEmit;
uniform vec4 uCount, uWeight, uPresent, uSpeed, uTurb, uLife, uSwirl, uRadial, uGrav, uBoost, uGather, uBurst;
uniform vec2 uDir[4], uCenter[4];
uniform float uIdleW, uTime, uHashT, uDt, uScale, uNoise, uFade, uRespawn;   // uHashT = time mod 100 s (float32-safe hashing)
uniform vec2 uRes;
layout(location = 0) out vec4 oPos;
layout(location = 1) out vec4 oMeta;
${NOISE}
void main(){
  ivec2 ij = ivec2(gl_FragCoord.xy);
  vec4 P = texelFetch(uPos, ij, 0), M = texelFetch(uMeta, ij, 0);
  vec2 pos = P.xy, vel = P.zw; float life = M.x, maxL = M.y, own = M.z, seed = M.w;
  float r0 = h1(vec2(seed, uHashT * 1.37)), r1 = h1(vec2(seed * 1.7 + 3.1, uHashT)), r2 = h1(vec2(uHashT * .71, seed + 9.2));
  float r3 = h1(vec2(seed + uHashT, 2.3)), r4 = h1(vec2(seed * 3.3, uHashT * .3 + 5.));
  if (life <= 0.){
    float bmax = max(max(uBurst.x, uBurst.y), max(uBurst.z, uBurst.w));
    if (r0 < uDt * uRespawn * (1. + bmax * 25.)){
      float tot = uWeight.x + uWeight.y + uWeight.z + uWeight.w + uIdleW, pick = r1 * tot, acc = 0.; int k = -1;
      for (int s = 0; s < 4; s++){ acc += uWeight[s]; if (k < 0 && pick < acc) k = s; }
      if (k >= 0 && uCount[k] >= 1.){
        vec4 e = texelFetch(uEmit, ivec2(int(r2 * uCount[k]), k), 0);
        pos = e.xy + e.zw * r3 * 4. * uScale;
        vel = e.zw * uSpeed[k] * uScale * (.5 + uBurst[k] * 5.);   // reveal: the aura bursts out of the outline
        maxL = uLife[k] * (.55 + r3 * .7) * (1. + uBoost[k] * .4); life = maxL; own = float(k);
      } else if (k < 0 && uIdleW > 0.){
        pos = vec2(r2, r3) * uRes; vel = vec2(0.); maxL = 5. + r1 * 5.; life = maxL; own = -1. - floor(r4 * 4.999);
      }
    }
    oPos = vec4(pos, vel); oMeta = vec4(life, maxL, own, seed); return;
  }
  float dt = uDt;
  if (own >= 0.){
    int k = int(own + .5);
    if (uPresent[k] < .5) life -= dt * uFade;
    vec2 c = uCenter[k], rad = pos - c; float rl = max(length(rad), 1.); rad /= rl;
    vec2 tang = vec2(-rad.y, rad.x), d = uDir[k];
    if (pos.x < c.x) d.x = -d.x;   // sideways flows spread out on both sides of the body
    float sp = uSpeed[k] * uScale * (1. + uBoost[k] * .8);
    vec2 cu = curl(pos / (uNoise * uScale), uTime * .12 + float(k) * 7.);
    vec2 target = (mix(d, rad, uRadial[k]) + tang * uSwirl[k]) * sp + cu * uTurb[k] * sp * 1.4 + vec2(0., uGrav[k] * uScale);
    vel = mix(vel, target, 1. - exp(-dt * 2.2));
  } else {
    vec2 cu = curl(pos / (uNoise * 1.6 * uScale), uTime * .05 - own * 3.);
    vec2 target = cu * 16. * uScale + vec2(0., -3. * uScale);
    // reading: drifting particles gather into the person's outline
    float gs = uGather.x + uGather.y + uGather.z + uGather.w;
    if (gs > .001){
      float pick = fract(seed * .618) * gs, acc = 0.; int k = 0;
      for (int s = 0; s < 4; s++){ acc += uGather[s]; if (pick < acc){ k = s; break; } }
      vec2 to = uCenter[k] + vec2(0., 40. * uScale) - pos; float d = max(length(to), 1.);
      target = mix(target, to / d * 280. * uScale + vec2(-to.y, to.x) / d * 70. * uScale, uGather[k]);
      if (d < 50. * uScale) life = min(life, .25);
    }
    vel = mix(vel, target, 1. - exp(-dt * (gs > .001 ? 3. : 1.)));
  }
  pos += vel * dt; life -= dt;
  if (pos.x < -80. || pos.y < -80. || pos.x > uRes.x + 80. || pos.y > uRes.y + 80.) life = 0.;
  oPos = vec4(pos, vel); oMeta = vec4(life, maxL, own, seed);
}`;

const POINTS_VS = `#version 300 es
precision highp float;
uniform sampler2D uPos, uMeta;
uniform int uW;
uniform vec2 uRes;
uniform float uScale, uPx, uTime, uIdleA, uIdleSize, uGain;
uniform vec3 uColA[4], uColB[4], uIdleCol[5];
uniform vec4 uSize, uInt, uShape, uBoost, uTwinkle;
out vec3 vCol; out float vA; out float vAng; flat out int vShape;
void main(){
  ivec2 ij = ivec2(gl_VertexID % uW, gl_VertexID / uW);
  vec4 P = texelFetch(uPos, ij, 0), M = texelFetch(uMeta, ij, 0);
  if (M.x <= 0.){ gl_Position = vec4(2., 2., 0., 1.); gl_PointSize = 0.; vA = 0.; return; }
  float t = 1. - M.x / M.y;
  float fade = smoothstep(0., .12, t) * (1. - smoothstep(.55, 1., t));
  vec2 ndc = P.xy / uRes * 2. - 1.; ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0., 1.);
  vAng = atan(-P.w, P.z);   // y flipped into GL space
  if (M.z >= 0.){
    int k = int(M.z + .5);
    vCol = mix(uColA[k], uColB[k], t);
    vA = uGain * fade * uInt[k] * mix(1., .35 + .65 * step(.5, fract(uTime * 3. + M.w * 17.)) * (.5 + .5 * sin(uTime * 19. + M.w * 40.)), uTwinkle[k]);
    vShape = int(uShape[k] + .5);
    gl_PointSize = uSize[k] * uScale * uPx * (1. + uBoost[k] * .6) * (1. - .35 * t);
  } else {
    vCol = uIdleCol[int(-M.z - .5)]; vA = uGain * fade * uIdleA; vShape = 5; gl_PointSize = uIdleSize * uScale * uPx;
  }
}`;

const POINTS_FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vA; in float vAng; flat in int vShape;
out vec4 o;
float streak(vec2 q, float w, float len){ return exp(-pow(q.y * w, 2.)) * (1. - smoothstep(len, 1., abs(q.x))); }
void main(){
  vec2 p = gl_PointCoord * 2. - 1.; p.y = -p.y;
  float c = cos(vAng), s = sin(vAng);
  vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);   // q.x runs along the velocity
  float a;
  if (vShape == 0) a = streak(q, 9., .55);                                          // branch: thin line along the flow
  else if (vShape == 1){ float d = length(vec2(q.x * .85, q.y * 2.)); a = (1. - smoothstep(.5, .95, d)) * (.55 + .45 * smoothstep(-1., 1., q.x)); }  // petal
  else if (vShape == 2) a = streak(q, 12., .25) * 1.3;                              // ray
  else if (vShape == 3){ float d = dot(p, p); a = exp(-d * 9.) * 1.7; }             // ember
  else if (vShape == 4) a = streak(p, 10., .45);                                    // ridge: level dash
  else if (vShape == 5) a = exp(-dot(p, p) * 6.);                                   // seed / dust
  else if (vShape == 6){ float d = abs(q.x) * .7 + abs(q.y) * 1.7; a = (1. - smoothstep(.72, .8, d)) * .75; }   // shard
  else if (vShape == 7){ float d = min(abs(p.x) * 9. + abs(p.y), abs(p.y) * 9. + abs(p.x)); a = exp(-d * d * 2.5) + exp(-dot(p, p) * 16.); }  // crystal
  else if (vShape == 8) a = streak(q, 4.5, .35);                                    // ribbon
  else { float d = length(vec2(q.x * .75, q.y * (1.6 + q.x * .9))); a = 1. - smoothstep(.38, .62, d); }  // drop
  a *= vA;
  if (a < .003) discard;
  o = vec4(vCol * a, a);
}`;

const FEEDBACK_FS = `#version 300 es
precision highp float;
uniform sampler2D uPrev; uniform vec2 uC, uRes; uniform float uZoom, uRot, uDecay;
in vec2 vUv; out vec4 o;
void main(){
  vec2 p = vUv * uRes - uC; p /= uZoom;
  float c = cos(-uRot), s = sin(-uRot); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  o = texture(uPrev, (p + uC) / uRes) * uDecay;
}`;

const BRIGHT_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform float uThr;
in vec2 vUv; out vec4 o;
void main(){ vec3 c = texture(uSrc, vUv).rgb; o = vec4(max(c - uThr, 0.), 1.); }`;

const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uStep;
in vec2 vUv; out vec4 o;
void main(){
  vec3 c = texture(uSrc, vUv).rgb * .227;
  c += (texture(uSrc, vUv + uStep * 1.385).rgb + texture(uSrc, vUv - uStep * 1.385).rgb) * .316;
  c += (texture(uSrc, vUv + uStep * 3.231).rgb + texture(uSrc, vUv - uStep * 3.231).rgb) * .070;
  o = vec4(c, 1.);
}`;

const COMPOSITE_FS = `#version 300 es
precision highp float;
uniform sampler2D uTrail, uBloom, uMask;
uniform vec4 uFrame;           // frame on screen: ox, oy, width, height (CSS px)
uniform vec2 uCss;             // screen size (CSS px)
uniform vec3 uRimCol[4]; uniform vec4 uInt;
uniform float uBloomK, uRim, uRimR, uClear;
in vec2 vUv; out vec4 o;
void main(){
  vec3 col = texture(uTrail, vUv).rgb + texture(uBloom, vUv).rgb * uBloomK;
  vec2 css = vec2(vUv.x, 1. - vUv.y) * uCss;
  vec2 m = (css - uFrame.xy) / uFrame.zw;
  if (m.x > 0. && m.y > 0. && m.x < 1. && m.y < 1.){
    vec4 here = texture(uMask, m), ring = vec4(0.);
    vec2 r = uRimR / uFrame.zw;
    for (int i = 0; i < 12; i++){
      float a = float(i) * .5236;
      ring += texture(uMask, m + vec2(cos(a), sin(a)) * r) + texture(uMask, m + vec2(cos(a + .26), sin(a + .26)) * r * 2.) * .6;
    }
    vec4 outer = clamp(ring / 19.2 - here, 0., 1.) * uInt;
    col *= 1. - uClear * clamp(dot(here, uInt), 0., 1.);
    col += (uRimCol[0] * outer.x + uRimCol[1] * outer.y + uRimCol[2] * outer.z + uRimCol[3] * outer.w) * uRim;
  }
  col = 1. - exp(-col * 1.15);
  o = vec4(col, max(col.r, max(col.g, col.b)));
}`;

// ───────────────────────── helpers ─────────────────────────
function hslRgb({ h, s, l }){
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Edge points of each person's mask → emitter list in screen px with outward normals,
 * filtered by where the spirit's aura is born (motion.origin).
 * labels: vision.js label map (value = index in people + 1).
 */
export function buildEmitters(labels, people, view, fw, fh, max = AURA_CONFIG.emitW){
  const { w, h, data } = labels, kx = w / fw, ky = h / fh, out = [];
  const toScreenX = x => view.ox + (x + .5) / w * fw * view.S, toScreenY = y => view.oy + (y + .5) / h * fh * view.S;
  for (let s = 0; s < people.length; s++){
    const p = people[s], id = s + 1, list = [];
    if (!p.present || !p.geo || !p.stem){ out.push(list); continue; }
    const g = p.geo, cx = g.cx * kx, cy = g.cy * ky, bw = g.bw * kx, origin = STEM[p.stem].motion.origin;
    let ymin = 1e9, ymax = -1e9;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++){
      const i = y * w + x; if (data[i] !== id) continue;
      let nx = 0, ny = 0, edge = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++){ if (data[i + dy * w + dx] !== id){ nx += dx; ny += dy; edge = true; } }
      const inner = !edge && origin === 'hands' && Math.hypot(x - cx, y - (cy + .45 * bw)) < .28 * bw;
      if (!edge && !inner) continue;
      const nl = Math.hypot(nx, ny) || 1;
      list.push([x, y, inner ? 0 : nx / nl, inner ? -1 : ny / nl]); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
    }
    let keep = list;
    const wrists = ['lwr', 'rwr'].map(n => p.kp[n] && p.kp[n].v > .5 ? [p.kp[n].x * w, p.kp[n].y * h] : null).filter(Boolean);
    if (origin === 'shoulders') keep = list.filter(([, y]) => y > cy - .35 * bw && y < cy + .6 * bw);
    else if (origin === 'behind') keep = list.filter(([, y]) => y < cy + .9 * bw).map(([x, y]) => { const dx = x - cx, dy = y - (cy - .3 * bw), l = Math.hypot(dx, dy) || 1; return [x, y, dx / l, dy / l]; });
    else if (origin === 'hands') keep = list.filter(([x, y, nx, ny]) => (nx === 0 && ny === -1) || wrists.some(([wx, wy]) => Math.hypot(x - wx, y - wy) < .35 * bw));
    else if (origin === 'below') keep = list.filter(([, y]) => y > Math.min(cy + .9 * bw, ymin + (ymax - ymin) * .7));
    else if (origin === 'feet') keep = list.filter(([, y]) => y > ymin + (ymax - ymin) * .85).map(([x, y]) => [x, y, x < cx ? -1 : 1, 0]);
    if (keep.length < 12) keep = list;
    // random subsample to the emitter budget
    if (keep.length > max){ for (let i = 0; i < max; i++){ const j = i + Math.floor(Math.random() * (keep.length - i)); [keep[i], keep[j]] = [keep[j], keep[i]]; } keep.length = max; }
    out.push(keep.map(([x, y, nx, ny]) => [toScreenX(x), toScreenY(y), nx, ny]));
  }
  return out;
}

// ───────────────────────── AuraGL ─────────────────────────
export class AuraGL {
  constructor(canvas, config = {}){
    this.C = { ...AURA_CONFIG, ...config };
    this.cv = canvas; this.ok = false; this.error = null;
    this.slotOf = new Map(); this.slotFree = [0, 0, 0, 0]; this.slotId = [null, null, null, null];
    this.t = 0;
    try { this._init(); this.ok = true; } catch (e){ this.error = String(e.message || e); console.warn('aura-gl', e); }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; this.error = 'context lost'; if (this.onLost) this.onLost(); });
  }

  _init(){
    const gl = this.gl = this.cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) throw new Error('WebGL2 not available');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('EXT_color_buffer_float not available');
    gl.getExtension('OES_texture_float_linear');
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]){
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++){ const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    };
    this.P = {
      update: prog(FULLSCREEN_VS, UPDATE_FS), points: prog(POINTS_VS, POINTS_FS), feedback: prog(FULLSCREEN_VS, FEEDBACK_FS),
      bright: prog(FULLSCREEN_VS, BRIGHT_FS), blur: prog(FULLSCREEN_VS, BLUR_FS), composite: prog(FULLSCREEN_VS, COMPOSITE_FS),
    };
    this.vao = gl.createVertexArray();
    const { stateW: SW, stateH: SH } = this.C;
    const pos = new Float32Array(SW * SH * 4), meta = new Float32Array(SW * SH * 4);
    for (let i = 0; i < SW * SH; i++){ meta[i * 4] = -1; meta[i * 4 + 1] = 1; meta[i * 4 + 2] = -1; meta[i * 4 + 3] = Math.random() * 1000; }
    this.state = [0, 1].map(() => {
      const tp = this._tex(SW, SH, gl.RGBA32F, gl.RGBA, gl.FLOAT, pos, gl.NEAREST), tm = this._tex(SW, SH, gl.RGBA32F, gl.RGBA, gl.FLOAT, meta, gl.NEAREST);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tp, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tm, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('particle framebuffer incomplete');
      return { pos: tp, meta: tm, fb };
    });
    this.cur = 0;
    this.emitData = new Float32Array(this.C.emitW * 4 * 4);
    this.emitTex = this._tex(this.C.emitW, 4, gl.RGBA32F, gl.RGBA, gl.FLOAT, this.emitData, gl.NEAREST);
    this.maskTex = this._tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4), gl.LINEAR);
    this.maskW = 1; this.maskH = 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  _tex(w, h, ifmt, fmt, type, data, filter){
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  _target(w, h){
    const gl = this.gl, tex = this._tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR), fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }

  resize(W, H, dpr){
    if (!this.ok) return;
    const px = Math.min(dpr, this.C.maxDpr), rw = Math.round(W * px), rh = Math.round(H * px);
    this.W = W; this.H = H; this.px = px;
    if (this.cv.width === rw && this.cv.height === rh && this.trail) return;
    this.cv.width = rw; this.cv.height = rh;
    const gl = this.gl;
    for (const t of [...(this.trail || []), ...(this.bloomT || [])]){ gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    this.trail = [this._target(rw, rh), this._target(rw, rh)];
    const bw = Math.max(1, rw >> 2), bh = Math.max(1, rh >> 2);
    this.bloomT = [this._target(bw, bh), this._target(bw, bh)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** stable slot 0–3 per person id, so particles don't change owner when someone leaves */
  _slots(people, now){
    const seen = new Set(people.map(p => p.id));
    for (const [id, s] of this.slotOf) if (!seen.has(id)){ this.slotOf.delete(id); this.slotId[s] = null; this.slotFree[s] = now + this.C.slotHold * 1000; }
    for (const p of people){
      if (this.slotOf.has(p.id)) continue;
      let s = this.slotId.findIndex((v, i) => v === null && this.slotFree[i] <= now);
      if (s < 0) s = this.slotId.findIndex(v => v === null);
      if (s < 0) continue;
      this.slotOf.set(p.id, s); this.slotId[s] = p.id;
    }
    return people.map(p => this.slotOf.has(p.id) ? this.slotOf.get(p.id) : -1);
  }

  /**
   * people: vision.people, each with extra { stem, intensity 0–1, boost 0–1, gather 0–1, burst 0–1 } set by aura.html.
   * labels: vision.labels · view: { S, ox, oy } frame→screen · fw, fh: frame size.
   */
  frame({ now, dt, people, labels, view, fw, fh }){
    if (!this.ok || !this.trail) return;
    const gl = this.gl, C = this.C, scale = this.H / 1080;
    dt = Math.min(dt, 1 / 20); this.t += dt;
    const slots = this._slots(people, now);

    // slot uniforms
    const U = { count: [0, 0, 0, 0], weight: [0, 0, 0, 0], present: [0, 0, 0, 0], speed: [0, 0, 0, 0], turb: [0, 0, 0, 0], life: [1, 1, 1, 1],
      swirl: [0, 0, 0, 0], radial: [0, 0, 0, 0], gather: [0, 0, 0, 0], burst: [0, 0, 0, 0], grav: [0, 0, 0, 0], boost: [0, 0, 0, 0], size: [0, 0, 0, 0], int: [0, 0, 0, 0], shape: [0, 0, 0, 0], twinkle: [0, 0, 0, 0],
      dir: new Float32Array(8), center: new Float32Array(8), colA: new Float32Array(12), colB: new Float32Array(12) };
    let fbZoom = 0, fbRot = 0, fbW = 0, fbC = [0, 0];
    const emit = buildEmitters(labels, people, view, fw, fh, C.emitW);
    this.emitData.fill(0);
    people.forEach((p, i) => {
      const s = slots[i]; if (s < 0 || !p.geo) return;
      const cx = view.ox + p.geo.cx * view.S, cy = view.oy + p.geo.cy * view.S;
      U.center.set([cx, cy], s * 2);
      U.gather[s] = p.present ? p.gather || 0 : 0; U.burst[s] = p.burst || 0;
      if (!p.stem) return;
      const st = STEM[p.stem], m = st.motion, list = emit[i] || [];
      U.count[s] = list.length;
      list.forEach(([x, y, nx, ny], j) => { const o = (s * C.emitW + j) * 4; this.emitData[o] = x; this.emitData[o + 1] = y; this.emitData[o + 2] = nx; this.emitData[o + 3] = ny; });
      U.present[s] = p.present && p.intensity > .05 ? 1 : 0;
      U.weight[s] = U.present[s] ? p.intensity * m.spread : 0;
      U.speed[s] = m.speed; U.turb[s] = m.turb; U.life[s] = m.life; U.swirl[s] = m.swirl; U.radial[s] = m.radial; U.grav[s] = m.grav;
      U.boost[s] = p.boost || 0; U.size[s] = m.size; U.int[s] = p.intensity; U.shape[s] = SHAPES.indexOf(m.shape); U.twinkle[s] = m.twinkle;
      U.dir.set(m.dir, s * 2);
      U.colA.set(hslRgb(st.aura[0]), s * 3); U.colB.set(hslRgb(st.aura[1]), s * 3);
      const wgt = p.intensity; fbZoom += (m.feedback.zoom - 1) * wgt; fbRot += m.feedback.rot * wgt; fbW += wgt; fbC[0] += cx * wgt; fbC[1] += cy * wgt;
    });
    // slots of people who already left keep their colour while their particles fade
    for (let s = 0; s < 4; s++) if (this.slotId[s] === null && this.last && this.last.colA){ U.colA.set(this.last.colA.subarray(s * 3, s * 3 + 3), s * 3); U.colB.set(this.last.colB.subarray(s * 3, s * 3 + 3), s * 3); U.size[s] = this.last.size[s]; U.shape[s] = this.last.shape[s]; U.int[s] = this.last.int[s]; U.dir.set(this.last.dir.subarray(s * 2, s * 2 + 2), s * 2); U.center.set(this.last.center.subarray(s * 2, s * 2 + 2), s * 2); U.speed[s] = this.last.speed[s]; U.life[s] = this.last.life[s]; }
    this.last = U;
    const anyone = U.weight.some(v => v > 0), sumW = U.weight.reduce((a, b) => a + b, 0);
    const idleW = anyone ? sumW * C.idleShare : 1;

    gl.bindTexture(gl.TEXTURE_2D, this.emitTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C.emitW, 4, gl.RGBA, gl.FLOAT, this.emitData);
    this._uploadMask(labels, people, slots);
    gl.bindVertexArray(this.vao);
    gl.disable(gl.DEPTH_TEST);

    // ① particles: update
    const src = this.state[this.cur], dst = this.state[1 - this.cur];
    let P = this.P.update; gl.useProgram(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, C.stateW, C.stateH); gl.disable(gl.BLEND);
    this._bind(P, 'uPos', src.pos, 0); this._bind(P, 'uMeta', src.meta, 1); this._bind(P, 'uEmit', this.emitTex, 2);
    const v4 = (n, a) => gl.uniform4fv(P.u[n], a);
    v4('uCount', U.count); v4('uWeight', U.weight); v4('uPresent', U.present); v4('uSpeed', U.speed); v4('uTurb', U.turb); v4('uLife', U.life);
    v4('uSwirl', U.swirl); v4('uRadial', U.radial); v4('uGrav', U.grav); v4('uBoost', U.boost); v4('uGather', U.gather); v4('uBurst', U.burst);
    gl.uniform2fv(P.u.uDir, U.dir); gl.uniform2fv(P.u.uCenter, U.center);
    gl.uniform1f(P.u.uIdleW, idleW); gl.uniform1f(P.u.uTime, this.t % 3600); gl.uniform1f(P.u.uHashT, this.t % 100); gl.uniform1f(P.u.uDt, dt); gl.uniform1f(P.u.uScale, scale);
    gl.uniform1f(P.u.uNoise, C.noiseScale); gl.uniform1f(P.u.uFade, C.fadeOut); gl.uniform1f(P.u.uRespawn, C.respawn); gl.uniform2f(P.u.uRes, this.W, this.H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.cur = 1 - this.cur;

    // ② feedback: last trail, zoomed / rotated round the people, fading
    const [ta, tb] = this.trail, rw = this.cv.width, rh = this.cv.height;
    P = this.P.feedback; gl.useProgram(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, tb.fb); gl.viewport(0, 0, rw, rh);
    this._bind(P, 'uPrev', ta.tex, 0);
    const k = fbW > 0 ? 1 / fbW : 0, fx = fbW > 0 ? fbC[0] * k : this.W / 2, fy = fbW > 0 ? fbC[1] * k : this.H / 2;
    gl.uniform2f(P.u.uC, fx * this.px, rh - fy * this.px); gl.uniform2f(P.u.uRes, rw, rh);
    gl.uniform1f(P.u.uZoom, Math.pow(1 + fbZoom * k, dt * 60)); gl.uniform1f(P.u.uRot, -fbRot * k * C.feedbackRot * dt * 60);
    gl.uniform1f(P.u.uDecay, Math.pow(C.decay, dt * 60));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ③ particles drawn additively on top of the trail
    P = this.P.points; gl.useProgram(P.p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const cur = this.state[this.cur];
    this._bind(P, 'uPos', cur.pos, 0); this._bind(P, 'uMeta', cur.meta, 1);
    gl.uniform1i(P.u.uW, C.stateW); gl.uniform2f(P.u.uRes, this.W, this.H); gl.uniform1f(P.u.uScale, scale); gl.uniform1f(P.u.uPx, this.px);
    gl.uniform1f(P.u.uTime, this.t % 3600); gl.uniform1f(P.u.uIdleA, C.idleAlpha); gl.uniform1f(P.u.uIdleSize, C.idleSize); gl.uniform1f(P.u.uGain, C.gain);
    gl.uniform3fv(P.u.uColA, U.colA); gl.uniform3fv(P.u.uColB, U.colB);
    gl.uniform3fv(P.u.uIdleCol, ELEMENT_ORDER.flatMap(e => hslRgb(ELEMENTS[e].aura[0])));
    gl.uniform4fv(P.u.uSize, U.size); gl.uniform4fv(P.u.uInt, U.int); gl.uniform4fv(P.u.uShape, U.shape); gl.uniform4fv(P.u.uBoost, U.boost); gl.uniform4fv(P.u.uTwinkle, U.twinkle);
    gl.drawArrays(gl.POINTS, 0, C.stateW * C.stateH);
    gl.disable(gl.BLEND);
    this.trail = [tb, ta];

    // bloom: bright pass at ¼ res, separable blur ×2
    const [ba, bb] = this.bloomT;
    P = this.P.bright; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, ba.fb); gl.viewport(0, 0, ba.w, ba.h);
    this._bind(P, 'uSrc', tb.tex, 0); gl.uniform1f(P.u.uThr, C.bloomThreshold); gl.drawArrays(gl.TRIANGLES, 0, 3);
    P = this.P.blur; gl.useProgram(P.p);
    for (let i = 0; i < 2; i++){
      gl.bindFramebuffer(gl.FRAMEBUFFER, bb.fb); this._bind(P, 'uSrc', ba.tex, 0); gl.uniform2f(P.u.uStep, (1 + i) / ba.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ba.fb); this._bind(P, 'uSrc', bb.tex, 0); gl.uniform2f(P.u.uStep, 0, (1 + i) / ba.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // composite to the canvas (+ rim light just outside each body)
    P = this.P.composite; gl.useProgram(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, rw, rh);
    this._bind(P, 'uTrail', tb.tex, 0); this._bind(P, 'uBloom', ba.tex, 1); this._bind(P, 'uMask', this.maskTex, 2);
    gl.uniform4f(P.u.uFrame, view.ox, view.oy, fw * view.S, fh * view.S); gl.uniform2f(P.u.uCss, this.W, this.H);
    gl.uniform3fv(P.u.uRimCol, U.colA); gl.uniform4fv(P.u.uInt, U.int.map((v, s) => v * U.present[s]));
    gl.uniform1f(P.u.uBloomK, C.bloom); gl.uniform1f(P.u.uRim, C.rim); gl.uniform1f(P.u.uRimR, C.rimRadius * scale); gl.uniform1f(P.u.uClear, C.bodyClear);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  _bind(P, name, tex, unit){ const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u[name], unit); }

  // label map → RGBA8, channel = aura slot, so the GPU can filter each person's mask smoothly
  _uploadMask(labels, people, slots){
    const gl = this.gl, { w, h, data } = labels; if (!w) return;
    if (!this.maskBuf || this.maskBuf.length !== w * h * 4) this.maskBuf = new Uint8Array(w * h * 4);
    const b = this.maskBuf; b.fill(0);
    for (let i = 0; i < w * h; i++){ const v = data[i]; if (v){ const s = slots[v - 1]; if (s >= 0) b[i * 4 + s] = 255; } }
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    if (w !== this.maskW || h !== this.maskH){ gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); this.maskW = w; this.maskH = h; }
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
  }
}
