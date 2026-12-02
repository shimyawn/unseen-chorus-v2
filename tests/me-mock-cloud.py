#!/usr/bin/env python3
"""A stand-in for the record service (docs/FLOW.md §3), only to test me.html (2 Dec).
   python3 tests/me-mock-cloud.py 8095      → serves the repo's files and /cloud/r/<key>[/photo] (GET, DELETE)
The test driver sets what a key holds with POST /mock/<key> {"record": {...}|null, "photo": true|false, "status": 200|404|410|500}.
Nothing here is the real service: no token, no expiry, memory only."""
import io, json, os, re, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KEY = re.compile(r'^/cloud/r/([A-Za-z0-9_-]{22})(/photo)?$')
store, lock = {}, threading.Lock()

def sample_photo():
    try:
        from PIL import Image, ImageDraw
        im = Image.new('RGB', (720, 1080), (232, 226, 214)); d = ImageDraw.Draw(im)
        for y in range(1080): d.line([(0, y), (720, y)], fill=(int(200 + 40 * y / 1080), int(214 - 30 * y / 1080), int(236 - 60 * y / 1080)))
        d.ellipse([230, 260, 490, 560], fill=(120, 170, 230)); d.rectangle([200, 560, 520, 1080], fill=(40, 52, 80))
        d.rectangle([0, 1010, 720, 1080], fill=(246, 244, 239)); d.text((24, 1032), 'test photo · 氣色', fill=(20, 24, 36))
        b = io.BytesIO(); im.save(b, 'JPEG', quality=85); return b.getvalue()
    except Exception:
        return bytes.fromhex('ffd8ffe000104a46494600010100000100010000ffd9')
PHOTO = sample_photo()

class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def _json(self, code, obj):
        b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        m = KEY.match(self.path.split('?')[0])
        if not m: return super().do_GET()
        with lock: e = store.get(m.group(1))
        if not e or e.get('record') is None and e.get('status', 200) == 200: return self._json(404, {'error': 'none'})
        if e.get('status', 200) != 200: return self._json(e['status'], {'error': 'status'})
        if m.group(2):
            if not e.get('photo'): return self._json(404, {'error': 'no photo'})
            self.send_response(200); self.send_header('Content-Type', 'image/jpeg'); self.send_header('Content-Length', str(len(PHOTO))); self.end_headers(); self.wfile.write(PHOTO); return
        return self._json(200, dict(e['record'], photo=bool(e.get('photo'))))
    def do_DELETE(self):
        m = KEY.match(self.path.split('?')[0])
        if not m or m.group(2): return self._json(404, {'error': 'no'})
        with lock: store.pop(m.group(1), None)
        self.send_response(204); self.end_headers()
    def do_POST(self):
        m = re.match(r'^/mock/([A-Za-z0-9_-]{22})$', self.path)
        if not m: return self._json(404, {'error': 'no'})
        n = int(self.headers.get('Content-Length') or 0); body = json.loads(self.rfile.read(n) or b'{}')
        with lock: store[m.group(1)] = body
        return self._json(200, {'ok': True})

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8095
    ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
