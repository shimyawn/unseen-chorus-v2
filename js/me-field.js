// 氣色 — the phone's ground (7 Dec, Hayeon: "배경이 그라데이션 동그라미들 있는 대기화면 느낌 … 배경색은 각 아우라색과 연관되게, 잘 어울리게").
// The same field as the work's waiting screen: a few huge soft washes, then orbs — a colour core, a ring of another colour, a soft
// edge, a small white heart — and fine grain. Before a reading it is grey (the world's grey crowd, "not yet"); after, it is painted
// in the visitor's own aura: the self's element for the ground and the big orbs, the element that feeds it (相生) for the rings,
// and one small accent of the element the self feeds. Drawn once per palette (no animation: a phone in a bright lobby).

const H = { wood: 146, fire: 8, earth: 40, metal: 228, water: 210 };
const FEED = { wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal' };      // who feeds whom (相生)
const CHILD = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const SAT = { wood: 52, fire: 72, earth: 70, metal: 34, water: 70 };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** palette for an element ('wood'…'water'), or null for the grey of "not yet" */
export function fieldPalette(el){
  if (!el) return { base: hsl(220, 8, 89), wash: [hsl(220, 6, 84), hsl(220, 10, 92), hsl(210, 8, 86)],
    orbs: [[hsl(220, 6, 70), hsl(220, 6, 80)], [hsl(220, 5, 76), hsl(220, 8, 86)], [hsl(220, 6, 66), hsl(220, 6, 78)]], accent: [hsl(220, 6, 74), hsl(220, 8, 84)] };
  const h = H[el], f = FEED[el], c = CHILD[el], s = SAT[el];
  return { base: hsl(h, s * .55, 87), wash: [hsl(h, s * .7, 76), hsl(H[f], SAT[f] * .6, 84), hsl(h, s * .45, 92)],
    orbs: [[hsl(h, s, 60), hsl(H[f], SAT[f] * .9, 70)], [hsl(h, s * .9, 66), hsl(h, s * .7, 80)], [hsl(H[f], SAT[f] * .9, 62), hsl(h, s * .6, 78)]],
    accent: [hsl(H[c], SAT[c], 58), hsl(H[c], SAT[c] * .6, 80)] };
}

function rand(seed){ let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0) / 4294967296); }

/** paints the field into the canvas (sized to its CSS box). seed keeps one visitor's layout the same every time. */
export function paintField(canvas, el, seed = 7, size = null){
  const dpr = size ? 1 : Math.min(1.5, devicePixelRatio || 1), w = size ? size[0] : (canvas.clientWidth || innerWidth), h = size ? size[1] : (canvas.clientHeight || innerHeight);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d'), P = fieldPalette(el), R = rand(seed); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = P.base; g.fillRect(0, 0, w, h);
  const blob = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  P.wash.forEach((c, i) => blob(w * [.1, .9, .6][i], h * [.18, .3, .8][i], Math.max(w, h) * [.55, .45, .6][i], c.replace(/[\d.]+\)$/, '.75)')));
  // orbs where the waiting screen has them: big ones low and high, small ones between; never behind the middle column's text
  const spots = [[.12, .1, .2, 0], [.86, .07, .12, 2], [.95, .34, .17, 1], [.06, .55, .13, 2], [.9, .66, .11, 1], [.18, .92, .24, 0], [.84, .93, .16, 3], [.55, .42, .07, 1]];
  for (const [x0, y0, r0, k] of spots){ const [core, ring] = k === 3 ? P.accent : P.orbs[k], x = (x0 + (R() - .5) * .06) * w, y = (y0 + (R() - .5) * .04) * h, r = r0 * w * (0.9 + R() * .25);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, core); gr.addColorStop(.42, core); gr.addColorStop(.72, ring); gr.addColorStop(1, ring.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (R() < .5){ g.strokeStyle = 'rgba(160,160,168,.22)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r * 1.18, 0, 7); g.stroke(); }   // the faint halo some have
    const hr = Math.max(2.5, r * .07), hg = g.createRadialGradient(x, y, 0, x, y, hr * 2.2); hg.addColorStop(0, 'rgba(255,255,255,.95)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hg; g.beginPath(); g.arc(x, y, hr * 2.2, 0, 7); g.fill(); }
  // fine grain, as on the 4K screen
  const W = canvas.width, Hh = canvas.height, img = g.getImageData(0, 0, W, Hh), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const n = (R() - .5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

/** the polaroid's own gradient (as in board ②: light core, the self's colour, then the hue turning on towards violet and pink at the corners) */
export function polaroidGradient(el){
  if (!el) return 'radial-gradient(60% 45% at 50% 42%, #F4F5F7 0%, #C9CDD3 45%, #A9AEB6 75%, #959AA3 100%)';
  const h = H[el], s = SAT[el];
  return `radial-gradient(60% 45% at 50% 42%, ${hsl(h, Math.min(95, s + 25), 82)} 0%, ${hsl(h, s + 10, 56)} 38%, ${hsl(h + 15, s, 40)} 62%, ${hsl(h + 60, s * .8, 46)} 85%, ${hsl(h + 115, s * .8, 58)} 100%)`;
}
