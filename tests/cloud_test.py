"""Run: python3 tests/cloud_test.py
The visitor's record (docs/FLOW.md §3) through scripts/serve.py: the screens' posts, the stand-in that phones read and delete,
the queue to the record service surviving a restart, the switch — and that the key never shows in a file name or the server log."""
import http.server
import io
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SERVE = os.path.join(HERE, "..", "scripts", "serve.py")
KEY = "AbCdEfGhIjKlMnOpQrSt_-"
KEY2 = "ZyXwVuTsRqPoNmLkJiHg01"
TOKEN = "t" * 40
passed = 0


def test(name, fn):
    global passed
    fn()
    passed += 1
    print("  ok  " + name)


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def lan_ip():
    """this machine's own non-loopback address: a request from it is not 'local' to the server, like a phone's"""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            ip = s.getsockname()[0]
        return None if ip.startswith("127.") else ip
    except OSError:
        return None


def jpeg(w=1600, h=1200):
    try:
        from PIL import Image
        im = Image.new("RGB", (w, h), (200, 120, 60))
        out = io.BytesIO()
        exif = Image.Exif()
        exif[0x010F] = "SecretCam"       # Make
        im.save(out, "JPEG", quality=90, exif=exif)
        return out.getvalue()
    except ImportError:
        return b"\xff\xd8\xff\xe0" + b"\x00" * 1000 + b"\xff\xd9"


class Server:
    def __init__(self, data, env=None):
        self.port = free_port()
        self.data = data
        self.log = open(os.path.join(tempfile.gettempdir(), f"serve-{self.port}.log"), "w+")
        e = {k: v for k, v in os.environ.items() if not k.startswith("QI_")}
        e.update({"UC_DATA": data, "PYTHONUNBUFFERED": "1"}, **(env or {}))
        self.p = subprocess.Popen([sys.executable, SERVE, str(self.port), "0.0.0.0"], env=e, stdout=self.log, stderr=subprocess.STDOUT)
        for _ in range(100):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{self.port}/api/cloud/status", timeout=1).read()
                return
            except OSError:
                time.sleep(.1)
        raise RuntimeError("server did not start")

    def call(self, method, path, body=None, headers=None, host="127.0.0.1"):
        req = urllib.request.Request(f"http://{host}:{self.port}{path}", data=body, method=method, headers=headers or {})
        try:
            with urllib.request.urlopen(req, timeout=5) as r:
                return r.status, r.read(), dict(r.headers)
        except urllib.error.HTTPError as err:
            return err.code, err.read(), dict(err.headers)

    def json(self, method, path, obj=None, **kw):
        body = None if obj is None else json.dumps(obj).encode()
        st, b, h = self.call(method, path, body, {"Content-Type": "application/json"}, **kw)
        try:
            return st, json.loads(b.decode() or "null"), h
        except ValueError:
            return st, None, h

    def stop(self):
        self.p.terminate()
        self.p.wait(5)
        self.log.flush()
        self.log.seek(0)
        text = self.log.read()
        self.log.close()
        return text


def all_names(root):
    out = []
    for d, dirs, files in os.walk(root):
        out += dirs + files
    return out


def all_text(root):
    """every file's bytes under root, except the queue's own job files (which must hold the key until it is sent)"""
    chunks = []
    for d, _, files in os.walk(root):
        for f in files:
            if f.endswith(".job"):
                continue
            with open(os.path.join(d, f), "rb") as fh:
                chunks.append(fh.read())
    return b"\n".join(chunks)


print("cloud record (serve.py)")
data = tempfile.mkdtemp()
S = Server(data)
LAN = lan_ip()
logs = []


def screens_post_and_phone_reads():
    st, j, _ = S.json("POST", f"/api/cloud/record?k={KEY}", {"v": 1, "stem": "壬", "name": "Hana", "pass": "QI1-1b53822-380516002006-Hana", "byClothes": False,
                                                            "with": [{"name": "Jun", "stem": "甲", "relation": "fed"}], "entered": True, "at": "2026-12-10T14:03:00+08:00"})
    assert st == 200 and j["result"] == "stored", (st, j)
    st, b, _ = S.call("POST", f"/api/cloud/photo?k={KEY}", jpeg(), {"Content-Type": "image/jpeg"})
    assert st == 200, (st, b)
    st, j, h = S.json("GET", f"/cloud/r/{KEY}")
    assert st == 200 and j["stem"] == "壬" and j["photo"] is True and j["with"][0]["relation"] == "fed", j
    assert h.get("Cache-Control") == "no-store" and "noindex" in h.get("X-Robots-Tag", "") and h.get("X-Content-Type-Options") == "nosniff"
    st, b, h = S.call("GET", f"/cloud/r/{KEY}/photo")
    assert st == 200 and h["Content-Type"] == "image/jpeg" and b[:3] == b"\xff\xd8\xff"
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(b))
        assert max(im.size) <= 1080, im.size
        assert b"SecretCam" not in b and not im.getexif(), "metadata must be gone"
    except ImportError:
        pass


test("the screens post a record and a photo; the stand-in gives them back, small and without metadata", screens_post_and_phone_reads)


def bad_keys():
    for k in ["short", KEY + "x", "AbCdEfGhIjKlMnOpQrSt%2B%3D", "..%2F..%2Fetc%2Fpasswd12", KEY[:-1] + "%0A"]:
        st, _, _ = S.call("POST", f"/api/cloud/record?k={k}", '{"stem":"甲"}'.encode(), {"Content-Type": "application/json"})
        assert st == 400, (k, st)
        st, _, _ = S.call("GET", f"/cloud/r/{k}")
        assert st in (400, 404), (k, st)


test("a key that is not 22 base64url characters is refused", bad_keys)


def unknown_fields_dropped():
    S.json("POST", f"/api/cloud/record?k={KEY2}", {"stem": "甲", "birthday": "1995-03-12", "pillars": "甲子 乙丑 丙寅", "face": "hsl(1 2% 3%)", "name": "<i>x</i>" * 10,
                                                 "with": [{"name": "A", "relation": "loves", "x": 1}], "until": "2099-01-01"})
    st, j, _ = S.json("GET", f"/cloud/r/{KEY2}")
    assert st == 200
    assert set(j) <= {"v", "at", "stem", "name", "pass", "byClothes", "with", "entered", "until", "photo"}, j
    assert "<" not in j["name"] and len(j["name"]) <= 24 and j["until"] == "2027-01-18" and j["with"] == [{"name": "A"}], j


test("unknown fields (a birthday, pillars, a face colour) never get in; strings are short and clean", unknown_fields_dropped)


def oversize():
    st, _, _ = S.call("POST", f"/api/cloud/record?k={KEY}", json.dumps({"name": "x" * 9000}).encode(), {"Content-Type": "application/json"})
    assert st == 413, st
    st, _, _ = S.call("POST", f"/api/cloud/photo?k={KEY}", b"\x89PNG" + b"\x00" * 100, {"Content-Type": "image/jpeg"})
    assert st == 415, st
    st, _, _ = S.call("PUT", f"/cloud/r/{KEY}/photo", b"\xff\xd8\xff" + b"\x00" * (600 * 1024), {"Content-Type": "image/jpeg"})
    assert st == 413, st


test("too large, or not a JPEG, is refused", oversize)


def phones_reach_only_get_and_delete():
    if not LAN:
        print("      (skipped: no non-loopback address on this machine)")
        return
    st, j, _ = S.json("GET", f"/cloud/r/{KEY}", host=LAN)
    assert st == 200 and j["stem"] == "壬", (st, j)
    for method, path, body in [("PUT", f"/cloud/r/{KEY}", '{"stem":"甲"}'.encode()), ("POST", f"/api/cloud/record?k={KEY}", '{"stem":"甲"}'.encode()),
                               ("POST", "/api/cloud/switch", b'{"on":false}'), ("GET", "/api/cloud/status", None), ("GET", "/admin.html", None),
                               ("GET", "/js/record-cloud.js", None), ("DELETE", "/api/backup", None)]:
        st, _, _ = S.call(method, path, body, {"Content-Type": "application/json"}, host=LAN)
        assert st == 403, (method, path, st)
    st, j, _ = S.json("GET", f"/cloud/r/{KEY}", host=LAN)
    assert j["stem"] == "壬", "a phone's refused write must not have changed anything"


test("a phone may read and delete a record by its key, and do nothing else new", phones_reach_only_get_and_delete)


def put_needs_token_when_set():
    d = tempfile.mkdtemp()
    T = Server(d, {"QI_CLOUD_TOKEN": TOKEN})
    try:
        st, _, _ = T.call("PUT", f"/cloud/r/{KEY}", '{"stem":"甲"}'.encode(), {"Content-Type": "application/json"})
        assert st == 401, st
        st, _, _ = T.call("PUT", f"/cloud/r/{KEY}", '{"stem":"甲"}'.encode(), {"Content-Type": "application/json", "Authorization": "Bearer " + TOKEN})
        assert st == 200, st
    finally:
        logs.append(T.stop())
        shutil.rmtree(d, ignore_errors=True)


test("writing the stand-in directly needs the token when one is set", put_needs_token_when_set)


def delete_removes_both():
    st, _, _ = S.call("DELETE", f"/cloud/r/{KEY}", host=LAN or "127.0.0.1")
    assert st == 200, st
    assert S.call("GET", f"/cloud/r/{KEY}")[0] == 404 and S.call("GET", f"/cloud/r/{KEY}/photo")[0] == 404


test("delete removes the photo and the record at once", delete_removes_both)


def local_record_keeps_a_hash_only():
    st, _, _ = S.json("POST", "/api/record", {"event": "entered", "code": "abcd1234", "stem": "壬", "hanja": "壬水", "element": "水", "key": KEY})
    assert st == 200
    time.sleep(.6)
    day = time.strftime("%Y-%m-%d")
    with open(os.path.join(data, day, "visitors.jsonl"), encoding="utf-8") as f:
        line = [json.loads(x) for x in f if x.strip()][-1]
    import hashlib
    assert line.get("rec") == hashlib.sha256(KEY.encode()).hexdigest()[:12] and "key" not in line, line


test("the exhibition's own record keeps 12 characters of the key's hash, never the key", local_record_keeps_a_hash_only)


def switch_off():
    st, j, _ = S.json("POST", "/api/cloud/switch", {"on": False})
    assert st == 200 and j["on"] is False
    st, j, _ = S.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})
    assert st == 200 and j["result"] == "off", j
    assert S.call("GET", f"/cloud/r/{KEY}")[0] == 404
    S.json("POST", "/api/cloud/switch", {"on": True})
    assert S.json("GET", "/api/cloud/status")[1]["on"] is True


test("switched off, nothing is kept or sent", switch_off)
logs.append(S.stop())


def queue_survives_restart():
    d = tempfile.mkdtemp()
    dead = free_port()      # nothing listens here: the venue's internet is down
    env = {"QI_CLOUD_URL": f"http://127.0.0.1:{dead}", "QI_CLOUD_TOKEN": TOKEN}
    A = Server(d, env)
    try:
        assert A.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "壬", "name": "Hana"})[1]["result"] == "queued"
        assert A.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "壬", "name": "Hana", "entered": True})[1]["result"] == "queued"
        A.call("POST", f"/api/cloud/photo?k={KEY}", jpeg(), {"Content-Type": "image/jpeg"})
        time.sleep(.5)
        st = A.json("GET", "/api/cloud/status")[1]
        assert st["mode"] == "cloud" and st["queue"] == 2, st      # the second record replaced the first
        assert st["lastError"] and "offline" in st["lastError"], st
        assert A.call("GET", f"/cloud/r/{KEY}")[0] == 404           # no stand-in while a service is set
    finally:
        logs.append(A.stop())
    # the service comes back: a fake one that remembers what it was given
    got = []

    class Fake(http.server.BaseHTTPRequestHandler):
        def do_PUT(self):
            n = int(self.headers.get("Content-Length", 0))
            got.append((self.path, self.headers.get("Authorization"), self.headers.get("Content-Type"), self.rfile.read(n)))
            self.send_response(200)
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")

        def log_message(self, *a):
            pass

    fake = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
    threading.Thread(target=fake.serve_forever, daemon=True).start()
    B = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{fake.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN})
    try:
        for _ in range(60):
            if B.json("GET", "/api/cloud/status")[1]["queue"] == 0:
                break
            time.sleep(.1)
        assert B.json("GET", "/api/cloud/status")[1]["queue"] == 0
        paths = sorted(p for p, *_ in got)
        assert paths == sorted([f"/r/{KEY}", f"/r/{KEY}/photo"]), paths
        assert all(a == "Bearer " + TOKEN for _, a, _, _ in got)
        rec = json.loads([b for p, _, _, b in got if p == f"/r/{KEY}"][0])
        assert rec["entered"] is True and rec["name"] == "Hana", rec
    finally:
        logs.append(B.stop())
        fake.shutdown()
    names = all_names(d)
    assert not any(KEY in n for n in names), names
    shutil.rmtree(d, ignore_errors=True)


test("offline, the queue waits on disk, survives a restart, and goes out when the service is back", queue_survives_restart)


def refused_jobs_are_dropped():
    d = tempfile.mkdtemp()

    class No(http.server.BaseHTTPRequestHandler):
        def do_PUT(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            self.send_response(401)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), No)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    C = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{srv.server_address[1]}", "QI_CLOUD_TOKEN": "wrong" * 8})
    try:
        C.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})
        for _ in range(50):
            s = C.json("GET", "/api/cloud/status")[1]
            if s["queue"] == 0:
                break
            time.sleep(.1)
        assert s["queue"] == 0 and s["dropped"] == 1 and "401" in s["lastError"], s
    finally:
        logs.append(C.stop())
        srv.shutdown()
        shutil.rmtree(d, ignore_errors=True)


test("a job the service refuses for good is dropped, not retried forever", refused_jobs_are_dropped)


def key_never_named_or_logged():
    assert not any(KEY in n or KEY2 in n for n in all_names(data)), "a file is named with a key"
    assert KEY.encode() not in all_text(data) and KEY2.encode() not in all_text(data), "a key was written into the record"
    for text in logs:
        assert KEY not in text and KEY2 not in text, "a key was printed in the server log"


test("no key in any file name, any kept file, or the server's log", key_never_named_or_logged)
shutil.rmtree(data, ignore_errors=True)
print(f"\n{passed} passed")
