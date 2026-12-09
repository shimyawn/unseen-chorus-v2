// 氣色 — the Aurascope reads a pass (27 Nov, docs/QR-FIRST.md step 2). A visitor holds their phone up; this finds the QR in the camera
// picture and gives back its text and where it is. Chrome's own BarcodeDetector where it exists (macOS, Android); otherwise jsQR
// (vendor/jsqr.js, loaded only then) on a small copy of the frame. Nothing is stored; a frame is looked at and dropped.
let detector = null, jsqr = null, loading = null; const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
async function engine(){ if (detector || jsqr) return; if (loading) return loading;
  loading = (async () => { try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { detector = new BarcodeDetector({ formats: ['qr_code'] }); return; } } catch (_) {}
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); jsqr = window.jsQR; })();
  return loading; }
/** source: a video, canvas or image. → [{ text, x, y, w }] in the source's own pixels (not mirrored), or [] */
export async function readQR(source, maxW = 720){ await engine(); const sw = source.videoWidth || source.naturalWidth || source.width, sh = source.videoHeight || source.naturalHeight || source.height; if (!sw || !sh) return [];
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
