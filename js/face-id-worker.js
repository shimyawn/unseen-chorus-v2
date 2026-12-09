// 氣色 — runs the face model off the page's thread (js/face-id.js), so the Aurascope never stutters while it recognises a face.
// In: { id, x: Float32Array(3×112×112) } → out: { id, e: Float32Array(512) unit } or { id, error }. Nothing is kept here.
let sess = null, ort = null, ready = null;
const load = (model, ortDir) => ready || (ready = (async () => {
  ort = await import(ortDir + 'ort.wasm.min.mjs'); ort.env.wasm.wasmPaths = ortDir; ort.env.wasm.numThreads = 1;
  sess = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }); return true; })());
onmessage = async ({ data }) => {
  try { await load(data.model, data.ortDir); if (!data.x) return postMessage({ id: data.id, ok: true });
    const out = await sess.run({ [sess.inputNames[0]]: new ort.Tensor('float32', data.x, [1, 3, 112, 112]) }), e = out[sess.outputNames[0]].data;
    let s = 0; for (let i = 0; i < e.length; i++) s += e[i] * e[i]; s = Math.sqrt(s) || 1; const u = new Float32Array(e.length); for (let i = 0; i < e.length; i++) u[i] = e[i] / s;
    postMessage({ id: data.id, e: u }, [u.buffer]); }
  catch (err){ postMessage({ id: data.id, error: String(err && err.message || err) }); } };
