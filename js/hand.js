// Hand-drawn primitives from v0.3 world (Hayeon's previous version), moved out of world.html so the
// Version B modules draw in the same line. Unchanged. No ctx.arc for people.
export const INK = 'rgba(59,53,48,0.86)';
export const INK_SOFT = 'rgba(59,53,48,0.45)';
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function mulberry(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hsl(h, s, l, a = 1){ return `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`; }
export const hslStr = (c, a = 1, dl = 0) => `hsla(${c.h},${c.s}%,${Math.max(0, Math.min(100, c.l + dl))}%,${a})`;

// 손그림 곡선: 점들을 지나는 Catmull-Rom → Bezier
export function curveThrough(ctx, pts, closed){
  const n = pts.length; if (n < 2) return;
  const P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  ctx.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++){
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
}
// 떨리는 블롭(원 아님): 각도·반지름에 jitter
export function blobPts(cx, cy, rx, ry, n, jit, rr, squash){
  const pts = []; const off = rr() * TAU;
  for (let i = 0; i < n; i++){
    const a = off + i / n * TAU + (rr() - .5) * .35;
    const k = 1 + (rr() - .5) * jit;
    let x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    if (squash && y > 0) x *= squash;
    pts.push([cx + x, cy + y]);
  }
  return pts;
}
export function fillBlob(ctx, pts, fill){ ctx.beginPath(); curveThrough(ctx, pts, true); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
// 스케치 외곽선: 같은 모양을 살짝 어긋나게 두 번, 끝을 열어둠
export function sketchBlob(ctx, pts, rr, w, alpha = 1){
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.globalAlpha *= alpha; ctx.lineWidth = w;
  ctx.beginPath(); curveThrough(ctx, pts.concat([pts[0], pts[1]].map(p => [p[0] + (rr() - .5) * w, p[1] + (rr() - .5) * w])), false); ctx.stroke();
  ctx.globalAlpha *= .45; ctx.lineWidth = w * .6;
  ctx.beginPath(); curveThrough(ctx, pts.map(p => [p[0] + (rr() - .5) * w * 1.4, p[1] + (rr() - .5) * w * 1.4]), false); ctx.stroke();
  ctx.restore();
}
// 떨리는 선
export function wline(ctx, x1, y1, x2, y2, rr, j = 1, w = 1, color = INK, alpha = 1){
  const len = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(2, Math.round(len / 16));
  const nx = -(y2 - y1) / (len || 1), ny = (x2 - x1) / (len || 1);
  const pts = [];
  for (let i = 0; i <= n; i++){ const t = i / n; const o = (i === 0 || i === n) ? (rr() - .5) * j * .6 : (rr() - .5) * j; pts.push([lerp(x1, x2, t) + nx * o, lerp(y1, y2, t) + ny * o]); }
  // 시작/끝 살짝 넘치게
  ctx.save(); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= alpha;
  ctx.lineWidth = w; ctx.beginPath(); curveThrough(ctx, pts, false); ctx.stroke();
  ctx.lineWidth = w * .5; ctx.globalAlpha *= .5; ctx.beginPath(); curveThrough(ctx, pts.map(p => [p[0] + (rr() - .5) * j, p[1] + (rr() - .5) * j]), false); ctx.stroke();
  ctx.restore();
}
