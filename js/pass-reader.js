// 氣色 — the Aurascope reads a pass (27 Nov, docs/QR-FIRST.md step 2). A visitor holds their phone up; this finds the QR in the camera
// picture and gives back its text and where it is. Chrome's own BarcodeDetector where it exists (macOS, Android); otherwise jsQR
// (vendor/jsqr.js, loaded only then) on a small copy of the frame. Nothing is stored; a frame is looked at and dropped.
let detector = null, jsqr = null, loading = null; const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
async function engine(){ if (detector || jsqr) return; if (loading) return loading;
  loading = (async () => { try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { detector = new BarcodeDetector({ formats: ['qr_code'] }); return; } } catch (_) {}
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); jsqr = window.jsQR; })();
  return loading; }
/** source: a video, canvas or image. → [{ text, x, y, w }] in the source's own pixels (not mirrored), or [] */
/* (Hayeon, 9 Dec 21:30: "카메라가 흐려서 해상도 엄청 낮은 QR — 카메라 자체에서 CV를 컨트롤해서 인식률을 높인다든지") where something QR-like was
   seen (findQRZones), that square is cut out of the full-resolution frame, enlarged about twice, turned grey and its contrast stretched
   (darkest 3 % → black, brightest 3 % → white: a phone screen's glare and a webcam's haze both lift), then read — before the usual views. */
// QA 9 Dec: sharpening read fewer (3/75 against 6/75), so it is off
export let SHARP = 0, GAMMA = 1; export function setGamma(v){ GAMMA = v; } export function setSharp(v){ SHARP = v; }
const zcv = document.createElement('canvas'), zcx = zcv.getContext('2d', { willReadFrequently: true });
async function readZones(source, zones, sw, sh){ const out = [];
  for (const z of zones.slice(0, 5)){ const side = Math.min(Math.max(sw, sh), z.s * 2.3), x0 = Math.max(0, Math.round(z.x - side / 2)), y0 = Math.max(0, Math.round(z.y - side / 2)), cw = Math.min(sw - x0, Math.round(side)), ch = Math.min(sh - y0, Math.round(side));
    if (cw < 24 || ch < 24) continue; const k = Math.max(1, Math.min(3, 640 / Math.max(cw, ch))), w = Math.round(cw * k), h = Math.round(ch * k);
    if (zcv.width !== w || zcv.height !== h){ zcv.width = w; zcv.height = h; } zcx.imageSmoothingQuality = 'high'; zcx.drawImage(source, x0, y0, cw, ch, 0, 0, w, h);
    const im = zcx.getImageData(0, 0, w, h), d = im.data, n = w * h, Y = new Uint8Array(n), hist = new Uint32Array(256);
    for (let i = 0, p = 0; i < n; i++, p += 4){ const v = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8; Y[i] = v; hist[v]++; }
    let lo = 0, hi = 255, acc = 0; for (; lo < 255; lo++){ acc += hist[lo]; if (acc > n * .03) break; } acc = 0; for (; hi > 0; hi--){ acc += hist[hi]; if (acc > n * .03) break; }
    const sc = 255 / Math.max(24, hi - lo), Z = new Float32Array(n); for (let i = 0; i < n; i++){ const v = (Y[i] - lo) * sc; Z[i] = GAMMA === 1 ? v : 255 * Math.pow(Math.max(0, Math.min(1, v / 255)), GAMMA); }
    // unsharp (9 Dec 23:03): a soft webcam's QR edges pulled back — the picture minus its 5×5 blur, added again (amount SHARP)
    const A = SHARP; if (A > 0){ const B = new Float32Array(n), T = new Float32Array(n), R2 = 2;
      for (let y = 0; y < h; y++){ let acc = 0; for (let x = -R2; x <= R2; x++) acc += Z[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++){ T[y * w + x] = acc / 5; acc += Z[y * w + Math.min(w - 1, x + R2 + 1)] - Z[y * w + Math.max(0, x - R2)]; } }
      for (let x = 0; x < w; x++){ let acc = 0; for (let y = -R2; y <= R2; y++) acc += T[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++){ B[y * w + x] = acc / 5; acc += T[Math.min(h - 1, y + R2 + 1) * w + x] - T[Math.max(0, y - R2) * w + x]; } }
      for (let i = 0; i < n; i++) Z[i] = Z[i] + A * (Z[i] - B[i]); }
    for (let i = 0, p = 0; i < n; i++, p += 4){ const v = Math.max(0, Math.min(255, Z[i])); d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255; }
    zcx.putImageData(im, 0, 0);
    try { if (detector){ const r = await detector.detect(zcv); for (const b of r) out.push({ text: b.rawValue, x: x0 + (b.boundingBox.x + b.boundingBox.width / 2) / k, y: y0 + (b.boundingBox.y + b.boundingBox.height / 2) / k, w: b.boundingBox.width / k }); }
      else if (jsqr){ const r = jsqr(d, w, h, { inversionAttempts: 'attemptBoth' }); if (r && r.data){ const L = r.location; out.push({ text: r.data, x: x0 + (L.topLeftCorner.x + L.bottomRightCorner.x) / 2 / k, y: y0 + (L.topLeftCorner.y + L.bottomRightCorner.y) / 2 / k, w: Math.hypot(L.topRightCorner.x - L.topLeftCorner.x, L.topRightCorner.y - L.topLeftCorner.y) / k }); } } } catch (_) {}
    if (out.length) break; }
  return out; }
export async function readQR(source, maxW = 720, zones = null){ await engine(); const sw = source.videoWidth || source.naturalWidth || source.width, sh = source.videoHeight || source.naturalHeight || source.height; if (!sw || !sh) return [];
  if (zones && zones.length){ const z = await readZones(source, zones, sw, sh); if (z.length) return z; }
  if (detector){ try { const r = await detector.detect(source); return r.map(b => ({ text: b.rawValue, x: b.boundingBox.x + b.boundingBox.width / 2, y: b.boundingBox.y + b.boundingBox.height / 2, w: b.boundingBox.width })); } catch (_) { return []; } }
  if (!jsqr) return [];
  // 6 Dec (tests/qr-e2e.py): a phone QR 40 cm from a 1280×720 webcam is about 110 px; shrunk to 720 px that is 1.4 px a module and
  // jsQR misses it. Each call reads one view in turn — the whole frame shrunk, then the middle, left and right at full resolution —
  // so every view costs about the same as before (≈ 300 k pixels) and a held-up phone is read at full resolution within a second.
  const T = TILES[tile++ % TILES.length], fx = T ? T[0] : 0, fw = T ? T[1] : 1, x0 = Math.round(sw * fx), cw = Math.round(sw * fw), y0 = T ? Math.round(sh * .1) : 0, ch = T ? Math.round(sh * .8) : sh;
  const k = Math.min(1, maxW / cw, T ? 1 : maxW / sw), w = Math.round(cw * k), h = Math.round(ch * k); if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; } cx.drawImage(source, x0, y0, cw, ch, 0, 0, w, h);
  // (9 Dec QA: two friends holding their QRs up together) jsQR finds one code a look: each found code is painted over and the view
  // is read again, so two (or three) phones in one view are all read — BarcodeDetector already gives them all.
  const out = [];
  for (let n = 0; n < 3; n++){ const d = cx.getImageData(0, 0, w, h), r = jsqr(d.data, w, h, { inversionAttempts: 'dontInvert' }); if (!r || !r.data) break;
    const L = r.location, C = [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner], px = x0 + (L.topLeftCorner.x + L.bottomRightCorner.x) / 2 / k, py = y0 + (L.topLeftCorner.y + L.bottomRightCorner.y) / 2 / k;
    out.push({ text: r.data, x: px, y: py, w: Math.hypot(L.topRightCorner.x - L.topLeftCorner.x, L.topRightCorner.y - L.topLeftCorner.y) / k });
    const xs = C.map(c => c.x), ys = C.map(c => c.y), m = .15 * (Math.max(...xs) - Math.min(...xs)); cx.fillStyle = '#808080'; cx.fillRect(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) - Math.min(...xs) + 2 * m, Math.max(...ys) - Math.min(...ys) + 2 * m); }
  return out; }
// [left, width] as shares of the frame; null = the whole frame, shrunk. The middle comes twice: that is where a phone is held up.
const TILES = [null, [.27, .46], [.02, .46], [.27, .46], [.52, .46]]; let tile = 0;
export const readerKind = () => detector ? 'BarcodeDetector' : jsqr ? 'jsQR' : 'none';

/* (Hayeon, 9 Dec 15:44: "QR을 열심히 들이대면 인식은 하는데 QR 위에도 아우라가 떠서 곤란 — QR 비슷한 게 뜨면 완전히 인식하기 전에도 그 부분은
   아우라를 지워 줄 수 있나") something QR-like, found before it can be read: the three square "eyes" of a QR (finder patterns, dark:light
   ratios 1:1:3:1:1 across and down) are looked for in a small grey copy of the frame; two or more eyes of one size close together make a
   zone. Returns [{ x, y, s }] in the source's pixels (centre, half-size). A few ms a look. */
const zc = document.createElement('canvas'), zg = zc.getContext('2d', { willReadFrequently: true });
export function findQRZones(source, maxW = 720, loose = 0){   // 720: a phone QR held up is found (QA 9 Dec: 480 missed them), ≈ 6–15 ms
  const sw = source.videoWidth || source.width, sh = source.videoHeight || source.height; if (!sw || !sh) return [];
  const k = Math.min(1, maxW / sw), w = Math.round(sw * k), h = Math.round(sh * k); if (zc.width !== w || zc.height !== h){ zc.width = w; zc.height = h; }
  zg.drawImage(source, 0, 0, w, h); const d = zg.getImageData(0, 0, w, h).data, n = w * h, Y = new Uint8Array(n), I = new Uint32Array((w + 1) * (h + 1));
  for (let i = 0, p = 0; i < n; i++, p += 4) Y[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8;
  for (let y = 0; y < h; y++){ let row = 0; for (let x = 0; x < w; x++){ row += Y[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
  const R = 8, dark = new Uint8Array(n);
  for (let y = 0; y < h; y++){ const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1); for (let x = 0; x < w; x++){ const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
    const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0], mean = s / ((x1 - x0) * (y1 - y0)); dark[y * w + x] = Y[y * w + x] < mean * (.82 + .08 * loose) ? 1 : 0; } }
  const ok = (c, m) => { const t = m * (.7 + .3 * loose); return Math.abs(c[0] - m) < t && Math.abs(c[1] - m) < t && Math.abs(c[2] - 3 * m) < 3 * t && Math.abs(c[3] - m) < t && Math.abs(c[4] - m) < t; };
  const vert = (x, y, m) => { if (!dark[y * w + x]) return false; let a = y; while (a > 0 && dark[(a - 1) * w + x]) a--; let b = y; while (b < h - 1 && dark[(b + 1) * w + x]) b++;
    const mid = b - a + 1; if (mid < 1.6 * m || mid > 4.6 * m) return false; let la = 0, p = a - 1; while (p >= 0 && !dark[p * w + x] && la < 3 * m){ la++; p--; } let lb = 0; p = b + 1; while (p < h && !dark[p * w + x] && lb < 3 * m){ lb++; p++; }
    return la > .3 * m && la < 2 * m && lb > .3 * m && lb < 2 * m ? (a + b) / 2 : false; };
  const cand = [];
  for (let y = 2; y < h - 2; y += 2){ const runs = [], st = []; let cur = dark[y * w], len = 0, x0 = 0;
    for (let x = 0; x <= w; x++){ const v = x < w ? dark[y * w + x] : -1; if (v === cur) len++; else { runs.push(len); st.push([cur, x0]); cur = v; len = 1; x0 = x; } }
    for (let i = 0; i + 4 < runs.length; i++){ if (st[i][0] !== 1) continue; const c = runs.slice(i, i + 5), tot = c[0] + c[1] + c[2] + c[3] + c[4], m = tot / 7; if (m < 1 || m > 30 || !ok(c, m)) continue;
      const cx = Math.round(st[i + 2][1] + c[2] / 2), cy = vert(cx, y, m); if (cy === false) continue; cand.push({ x: cx, y: cy, m }); } }
  const eyes = []; for (const c of cand){ const e = eyes.find(e => Math.hypot(e.x - c.x, e.y - c.y) < 2.5 * e.m); if (e){ e.n++; e.x += (c.x - e.x) / e.n; e.y += (c.y - e.y) / e.n; e.m += (c.m - e.m) / e.n; } else eyes.push({ ...c, n: 1 }); }
  const good = eyes.filter(e => e.n >= 2), zones = [], used = new Set();
  for (let i = 0; i < good.length; i++){ if (used.has(i)) continue; const grp = [good[i]];
    for (let j = i + 1; j < good.length; j++){ if (used.has(j)) continue; const a = good[i], b = good[j], r = a.m / b.m, dd = Math.hypot(a.x - b.x, a.y - b.y) / ((a.m + b.m) / 2);
      if (r > .6 && r < 1.65 && dd > 8 && dd < 80){ grp.push(b); used.add(j); } }
    if (grp.length < 2) continue; used.add(i); const m = grp.reduce((s, e) => s + e.m, 0) / grp.length;
    const xs = grp.map(e => e.x), ys = grp.map(e => e.y), x0 = Math.min(...xs) - 5 * m, x1 = Math.max(...xs) + 5 * m, y0 = Math.min(...ys) - 5 * m, y1 = Math.max(...ys) + 5 * m;
    // two eyes only: the third is on the other side of the line between them — the square they span is taken whole
    const s = Math.max(x1 - x0, y1 - y0) / 2 * (grp.length < 3 ? 1.5 : 1.1);
    zones.push({ x: (x0 + x1) / 2 / k, y: (y0 + y1) / 2 / k, s: s / k }); }
  return zones;
}
