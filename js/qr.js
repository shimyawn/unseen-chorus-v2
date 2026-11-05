// Unseen Chorus — Version B: QR codes, drawn here so the piece needs no internet. Byte mode, error correction M,
// versions 1–6 (up to 106 bytes, far more than the short address used). Follows ISO/IEC 18004.
const VERSIONS = { 1: [16, 10, 1], 2: [28, 16, 1], 3: [44, 26, 1], 4: [64, 18, 2], 5: [86, 24, 2], 6: [108, 16, 4] };   // data codewords, EC per block, blocks

// GF(256) with the QR polynomial
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++){ EXP[i] = x; LOG[x] = i; x = x * 2 ^ (x >= 128 ? 0x11D : 0); }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function generator(n){ let g = [1]; for (let i = 0; i < n; i++){ const next = new Array(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; } return g; }
/** Reed–Solomon error correction codewords */
export function rsEncode(data, n){ const g = generator(n), r = new Array(n).fill(0); for (const d of data){ const f = d ^ r[0]; r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); } return r; }

function pickVersion(bytes){ for (let v = 1; v <= 6; v++) if (bytes <= VERSIONS[v][0] - 2) return v; throw new Error('QR text too long'); }

function codewords(bytes, v){
  const [total, ecLen, blocks] = VERSIONS[v], bits = [];
  const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push(val >> i & 1); };
  push(4, 4); push(bytes.length, 8); for (const b of bytes) push(b, 8);
  push(0, Math.min(4, total * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  for (let pad = 0xEC; data.length < total; pad ^= 0xEC ^ 0x11) data.push(pad);
  const len = total / blocks, parts = [], ecs = [];
  for (let i = 0; i < blocks; i++){ const b = data.slice(i * len, (i + 1) * len); parts.push(b); ecs.push(rsEncode(b, ecLen)); }
  const out = [];
  for (let i = 0; i < len; i++) for (const b of parts) out.push(b[i]);
  for (let i = 0; i < ecLen; i++) for (const e of ecs) out.push(e[i]);
  return out;
}
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

function build(v, words, mask){
  const size = 17 + 4 * v, m = Array.from({ length: size }, () => new Array(size).fill(false)), fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const put = (x, y, on) => { m[y][x] = on; fn[y][x] = true; };
  for (let i = 0; i < size; i++){ put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){ const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < size && y >= 0 && y < size) put(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  if (v > 1){ const c = size - 7; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) put(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
  // format information (EC level M = 00)
  const d = mask; let rem = d; for (let i = 0; i < 10; i++) rem = rem << 1 ^ (rem >> 9) * 0x537;
  const f = (d << 10 | rem) ^ 0x5412, bit = i => (f >> i & 1) === 1;
  for (let i = 0; i <= 5; i++) put(8, i, bit(i));
  put(8, 7, bit(6)); put(8, 8, bit(7)); put(7, 8, bit(8));
  for (let i = 9; i < 15; i++) put(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) put(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) put(8, size - 15 + i, bit(i));
  put(8, size - 8, true);
  // data, in the zigzag
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2){
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++){
      const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - vert : vert;
      if (fn[y][x]) continue;
      const on = i < words.length * 8 && (words[i >> 3] >> 7 - (i & 7) & 1) === 1; i++;
      m[y][x] = on !== (MASKS[mask](x, y) === 0);
    }
  }
  return m;
}
function penalty(m){
  const n = m.length; let score = 0, dark = 0;
  for (const dir of [0, 1]) for (let a = 0; a < n; a++){
    let run = 1, hist = 0;
    for (let b = 0; b < n; b++){
      const on = dir ? m[b][a] : m[a][b];
      if (b && on === (dir ? m[b - 1][a] : m[a][b - 1])){ run++; if (run === 5) score += 3; else if (run > 5) score++; } else run = 1;
      hist = (hist << 1 | on) & 0x7FF;
      if (b >= 10 && (hist === 0x5D || hist === 0x5D0)) score += 40;
    }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ if (m[y][x]) dark++; if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3; }
  return score + Math.floor(Math.abs(dark * 20 / (n * n) - 10)) * 10;
}
/** text → matrix of booleans (true = dark) */
export function encodeQR(text){
  const bytes = Array.from(new TextEncoder().encode(text)), v = pickVersion(bytes.length), words = codewords(bytes, v);
  let best = null, low = Infinity;
  for (let mask = 0; mask < 8; mask++){ const m = build(v, words, mask), p = penalty(m); if (p < low){ low = p; best = m; } }
  return best;
}
/**
 * Draw on a canvas in whole device pixels per cell, which is what keeps a small code readable.
 * cssPx: wanted size on screen · dark: module colour · light: background, or null to let what's behind show
 * (it must then be pale, and leave the 4-cell quiet zone clear).
 */
export function drawQR(canvas, text, cssPx, { dark = '#000', light = '#fff', dpr = 1, minCell = 2, dots = false } = {}){
  const m = encodeQR(text), quiet = 4, cells = m.length + quiet * 2, scale = Math.max(minCell, Math.round(cssPx * dpr / cells)), side = cells * scale;
  canvas.width = canvas.height = side; canvas.style.width = canvas.style.height = side / dpr + 'px';
  const g = canvas.getContext('2d'); g.clearRect(0, 0, side, side);
  if (light){ g.fillStyle = light; g.fillRect(0, 0, side, side); }
  // dots: round data modules, softer to look at. The three corner squares stay solid: they are what a reader finds first
  const n = m.length, corner = (x, y) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  g.fillStyle = dark; m.forEach((row, y) => row.forEach((on, x) => {
    if (!on) return; const X = (x + quiet) * scale, Y = (y + quiet) * scale;
    if (dots && !corner(x, y) && scale >= 3){ g.beginPath(); g.arc(X + scale / 2, Y + scale / 2, scale * .47, 0, Math.PI * 2); g.fill(); } else g.fillRect(X, Y, scale, scale);
  }));
}
