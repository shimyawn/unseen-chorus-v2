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
  if (!jsqr) return []; const k = Math.min(1, maxW / sw), w = Math.round(sw * k), h = Math.round(sh * k); if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; } cx.drawImage(source, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h), r = jsqr(d.data, w, h, { inversionAttempts: 'dontInvert' }); if (!r || !r.data) return [];
  const L = r.location, px = (L.topLeftCorner.x + L.bottomRightCorner.x) / 2 / k, py = (L.topLeftCorner.y + L.bottomRightCorner.y) / 2 / k; return [{ text: r.data, x: px, y: py, w: Math.hypot(L.topRightCorner.x - L.topLeftCorner.x, L.topRightCorner.y - L.topLeftCorner.y) / k }]; }
export const readerKind = () => detector ? 'BarcodeDetector' : jsqr ? 'jsQR' : 'none';
