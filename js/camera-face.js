// CLOSER Version NEW — the element face, copied verbatim from design/version-new/world-proto.html (the world's characters wear it as
// their face; the camera shows it as a halo behind the visitor's head), so the two screens share one picture of each spirit.
// drawElementFace(g, stem, x, y, r, t, alpha): the day stem's element where a face would be (or as a halo behind a head).
// Fine, soft particles only. r ≈ the face radius in px.
export const FACE_SPRITES = new Map();
export function faceSprite(h, s, l) {   // a soft round dot, cached per colour; no hard edge
  const k = h + ',' + s + ',' + l; if (FACE_SPRITES.has(k)) return FACE_SPRITES.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, `hsla(${h},${s}%,${l}%,1)`); gr.addColorStop(.28, `hsla(${h},${s}%,${l}%,.75)`); gr.addColorStop(1, `hsla(${h},${s}%,${l}%,0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 48, 48); FACE_SPRITES.set(k, c); return c;
}
export function faceDot(g, c, x, y, r, a) { if (a <= 0 || r <= 0) return; const k = g.globalAlpha; g.globalAlpha = k * Math.min(1, a); g.drawImage(faceSprite(c[0], c[1], c[2]), x - r, y - r, r * 2, r * 2); g.globalAlpha = k; }
export const FACE_COL = { '甲': [158, 52, 46], '乙': [96, 52, 58], '丙': [8, 84, 60], '丁': [26, 92, 64], '戊': [40, 86, 56], '己': [46, 78, 64], '庚': [212, 30, 62], '辛': [336, 40, 80], '壬': [210, 72, 44], '癸': [192, 62, 70] };
export function drawElementFace(g, stem, x, y, r, t, alpha = 1) {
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
