// The town, in ink. Baked once onto the background, so its detail costs nothing while the piece runs.
// Rules taken from looking at 청명상하도, 태평성시도 and Bruegel's Proverbs (VERSIONS.md, sixteenth pass):
//  · tone is made by how close the lines are, not by grey fills: roofs are ruled tile by tile
//  · three values: bare paper (streets, squares, the river), ruled roofs and walls, and a few blacks (pines, doorways)
//  · one high viewpoint and no vanishing point: every building slants the same way, and light comes from the upper left
//  · a line has pressure: it starts thin, swells and lifts off
//  · dense quarters and empty paper take turns, and small things reward whoever looks (washing, carts, boats, a ladder)
//  · no colour at all. Colour belongs to the people who arrive.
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

// ── roofs ──
/** one slope, ruled tile by tile from the ridge to the eave. sun 0–1 from the left: in the sun the rows break up */
function tileSlope(g, A, B, C, D, rr, { lift = 0, sun = .5, dark = 0, gap = 2.5 } = {}){
  const L = Math.hypot(C[0] - D[0], C[1] - D[1]), n = Math.max(3, Math.round(L / gap)), H = Math.hypot(A[0] - D[0], A[1] - D[1]);
  g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1] - lift); g.quadraticCurveTo((C[0] + D[0]) / 2, (C[1] + D[1]) / 2 + lift, D[0], D[1] - lift); g.closePath();
  g.fillStyle = PAPER; g.fill(); g.fillStyle = ink(.1 + dark * .22); g.fill();
  const eave = u => { const k = 2 * u - 1; return lift * k * k; };
  lines(g, .75, .78, add => { for (let i = 0; i <= n; i++){ const u = i / n, T = P(A, B, u), Bt = P(D, C, u), lit = clamp(1 - u * 1.25 + (rr() - .5) * .5, 0, 1) * sun; Bt[1] -= eave(u);
    const pieces = lit > .35 ? 2 : 1; let v = rr() * lit * .25;
    for (let k = 0; k < pieces; k++){ const e = Math.min(1, v + (pieces === 2 ? .3 + rr() * .34 : 1)); if (lit < .75 || rr() < .5){ const a = P(T, Bt, v), b = P(T, Bt, e); add(a[0], a[1], b[0], b[1]); } v = e + .08 + rr() * .2; if (v >= 1) break; } } });
  // the courses, only where the slope turns from the light
  const rows = Math.max(2, Math.round(H / 3.3));
  lines(g, .55, .6, add => { for (let r = 1; r < rows; r++){ const v = r / rows; for (let i = 0; i < n; i++){ if (i % 2 === r % 2 || rr() > .3 + i / n * .7) continue; const u0 = i / n, u1 = (i + 1) / n, a = P(P(A, B, u0), P(D, C, u0), v), b = P(P(A, B, u1), P(D, C, u1), v); add(a[0], a[1], b[0], b[1]); } } });
}
/** eave or ridge: one loaded stroke that lifts at both ends */
function swoop(g, a, b, sag, w, al, rr){
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag; g.fillStyle = ink(al); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my - w * (.7 + rr() * .2), b[0], b[1]); g.quadraticCurveTo(mx, my + w * (.7 + rr() * .2), a[0], a[1]); g.fill();
}
function endTiles(g, a, b, lift, rr){ const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 3); g.fillStyle = ink(.88); for (let i = 1; i < n; i++){ const t = i / n, k = 2 * t - 1, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - lift * k * k + 1.3; g.beginPath(); g.ellipse(x, y, .9, 1.15, 0, 0, 7); g.fill(); } }

// ── walls ──
function bayWindow(g, x, y, w, h, rr, win, far){   // a lattice window
  lines(g, .5, .62, add => { const gx = Math.max(1.8, w / 4), gy = Math.max(1.8, h / 4); for (let a = x; a <= x + w + .1; a += gx) add(a, y, a, y + h); for (let b = y; b <= y + h + .1; b += gy) add(x, b, x + w, b); });
  if (win) win.push([x + w / 2, y + h / 2]);
}
function facade(g, x, y, w, h, rr, win){
  const bays = Math.max(1, Math.round(w / clamp(h * .62, 11, 24))), bw = w / bays;
  paper(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  for (let i = 0; i < bays; i++){
    const bx = x + i * bw, k = rr(), top = y + h * .16, bh = h * .68;
    if (k < .24){ g.fillStyle = ink(.9); g.fillRect(bx + bw * .2, top, bw * .6, h * .84); lines(g, .5, .4, add => add(bx + bw * .5, top, bx + bw * .5, y + h)); }   // an open door
    else if (k < .44){ const sh = h * .55; g.fillStyle = ink(.72); g.fillRect(bx + 1, top, bw - 2, sh); g.fillStyle = PAPER; for (let d = 0; d < 5; d++) g.fillRect(bx + 2 + rr() * (bw - 5), top + sh - 2.2 - rr() * 4, 1.4, 1.4); brush(g, bx, top + sh + .6, bx + bw, top + sh + .6, 1, .9, rr); if (win) win.push([bx + bw / 2, top + sh / 2]); }   // a shop with something on its shelves
    else if (k < .8) bayWindow(g, bx + bw * .15, top + 1, bw * .7, bh * .72, rr, win);
    else lines(g, .45, .38, add => { for (let d = top; d < y + h; d += 2.6) add(bx + 1, d, bx + bw * (.5 + rr() * .5), d); });   // a plain wall, half ruled
  }
  lines(g, .9, .85, add => { for (let i = 0; i <= bays; i++) add(x + i * bw, y, x + i * bw + (rr() - .5) * .5, y + h); });
  // under the eave, the darkest band in the picture
  hatch(g, [[x, y], [x + w, y], [x + w, y + h * .14], [x, y + h * .19]], .1, 1.3, .8, .85, rr, .02);
  brush(g, x - 1, y + h, x + w + 1, y + h, 1.05, .95, rr);
  hatch(g, [[x, y + h - 2.4], [x + w, y + h - 2.4], [x + w, y + h], [x, y + h]], 1.45, 2.6, .5, .55, rr);
}
function sideWall(g, a, b, drop, rr){   // the side away from the light
  const pts = [a, b, [b[0], b[1] + drop], [a[0], a[1] + drop]]; paper(g, pts); hatch(g, pts, -.95, 2.1, .6, .68, rr, .05); brush(g, a[0], a[1] + drop, b[0], b[1] + drop, .9, .9, rr); brush(g, b[0], b[1], b[0], b[1] + drop, .8, .8, rr);
}

// ── buildings ──
/** a tiled house, long and low, under a roof much wider than it is tall, its corners lifting */
function tiledHouse(g, x, y, w, h, rr, o){
  const bh = Math.min(h, w * .72), top = y + h - bh, sk = w * .1, rh = bh * (.56 + rr() * .08), over = clamp(w * .06, 2.4, 7), fy = top + rh, lift = clamp(w * .034, 1.2, 4.2), fh = bh - rh;
  const E0 = [x - over, fy], E1 = [x + w - sk + over * .5, fy], E2 = [x + w + over * .5, fy - sk * .62], R0 = [x + w * .09, top + rh * .03], R1 = [x + w - sk * 1.2, top];
  wash(g, x + w * .58, y + h * .96, w * .62, h * .14, .05, rr);
  sideWall(g, [E1[0] - over * .5, fy], [E2[0] - over * .5, E2[1]], fh * .94, rr);
  facade(g, x + over * .5, fy, E1[0] - E0[0] - over * 1.4, fh, rr, o.win);
  // the hip, away from the light
  tileSlope(g, R1, R1, [E2[0], E2[1] - lift], [E1[0], E1[1] - lift], rr, { sun: 0, dark: 1, gap: 2 });
  poly(g, [R1, [E2[0], E2[1] - lift], [E1[0], E1[1] - lift]]); g.fillStyle = ink(.2); g.fill();
  tileSlope(g, R0, R1, E1, E0, rr, { lift, sun: o.sun, dark: o.dark, gap: clamp(w * .02, 2, 2.7) });
  const a = [E0[0], E0[1] - lift], b = [E1[0], E1[1] - lift];
  swoop(g, a, b, lift, clamp(w * .012, 1, 1.9), .96, rr); endTiles(g, a, b, lift, rr); swoop(g, b, [E2[0], E2[1] - lift], -.4, 1, .92, rr);
  // the ridge: the heaviest stroke on the house, turned up at both ends
  swoop(g, [R0[0] - w * .03, R0[1] - w * .022], [R1[0] + w * .025, R1[1] - w * .02], w * .012, clamp(w * .02, 1.3, 3.2), .98, rr);
  brush(g, R0[0], R0[1], a[0] + over * .6, a[1] + lift * .3, 1.1, .94, rr); brush(g, R1[0], R1[1], b[0], b[1], 1, .94, rr);
}
/** the same house, gable end to us, under ruled slate */
function gableHouse(g, x, y, w, h, rr, o){
  const fw = w * .6, base = y + h, wallT = y + h * .58, ax = x + fw * .5, ay = y + h * .3, sx = w - fw, sy = -h * .28;
  const tl = [x, wallT], tr = [x + fw, wallT], apex = [ax, ay];
  wash(g, x + w * .55, base - h * .1, w * .55, h * .2, .02, rr);
  sideWall(g, tr, [tr[0] + sx, tr[1] + sy], base - wallT, rr);
  const slope = [apex, [apex[0] + sx, apex[1] + sy], [tr[0] + sx + 1.5, tr[1] + sy + 1], [tr[0] + 1.5, tr[1] + 1]];
  paper(g, slope); poly(g, slope); g.fillStyle = ink(.08 + o.dark * .16); g.fill();
  const n = Math.max(4, Math.round(Math.hypot(tr[0] - apex[0], tr[1] - apex[1]) / 2.3));
  lines(g, .7, .8, add => { for (let i = 0; i <= n; i++){ const t = i / n, a = P(slope[0], slope[3], t), b = P(slope[1], slope[2], t), s = rr() * .1, e = 1 - rr() * .08; if (rr() < .86){ const p = P(a, b, s), q = P(a, b, e); add(p[0], p[1], q[0], q[1]); } } });
  const wall = [[x, base], tl, apex, tr, [x + fw, base]]; paper(g, wall);
  lines(g, .42, .3, add => { for (let d = wallT - 6; d < base; d += 3.2) if (rr() < .4) add(x + 1 + rr() * fw * .4, d, x + fw * (.3 + rr() * .6), d); });
  const dw = fw * .28, dh = (base - wallT) * .72; g.fillStyle = ink(.9); g.fillRect(x + fw * .14, base - dh, dw, dh);
  bayWindow(g, x + fw * .58, wallT + 2.5, fw * .28, dh * .5, rr, o.win);
  brush(g, tl[0] - 2, tl[1] + 1, apex[0], apex[1] - 1.2, 1.25, .95, rr); brush(g, apex[0], apex[1] - 1.2, tr[0] + 2, tr[1] + 1, 1.25, .95, rr);
  longBrush(g, x, wallT, x, base, .9, .85, rr, 0); longBrush(g, x + fw, wallT, x + fw, base, .9, .9, rr, 0); brush(g, x - 1, base, x + fw + 1, base, 1.05, .95, rr);
  brush(g, apex[0], apex[1], apex[0] + sx, apex[1] + sy, 1.3, .95, rr);
  if (o.big && rr() < .5){ const cx = apex[0] + sx * .6, cy = apex[1] + sy * .6; g.fillStyle = PAPER; g.fillRect(cx, cy - 7, 3.6, 7); lines(g, .6, .85, add => { add(cx, cy - 7, cx, cy); add(cx + 3.6, cy - 7, cx + 3.6, cy); add(cx, cy - 7, cx + 3.6, cy - 7); });
    g.strokeStyle = ink(.34); g.lineWidth = .7; g.beginPath(); let px = cx + 1.8, py = cy - 8; g.moveTo(px, py); for (let i = 0; i < 4; i++){ const nx = px + (i % 2 ? -3 : 3.4), ny = py - 3.6; g.quadraticCurveTo(px + (i % 2 ? -3.4 : 3.8), py - 1.8, nx, ny); px = nx; py = ny; } g.stroke(); }
}
/** a flat-roofed shop house with its life on the roof: tank, washing, a box humming */
function shopHouse(g, x, y, w, h, rr, o){
  const sk = w * .13, d = h * (.24 + rr() * .1), fy = y + d, fw = w - sk, fh = h - d;
  wash(g, x + w * .55, y + h * .9, w * .6, h * .2, .02, rr);
  const top = [[x, fy], [x + fw, fy], [x + w, y], [x + sk, y]]; paper(g, top);
  lines(g, .42, .28, add => { for (let i = 1; i < 4; i++){ const t = i / 4; if (rr() < .65){ const a = P(top[0], top[3], t), b = P(top[1], top[2], t); add(a[0], a[1], lerp(a[0], b[0], .3 + rr() * .7), lerp(a[1], b[1], .3 + rr() * .7)); } } });
  const n = 1 + Math.floor(rr() * 3);
  for (let i = 0; i < n; i++){ const u = .12 + rr() * .62, v = .25 + rr() * .5, ix = lerp(lerp(top[0][0], top[1][0], u), lerp(top[3][0], top[2][0], u), v), iy = lerp(fy, y, v), kind = rr();
    if (kind < .36){ const r = clamp(w * .05, 2.4, 5), ty = iy - r * 1.8; g.fillStyle = PAPER; g.fillRect(ix - r, ty, r * 2, r * 1.8); g.beginPath(); g.ellipse(ix, ty, r, r * .4, 0, 0, 7); g.fill(); g.strokeStyle = ink(.85); g.lineWidth = .65; g.stroke(); lines(g, .65, .85, add => { add(ix - r, ty, ix - r, ty + r * 1.8); add(ix + r, ty, ix + r, ty + r * 1.8); }); hatch(g, [[ix, ty], [ix + r, ty], [ix + r, ty + r * 1.8], [ix, ty + r * 1.8]], 1.57, 1.5, .5, .7, rr); }   // a water tank
    else if (kind < .64){ const lw = clamp(w * .28, 12, 26); lines(g, .5, .75, add => { add(ix - lw / 2, iy - 7, ix - lw / 2, iy); add(ix + lw / 2, iy - 7, ix + lw / 2, iy); add(ix - lw / 2, iy - 6.5, ix + lw / 2, iy - 7.5); }); for (let c = 0; c < 4; c++){ const cx = ix - lw / 2 + 2 + c * (lw - 4) / 4, ch = 2.4 + rr() * 2.6; g.fillStyle = PAPER; g.fillRect(cx, iy - 6.8, 2.4, ch); g.strokeStyle = ink(.75); g.lineWidth = .5; g.strokeRect(cx, iy - 6.8, 2.4, ch); } }   // washing
    else { g.fillStyle = PAPER; g.fillRect(ix - 2.6, iy - 3.6, 5.2, 3.6); g.strokeStyle = ink(.85); g.lineWidth = .6; g.strokeRect(ix - 2.6, iy - 3.6, 5.2, 3.6); lines(g, .4, .7, add => { for (let k = 0; k < 3; k++) add(ix - 1.8, iy - 2.8 + k, ix + 1.8, iy - 2.8 + k); }); }
  }
  longBrush(g, top[3][0], top[3][1], top[2][0], top[2][1], .85, .85, rr, .05); brush(g, top[0][0], top[0][1], top[3][0], top[3][1], .85, .85, rr); brush(g, top[1][0], top[1][1], top[2][0], top[2][1], .85, .85, rr);
  sideWall(g, [x + fw, fy], [x + w, y], fh, rr);
  paper(g, [[x, fy], [x + fw, fy], [x + fw, fy + fh], [x, fy + fh]]);
  // floors of windows, then the shop at the street
  const shop = clamp(fh * .42, 9, 22), upper = fh - shop, floors = Math.max(1, Math.round(upper / 11)), cols = Math.max(2, Math.round(fw / 12)), cw = fw / cols, ch = upper / floors;
  for (let r = 0; r < floors; r++) for (let c = 0; c < cols; c++){ const wx = x + c * cw + cw * .2, wy = fy + r * ch + ch * .18, ww = cw * .6, wh = ch * .62; if (rr() < .14) continue; g.fillStyle = ink(rr() < .3 ? .78 : .1); g.fillRect(wx, wy, ww, wh); lines(g, .5, .85, add => { add(wx, wy, wx + ww, wy); add(wx, wy + wh, wx + ww, wy + wh); add(wx, wy, wx, wy + wh); add(wx + ww, wy, wx + ww, wy + wh); add(wx + ww / 2, wy, wx + ww / 2, wy + wh); }); if (o.win) o.win.push([wx + ww / 2, wy + wh / 2]); }
  const sy = fy + upper, kind = rr();
  if (kind < .4){ for (let i = 0, s = Math.max(4, Math.round(fw / 5)); i < s; i++){ const ax = x + i * fw / s; poly(g, [[ax, sy], [ax + fw / s, sy], [ax + fw / s + .4, sy + shop * .36], [ax - .4, sy + shop * .36]]); g.fillStyle = i % 2 ? ink(.76) : PAPER; g.fill(); } brush(g, x - 1, sy + shop * .36, x + fw + 1, sy + shop * .36, .8, .9, rr); g.fillStyle = ink(.55); g.fillRect(x + 2, sy + shop * .4, fw - 4, shop * .6); }   // an awning
  else if (kind < .7){ lines(g, .55, .7, add => { for (let d = sy + 1; d < sy + shop; d += 1.9) add(x + 1, d, x + fw - 1, d); }); }   // a shutter, down
  else { g.fillStyle = ink(.82); g.fillRect(x + 2, sy + shop * .22, fw - 4, shop * .78); g.fillStyle = PAPER; for (let d = 0; d < 6; d++) g.fillRect(x + 3 + rr() * (fw - 7), sy + shop * (.6 + rr() * .3), 1.5, 1.5); }
  const sign = shop * .3; if (kind >= .4){ g.fillStyle = PAPER; g.fillRect(x + 1, sy - 1, fw - 2, sign); g.strokeStyle = ink(.9); g.lineWidth = .65; g.strokeRect(x + 1, sy - 1, fw - 2, sign); lines(g, .6, .85, add => { for (let px = x + 4; px < x + fw - 4; px += 3 + rr() * 3) add(px, sy + 1, px + rr() * 1.4, sy + sign - 2.6); }); }   // a sign, with no words anyone can read
  longBrush(g, x, fy, x, fy + fh, .95, .9, rr, 0); longBrush(g, x + fw, fy, x + fw, fy + fh, .95, .95, rr, 0); longBrush(g, x - 1, fy, x + fw + 1, fy, 1.05, .95, rr, 0); brush(g, x - 1, fy + fh, x + fw + 1, fy + fh, 1.1, .95, rr);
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
function cart(g, x, y, s, rr){   // a handcart, resting
  const w = s * 2.2, h = s * .7; g.fillStyle = PAPER; g.fillRect(x, y - h, w, h);
  lines(g, .75, .92, add => { add(x, y - h, x + w, y - h); add(x, y, x + w, y); add(x, y - h, x, y); add(x + w, y - h, x + w, y); add(x + w, y - h * .5, x + w + s * .95, y - h * 1.2); for (let i = 1; i < 5; i++) add(x + i * w / 5, y - h, x + i * w / 5, y); });
  for (let i = 0; i < 5; i++){ wash(g, x + rr() * w, y - h - 1.3, 2.4, 1.6, .22, rr); } g.fillStyle = PAPER; g.beginPath(); g.arc(x + w * .5, y + s * .1, s * .42, 0, 7); g.fill(); g.strokeStyle = ink(.92); g.lineWidth = .8; g.stroke(); lines(g, .4, .85, add => { for (let i = 0; i < 6; i++){ const a = i / 6 * 3.14; add(x + w * .5 - Math.cos(a) * s * .4, y + s * .1 - Math.sin(a) * s * .4, x + w * .5 + Math.cos(a) * s * .4, y + s * .1 + Math.sin(a) * s * .4); } });
}
function boat(g, x, y, L, rr){   // a moored boat, seen from above and a little to the side
  const pts = [[x - L / 2, y - L * .02], [x - L * .3, y + L * .16], [x + L * .3, y + L * .16], [x + L / 2, y - L * .05], [x + L * .3, y - L * .12], [x - L * .3, y - L * .1]];
  g.fillStyle = PAPER; g.beginPath(); curveThrough(g, pts, true); g.closePath(); g.fill(); g.strokeStyle = ink(.95); g.lineWidth = 1; g.stroke();
  g.save(); g.clip(); lines(g, .5, .7, add => { for (let a = x - L / 2; a < x + L / 2; a += 2.4) add(a, y - L * .14, a + .6, y + L * .18); }); g.restore();
  if (rr() < .6){ const c = [[x - L * .16, y - L * .03], [x + L * .14, y - L * .03], [x + L * .14, y - L * .2], [x - L * .16, y - L * .2]]; paper(g, c); hatch(g, c, 1.2, 1.5, .55, .85, rr, .02); lines(g, .7, .95, add => { add(c[0][0], c[0][1], c[1][0], c[1][1]); add(c[3][0], c[3][1], c[2][0], c[2][1]); add(c[0][0], c[0][1], c[3][0], c[3][1]); add(c[1][0], c[1][1], c[2][0], c[2][1]); }); }
  lines(g, .45, .5, add => { for (let i = 0; i < 4; i++){ const a = x - L * .4 + rr() * L * .8, b = y + L * .2 + rr() * 2.5; add(a, b, a + 3 + rr() * 5, b); } });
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
  const rr = mulberry(4021), f = field(31);
  for (const b of blocks){
    const near = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h], [b.x + b.w / 2, b.y + b.h / 2]].some(([x, y]) => inRiver(x, y, W, H, 8));
    const n = f(b.x / W * 3.4 + 1.3, b.y / H * 2.6 + .4), k = rr();
    b.kind = near ? 'bank' : n < .38 ? (k < .8 ? 'park' : 'plaza') : n > .68 ? (k < .9 ? 'bld' : 'market') : (k < .7 ? 'bld' : k < .9 ? 'market' : k < .95 ? 'plaza' : 'park');
    b.dense = clamp((n - .2) * 1.6, 0, 1);
    // where people may wander inside a block. In a market that's the ground in front of the shops
    b.open = b.kind === 'market' ? { x: b.x, y: b.y + b.h * .42, w: b.w, h: b.h * .58 } : b;
  }
}

function drawLot(g, x, y, w, h, rr, o){
  const k = rr(), style = o.style;
  if (w < 16 || h < 14) return;
  if (style === 'tile' || (style === 'mix' && k < .48)) tiledHouse(g, x, y, w, h, rr, o);
  else if (k < .72) gableHouse(g, x, y + h - Math.min(h, w * .85), w, Math.min(h, w * .85), rr, o);
  else shopHouse(g, x, y, Math.min(w, 90), h, rr, o);
}
/** the wall of a compound along a street: a tile cap, stone below, and a gate now and then */
function compoundWall(g, x, y, w, rr){
  const hgt = 6.5, pts = [[x, y - hgt], [x + w, y - hgt], [x + w, y], [x, y]]; paper(g, pts);
  lines(g, .45, .5, add => { for (let i = 0; i < w / 6; i++){ const a = x + rr() * (w - 6), b = y - rr() * (hgt - 3) - 1; add(a, b, a + 3 + rr() * 3, b); } });
  lines(g, .65, .85, add => { for (let a = x; a < x + w; a += 2.2) add(a, y - hgt - 2.2, a + .3, y - hgt + .3); });
  longBrush(g, x, y - hgt - 2.6, x + w, y - hgt - 2.6, 1.05, .96, rr, 0); longBrush(g, x, y - hgt + .4, x + w, y - hgt + .4, .7, .85, rr, .05); longBrush(g, x, y, x + w, y, 1, .95, rr, .04);
  for (let a = x + 16 + rr() * 30; a < x + w - 16; a += 56 + rr() * 60){ const gw = 11; poly(g, [[a, y - hgt - 2], [a + gw, y - hgt - 2], [a + gw, y], [a, y]]); g.fillStyle = ink(.92); g.fill();
    tileSlope(g, [a - 1, y - hgt - 6.4], [a + gw + 1, y - hgt - 6.4], [a + gw + 3.5, y - hgt - 2.4], [a - 3.5, y - hgt - 2.4], rr, { lift: .8, sun: .3, dark: .9, gap: 1.9 }); swoop(g, [a - 3.5, y - hgt - 3.2], [a + gw + 3.5, y - hgt - 3.2], .8, 1, .95, rr); swoop(g, [a - 2, y - hgt - 7], [a + gw + 2, y - hgt - 7], .3, 1.1, .96, rr); }
}
/** a block is packed: rows of houses behind one another, with roofs overlapping and a black pine showing between them */
function drawBuildings(g, b, rr, env, ok){
  const { W, H, win } = env, f = env.f, style = f(b.x / W * 5, b.y / H * 5) < .46 ? 'tile' : 'mix', walled = style === 'tile' && b.h > 44 && !ok, wallH = walled ? 8 : 0;
  const usable = b.h - wallH, rows = clamp(Math.round(usable / 40), 1, 3), rowH = usable / rows;
  for (let r = 0; r < rows; r++){
    const rh = r === rows - 1 ? rowH * 1.16 : rowH * 1.42, bottom = b.y + usable - (rows - 1 - r) * rowH, ry = bottom - rh;
    const parts = []; let tot = 0, left = b.w; while (left > 0){ const lw = Math.min(left, (rh * (1.25 + rr() * .95))); parts.push(lw); left -= lw; tot += lw; }
    let x = b.x;
    for (const lw of parts){
      const hgt = rh * (.8 + rr() * .2), cy = ry + rh - hgt, clear = !ok || ok(x, ry + rh, lw, rh);
      if (clear && rr() < .3) { const s = clamp(rh * .44, 8, 23), px = x + lw * (.15 + rr() * .7); (rr() < .78 ? pine : leafTree)(g, px, cy + hgt * .42, s, rr); }
      if (clear && rr() > .05 + (1 - b.dense) * .14) drawLot(g, x + 1.2, cy, lw - 2.4, hgt, rr, { win, sun: .35 + rr() * .6, dark: .3 + b.dense * .7, style, big: rh > 40 });
      x += lw;
    }
  }
  if (walled) compoundWall(g, b.x, b.y + b.h, b.w, rr);
}
function drawPark(g, b, rr){
  const { x, y, w, h } = b;
  grass(g, x, y, w, h, Math.floor(w * h / 160), rr);
  // a path, in two loose lines
  const py = y + h * (.35 + rr() * .3), pz = y + h * (.35 + rr() * .3);
  lines(g, .55, .4, add => { add(x, py, x + w, pz); add(x, py + 6, x + w, pz + 7); });
  const items = [], n = Math.max(2, Math.floor(w * h / 2400));
  if (w > 70 && h > 50 && rr() < .55){ const px = x + w * (.3 + rr() * .4), pyy = y + h * (.5 + rr() * .2), r = Math.min(w, h) * .24; items.push({ y: pyy + r * .4, draw: () => { g.fillStyle = PAPER; g.beginPath(); curveThrough(g, blobPts(px, pyy, r * 1.3, r * .62, 10, .2, rr), true); g.closePath(); g.fill(); g.strokeStyle = ink(.85); g.lineWidth = .9; g.stroke(); lines(g, .45, .5, add => { for (let i = 0; i < 12; i++){ const a = px + (rr() - .5) * r * 1.8, c = pyy + (rr() - .5) * r * .8; add(a, c, a + 3 + rr() * 5, c); } }); rock(g, px + r * 1.1, pyy + r * .4, 3.6, rr); rock(g, px - r * 1.05, pyy + r * .25, 2.6, rr); } }); }
  // pines stand in groves: the blacks of the picture come in clumps, as in 태평성시도
  for (let i = 0, groves = Math.max(1, Math.round(n / 2.4)); i < groves; i++){ const gx = x + 14 + rr() * (w - 28), gy = y + h * (.4 + rr() * .58), c = 2 + Math.floor(rr() * 4); for (let k = 0; k < c; k++){ const tx = clamp(gx + (rr() - .5) * 44, x + 6, x + w - 6), ty = clamp(gy + (rr() - .5) * 20, y + 16, y + h), s = clamp(h * (.2 + rr() * .14), 10, 26); items.push({ y: ty, draw: () => pine(g, tx, ty, s, rr) }); } }
  for (let i = 0; i < n; i++){ const tx = x + 8 + rr() * (w - 16), ty = y + 12 + rr() * (h - 14), s = clamp(h * (.14 + rr() * .12), 7, 18), r = rr(); items.push({ y: ty, draw: () => { if (r < .78) leafTree(g, tx, ty, s * .9, rr); else rock(g, tx, ty, s * .3, rr); } }); }
  if (w > 80 && h > 56 && rr() < .5){ const px = x + w * (.2 + rr() * .5), py2 = y + h * .1, s = clamp(h * .46, 26, 54); items.push({ y: py2 + s, draw: () => pavilion(g, px, py2, s * 1.05, s, rr) }); }
  items.sort((a, c) => a.y - c.y); for (const it of items) it.draw();
}
/** a small open pavilion with a tiled roof and four posts */
function pavilion(g, x, y, w, h, rr){
  const rh = h * .55, over = 3, E0 = [x - over, y + rh], E1 = [x + w + over, y + rh], R0 = [x + w * .3, y], R1 = [x + w * .7, y];
  lines(g, 1.05, .95, add => { for (let i = 0; i < 3; i++){ const a = x + 2 + i * (w - 4) / 2; add(a, y + rh, a, y + h); } });
  lines(g, .7, .7, add => { add(x, y + h * .88, x + w, y + h * .88); });
  tileSlope(g, R0, R1, E1, E0, rr, { lift: 1.8, sun: .6, dark: .8, gap: 2.2 }); swoop(g, E0, E1, 2.2, 1.4, .95, rr); endTiles(g, E0, E1, 1.6, rr); swoop(g, [R0[0] - 2, R0[1] - 1.6], [R1[0] + 2, R1[1] - 1.6], .5, 1.5, .98, rr);
  brush(g, R0[0], R0[1], E0[0], E0[1] - 1.8, 1, .92, rr); brush(g, R1[0], R1[1], E1[0], E1[1] - 1.8, 1, .92, rr);
}
function drawMarket(g, b, rr, env){
  const { x, y, w, h } = b, items = [], open = b.open, backH = open.y - y;
  // a row of shops behind, then stalls, and the open ground in front is where people mill about
  if (backH > 16) drawBuildings(g, { x, y, w, h: backH, dense: .8 }, rr, { ...env, f: () => .9 });
  lines(g, .5, .22, add => { for (let i = 0; i < open.w * open.h / 300; i++){ const a = x + rr() * w, c = open.y + rr() * open.h; add(a, c, a + 2 + rr() * 3, c + (rr() - .5)); } });
  const n = Math.max(2, Math.floor(w / 22)), sw = (w - 6) / n, sh = clamp(open.h * .34, 11, 20);
  for (let i = 0; i < n; i++){ if (rr() < .1) continue; const sx = x + 3 + i * sw, sy = open.y + rr() * 2; items.push({ y: sy + sh, draw: () => stall(g, sx + 1, sy, sw - 2.4, sh, rr) }); }
  for (let i = 0, m = Math.max(1, Math.floor(w / 38)); i < m; i++){ const px = x + 12 + (i + rr() * .5) * (w - 22) / m, py = y + h * (.84 + rr() * .1), r = clamp(open.h * .2, 6, 12); items.push({ y: py, draw: () => parasol(g, px, py - r, r, rr) }); }
  if (open.h > 40){ const cy = y + h * .7, cx = x + w * .12 + rr() * w * .6; items.push({ y: cy, draw: () => cart(g, cx, cy, 5.2, rr) }); }
  for (let i = 0; i < 9; i++){ const a = x + 4 + rr() * (w - 8), c = open.y + open.h * (.45 + rr() * .5); items.push({ y: c, draw: () => { g.fillStyle = PAPER; const r = 1.8 + rr() * 1.6; g.beginPath(); g.ellipse(a, c, r, r * .75, 0, 0, 7); g.fill(); g.strokeStyle = ink(.85); g.lineWidth = .55; g.stroke(); lines(g, .4, .7, add => { add(a - r * .7, c - r * .2, a + r * .7, c - r * .2); add(a - r * .7, c + r * .2, a + r * .7, c + r * .2); }); } }); }   // baskets and jars
  items.sort((a, c) => a.y - c.y); for (const it of items) it.draw();
}
function drawPlaza(g, b, rr){
  const { x, y, w, h } = b, cx = x + w / 2, cy = y + h / 2;
  // a few paving stones showing, here and there, the rest left to the paper
  lines(g, .42, .32, add => { for (let i = 0; i < w * h / 500; i++){ const a = x + rr() * (w - 12), c = y + rr() * (h - 6), pw = 5 + rr() * 5, ph = 3 + rr() * 2; add(a, c, a + pw, c); add(a, c + ph, a + pw, c + ph); add(a, c, a, c + ph); add(a + pw, c, a + pw, c + ph); } });
  const r = Math.min(w, h) * .13, kind = rr();
  if (kind < .5){ // a well
    g.fillStyle = PAPER; g.beginPath(); g.ellipse(cx, cy, r, r * .55, 0, 0, 7); g.fill(); g.strokeStyle = ink(.92); g.lineWidth = 1; g.stroke(); g.fillStyle = ink(.86); g.beginPath(); g.ellipse(cx, cy, r * .68, r * .36, 0, 0, 7); g.fill();
    lines(g, .8, .92, add => { add(cx - r, cy, cx - r, cy - r * 1.4); add(cx + r, cy, cx + r, cy - r * 1.4); add(cx - r * 1.1, cy - r * 1.4, cx + r * 1.1, cy - r * 1.4); add(cx, cy - r * 1.4, cx, cy - r * .3); });
  } else { // a stone lantern
    const s = r * 1.3; hatch(g, [[cx - s * .3, cy - s], [cx + s * .3, cy - s], [cx + s * .3, cy], [cx - s * .3, cy]], 1.4, 1.5, .5, .4, rr); lines(g, .9, .92, add => { add(cx - s * .3, cy - s, cx - s * .3, cy); add(cx + s * .3, cy - s, cx + s * .3, cy); add(cx - s * .46, cy, cx + s * .46, cy); }); swoop(g, [cx - s * .6, cy - s], [cx + s * .6, cy - s], .4, 1.3, .95, rr); g.fillStyle = ink(.9); g.fillRect(cx - s * .13, cy - s * .86, s * .26, s * .3);
  }
  for (const [tx, ty] of [[x + 8, y + 12], [x + w - 8, y + h * .45], [x + w * .25, y + h - 2]]) if (rr() < .6) (rr() < .5 ? pine : leafTree)(g, tx, ty, clamp(h * .17, 7, 15), rr);
}
function drawBank(g, b, rr, env){
  const { W, H } = env, clear = (x, y, w, h) => [[x, y], [x + w, y], [x, y - h], [x + w, y - h], [x + w / 2, y - h / 2]].every(([a, c]) => !inRiver(a, c, W, H, 10));
  drawBuildings(g, b, rr, env, clear);
  // whatever the houses leave along the water: willows, grass
  for (let i = 0, n = Math.round(b.w / 26); i < n; i++){ const tx = b.x + rr() * b.w, ty = b.y + rr() * b.h; if (inRiver(tx, ty, W, H, 12) || !inRiver(tx, ty, W, H, 34)) continue; if (rr() < .55) willow(g, tx, ty, clamp(b.h * .3, 11, 26), rr); else grass(g, tx - 10, ty - 6, 20, 12, 5, rr); }
}

// ── streets ──
function streetLife(g, env, rr){
  const { nodes, streetsX, streetsY, W, H } = env;
  // the kerbs lift and land, so the streets are bare paper with an edge drawn only here and there
  for (const n of nodes){
    if (n.x < -30 || n.x > W + 30 || n.y > H + 30 || inRiver(n.x, n.y, W, H, 24)) continue;
    setDepth(n.y, H);
    const k = rr();
    if (k < .34){ const dir = rr() < .5; lines(g, 1.4, .82, add => { for (let i = -2; i <= 2; i++){ if (dir) add(n.x + 19, n.y + i * 5.2, n.x + 30, n.y + i * 5.2); else add(n.x + i * 6, n.y + 16, n.x + i * 6, n.y + 27); } }); }   // a crossing, in five bars
    else if (k < .46){ g.strokeStyle = ink(.85); g.lineWidth = .8; g.beginPath(); g.ellipse(n.x + (rr() - .5) * 18, n.y + (rr() - .5) * 8, 3.8, 2.3, 0, 0, 7); g.stroke(); }   // a manhole
    else if (k < .55) cart(g, n.x + 20 + rr() * 30, n.y + 11 + rr() * 2, 5, rr);
    // a puddle with the sky in it
    if (rr() < .1){ const px = n.x + 24 + rr() * 50, py = n.y + (rr() - .5) * 12; lines(g, .5, .6, add => { for (let i = 0; i < 4; i++) add(px + rr() * 4, py + i * 1.7, px + 8 + rr() * 8, py + i * 1.7); }); }
  }
}
/** poles and sagging wires: the long diagonals over the top of everything */
function wires(g, env, rr){
  const { blocks, W, H } = env, poles = [];
  for (const b of blocks){ if (b.x > W || b.y > H || b.y < 30 || b.kind === 'park' || rr() > .3) continue; const x = b.x + b.w + 3, y = b.y + b.h + 2; if (!inRiver(x, y, W, H, 30)) poles.push([x, y, clamp((y / H) * 46, 18, 42)]); }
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
/** wherever a street meets the water, a bridge: the walkers already cross here */
function drawBridges(g, env, rr){
  const { W, H, streetsX, streetsY } = env;
  for (const sy of streetsY){ if (sy < -10 || sy > H + 10 || !inRiver(riverX(sy, W, H), sy, W, H)) continue; setDepth(sy, H);
    const hw = riverHW(sy, W, H) + 3, c = riverX(sy, W, H), x0 = c - hw - 3, x1 = c + hw + 3, y0 = sy - 11, y1 = sy + 11, rise = hw * .12;
    const deck = () => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(c, y0 - rise * 2, x1, y0); g.lineTo(x1, y1); g.quadraticCurveTo(c, y1 - rise * 2, x0, y1); g.closePath(); };
    deck(); g.fillStyle = PAPER; g.fill(); g.save(); deck(); g.clip(); lines(g, .5, .5, add => { for (let a = x0; a < x1; a += 4.2) if (rr() < .8) add(a, y0 - rise * 2, a + .4, y1); }); g.restore();
    for (const ey of [y0, y1]){ g.strokeStyle = ink(.95); g.lineWidth = 1.1; g.beginPath(); g.moveTo(x0, ey); g.quadraticCurveTo(c, ey - rise * 2, x1, ey); g.stroke(); lines(g, .8, .9, add => { for (let k = 0; k <= 7; k++){ const t = k / 7, a = lerp(x0, x1, t), b = ey - rise * 4 * t * (1 - t); add(a, b, a, b - 3.6); } }); g.strokeStyle = ink(.85); g.lineWidth = .7; g.beginPath(); g.moveTo(x0, ey - 3.6); g.quadraticCurveTo(c, ey - 3.6 - rise * 2, x1, ey - 3.6); g.stroke(); }
    hatch(g, [[x0 + 4, y1], [x1 - 4, y1], [x1 - 4, y1 + 3.2], [x0 + 4, y1 + 3.2]], .15, 1.2, .55, .78, rr, .03);
  }
  for (const sx of streetsX){ // a street going down the picture crosses the slanting river further along
    for (let y = streetsY[0]; y < H; y += 6){ if (!inRiver(sx, y, W, H)) continue; let e = y; while (e < H + 10 && inRiver(sx, e, W, H)) e += 3; setDepth(y, H);
      const y0 = y - 5, y1 = e + 5, x0 = sx - 13, x1 = sx + 13, rail = (x, bow) => { g.strokeStyle = ink(.95); g.lineWidth = 1.05; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + bow, (y0 + y1) / 2, x, y1); g.stroke(); lines(g, .8, .9, add => { for (let k = 0, m = Math.round((y1 - y0) / 11); k <= m; k++){ const t = k / m; add(x + bow * 2 * t * (1 - t), lerp(y0, y1, t), x + bow * 2 * t * (1 - t), lerp(y0, y1, t) - 3.4); } }); };
      poly(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); g.fillStyle = PAPER; g.fill();
      lines(g, .5, .52, add => { for (let a = y0; a < y1; a += 3.8) if (rr() < .82) add(x0 + 1, a, x1 - 1, a + .3); });
      rail(x0, -1.6); rail(x1, 1.6);
      hatch(g, [[x1 + 1, y0 + 2], [x1 + 4, y0 + 2], [x1 + 4, y1 - 2], [x1 + 1, y1 - 2]], 1.1, 1.3, .55, .75, rr, .03);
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
  depth = 1;
  const m = g.createLinearGradient(0, base * .7, 0, base + 3); m.addColorStop(0, 'rgba(244,240,230,0)'); m.addColorStop(1, 'rgba(244,240,230,1)'); g.fillStyle = m; g.fillRect(-1, base * .7, W + 2, base * .3 + 3);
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
    if (b.kind === 'bld') { hatch(g, [[b.x + b.w, b.y + 4], [b.x + b.w + 6, b.y + 7], [b.x + b.w + 6, b.y + b.h + 4], [b.x + b.w, b.y + b.h]], -.9, 2.8, .5, .36, rr, .1); }
    if (b.kind === 'park') drawPark(g, b, rr);
    else if (b.kind === 'market') drawMarket(g, b, rr, env);
    else if (b.kind === 'plaza') drawPlaza(g, b, rr);
    else if (b.kind === 'bank') drawBank(g, b, rr, env);
    else drawBuildings(g, b, rr, env);
  }
  depth = 1;
  drawBridges(g, env, rr);
  wires(g, env, rr);
  depth = 1;
  // paper grain, over the ink as well
  const size = Math.min(canvas.width, 1024), grain = g.createImageData(size, size), d = grain.data;
  for (let i = 0; i < d.length; i += 4){ const v = 128 + (Math.random() - .5) * 60; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 11; }
  const gc = document.createElement('canvas'); gc.width = gc.height = size; gc.getContext('2d').putImageData(grain, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; for (let x = 0; x < canvas.width; x += size) for (let y = 0; y < canvas.height; y += size) g.drawImage(gc, x, y); g.restore();
}
