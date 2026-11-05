// Unseen Chorus — Version B: speech to text, on this computer only (Whisper through ONNX Runtime). It runs in its own
// thread so the camera never stutters. Audio comes in as numbers, text goes out, and neither is kept.
// Whisper can't be told "one of these three languages", so each sound is written down twice, as English and as Chinese
// (Cantonese goes through the Chinese decoder too), and the birthday reader keeps whichever holds a date.
import { AutoProcessor, AutoTokenizer, WhisperForConditionalGeneration, env } from '../vendor/transformers/transformers.min.js';

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.useBrowserCache = false;
env.localModelPath = new URL('../vendor/models/', import.meta.url).pathname;
env.backends.onnx.wasm.wasmPaths = new URL('../vendor/transformers/', import.meta.url).href;

// On a GPU the encoder (the slow part) runs at full precision and the small decoder stays on the CPU; without a GPU both are the small files.
const PLAN = {
  webgpu: { dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' }, device: { encoder_model: 'webgpu', decoder_model_merged: 'wasm' } },
  wasm: { dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, device: 'wasm' },
};
let processor = null, tokenizer = null, whisper = null, device = '';

// the sound is listened to once (the slow part), then written down in each language from what was heard
async function listen(audio){
  const { input_features } = await processor(audio);
  const { encoder_outputs } = await whisper._prepare_encoder_decoder_kwargs_for_generation({ model_inputs: { input_features }, generation_config: { guidance_scale: null } });
  return { input_features, encoder_outputs };
}
async function say(heard, language, max_new_tokens = 44){
  const out = await whisper.generate({ ...heard, language, task: 'transcribe', max_new_tokens });
  return tokenizer.batch_decode(out, { skip_special_tokens: true })[0].trim();
}
async function load(model, want, threads){
  if (threads) env.backends.onnx.wasm.numThreads = threads;
  const id = `onnx-community/${model}`;
  [processor, tokenizer] = await Promise.all([AutoProcessor.from_pretrained(id), AutoTokenizer.from_pretrained(id)]);
  const order = want ? [want] : (self.navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null) ? ['webgpu', 'wasm'] : ['wasm']);
  let last = null;
  for (const d of order){
    try {
      whisper = await WhisperForConditionalGeneration.from_pretrained(id, PLAN[d]);
      device = d;
      // the first run prepares the shaders: do it now, on silence, so the first visitor doesn't wait for it
      await say(await listen(new Float32Array(16000)), 'english', 4);
      return;
    } catch (e){ last = e; whisper = null; }
  }
  throw last || new Error('no speech backend');
}
async function write(audio){
  // Chinese first: English written from Chinese speech can look like a wrong date, the other way round rarely does
  const heard = await listen(audio), texts = [];
  for (const language of ['chinese', 'english']) texts.push(await say(heard, language));
  return texts;
}
self.onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'load'){ const t0 = performance.now(); await load(m.model, m.device, m.threads); postMessage({ type: 'ready', device, model: m.model, ms: Math.round(performance.now() - t0) }); }
    if (m.type === 'hear'){ const t0 = performance.now(); const texts = await write(m.audio); postMessage({ type: 'heard', id: m.id, texts, ms: Math.round(performance.now() - t0) }); }
  } catch (e){ postMessage({ type: 'error', id: m.id, error: String(e && e.message || e) }); }
};
