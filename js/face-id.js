// 氣色 — the Aurascope remembers a QR visitor's face until the end of the day (Hayeon, 9 Dec 08:49: "한 번 코드 찍고 얼굴 찍었으면 얼굴 기억해서
// 다시 친구 데려오면 내 얼굴은 다시 인식되면 좋겠어"; 08:54: told at the start, with what it is for).
//
// What it keeps: for each QR visitor, up to 4 face embeddings (512 numbers each, from MobileFaceNet / InsightFace w600k_mbf, run
// offline here with onnxruntime-web, in js/face-id-worker.js) beside the QR text they showed. (Hayeon, 9 Dec 09:00: "전시와 연구를 위해
// 1년간 저장된다라고 하고 기술적으로 전시가 돌아가는 거에 집중") kept in this browser profile on the exhibition computer (localStorage
// 'qi-face-mem', the numbers packed to bytes), never sent anywhere, each entry dropped a year after it was last seen. No picture of a
// face is kept, only the numbers, and only for people who showed their own QR (told on the screen and on their phone page).
//
//   const F = createFaceId(vision);           // vision: js/vision.js (its face landmarks and frame matrix)
//   const e = await F.embedFor(face);         // face from F.facesNow(): an aligned 112×112 crop → a unit vector, or null
//   F.remember(key, entry, e); F.match(e) → { entry, sim } | null
// The model is non-commercial (InsightFace); this is a non-commercial exhibition.
const TEMPLATE = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];   // ArcFace 112×112
export const FACE_MATCH = 0.42;   // cosine: same person ≈ .5–.8 on this camera, different people < .3

export function createFaceId(vision, { model = './vendor/models/face_id_mbf.onnx', ortDir = './vendor/ort/' } = {}){
  let worker = null, loading = null, busy = false, seq = 0; const waiting = new Map();
  const mem = new Map();   // key → { entry: { text }, embs: [Float32Array], at }
  const YEAR = 365 * 864e5, STORE = 'qi-face-mem';
  const pack = e => { const b = new Int8Array(e.length); for (let i = 0; i < e.length; i++) b[i] = Math.max(-127, Math.min(127, Math.round(e[i] * 127 * 4))); let s = ''; for (const v of b) s += String.fromCharCode(v & 255); return btoa(s); };
  const unpack = t => { const s = atob(t), e = new Float32Array(s.length); let n = 0; for (let i = 0; i < s.length; i++){ const v = (s.charCodeAt(i) << 24) >> 24; e[i] = v; n += v * v; } n = Math.sqrt(n) || 1; for (let i = 0; i < e.length; i++) e[i] /= n; return e; };
  try { for (const [k, v] of JSON.parse(localStorage.getItem(STORE) || '[]')) if (Date.now() - v.at < YEAR) mem.set(k, { entry: v.entry, embs: v.embs.map(unpack), at: v.at }); } catch (_) {}
  let saveT = null; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify([...mem].map(([k, v]) => [k, { entry: v.entry, at: v.at, embs: v.embs.map(pack) }]))); } catch (e){ console.warn('[face-id] not saved', e); } }, 1500); };
  const cv = document.createElement('canvas'); cv.width = cv.height = 112; const g = cv.getContext('2d', { willReadFrequently: true });
  const abs = u => new URL(u, new URL('../', import.meta.url)).href;   // (QA 10 Dec) from this module's folder, not the page's
  const ask = (x) => new Promise(ok => { const id = ++seq; waiting.set(id, ok); worker.postMessage({ id, x, model: abs(model), ortDir: abs(ortDir) }, x ? [x.buffer] : []); setTimeout(() => { if (waiting.has(id)){ waiting.delete(id); ok({ error: 'timeout' }); } }, 8000); });
  const load = () => loading || (loading = (async () => {   // the model runs in a worker: the page never waits for it
    worker = new Worker(new URL('./face-id-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { const ok = waiting.get(data.id); if (ok){ waiting.delete(data.id); ok(data); } };
    const r = await ask(null); if (r.error) throw new Error(r.error); return true; })().catch(e => { console.warn('[face-id] off', e); loading = Promise.resolve(false); return false; }));
  /* (QA 10 Dec, S37) a remembered QR carries the visitor's pass (their birthday's pillars and their page's key). Once the pages close
     (QI_PAGES_UNTIL, as the record service) it can open nothing, so it is dropped and only the face's spirit is kept for the rest of the year */
  const PAGES_UNTIL = Date.parse('2027-01-19T00:00:00+08:00');
  const fresh = () => { const now = Date.now(); let gone = false; for (const [k, v] of mem){ if (now - v.at > YEAR){ mem.delete(k); gone = true; } else if (now > PAGES_UNTIL && v.entry && v.entry.text){ v.entry = { stem: v.entry.stem }; gone = true; } } if (gone) save(); };   // a year after last seen: forgotten

  /** the faces the face model sees now, in frame pixels: [{ nose:[x,y], five:[[x,y]×5] }] */
  function facesNow(){ const L = vision._faces || [], V = vision.visible && vision.visible.w > 0 ? vision.visible : { x: 0, y: 0, w: vision.fw, h: vision.fh };
    return L.map(lm => { const P = i => [V.x + lm[i].x * V.w, V.y + lm[i].y * V.h], mid = (i, j) => { const a = P(i), b = P(j); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      const e1 = mid(33, 133), e2 = mid(362, 263), m1 = P(61), m2 = P(291), nose = P(1);
      const [eL, eR] = e1[0] <= e2[0] ? [e1, e2] : [e2, e1], [mL, mR] = m1[0] <= m2[0] ? [m1, m2] : [m2, m1];
      return { nose, five: [eL, eR, nose, mL, mR], eyeGap: Math.hypot(eR[0] - eL[0], eR[1] - eL[1]) }; }); }

  // the similarity (scale + rotation + shift) that best maps the five points onto the template
  function align(src){ let sx = 0, sy = 0, dx = 0, dy = 0; const n = src.length;
    src.forEach(([x, y], i) => { sx += x; sy += y; dx += TEMPLATE[i][0]; dy += TEMPLATE[i][1]; }); sx /= n; sy /= n; dx /= n; dy /= n;
    let a = 0, b = 0, d2 = 0; src.forEach(([x, y], i) => { const px = x - sx, py = y - sy, qx = TEMPLATE[i][0] - dx, qy = TEMPLATE[i][1] - dy; a += px * qx + py * qy; b += px * qy - py * qx; d2 += px * px + py * py; });
    const ca = a / d2, sb = b / d2; return [ca, sb, -sb, ca, dx - (ca * sx - sb * sy), dy - (sb * sx + ca * sy)]; }

  /** one face → its embedding (unit length), or null (no model yet, a face too small, busy) */
  let live = false;
  async function embedFor(face){ if (!face || face.eyeGap < 14 || busy) return null; if (!live && !(live = await load())) return null; busy = true;
    try { const T = align(face.five), m = vision.m, v = vision.video; if (!m || !v || !v.videoWidth) return null;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 112, 112);
      g.setTransform(T[0], T[1], T[2], T[3], T[4], T[5]); g.transform(m[0], m[1], m[2], m[3], m[4], m[5]); g.drawImage(v, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
      const px = g.getImageData(0, 0, 112, 112).data, N = 112 * 112, x = new Float32Array(3 * N);
      for (let i = 0; i < N; i++){ x[i] = (px[i * 4] - 127.5) / 127.5; x[N + i] = (px[i * 4 + 1] - 127.5) / 127.5; x[2 * N + i] = (px[i * 4 + 2] - 127.5) / 127.5; }
      const r = await ask(x); return r.e || null; } catch (err){ console.warn('[face-id]', err); return null; } finally { busy = false; } }

  const FACE_SAME = .5;
  const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  function remember(key, entry, emb){ fresh(); if (!key || !emb) return; const m0 = mem.get(key) || { entry, embs: [], at: Date.now() };
    m0.entry = entry; if (!m0.embs.some(e => cos(e, emb) > .97)) m0.embs.push(emb); if (m0.embs.length > 4) m0.embs.shift(); m0.at = Date.now(); mem.set(key, m0);
    /* (Hayeon, 9 Dec 11:04: "생일을 다시 넣으면 최근 걸로") one face, one memory: the newest visit wins — any older entry that is clearly
       this same face (similarity ≥ FACE_SAME, stricter than a match) is let go, so coming back shows the latest aura and seats the latest
       page, where the new photos keep gathering. Older pages and their photos stay where they are. */
    for (const [k, o] of [...mem]) if (k !== key && o.embs.some(e => cos(e, emb) >= FACE_SAME)) mem.delete(k);
    if (mem.size > 3000){ const old = [...mem.entries()].sort((a, b) => a[1].at - b[1].at)[0]; mem.delete(old[0]); } save(); }
  function match(emb){ fresh(); if (!emb) return null; let best = null;
    for (const [key, m0] of mem) for (const e of m0.embs){ const s = cos(e, emb); if (!best || s > best.sim) best = { key, entry: m0.entry, sim: s }; }
    return best && best.sim >= FACE_MATCH ? best : null; }
  return { load, facesNow, embedFor, remember, match, keys: () => { fresh(); return [...mem.keys()]; }, forget: key => { mem.delete(key); save(); }, clear: () => { mem.clear(); save(); }, get size(){ fresh(); return mem.size; }, get ready(){ return live; } };
}
