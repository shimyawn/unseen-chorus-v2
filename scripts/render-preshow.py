#!/usr/bin/env python3
"""Films preshow.html: one encoded file per scene, joined without re-encoding.
   python3 scripts/render-preshow.py [out.mp4] [port]   (the server must be running: python3 scripts/serve.py 8080)"""
import sys, os, subprocess, tempfile
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else 'CLOSER_preshow.mp4'; port = sys.argv[2] if len(sys.argv) > 2 else '8080'; FPS = 30
SCENES = [(0, 12), (12, 23), (23, 35), (35, 46), (46, 51), (51, 62), (62, 74), (74, 86)]; tmp = tempfile.mkdtemp()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto(f'http://localhost:{port}/preshow.html?still=1'); pg.wait_for_function('window.ready === true', timeout=120000)
    parts = []
    for i, (a, z) in enumerate(SCENES):
        part = os.path.join(tmp, f's{i}.mp4'); ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', part + '.tmp.mp4'], stdin=subprocess.PIPE)
        for f in range(int(a * FPS), int(z * FPS)):
            pg.evaluate(f'window.renderPre({f / FPS})'); ff.stdin.write(pg.locator('#c').screenshot(type='jpeg', quality=92))
        ff.stdin.close(); assert ff.wait() == 0; os.rename(part + '.tmp.mp4', part); parts.append(part); print('scene', i, 'done', flush=True)
lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
silent = os.path.join(tmp, 'silent.mp4'); subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent])
# the sound (scripts/preshow-sound.py → assets/preshow-sound.m4a) goes on without touching the picture
snd = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'preshow-sound.m4a')
if os.path.exists(snd): subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', silent, '-i', snd, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', out])
else: os.replace(silent, out)
print('wrote', out)
