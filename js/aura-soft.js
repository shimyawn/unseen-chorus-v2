// Unseen Chorus — Version B: the aura as light and small floating things, instead of fire-like particle streaks.
//   ① a blurred glow that follows the body's own outline and sways slowly (rows of the blurred mask are shifted in a wave)
//   ② objects that float up, turn a little and fade: one Korean motif for each of the ten spirits
// Canvas 2D at low resolution, enlarged, so the blur is natural and the load is small. Colours and motion live in SPIRITS.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const hsla = (c, a = 1, dl = 0) => `hsla(${c.h},${c.s}%,${clamp(c.l + dl, 0, 100)}%,${a})`;

// ───────────────────────── the objects, drawn in code (box −1…1). Layered like small illustrations. ─────────────────────────
function seeded(n){ let a = n * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function spark(g, x, y, r, col = '#fff'){ g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++){ const a = i / 8 * TAU - Math.PI / 2, q = i % 2 ? r * .14 : r * (i % 4 ? .55 : 1); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function needles(g, x, y, r, dir, rr){
  const n = 26; for (let i = 0; i < n; i++){ const u = i / (n - 1), a = dir - 1.25 + u * 2.5, q = r * (.72 + rr() * .34), cx = x + Math.sin(a - .16) * q * .55, cy = y - Math.cos(a - .16) * q * .55, ex = x + Math.sin(a) * q, ey = y - Math.cos(a) * q;
    const lit = 34 + (i % 4) * 9 + rr() * 8, gr = g.createLinearGradient(x, y, ex, ey); gr.addColorStop(0, `hsl(${150 - rr() * 14},62%,${lit - 12}%)`); gr.addColorStop(.75, `hsl(${128 - rr() * 18},62%,${lit + 8}%)`); gr.addColorStop(1, `hsl(${92 + rr() * 16},78%,${lit + 28}%)`);
    g.strokeStyle = gr; g.lineWidth = .016 + rr() * .012; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke(); }
}
function cone(g, x, y, s){ const gr = g.createRadialGradient(x - s * .2, y - s * .3, s * .1, x, y, s * 1.1); gr.addColorStop(0, '#c99a62'); gr.addColorStop(1, '#6a4526'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s * .66, s, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(60,35,18,.75)'; g.lineWidth = .012; for (let i = -3; i <= 3; i++){ g.beginPath(); g.ellipse(x + i * s * .24, y, s * .36, s * .94, .55, -1.2, 1.2); g.stroke(); g.beginPath(); g.ellipse(x + i * s * .24, y, s * .36, s * .94, -.55, 1.9, 4.4); g.stroke(); } }
function notchedPetal(g, a, L, W, inner, mid, edge, rr){
  g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -L * .08); g.bezierCurveTo(W * .9, -L * .24, W * 1.06, -L * .82, W * .24, -L * 1.0); g.quadraticCurveTo(W * .05, -L * .9, 0, -L * .9); g.quadraticCurveTo(-W * .05, -L * .9, -W * .24, -L * 1.0); g.bezierCurveTo(-W * 1.06, -L * .82, -W * .9, -L * .24, 0, -L * .08); g.closePath();
  const gr = g.createRadialGradient(0, 0, L * .04, 0, -L * .42, L * .72); gr.addColorStop(0, inner); gr.addColorStop(.42, mid); gr.addColorStop(1, edge); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(205,90,125,.32)'; g.lineWidth = .012; g.stroke(); g.clip();
  g.lineWidth = .009; for (let i = -4; i <= 4; i++){ g.strokeStyle = `rgba(200,70,110,${.26 - Math.abs(i) * .03})`; g.beginPath(); g.moveTo(0, -L * .1); g.quadraticCurveTo(i * W * .1, -L * .5, i * W * .2 + (rr() - .5) * .02, -L * .92); g.stroke(); }
  const shine = g.createLinearGradient(-W, -L, W * .3, -L * .4); shine.addColorStop(0, 'rgba(255,255,255,.55)'); shine.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = shine; g.fillRect(-W * 1.2, -L * 1.1, W * 2.4, L * 1.1); g.restore();
}
const SHAPES = {
  // 소나무: a pine branch with fans of tapered needles, bark and sometimes a cone
  pine(g, v){ const rr = seeded(11 + v); g.lineCap = 'round';
    const bark = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-.78, .72); g.bezierCurveTo(-.46, .5, -.2, .44, .02, .12); g.bezierCurveTo(.16, -.08, .28, -.2, .46, -.5); g.stroke(); };
    bark(.082, '#4e3522'); bark(.05, '#7c5a3c'); bark(.016, '#b08b63');
    g.strokeStyle = 'rgba(45,28,16,.6)'; g.lineWidth = .012; for (let i = 0; i < 13; i++){ const u = i / 13, x = -.76 + u * 1.2 + (rr() - .5) * .02, y = .7 - u * 1.16; g.beginPath(); g.moveTo(x - .02, y - .02); g.lineTo(x + .025, y + .03); g.stroke(); }
    const spots = v === 1 ? [[-.46, .52, .58, -.7], [-.08, .2, .62, .62], [.17, -.1, .66, -.55], [.46, -.5, .62, .35]] : [[-.48, .54, .55, .8], [-.1, .22, .66, -.72], [.2, -.14, .68, .75], [.46, -.5, .66, -.15]];
    if (v === 2) cone(g, .3, .22, .13);
    for (const [x, y, r, d] of spots) needles(g, x, y, r, d, rr);
    for (const [x, y] of [[-.1 + rr() * .1, -.24], [.54, -.92 + rr() * .1]]){ g.fillStyle = 'rgba(235,255,240,.9)'; g.beginPath(); g.arc(x, y, .018, 0, TAU); g.fill(); } },
  // 매화: petals with a notch and veins, a ring of fine stamens; one variant is still half open
  blossom(g, v){ const rr = seeded(23 + v), I = ['#f0749a', '#e9638c', '#f58aa6'][v % 3], M = ['#fbc4d2', '#f9b4c7', '#fdd2db'][v % 3], E = ['#fff6f6', '#ffeef2', '#fffafa'][v % 3];
    if (v === 2){ g.save(); g.rotate(.28); for (const [a, W] of [[-.85, .32], [.85, .32], [-.34, .34], [.34, .34], [0, .36]]) notchedPetal(g, a, .82, W, I, M, E, rr); g.fillStyle = '#7f9c58'; for (const a of [-.7, 0, .7]) { g.save(); g.rotate(a + Math.PI); g.beginPath(); g.moveTo(-.1, -.02); g.quadraticCurveTo(0, -.34, .1, -.02); g.closePath(); g.fill(); g.restore(); } g.restore(); return; }
    const off = rr() * TAU; for (let i = 0; i < 5; i++) notchedPetal(g, off + i / 5 * TAU, .92, .48, I, M, E, rr);
    const heart = g.createRadialGradient(0, 0, .01, 0, 0, .22); heart.addColorStop(0, '#c9476c'); heart.addColorStop(1, 'rgba(201,71,108,0)'); g.fillStyle = heart; g.beginPath(); g.arc(0, 0, .22, 0, TAU); g.fill();
    for (let i = 0; i < 22; i++){ const a = off + i / 22 * TAU + (rr() - .5) * .12, r = .25 + rr() * .19, x = Math.cos(a) * r, y = Math.sin(a) * r; g.strokeStyle = 'rgba(175,55,90,.72)'; g.lineWidth = .01; g.beginPath(); g.moveTo(Math.cos(a) * .05, Math.sin(a) * .05); g.lineTo(x, y); g.stroke(); g.fillStyle = i % 3 ? '#f7cf63' : '#fff0b3'; g.beginPath(); g.ellipse(x, y, .024, .017, a, 0, TAU); g.fill(); } },
  // 해: the red sun of the screen painting, with an ornamented ring and a thread of cloud
  sun(g, v){ const co = g.createRadialGradient(0, 0, .42, 0, 0, 1.02); co.addColorStop(0, 'rgba(255,190,110,.55)'); co.addColorStop(1, 'rgba(255,140,70,0)'); g.fillStyle = co; g.beginPath(); g.arc(0, 0, 1.02, 0, TAU); g.fill();
    for (let i = 0; i < 24; i++){ const a = i / 24 * TAU + v, r0 = .71, r1 = i % 2 ? .8 : .87; g.strokeStyle = i % 2 ? 'rgba(255,226,160,.75)' : 'rgba(255,240,200,.95)'; g.lineWidth = i % 2 ? .012 : .018; g.lineCap = 'round'; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); }
    const d = g.createRadialGradient(-.16, -.2, .03, 0, 0, .62); d.addColorStop(0, '#fff0b8'); d.addColorStop(.28, '#ffc067'); d.addColorStop(.68, '#f26a3f'); d.addColorStop(1, '#c8322a'); g.fillStyle = d; g.beginPath(); g.arc(0, 0, .6, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,232,178,.9)'; g.lineWidth = .016; g.beginPath(); g.arc(0, 0, .64, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,245,215,.55)'; g.lineWidth = .009; g.beginPath(); g.arc(0, 0, .52, 0, TAU); g.stroke();
    const cl = (x, y, s) => { g.strokeStyle = 'rgba(255,250,238,.95)'; g.lineWidth = .03 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - .62 * s, y); g.bezierCurveTo(x - .42 * s, y - .02 * s, x - .3 * s, y - .02 * s, x - .2 * s, y); g.arc(x - .1 * s, y - .02 * s, .1 * s, Math.PI, 0); g.arc(x + .13 * s, y - .02 * s, .13 * s, Math.PI, .1); g.quadraticCurveTo(x + .45 * s, y + .02 * s, x + .68 * s, y); g.stroke(); };
    cl(.1, .36, 1); cl(-.28, .2, .62); },
  // 청사초롱: silk folds with light inside, gold trim, a tassel; one variant is a star with satellites
  lantern(g, v){ if (v === 2){ const h = g.createRadialGradient(0, 0, .02, 0, 0, .72); h.addColorStop(0, 'rgba(255,245,190,.85)'); h.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, 0, .72, 0, TAU); g.fill(); const gr = g.createRadialGradient(0, 0, .02, 0, 0, .78); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ffd978'); spark(g, 0, 0, .82, gr); g.save(); g.rotate(Math.PI / 8); spark(g, 0, 0, .38, 'rgba(255,255,255,.85)'); g.restore(); g.strokeStyle = 'rgba(255,240,190,.65)'; g.lineWidth = .01; g.beginPath(); g.arc(0, 0, .42, 0, TAU); g.stroke(); for (const [x, y, r] of [[.56, -.5, .13], [-.58, .44, .1], [.48, .58, .07]]) spark(g, x, y, r, '#fff6cf'); return; }
    const silk = g.createLinearGradient(-.5, 0, .5, 0); silk.addColorStop(0, '#8f1f2b'); silk.addColorStop(.28, '#dd4438'); silk.addColorStop(.5, '#ffd27a'); silk.addColorStop(.72, '#dd4438'); silk.addColorStop(1, '#8f1f2b');
    g.beginPath(); g.moveTo(-.4, -.33); g.bezierCurveTo(-.6, -.12, -.6, .18, -.4, .38); g.lineTo(.4, .38); g.bezierCurveTo(.6, .18, .6, -.12, .4, -.33); g.closePath(); g.fillStyle = silk; g.fill();
    const fire = g.createRadialGradient(0, .04, .02, 0, .04, .38); fire.addColorStop(0, 'rgba(255,250,210,.98)'); fire.addColorStop(.5, 'rgba(255,205,110,.55)'); fire.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = fire; g.beginPath(); g.arc(0, .04, .38, 0, TAU); g.fill();
    for (const x of [-.38, -.26, -.13, 0, .13, .26, .38]){ g.strokeStyle = x % .26 === 0 ? 'rgba(255,224,150,.9)' : 'rgba(120,20,30,.38)'; g.lineWidth = Math.abs(x) === .26 || x === 0 ? .018 : .01; g.beginPath(); g.moveTo(x * .98, -.33); g.quadraticCurveTo(x * 1.42, .03, x * .98, .38); g.stroke(); }
    const blue = (pts, y0, y1) => { const b = g.createLinearGradient(-.4, 0, .4, 0); b.addColorStop(0, '#173461'); b.addColorStop(.5, '#3f78c2'); b.addColorStop(1, '#173461'); g.fillStyle = b; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    blue([[-.27, -.63], [.27, -.63], [.42, -.33], [-.42, -.33]]); blue([[-.42, .38], [.42, .38], [.26, .6], [-.26, .6]]);
    g.strokeStyle = '#efc76c'; g.lineWidth = .022; for (const [x0, x1, y] of [[-.42, .42, -.33], [-.42, .42, .38], [-.27, .27, -.63], [-.26, .26, .6]]){ g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    g.strokeStyle = 'rgba(190,220,255,.55)'; g.lineWidth = .01; for (const x of [-.13, .13]){ g.beginPath(); g.moveTo(x * .7, -.63); g.lineTo(x, -.33); g.moveTo(x, .38); g.lineTo(x * .7, .6); g.stroke(); }
    g.strokeStyle = '#c9a24b'; g.lineWidth = .026; g.beginPath(); g.moveTo(0, -.63); g.lineTo(0, -.86); g.stroke(); g.fillStyle = '#efc76c'; g.beginPath(); g.arc(0, -.88, .045, 0, TAU); g.fill(); g.beginPath(); g.arc(0, .65, .05, 0, TAU); g.fill();
    for (let i = -4; i <= 4; i++){ g.strokeStyle = i % 2 ? '#e0394a' : '#b81f35'; g.lineWidth = .016; g.beginPath(); g.moveTo(i * .012, .67); g.quadraticCurveTo(i * .03, .84, i * .036, 1); g.stroke(); } },
  // 오봉: five soft peaks in ink wash, one behind another, that dissolve into mist at the foot and the sides
  peaks(g, v){ const rr = seeded(41 + v), W = [.56, .8, 1, .74, .5], layers = [{ base: .34, h: .62, top: '#f3e0ba', low: '#e2c48f', a: .72 }, { base: .5, h: .96, top: '#dcae6c', low: '#b98a4c', a: .92 }, { base: .66, h: .74, top: '#b27f47', low: '#7b5430', a: 1 }];
    layers.forEach((L, li) => { const P = W.map((w, i) => ({ x: -.82 + i * .41 + (rr() - .5) * .1 + li * .07 * (v - 1), w: w * (.82 + rr() * .3), s: .15 + rr() * .07 })), yAt = x => L.base - L.h * Math.max(.05, ...P.map(p => p.w * Math.exp(-((x - p.x) ** 2) / (2 * p.s * p.s)) + .04 * Math.sin(x * 23 + p.x * 9) * Math.exp(-((x - p.x) ** 2) / (2 * p.s * p.s))));
      const ridge = () => { for (let x = -1.14; x <= 1.14; x += .03) g.lineTo(x, yAt(x)); };
      g.globalAlpha = L.a; const gr = g.createLinearGradient(0, L.base - L.h, 0, L.base + .34); gr.addColorStop(0, L.top); gr.addColorStop(.72, L.low); gr.addColorStop(1, L.low); g.fillStyle = gr; g.beginPath(); g.moveTo(-1.14, L.base + .5); ridge(); g.lineTo(1.14, L.base + .5); g.closePath(); g.fill();
      g.save(); g.clip(); for (const p of P){ const px = p.x, py = yAt(px), sh = g.createLinearGradient(px, 0, px + p.s * 1.7, 0); sh.addColorStop(0, 'rgba(50,28,12,.36)'); sh.addColorStop(1, 'rgba(50,28,12,0)'); g.fillStyle = sh; g.beginPath(); g.moveTo(px, py); g.lineTo(px + p.s * 1.8, L.base + .35); g.lineTo(px + .02, L.base + .35); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,35,16,.36)'; g.lineWidth = .009; for (let k = 0; k < 9; k++){ const dx = (k - 4) * p.s * .3 + (rr() - .5) * .03, y0 = py + Math.abs(dx) * 1.5 + .03 + rr() * .05, l = .1 + rr() * .2; g.beginPath(); g.moveTo(px + dx, y0); g.quadraticCurveTo(px + dx * 1.3 + (rr() - .5) * .02, y0 + l * .5, px + dx * 1.7, y0 + l); g.stroke(); } } g.restore();
      g.beginPath(); g.moveTo(-1.14, yAt(-1.14)); ridge(); g.strokeStyle = 'rgba(255,240,206,.82)'; g.lineWidth = .014; g.stroke(); g.globalAlpha = 1;
      const mx = (rr() - .5) * .8, my = L.base + .1, m = g.createRadialGradient(mx, my, .02, mx, my, .68); m.addColorStop(0, 'rgba(255,250,236,.82)'); m.addColorStop(1, 'rgba(255,250,236,0)'); g.save(); g.translate(0, my); g.scale(1, .2); g.translate(0, -my); g.fillStyle = m; g.beginPath(); g.arc(mx, my, .68, 0, TAU); g.fill(); g.restore(); });
    for (let i = 0; i < 6; i++){ const x = -.62 + i * .25 + rr() * .07, y = .42 + rr() * .1, s = .75 + rr() * .4; g.fillStyle = '#3c5a35'; for (let k = 0; k < 3; k++){ g.beginPath(); g.moveTo(x - (.05 - k * .012) * s, y - k * .032 * s); g.lineTo(x + (.05 - k * .012) * s, y - k * .032 * s); g.lineTo(x, y - (.07 + k * .032) * s); g.closePath(); g.fill(); } }
    // the foot and the sides melt away, so it floats like a painted mountain with no frame
    g.globalCompositeOperation = 'destination-out'; const foot = g.createLinearGradient(0, .3, 0, .82); foot.addColorStop(0, 'rgba(0,0,0,0)'); foot.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = foot; g.fillRect(-1.2, .3, 2.4, .9);
    for (const d of [-1, 1]){ const side = g.createLinearGradient(d * .68, 0, d * 1.06, 0); side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = side; g.fillRect(d < 0 ? -1.2 : .68, -1.2, .52, 2.4); } g.globalCompositeOperation = 'source-over'; },
  // 민들레 홀씨: a parasol of filaments, each ending in fine hairs, on a ribbed seed
  seed(g, v){ const rr = seeded(53 + v); g.lineCap = 'round'; const sway = (v - 1) * .05, hub = [sway * .5, -.08];
    const st = g.createLinearGradient(0, -.08, 0, .84); st.addColorStop(0, 'rgba(255,250,235,.95)'); st.addColorStop(1, 'rgba(200,165,110,.95)'); g.strokeStyle = st; g.lineWidth = .017; g.beginPath(); g.moveTo(hub[0], hub[1]); g.quadraticCurveTo(sway, .36, 0, .7); g.stroke();
    const n = 34; for (let i = 0; i < n; i++){ const a = -Math.PI * .96 + i / (n - 1) * Math.PI * .92, r = .6 + rr() * .24, x = hub[0] + Math.cos(a) * r, y = hub[1] + Math.sin(a) * r * .94; g.strokeStyle = 'rgba(255,250,236,.72)'; g.lineWidth = .007; g.beginPath(); g.moveTo(hub[0], hub[1]); g.quadraticCurveTo(hub[0] + Math.cos(a) * r * .5, hub[1] + Math.sin(a) * r * .42, x, y); g.stroke();
      g.lineWidth = .005; g.strokeStyle = 'rgba(255,255,248,.9)'; for (let k = -2; k <= 2; k++){ const b = a + k * .32, q = .05 + rr() * .05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); g.stroke(); } g.fillStyle = 'rgba(255,255,250,.95)'; g.beginPath(); g.arc(x, y, .011, 0, TAU); g.fill(); }
    g.fillStyle = '#fff6df'; g.beginPath(); g.arc(hub[0], hub[1], .024, 0, TAU); g.fill();
    const se = g.createLinearGradient(-.05, 0, .05, 0); se.addColorStop(0, '#7f5730'); se.addColorStop(.5, '#d0a262'); se.addColorStop(1, '#7f5730'); g.fillStyle = se; g.beginPath(); g.moveTo(0, .66); g.bezierCurveTo(.07, .72, .06, .88, 0, .96); g.bezierCurveTo(-.06, .88, -.07, .72, 0, .66); g.fill(); g.strokeStyle = 'rgba(70,42,20,.6)'; g.lineWidth = .006; for (const d of [-.018, .018]){ g.beginPath(); g.moveTo(d * .6, .69); g.lineTo(d, .9); g.stroke(); } spark(g, hub[0] + .34, hub[1] - .46, .09, '#fff'); },
  // 엽전: a polished coin. Metal bands, a raised rim, a bevelled square hole, four cast marks and a glint
  coin(g, v){ const warm = v === 2, hi = warm ? '#fff3c4' : '#ffffff', mid = warm ? '#e0b65a' : '#bcc7d1', lo = warm ? '#8c6423' : '#71808d';
    const con = g.createConicGradient(.7, 0, 0); [[0, hi], [.09, mid], [.2, lo], [.3, mid], [.42, hi], [.5, mid], [.62, lo], [.74, mid], [.86, hi], [.93, mid], [1, hi]].forEach(([p, c]) => con.addColorStop(p, c));
    g.fillStyle = con; g.beginPath(); g.arc(0, 0, .84, 0, TAU); g.rect(.25, -.25, -.5, .5); g.fill('evenodd');
    g.strokeStyle = lo; g.lineWidth = .02; g.beginPath(); g.arc(0, 0, .84, 0, TAU); g.stroke(); g.strokeStyle = hi; g.lineWidth = .028; g.beginPath(); g.arc(0, 0, .77, 0, TAU); g.stroke(); g.strokeStyle = lo; g.lineWidth = .012; g.beginPath(); g.arc(0, 0, .72, 0, TAU); g.stroke();
    g.strokeStyle = hi; g.lineWidth = .026; g.strokeRect(-.32, -.32, .64, .64); g.strokeStyle = lo; g.lineWidth = .014; g.strokeRect(-.26, -.26, .52, .52);
    g.strokeStyle = warm ? '#6e4a16' : '#4f5c68'; g.lineWidth = .03; g.lineCap = 'square';
    const mark = (x, y, parts) => { for (const [a, b, c, d] of parts){ g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + c, y + d); g.stroke(); } };
    mark(0, -.53, [[-.09, -.05, .09, -.05], [-.06, .01, .06, .01], [-.09, .08, .09, .08], [0, -.1, 0, .1]]); mark(0, .53, [[-.09, -.08, .09, -.08], [-.09, 0, .09, 0], [-.09, .09, .09, .09], [-.09, -.08, -.09, .09], [.09, -.08, .09, .09]]);
    mark(-.53, 0, [[-.09, -.07, .09, -.07], [-.09, .06, .09, .06], [-.05, -.11, -.05, .1], [.05, -.11, .05, .1]]); mark(.53, 0, [[-.09, -.08, .08, -.08], [.08, -.08, .08, .09], [-.09, .01, .08, .01], [-.09, .09, .08, .09]]);
    g.lineCap = 'round'; const band = g.createLinearGradient(-.7, -.7, .4, .4); band.addColorStop(.3, 'rgba(255,255,255,0)'); band.addColorStop(.46, 'rgba(255,255,255,.75)'); band.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = band; g.beginPath(); g.arc(0, 0, .82, 0, TAU); g.rect(.25, -.25, -.5, .5); g.fill('evenodd'); spark(g, .54, -.58, .26, '#fff'); },
  // 노리개: a brilliant-cut jewel with facets, gold setting and silk tassel; one variant is a round jade bead
  gem(g, v){ const rr = seeded(71 + v);
    const tassel = (y0) => { g.strokeStyle = '#efc76c'; g.lineWidth = .022; g.beginPath(); g.moveTo(0, y0); g.lineTo(0, y0 + .1); g.stroke(); g.fillStyle = '#efc76c'; g.beginPath(); g.arc(0, y0 + .12, .038, 0, TAU); g.fill(); for (let i = -4; i <= 4; i++){ g.strokeStyle = i % 2 ? '#e0506a' : '#c02c4c'; g.lineWidth = .012; g.beginPath(); g.moveTo(i * .009, y0 + .15); g.quadraticCurveTo(i * .02, y0 + .24, i * .026, y0 + .34); g.stroke(); } };
    if (v === 2){ tassel(.5); const j = g.createRadialGradient(-.18, -.2, .03, 0, -.02, .58); j.addColorStop(0, '#f2fff5'); j.addColorStop(.4, '#a8e4c0'); j.addColorStop(1, '#3f9c78'); g.fillStyle = j; g.beginPath(); g.arc(0, -.02, .55, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,120,90,.35)'; g.lineWidth = .014; for (let i = 0; i < 5; i++){ g.beginPath(); g.moveTo(-.4 + rr() * .3, -.3 + rr() * .5); g.bezierCurveTo(-.1, -.2 + rr() * .4, .1, rr() * .4, .38, -.2 + rr() * .5); g.stroke(); } g.strokeStyle = '#efc76c'; g.lineWidth = .028; g.beginPath(); g.arc(0, -.02, .56, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-.2, -.26, .14, .07, -.6, 0, TAU); g.fill(); spark(g, .28, -.34, .22, '#fff'); return; }
    tassel(.72); const hueB = v ? 318 : 198, f = (pts, l, s = 72, hs = 0) => { g.fillStyle = `hsl(${hueB + hs},${s}%,${l}%)`; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = .008; g.stroke(); };
    const n = 8, R = .76, T = .4, girdle = i => { const a = (i + .5) / n * TAU - Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R * .46 - .14]; }, table = i => { const a = (i + .5) / n * TAU - Math.PI / 2; return [Math.cos(a) * T, Math.sin(a) * T * .34 - .3]; }, cul = [0, .76];
    for (let i = 0; i < n; i++){ const j = (i + 1) % n, A = girdle(i), B = girdle(j); if (A[1] + B[1] < -.26) continue; const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; f([A, mid, cul], 60 + rr() * 30, 74, rr() * 44 - 22); f([mid, B, cul], 56 + rr() * 34, 78, rr() * 44 - 22); }
    for (let i = 0; i < n; i++){ const j = (i + 1) % n; f([girdle(i), girdle(j), table(j), table(i)], 72 + rr() * 24, 70, rr() * 50 - 25); }
    f(Array.from({ length: n }, (_, i) => table(i)), 95, 70); f([table(6), table(7), [0, -.3]], 99, 60);
    g.strokeStyle = '#efc76c'; g.lineWidth = .026; g.beginPath(); for (let i = 0; i <= n; i++){ const p = girdle(i % n); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); spark(g, .3, -.5, .3, '#fff'); spark(g, -.34, .1, .13, '#fff'); },
  // 물결문: layered scallops of fine lines, foam along each crest and thrown drops
  wave(g, v){ const rr = seeded(83 + v); g.lineCap = 'round'; const row = [[-.54, .46], [.54, .46], [-.27, .12], [.27, .12], [0, -.22]];
    for (const [x, y] of row){ const R = .52, gr = g.createLinearGradient(0, y - R, 0, y + .2); gr.addColorStop(0, '#a5e3fb'); gr.addColorStop(.48, '#4ea6e2'); gr.addColorStop(1, '#1c5fae'); g.fillStyle = gr; g.beginPath(); g.arc(x, y + .16, R, Math.PI, 0); g.closePath(); g.fill();
      for (let k = 0; k < 6; k++){ const r = R * (1 - k * .155); g.strokeStyle = k ? `rgba(226,246,255,${.85 - k * .1})` : '#ffffff'; g.lineWidth = k ? .012 : .026; g.beginPath(); g.arc(x, y + .16, r, Math.PI, 0); g.stroke(); }
      const sh = g.createLinearGradient(x - R, 0, x + R * .2, 0); sh.addColorStop(0, 'rgba(255,255,255,.34)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.beginPath(); g.arc(x, y + .16, R * .96, Math.PI, 0); g.closePath(); g.fill();
      for (let k = 0; k < 9; k++){ const a = Math.PI + (k + .5) / 9 * Math.PI, q = R + .012 + rr() * .02; g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x + Math.cos(a) * q, y + .16 + Math.sin(a) * q, .012 + rr() * .012, 0, TAU); g.fill(); } }
    for (const [x, y, r] of [[-.42, -.56, .03], [.44, -.62, .024], [.06, -.86, .02], [-.08, -.7, .014]]){ const d = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); d.addColorStop(0, '#fff'); d.addColorStop(1, '#78c8f4'); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } },
  // 이슬: a clear drop that bends the light. Rim, caustic, window reflection; one variant is a round bead with smaller beads
  drop(g, v){ const glass = (path, cx, cy, r) => { path(); const body = g.createRadialGradient(cx - r * .25, cy - r * .3, r * .05, cx, cy, r * 1.15); body.addColorStop(0, 'rgba(240,252,255,.42)'); body.addColorStop(.58, 'rgba(150,215,250,.5)'); body.addColorStop(1, 'rgba(45,125,205,.86)'); g.fillStyle = body; g.fill(); g.save(); path(); g.clip();
      const c = g.createRadialGradient(cx + r * .08, cy + r * .72, r * .02, cx + r * .08, cy + r * .72, r * .72); c.addColorStop(0, 'rgba(255,255,255,.98)'); c.addColorStop(.5, 'rgba(205,240,255,.55)'); c.addColorStop(1, 'rgba(205,240,255,0)'); g.fillStyle = c; g.fillRect(cx - r * 1.2, cy, r * 2.4, r * 1.2);
      g.strokeStyle = 'rgba(25,90,165,.42)'; g.lineWidth = r * .1; g.beginPath(); g.arc(cx, cy + r * .1, r * .9, .2, Math.PI - .2); g.stroke(); g.restore(); path(); g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = Math.max(.012, r * .035); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.96)'; g.save(); g.translate(cx - r * .42, cy - r * .22); g.rotate(.2); g.fillRect(-r * .16, -r * .22, r * .14, r * .2); g.fillRect(.0, -r * .22, r * .14, r * .2); g.fillRect(-r * .16, r * .01, r * .14, r * .2); g.fillRect(.0, r * .01, r * .14, r * .2); g.restore(); g.beginPath(); g.ellipse(cx + r * .38, cy - r * .34, r * .07, r * .05, .6, 0, TAU); g.fill(); };
    if (v === 2){ glass(() => { g.beginPath(); g.arc(0, 0, .5, 0, TAU); g.closePath(); }, 0, 0, .5); for (const [x, y, r] of [[.56, -.5, .13], [-.6, .46, .1], [.62, .44, .07]]) glass(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.closePath(); }, x, y, r); return; }
    glass(() => { g.beginPath(); g.moveTo(0, -.9); g.bezierCurveTo(.13, -.5, .56, -.14, .56, .24); g.bezierCurveTo(.56, .62, .28, .78, 0, .78); g.bezierCurveTo(-.28, .78, -.56, .62, -.56, .24); g.bezierCurveTo(-.56, -.14, -.13, -.5, 0, -.9); g.closePath(); }, 0, .24, .56); },
};

SHAPES.shine = (g, v) => { const h = g.createRadialGradient(0, 0, 0, 0, 0, .62); h.addColorStop(0, 'rgba(255,252,240,.95)'); h.addColorStop(.3, 'rgba(255,246,222,.4)'); h.addColorStop(1, 'rgba(255,246,222,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, 0, .62, 0, TAU); g.fill(); spark(g, 0, 0, v === 1 ? .78 : .98, '#fffdf4'); if (v === 2) spark(g, .46, -.42, .3, '#fff'); };

// ───────────────────────── the ten spirits ─────────────────────────
// glow: inner, outer. wave: how far (× width), how many curves along the body, cycles per second. reach: how far the outer light spreads.
// lift: outer light shifts up (−) or sinks (+). flick: how much the light trembles. thing: the motif: how many at once, how often per second, seconds alive,
// size and speed in shoulder-widths, where it begins, and path: how it moves. gesture: the light each spirit draws in its own way (GESTURE below).
// Hayeon: the elements should move differently. Wood grows, slowly, up and out. Fire trembles and pours light. Earth sits low and barely moves.
// Metal is still, then quick and exact. Water never stops flowing.
export const SPIRITS = {
  甲: { motif: 'Pine sprig (소나무)', feel: 'branches slowly growing up and out', glow: [{ h: 132, s: 72, l: 60 }, { h: 158, s: 70, l: 46 }], wave: [.012, 1.2, .07], reach: 1.36, lift: -.05, breathe: .012,
        thing: { path: 'branch', shape: 'pine', max: 8, rate: .75, life: [6, 9], size: [.24, .38], vy: [-.2, -.11], sway: .03, spin: .03, from: 'shoulders' } },
  乙: { motif: 'Plum blossom (매화)', feel: 'vines winding, petals turning round the body', glow: [{ h: 340, s: 86, l: 80 }, { h: 110, s: 62, l: 70 }], wave: [.022, 2.6, .16], reach: 1.32, lift: -.02, breathe: .018,
        thing: { path: 'spiral', shape: 'blossom', max: 12, rate: 1.6, life: [6, 9], size: [.13, .24], vy: [-.2, -.09], sway: .05, spin: .75, from: 'around' } },
  丙: { motif: 'The round sun (일월오봉도의 해)', feel: 'great rays pouring out, slowly breathing', glow: [{ h: 40, s: 98, l: 66 }, { h: 16, s: 92, l: 58 }], wave: [.012, 1.1, .1], reach: 1.66, lift: -.03, breathe: .04, flick: .05,
        thing: { path: 'radiate', shape: 'sun', max: 3, rate: .28, life: [8, 11], size: [.2, .34], vy: [-.09, -.05], sway: .02, spin: 0, from: 'head' } },
  丁: { motif: 'Silk lantern and stars (청사초롱)', feel: 'small flames licking, the light trembling', glow: [{ h: 26, s: 96, l: 70 }, { h: 348, s: 82, l: 62 }], wave: [.02, 3.4, .55], reach: 1.22, lift: -.02, breathe: .03, flick: .24,
        thing: { path: 'hover', shape: 'lantern', max: 7, rate: .8, life: [6, 9], size: [.2, .3], vy: [-.1, -.05], sway: .06, spin: .1, from: 'hands', tilt: .16 } },
  戊: { motif: 'Five peaks (오봉)', feel: 'heavy and low, ridges rising almost too slowly to see', glow: [{ h: 40, s: 84, l: 58 }, { h: 26, s: 68, l: 42 }], wave: [.005, .8, .03], reach: 1.4, lift: .1, breathe: .008,
        thing: { path: 'settle', shape: 'peaks', max: 5, rate: .5, life: [8, 12], size: [.34, .52], vy: [-.09, -.04], sway: .01, spin: 0, from: 'low', tilt: 0 } },
  己: { motif: 'Dandelion seed (민들레 홀씨)', feel: 'soft and wide, dust and seeds carried sideways', glow: [{ h: 50, s: 88, l: 76 }, { h: 74, s: 58, l: 62 }], wave: [.014, 1.6, .09], reach: 1.34, lift: .04, breathe: .012,
        thing: { path: 'drift', shape: 'seed', max: 12, rate: 1.6, life: [6, 9], size: [.16, .27], vy: [-.05, -.015], vx: [.1, .24], sway: .1, spin: .22, from: 'around', tilt: .4 } },
  庚: { motif: 'Shiny coin (엽전)', feel: 'still, then a clean quick stroke of light', glow: [{ h: 208, s: 34, l: 86 }, { h: 216, s: 26, l: 60 }], wave: [.003, 1, .04], reach: 1.2, lift: 0, breathe: .004,
        thing: { path: 'snap', shape: 'coin', max: 7, rate: .8, life: [5, 7.5], size: [.14, .23], vy: [-.17, -.09], sway: 0, spin: 0, flip: 2.2, from: 'shoulders' } },
  辛: { motif: 'Cut jewel (노리개 구슬)', feel: 'points of colour flashing and gone', glow: [{ h: 190, s: 80, l: 86 }, { h: 288, s: 72, l: 80 }], wave: [.008, 2.2, .12], reach: 1.26, lift: -.02, breathe: .01, shimmer: 26,
        thing: { path: 'pop', shape: 'gem', max: 9, rate: 1.4, life: [2.4, 4], size: [.1, .2], vy: [0, 0], sway: 0, spin: .2, twinkle: 1, from: 'around' } },
  壬: { motif: 'Scallop waves (물결문)', feel: 'big ribbons of water sweeping round the body', glow: [{ h: 200, s: 92, l: 62 }, { h: 226, s: 84, l: 54 }], wave: [.04, 1.6, .2], reach: 1.52, lift: .02, breathe: .022,
        thing: { path: 'orbit', shape: 'wave', max: 6, rate: .6, life: [7, 10], size: [.28, .44], vy: [0, 0], sway: 0, spin: 0, from: 'around', tilt: .2 } },
  // before any spirit is known: pearl light and small stars, the same for every person
  neutral: { motif: 'Shimmer', feel: 'pale light, not yet anyone in particular', glow: [{ h: 44, s: 40, l: 92 }, { h: 214, s: 44, l: 84 }], wave: [.014, 1.8, .13], reach: 1.26, lift: -.02, breathe: .018,
        thing: { path: 'pop', shape: 'shine', max: 12, rate: 3.2, life: [1.4, 3], size: [.08, .19], vy: [0, 0], sway: 0, spin: .25, twinkle: 1, from: 'around' } },
  癸: { motif: 'Dewdrops (이슬)', feel: 'fine rain falling and rings opening on the ground', glow: [{ h: 196, s: 76, l: 80 }, { h: 214, s: 60, l: 66 }], wave: [.012, 2, .08], reach: 1.32, lift: .06, breathe: .012,
        thing: { path: 'fall', shape: 'drop', max: 10, rate: 1.5, life: [3, 5], size: [.09, .17], vy: [.12, .22], sway: .02, spin: 0, from: 'above' } },
};

// ───────────────────────── each spirit's own light ─────────────────────────
// Drawn with the glow, so it stays soft, and the face is cleared out of it afterwards. About 10 to 30 strokes a person.
const ease = u => u * u * (3 - 2 * u), line = (g, c, a, w) => { g.strokeStyle = hsla(c, a); g.lineWidth = w; };
// light, not a drawn line: a wide faint stroke with a thin bright one inside it
function ray(g, style, styleWide, w, path){ g.strokeStyle = styleWide; g.lineWidth = w * 3.4; path(); g.stroke(); g.strokeStyle = style; g.lineWidth = w; g.stroke(); }
// a stroke that fades out along its length
function fadeAlong(g, x0, y0, x1, y1, c, a){ const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, hsla(c, a)); gr.addColorStop(1, hsla(c, 0)); return gr; }
const GESTURE = {
  // limbs growing out of the shoulders, up and to both sides, thinning as they go, then giving way to the next
  甲(g, B, S, t, ph, k){
    const bw = B.bw; g.lineCap = 'round';
    for (let i = 0; i < 6; i++){
      const side = i % 2 ? 1 : -1, tier = i >> 1, u = (t * .12 + i * .17 + ph) % 1, grow = ease(Math.min(1, u / .6)), fade = Math.min(1, (1 - u) / .25) * k, a = -Math.PI / 2 + side * (.5 + tier * .42), x0 = B.torso.x + side * bw * .45, y0 = B.torso.y - bw * (.42 - tier * .1), L = bw * (1.55 - tier * .2) * grow;
      if (L < 1) continue; const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, mx = x0 + Math.cos(a) * L * .5 + side * bw * .16, my = y0 + Math.sin(a) * L * .5 + bw * .1;
      const main = () => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); };
      ray(g, fadeAlong(g, x0, y0, x1, y1, S.glow[0], .75 * fade), fadeAlong(g, x0, y0, x1, y1, S.glow[1], .2 * fade), bw * .022, main);
      for (const [at, d] of [[.45, .8], [.72, -.7]]){ if (grow < at + .15) continue; const f = Math.min(1, (grow - at - .15) / .3), px = x0 + (x1 - x0) * at + side * bw * .1, py = y0 + (y1 - y0) * at + bw * .06, q = a + d * side, sx = px + Math.cos(q) * L * .3 * f, sy = py + Math.sin(q) * L * .3 * f; ray(g, fadeAlong(g, px, py, sx, sy, S.glow[0], .6 * fade), fadeAlong(g, px, py, sx, sy, S.glow[1], .14 * fade), bw * .014, () => { g.beginPath(); g.moveTo(px, py); g.lineTo(sx, sy); }); }
    }
  },
  // two thin vines climbing the sides of the body
  乙(g, B, S, t, ph, k){
    const bw = B.bw; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const side of [-1, 1]){ const grow = ease(Math.min(1, ((t * .1 + ph + (side > 0 ? .5 : 0)) % 1) / .7)), x0 = B.torso.x, y0 = B.torso.y + bw, y1 = y0 - bw * 2.7 * grow;
      ray(g, fadeAlong(g, x0, y0, x0, y1, S.glow[1], .72 * k), fadeAlong(g, x0, y0, x0, y1, S.glow[0], .18 * k), bw * .016, () => { g.beginPath(); for (let i = 0; i <= 18; i++){ const v = i / 18 * grow, x = B.torso.x + side * bw * (.74 + Math.sin(v * 13 + t * .7 + ph * 6) * .17), y = B.torso.y + bw * .95 - v * bw * 2.7; i ? g.lineTo(x, y) : g.moveTo(x, y); } }); }
  },
  // long soft rays pouring out from behind the head, reaching and drawing back
  丙(g, B, S, t, ph, k){
    const bw = B.bw; g.lineCap = 'round';
    for (let i = 0; i < 16; i++){ const a = i / 16 * TAU + t * .05, reach = .7 + .4 * Math.sin(t * .75 + i * 2.4 + ph * 6), r0 = bw * .7, r1 = r0 + bw * reach * (i % 2 ? 1 : 1.7), x0 = B.head.x + Math.cos(a) * r0, y0 = B.head.y + Math.sin(a) * r0, x1 = B.head.x + Math.cos(a) * r1, y1 = B.head.y + Math.sin(a) * r1, A = (.3 + reach * .3) * k;
      ray(g, fadeAlong(g, x0, y0, x1, y1, S.glow[0], A), fadeAlong(g, x0, y0, x1, y1, S.glow[1], A * .3), bw * (i % 2 ? .012 : .024), () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); }); }
  },
  // little tongues of flame at the hands and in front of the chest, quick and uneven
  丁(g, B, S, t, ph, k){
    const bw = B.bw, spots = (B.hands.length ? B.hands : [{ x: B.torso.x - bw * .7, y: B.torso.y + bw * .7 }, { x: B.torso.x + bw * .7, y: B.torso.y + bw * .7 }]).concat({ x: B.torso.x, y: B.torso.y + bw * .35 });
    spots.forEach((q, n) => { for (let i = 0; i < 3; i++){ const j = n * 3 + i, lick = .5 + .5 * Math.sin(t * (9 + i * 3.1) + j * 2.3 + ph * 9), h = bw * (.16 + lick * .26), w = bw * (.05 + lick * .03), x = q.x + (i - 1) * bw * .1 + Math.sin(t * 7 + j) * bw * .02, gr = g.createLinearGradient(x, q.y, x, q.y - h); gr.addColorStop(0, hsla(S.glow[0], (.5 + lick * .4) * k)); gr.addColorStop(1, hsla(S.glow[1], 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(x, q.y - h); g.quadraticCurveTo(x + w, q.y - h * .3, x, q.y); g.quadraticCurveTo(x - w, q.y - h * .3, x, q.y - h); g.fill(); } });
  },
  // soft ridges banked up round the feet, moving almost not at all
  戊(g, B, S, t, ph, k){
    const bw = B.bw; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let r = 0; r < 3; r++){ const y = B.torso.y + bw * (1.5 - r * .28) - Math.sin(t * .1 + r + ph * 6) * bw * .08, H = bw * (.34 + r * .1), x0 = B.torso.x - bw * 2, x1 = B.torso.x + bw * 2, fade = c => { const gr = g.createLinearGradient(x0, y, x1, y), A = (.55 - r * .12) * k; gr.addColorStop(0, hsla(c, 0)); gr.addColorStop(.5, hsla(c, A)); gr.addColorStop(1, hsla(c, 0)); return gr; };
      ray(g, fade(S.glow[0]), fade(S.glow[1]), bw * .022, () => { g.beginPath(); for (let i = 0; i <= 8; i++){ const x = x0 + i * bw * .5, y1 = y - Math.abs(Math.sin(i * 1.7 + r * 2 + ph * 5)) * H; i ? g.lineTo(x, y1) : g.moveTo(x, y1); } }); }
  },
  // soft wisps of dust carried across the waist and knees
  己(g, B, S, t, ph, k){
    const bw = B.bw; g.lineCap = 'round';
    for (let i = 0; i < 5; i++){ const u = (t * .055 + i * .23 + ph) % 1, x = B.torso.x + (u - .5) * bw * 4, y = B.torso.y + bw * (.25 + i * .3) + Math.sin(u * 9 + i) * bw * .06, a = Math.sin(u * Math.PI) * .5 * k; ray(g, hsla(S.glow[i % 2], a), hsla(S.glow[i % 2], a * .2), bw * .022, () => { g.beginPath(); g.moveTo(x - bw * .42, y); g.quadraticCurveTo(x, y - bw * .1, x + bw * .42, y + bw * .03); }); }
  },
  // nothing, then one clean stroke round the body, like a blade catching the light
  庚(g, B, S, t, ph, k){
    const bw = B.bw, u = (t / 2.6 + ph) % 1; if (u > .22) return; const v = ease(u / .22), a0 = -2.7 + v * 3.2, a = Math.sin(v * Math.PI) * k;
    g.lineCap = 'round'; ray(g, hsla(S.glow[0], a), hsla(S.glow[1], a * .3), bw * .02, () => { g.beginPath(); g.ellipse(B.torso.x, B.torso.y - bw * .25, bw * 1.42, bw * 1.72, 0, a0, a0 + 1.05); });
  },
  // sharp points of colour that flash at places round the body
  辛(g, B, S, t, ph, k){
    const bw = B.bw; g.lineCap = 'round';
    for (let i = 0; i < 7; i++){ const q = Math.pow(Math.max(0, Math.sin(t * (1.1 + i * .23) + i * 2.1 + ph * 9)), 8); if (q < .05) continue; const a = i / 7 * TAU + ph * 6, x = B.torso.x + Math.cos(a) * bw * 1.2, y = B.torso.y - bw * .3 + Math.sin(a) * bw * 1.5, r = bw * .32 * q; g.strokeStyle = `hsla(${(i * 51 + t * 40) % 360},90%,76%,${q * k})`; g.lineWidth = bw * .022; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); }
  },
  // long ribbons of water, always moving, fading at both ends
  壬(g, B, S, t, ph, k){
    const bw = B.bw; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let r = 0; r < 3; r++){ const base = B.torso.y + bw * (-.1 + r * .62), x0 = B.torso.x - bw * 1.9, x1 = B.torso.x + bw * 1.9, fade = (c, A) => { const gr = g.createLinearGradient(x0, base, x1, base); gr.addColorStop(0, hsla(c, 0)); gr.addColorStop(.5, hsla(c, A)); gr.addColorStop(1, hsla(c, 0)); return gr; };
      ray(g, fade(S.glow[0], .75 * k), fade(S.glow[1], .26 * k), bw * .03, () => { g.beginPath(); for (let i = 0; i <= 18; i++){ const u = i / 18, x = x0 + u * bw * 3.8, y = base + Math.sin(u * 7 + t * (1.25 + r * .2) + r * 2 + ph * 6) * bw * .16; i ? g.lineTo(x, y) : g.moveTo(x, y); } }); }
  },
  // fine rain falling past the body, rings opening at the feet
  癸(g, B, S, t, ph, k){
    const bw = B.bw, top = B.head.y - bw * 1.1, end = B.torso.y + bw * 1.7; g.lineCap = 'round';
    for (let i = 0; i < 12; i++){ const x = B.torso.x + ((i * .618 + ph) % 1 - .5) * bw * 3.1, u = (t * .62 + i * .37 + ph) % 1, y = top + (end - top) * u; g.strokeStyle = fadeAlong(g, x, y, x, y - bw * .34, S.glow[0], .7 * k * Math.min(1, (1 - u) * 5)); g.lineWidth = bw * .014; g.beginPath(); g.moveTo(x, y - bw * .34); g.lineTo(x, y); g.stroke(); }
    for (let i = 0; i < 3; i++){ const u = (t * .3 + i / 3 + ph) % 1, x = B.torso.x + Math.sin(i * 2.4 + Math.floor(t * .3 + i / 3)) * bw * 1.1; line(g, S.glow[1], (1 - u) * .6 * k, bw * .016); g.beginPath(); g.ellipse(x, end, bw * (.1 + u * .5), bw * (.03 + u * .13), 0, 0, TAU); g.stroke(); }
  },
};

const VARIANTS = 3, SPRITE = 256, LIGHT = 96, SHEEN_FRAMES = 6;
const sprites = new Map();
/** the drawing, a blurred bright copy (it breathes) and frames of a band of light crossing it. Made once, on first use. */
function spriteFor(shape, v){
  const key = shape + v; if (sprites.has(key)) return sprites.get(key);
  const c = document.createElement('canvas'); c.width = c.height = SPRITE; const g = c.getContext('2d');
  g.translate(SPRITE / 2, SPRITE / 2); g.scale(SPRITE / 2.3, SPRITE / 2.3); SHAPES[shape](g, v);
  const bloom = document.createElement('canvas'); bloom.width = bloom.height = LIGHT; const bg = bloom.getContext('2d'); bg.filter = `blur(${LIGHT * .035}px) brightness(1.25) saturate(1.2)`; bg.drawImage(c, 0, 0, LIGHT, LIGHT);
  const sheen = []; for (let f = 0; f < SHEEN_FRAMES; f++){
    const sc = document.createElement('canvas'); sc.width = sc.height = LIGHT; const sg = sc.getContext('2d'); sg.drawImage(c, 0, 0, LIGHT, LIGHT); sg.globalCompositeOperation = 'source-in';
    const u = (f + .5) / SHEEN_FRAMES, p = -.3 + u * 1.6, gr = sg.createLinearGradient(LIGHT * (p - .28), LIGHT * (p - .28) * .6, LIGHT * (p + .28), LIGHT * (p + .28) * .6);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, LIGHT, LIGHT); sheen.push(sc);
  }
  const out = { c, bloom, sheen }; sprites.set(key, out); return out;
}
const halos = new Map();
function haloFor(c){ const k = `${c.h}_${c.s}_${c.l}`; if (halos.has(k)) return halos.get(k); const h = document.createElement('canvas'); h.width = h.height = 64; const g = h.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, hsla(c, .9, 8)); gr.addColorStop(.42, hsla(c, .38)); gr.addColorStop(1, hsla(c, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); halos.set(k, h); return h; }
let maskSprite = null;
function faceMask(){ if (maskSprite) return maskSprite; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48); gr.addColorStop(0, 'rgba(0,0,0,.94)'); gr.addColorStop(.56, 'rgba(0,0,0,.86)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 96, 96); return maskSprite = c; }
let twinkleSprite = null;
function twinkle(){ if (twinkleSprite) return twinkleSprite; const t = document.createElement('canvas'); t.width = t.height = 48; const g = t.getContext('2d'); g.translate(24, 24); const h = g.createRadialGradient(0, 0, 0, 0, 0, 12); h.addColorStop(0, 'rgba(255,255,255,.9)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.fillRect(-12, -12, 24, 24); spark(g, 0, 0, 23, '#fff'); return twinkleSprite = t; }

export class SoftAura {
  constructor(){ this.bodies = new Map(); this.things = []; }

  /** another object soon (the reveal, two people embracing) */
  burst(id, n = 1){ const b = this.bodies.get(id); if (b) b.extra = Math.min(6, (b.extra || 0) + n); }

  _body(id, w, h){
    let b = this.bodies.get(id);
    if (!b || b.w !== w || b.h !== h){
      const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
      const [m, mg] = mk(), [a, ag] = mk(), [o, og] = mk(), [e, eg] = mk(), wave = [mk(), mk(), mk()];
      b = { w, h, m, mg, a, ag, o, og, e, eg, wave, img: mg.createImageData(w, h), phase: Math.random() * TAU, acc: 0, extra: b ? b.extra : 3 }; this.bodies.set(id, b);
    }
    return b;
  }
  // the outline, blurred and coloured, held back from the body so the person stays clear
  _paint(b, mask, slot, S, shift){
    const { w, h } = b, px = b.img.data, d = mask.data;
    for (let i = 0; i < w * h; i++){ px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255; px[i * 4 + 3] = d[i] === slot ? 255 : 0; }
    b.mg.putImageData(b.img, 0, 0);
    // a slightly softened copy to hold the light off the body: a hard copy here is what makes stair-steps
    b.eg.clearRect(0, 0, w, h); b.eg.filter = `blur(${Math.max(1, w * .014)}px)`; b.eg.drawImage(b.m, 0, 0); b.eg.filter = 'none';
    const tint = (g, blur, c, hold) => {
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.filter = `blur(${blur}px)`; g.drawImage(b.m, 0, 0); g.filter = 'none';
      g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out'; g.globalAlpha = hold; g.drawImage(b.e, 0, 0); g.globalAlpha = 1;
    };
    const hue = c => ({ ...c, h: c.h + shift });
    tint(b.ag, Math.max(2, w * .04), hsla(hue(S.glow[0])), .8);
    tint(b.og, Math.max(4, w * .1), hsla(hue(S.glow[1])), .9);
  }
  // shift each row of the small image along a slow wave, then enlarge it once: this is the swaying, with no seams
  _sway(ctx, b, i, src, R, cx, cy, scale, S, t, phase, alpha){
    const [cv, g] = b.wave[i], [amp, curves, speed] = S.wave, { w, h } = b, A = amp * w;
    g.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4){ const u = y / h, dx = Math.sin(u * curves * TAU + t * speed * TAU + phase) * A + Math.sin(u * curves * 2.3 * TAU - t * speed * 1.7 * TAU + phase) * A * .35; g.drawImage(src, 0, y, w, 4, dx, y, w, 4); }
    ctx.globalAlpha = alpha; ctx.drawImage(cv, cx - (cx - R.x) * scale, cy - (cy - R.y) * scale, R.w * scale, R.h * scale);
  }
  _spawn(item, S, B){
    const T = S.thing, { bw, head, torso, hands } = B; let x, y;
    switch (T.from){
      case 'shoulders': x = torso.x + rnd(-.85, .85) * bw; y = torso.y - rnd(.1, .7) * bw; break;
      case 'head': x = head.x + rnd(-1, 1) * bw; y = head.y + rnd(-.4, .4) * bw; break;
      case 'hands': { const h = hands.length ? hands[Math.floor(Math.random() * hands.length)] : { x: torso.x + rnd(-1, 1) * bw, y: torso.y + bw * .6 }; x = h.x + rnd(-.25, .25) * bw; y = h.y + rnd(-.25, .1) * bw; break; }
      case 'low': x = torso.x + (Math.random() < .5 ? -1 : 1) * rnd(.62, 1.05) * bw; y = torso.y + rnd(-.1, .6) * bw; break;
      case 'above': x = torso.x + rnd(-1.05, 1.05) * bw; y = head.y - rnd(.2, .8) * bw; break;
      default: { const a = rnd(0, TAU), r = rnd(.85, 1.35) * bw; x = torso.x + Math.cos(a) * r; y = torso.y - bw * .1 + Math.sin(a) * r * 1.15; }
    }
    if (Math.hypot(x - head.x, y - head.y) < bw * .5) x += (x < head.x ? -1 : 1) * bw * .6;   // never starts on the face
    const motion = {};
    if (T.path === 'branch'){ const side = Math.random() < .5 ? -1 : 1, a = -Math.PI / 2 + side * rnd(.45, 1.5); x = torso.x + side * bw * .42; y = torso.y - bw * .4; Object.assign(motion, { x0: x, y0: y, dirA: a, dist: rnd(1.25, 2) * bw, rotBase: a + Math.PI / 2 }); }
    if (T.path === 'spiral') Object.assign(motion, { th: rnd(0, TAU), turns: rnd(.7, 1.3) * (Math.random() < .5 ? -1 : 1), climb: rnd(1.9, 2.6) * bw, rr: rnd(.85, 1.25) * bw, y0: torso.y + rnd(.5, 1) * bw });
    // rays leave the head and stay on screen: a head near the top of the picture sends them out sideways
    if (T.path === 'radiate'){ const dist = rnd(1.3, 2) * bw, sc = item.screen; let a = rnd(-2.7, -.45); if (sc) for (let i = 0; i < 6; i++){ const ex = head.x + Math.cos(a) * dist, ey = head.y + Math.sin(a) * dist; if (ex > 0 && ex < sc.w && ey > bw * .2 && ey < sc.h) break; a = i < 3 ? rnd(-2.7, -.45) : (Math.random() < .5 ? rnd(-.45, .2) : rnd(-3.34, -2.7)); } Object.assign(motion, { x0: head.x, y0: head.y, dirA: a, dist }); x = head.x; y = head.y; }
    if (T.path === 'settle') Object.assign(motion, { y0: y + bw * .55, rise: rnd(.55, .95) * bw });
    if (T.path === 'drift'){ const d = Math.random() < .5 ? -1 : 1; Object.assign(motion, { driftDir: d }); x = torso.x - d * rnd(.7, 1.5) * bw; y = torso.y + rnd(-.2, 1.2) * bw; }
    if (T.path === 'snap') Object.assign(motion, { y0: y, step: rnd(.28, .42) * bw, hop: rnd(.9, 1.5) });
    if (T.path === 'orbit') Object.assign(motion, { th: rnd(0, TAU), w: rnd(.28, .42) * (Math.random() < .5 ? -1 : 1), yOff: rnd(-.2, .9) * bw });
    if (T.path === 'fall') Object.assign(motion, { acc: rnd(.5, .85) * bw });
    this.things.push({ id: item.id, S, x, y, vy: rnd(T.vy[0], T.vy[1]) * bw, vx: T.vx ? rnd(T.vx[0], T.vx[1]) * bw : 0, sway: T.sway * bw * rnd(.6, 1.2), swayF: rnd(.25, .5), ph: rnd(0, TAU), t: 0, life: rnd(T.life[0], T.life[1]), size: rnd(T.size[0], T.size[1]) * bw, rot: T.spin || T.tilt ? rnd(-1, 1) * (T.tilt ?? .5) : 0, spin: (T.spin || 0) * (Math.random() < .5 ? -1 : 1), v: Math.floor(Math.random() * VARIANTS), flip: T.flip ? rnd(0, TAU) : null,
      m: motion, sheenRate: rnd(.2, .34), glints: [0, 1, 2].map(() => ({ x: rnd(-.62, .62), y: rnd(-.62, .62), f: rnd(.5, 1.1), p: rnd(0, TAU) })) });
  }
  /**
   * items: [{ id, stem, k 0–1, boost 0–1, present, mask {w,h,data}, slot, rect {x,y,w,h}, body {bw, head, torso, hands: [] } }]
   * call with the canvas already showing the camera.
   */
  draw(ctx, items, dt, t, glow = null, faces = null, gain = 1){
    // every face in the frame stays clear of light and objects, or the photos look wrong (Hayeon)
    const clear = (faces || items.map(i => ({ x: i.body.head.x, y: i.body.head.y, r: i.body.faceR || i.body.bw * .42 }))).map(f => ({ x: f.x, y: f.y, r: f.r * 1.3 })), bodyOf = new Map(items.map(i => [i.id, i.body]));
    // the blur is drawn on its own small canvas when there is one (the browser enlarges and blends it): a glow needs no
    // sharpness, and drawing it into the full-size picture cost 290 ms a frame
    const L = glow || ctx; L.save(); L.imageSmoothingEnabled = true; L.imageSmoothingQuality = 'low'; L.globalCompositeOperation = glow ? 'lighter' : 'screen';
    for (const it of items){
      const S = SPIRITS[it.stem]; if (!S || !it.mask.w) continue;
      const b = this._body(it.id, it.mask.w, it.mask.h), shift = S.shimmer ? Math.sin(t * .45 + b.phase) * S.shimmer : 0;
      if (it.present && t - (b.paintedAt ?? -9) >= 1 / 14){ b.paintedAt = t; this._paint(b, it.mask, it.slot, S, shift); }   // the outline changes slowly; the sway runs every frame
      const B = it.body, cx = B.torso.x, cy = B.torso.y, br = 1 + Math.sin(t * .55 + b.phase) * S.breathe, up = 1 + it.boost * .14, K = it.k * (.86 + .14 * Math.sin(t * .9 + b.phase * 2)) * (S.flick ? 1 + S.flick * (Math.sin(t * 17 + b.phase) * .55 + Math.sin(t * 29 + b.phase * 3) * .45) : 1);   // 웅웅: the light swells and eases
      this._sway(L, b, 0, b.a, it.rect, cx, cy, 1.02 * br, S, t, b.phase, K);
      this._sway(L, b, 1, b.o, it.rect, cx, cy + S.lift * B.bw * 2, (1 + (S.reach - 1) * .45) * br * up, S, t * .8, b.phase + 1.1, K);
      this._sway(L, b, 2, b.o, it.rect, cx, cy + S.lift * B.bw * 4, S.reach * br * up, S, t * .6, b.phase + 2.3, .7 * K);
      if (it.k > .03 && GESTURE[it.stem]){ L.save(); L.globalAlpha = 1; GESTURE[it.stem](L, B, S, t, b.phase / TAU, it.k * (it.present ? 1 : .5)); L.restore(); }
    }
    L.restore();
    ctx.save();
    // new objects
    for (const it of items){
      const S = SPIRITS[it.stem]; if (!S || !it.present || it.k < .3) continue;
      const b = this.bodies.get(it.id); if (!b) continue; const T = S.thing, here = this.things.reduce((n, o) => n + (o.id === it.id ? 1 : 0), 0);
      b.acc += dt * T.rate * (1 + it.boost * 1.2);
      while ((b.acc >= 1 || b.extra > 0) && here + (b.spawned || 0) < T.max + it.boost * 4){ if (b.extra > 0) b.extra--; else b.acc -= 1; this._spawn(it, S, it.body); b.spawned = (b.spawned || 0) + 1; }
      b.acc = Math.min(b.acc, 1.5); b.spawned = 0;
    }
    // everything afloat
    const alive = new Set(items.filter(i => i.present).map(i => i.id));
    for (let i = this.things.length - 1; i >= 0; i--){
      const o = this.things[i]; o.t += dt; if (o.t >= o.life){ this.things.splice(i, 1); continue; }
      o.rot += o.spin * dt;
      const u = o.t / o.life, gone = alive.has(o.id) ? 1 : Math.max(0, 1 - (o.gone = (o.gone || 0) + dt) / 1.2), P = o.S.thing.path, m = o.m, B = bodyOf.get(o.id);
      // how each kind of thing moves
      if (P === 'branch' || P === 'radiate'){ const go = ease(Math.min(1, u / (P === 'branch' ? .55 : .9))) * m.dist; o.x = m.x0 + Math.cos(m.dirA) * go; o.y = m.y0 + Math.sin(m.dirA) * go; if (P === 'branch') o.rot = m.rotBase + Math.sin(t * .6 + o.ph) * .06; }
      else if (P === 'spiral' && B){ const th = m.th + u * TAU * m.turns; o.x = B.torso.x + Math.cos(th) * m.rr; o.y = m.y0 - u * m.climb + Math.sin(th) * m.rr * .16; }
      else if (P === 'settle'){ o.y = m.y0 - (1 - Math.exp(-u * 5)) * m.rise; }
      else if (P === 'drift'){ o.x += m.driftDir * o.vx * dt; o.y += o.vy * dt; }
      else if (P === 'snap'){ const n = o.t * m.hop, f = n - Math.floor(n); o.y = m.y0 - (Math.floor(n) + ease(Math.min(1, f / .22))) * m.step; }
      else if (P === 'orbit' && B){ const th = m.th + o.t * m.w * TAU; o.x = B.torso.x + Math.cos(th) * B.bw * 1.5; o.y = B.torso.y + m.yOff + Math.sin(th) * B.bw * .45; }
      else if (P === 'fall'){ o.vy += m.acc * dt; o.y += o.vy * dt; }
      else if (P === 'hover'){ o.y += o.vy * dt; o.x += Math.sin(t * 13 + o.ph) * o.size * .012; }
      else if (P !== 'pop' && P !== 'spiral' && P !== 'orbit'){ o.y += o.vy * dt; o.x += o.vx * dt; }
      let a = Math.min(1, u / .24) * Math.min(1, (1 - u) / .36) * gone;
      if (o.S.thing.twinkle) a *= .62 + .38 * Math.sin(t * 2.6 + o.ph);
      if (P === 'hover') a *= .8 + .2 * Math.sin(t * 11 + o.ph * 3);
      if (a <= .01) continue;
      const s = o.size * (.72 + .28 * Math.min(1, u / .3)), x = o.x + Math.sin(t * o.swayF * TAU + o.ph) * o.sway, art = spriteFor(o.S.thing.shape, o.v);
      // nothing crosses a face
      for (const f of clear){ const d = Math.hypot(x - f.x, o.y - f.y); a *= clamp((d - f.r - s * .35) / (f.r * .5 + s * .5), 0, 1); if (a <= .01) break; }
      if (a <= .01) continue;
      // light that lives on the object: a halo that breathes, a bright copy that swells, a band that crosses, small stars
      const pulse = .5 + .5 * Math.sin(t * 1.5 + o.ph), halo = s * (1.75 + pulse * .55), HL = glow || ctx;
      HL.save(); HL.globalCompositeOperation = glow ? 'lighter' : 'screen'; HL.globalAlpha = a * (.34 + pulse * .4); HL.drawImage(haloFor(o.S.glow[0]), x - halo, o.y - halo, halo * 2, halo * 2); HL.restore();
      const wob = 1 + Math.sin(t * 1.1 + o.ph) * .022;
      ctx.save(); ctx.translate(x, o.y); ctx.rotate(o.rot); if (o.flip != null) ctx.scale(Math.max(.14, Math.abs(Math.cos(o.flip + t * o.S.thing.flip))), 1); ctx.scale(wob, 2 - wob);
      ctx.globalAlpha = a * .97; ctx.drawImage(art.c, -s, -s, s * 2, s * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * (.1 + pulse * .28); ctx.drawImage(art.bloom, -s, -s, s * 2, s * 2);
      const sw = (t * o.sheenRate + o.ph) % 1; if (sw < .5){ ctx.globalAlpha = a * .8 * Math.sin(sw / .5 * Math.PI); ctx.drawImage(art.sheen[Math.min(SHEEN_FRAMES - 1, Math.floor(sw / .5 * SHEEN_FRAMES))], -s, -s, s * 2, s * 2); }
      for (const G of o.glints){ const q = Math.pow(Math.max(0, Math.sin(t * G.f * TAU * .5 + G.p)), 10); if (q < .04) continue; const r = s * (.1 + q * .3); ctx.globalAlpha = a * q; ctx.drawImage(twinkle(), G.x * s - r, G.y * s - r, r * 2, r * 2); }
      ctx.restore();
    }
    ctx.restore();
    // and the light is cleared off every face: it has to stay a person in the picture
    // A lit room swallows light that looks fine on the dark simulation: laying the small glow layer over itself is nearly free
    if (glow) for (let i = 1; i < gain; i++){ glow.save(); glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalCompositeOperation = 'lighter'; glow.drawImage(glow.canvas, 0, 0); glow.restore(); }
    if (glow){ glow.save(); glow.globalCompositeOperation = 'destination-out'; for (const f of clear){ const R = f.r * 1.75; glow.drawImage(faceMask(), f.x - R, f.y - R, R * 2, R * 2); } glow.restore(); }
    for (const id of this.bodies.keys()) if (!items.some(i => i.id === id)) this.bodies.delete(id);
  }
}
