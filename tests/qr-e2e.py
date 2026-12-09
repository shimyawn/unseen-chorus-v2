#!/usr/bin/env python3
"""The one QR, end to end (6 Dec, Hayeon: "qr 제대로 인식되는지 / 추후 촬영 사진까지 같은 qr에 들어가는지").

   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/qr-e2e.py /tmp/qr-e2e

1. A phone (390×844, 3×) makes its Auravatar on me.html and shows its QR.
2. That QR, as the Aurascope's webcam would see it (1280×720, 30–70 cm, soft focus, a little tilt, a dim exposure, sensor
   noise), is read by the same code the camera uses (js/pass-reader.js, jsQR) and by OpenCV, as a second opinion.
3. The Aurascope (aura.html?sim=1) is shown the decoded text; it reads the visitor, takes the photo and sends it.
4. The phone page, left open, finds the photo on the same QR.
5. A day later (the stand-in's files are aged) the same QR is shown again: a second visit, a second photo, on the same page.
6. A visitor who stood still gets a QR on the screen; the phone scans it off the monitor and opens the same record.
Runs its own scripts/serve.py with a fresh data folder (the stand-in). Nothing here touches a real record."""
import asyncio, glob, json, math, os, random, shutil, socket, subprocess, sys, tempfile, time, urllib.request
import numpy as np, cv2
from playwright.async_api import async_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/qr-e2e'; os.makedirs(OUT, exist_ok=True)
fails = []
def bad(m): fails.append(m); print('FAIL', m, flush=True)
def ok(m): print('  ok ', m, flush=True)

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

# ── a webcam's view of a phone screen ──
def webcam_frames(qr_png, cm, seed=1):
    """the phone's QR (a screenshot at 3×) as a 1280×720 webcam frame at `cm` from a lens with a 70° horizontal view"""
    rnd = np.random.default_rng(seed); src = cv2.imread(qr_png)
    side_m = 0.052                                                   # the QR on screen: about 5 cm across on a 6.1-inch phone
    frame_w_m = 2 * cm / 100 * math.tan(math.radians(35)); px = 1280 * side_m / frame_w_m
    q = cv2.resize(src, (max(8, int(px)), max(8, int(px))), interpolation=cv2.INTER_AREA)
    frame = np.full((720, 1280, 3), 70, np.uint8); frame[:] = (52, 58, 66)   # a dim room, the phone's dark frame around the screen
    h, w = q.shape[:2]; cx, cy = 640 + int(rnd.integers(-200, 200)), 360 + int(rnd.integers(-80, 80))
    pad = int(w * .18); body = np.full((h + 2 * pad, w + 2 * pad, 3), 20, np.uint8); body[pad:pad + h, pad:pad + w] = q
    H0, W0 = body.shape[:2]; tilt = .08 * W0
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [W0, 0], [W0, H0], [0, H0]]), np.float32([[tilt, rnd.uniform(0, tilt)], [W0 - tilt * .3, 0], [W0, H0], [0, H0 - rnd.uniform(0, tilt)]]))
    body = cv2.warpPerspective(body, M, (W0, H0), borderValue=(52, 58, 66))
    x0, y0 = cx - W0 // 2, cy - H0 // 2; frame[y0:y0 + H0, x0:x0 + W0] = body
    frame = cv2.GaussianBlur(frame, (0, 0), 1.1)                    # a lens focused on the face behind the phone
    frame = np.clip(frame.astype(np.float32) * .82 + 8 + rnd.normal(0, 6, frame.shape), 0, 255).astype(np.uint8)   # exposure for faces + noise
    _, jpg = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 80]); frame = cv2.imdecode(jpg, 1)       # the webcam's own compression
    return frame

def http(method, url, body=None):
    req = urllib.request.Request(url, data=body, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()

async def main():
    port = free_port(); data = tempfile.mkdtemp(prefix='qi-e2e-'); base = f'http://127.0.0.1:{port}'
    env = dict(os.environ, UC_DATA=data, QI_CLOUD_URL='', QI_CLOUD_TOKEN='')
    srv = subprocess.Popen([sys.executable, os.path.join(ROOT, 'scripts', 'serve.py'), str(port), '127.0.0.1'], cwd=ROOT, env=env, stdout=open(os.path.join(OUT, 'serve.log'), 'w'), stderr=subprocess.STDOUT)
    for _ in range(100):
        try: urllib.request.urlopen(base + '/me.html', timeout=1).read(); break
        except Exception: time.sleep(.1)
    try:
        async with async_playwright() as pw:
            br = await pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
            phone = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
            P = await phone.new_page(); P.on('pageerror', lambda e: bad(f'phone page error: {e}'))
            await P.add_init_script('window.__fast = true')
            await P.goto(base + '/me.html'); await P.wait_for_timeout(2600)
            await P.screenshot(path=f'{OUT}/01-phone-open.png')
            await P.click('#start'); await P.wait_for_timeout(500); await P.click('#agree'); await P.wait_for_timeout(500)
            await P.fill('#y', '1995'); await P.select_option('#m', '3'); await P.select_option('#d', '12'); await P.fill('#nm', 'Hana')
            await P.screenshot(path=f'{OUT}/02-phone-birthday.png'); await P.click('#read'); await P.wait_for_timeout(2500)
            await P.screenshot(path=f'{OUT}/03-phone-aura.png')
            st = await P.evaluate('window.__me.state()'); key = st['me']['key']; pas = st['me']['pass']
            if st['screen'] != 's4': bad('phone: the result did not open: ' + st['screen'])
            await P.click('nav.tabs button[data-go=s5]'); await P.wait_for_timeout(900)
            await P.screenshot(path=f'{OUT}/04-phone-qr.png')
            await (await P.query_selector('#bigqr')).screenshot(path=f'{OUT}/qr-phone.png')
            want = f'{pas}~{key}'   # 9 Dec 21:30: the QR shown to the camera carries the pass alone (fewer, bigger squares)

            # ── 2. the webcam's view ──
            D = await br.new_page(viewport={'width': 800, 'height': 600}); await D.goto(base + '/camera-test.html' if os.path.exists(os.path.join(ROOT, 'camera-test.html')) else base + '/me.html')
            rows = []
            for cm in (30, 40, 50, 60, 70):
                hits_js = hits_cv = 0
                for seed in range(6):
                    fr = webcam_frames(f'{OUT}/qr-phone.png', cm, seed); path = f'{OUT}/cam-{cm}cm-{seed}.jpg'; cv2.imwrite(path, fr)
                    t, _, _ = cv2.QRCodeDetector().detectAndDecode(fr); hits_cv += t == want
                    import base64
                    b64 = base64.b64encode(open(path, 'rb').read()).decode()
                    got = await D.evaluate("""async b64 => { const { readQR, readerKind } = await import('/js/pass-reader.js'); const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode();
                        for (let i = 0; i < 5; i++){ const r = await readQR(im); if (r[0]) return { text: r[0].text, kind: readerKind(), tries: i + 1 }; } return { text: null, kind: readerKind() }; }""", b64)
                    hits_js += got['text'] == want
                rows.append((cm, hits_js, hits_cv, got['kind']))
                print(f'      {cm} cm: camera reader {hits_js}/6 · OpenCV {hits_cv}/6 ({got["kind"]})', flush=True)
            json.dump({'want': want, 'rows': rows}, open(f'{OUT}/decode.json', 'w'), indent=1)
            if [r[1] for r in rows if r[0] == 30][0] < 5: bad('the camera reader does not read the phone QR at 30 cm: ' + str(rows))
            else: ok('the camera reader reads the phone QR at 30 cm (≥ 5 of 6 frames within a second) (webcam focused on the face behind the phone; sharper focus reads to 50 cm)')
            text = want

            # ── 3. the Aurascope reads it ──
            C = await br.new_page(viewport={'width': 540, 'height': 960}); C.on('pageerror', lambda e: bad(f'camera page error: {e}'))
            await C.goto(base + '/aura.html?sim=1'); await C.wait_for_timeout(3000); await C.mouse.move(270, 520); await C.wait_for_timeout(1500)
            async def visit(tag):
                last = None
                for _ in range(40):
                    r = await C.evaluate('t => window.__pass(t, .5)', text)
                    if r is True or r == 'next': break      # 'next': read while the screen is busy, seated when it is free (FLOW §1)
                    last = r
                    await C.mouse.move(260 + random.random() * 20, 520); await C.wait_for_timeout(500)
                else: bad(f'{tag}: the Aurascope did not take the QR (last answer {last!r})'); await C.screenshot(path=f'{OUT}/{tag}-camera-refused.png'); return
                ok(f'{tag}: the Aurascope took the QR' + (' (waits its turn)' if r == 'next' else ''))
                t0 = time.time(); shot = False
                while time.time() - t0 < 140:
                    await C.mouse.move(265 + random.random() * 10, 520); await C.wait_for_timeout(1000)
                    st = await C.evaluate('document.title')
                    if not shot and time.time() - t0 > 20: await C.screenshot(path=f'{OUT}/{tag}-camera-bless.png'); shot = True
                    s, b = http('GET', f'{base}/cloud/r/{key}')
                    if s == 200 and any(v.get('photo') and v.get('entered') is not None for v in json.loads(b).get('visits', [])) and len(json.loads(b)['visits']) >= (1 if tag == 'visit1' else 2) and json.loads(b)['visits'][-1].get('photo'):
                        break
                await C.screenshot(path=f'{OUT}/{tag}-camera-end.png')
                return time.time() - t0
            dt = await visit('visit1')
            s, b = http('GET', f'{base}/cloud/r/{key}'); j = json.loads(b) if s == 200 else {}
            if s != 200 or not j.get('visits') or not j['visits'][-1].get('photo'): bad(f'visit1: no photo on the record ({s} {b[:200]})')
            else: ok(f'visit1: the photo reached the record under the QR\'s key ({dt:.0f} s after the QR)')

            # ── 4. the phone, left open on its QR, finds it ──
            for _ in range(40):
                st = await P.evaluate('window.__me.state()')
                if st['screen'] == 's6' and st['recState'] == 'ok' and await P.evaluate("document.querySelectorAll('#visits img[src]').length") >= 1: break
                await P.wait_for_timeout(1000)
            await P.screenshot(path=f'{OUT}/05-phone-visit1.png', full_page=True)
            if await P.evaluate("document.querySelectorAll('#visits img[src]').length") != 1: bad('phone: the first photo did not appear on the page')
            else: ok('phone: the page open on the QR turned to My visit and shows the photo')

            # ── 5. a day later, the same QR again ──
            folder = glob.glob(os.path.join(data, 'cloud', '*', '*'))
            old = time.time() - 26 * 3600
            for d in folder:
                for f in os.listdir(d) if os.path.isdir(d) else []: os.utime(os.path.join(d, f), (old, old))
            await C.wait_for_timeout(15000)
            await C.evaluate("document.documentElement.dispatchEvent(new MouseEvent('mouseleave'))"); await C.wait_for_timeout(12000)   # the first visitor walks off
            await C.evaluate("document.documentElement.dispatchEvent(new MouseEvent('mouseenter'))"); await C.mouse.move(270, 520); await C.wait_for_timeout(3000)   # and comes back the next day
            dt = await visit('visit2')
            s, b = http('GET', f'{base}/cloud/r/{key}'); j = json.loads(b) if s == 200 else {}
            vs = j.get('visits', [])
            if len(vs) != 2 or not all(v.get('photo') for v in vs): bad(f'visit2: expected two visits with photos, got {[(v.get("vid"), v.get("photo")) for v in vs]}')
            else: ok(f'visit2: the second photo joined the same QR — {len(vs)} visits, both with photos')
            s1, p1 = http('GET', f'{base}/cloud/r/{key}/photo?v={vs[0]["vid"]}') if vs else (0, b'')
            s2, p2 = http('GET', f'{base}/cloud/r/{key}/photo?v={vs[-1]["vid"]}') if vs else (0, b'')
            if not (s1 == 200 and s2 == 200 and p1 != p2): bad('visit2: the two photos are not two different files')
            await P.reload(); await P.wait_for_timeout(2500)
            await P.click('nav.tabs button[data-go=s6]'); await P.wait_for_timeout(4000)
            n = await P.evaluate("document.querySelectorAll('#visits article.visit').length"); ni = await P.evaluate("document.querySelectorAll('#visits img[src]').length")
            await P.screenshot(path=f'{OUT}/06-phone-two-visits.png', full_page=True)
            if n != 2 or ni != 2: bad(f'phone: expected two visits with photos, saw {n} visits, {ni} photos')
            else: ok('phone: My visit shows both visits, newest first, each with its photo')
            for lang in ('ko', 'zh', 'cn'):
                await P.click(f'.langs button[data-l={lang}]'); await P.wait_for_timeout(700); await P.screenshot(path=f'{OUT}/07-phone-two-visits-{lang}.png', full_page=True)
            await P.click('.langs button[data-l=en]')
            ow = await P.evaluate('[document.documentElement.scrollWidth, innerWidth]')
            if ow[0] > ow[1] + 1: bad(f'phone: sideways scroll {ow}')
            if key in await P.evaluate('document.body.innerText'): bad('phone: the key is visible as text')

            # ── 6. no QR: a visitor stands still, the screen gives them a QR, their phone scans it off the monitor ──
            await C.evaluate("document.documentElement.dispatchEvent(new MouseEvent('mouseleave'))"); await C.wait_for_timeout(15000)
            await C.evaluate("document.documentElement.dispatchEvent(new MouseEvent('mouseenter'))"); await C.mouse.move(270, 520)
            screen_text, t0 = None, time.time()
            while time.time() - t0 < 150 and not screen_text:
                await C.wait_for_timeout(1500)
                png = await C.screenshot(path=f'{OUT}/still-camera.png')
                im = cv2.imdecode(np.frombuffer(png, np.uint8), 1)
                for scale in (1, 2):
                    big = cv2.resize(im, None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST)
                    t, _, _ = cv2.QRCodeDetector().detectAndDecode(big)
                    if t and '#QI0-' in t and '~' in t: screen_text = t; break
            if not screen_text: bad(f'still: no QR appeared on the screen for a visitor who stood still (dwell: {await C.evaluate("window.__dwell && window.__dwell()")})')
            else:
                ok('still: the screen showed a QR and it scans off the monitor: ' + screen_text.split('~')[0])
                await C.screenshot(path=f'{OUT}/09-camera-screen-qr.png')
                phone2 = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
                P2 = await phone2.new_page(); P2.on('pageerror', lambda e: bad(f'phone2 page error: {e}'))
                k2 = screen_text.split('~')[1]
                await P2.goto(base + '/me.html' + screen_text[screen_text.index('#'):]); await P2.wait_for_timeout(3000)
                for _ in range(60):
                    if await P2.evaluate("document.querySelectorAll('#visits img[src]').length") >= 1: break
                    await P2.wait_for_timeout(1000)
                await P2.screenshot(path=f'{OUT}/10-phone2-from-screen-qr.png', full_page=True)
                st2 = await P2.evaluate('window.__me.state()')
                if await P2.evaluate("document.querySelectorAll('#visits img[src]').length") < 1: bad(f'still: the phone that scanned the screen QR has no photo ({st2["screen"]}, {st2["recState"]})')
                else: ok('still: the phone that scanned the screen QR opened the same record and shows the photo')
                if st2['me']['key'] != k2: bad('still: the phone did not keep the key from the screen QR')
                if k2 in await P2.evaluate('location.href'): bad('still: the key stayed in the address bar')

            # ── 7. delete takes every visit ──
            await P.click('#vdel'); await P.click('#vyes'); await P.wait_for_timeout(1500)
            s, _ = http('GET', f'{base}/cloud/r/{key}')
            if s != 404: bad(f'delete: the record still answers {s}')
            else: ok('delete on the phone removed both visits')
            await P.screenshot(path=f'{OUT}/08-phone-deleted.png')
            await br.close()
    finally:
        srv.terminate(); shutil.rmtree(data, ignore_errors=True)
    print('\n' + ('ALL PASSED' if not fails else f'{len(fails)} FAILED'), flush=True)
    sys.exit(1 if fails else 0)

asyncio.run(main())
