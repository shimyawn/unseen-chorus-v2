// 氣色 — me.html's QR (2 Dec): the one QR is a link (js/pass.js passUrl), drawn with the vendored qrcode-generator (any length),
// error correction M, crisp square modules, black on white, a 4-module quiet zone. Needs vendor/qrcode-generator.js loaded first.
export function drawLinkQR(canvas, text, cssPx, dpr = 1){
  const q = globalThis.qrcode(0, 'M'); q.addData(String(text), 'Byte'); q.make();
  const n = q.getModuleCount(), quiet = 4, cells = n + quiet * 2, scale = Math.max(2, Math.floor(cssPx * dpr / cells)), side = cells * scale;
  canvas.width = canvas.height = side; canvas.style.width = canvas.style.height = (side / dpr) + 'px';
  const g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, side, side); g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
  return { modules: n, css: side / dpr };
}
