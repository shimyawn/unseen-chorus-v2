// 氣色 — me.html's QR (2 Dec): the one QR is a link (js/pass.js passUrl), drawn with the vendored qrcode-generator (any length),
// error correction L (6 Dec: the longer Pages address stays at version 5; a screen does not smudge), black on white, a 4-module quiet zone. Needs vendor/qrcode-generator.js loaded first.
// 7 Dec (Hayeon: "QR 자체의 디자인도 꼭 제대로"): the QR is drawn in the aura's own ink, round modules, round eyes, and the three eyes'
// pupils in the colours of the year, month and day stems — every birthday gets its own QR. Read back by the camera's reader in
// tests/qr-e2e.py (simulated webcam, 30 cm); a variant that does not read there is not drawn.
const EYE = (n, x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** opts: { ink = '#000', pupils = [year, month, day] colours or null, round = true (the eyes), dots = false (round modules: tests/me-render.py could not read them at every size) } */
export function drawLinkQR(canvas, text, cssPx, dpr = 1, { ink = '#000', pupils = null, round = true, dots = false } = {}){
  const q = globalThis.qrcode(0, 'L'); q.addData(String(text), 'Byte'); q.make();
  const n = q.getModuleCount(), quiet = 4, cells = n + quiet * 2, scale = Math.max(2, Math.floor(cssPx * dpr / cells)), side = cells * scale;
  canvas.width = canvas.height = side; canvas.style.width = canvas.style.height = (side / dpr) + 'px';
  const g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, side, side); g.fillStyle = ink;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){ if (!q.isDark(r, c) || EYE(n, c, r)) continue; const X = (c + quiet) * scale, Y = (r + quiet) * scale;
    if (dots && scale >= 3){ rr(g, X + scale * .04, Y + scale * .04, scale * .92, scale * .92, scale * .32); g.fill(); } else g.fillRect(X, Y, scale, scale); }
  [[0, 0], [n - 7, 0], [0, n - 7]].forEach(([fx, fy], i) => { const X = (fx + quiet) * scale, Y = (fy + quiet) * scale, W = 7 * scale, R = round ? scale : 0;
    g.fillStyle = ink; rr(g, X, Y, W, W, R * 2.2); g.fill(); g.fillStyle = '#fff'; rr(g, X + scale, Y + scale, W - 2 * scale, W - 2 * scale, R * 1.4); g.fill();
    g.fillStyle = pupils && pupils[i] ? pupils[i] : ink; rr(g, X + 2 * scale, Y + 2 * scale, W - 4 * scale, W - 4 * scale, R * 1.1); g.fill(); });
  return { modules: n, css: side / dpr };
}
