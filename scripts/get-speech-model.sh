#!/bin/sh
# Downloads the offline speech model and its runtime into vendor/. Run once while online; after that the work
# needs no internet, and copying the folder to the exhibition PC carries everything with it.
# Usage: sh scripts/get-speech-model.sh [whisper-base]
set -e
cd "$(dirname "$0")/.."
get(){ # model file
  to="vendor/models/onnx-community/$1/$2"; mkdir -p "$(dirname "$to")"
  [ -s "$to" ] && return 0
  curl -fL --retry 3 -C - -o "$to.part" "https://huggingface.co/onnx-community/$1/resolve/main/$2" && mv "$to.part" "$to"
}
for model in ${1:-whisper-base}; do
  for f in config.json generation_config.json preprocessor_config.json tokenizer.json tokenizer_config.json \
           onnx/encoder_model.onnx onnx/encoder_model_quantized.onnx onnx/decoder_model_merged_quantized.onnx; do get "$model" "$f"; done
done
if [ ! -s vendor/transformers/transformers.min.js ]; then
  tmp="$(mktemp -d)"; ( cd "$tmp" && curl -fL -o t.tgz "$(curl -fs https://registry.npmjs.org/@huggingface/transformers/4.3.2 | python3 -c 'import json,sys;print(json.load(sys.stdin)["dist"]["tarball"])')" && tar xzf t.tgz )
  mkdir -p vendor/transformers; cp "$tmp"/package/dist/transformers.min.js "$tmp"/package/LICENSE vendor/transformers/
  rm -rf "$tmp"
fi
ORT=1.31.0-dev.20260914-8d85527a0   # the version transformers 4.3.2 asks for
for f in ort-wasm-simd-threaded.asyncify.wasm ort-wasm-simd-threaded.asyncify.mjs ort-wasm-simd-threaded.wasm ort-wasm-simd-threaded.mjs; do
  [ -s "vendor/transformers/$f" ] || curl -fL --retry 3 -o "vendor/transformers/$f" "https://cdn.jsdelivr.net/npm/onnxruntime-web@$ORT/dist/$f"
done
du -sh vendor/models/onnx-community/* vendor/transformers
