// 氣色 — the one QR at any length (2 Dec, docs/FLOW.md §2). js/qr.js stops at version 6 (106 bytes); a link page#pass~key with a Korean
// or Chinese name goes past that. This draws with the vendored qrcode-generator 1.4.4 (MIT, vendor/qrcode-generator.js, unchanged),
// with the same options and canvas behaviour as js/qr.js drawQR, so a screen can swap one for the other.
//
// The vendored file is a classic script (it defines a global `qrcode`; its UMD tail exports nothing to ES modules), so this module loads it
// once as a <script> next to the page. Await `qrReady` before the first draw (the Aurascope: at start-up). If it is not loaded yet,
// drawQRLink returns false and draws nothing; it never throws.
const SRC = new URL('../vendor/qrcode-generator.js', import.meta.url).href;
export const qrReady = globalThis.qrcode ? Promise.resolve(true) : typeof document === 'undefined' ? Promise.resolve(false) : new Promise(res => {
  const prior = [...document.scripts].find(s => s.src === SRC);
  const s = prior || Object.assign(document.createElement('script'), { src: SRC, async: true });
  s.addEventListener('load', () => res(!!globalThis.qrcode)); s.addEventListener('error', () => res(false));
  if (!prior) document.head.appendChild(s); else if (globalThis.qrcode) res(true);
});

/** the modules of a QR for `text` (UTF-8 bytes, error correction M, smallest version that fits) → boolean[][], or null */
export function qrModules(text){ const Q = globalThis.qrcode; if (!Q) return null;
  const q = Q(0, 'M'); q.addData(unescape(encodeURIComponent(String(text))), 'Byte'); q.make();   // bytes as Latin-1 chars = UTF-8 on the wire
  const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x))); }

/** drawQR's twin (js/qr.js): same arguments, same quiet zone (4), same dots option (round data modules, solid corner squares) */
export function drawQRLink(canvas, text, cssPx, { dark = '#000', light = '#fff', dpr = 1, minCell = 2, dots = false } = {}){
  const m = qrModules(text); if (!m) return false;
  const quiet = 4, cells = m.length + quiet * 2, scale = Math.max(minCell, Math.round(cssPx * dpr / cells)), side = cells * scale;
  canvas.width = canvas.height = side; canvas.style.width = canvas.style.height = side / dpr + 'px';
  const g = canvas.getContext('2d'); g.clearRect(0, 0, side, side);
  if (light){ g.fillStyle = light; g.fillRect(0, 0, side, side); }
  const n = m.length, corner = (x, y) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  g.fillStyle = dark; m.forEach((row, y) => row.forEach((on, x) => {
    if (!on) return; const X = (x + quiet) * scale, Y = (y + quiet) * scale;
    if (dots && !corner(x, y) && scale >= 3){ g.beginPath(); g.arc(X + scale / 2, Y + scale / 2, scale * .47, 0, Math.PI * 2); g.fill(); } else g.fillRect(X, Y, scale, scale);
  }));
  return true;
}
