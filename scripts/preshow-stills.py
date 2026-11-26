#!/usr/bin/env python3
"""Stills of the pre-show, for looking at before a render.
   python3 scripts/preshow-stills.py PORT OUTDIR T [T …]      (serve.py must be running on PORT)
   Writes OUTDIR/p<T>.jpg and OUTDIR/sheet.jpg (a contact sheet of all of them, 4 across), and prints the ms each frame took to draw."""
import sys, os, math
from playwright.sync_api import sync_playwright
port, out, ts = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3:]]; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('PAGE ERROR:', str(e)[:500]))
    pg.goto(f'http://localhost:{port}/preshow.html?still=1'); pg.wait_for_function('window.ready === true', timeout=120000); ms = []
    for t in ts:
        ms.append(pg.evaluate(f'(() => {{ const a = performance.now(); window.renderPre({t}); return performance.now() - a; }})()')); pg.locator('#c').screenshot(path=f'{out}/p{t}.jpg', type='jpeg', quality=85)
    b.close()
print('ms per frame: max %.0f, mean %.0f' % (max(ms), sum(ms) / len(ms)))
try:
    from PIL import Image
    n = len(ts); cols = 4; rows = math.ceil(n / cols); s = Image.new('RGB', (cols * 480, rows * 270), (20, 20, 20))
    for i, t in enumerate(ts): s.paste(Image.open(f'{out}/p{t}.jpg').resize((480, 270)), ((i % cols) * 480, (i // cols) * 270))
    s.save(f'{out}/sheet.jpg', quality=85); print('sheet:', f'{out}/sheet.jpg')
except Exception as e: print('no sheet:', e)
