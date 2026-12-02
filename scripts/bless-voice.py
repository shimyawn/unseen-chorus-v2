#!/usr/bin/env python3
"""Speak every line of js/bless.js once, in the pre-show's voice, into assets/bless/<id>.m4a (+ index.json with durations).
   python3 scripts/bless-voice.py <kokoro dir>        (kokoro.onnx and voices.bin, as for scripts/preshow-sound.py)
   VOICE=bf_emma SPEED=.9 by default. Needs: pip kokoro-onnx soundfile; ffmpeg. Re-run after changing a line; unchanged lines are skipped."""
import json, os, subprocess, sys, hashlib, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'bless')
lines = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import('" + os.path.join(ROOT, 'js', 'bless.js') + "').then(m => console.log(JSON.stringify(m.LINES)))"]))
from kokoro_onnx import Kokoro
import soundfile as sf
d = sys.argv[1]; k = Kokoro(os.path.join(d, 'kokoro.onnx'), os.path.join(d, 'voices.bin'))
voice = os.environ.get('VOICE', 'bf_emma'); speed = float(os.environ.get('SPEED', '.9'))
os.makedirs(OUT, exist_ok=True)
idx_path = os.path.join(OUT, 'index.json')
index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
for i, (key, text) in enumerate(lines.items()):
    tag = hashlib.sha1(f'{voice}|{speed}|{text}'.encode()).hexdigest()[:10]
    dst = os.path.join(OUT, f'{key}.m4a')
    if index.get(key, {}).get('tag') == tag and os.path.exists(dst): continue
    s, sr = k.create(text.replace('’', "'"), voice=voice, speed=speed, lang='en-gb' if voice[0] == 'b' else 'en-us')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as t: sf.write(t.name, s, sr, subtype='PCM_16')
    # mono AAC, quiet edges trimmed, a soft 40 ms fade at both ends, same loudness for every line
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-af',
                    'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
                    'afade=t=in:d=0.04,loudnorm=I=-18:TP=-2:LRA=7,aresample=24000',
                    '-ac', '1', '-c:a', 'aac', '-b:a', '40k', dst], check=True)
    os.unlink(t.name)
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst]).decode().strip())
    index[key] = {'tag': tag, 'sec': round(dur, 2)}
    print(f'{i:3d} {dur:5.2f}s {key}: {text}', flush=True)
for key in list(index):
    if key not in lines: index.pop(key); p = os.path.join(OUT, f'{key}.m4a'); os.path.exists(p) and os.unlink(p)
json.dump({k: index[k] for k in sorted(index)}, open(idx_path, 'w'), ensure_ascii=False, indent=0)
print('lines', len(lines), '→', OUT)
