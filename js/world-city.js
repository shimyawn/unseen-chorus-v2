// The town, in ink: today's Seoul, drawn with the hand of a 군상화. Baked once onto the background, so its detail costs nothing while the piece runs.
// Hayeon approved this hand: keep it (git tag ink-style-1, reference/ink-style-approved.jpg). The subject may change, the line may not.
// Rules taken from looking at 청명상하도, 태평성시도 and Bruegel's Proverbs (VERSIONS.md, sixteenth pass):
//  · tone is made by how close the lines are, not by grey fills: rooftops and glass are ruled line by line
//  · three values: bare paper (streets, squares, the river), ruled roofs and walls, and a few blacks (pines, doorways)
//  · one high viewpoint and no vanishing point: every building slants the same way, and light comes from the upper left
//  · a line has pressure: it starts thin, swells and lifts off
//  · dense quarters and empty paper take turns, and small things reward whoever looks (washing, water tanks, cars, a slide)
//  · no colour at all. Colour belongs to the people who arrive.
//  · no landmark anyone could name: only the ordinary city.
import { mulberry, clamp, lerp, blobPts, curveThrough } from './hand.js';

export const PAPER = '#f4f0e6';
const INK = '27,24,23';
let depth = 1;   // far things are paler (setDepth)
const ink = a => `rgba(${INK},${(a * depth).toFixed(3)})`;
const setDepth = (y, H) => { depth = lerp(.58, 1, clamp(y / (H * .62), 0, 1)); };

// ── lines ──
/** a stroke with pressure: thin, full, thin */
function brush(g, x1, y1, x2, y2, w, a, rr, bow = 0){
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wob = (rr() - .5) * Math.min(1.8, L * .03) + bow;
  const mx = (x1 + x2) / 2 + nx * wob, my = (y1 + y2) / 2 + ny * wob, t = w * (.72 + rr() * .4);
  g.fillStyle = ink(a); g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx + nx * t, my + ny * t, x2, y2); g.quadraticCurveTo(mx - nx * t, my - ny * t, x1, y1); g.fill();
}
/** a long line lifts and lands again, rather than running like a ruler */
function longBrush(g, x1, y1, x2, y2, w, a, rr, lift = .12){
  const L = Math.hypot(x2 - x1, y2 - y1); let t = 0;
  while (t < 1){ const step = Math.min(1 - t, (28 + rr() * 60) / (L || 1)), e = t + step, nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1), o0 = (rr() - .5) * .9, o1 = (rr() - .5) * .9;
    if (rr() > lift) brush(g, lerp(x1, x2, t) + nx * o0, lerp(y1, y2, t) + ny * o0, lerp(x1, x2, e) + nx * o1, lerp(y1, y2, e) + ny * o1, w, a, rr); t = e + 1 / (L || 1); }
}
/** many thin lines in one go, which is what keeps thousands of them cheap */
function lines(g, w, a, fn){ g.strokeStyle = ink(a); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); fn((x1, y1, x2, y2) => { g.moveTo(x1, y1); g.lineTo(x2, y2); }); g.stroke(); }
function poly(g, pts){ g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
const P = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
/** clip to a shape and rule it, with the odd line missing */
function hatch(g, pts, ang, gap, w, a, rr, gaps = .08){
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2, c = Math.cos(ang), s = Math.sin(ang);
  g.save(); poly(g, pts); g.clip();
  lines(g, w, a, add => { for (let d = -R; d < R; d += gap * (.8 + rr() * .4)){ if (rr() < gaps) continue; const j = rr() * R * .12, ox = cx - s * d, oy = cy + c * d; add(ox - c * (R - j), oy - s * (R - j), ox + c * (R - rr() * R * .12), oy + s * (R - rr() * 2)); } });
  g.restore();
}
/** a soft pool of thin ink under the line, not quite where the line is */
function wash(g, x, y, rx, ry, a, rr){ for (let k = 0; k < 3; k++){ g.fillStyle = ink(a * (.5 + k * .25)); g.beginPath(); curveThrough(g, blobPts(x + (rr() - .5) * rx * .12, y + (rr() - .5) * ry * .12, rx * (1 - k * .14), ry * (1 - k * .14), 9, .22, rr), true); g.closePath(); g.fill(); } }
const paper = (g, pts) => { poly(g, pts); g.fillStyle = PAPER; g.fill(); };

// ── planes ──
/** a flat plane ruled by hand from back to front. sun 0–1 from the left: in the sun the lines break up */
function ruled(g, A, B, C, D, rr, { sun = .5, dark = .5, gap = 2.4, cross = true } = {}){
  const L = Math.hypot(C[0] - D[0], C[1] - D[1]), n = Math.max(3, Math.round(L / gap)), H = Math.hypot(A[0] - D[0], A[1] - D[1]);
  poly(g, [A, B, C, D]); g.fillStyle = PAPER; g.fill(); g.fillStyle = ink(.05 + dark * .2); g.fill();
  lines(g, .72, .76, add => { for (let i = 0; i <= n; i++){ const u = i / n, T = P(A, B, u), Bt = P(D, C, u), lit = clamp(1 - u * 1.25 + (rr() - .5) * .5, 0, 1) * sun;
    const pieces = lit > .35 ? 2 : 1; let v = rr() * lit * .25;
    for (let k = 0; k < pieces; k++){ const e = Math.min(1, v + (pieces === 2 ? .3 + rr() * .34 : 1)); if (lit < .75 || rr() < .5){ const a = P(T, Bt, v), b = P(T, Bt, e); add(a[0], a[1], b[0], b[1]); } v = e + .08 + rr() * .2; if (v >= 1) break; } } });
  if (cross){ const rows = Math.max(2, Math.round(H / 3.4)); lines(g, .5, .5, add => { for (let r = 1; r < rows; r++){ const v = r / rows; for (let i = 0; i < n; i++){ if (i % 2 === r % 2 || rr() > .2 + i / n * .6) continue; const a = P(P(A, B, i / n), P(D, C, i / n), v), b = P(P(A, B, (i + 1) / n), P(D, C, (i + 1) / n), v); add(a[0], a[1], b[0], b[1]); } } }); }
}
// ── buildings: boxes seen from one high slanting view ──
const DX = .55, DY = .8;
/** the side away from the light, the rooftop and a clean front wall. Whatever goes on the front is drawn after */
function box(g, x, base, fw, fh, D, rr, { sun = .6, dark = .4, sideGap = 2.1, sideA = .68, cross = true } = {}){
  const dx = D * DX, dy = D * DY, T = base - fh;
  wash(g, x + fw * .62 + dx, base + 1.2, fw * .62, clamp(fw * .1, 3, 9), .05, rr);   // the shadow it throws, lower right
  const side = [[x + fw, T], [x + fw + dx, T - dy], [x + fw + dx, base - dy], [x + fw, base]]; paper(g, side); hatch(g, side, -.95, sideGap, .6, sideA, rr, .05);
  const top = [[x, T], [x + fw, T], [x + fw + dx, T - dy], [x + dx, T - dy]];
  ruled(g, top[3], top[2], top[1], top[0], rr, { sun, dark, gap: 2.3, cross });
  paper(g, [[x, T], [x + fw, T], [x + fw, base], [x, base]]);
  return { T, dx, dy, top };
}
function boxEdges(g, x, base, fw, fh, b, rr){
  const { T, dx, dy } = b;
  longBrush(g, x, T, x, base, .9, .9, rr, 0); longBrush(g, x + fw, T, x + fw, base, 1, .95, rr, 0); longBrush(g, x - .6, T, x + fw + .6, T, 1.05, .96, rr, 0); longBrush(g, x - .8, base, x + fw + .8, base, 1.1, .96, rr, 0);
  brush(g, x + fw, T, x + fw + dx, T - dy, .9, .92, rr); brush(g, x, T, x + dx, T - dy, .8, .88, rr); longBrush(g, x + dx, T - dy, x + fw + dx, T - dy, .85, .9, rr, 0); brush(g, x + fw + dx, T - dy, x + fw + dx, base - dy, .8, .88, rr); brush(g, x + fw, base, x + fw + dx, base - dy, .8, .85, rr);
}
const onRoof = (top, u, v) => P(P(top[0], top[1], u), P(top[3], top[2], u), v);
/** life on the roof: a water tank, washing, a machine humming, a rail */
function roofLife(g, top, n, rr, big){
  for (let i = 0; i < n; i++){ const [ix, iy] = onRoof(top, .12 + rr() * .68, .2 + rr() * .55), kind = rr();
    if (kind < .36){ const r = big ? 4 : 2.8, ty = iy - r * 1.8; g.fillStyle = PAPER; g.fillRect(ix - r, ty, r * 2, r * 1.8); g.beginPath(); g.ellipse(ix, ty, r, r * .4, 0, 0, 7); g.fill(); g.strokeStyle = ink(.85); g.lineWidth = .65; g.stroke(); lines(g, .65, .85, add => { add(ix - r, ty, ix - r, ty + r * 1.8); add(ix + r, ty, ix + r, ty + r * 1.8); }); hatch(g, [[ix, ty], [ix + r, ty], [ix + r, ty + r * 1.8], [ix, ty + r * 1.8]], 1.57, 1.5, .5, .7, rr); }
    else if (kind < .62){ const lw = big ? 20 : 13; lines(g, .5, .75, add => { add(ix - lw / 2, iy - 7, ix - lw / 2, iy); add(ix + lw / 2, iy - 7, ix + lw / 2, iy); add(ix - lw / 2, iy - 6.5, ix + lw / 2, iy - 7.5); }); for (let c = 0; c < 4; c++){ const cx = ix - lw / 2 + 2 + c * (lw - 4) / 4, ch = 2.4 + rr() * 2.6; g.fillStyle = PAPER; g.fillRect(cx, iy - 6.8, 2.2, ch); g.strokeStyle = ink(.75); g.lineWidth = .5; g.strokeRect(cx, iy - 6.8, 2.2, ch); } }
    else { g.fillStyle = PAPER; g.fillRect(ix - 2.6, iy - 3.6, 5.2, 3.6); g.strokeStyle = ink(.85); g.lineWidth = .6; g.strokeRect(ix - 2.6, iy - 3.6, 5.2, 3.6); lines(g, .4, .7, add => { for (let k = 0; k < 3; k++) add(ix - 1.8, iy - 2.8 + k, ix + 1.8, iy - 2.8 + k); }); }
  }
}
/** a sign with no words anyone can read: black with white strokes, or white with black */
function sign(g, x, y, w, h, rr, black){
  g.fillStyle = black ? ink(.92) : PAPER; g.fillRect(x, y, w, h); g.strokeStyle = ink(.92); g.lineWidth = .6; g.strokeRect(x, y, w, h);
  g.strokeStyle = black ? PAPER : ink(.88); g.lineWidth = .65; g.lineCap = 'round'; g.beginPath();
  const horiz = w >= h; for (let t = (horiz ? x : y) + 1.6, end = (horiz ? x + w : y + h) - 1.6; t < end; t += 2.6 + rr() * 2.6){ if (horiz){ g.moveTo(t, y + 1.2); g.lineTo(t + rr() * 1.4 - .3, y + h - 1.2); } else { g.moveTo(x + 1.2, t); g.lineTo(x + w - 1.2, t + rr() * 1.2 - .3); } } g.stroke();
}
/** an apartment slab: floor upon floor of balconies, the longest repetition in the picture */
function apartment(g, x, y, w, h, rr, o){
  const D = clamp(h * .22, 7, 17), dx = D * DX, dy = D * DY, fw = w - dx, fh = h - dy, base = y + h;
  if (fw < 14 || fh < 14) return;
  const b = box(g, x, base, fw, fh, D, rr, { sun: o.sun, dark: .2 + o.dark * .35, cross: false }), T = b.T;
  const flH = clamp(fh / Math.max(3, Math.round(fh / 4.7)), 3.8, 5.8), fl = Math.max(2, Math.floor((fh - flH * 1.5) / flH)), bays = Math.max(3, Math.round(fw / 6.4)), bw = fw / bays, core = 3 + Math.floor(rr() * 3), y0 = T + flH * .9;
  const isCore = c => c % core === core - 1;
  // windows: more of them dark on the side away from the light
  g.fillStyle = ink(.84); g.beginPath();
  for (let r = 0; r < fl; r++) for (let c = 0; c < bays; c++){ if (isCore(c)) continue; if (rr() < .1 + c / bays * .34) g.rect(x + c * bw + .7, y0 + r * flH + .7, bw - 1.4, flH * .56); else if (o.win && rr() < .2) o.win.push([x + c * bw + bw / 2, y0 + r * flH + flH * .45]); }
  g.fill();
  // stair cores: a dark slit with a small light on each landing
  for (let c = 0; c < bays; c++){ if (!isCore(c)) continue; const sx = x + c * bw + bw * .26, sw = bw * .48; g.fillStyle = ink(.8); g.fillRect(sx, y0, sw, fl * flH); g.fillStyle = PAPER; for (let r = 0; r < fl; r += 2) g.fillRect(sx + sw * .3, y0 + r * flH + 1, sw * .4, 1.2); }
  lines(g, .62, .9, add => { for (let r = 0; r <= fl; r++){ const a = y0 + r * flH; add(x + .4, a, x + fw - .4, a + (rr() - .5) * .3); } });
  lines(g, .42, .55, add => { for (let c = 1; c < bays; c++) add(x + c * bw, y0, x + c * bw, y0 + fl * flH); });
  // the ground floor stands on posts, with dark under it
  const gy = y0 + fl * flH; if (base - gy > 1.5){ g.fillStyle = ink(.8); g.fillRect(x + 1, gy + .4, fw - 2, base - gy - .4); g.fillStyle = PAPER; for (let a = x + 4; a < x + fw - 2; a += 11 + rr() * 5) g.fillRect(a, gy + .4, 1.5, base - gy - .4); }
  // the block's number under the roofline, in a builder's hand
  if (fw > 46 && flH * .9 > 3){ g.font = `700 ${Math.round(clamp(flH * 1.4, 6, 9))}px Georgia, serif`; g.textBaseline = 'alphabetic'; g.fillStyle = ink(.9); g.fillText(String(101 + Math.floor(rr() * 12)), x + fw * (.08 + rr() * .1), y0 - .4); }
  // lift rooms on the roof
  for (let i = 0, n = Math.max(1, Math.round(fw / 70)); i < n; i++){ const [ix, iy] = onRoof(b.top, .15 + (i + rr() * .4) * .7 / n, .45), rw = 7, rh = 5; g.fillStyle = PAPER; g.fillRect(ix - rw / 2, iy - rh, rw, rh); g.strokeStyle = ink(.9); g.lineWidth = .7; g.strokeRect(ix - rw / 2, iy - rh, rw, rh); hatch(g, [[ix, iy - rh], [ix + rw / 2, iy - rh], [ix + rw / 2, iy], [ix, iy]], 1.57, 1.3, .5, .8, rr, .02); }
  boxEdges(g, x, base, fw, fh, b, rr);
}
/** glass: the wall is ruled up and down and across, paler where the sky is in it */
function glass(g, x, T, fw, fh, rr, o){
  const gr = g.createLinearGradient(x, 0, x + fw, 0); gr.addColorStop(0, ink(.08)); gr.addColorStop(1, ink(.62)); g.fillStyle = gr; g.fillRect(x, T, fw, fh);
  const v = Math.max(2, Math.round(fw / 2.5)), f = Math.max(2, Math.round(fh / 3.5));
  lines(g, .55, .8, add => { for (let i = 1; i < v; i++){ const u = i / v, a = T + rr() * fh * (1 - u) * .3; add(x + u * fw, a, x + u * fw, T + fh - rr() * fh * (1 - u) * .2); } });
  lines(g, .45, .62, add => { for (let i = 1; i < f; i++){ const a = T + i * fh / f; add(x + rr() * fw * .12, a, x + fw, a); } });
  // the sky slides down the glass
  g.save(); g.beginPath(); g.rect(x, T, fw, fh); g.clip(); g.strokeStyle = PAPER; g.lineCap = 'butt'; for (let i = 0, n = 1 + Math.floor(rr() * 2); i < n; i++){ const a = x + rr() * fw, w = 2 + rr() * fw * .14; g.lineWidth = w; g.globalAlpha = .55; g.beginPath(); g.moveTo(a, T + fh); g.lineTo(a + fh * .5, T); g.stroke(); } g.restore();
  if (o.win) for (let i = 0, n = Math.round(fw * fh / 150); i < n; i++) o.win.push([x + rr() * fw, T + rr() * fh]);
}
/** an office tower on a low podium: the darkest shapes in the city after the pines */
function tower(g, x, y, w, h, rr, o){
  const base = y + h, D = clamp(w * .36, 8, 22), dx = D * DX, dy = D * DY, podH = clamp(h * .1, 5, 11), ins = w > 36 ? clamp(w * .08, 2, 5) : 0, fw = w - dx - ins * 2, sx = x + ins, sBase = base - podH + (ins ? dy * .3 : 0), H0 = h - podH - dy + (o.rise || 0);
  if (fw < 12 || H0 < 16) return;
  const tiers = H0 > 70 && rr() < .45 ? 2 : 1, h1 = tiers === 2 ? H0 * (.58 + rr() * .16) : H0;
  const lo = box(g, sx, sBase, fw, h1, D, rr, { sun: o.sun, dark: .5, sideGap: 1.3, sideA: .9, cross: false });
  glass(g, sx, lo.T, fw, h1, rr, o); boxEdges(g, sx, sBase, fw, h1, lo, rr);
  let last = lo, lastW = fw, lastX = sx;
  if (tiers === 2){ const up = H0 - h1, tw = fw * (.66 + rr() * .16), tx = sx + (fw - tw) * .4 + dx * .2, tb = lo.T - dy * .3, hi = box(g, tx, tb, tw, up, D * .8, rr, { sun: o.sun, dark: .5, sideGap: 1.3, sideA: .9, cross: false }); glass(g, tx, hi.T, tw, up, rr, o); boxEdges(g, tx, tb, tw, up, hi, rr); last = hi; lastW = tw; lastX = tx; }
  // what is on top: a helipad, a machine room, or nothing but the plane
  const k = rr(), [cx, cy] = onRoof(last.top, .5, .5);
  if (k < .4){ g.fillStyle = PAPER; g.beginPath(); g.ellipse(cx, cy, lastW * .26, lastW * .1, 0, 0, 7); g.fill(); g.strokeStyle = ink(.92); g.lineWidth = .75; g.stroke(); lines(g, .8, .92, add => { const a = lastW * .07, c = lastW * .05; add(cx - a, cy - c, cx - a, cy + c); add(cx + a, cy - c, cx + a, cy + c); add(cx - a, cy, cx + a, cy); }); }
  else if (k < .8){ const mw = lastW * .4, mh = 6; g.fillStyle = PAPER; g.fillRect(cx - mw / 2, cy - mh, mw, mh); hatch(g, [[cx - mw / 2, cy - mh], [cx + mw / 2, cy - mh], [cx + mw / 2, cy], [cx - mw / 2, cy]], 1.57, 1.5, .55, .8, rr, .03); g.strokeStyle = ink(.92); g.lineWidth = .7; g.strokeRect(cx - mw / 2, cy - mh, mw, mh); }
  // the podium: a lobby of glass and a canopy
  if (ins){ const pw = w - dx * .5, pb = box(g, x, base, pw, podH, D * .5, rr, { sun: o.sun, dark: .3, cross: false }); g.fillStyle = ink(.84); g.fillRect(x + 2, pb.T + podH * .34, pw - 4, podH * .66); g.strokeStyle = PAPER; g.lineWidth = .6; g.beginPath(); for (let a = x + 5; a < x + pw - 3; a += 5.5){ g.moveTo(a, pb.T + podH * .36); g.lineTo(a, base); } g.stroke(); boxEdges(g, x, base, pw, podH, pb, rr); }
}
/** a Seoul shop building: every floor a different business and every business a sign */
function shopBuilding(g, x, y, w, h, rr, o){
  const D = clamp(h * .2, 5, 12), dx = D * DX, dy = D * DY, fw = Math.min(w - dx, 78), fh = h - dy, base = y + h;
  if (fw < 14 || fh < 14) return;
  const b = box(g, x, base, fw, fh, D, rr, { sun: o.sun, dark: o.dark * .5 }), T = b.T;
  roofLife(g, b.top, 1 + Math.floor(rr() * 2), rr, o.big);
  const gf = clamp(fh * .24, 7, 15), upper = fh - gf, floors = clamp(Math.round(upper / 9), 1, 6), fH = upper / floors, cols = clamp(Math.round(fw / 12), 2, 6), cw = fw / cols;
  for (let r = 0; r < floors; r++){ const fy = T + r * fH;
    for (let c = 0; c < cols; c++){ const wx = x + c * cw + cw * .14, wy = fy + fH * .14, ww = cw * .72, wh = fH * .46; if (rr() < .34) g.fillStyle = ink(.82); else g.fillStyle = ink(.1); g.fillRect(wx, wy, ww, wh); lines(g, .5, .85, add => { add(wx, wy, wx + ww, wy); add(wx, wy + wh, wx + ww, wy + wh); add(wx, wy, wx, wy + wh); add(wx + ww, wy, wx + ww, wy + wh); add(wx + ww / 2, wy, wx + ww / 2, wy + wh); }); if (o.win && rr() < .6) o.win.push([wx + ww / 2, wy + wh / 2]); }
    if (rr() < .82) sign(g, x + 1, fy + fH * .64, fw * (.45 + rr() * .55) - 2, Math.max(2.6, fH * .3), rr, rr() < .3);
  }
  // the ground floor is all shop
  const sy = T + upper; g.fillStyle = ink(.14); g.fillRect(x + 1, sy, fw - 2, gf);
  if (rr() < .4){ g.fillStyle = ink(.86); g.fillRect(x + 1.5, sy + gf * .34, fw - 3, gf * .66); g.fillStyle = PAPER; for (let d = 0; d < fw / 6; d++) g.fillRect(x + 3 + rr() * (fw - 7), sy + gf * (.55 + rr() * .34), 1.3, 1.3); }
  lines(g, .55, .85, add => { for (let a = x + 6; a < x + fw - 2; a += 7 + rr() * 5) add(a, sy + gf * .3, a, base); });
  const k = rr(); if (k < .45){ for (let i = 0, n = Math.max(4, Math.round(fw / 5)); i < n; i++){ const ax = x + i * fw / n; poly(g, [[ax, sy], [ax + fw / n, sy], [ax + fw / n + .4, sy + gf * .34], [ax - .4, sy + gf * .34]]); g.fillStyle = i % 2 ? ink(.8) : PAPER; g.fill(); } brush(g, x - 1, sy + gf * .34, x + fw + 1, sy + gf * .34, .8, .92, rr); }
  else sign(g, x + 1, sy, fw - 2, Math.max(3, gf * .3), rr, k > .75);
  boxEdges(g, x, base, fw, fh, b, rr);
  // a tall sign standing out from the corner, as they all do
  if (fh > 34 && rr() < .6){ sign(g, x + fw - 1.2, T + 2, 4.2, Math.min(fh * .62, 44), rr, rr() < .5); }
}
/** a brick villa, three or four floors, windows with bars and something drying on the roof */
function villa(g, x, y, w, h, rr, o){
  const D = clamp(h * .22, 5, 12), dx = D * DX, dy = D * DY, fw = Math.min(w - dx, 62), fh = Math.min(h - dy, 54), base = y + h;
  if (fw < 14 || fh < 12) return;
  const b = box(g, x, base, fw, fh, D, rr, { sun: o.sun, dark: o.dark * .4 }), T = b.T;
  roofLife(g, b.top, 1 + Math.floor(rr() * 3), rr, o.big);
  lines(g, .42, .4, add => { for (let i = 0, n = fw * fh / 18; i < n; i++){ const a = x + rr() * (fw - 4), c = T + rr() * fh; add(a, c, a + 2.2 + rr() * 1.4, c); } });   // brick, only here and there
  // a false mansard along the top that so many of them have
  if (rr() < .4){ const m = clamp(fh * .1, 2.6, 5); hatch(g, [[x, T], [x + fw, T], [x + fw, T + m], [x, T + m]], 1.45, 1.8, .55, .85, rr, .03); brush(g, x - 1, T + m, x + fw + 1, T + m, .8, .92, rr); }
  const floors = clamp(Math.round(fh / 11), 2, 4), fH = fh / floors, cols = clamp(Math.round(fw / 13), 2, 4), cw = fw / cols;
  for (let r = 0; r < floors; r++) for (let c = 0; c < cols; c++){ const wx = x + c * cw + cw * .2, wy = T + r * fH + fH * .28, ww = cw * .6, wh = fH * .46; if (r === floors - 1 && c === 0){ g.fillStyle = ink(.92); g.fillRect(wx, T + r * fH + fH * .2, ww, fH * .8); continue; } g.fillStyle = ink(rr() < .3 ? .78 : .08); g.fillRect(wx, wy, ww, wh); lines(g, .45, .85, add => { add(wx, wy, wx + ww, wy); add(wx, wy + wh, wx + ww, wy + wh); add(wx, wy, wx, wy + wh); add(wx + ww, wy, wx + ww, wy + wh); for (let a = wx + 1.5; a < wx + ww; a += 1.8) add(a, wy, a, wy + wh); }); if (o.win && rr() < .6) o.win.push([wx + ww / 2, wy + wh / 2]); }
  boxEdges(g, x, base, fw, fh, b, rr);
}
/** a small cafe: a wall of glass, lamps hanging inside, tables out front */
function cafe(g, x, y, w, h, rr, o){
  const terrace = 7, base = y + h - terrace, D = clamp(h * .2, 5, 10), dx = D * DX, dy = D * DY, fw = Math.min(w - dx, 66), fh = Math.min(h - dy - terrace, clamp(fw * .55, 15, 30));
  if (fw < 14 || fh < 10) return;
  const b = box(g, x, base, fw, fh, D, rr, { sun: o.sun, dark: o.dark * .35, cross: false }), T = b.T, top = fh * .26;
  sign(g, x + .8, T + .8, fw - 1.6, top - 1, rr, rr() < .55);
  g.fillStyle = ink(.1); g.fillRect(x + 1, T + top, fw - 2, fh - top);
  lines(g, .55, .88, add => { for (let a = x + 1; a <= x + fw; a += fw / Math.max(3, Math.round(fw / 9))) add(a, T + top, a, base); });
  lines(g, .4, .62, add => { for (let a = x + 4; a < x + fw - 2; a += 6 + rr() * 4){ const L = 2 + rr() * (fh - top) * .3; add(a, T + top, a, T + top + L); } }); g.fillStyle = ink(.9); for (let a = x + 4; a < x + fw - 2; a += 8 + rr() * 4){ g.beginPath(); g.ellipse(a, T + top + 2 + rr() * 3, 1, .8, 0, 0, 7); g.fill(); }
  if (o.win) o.win.push([x + fw * .3, T + top + 3], [x + fw * .7, T + top + 3]);
  boxEdges(g, x, base, fw, fh, b, rr);
  if (rr() < .45){ const [ix, iy] = onRoof(b.top, .5, .4); parasol(g, ix, iy - 5, 4.6, rr); }
  for (let a = x + 5; a < x + fw - 3; a += 13 + rr() * 6){ const c = y + h - 2; lines(g, .75, .95, add => { add(a - 2.6, c - 3, a + 2.6, c - 3); add(a, c - 3, a, c); add(a - 4.4, c - 2, a - 4.4, c); add(a + 4.4, c - 2, a + 4.4, c); }); }
  const px = x + fw + 1, c = y + h - 3; g.fillStyle = PAPER; g.fillRect(px - 2, c - 3, 4, 3.6); g.strokeStyle = ink(.9); g.lineWidth = .6; g.strokeRect(px - 2, c - 3, 4, 3.6); wash(g, px, c - 6, 3.2, 3, .3, rr);
}
/** parked cars and the like: a few more blacks along the kerb */
function car(g, x, y, rr, black){
  const L = 13 + rr() * 3, H0 = 3.4; wash(g, x + L * .55, y + .8, L * .55, 1.5, .1, rr);
  poly(g, [[x, y - .8], [x + .4, y - H0], [x + L * .22, y - H0 - .3], [x + L * .34, y - H0 - 3], [x + L * .72, y - H0 - 3], [x + L * .88, y - H0 - .2], [x + L, y - H0 + .6], [x + L, y - .8]]); g.fillStyle = PAPER; g.fill(); if (black){ g.fillStyle = ink(.92); g.fill(); } g.strokeStyle = ink(.95); g.lineWidth = .7; g.stroke();
  poly(g, [[x + L * .37, y - H0 - .4], [x + L * .42, y - H0 - 2.3], [x + L * .68, y - H0 - 2.3], [x + L * .76, y - H0 - .4]]); g.fillStyle = black ? PAPER : ink(.8); g.fill();
  g.fillStyle = ink(.98); for (const t of [.22, .78]){ g.beginPath(); g.ellipse(x + L * t, y - .7, 1.5, 1.5, 0, 0, 7); g.fill(); }
}
/** the same car, seen from behind, going up a street that runs into the picture */
function carBack(g, x, y, rr, black){
  const w = 8, h = 7; wash(g, x + 1, y + .6, 5, 1.2, .1, rr); poly(g, [[x - w / 2, y - .8], [x - w / 2, y - h * .55], [x - w * .36, y - h], [x + w * .36, y - h], [x + w / 2, y - h * .55], [x + w / 2, y - .8]]); g.fillStyle = PAPER; g.fill(); if (black){ g.fillStyle = ink(.92); g.fill(); } g.strokeStyle = ink(.95); g.lineWidth = .7; g.stroke();
  g.fillStyle = black ? PAPER : ink(.8); g.fillRect(x - w * .3, y - h * .88, w * .6, h * .28); g.fillStyle = ink(.98); g.fillRect(x - w / 2, y - .9, 1.6, 1.4); g.fillRect(x + w / 2 - 1.6, y - .9, 1.6, 1.4);
}

// ── trees, rocks, water ──
/** a pine: the blacks of the picture, as in 태평성시도 */
function pine(g, x, y, s, rr){
  const lean = (rr() - .5) * s * .9, tx = x + lean, ty = y - s * 1.35;
  g.fillStyle = ink(.92); g.beginPath(); g.moveTo(x - s * .1, y); g.quadraticCurveTo(x + lean * .1, y - s * .7, tx - s * .03, ty); g.lineTo(tx + s * .04, ty); g.quadraticCurveTo(x + lean * .3, y - s * .6, x + s * .13, y); g.fill();
  const n = 4 + Math.floor(rr() * 3);
  for (let i = 0; i < n; i++){ const up = i / (n - 1), sideK = i % 2 ? 1 : -1, cx = tx + sideK * s * (.72 - up * .52) * (.7 + rr() * .5), cy = ty + s * .35 - up * s * .68, rx = s * (.62 - up * .22) * (.8 + rr() * .4), ry = rx * .34;
    brush(g, lerp(x, tx, .35 + up * .6), lerp(y, ty, .35 + up * .6), cx, cy, s * .035, .9, rr);
    wash(g, cx, cy, rx, ry, .12, rr);
    g.fillStyle = ink(.8); g.beginPath(); curveThrough(g, blobPts(cx, cy + ry * .2, rx * .6, ry * .55, 8, .35, rr), true); g.closePath(); g.fill();
    lines(g, .55, .82, add => { const c = Math.ceil(rx * 2.6); for (let k = 0; k < c; k++){ const a = -Math.PI + rr() * Math.PI * 1.04 - .02, L = rx * (.5 + rr() * .55), ox = cx + (rr() - .5) * rx * .8, oy = cy + ry * .15; add(ox, oy, ox + Math.cos(a) * L, oy + Math.sin(a) * L * .55); } });
  }
}
/** a broadleaf: scalloped outline, stippled on the side away from the light */
function leafTree(g, x, y, s, rr){
  brush(g, x, y, x + (rr() - .5) * s * .15, y - s * .9, s * .08, .95, rr);
  const cx = x, cy = y - s * 1.15, n = 11, pts = blobPts(cx, cy, s * .72, s * .62, n, .28, rr);
  g.fillStyle = PAPER; g.beginPath(); curveThrough(g, pts, true); g.closePath(); g.fill(); wash(g, cx + s * .18, cy + s * .14, s * .5, s * .42, .05, rr);
  lines(g, .7, .85, add => { for (let i = 0; i < 90; i++){ const a = rr() * 6.28, R = .55 + rr() * .5, px = cx + Math.cos(a) * s * .72 * R, py = cy + Math.sin(a) * s * .62 * R; if (rr() < (Math.cos(a - .7) + 1) * .46 + .08){ const t = a + 1.4 + (rr() - .5) * 1.4; add(px, py, px + Math.cos(t) * 1.8, py + Math.sin(t) * 1.8); } } });
}
/** a willow by the water, the longest and quietest lines in the town */
function willow(g, x, y, s, rr){
  brush(g, x, y, x + s * .08, y - s * 1.1, s * .09, .95, rr);
  const tx = x + s * .08, ty = y - s * 1.1;
  g.strokeStyle = ink(.62); g.lineWidth = .55; g.beginPath();
  for (let i = 0; i < 26; i++){ const a = -Math.PI * (.05 + rr() * .9), ex = tx + Math.cos(a) * s * (.3 + rr() * .55), ey = ty + Math.sin(a) * s * (.14 + rr() * .34), L = s * (.5 + rr() * .7); g.moveTo(tx, ty); g.quadraticCurveTo((tx + ex) / 2, ey - s * .1, ex, ey); g.quadraticCurveTo(ex + (ex - tx) * .14, ey + L * .5, ex + (ex - tx) * .06, ey + L); }
  g.stroke();
}
function rock(g, x, y, s, rr){ const pts = blobPts(x, y, s, s * .68, 7, .45, rr); g.fillStyle = PAPER; g.beginPath(); curveThrough(g, pts, true); g.closePath(); g.fill(); g.strokeStyle = ink(.9); g.lineWidth = .85; g.stroke(); g.save(); g.clip(); lines(g, .55, .72, add => { for (let i = 0; i < 9; i++){ const a = x + s * (-.1 + rr() * 1.1), b = y - s * .6 + rr() * s; add(a, b, a - s * .35, b + s * .7); } }); g.restore(); }
function grass(g, x, y, w, h, n, rr){ lines(g, .5, .55, add => { for (let i = 0; i < n; i++){ const a = x + rr() * w, b = y + rr() * h; add(a, b, a - 1, b - 2.2 - rr() * 1.4); add(a + 1.2, b, a + 1.8, b - 2 - rr()); } }); }
function parasol(g, x, y, r, rr){
  lines(g, .7, .9, add => add(x, y - r * .3, x, y + r * 1.15));
  const pts = []; for (let i = 0; i <= 8; i++){ const a = Math.PI + i / 8 * Math.PI; pts.push([x + Math.cos(a) * r, y - r * .25 + Math.sin(a) * r * .34]); }
  g.fillStyle = PAPER; g.beginPath(); g.ellipse(x, y - r * .25, r, r * .34, 0, 0, 7); g.fill(); g.strokeStyle = ink(.92); g.lineWidth = .8; g.stroke();
  lines(g, .5, .78, add => { for (let i = 0; i < 12; i++){ const a = i / 12 * 6.28; add(x, y - r * .25, x + Math.cos(a) * r, y - r * .25 + Math.sin(a) * r * .34); } });
  hatch(g, [[x, y - r * .25 - r * .34], [x + r, y - r * .6], [x + r, y - r * .25 + r * .34], [x, y - r * .25 + r * .34]], .5, 1.6, .5, .55, rr);
}
function stall(g, x, y, w, h, rr){
  // a table of goods under a striped cloth
  g.fillStyle = PAPER; g.fillRect(x, y + h * .55, w, h * .45); lines(g, .8, .9, add => { add(x, y + h * .55, x + w, y + h * .55); add(x, y + h, x + w, y + h); add(x, y + h * .55, x, y + h); add(x + w, y + h * .55, x + w, y + h); });
  for (let i = 0; i < Math.round(w / 4); i++){ g.fillStyle = ink(.86); g.beginPath(); g.ellipse(x + 2 + rr() * (w - 4), y + h * .52 - rr() * 1.6, .6 + rr() * 1, .5 + rr() * .8, 0, 0, 7); g.fill(); }
  lines(g, .7, .85, add => { add(x + 1, y + h * .1, x + 1, y + h * .55); add(x + w - 1, y + h * .1, x + w - 1, y + h * .55); });
  for (let i = 0, s = Math.max(3, Math.round(w / 5)); i < s; i++){ const ax = x - 1.5 + i * (w + 3) / s; poly(g, [[ax, y], [ax + (w + 3) / s, y], [ax + (w + 3) / s, y + h * .2], [ax, y + h * .2]]); g.fillStyle = i % 2 ? ink(.8) : PAPER; g.fill(); }
  brush(g, x - 2, y, x + w + 2, y, .8, .92, rr); brush(g, x - 2, y + h * .2, x + w + 2, y + h * .2, .7, .9, rr);
}
/** a food truck with its side let down */
function foodTruck(g, x, y, rr){
  const L = 25, H0 = 11; wash(g, x + L * .55, y + 1, L * .55, 2, .1, rr); g.fillStyle = PAPER; g.fillRect(x, y - H0, L * .74, H0 - 1); g.strokeStyle = ink(.95); g.lineWidth = .8; g.strokeRect(x, y - H0, L * .74, H0 - 1);
  poly(g, [[x + L * .74, y - 1], [x + L * .74, y - H0 * .78], [x + L * .9, y - H0 * .74], [x + L, y - H0 * .34], [x + L, y - 1]]); g.fillStyle = PAPER; g.fill(); g.stroke();
  g.fillStyle = ink(.86); g.fillRect(x + 3, y - H0 * .78, L * .5, H0 * .34); lines(g, .7, .95, add => { add(x + 1.5, y - H0 * .8, x + L * .58, y - H0 * .8 - 2.4); add(x + 3, y - H0 * .44, x + L * .53, y - H0 * .44); });
  g.fillStyle = ink(.98); for (const t of [.2, .78]){ g.beginPath(); g.ellipse(x + L * t, y - .7, 1.9, 1.9, 0, 0, 7); g.fill(); }
}
/** a small white pleasure boat at its mooring */
function boat(g, x, y, L, rr){
  const pts = [[x - L / 2, y - L * .02], [x - L * .3, y + L * .14], [x + L * .34, y + L * .13], [x + L / 2, y - L * .05], [x + L * .3, y - L * .1], [x - L * .3, y - L * .08]];
  g.fillStyle = PAPER; g.beginPath(); curveThrough(g, pts, true); g.closePath(); g.fill(); g.strokeStyle = ink(.95); g.lineWidth = 1; g.stroke();
  const c = [[x - L * .24, y - L * .02], [x + L * .14, y - L * .02], [x + L * .14, y - L * .2], [x - L * .24, y - L * .2]]; paper(g, c); lines(g, .7, .95, add => { add(c[0][0], c[0][1], c[1][0], c[1][1]); add(c[3][0], c[3][1], c[2][0], c[2][1]); add(c[0][0], c[0][1], c[3][0], c[3][1]); add(c[1][0], c[1][1], c[2][0], c[2][1]); });
  g.fillStyle = ink(.86); for (let a = c[0][0] + 2, n = 0; a < c[1][0] - 2 && n < 6; a += L * .09, n++) g.fillRect(a, y - L * .16, L * .055, L * .07);
  lines(g, .45, .5, add => { for (let i = 0; i < 4; i++){ const a = x - L * .4 + rr() * L * .8, b = y + L * .18 + rr() * 2.5; add(a, b, a + 3 + rr() * 5, b); } });
}

// ── the land ──
/** a smooth field over the town: where it is high the quarter is dense, where it is low the paper opens up */
function field(seed){
  const rr = mulberry(seed), n = 8, v = []; for (let i = 0; i < n * n; i++) v.push(rr());
  return (x, y) => { const u = (x % n + n) % n, w = (y % n + n) % n, a = Math.floor(u), b = Math.floor(w), f = u - a, h = w - b, s = t => t * t * (3 - 2 * t), at = (i, j) => v[(j % n) * n + i % n]; return lerp(lerp(at(a, b), at(a + 1, b), s(f)), lerp(at(a, b + 1), at(a + 1, b + 1), s(f)), s(h)); };
}
/** the river's centre and half width at a height: down the picture on a slant, wider as it comes nearer */
const riverX = (y, W, H) => W * (.2 + .54 * y / H) + W * .05 * Math.sin(y / H * 4.6 + 1.1);
const riverHW = (y, W, H) => Math.max(16, H * (.026 + .026 * y / H));
export const inRiver = (x, y, W, H, margin = 0) => Math.abs(x - riverX(y, W, H)) < riverHW(y, W, H) + margin;

/** says what each block is: the river first, then quarters by the field. Walkers only wander in park, market and plaza */
export function planTown(blocks, W, H){
  const rr = mulberry(4021), f = field(31), bizX = riverX(H * .42, W, H) + W * .13, bizY = H * .42, bizR = Math.min(W, H) * .3;
  for (const b of blocks){
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, near = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h], [cx, cy]].some(([x, y]) => inRiver(x, y, W, H, 8));
    const n = f(b.x / W * 3.4 + 1.3, b.y / H * 2.6 + .4), k = rr(), inBiz = Math.hypot((cx - bizX) / 1.3, cy - bizY) < bizR;
    // an office quarter by the river, apartment estates, low streets of shops and cafes, parks where the field falls away
    b.kind = near ? 'bank' : inBiz ? (k < .84 ? 'biz' : k < .94 ? 'plaza' : 'market') : n < .43 ? (k < .84 ? 'park' : 'plaza') : n > .63 ? (k < .72 ? 'apt' : k < .9 ? 'low' : 'biz') : (k < .68 ? 'low' : k < .9 ? 'market' : k < .96 ? 'apt' : 'plaza');
    b.dense = clamp((n - .2) * 1.6, 0, 1);
    // where people may wander inside a block. Elsewhere it's all building
    b.open = b.kind === 'market' ? { x: b.x, y: b.y + b.h * .42, w: b.w, h: b.h * .58 } : (b.kind === 'park' || b.kind === 'plaza') ? b : null;
  }
}

const lowBuilding = (g, x, y, w, h, rr, o) => { const k = rr(); (k < .4 ? villa : k < .78 ? shopBuilding : cafe)(g, x, y, w, h, rr, o); };
/** low streets are packed: rows of buildings behind one another, with a black pine showing between them */
function drawLowRise(g, b, rr, env, ok, make = lowBuilding, ratio = [1, 1.05]){
  const { win } = env, usable = b.h, rows = clamp(Math.round(usable / 42), 1, 3), rowH = usable / rows;
  for (let r = 0; r < rows; r++){
    const rh = r === rows - 1 ? rowH * 1.1 : rowH * 1.42, bottom = b.y + usable - (rows - 1 - r) * rowH, ry = bottom - rh, parts = []; let left = b.w;
    while (left > 0){ const lw = Math.min(left, rh * (ratio[0] + rr() * ratio[1])); parts.push(lw); left -= lw; }
    let x = b.x;
    for (const lw of parts){
      const hgt = rh * (.78 + rr() * .22), cy = ry + rh - hgt, clear = !ok || ok(x, ry + rh, lw, rh);
      if (clear && rr() < .22){ const s = clamp(rh * .4, 8, 20), px = x + lw * (.15 + rr() * .7); (rr() < .55 ? pine : leafTree)(g, px, cy + hgt * .4, s, rr); }
      if (clear && rr() > .05 + (1 - b.dense) * .14) make(g, x + 1.2, cy, lw - 2.4, hgt, rr, { win, sun: .35 + rr() * .6, dark: .3 + b.dense * .7, big: rh > 40 });
      x += lw;
    }
  }
}
/** an estate: long slabs, one behind the other, cars and pines in the gaps, a low fence along the street */
function drawApartments(g, b, rr, env){
  const { win } = env, rows = b.h > 78 ? 2 : 1, sun = .4 + rr() * .5;
  for (let r = 0; r < rows; r++){
    const rh = rows === 2 ? b.h * (r === 0 ? .62 : .66) : b.h, ry = r === 0 ? b.y : b.y + b.h - rh, two = b.w > 150 && rr() < .6;
    for (let i = 0, n = two ? 2 : 1; i < n; i++){ const sw = b.w / n, x = b.x + i * sw;
      if (rr() < .5) pine(g, x + sw * (.1 + rr() * .8), ry + rh * .4, clamp(rh * .34, 9, 20), rr);
      apartment(g, x + 2, ry, sw - 4, rh * .92, rr, { win, sun, dark: .3 + b.dense * .7 });
    }
    // what lies in front of the slab
    const gy = ry + rh * .985;
    for (let a = b.x + 6 + rr() * 16; a < b.x + b.w - 18; a += 18 + rr() * 26){ const k = rr(); if (k < .5) car(g, a, gy, rr, rr() < .45); else if (k < .85) leafTree(g, a + 4, gy, clamp(rh * .13, 6, 10), rr); }
  }
  longBrush(g, b.x, b.y + b.h, b.x + b.w, b.y + b.h, .7, .8, rr, .08);
  lines(g, .45, .6, add => { for (let a = b.x; a < b.x + b.w; a += 3.6) if (rr() < .9) add(a, b.y + b.h - 2.6, a, b.y + b.h); });
}
/** the office quarter: towers side by side, ground plazas with trees */
function drawTowers(g, b, rr, env){
  const { win } = env, n = Math.max(1, Math.round(b.w / (48 + rr() * 26))), tw = b.w / n, sun = .35 + rr() * .55;
  for (let i = 0; i < n; i++){ const w = tw * (.76 + rr() * .2), x = b.x + i * tw + (tw - w) * rr(), hgt = b.h * (.84 + rr() * .16); tower(g, x, b.y + b.h - hgt, w, hgt, rr, { win, sun, rise: (.3 + rr() * .7) * Math.min(48, b.h * .55) }); }
  for (let a = b.x + 8 + rr() * 16; a < b.x + b.w - 6; a += 24 + rr() * 24) leafTree(g, a, b.y + b.h + 1, clamp(b.h * .1, 6, 9), rr);
}
function drawPark(g, b, rr){
  const { x, y, w, h } = b;
  grass(g, x, y, w, h, Math.floor(w * h / 150), rr);
  // a path that wanders, in two loose lines
  const py = y + h * (.3 + rr() * .4), pz = y + h * (.3 + rr() * .4), bend = (rr() - .5) * h * .5;
  g.strokeStyle = ink(.5); g.lineWidth = .6; for (const off of [0, 6.5]){ g.beginPath(); g.moveTo(x, py + off); g.quadraticCurveTo(x + w / 2, (py + pz) / 2 + bend + off, x + w, pz + off); g.stroke(); }
  const items = [], n = Math.max(2, Math.floor(w * h / 2400));
  if (w > 70 && h > 50 && rr() < .5){ const px = x + w * (.3 + rr() * .4), pyy = y + h * (.5 + rr() * .2), r = Math.min(w, h) * .24; items.push({ y: pyy + r * .4, draw: () => { g.fillStyle = PAPER; g.beginPath(); curveThrough(g, blobPts(px, pyy, r * 1.3, r * .62, 10, .2, rr), true); g.closePath(); g.fill(); g.strokeStyle = ink(.85); g.lineWidth = .9; g.stroke(); lines(g, .45, .5, add => { for (let i = 0; i < 12; i++){ const a = px + (rr() - .5) * r * 1.8, c = pyy + (rr() - .5) * r * .8; add(a, c, a + 3 + rr() * 5, c); } }); rock(g, px + r * 1.1, pyy + r * .4, 3.6, rr); rock(g, px - r * 1.05, pyy + r * .25, 2.6, rr); } }); }
  // pines stand in groves: the blacks of the picture come in clumps, as in 태평성시도
  for (let i = 0, groves = Math.max(1, Math.round(n / 2.4)); i < groves; i++){ const gx = x + 14 + rr() * (w - 28), gy = y + h * (.4 + rr() * .58), c = 2 + Math.floor(rr() * 4); for (let k = 0; k < c; k++){ const tx = clamp(gx + (rr() - .5) * 44, x + 6, x + w - 6), ty = clamp(gy + (rr() - .5) * 20, y + 16, y + h), s = clamp(h * (.2 + rr() * .14), 10, 26); items.push({ y: ty, draw: () => pine(g, tx, ty, s, rr) }); } }
  for (let i = 0; i < n; i++){ const tx = x + 8 + rr() * (w - 16), ty = y + 12 + rr() * (h - 14), s = clamp(h * (.14 + rr() * .12), 7, 18), r = rr(); items.push({ y: ty, draw: () => { if (r < .78) leafTree(g, tx, ty, s * .9, rr); else rock(g, tx, ty, s * .3, rr); } }); }
  // somewhere to sit, somewhere to play, a bit of shade
  for (let i = 0, m = Math.max(1, Math.round(w / 70)); i < m; i++){ const bx = x + 6 + rr() * (w - 22), by = y + h * (.3 + rr() * .65); items.push({ y: by, draw: () => bench(g, bx, by, rr) }); }
  if (w > 76 && h > 46){ const r = rr(), px = x + w * (.14 + rr() * .54), py2 = y + h * (.55 + rr() * .3); if (r < .55) items.push({ y: py2, draw: () => playground(g, px, py2, rr) }); else items.push({ y: py2, draw: () => pergola(g, px, py2, rr) }); }
  items.sort((a, c) => a.y - c.y); for (const it of items) it.draw();
}
function bench(g, x, y, rr){ lines(g, .9, .95, add => { add(x, y - 2.4, x + 11, y - 2.4); add(x, y - 4.4, x + 11, y - 4.4); }); lines(g, .7, .92, add => { add(x + 1.2, y - 4.4, x + 1.2, y); add(x + 9.8, y - 4.4, x + 9.8, y); }); }
/** a slide and a swing on a patch of sand */
function playground(g, x, y, rr){
  g.fillStyle = PAPER; g.beginPath(); curveThrough(g, blobPts(x + 10, y - 2, 19, 7, 9, .2, rr), true); g.closePath(); g.fill(); g.strokeStyle = ink(.55); g.lineWidth = .55; g.stroke();
  g.fillStyle = ink(.6); for (let i = 0; i < 26; i++) g.fillRect(x - 6 + rr() * 32, y - 7 + rr() * 10, .7, .7);
  lines(g, .85, .95, add => { add(x, y, x, y - 11); add(x + 2.6, y, x + 2.6, y - 11); for (let a = y - 2; a > y - 11; a -= 2.4) add(x, a, x + 2.6, a); add(x + 2.6, y - 11, x + 12, y); add(x + 2.6, y - 9.4, x + 12, y + 1.2); });
  lines(g, .8, .95, add => { add(x + 16, y, x + 19, y - 11); add(x + 22, y, x + 19, y - 11); add(x + 19, y - 11, x + 31, y - 11); add(x + 28, y, x + 31, y - 11); add(x + 34, y, x + 31, y - 11); });
  lines(g, .45, .85, add => { add(x + 23, y - 11, x + 23, y - 3); add(x + 26, y - 11, x + 26, y - 3); }); g.fillStyle = ink(.92); g.fillRect(x + 22.2, y - 3.2, 4.6, 1);
}
/** slats on four posts, a little shade */
function pergola(g, x, y, rr){
  const w = 24, d = 8, h = 10;
  lines(g, 1, .95, add => { add(x, y, x, y - h); add(x + w, y, x + w, y - h); add(x + d, y - d * .8, x + d, y - d * .8 - h); add(x + w + d, y - d * .8, x + w + d, y - d * .8 - h); });
  const top = [[x + d, y - h - d * .8], [x + w + d, y - h - d * .8], [x + w, y - h], [x, y - h]]; lines(g, .7, .95, add => { add(top[3][0], top[3][1], top[2][0], top[2][1]); add(top[0][0], top[0][1], top[1][0], top[1][1]); for (let i = 0; i <= 8; i++){ const a = P(top[0], top[1], i / 8), b = P(top[3], top[2], i / 8); add(a[0], a[1], b[0], b[1]); } });
  bench(g, x + 6, y - 2, rr);
}
function drawMarket(g, b, rr, env){
  const { x, y, w, h } = b, items = [], open = b.open, backH = open.y - y;
  // a row of shops and cafes behind, stalls in front of them, and the open ground is where people mill about
  if (backH > 16) drawLowRise(g, { x, y, w, h: backH, dense: .8 }, rr, env);
  lines(g, .5, .22, add => { for (let i = 0; i < open.w * open.h / 300; i++){ const a = x + rr() * w, c = open.y + rr() * open.h; add(a, c, a + 2 + rr() * 3, c + (rr() - .5)); } });
  const n = Math.max(2, Math.floor(w / 22)), sw = (w - 6) / n, sh = clamp(open.h * .34, 11, 20);
  for (let i = 0; i < n; i++){ if (rr() < .1) continue; const sx = x + 3 + i * sw, sy = open.y + rr() * 2; items.push({ y: sy + sh, draw: () => stall(g, sx + 1, sy, sw - 2.4, sh, rr) }); }
  for (let i = 0, m = Math.max(1, Math.floor(w / 38)); i < m; i++){ const px = x + 12 + (i + rr() * .5) * (w - 22) / m, py = y + h * (.84 + rr() * .1), r = clamp(open.h * .2, 6, 12); items.push({ y: py, draw: () => parasol(g, px, py - r, r, rr) }); }
  if (open.h > 40){ const cy = y + h * .74, cx = x + w * .12 + rr() * w * .6; items.push({ y: cy, draw: () => foodTruck(g, cx, cy, rr) }); }
  for (let i = 0; i < 6; i++){ const a = x + 4 + rr() * (w - 8), c = open.y + open.h * (.5 + rr() * .45); items.push({ y: c, draw: () => { const r = 1.8 + rr() * 1.2; lines(g, .7, .92, add => { add(a - r, c - 2.6, a + r, c - 2.6); add(a, c - 2.6, a, c); add(a - r - 1.6, c - 1.6, a - r - 1.6, c); add(a + r + 1.6, c - 1.6, a + r + 1.6, c); }); } }); }   // plastic tables and stools
  items.sort((a, c) => a.y - c.y); for (const it of items) it.draw();
}
function drawPlaza(g, b, rr){
  const { x, y, w, h } = b, cx = x + w / 2, cy = y + h / 2;
  // a few paving stones showing, here and there, the rest left to the paper
  lines(g, .42, .32, add => { for (let i = 0; i < w * h / 450; i++){ const a = x + rr() * (w - 12), c = y + rr() * (h - 6), pw = 6 + rr() * 6, ph = 3.4; add(a, c, a + pw, c); add(a, c + ph, a + pw, c + ph); add(a, c, a, c + ph); add(a + pw, c, a + pw, c + ph); } });
  const r = Math.min(w, h) * .14, kind = rr();
  if (kind < .55){ // a fountain, low and round
    g.fillStyle = PAPER; g.beginPath(); g.ellipse(cx, cy, r * 1.4, r * .7, 0, 0, 7); g.fill(); g.strokeStyle = ink(.92); g.lineWidth = 1; g.stroke(); g.lineWidth = .55; g.strokeStyle = ink(.6); g.beginPath(); g.ellipse(cx, cy + .6, r * 1.15, r * .54, 0, 0, 7); g.stroke();
    g.strokeStyle = ink(.7); g.lineWidth = .55; g.beginPath(); for (const d of [-1, -.5, .5, 1]){ g.moveTo(cx, cy - r * .1); g.quadraticCurveTo(cx + d * r * .5, cy - r * 1.3, cx + d * r * .9, cy); } g.moveTo(cx, cy); g.lineTo(cx, cy - r * 1.1); g.stroke();
  } else { // the entrance to the subway: a canopy and dark stairs going down
    const sw = clamp(w * .2, 16, 28), sh = 12, sx = cx - sw / 2, sb = cy + sh / 2; g.fillStyle = ink(.92); g.fillRect(sx + 2, sb - sh * .7, sw - 4, sh * .7); g.fillStyle = PAPER; for (let k = 1; k < 4; k++) g.fillRect(sx + 3, sb - k * 2.4, sw - 6, .8);
    const t = sb - sh, top = [[sx - 1.5, t], [sx + sw + 1.5, t], [sx + sw + 4, t - 3.4], [sx + 1, t - 3.4]]; paper(g, top); lines(g, .75, .95, add => { add(top[0][0], top[0][1], top[1][0], top[1][1]); add(top[1][0], top[1][1], top[2][0], top[2][1]); add(top[2][0], top[2][1], top[3][0], top[3][1]); add(top[3][0], top[3][1], top[0][0], top[0][1]); add(sx + 1, t, sx + 1, sb); add(sx + sw - 1, t, sx + sw - 1, sb); });
  }
  for (const [tx, ty] of [[x + 8, y + 12], [x + w - 8, y + h * .45], [x + w * .25, y + h - 2]]) if (rr() < .7) (rr() < .35 ? pine : leafTree)(g, tx, ty, clamp(h * .17, 7, 15), rr);
  for (let i = 0; i < 3; i++) bench(g, x + 6 + rr() * (w - 20), y + h * (.25 + rr() * .7), rr);
}
function drawBank(g, b, rr, env){
  const { W, H } = env, clear = (x, y, w, h) => [[x, y], [x + w, y], [x, y - h], [x + w, y - h], [x + w / 2, y - h / 2]].every(([a, c]) => !inRiver(a, c, W, H, 10));
  // Seoul faces its river with apartments
  if (env.f(b.x / W * 4, b.y / H * 4) > .5) drawLowRise(g, b, rr, env, clear, apartment, [1.3, 1]); else drawLowRise(g, b, rr, env, clear);
  // whatever the buildings leave along the water is park: willows, grass, a bench, a bicycle path
  for (let i = 0, n = Math.round(b.w / 22); i < n; i++){ const tx = b.x + rr() * b.w, ty = b.y + rr() * b.h; if (inRiver(tx, ty, W, H, 12) || !inRiver(tx, ty, W, H, 34)) continue; const k = rr(); if (k < .5) willow(g, tx, ty, clamp(b.h * .3, 11, 26), rr); else if (k < .66) bench(g, tx, ty, rr); else grass(g, tx - 10, ty - 6, 20, 12, 5, rr); }
}

// ── streets ──
function streetLife(g, env, rr){
  const { nodes, streetsX, streetsY, W, H } = env;
  // lane paint: every third street is a boulevard, with a double line
  streetsY.forEach((sy, j) => { if (sy > H + 10) return; setDepth(sy, H); const wide = j % 3 === 1;
    lines(g, wide ? .75 : .6, wide ? .55 : .36, add => { for (let x = (rr() * 18); x < W; x += wide ? 13 : 22){ if (inRiver(x + 5, sy, W, H, 4)) continue; if (wide){ add(x, sy - 1, x + 12, sy - 1); add(x, sy + 1, x + 12, sy + 1); } else add(x, sy, x + 9, sy); } }); });
  streetsX.forEach((sx, i) => { const wide = i % 3 === 1; lines(g, wide ? .75 : .6, wide ? .5 : .32, add => { for (let y = streetsY[0] + rr() * 18; y < H; y += wide ? 13 : 22){ if (inRiver(sx, y + 5, W, H, 4)) continue; if (wide){ add(sx - 1, y, sx - 1, y + 12); add(sx + 1, y, sx + 1, y + 12); } else add(sx, y, sx, y + 9); } }); });
  for (const n of nodes){
    if (n.x < -30 || n.x > W + 30 || n.y > H + 30 || inRiver(n.x, n.y, W, H, 24)) continue;
    setDepth(n.y, H);
    const k = rr();
    if (k < .5){ const dir = rr() < .5; lines(g, 1.6, .85, add => { for (let i = -3; i <= 3; i++){ if (dir) add(n.x + 19, n.y + i * 3.8, n.x + 31, n.y + i * 3.8); else add(n.x + i * 4.6, n.y + 16, n.x + i * 4.6, n.y + 27); } }); }   // a crossing
    if (rr() < .14){ g.strokeStyle = ink(.85); g.lineWidth = .8; g.beginPath(); g.ellipse(n.x + (rr() - .5) * 18, n.y + (rr() - .5) * 8, 3.8, 2.3, 0, 0, 7); g.stroke(); }   // a manhole
    if (rr() < .1){ const px = n.x + 24 + rr() * 50, py = n.y + (rr() - .5) * 12; lines(g, .5, .6, add => { for (let i = 0; i < 4; i++) add(px + rr() * 4, py + i * 1.7, px + 8 + rr() * 8, py + i * 1.7); }); }   // a puddle with the sky in it
  }
  depth = 1;
}
/** after the buildings, so they stand in front: traffic, street trees, signals, bus stops */
function streetFront(g, env, rr){
  const { nodes, streetsX, streetsY, W, H } = env, items = [];
  streetsY.forEach((sy, j) => { const wide = j % 3 === 1; for (let x = rr() * 40; x < W; x += wide ? 40 + rr() * 34 : 90 + rr() * 90){ if (inRiver(x, sy, W, H, 20) || streetsX.some(a => Math.abs(a - x) < 24)) continue; const k = rr(), ky = sy + 14; if (wide && k < .55) items.push({ y: ky, draw: () => leafTree(g, x, ky, 8 + rr() * 2.4, rr) }); else if (k < .78) items.push({ y: ky - 1, draw: () => car(g, x - 6, ky - 1, rr, rr() < .4) }); else if (k < .86) items.push({ y: ky, draw: () => busStop(g, x - 9, ky, rr) }); } });
  streetsX.forEach((sx, i) => { const wide = i % 3 === 1; for (let y = streetsY[0] + rr() * 40; y < H; y += wide ? 38 + rr() * 30 : 80 + rr() * 80){ if (inRiver(sx, y, W, H, 20) || streetsY.some(a => Math.abs(a - y) < 22)) continue; const k = rr(); if (wide && k < .5) items.push({ y, draw: () => leafTree(g, sx + 15, y, 7.6 + rr() * 2, rr) }); else if (k < .78) items.push({ y, draw: () => carBack(g, sx + 9, y, rr, rr() < .4) }); } });
  for (const n of nodes){ if (n.x < 0 || n.x > W || n.y > H || inRiver(n.x, n.y, W, H, 24) || rr() > .34) continue; const x = n.x - 17, y = n.y + 14; items.push({ y, draw: () => { lines(g, .85, .95, add => { add(x, y, x, y - 13); add(x, y - 13, x + 5, y - 13); }); g.fillStyle = ink(.95); g.fillRect(x + 4.4, y - 14.6, 4.6, 3); } }); }
  items.sort((a, b) => a.y - b.y); for (const it of items){ setDepth(it.y, H); it.draw(); }
  depth = 1;
}
function busStop(g, x, y, rr){
  const w = 18; poly(g, [[x, y - 9], [x + w, y - 9], [x + w + 2.6, y - 11.4], [x + 2.6, y - 11.4]]); g.fillStyle = PAPER; g.fill(); g.strokeStyle = ink(.92); g.lineWidth = .7; g.stroke();
  lines(g, .75, .95, add => { add(x + 1, y - 9, x + 1, y); add(x + w - 1, y - 9, x + w - 1, y); add(x + 3, y - 3.4, x + w - 3, y - 3.4); }); g.fillStyle = ink(.86); g.fillRect(x + w + 2, y - 10, 2.2, 10);
}
/** poles and sagging wires: the long diagonals over the top of everything */
function wires(g, env, rr){
  const { blocks, W, H } = env, poles = [];
  for (const b of blocks){ if (b.x > W || b.y > H || b.y < 30 || (b.kind !== 'low' && b.kind !== 'market' && b.kind !== 'bank') || rr() > .34) continue; const x = b.x + b.w + 3, y = b.y + b.h + 2; if (!inRiver(x, y, W, H, 30)) poles.push([x, y, clamp((y / H) * 46, 18, 42)]); }
  for (const [x, y, s] of poles){ setDepth(y, H); brush(g, x, y, x, y - s, 1.05, .95, rr); lines(g, .85, .95, add => { add(x - s * .17, y - s * .92, x + s * .17, y - s * .92); add(x - s * .12, y - s * .8, x + s * .12, y - s * .8); }); }
  g.strokeStyle = ink(.62); g.lineWidth = .5;
  for (let i = 0; i < poles.length; i++){
    const [x, y, s] = poles[i]; let best = null, bd = 1e9;
    for (let j = 0; j < poles.length; j++){ if (j === i) continue; const q = poles[j], d = Math.hypot(q[0] - x, q[1] - y); if (q[0] > x && d < bd){ best = q; bd = d; } }
    if (!best || bd > 330) continue; setDepth(y, H); g.strokeStyle = ink(.62);
    for (const off of [-.14, .14]){ const a = [x + s * off, y - s * .92], b = [best[0] + best[2] * off, best[1] - best[2] * .92]; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + bd * .05, b[0], b[1]); g.stroke(); }
  }
}
function drawRiver(g, env, rr){
  const { W, H, streetsX, streetsY } = env, step = 7, left = [], right = [];
  for (let y = -8; y <= H + 8; y += step){ const c = riverX(y, W, H), hw = riverHW(y, W, H); left.push([c - hw + (rr() - .5) * 2.4, y]); right.push([c + hw + (rr() - .5) * 2.4, y]); }
  g.fillStyle = 'rgb(233,231,224)'; g.beginPath(); g.moveTo(left[0][0], left[0][1]); for (const p of left) g.lineTo(p[0], p[1]); for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]); g.closePath(); g.fill();
  // the water is paper with long slow ripples in small families, and more of them towards the banks
  const n = Math.floor(H * riverHW(H * .5, W, H) * 2 / 170);
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++){ const y = rr() * H, c = riverX(y, W, H), hw = riverHW(y, W, H), t = (rr() < .5 ? -1 : 1) * Math.pow(rr(), .6), x = c + t * hw * .72, L = hw * (.28 + rr() * .5); setDepth(y, H); g.strokeStyle = ink(.3); g.lineWidth = .5;
    g.beginPath(); for (let k = 0, m = 2 + Math.floor(rr() * 3); k < m; k++){ const yy = y + k * 2.4, xx = x + (rr() - .5) * 7 + k * 1.2, LL = L * (1 - k * .16); g.moveTo(xx - LL / 2, yy); g.quadraticCurveTo(xx - LL / 4, yy - 1.2, xx, yy); g.quadraticCurveTo(xx + LL / 4, yy + 1.2, xx + LL / 2, yy); } g.stroke(); }
  g.restore();
  // the banks: one line that lifts, and a stone showing now and then. The right bank is in shadow
  for (let i = 0; i < left.length - 1; i++){ const [ax, ay] = left[i], [bx, by] = left[i + 1], [cx, cy] = right[i], [dx, dy] = right[i + 1]; setDepth(ay, H);
    brush(g, ax, ay, bx, by, 1.15, .95, rr); brush(g, cx, cy, dx, dy, 1.15, .95, rr);
    lines(g, .55, .7, add => { if (rr() < .5){ const t = rr(), x = lerp(cx, dx, t), y = lerp(cy, dy, t); add(x, y, x - 4 - rr() * 4, y + .8); } if (rr() < .28){ const t = rr(), x = lerp(ax, bx, t), y = lerp(ay, by, t); add(x, y, x + 3 + rr() * 3, y + .5); } }); }
  // reeds and moored boats
  for (let i = 0; i < 16; i++){ const y = 30 + rr() * (H - 30), c = riverX(y, W, H), hw = riverHW(y, W, H); setDepth(y, H); if (streetsY.some(s => Math.abs(s - y) < 24)) continue;
    if (i % 3 === 0){ const side = rr() < .5 ? -1 : 1; boat(g, c + side * hw * .55, y, clamp(hw * 1, 16, 34), rr); }
    else { const side = rr() < .5 ? -1 : 1, x = c + side * hw * .97; lines(g, .55, .85, add => { for (let k = 0; k < 7; k++){ const a = x + (rr() - .5) * 7, h = 4 + rr() * 6; add(a, y, a + (rr() - .5) * 3, y - h); } }); }
  }
  depth = 1;
}
/** wherever a street meets the water, a road bridge on concrete piers: the walkers already cross here */
function drawBridges(g, env, rr){
  const { W, H, streetsX, streetsY } = env;
  const lamp = (x, y, s) => { lines(g, .75, .95, add => { add(x, y, x, y - 12); add(x, y - 12, x + s * 4, y - 13.4); }); };
  for (const sy of streetsY){ if (sy < -10 || sy > H + 10 || !inRiver(riverX(sy, W, H), sy, W, H)) continue; setDepth(sy, H);
    const hw = riverHW(sy, W, H) + 3, c = riverX(sy, W, H), x0 = c - hw - 5, x1 = c + hw + 5, y0 = sy - 12, y1 = sy + 12;
    // piers and the shadow on the water, first
    for (let a = x0 + 12; a < x1 - 8; a += 22 + rr() * 6){ const pts = [[a, y1], [a + 4.4, y1], [a + 4.4, y1 + 8], [a, y1 + 8]]; paper(g, pts); hatch(g, pts, 1.2, 1.3, .55, .85, rr, .02); }
    hatch(g, [[x0 + 5, y1], [x1 - 5, y1], [x1 - 5, y1 + 3.6], [x0 + 5, y1 + 3.6]], .12, 1.2, .55, .78, rr, .03);
    paper(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    lines(g, .65, .5, add => { for (let a = x0 + 2; a < x1 - 6; a += 12) add(a, sy, a + 6, sy); });
    lines(g, .42, .4, add => { for (let a = x0; a < x1; a += 16 + rr() * 3) add(a, y0 + 1, a + .3, y1 - 1); });
    longBrush(g, x0, y0, x1, y0, 1.1, .96, rr, 0); longBrush(g, x0, y1, x1, y1, 1.1, .96, rr, 0);
    lines(g, .55, .85, add => { add(x0, y0 - 2.6, x1, y0 - 2.6); add(x0, y1 - 2.6, x1, y1 - 2.6); for (let a = x0 + 2; a < x1; a += 4.4){ add(a, y0, a, y0 - 2.6); add(a, y1, a, y1 - 2.6); } });
    for (let a = x0 + 9; a < x1 - 4; a += 34){ lamp(a, y0, 1); lamp(a, y1, -1); }
  }
  for (const sx of streetsX){ // a street going down the picture crosses the slanting river further along
    for (let y = streetsY[0]; y < H; y += 6){ if (!inRiver(sx, y, W, H)) continue; let e = y; while (e < H + 10 && inRiver(sx, e, W, H)) e += 3; setDepth(y, H);
      const y0 = y - 6, y1 = e + 6, x0 = sx - 14, x1 = sx + 14;
      hatch(g, [[x1 + .5, y0 + 2], [x1 + 4.6, y0 + 2], [x1 + 4.6, y1 - 2], [x1 + .5, y1 - 2]], 1.1, 1.3, .55, .78, rr, .03);
      paper(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      lines(g, .65, .5, add => { for (let a = y0 + 2; a < y1 - 5; a += 12) add(sx, a, sx, a + 6); });
      lines(g, .42, .4, add => { for (let a = y0; a < y1; a += 15 + rr() * 3) add(x0 + 1, a, x1 - 1, a + .3); });
      longBrush(g, x0, y0, x0, y1, 1.1, .96, rr, 0); longBrush(g, x1, y0, x1, y1, 1.1, .96, rr, 0);
      lines(g, .55, .85, add => { for (const x of [x0, x1]){ add(x + 2.4, y0, x + 2.4, y1); for (let a = y0 + 2; a < y1; a += 4.4) add(x, a, x + 2.4, a - 1.2); } });
      for (let a = y0 + 16; a < y1 - 4; a += 34){ lamp(x0, a, 1); lamp(x1, a, -1); }
      y = e + 12; }
  }
  depth = 1;
}
/** far hills under the top edge, drawn with a dry brush and left to fade into mist: Bruegel's high horizon */
function hills(g, env, rr){
  const { W, H, streetsY } = env, base = streetsY[0] - 12, f = field(77);
  if (base < 16) return;
  for (let layer = 0; layer < 3; layer++){
    const top = base * (-.04 + layer * .22), amp = base * (.62 - layer * .14), pts = [];
    for (let x = -12; x <= W + 12; x += 9){ const n = f(x / W * (3.2 + layer * 2.1) + layer * 2.3, layer * 1.7 + .3), m = f(x / W * (19 + layer * 5) + 4, layer + 2); pts.push([x, top + amp * (1 - n) + (m - .5) * 9]); }
    depth = .5 + layer * .2;
    // thin ink pooled under the ridge and running out into mist
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(-12, base + 3); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(W + 12, base + 3); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, top, 0, base); gr.addColorStop(0, ink(.2)); gr.addColorStop(.75, ink(.03)); gr.addColorStop(1, ink(0)); g.fillStyle = gr; g.fill();
    for (let i = 0; i < pts.length - 1; i++) if (rr() < .9) brush(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], .8, .8, rr);
    lines(g, .55, .5, add => { for (const [x, y] of pts){ if (rr() < .62){ const a = x + rr() * 9, L = 3 + rr() * amp * .5, b = y + 1 + rr() * 3; add(a, b, a - L * .3, b + L); } } });
    // far pines come as a clump of small touches below the ridge, never as beads on a line
    for (const [x, y] of pts) if (rr() < .05 + layer * .05){ const c = 3 + Math.floor(rr() * 4), oy = 3 + rr() * amp * .3; g.fillStyle = ink(.62); for (let k = 0; k < c; k++){ g.beginPath(); g.ellipse(x + (rr() - .5) * 14, y + oy + (rr() - .5) * 4, 1 + rr() * 1.5, .8 + rr(), 0, 0, 7); g.fill(); } }
  }
  // the far city under the hills: slabs and towers, none you could name
  depth = .5; let fx = -6;
  while (fx < W + 6){ const bw = 7 + rr() * 22, bh = base * (.14 + rr() * rr() * .5), pts = [[fx, base + 2], [fx, base - bh], [fx + bw, base - bh], [fx + bw, base + 2]]; paper(g, pts); lines(g, .6, .85, add => { add(fx, base - bh, fx + bw, base - bh); add(fx, base - bh, fx, base + 2); add(fx + bw, base - bh, fx + bw, base + 2); }); lines(g, .42, .55, add => { for (let a = base - bh + 2.4; a < base; a += 2.6) if (rr() < .8) add(fx + 1, a, fx + bw - 1, a); }); hatch(g, [[fx + bw * .68, base - bh], [fx + bw, base - bh], [fx + bw, base + 2], [fx + bw * .68, base + 2]], 1.57, 1.5, .5, .6, rr, .05); fx += bw + (rr() < .3 ? 6 + rr() * 22 : .5); }
  depth = 1;
  const m = g.createLinearGradient(0, base * .82, 0, base + 3); m.addColorStop(0, 'rgba(244,240,230,0)'); m.addColorStop(1, 'rgba(244,240,230,1)'); g.fillStyle = m; g.fillRect(-1, base * .82, W + 2, base * .18 + 3);
}

/** bakes the whole town. win collects window positions for the night of the chorus */
export function drawTown(g, canvas, { W, H, blocks, nodes, streetsX, streetsY, win }){
  const rr = mulberry(77), f = field(31), env = { W, H, blocks, nodes, streetsX, streetsY, win, f };
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); depth = 1;
  // the sheet itself: long faint fibres
  lines(g, .6, .022, add => { for (let i = 0; i < W * H / 3000; i++){ const x = rr() * W, y = rr() * H, a = rr() * 6.28, L = 12 + rr() * 36; add(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L); } });
  hills(g, env, rr);
  drawRiver(g, env, rr);
  streetLife(g, env, rr);
  // back to front, so nearer roofs overlap what is behind them
  const order = blocks.filter(b => b.w >= 20 && b.h >= 16).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const b of order){
    setDepth(b.y, H);
    // the edge of the street, drawn and left off, so the blocks stand on something
    for (const [x1, y1, x2, y2] of [[b.x - 3, b.y - 2, b.x + b.w + 3, b.y - 2], [b.x - 3, b.y + b.h + 3, b.x + b.w + 3, b.y + b.h + 3], [b.x - 3, b.y - 2, b.x - 3, b.y + b.h + 3], [b.x + b.w + 3, b.y - 2, b.x + b.w + 3, b.y + b.h + 3]]) if (!inRiver((x1 + x2) / 2, (y1 + y2) / 2, W, H, 6)) longBrush(g, x1, y1, x2, y2, .62, .62, rr, .3);
    // the shadow each block throws on the street, to the right and below
    if (b.kind === 'apt' || b.kind === 'low' || b.kind === 'biz') { hatch(g, [[b.x + b.w, b.y + 4], [b.x + b.w + 6, b.y + 7], [b.x + b.w + 6, b.y + b.h + 4], [b.x + b.w, b.y + b.h]], -.9, 2.8, .5, .36, rr, .1); }
    if (b.kind === 'park') drawPark(g, b, rr);
    else if (b.kind === 'market') drawMarket(g, b, rr, env);
    else if (b.kind === 'plaza') drawPlaza(g, b, rr);
    else if (b.kind === 'bank') drawBank(g, b, rr, env);
    else if (b.kind === 'apt') drawApartments(g, b, rr, env);
    else if (b.kind === 'biz') drawTowers(g, b, rr, env);
    else drawLowRise(g, b, rr, env);
  }
  depth = 1;
  drawBridges(g, env, rr);
  streetFront(g, env, rr);
  wires(g, env, rr);
  depth = 1;
  // paper grain, over the ink as well
  const size = Math.min(canvas.width, 1024), grain = g.createImageData(size, size), d = grain.data;
  for (let i = 0; i < d.length; i += 4){ const v = 128 + (Math.random() - .5) * 60; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 11; }
  const gc = document.createElement('canvas'); gc.width = gc.height = size; gc.getContext('2d').putImageData(grain, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; for (let x = 0; x < canvas.width; x += size) for (let y = 0; y < canvas.height; y += size) g.drawImage(gc, x, y); g.restore();
}
