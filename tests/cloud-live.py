#!/usr/bin/env python3
"""The record service for real (7 Dec, Hayeon: "백엔드 먼저 진행해"): the Worker itself (cloud/worker.js) behind the exhibition server's queue.

   python3 tests/cloud-live.py                 # runs the Worker locally in Cloudflare's own runtime (wrangler dev, needs npx)
   QI_CLOUD_URL=https://qi-record.<acct>.workers.dev QI_CLOUD_TOKEN=… python3 tests/cloud-live.py   # after cloud/deploy.sh

A visit goes in the way the Aurascope sends it (POST /api/cloud/record and /photo on scripts/serve.py → its queue → the Worker),
then comes back the way a phone reads it (GET /r/<key> and the photo, from the page's own origin), a second visit joins the same
key, a wrong token and a stranger's origin are refused, and DELETE leaves nothing. It uses a fresh random key every run and
deletes what it wrote, so it can be run against the real service."""
import json, os, secrets, signal, socket, subprocess, sys, tempfile, time, urllib.error, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ORIGIN = 'https://shimyawn.github.io'
fails = []
def ok(m): print('  ok ', m, flush=True)
def bad(m): fails.append(m); print('  FAIL', m, flush=True)
def port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
def req(method, url, body=None, headers=None):
    r = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(r, timeout=20) as x: return x.status, x.read(), dict(x.headers)
    except urllib.error.HTTPError as e: return e.code, e.read(), dict(e.headers)
def wait(url, sec=60):
    t = time.time()
    while time.time() - t < sec:
        try: urllib.request.urlopen(url, timeout=2); return True
        except urllib.error.HTTPError: return True
        except Exception: time.sleep(.5)
    return False

procs = []
def real_jpeg():
    """a small real photo, made here (no camera image is ever used by a test)"""
    try: from PIL import Image
    except ImportError: return b'\xff\xd8\xff\xe0' + b'\0' * 4000 + b'\xff\xd9'   # without Pillow the server only checks the JPEG start
    import io
    im = Image.new('RGB', (480, 640), (120, 140, 170)); b = io.BytesIO(); im.save(b, 'JPEG', quality=80); return b.getvalue()
def main():
    url, token = os.environ.get('QI_CLOUD_URL', '').rstrip('/'), os.environ.get('QI_CLOUD_TOKEN', '')
    if not url:   # the Worker in Cloudflare's own runtime, on this machine, with a throwaway bucket and token
        token = 't' * 43; wp = port(); state = tempfile.mkdtemp(prefix='qi-wrangler-')
        open(os.path.join(ROOT, 'cloud', '.dev.vars'), 'w').write(f'QI_CLOUD_TOKEN={token}\n')
        procs.append(subprocess.Popen(['npx', '--yes', 'wrangler@4', 'dev', '--local', '--port', str(wp), '--persist-to', state, '--var', f'QI_ORIGIN:{ORIGIN}'],
                                      cwd=os.path.join(ROOT, 'cloud'), stdout=open('/tmp/qi-wrangler.log', 'w'), stderr=subprocess.STDOUT, start_new_session=True))
        url = f'http://127.0.0.1:{wp}'
        if not wait(url + '/r/AAAAAAAAAAAAAAAAAAAAAA', 180): sys.exit('the local Worker did not start: /tmp/qi-wrangler.log')
        ok(f'the Worker runs locally ({url})')
    else: ok(f'the deployed Worker: {url}')

    # the exhibition server, forwarding to that Worker
    sp = port(); data = tempfile.mkdtemp(prefix='qi-live-')
    env = dict(os.environ, UC_DATA=data, QI_CLOUD_URL=url, QI_CLOUD_TOKEN=token, QI_CLOUD_ALLOW_HTTP='1')
    procs.append(subprocess.Popen([sys.executable, os.path.join(ROOT, 'scripts', 'serve.py'), str(sp), '127.0.0.1'], cwd=ROOT, env=env,
                                  stdout=open('/tmp/qi-live-serve.log', 'w'), stderr=subprocess.STDOUT, start_new_session=True))
    base = f'http://127.0.0.1:{sp}'
    if not wait(base + '/me.html'): sys.exit('serve.py did not start: /tmp/qi-live-serve.log')

    key = secrets.token_urlsafe(16)[:22].replace('=', 'A'); jpg = real_jpeg()
    v1 = str(int(time.time() * 1000))
    rec = {'v': 1, 'at': time.strftime('%Y-%m-%dT%H:%M:%S+08:00'), 'stem': '壬', 'name': 'Live test', 'pass': 'QI0-8-Live', 'byClothes': True, 'with': [], 'entered': True, 'until': '2027-01-18'}
    s1, _, _ = req('POST', f'{base}/api/cloud/record?k={key}&v={v1}', json.dumps(rec).encode(), {'Content-Type': 'application/json'})
    s2, _, _ = req('POST', f'{base}/api/cloud/photo?k={key}&v={v1}', jpg, {'Content-Type': 'image/jpeg'})
    (ok if s1 < 300 and s2 < 300 else bad)(f'the Aurascope hands a visit to the exhibition server ({s1}, {s2})')

    phone = {'Origin': ORIGIN}
    t = time.time(); got = None
    while time.time() - t < 60:
        s, b, h = req('GET', f'{url}/r/{key}', headers=phone)
        if s == 200 and json.loads(b).get('photo'): got = json.loads(b); break
        time.sleep(1)
    if not got: bad('the record never reached the Worker (queue: /tmp/qi-live-serve.log)'); return
    ok(f'a phone reads the record from the Worker ({round(time.time() - t, 1)} s after the visit)')
    (ok if got.get('stem') == '壬' and got.get('photo') else bad)(f'the record has the stem and a photo: {str(got)[:120]}')
    (ok if h.get('Access-Control-Allow-Origin') == ORIGIN else bad)(f'CORS allows the page: {h.get("Access-Control-Allow-Origin")}')
    s, b, h = req('GET', f'{url}/r/{key}/photo?v={v1}', headers=phone)
    (ok if s == 200 and b[:2] == b'\xff\xd8' else bad)(f'the photo comes back ({s}, {len(b)} bytes, no-store: {"no-store" in h.get("Cache-Control", "")})')

    v2 = str(int(time.time() * 1000) + 5)
    req('POST', f'{base}/api/cloud/record?k={key}&v={v2}', json.dumps({**rec, 'at': time.strftime('%Y-%m-%dT%H:%M:%S+08:00')}).encode(), {'Content-Type': 'application/json'})
    t = time.time(); n = 0
    while time.time() - t < 60:
        s, b, _ = req('GET', f'{url}/r/{key}', headers=phone); n = len(json.loads(b).get('visits', [])) if s == 200 else 0
        if n >= 2: break
        time.sleep(1)
    (ok if n >= 2 else bad)(f'a second visit joins the same key ({n} visits)')

    s, _, _ = req('PUT', f'{url}/r/{key}', b'{}', {'Authorization': 'Bearer wrong', 'Content-Type': 'application/json'})
    (ok if s in (401, 403) else bad)(f'a wrong token cannot write ({s})')
    s, _, h = req('GET', f'{url}/r/{key}', headers={'Origin': 'https://evil.example'})
    (ok if h.get('Access-Control-Allow-Origin') != 'https://evil.example' else bad)('a stranger’s site gets no CORS answer')

    s, _, _ = req('DELETE', f'{url}/r/{key}', headers=phone)
    s2, _, _ = req('GET', f'{url}/r/{key}', headers=phone)
    (ok if s < 300 and s2 in (404, 410) else bad)(f'Delete leaves nothing ({s} → {s2})')

try: main()
finally:
    for p in procs:
        try: os.killpg(p.pid, signal.SIGTERM)
        except Exception: pass
    try: os.unlink(os.path.join(ROOT, 'cloud', '.dev.vars'))
    except Exception: pass
print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED'); sys.exit(1 if fails else 0)
