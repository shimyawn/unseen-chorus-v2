// js/idle-screen.js — the quiet-moment screen, on both the Aurascope and the World TV (Hayeon, 7 Dec 14:36–14:38: "D가 훨 낫네 · 실시간으로 월드에
// 들어가있는 아우라바타 데이터를 바탕으로 · 카메라 화면이랑 월드 티비 둘 다 사람 없고 조용한 순간에 · 마지막 체험한지 몇 분 이상 지나면 전환").
// The picture is idle.html's layered auras (her Pinterest board: overlapping gradient spheres, concentric bands, translucent rims, grain).
// Each aura is one Auravatar now in the world: heart = the day stem's pigment (the world's palette), body = the poster's disc colour,
// ring = the month stem, tinted by the neighbours' light. The longest here are the wide ones at the back, the newest small and in front.
// With fewer people than auras, the ten spirits fill in, so it is never empty.
//   camera: mountIdle({ role: 'camera', quiet: () => true when nobody is in front and no session runs })  → decides, tells the world
//   world:  mountIdle({ role: 'world', quiet: () => queue empty and stage calm, people: () => [{ day, month, age }], sinceArrival: () => s })
// The two talk on their own BroadcastChannel ('unseen-chorus-idle'): camera → { idle: bool }, world → { people: [[stemIndex, ringIndex], …] }.
// Only stem indices cross; no dates, no names. ?idle=3 minutes (default 3) · ?idle=0 off · ?idle=now straight away (tests).
// World: after the quiet minutes its own teaser plays once (teaser: { play, on, auto }), then this screen stays until someone comes; the
// camera waits for the world's { show } so both change together.
// It goes at once (0.4 s) when someone steps in front of the camera or anyone arrives in the world.
const KEYS = '甲乙丙丁戊己庚辛壬癸';
const POSTER = [[150, 52, 62], [100, 52, 68], [6, 78, 68], [24, 88, 70], [46, 80, 68], [22, 78, 76], [222, 48, 76], [350, 52, 86], [186, 70, 70], [212, 62, 72]];   // poster.html PAL
const WORLD = [[158, 52, 46], [96, 52, 58], [8, 84, 60], [26, 92, 64], [40, 86, 56], [46, 78, 64], [212, 30, 62], [36, 62, 72], [202, 70, 52], [186, 66, 62]];    // world-new-art.js P
const hsl2rgb = ([h, s, l]) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; };
// (15:01, Hayeon: "너무 연하고 파스텔 … 좀더 오색 위주, 살짝 더 진하게") the body is the world's pigment now, a step deeper, and the yin stem of each
// element sits close to its yang, so the screen reads as five colours (green, red, yellow, white-pink metal, blue), not ten pastels
const deep = ([h, s, l], ds, dl) => [h, Math.min(92, s + ds), Math.max(30, l + dl)];
// (Hayeon, 8 Dec 09:46: "비주얼들이 오행의 색이라고 할 수 있을지 · 리서치 철저하게 · 살짝 수정") checked against 오방색 (禮記·玉藻: 正 = 靑赤黃白黑,
// 間 = 綠紅碧紫駵黃; the Korean costume dictionary: 間色 are yin and sit between the directions). Before, water was a mid blue and read as wood's 靑,
// and metal was a pale blue. Now: wood 靑 = blue-green (甲) and 綠 (乙); fire 赤 (丙) and 朱紅 (丁); earth 黃 (戊) and 駵黃 (己);
// metal 白 as luminous silver (庚) and 紅 pearl (辛), never flat white; water 黑 as 玄 — indigo dyed until near black (壬) — and 紫 (癸).
// (Hayeon, 8 Dec 09:54: "이전 게 이쁘긴 더 이쁘다 · 퍼플이 오히려 오행이랑 대응이 안 되는 듯") the earlier palette is back; the 오방색 study stays above for reference.
const FIVE = [[152, 52, 48], [124, 48, 54], [4, 74, 60], [18, 80, 62], [42, 82, 60], [36, 76, 66], [222, 42, 70], [344, 56, 78], [212, 66, 56], [194, 64, 58]];
export const IDLE_HSL = { body: FIVE, core: FIVE.map(c => deep(c, 8, -14)) };   // the same colours for the Auravatar (camera-avatar thermal)
const BODY = FIVE.map(hsl2rgb), CORE = FIVE.map(c => hsl2rgb(deep(c, 8, -14))), ORDER = [8, 2, 4, 0, 7, 3, 9, 1, 6, 5];
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const fsOf = N => `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uR; uniform float uT, uGrain, uDis;
uniform vec4 uO[${N}]; uniform vec3 uA[${N}], uB[${N}], uC[${N}];
float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float hg(vec2 p){ uvec2 q = uvec2(ivec2(mod(p, 65536.0))); q = q * uvec2(1664525u, 1013904223u) + uvec2(1013904223u, 1664525u); q.x += q.y * 1664525u; q.y += q.x * 1013904223u; q ^= q >> 16u; q.x += q.y * 1664525u; q.y += q.x * 1013904223u; q ^= q >> 16u; return float(q.x ^ q.y) * (1.0 / 4294967295.0); }   /* (8 Dec 14:07, Hayeon: diagonal lines on the TV) an integer hash: fract(sin(…)) at pixel-sized inputs drew diagonal stripes on the Mac's GPU */
void main(){
  vec2 uv = gl_FragCoord.xy / uR.y; uv.y = 1.0 - uv.y;
  vec3 f = vec3(0.0); float sw = 0.0;   /* the ground: the light of the seven wide auras, each leading where it is nearest */
  for (int i = 0; i < 7; i++){ float d = length(uv - uO[i].xy) / (uO[i].z * 1.5); float w = exp(-d * d * 3.0) + 1e-6; f += uB[i] * w; sw += w; }
  f /= sw; { float l = dot(f, vec3(0.299, 0.587, 0.114)); f = clamp(mix(vec3(l), f, 1.2), 0.0, 1.0); }
  /* (20:19) on the Aurascope the picture now and then lets the softened camera through: the ground goes first, then the auras one by one;
     they come back the same way. Premultiplied colour over whatever is underneath (uDis = 1: all there, as before) */
  float G = smoothstep(0.55, 1.0, uDis); vec3 c = f * G; float A = G;
  for (int i = 0; i < ${N}; i++){ float t = length(uv - uO[i].xy) / uO[i].z; if (t > 1.0) continue;
    float th = h(vec2(float(i) * 3.97, 1.7)) * 0.6, dk = uDis >= 1.0 ? 1.0 : smoothstep(th, th + 0.2, uDis);
    vec3 col = mix(uA[i], uB[i], smoothstep(0.14, 0.46, t));              /* heart pigment → the poster's disc colour */
    col = mix(col, mix(uC[i], f, 0.3), smoothstep(0.52, 0.8, t));        /* → the ring, tinted by the neighbours' light */
    col = mix(col, vec3(1.0, 0.97, 0.88), exp(-t * t / 0.004) * 0.85);   /* the glowing heart, as on the poster */
    float a = uO[i].w * (1.0 - smoothstep(0.8, 1.0, t)) * mix(1.0, 0.6, smoothstep(0.5, 0.9, t));   /* rims translucent: what is behind shows through */
    a *= dk; c = col * a + c * (1.0 - a); A = a + A * (1.0 - a); }
  vec2 g = floor(gl_FragCoord.xy / uGrain); float n = hg(g + vec2(floor(uT * 14.0) * 37.0, floor(uT * 14.0) * 91.0)) - 0.5;
  c += n * 0.1 * A; o = vec4(clamp(c, 0.0, A), A); }`;

export function createAuraIdle(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: !!opt.keep }); if (!gl) return null;
  let seed = opt.seed ?? 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ORBS = []; const add = (n, r0, r1, al) => { for (let i = 0; i < n; i++) ORBS.push({ x: rnd(), y: rnd(), r: r0 + rnd() * (r1 - r0), al, ph: rnd() * 6.28, sp: .012 + rnd() * .02, dir: rnd() * 6.28, amp: .05 + rnd() * .08 }); };
  add(7, .24, .38, .78); add(10, .1, .17, .86); add(12, .035, .065, .95);   // far and wide → near and small, drawn in that order
  const N = ORBS.length;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fsOf(N))); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
  const U = {}; for (const n of ['uR', 'uT', 'uGrain', 'uDis', 'uO', 'uA', 'uB', 'uC']) U[n] = gl.getUniformLocation(P, n);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const O4 = new Float32Array(N * 4), A3 = new Float32Array(N * 3), B3 = new Float32Array(N * 3), C3 = new Float32Array(N * 3), tA = new Float32Array(N * 3), tB = new Float32Array(N * 3), tC = new Float32Array(N * 3);
  let t = opt.t || 0, first = true, dis = 1;
  function setPeople(list) {   // [[stemIndex, ringIndex], …] oldest first; the ten spirits fill what is left
    for (let i = 0; i < N; i++){ const p = list && list[i], s = p ? p[0] : ORDER[i % 10], g = p ? (p[1] ?? ORDER[(i + 3) % 10]) : ORDER[(i + 3) % 10];
      tA.set(CORE[s] || CORE[0], i * 3); tB.set(BODY[s] || BODY[0], i * 3); tC.set(BODY[g] || BODY[0], i * 3); }
    if (first){ A3.set(tA); B3.set(tB); C3.set(tC); first = false; } }
  setPeople(null);
  function frame(dt) {
    dt = Math.min(.1, Math.max(0, dt || 1 / 60)); t += dt;
    const cap = opt.maxSide || 2560, d = Math.min(devicePixelRatio || 1, 2), cw = (canvas.clientWidth || innerWidth) * d, ch = (canvas.clientHeight || innerHeight) * d, k = Math.min(1, cap / Math.max(cw, ch)), W = opt.fixed ? opt.fixed[0] : Math.round(cw * k), H = opt.fixed ? opt.fixed[1] : Math.round(ch * k);
    if (canvas.width !== W || canvas.height !== H){ canvas.width = W; canvas.height = H; }
    const A = W / H, e = Math.min(1, dt * .6); for (let i = 0; i < N * 3; i++){ A3[i] += (tA[i] - A3[i]) * e; B3[i] += (tB[i] - B3[i]) * e; C3[i] += (tC[i] - C3[i]) * e; }   // a colour changes slowly when the people do
    const tall = A < 1, sz = tall ? 1 / Math.max(.5, A) * .62 : 1;   // portrait (the Aurascope): the same auras, a little larger against the short side
    ORBS.forEach((o, i) => O4.set([(((o.x + Math.cos(o.dir) * Math.sin(t * o.sp + o.ph) * o.amp * 2 + t * .004 * (i % 2 ? 1 : -1)) % 1.1 + 1.1) % 1.1 - .05) * A, o.y + Math.sin(o.dir) * Math.sin(t * o.sp * 1.3 + o.ph) * o.amp, o.r * sz * (1 + .07 * Math.sin(t * .35 + o.ph)), o.al], i * 4));
    gl.viewport(0, 0, W, H); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uT, t); gl.uniform1f(U.uGrain, Math.max(1, Math.round(Math.min(W, H) / 1080))); gl.uniform1f(U.uDis, dis);
    gl.uniform4fv(U.uO, O4); gl.uniform3fv(U.uA, A3); gl.uniform3fv(U.uB, B3); gl.uniform3fv(U.uC, C3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  return { frame, setPeople, N, setDissolve(k) { dis = Math.max(0, Math.min(1, k)); } };
}

export function mountIdle({ role, quiet = () => true, people = null, sinceArrival = null, caption = '', teaser = null, corner = null, after = null, onFlash = null } = {}) {
  const q = new URLSearchParams(location.search).get('idle'), now = q === 'now', min = q === null || now ? 1 : +q,   /* (Hayeon, 8 Dec 13:56: "대기화면 이뻐서 자주 보고 싶으니") one quiet minute, was three */ auto = now || min > 0;   /* ?idle=0: no quiet screen by itself, but the walk-out wash still uses it (QA 8 Dec) */
  const wrap = document.createElement('div'); wrap.id = 'idle-screen';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:40;opacity:0;pointer-events:none;transition:opacity 2.4s ease';
  const cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%'; wrap.appendChild(cv);
  let capEl = null, lineEl = null, cornerEls = [];   // the corner QR is hidden during the walk-out wash (9 Dec 15:02)
  if (caption){ const c = document.createElement('div'); capEl = c; c.textContent = caption; c.style.cssText = 'position:absolute;left:0;right:0;bottom:4.2vh;text-align:center;color:#1A1E2B;font:500 clamp(15px,2.2vmin,44px)/1.4 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase'; wrap.appendChild(c); }
  if (corner){ const c = corner(); if (c){ const q = document.createElement('img'); q.src = c.toDataURL(); q.style.cssText = 'position:absolute;right:3.2vmin;bottom:3.2vmin;width:clamp(90px,7.5vmin,170px);height:auto;opacity:.9';
    const t = document.createElement('div'); t.textContent = 'write down your birthday here!!!'; t.style.cssText = 'position:absolute;right:3.2vmin;bottom:calc(3.2vmin + clamp(90px,7.5vmin,170px) + 8px);color:#1A1E2B;font:clamp(14px,1.6vmin,32px)/1 "Instrument Serif",Georgia,serif;text-shadow:0 0 12px rgba(255,252,245,.95),0 0 4px rgba(255,252,245,.95);white-space:nowrap;transform-origin:100% 50%;animation:qiBreath 3s ease-in-out infinite';   /* 9 Dec 14:45: the camera's corner line, the same; 15:20: it breathes and glows */
    if (!document.getElementById('qi-breath')){ const st = document.createElement('style'); st.id = 'qi-breath'; st.textContent = '@keyframes qiBreath{0%,100%{transform:scale(.96);text-shadow:0 0 12px rgba(255,252,245,.95),0 0 4px rgba(255,252,245,.95)}50%{transform:scale(1.04);text-shadow:0 0 22px rgba(255,226,140,.9),0 0 6px rgba(255,252,245,.95)}}'; document.head.appendChild(st); }
    const glow = document.createElement('div'); glow.style.cssText = 'position:absolute;border-radius:50%;background:radial-gradient(circle,rgba(255,253,248,.97) 0%,rgba(255,253,248,.92) 52%,rgba(255,253,248,.45) 70%,rgba(255,253,248,0) 100%)';   // the white aura behind the code (9 Dec 14:45)
    /* (QA 8 Dec) exactly where and as big as the camera screen's own corner QR, so nothing jumps when one hands over to the other */
    const place = () => { const uu = Math.min(innerWidth / 1080, innerHeight / 1920), S = 150 * uu, m = 60 * uu; q.style.width = S + 'px'; q.style.right = q.style.bottom = m + 'px'; t.style.right = (m - 20 * uu) + 'px'; t.style.bottom = (m + S + 26 * uu) + 'px'; t.style.fontSize = (30 * uu) + 'px'; const G = S * 2.1; glow.style.width = glow.style.height = G + 'px'; glow.style.right = glow.style.bottom = (m + S / 2 - G / 2) + 'px'; };
    place(); addEventListener('resize', place);
    wrap.appendChild(glow); wrap.appendChild(q); wrap.appendChild(t); cornerEls = [glow, q, t]; } }   // the visitor page's QR stays in its corner on the quiet screen too
  // (8 Dec 00:33, Hayeon: "화면 전체 물들일 때 단색보다 그 대기화면 컬러 아우라로 · 3–5초라도") the camera's walk-out wash: the same colour auras,
  // with the visitor's own spirit first (the biggest orb), arriving orb by orb, held, then leaving orb by orb; a pair's line sits in the middle
  lineEl = document.createElement('div'); lineEl.style.cssText = 'position:absolute;left:8vw;right:8vw;top:40%;text-align:center;color:#1A1E2B;opacity:0;transition:opacity .8s ease;font:italic clamp(28px,5.4vmin,120px)/1.1 "Instrument Serif",Georgia,serif;text-shadow:0 0 30px rgba(255,250,240,.6)'; wrap.appendChild(lineEl);
  document.body.appendChild(wrap);
  let idle = null; try { idle = createAuraIdle(cv); } catch (e){ console.warn('[idle]', e); } if (!idle){ wrap.remove(); return null; }
  let ch = null; try { ch = new BroadcastChannel('unseen-chorus-idle'); } catch (e){}
  /* (8 Dec 13:56) the operator can call the quiet screen at any moment: the I key on either screen (both follow) — it still leaves when someone comes */
  let forced = false; const force = () => { forced = true; quietSince = -1e12; };
  addEventListener('keydown', e => { if ((e.key === 'i' || e.key === 'I') && !e.metaKey && !e.ctrlKey && !e.altKey){ force(); if (ch) ch.postMessage({ forceIdle: true }); } });
  let lastTeaserAt = -1e12;
  let fl = null, lastPeople = null, ct = 0, waited = false, on = false, quietSince = null, camSays = null, camAt = 0, last = performance.now(), postAt = 0, shownAt = 0, phase = 'off', teaserAt = 0, worldShow = false, worldAt = 0;
  if (ch) ch.onmessage = e => { const m = e.data || {}; if (m.forceIdle) force(); if (role === 'world' && m.flash){ flash(m.flash.stems || [], { hold: m.flash.hold || 4.5 }); if (onFlash) onFlash(1.4 + (m.flash.hold || 4.5) + 1.2); } if (role === 'world' && 'idle' in m){ camSays = !!m.idle; camAt = performance.now(); } if (role === 'camera' && m.people){ lastPeople = m.people; if (!fl) idle.setPeople(m.people); worldShow = !!m.show; worldAt = performance.now(); } };
  const stemsOf = () => { const l = (people ? people() : []).slice().sort((a, b) => b.age - a.age).slice(0, idle.N); return l.map(p => [Math.max(0, KEYS.indexOf(p.day)), p.month && KEYS.indexOf(p.month) >= 0 ? KEYS.indexOf(p.month) : null]); };
  function tick(t) {
    requestAnimationFrame(tick); const dt = (t - last) / 1000; last = t;
    const isQ = !!quiet(); if (!isQ){ quietSince = null; forced = false; } else if (quietSince === null) quietSince = t;
    waited = (auto || forced) && quietSince !== null && (now ? t - quietSince > 1500 : after != null ? t - quietSince > after * 1000 : t - quietSince > min * 60e3);   /* camera: `after` s of an empty room (8 Dec 15:18) */
    if (fl){ const e = (t - fl.at) / 1000, F = fl, L = F.inS + F.hold + F.outS;
      if (e > L){ fl = null; if (lastPeople) idle.setPeople(lastPeople); if (capEl) capEl.style.opacity = ''; for (const el of cornerEls){ el.style.transition = 'opacity 1.2s ease 1.5s'; el.style.opacity = ''; } lineEl.style.opacity = '0'; ct = 0; }
      else { const k = e < F.inS ? e / F.inS : e < F.inS + F.hold ? 1 : 1 - (e - F.inS - F.hold) / F.outS;
        if (!on){ on = true; shownAt = t; } wrap.style.transition = 'opacity .3s ease'; wrap.style.opacity = '1'; if (capEl) capEl.style.opacity = '0'; for (const el of cornerEls) el.style.opacity = '0';
        lineEl.style.opacity = F.line && e > .8 && e < F.inS + F.hold ? '1' : '0';
        idle.setDissolve(k * k * (3 - 2 * k)); idle.frame(dt); window.__idleFlash = true; return; } }
    window.__idleFlash = false;
    let want;
    if (role === 'camera') want = waited && (after != null || (t - worldAt < 6000 ? worldShow : true));   /* with `after`, the Aurascope keeps its own rhythm; the world follows when it is calm */   // with the world open, wait for its teaser to finish: both screens change together
    else { const heard = t - camAt < 6000, calm = isQ && (!sinceArrival || sinceArrival() > (now ? 2 : 25));
      /* (Hayeon, 9 Dec 14:56: "카메라 화면이 체험자 오래 없어서 대기로 넘어가면 월드 화면도 같이") with the camera heard, the world follows it at once:
         its quiet screen comes and goes with the camera's (an arrival still being walked in holds it a moment); no teaser in between */
      // the newest arrival keeps the world on for 45 s, so whoever just walked out can still find their Auravatar
      want = heard ? isQ && camSays && (!sinceArrival || now || sinceArrival() > 45) : calm && waited && (!sinceArrival || now || sinceArrival() > min * 60);
      // (14:46, Hayeon) three quiet minutes → the world's own teaser plays once → then this screen, and it stays, moving, until someone comes
      if (teaser && heard){ if (phase === 'off' && want){ phase = 'show'; teaser.auto(false); } else if (!want && phase !== 'off'){ phase = 'off'; teaser.auto(true); } }
      else if (teaser){ if (!want){ if (phase !== 'off'){ phase = 'off'; teaser.auto(true); } }
        else if (phase === 'off'){ if (t - lastTeaserAt > 10 * 60e3){ phase = 'teaser'; teaserAt = t; lastTeaserAt = t; teaser.play(); } else { phase = 'show'; teaser.auto(false); } }   /* the teaser at most every 10 minutes; otherwise straight to the colour */
        else if (phase === 'teaser' && t - teaserAt > 1500 && !teaser.on()){ phase = 'show'; teaser.auto(false); }
        want = phase === 'show'; } }
    if (want !== on){ on = want; wrap.style.transition = on ? (role === 'camera' ? 'opacity .3s ease' : 'opacity 2.4s ease') : (role === 'camera' ? 'opacity .8s ease' : 'opacity .6s ease');   /* leaving: a soft fade, not a cut (8 Dec) */ wrap.style.opacity = on ? '1' : '0'; if (on) shownAt = t; }
    if (t - postAt > 1000 && ch){ postAt = t; if (role === 'camera') ch.postMessage({ idle: waited }) /* what the camera wishes, not what it shows: it waits for the world's teaser */; else { const s = stemsOf(); idle.setPeople(s); ch.postMessage({ people: s, show: on }); } }
    if (role === 'camera'){   // (20:19) the Aurascope breathes: auras arrive orb by orb (4 s), stay (24 s), leave orb by orb (4 s), 9 s of the softened camera
      ct = on ? ct + dt : 0; const L = [4, 24, 4, 9], ph = ct % (L[0] + L[1] + L[2] + L[3]);
      const k = ph < L[0] ? ph / L[0] : ph < L[0] + L[1] ? 1 : ph < L[0] + L[1] + L[2] ? 1 - (ph - L[0] - L[1]) / L[2] : 0;
      idle.setDissolve(k * k * (3 - 2 * k)); window.__idleOn = on; if (capEl) capEl.style.opacity = String(k);   /* (QA 8 Dec) the caption only over the colour, never over the camera screen's own words */ }
    if (on || t - shownAt < 3000 && shownAt) idle.frame(dt);   // drawn only while it shows (and through the fade out)
  }
  requestAnimationFrame(tick);
  /** show the colour auras now for `hold` seconds (stems: indices or hanja of the visitors, first = biggest), whatever the quiet clock says */
  /* (9 Dec 10:04) a visitor with no QR of their own gets it in the wash, large, to scan from the screen */
  const qrBox = document.createElement('div'); qrBox.style.cssText = 'position:absolute;left:0;right:0;bottom:12%;display:none;flex-direction:column;align-items:center;gap:1.2vmin;opacity:0;transition:opacity .8s ease';
  qrBox.innerHTML = '<div style="background:rgba(246,244,239,.92);padding:2.2vmin;border-radius:1.4vmin;display:flex;gap:3vmin"></div><div style="color:#1A1E2B;font:italic clamp(22px,3.4vmin,70px)/1.1 \'Instrument Serif\',Georgia,serif">your photo and your aura — scan to keep</div>';
  wrap.appendChild(qrBox);
  function flash(stems = [], { hold = 4, line = '', qr = [] } = {}){
    if (qr && qr.length){ const box = qrBox.firstChild; if (qrBox.style.display !== 'flex') box.innerHTML = '';   // the second of two joins the first for (const src of qr){ const im = document.createElement('img'); im.src = src; im.style.cssText = 'width:clamp(160px,22vmin,420px);height:auto;display:block'; box.appendChild(im); }
      qrBox.style.display = 'flex'; requestAnimationFrame(() => { qrBox.style.opacity = '1'; }); clearTimeout(qrBox._t); qrBox._t = setTimeout(() => { qrBox.style.opacity = '0'; setTimeout(() => { qrBox.style.display = 'none'; }, 900); }, (1.4 + hold) * 1000); } const own = stems.map(x => [typeof x === 'number' ? x : Math.max(0, KEYS.indexOf(x)), null]);
    idle.setPeople([...own, ...(lastPeople || [])].slice(0, idle.N)); lineEl.textContent = line || ''; const tn = performance.now();
    if (fl){ /* (QA 8 Dec) a wash already showing (the second of a pair a few seconds later): carry on from where it is, never collapse and restart */
      const e = (tn - fl.at) / 1000, k = e < fl.inS ? e / fl.inS : e < fl.inS + fl.hold ? 1 : Math.max(0, 1 - (e - fl.inS - fl.hold) / fl.outS);
      fl = { at: tn - k * fl.inS * 1000, inS: fl.inS, hold, outS: fl.outS, line: !!line || fl.line }; return; }
    fl = { at: tn, inS: 1.4, hold, outS: 1.6, line: !!line };
    /* (Hayeon, 9 Dec 09:42: "같은 타이밍에 월드 화면도 자연스럽게 그라데이션으로 물들고 다시 월드로 돌아오면서 뉴비 보여주는 거") the camera's wash goes to the world:
       it washes over with the same colours, and the newcomer walks in as it clears */
    if (role === 'camera' && ch) ch.postMessage({ flash: { stems, hold: Math.min(hold, 6), line: '' } }); }   /* the world's wash stays 4–6 s even when the camera holds a QR longer */
  return { get on() { return on; }, idle, flash };
}
