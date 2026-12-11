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
if LAN:   # (QA 10 Dec) on a VPN / isolated subnet this machine cannot connect to its own LAN address: those cases are then skipped, not failed
    try:
        with socket.create_connection((LAN, S.port), timeout=3):
            pass
    except OSError:
        print(f"  (this machine cannot reach its own address {LAN} — a VPN or an isolated network; the phone-from-the-LAN cases are skipped)")
        LAN = None
logs = []


def screens_post_and_phone_reads():
    st, j, _ = S.json("POST", f"/api/cloud/record?k={KEY}", {"v": 1, "stem": "壬", "name": "Hana", "pass": "QI1-1b53822-380516002006-Hana", "byClothes": False,
                                                            "with": [{"name": "Jun", "stem": "甲", "relation": "fed"}], "entered": True, "at": "2026-12-10T14:03:00+08:00"})
    assert st == 200 and j["result"] == "stored", (st, j)
    st, b, _ = S.call("POST", f"/api/cloud/photo?k={KEY}", jpeg(), {"Content-Type": "image/jpeg"})
    assert st == 200, (st, b)
    st, j, h = S.json("GET", f"/cloud/r/{KEY}")
    assert st == 200 and j["stem"] == "壬" and j["photo"] is True and j["with"][0]["relation"] == "fed", j
    assert "pass" not in j, "#2: a birthday pass (QI1) must never be kept: it gives back the birth date"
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
    assert set(j) <= {"v", "at", "stem", "name", "pass", "byClothes", "with", "entered", "until", "photo", "vid", "visits"}, j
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


KEY3 = "HoLdHoLdHoLdHoLdHoLd_1"
KEY4 = "HoLdHoLdHoLdHoLdHoLd_2"


def stand_paths(key):
    import hashlib
    h = hashlib.sha256(key.encode()).hexdigest()
    return os.path.join(data, "cloud", h[:2], h, "0")      # 6 Dec: <h>/<visit>.json — a call without ?v= is visit 0


def held_until_scanned():
    """#3: a visitor without their own QR is kept on hold; their phone's first read claims it; unclaimed, it goes"""
    st, j, _ = S.json("POST", f"/api/cloud/record?k={KEY3}&hold=1", {"stem": "庚", "name": "Anonymous 1", "pass": "QI0-6-Anonymous%201", "byClothes": True})
    assert st == 200 and j["result"] == "held", j
    st, j, _ = S.call("POST", f"/api/cloud/photo?k={KEY3}&hold=1", jpeg(), {"Content-Type": "image/jpeg"})
    base = stand_paths(KEY3)
    assert os.path.exists(base + ".hold.json") and os.path.exists(base + ".hold.jpg") and not os.path.exists(base + ".json")
    st, j, _ = S.json("GET", f"/cloud/r/{KEY3}", host=LAN or "127.0.0.1")
    assert st == 200 and j["name"] == "Anonymous 1" and j["photo"] is True and j["pass"] == "QI0-6-Anonymous%201", (st, j)
    assert os.path.exists(base + ".json") and not os.path.exists(base + ".hold.json")
    # claimed: a later held write is a live write
    st, j, _ = S.json("POST", f"/api/cloud/record?k={KEY3}&hold=1", {"stem": "庚", "name": "Anonymous 1", "entered": True})
    assert j["result"] == "stored", j
    # never scanned: an old hold is deleted on read
    S.json("POST", f"/api/cloud/record?k={KEY4}&hold=1", {"stem": "甲"})
    b4 = stand_paths(KEY4)
    old = time.time() - 31 * 60
    os.utime(b4 + ".hold.json", (old, old))
    assert S.call("GET", f"/cloud/r/{KEY4}")[0] == 404 and not os.path.exists(b4 + ".hold.json")


test("#3 a visitor without their own QR is held until their phone opens it; unclaimed, it is deleted", held_until_scanned)


def deleted_stays_deleted():
    """#5: a queued or late upload cannot bring a deleted record back"""
    S.json("POST", f"/api/cloud/record?k={KEY4}", {"stem": "甲", "name": "Hana"})
    assert S.call("DELETE", f"/cloud/r/{KEY4}", host=LAN or "127.0.0.1")[0] == 200
    assert S.json("POST", f"/api/cloud/record?k={KEY4}", {"stem": "甲", "entered": True})[1]["result"] == "deleted"
    st, _, _ = S.call("POST", f"/api/cloud/photo?k={KEY4}", jpeg(), {"Content-Type": "image/jpeg"})
    assert S.call("GET", f"/cloud/r/{KEY4}")[0] == 404 and S.call("GET", f"/cloud/r/{KEY4}/photo")[0] == 404


test("#5 a deleted record cannot come back", deleted_stays_deleted)


def old_record_not_rewritten():
    """#7: a leaked key cannot put someone else on another person's page"""
    K = "ReWrItEReWrItEReWrItE1"
    S.json("POST", f"/api/cloud/record?k={K}", {"stem": "甲", "name": "Hana"})
    assert S.json("POST", f"/api/cloud/record?k={K}", {"stem": "甲", "name": "Hana", "entered": True})[1]["result"] == "stored"
    old = time.time() - 31 * 60
    os.utime(stand_paths(K) + ".json", (old, old))
    assert S.json("POST", f"/api/cloud/record?k={K}", {"stem": "庚", "name": "Mallory"})[1]["result"] == "kept"
    assert S.json("GET", f"/cloud/r/{K}")[1]["name"] == "Hana"


test("#7 a record older than 30 minutes is not rewritten", old_record_not_rewritten)


def later_visits_join_the_same_qr():
    """6 Dec (Hayeon): a photo taken on a later visit with the same QR goes to the same page, beside the first"""
    K = "SaMeQrSaMeQrSaMeQrSa01"
    S.json("POST", f"/api/cloud/record?k={K}&v=1765350000000", {"stem": "壬", "name": "Hana"})
    S.call("POST", f"/api/cloud/photo?k={K}&v=1765350000000", jpeg(), {"Content-Type": "image/jpeg"})
    folder = os.path.dirname(stand_paths(K))
    old = time.time() - 24 * 3600
    for n in os.listdir(folder):
        os.utime(os.path.join(folder, n), (old, old))
    assert S.json("POST", f"/api/cloud/record?k={K}&v=1765350000000", {"stem": "庚", "name": "Mallory"})[1]["result"] == "kept"
    assert S.json("POST", f"/api/cloud/record?k={K}&v=1765436400000", {"stem": "壬", "name": "Hana", "entered": True})[1]["result"] == "stored"
    S.call("POST", f"/api/cloud/photo?k={K}&v=1765436400000", jpeg(), {"Content-Type": "image/jpeg"})
    st, j, _ = S.json("GET", f"/cloud/r/{K}")
    assert st == 200 and j["v"] == 2 and [(v["vid"], v["name"], v["photo"]) for v in j["visits"]] == [("1765350000000", "Hana", True), ("1765436400000", "Hana", True)], j
    assert S.call("GET", f"/cloud/r/{K}/photo?v=1765350000000")[0] == 200 and S.call("GET", f"/cloud/r/{K}/photo?v=99")[0] == 404
    assert S.call("GET", f"/cloud/r/{K}?v=x")[0] == 400 and S.json("POST", f"/api/cloud/record?k={K}&v=x", {"stem": "甲"})[0] == 400
    assert S.call("DELETE", f"/cloud/r/{K}")[0] == 200 and S.call("GET", f"/cloud/r/{K}")[0] == 404 and not os.path.exists(folder)


test("6 Dec: a later visit with the same QR is added beside the first, with its own photo", later_visits_join_the_same_qr)


def only_misses_count():
    """#9: a phone reading its own record over and over is never slowed; guessing is"""
    if not LAN:
        print("      (skipped: no non-loopback address on this machine)")
        return
    K = "ReAdOwNReAdOwNReAdOwN1"
    S.json("POST", f"/api/cloud/record?k={K}", {"stem": "庚"})
    for _ in range(140):
        st = S.call("GET", f"/cloud/r/{K}", host=LAN)[0]
    assert st == 200, st
    for i in range(125):
        st = S.call("GET", f"/cloud/r/NoSuchKeyNoSuchKey{i:04d}", host=LAN)[0]
    assert st == 429, st




def foreign_origin_and_host_refused():
    """#11: a page elsewhere cannot write to this server, and a name pointed at it (DNS rebinding) is refused"""
    st, _, _ = S.call("POST", "/api/cloud/switch", b'{"on":false}', {"Content-Type": "text/plain", "Origin": "https://evil.example"})
    assert st == 403, st
    st, _, _ = S.call("POST", f"/api/cloud/record?k={KEY}", '{"stem":"甲"}'.encode(), {"Content-Type": "text/plain", "Origin": "null"})
    assert st == 403, st
    assert S.json("GET", "/api/cloud/status")[1]["on"] is True
    st, _, _ = S.call("GET", "/api/cloud/status", headers={"Host": f"evil.example:{S.port}"})
    assert st == 403, st
    st, _, _ = S.call("GET", "/api/cloud/status", headers={"Host": f"127.0.0.1:{S.port + 1}"})
    assert st == 403, st
    # the screens' own pages, and a phone on the same Wi-Fi, still work
    st, _, _ = S.call("POST", "/api/cloud/switch", b'{"on":true}', {"Content-Type": "application/json", "Origin": f"http://localhost:{S.port}", "Host": f"localhost:{S.port}"})
    assert st == 200, st
    if LAN:
        S.json("POST", f"/api/cloud/record?k={KEY3}", {"stem": "庚"})
        st, _, _ = S.call("GET", f"/cloud/r/{KEY3}", headers={"Origin": f"http://{LAN}:{S.port}"}, host=LAN)
        assert st == 200, st
        st, _, _ = S.call("DELETE", f"/cloud/r/{KEY3}", headers={"Origin": f"http://{LAN}:{S.port}"}, host=LAN)
        assert st == 200, st
        st, _, _ = S.call("DELETE", f"/cloud/r/{KEY3}", headers={"Origin": "https://evil.example"}, host=LAN)
        assert st == 403, st


test("#11 a foreign Origin or Host is refused; the screens and a phone on the Wi-Fi still work", foreign_origin_and_host_refused)
test("#9 only answers of 'not found' count toward a phone's limit", only_misses_count)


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
    env = {"QI_CLOUD_URL": f"http://127.0.0.1:{dead}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1"}
    A = Server(d, env)
    try:
        assert A.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "壬", "name": "Hana"})[1]["result"] == "queued"
        assert A.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "壬", "name": "Hana", "entered": True})[1]["result"] == "queued"
        A.call("POST", f"/api/cloud/photo?k={KEY}", jpeg(), {"Content-Type": "image/jpeg"})
        time.sleep(.5)
        st = A.json("GET", "/api/cloud/status")[1]
        assert st["mode"] == "cloud" and st["queue"] == 2, st      # the second record replaced the first
        assert st["lastError"] and "offline" in st["lastError"], st
        assert A.call("GET", f"/cloud/r/{KEY}")[0] == 404           # no stand-in while a service is set; the service is out of reach → "not here yet"
    finally:
        logs.append(A.stop())
    # the service comes back: a fake one that remembers what it was given
    got = []

    agents = []

    class Fake(http.server.BaseHTTPRequestHandler):
        def do_PUT(self):
            n = int(self.headers.get("Content-Length", 0))
            agents.append(self.headers.get("User-Agent"))
            got.append((self.path, self.headers.get("Authorization"), self.headers.get("Content-Type"), self.rfile.read(n)))
            self.send_response(200)
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")

        def log_message(self, *a):
            pass

    fake = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fake)
    threading.Thread(target=fake.serve_forever, daemon=True).start()
    B = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{fake.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1"})
    try:
        for _ in range(60):
            if B.json("GET", "/api/cloud/status")[1]["queue"] == 0:
                break
            time.sleep(.1)
        assert B.json("GET", "/api/cloud/status")[1]["queue"] == 0
        paths = sorted(p for p, *_ in got)
        assert paths == sorted([f"/r/{KEY}?v=0", f"/r/{KEY}/photo?v=0"]), paths
        assert all(a == "Bearer " + TOKEN for _, a, _, _ in got)
        rec = json.loads([b for p, _, _, b in got if p == f"/r/{KEY}?v=0"][0])
        assert rec["entered"] is True and rec["name"] == "Hana", rec
        assert set(agents) == {"qi-record-pc/1"}, agents
    finally:
        logs.append(B.stop())
        fake.shutdown()
    names = all_names(d)
    assert not any(KEY in n for n in names), names
    shutil.rmtree(d, ignore_errors=True)


test("offline, the queue waits on disk, survives a restart, and goes out when the service is back", queue_survives_restart)


def answering(code, seen=None):
    """a fake record service that answers every PUT with this code"""
    class H(http.server.BaseHTTPRequestHandler):
        def do_PUT(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            if seen is not None:
                seen.append(dict(self.headers))
            self.send_response(code)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def wait_status(T, cond, n=60):
    s = None
    for _ in range(n):
        s = T.json("GET", "/api/cloud/status")[1]
        if cond(s):
            return s
        time.sleep(.1)
    return s


def refused_jobs_are_dropped():
    d = tempfile.mkdtemp()
    srv = answering(409)
    C = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{srv.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1"})
    try:
        C.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})
        s = wait_status(C, lambda s: s["queue"] == 0)
        assert s["queue"] == 0 and s["dropped"] == 1 and s["droppedCodes"] == {"409": 1} and "409" in s["lastError"], s
    finally:
        logs.append(C.stop())
        srv.shutdown()
        shutil.rmtree(d, ignore_errors=True)


def forbidden_is_kept_and_retried():
    """#8: a wrong token or a Cloudflare rule (401/403) must not lose the day's records"""
    d = tempfile.mkdtemp()
    seen = []
    srv = answering(403, seen)
    C = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{srv.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1"})
    try:
        C.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})
        s = wait_status(C, lambda s: s["lastError"] and "403" in s["lastError"])
        time.sleep(.5)
        s = C.json("GET", "/api/cloud/status")[1]
        assert s["queue"] == 1 and s["dropped"] == 0 and "403" in s["lastError"], s
        assert seen and seen[0].get("User-Agent") == "qi-record-pc/1", seen
    finally:
        logs.append(C.stop())
        srv.shutdown()
        shutil.rmtree(d, ignore_errors=True)


def http_service_refused():
    """#12: the token and keys never travel in the clear"""
    d = tempfile.mkdtemp()
    C = Server(d, {"QI_CLOUD_URL": "http://example.com", "QI_CLOUD_TOKEN": TOKEN})
    try:
        assert C.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})[1]["result"] == "queued"
        time.sleep(.4)
        s = C.json("GET", "/api/cloud/status")[1]
        assert s["urlError"] and "https" in s["urlError"] and s["queue"] == 1 and s["sent"] == 0, s
    finally:
        logs.append(C.stop())
        shutil.rmtree(d, ignore_errors=True)


test("a job the service refuses for good (409) is dropped and counted, not retried forever", refused_jobs_are_dropped)
test("#8 a 403 (wrong token, a Cloudflare rule) is kept and tried again; the computer says who it is", forbidden_is_kept_and_retried)
test("#12 a record service that is not https:// gets nothing", http_service_refused)


def flaky_service():
    """8 Dec: a fake record service whose behaviour the test changes: 'down' (refuses connections by not existing yet is not
    possible on a fixed port, so 'cut' answers half a response and hangs up), 'ok' answers 200 and 404 on /health"""
    state = {"mode": "cut", "puts": 0}

    class H(http.server.BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def do_PUT(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            if state["mode"] == "cut":          # promises 100 bytes, sends 5, hangs up: http.client.IncompleteRead in the sender
                self.send_response(200)
                self.send_header("Content-Length", "100")
                self.end_headers()
                self.wfile.write(b"{\"ok\"")
                self.wfile.flush()
                self.close_connection = True
                return
            state["puts"] += 1
            self.send_response(200)
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"{}")

        def do_GET(self):                       # an older Worker without /health: 404 still means it is reached
            self.send_response(404)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, state


def health_and_recovery():
    d = tempfile.mkdtemp()
    srv, state = flaky_service()
    C = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{srv.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1"})
    try:
        C.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})
        s = wait_status(C, lambda s: s["health"] == "offline")
        assert s["health"] == "offline" and s["queue"] == 1 and s["reachable"] is False and "cut off" in s["lastError"], s
        h = C.json("GET", "/api/health")[1]
        assert not h["ok"] and any("not reached" in p for p in h["problems"]) and h["data"]["writable"], h
        out = subprocess.run([sys.executable, os.path.join(HERE, "..", "scripts", "qi-status.py"), str(C.port)], capture_output=True, text=True, timeout=30)
        assert out.returncode == 1 and "NOT REACHED" in out.stdout and KEY not in out.stdout and TOKEN not in out.stdout, out.stdout
        # the service is back: the same sender thread (it survived the broken answers) sends the job
        state["mode"] = "ok"
        C.json("POST", f"/api/cloud/record?k={KEY2}", {"stem": "乙"})      # a new job wakes the sender
        s = wait_status(C, lambda s: s["queue"] == 0, n=150)
        assert s["queue"] == 0 and s["health"] == "ok" and s["reachable"] is True and s["sent"] == 2 and not s["lastError"], s
        h = C.json("GET", "/api/health?probe=1")[1]
        assert h["ok"] and h["probe"]["ok"] and h["probe"]["status"] == 404, h
        out = subprocess.run([sys.executable, os.path.join(HERE, "..", "scripts", "qi-status.py"), str(C.port)], capture_output=True, text=True, timeout=30)
        assert out.returncode == 0 and "all well" in out.stdout, out.stdout
        ip = LAN      # None when this machine cannot reach its own address
        if ip:
            assert C.call("GET", "/api/health", host=ip)[0] == 403, "a phone cannot read the health"
    finally:
        text = C.stop()
        logs.append(text)
        srv.shutdown()
        shutil.rmtree(d, ignore_errors=True)
    assert "cannot be reached" in text and "reachable again" in text, text


def port_in_use():
    d = tempfile.mkdtemp()
    C = Server(d)
    try:
        e = {k: v for k, v in os.environ.items() if not k.startswith("QI_")}
        e.update({"UC_DATA": d})
        out = subprocess.run([sys.executable, SERVE, str(C.port)], env=e, capture_output=True, text=True, timeout=20)
        assert out.returncode == 2 and "cannot be used" in out.stdout and "Traceback" not in out.stdout + out.stderr, (out.stdout, out.stderr)
    finally:
        logs.append(C.stop())
        shutil.rmtree(d, ignore_errors=True)
    out = subprocess.run([sys.executable, os.path.join(HERE, "..", "scripts", "qi-status.py"), str(free_port())], capture_output=True, text=True, timeout=30)
    assert out.returncode == 2 and "does not answer" in out.stdout, out.stdout


test("8 Dec: health says offline while the service is unreachable or cuts answers off, the sender survives it, and recovers", health_and_recovery)
test("8 Dec: a port already in use gets a clear sentence, not a traceback; the status command says when nothing runs", port_in_use)


def stuck_job_does_not_block():
    """8 Dec (QA round 1b): a job the service keeps answering 500 waits on its own; later jobs go out; after QI_QUEUE_DAYS it is given up"""
    d = tempfile.mkdtemp()
    got = []

    class H(http.server.BaseHTTPRequestHandler):
        def do_PUT(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            bad = KEY in self.path
            if not bad:
                got.append(self.path)
            self.send_response(500 if bad else 200)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    C = Server(d, {"QI_CLOUD_URL": f"http://127.0.0.1:{srv.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1",
                   "QI_QUEUE_DAYS": str(4 / 86400)})       # four seconds, for the test
    try:
        C.json("POST", f"/api/cloud/record?k={KEY}", {"stem": "甲"})
        time.sleep(.3)
        C.json("POST", f"/api/cloud/record?k={KEY2}", {"stem": "乙"})
        for _ in range(40):
            if got:
                break
            time.sleep(.1)
        assert got == [f"/r/{KEY2}?v=0"], got                           # the later job went out while the first one waits
        s = wait_status(C, lambda s: s["queue"] == 0, n=120)
        assert s["queue"] == 0 and s["droppedCodes"].get("expired") == 1, s
    finally:
        text = C.stop()
        logs.append(text)
        srv.shutdown()
        shutil.rmtree(d, ignore_errors=True)
    assert "given up" in text, text


test("8 Dec: one job the service keeps refusing (500) does not hold back the others, and is given up after QI_QUEUE_DAYS", stuck_job_does_not_block)



def after_the_last_day():
    """#10: once QI_UNTIL has passed, the stand-in and the queue are wiped at start; a visitor can still delete"""
    d = tempfile.mkdtemp()
    os.makedirs(os.path.join(d, "cloud", "ab"))
    os.makedirs(os.path.join(d, "cloud-queue"))
    for f in (os.path.join(d, "cloud", "ab", "ab00.json"), os.path.join(d, "cloud-queue", "x.job")):
        with open(f, "w") as fh:
            fh.write("{}")
    C = Server(d, {"QI_UNTIL": "2000-01-01"})
    try:
        assert not os.path.exists(os.path.join(d, "cloud", "ab", "ab00.json")) and not os.path.exists(os.path.join(d, "cloud-queue", "x.job"))
        assert C.call("GET", f"/cloud/r/{KEY}")[0] == 410
        assert C.call("DELETE", f"/cloud/r/{KEY}")[0] == 200
    finally:
        logs.append(C.stop())
        shutil.rmtree(d, ignore_errors=True)


test("#10 after the last day the computer's copies are wiped at start, and delete still answers", after_the_last_day)


KEY5 = "DeLeTeMeDeLeTeMeDeL_05"
KEY6 = "DeLeTeMeDeLeTeMeDeL_06"


def photo_files(root, code):
    import glob as _g
    return _g.glob(os.path.join(root, "*", "photos", f"*-{code}.jpg"))


def keep_photo(T, code, key):
    """the Aurascope's two posts: the visit row (with the key, kept as rec) and the photo kept for the exhibition's record"""
    assert T.json("POST", "/api/record", {"event": "shot", "code": code, "stem": "壬", "hanja": "壬水", "element": "水", "key": key})[0] == 200
    assert T.call("POST", f"/api/photo?c={code}&stem=%E5%A3%AC&keep=1", jpeg(320, 240), {"Content-Type": "image/jpeg"})[0] == 200


def wait_for(cond, n=80):
    for _ in range(n):
        if cond():
            return True
        time.sleep(.1)
    return cond()


def standin_delete_reaches_local_photo():
    """a visitor's Delete on their page removes the exhibition computer's own photo too, and its backup copy, at once (stand-in)"""
    d, b = tempfile.mkdtemp(), tempfile.mkdtemp()
    T = Server(d, {"UC_BACKUP_DIR": b})
    try:
        keep_photo(T, "del0code1", KEY5)
        assert T.json("POST", f"/api/cloud/record?k={KEY5}", {"stem": "壬", "name": "Hana"})[1]["result"] == "stored"
        assert wait_for(lambda: photo_files(d, "del0code1") and photo_files(b, "del0code1")), "the photo was not kept"
        st, _, _ = T.call("DELETE", f"/cloud/r/{KEY5}", host=LAN or "127.0.0.1")
        assert st == 200, st
        assert wait_for(lambda: not photo_files(d, "del0code1") and not photo_files(b, "del0code1")), "the local photo is still there"
        day = time.strftime("%Y-%m-%d")
        assert wait_for(lambda: any(json.loads(x).get("event") == "photo-deleted" and json.loads(x).get("code") == "del0code1"
                                    for x in open(os.path.join(d, day, "visitors.jsonl"), encoding="utf-8") if x.strip()))
        st = T.json("GET", "/api/cloud/status")[1]
        assert st["localDeleted"] >= 1, st
    finally:
        log = T.stop()
    for root in (d, b):
        assert not any(KEY5 in n for n in all_names(root)) and KEY5.encode() not in all_text(root)
    assert KEY5 not in log
    shutil.rmtree(d, ignore_errors=True)
    shutil.rmtree(b, ignore_errors=True)


test("stand-in: Delete on the page removes this computer's photo and its backup copy", standin_delete_reaches_local_photo)


def cloud_deleted_feed_reaches_local_photo():
    """with the real service: the computer asks GET /deleted (token only) and deletes its own copy of each photo listed"""
    import hashlib
    rec = hashlib.sha256(KEY6.encode()).hexdigest()[:12]
    asked = []

    class Svc(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            asked.append((self.path, self.headers.get("Authorization")))
            ok = self.path.startswith("/deleted") and self.headers.get("Authorization") == "Bearer " + TOKEN
            body = json.dumps({"recs": [rec, "not-a-rec"], "now": 1765000000123} if ok else {"error": "no"}).encode()
            self.send_response(200 if ok else 401)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_PUT(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            self.send_response(200)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def log_message(self, *a):
            pass

    svc = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Svc)
    threading.Thread(target=svc.serve_forever, daemon=True).start()
    d, b = tempfile.mkdtemp(), tempfile.mkdtemp()
    env = {"QI_CLOUD_URL": f"http://127.0.0.1:{svc.server_address[1]}", "QI_CLOUD_TOKEN": TOKEN, "QI_CLOUD_ALLOW_HTTP": "1",
           "QI_DELETED_POLL": "1", "UC_BACKUP_DIR": b}
    T = Server(d, env)
    try:
        keep_photo(T, "del0code2", KEY6)
        keep_photo(T, "keep0code", "KeEpKeEpKeEpKeEpKeEp_7")          # someone else's photo stays
        assert wait_for(lambda: not photo_files(d, "del0code2") and not photo_files(b, "del0code2"), 120), "the local photo is still there"
        assert wait_for(lambda: photo_files(d, "keep0code") and photo_files(b, "keep0code")), "another visitor's photo was deleted"   # (the second copy is written by the archive's thread: on a busy machine it can land late)
        assert asked and all(a == "Bearer " + TOKEN for _, a in asked) and asked[0][0] == "/deleted?since=0", asked
        assert wait_for(lambda: open(os.path.join(d, "cloud-queue", "deleted-since")).read().strip() == "1765000000123")
        assert wait_for(lambda: any(p == "/deleted?since=1765000000123" for p, _ in asked), 40), asked   # the next look starts from there
    finally:
        log = T.stop()
        svc.shutdown()
    for root in (d, b):
        assert not any(KEY6 in n for n in all_names(root)) and KEY6.encode() not in all_text(root)
    assert KEY6 not in log
    shutil.rmtree(d, ignore_errors=True)
    shutil.rmtree(b, ignore_errors=True)


test("cloud: the computer reads the service's /deleted and deletes its own photo of each visitor listed", cloud_deleted_feed_reaches_local_photo)


def photos_purged_after_the_last_day():
    """once QI_UNTIL has passed no photo stays on this computer, nor in the backup copy; QI_KEEP_LOCAL_PHOTOS=1 keeps them"""
    def seeded():
        d, b = tempfile.mkdtemp(), tempfile.mkdtemp()
        for root in (d, b):
            os.makedirs(os.path.join(root, "2026-12-10", "photos"))
            with open(os.path.join(root, "2026-12-10", "photos", "140300-壬-abcd1234.jpg"), "wb") as f:
                f.write(b"\xff\xd8\xff\xd9")
            with open(os.path.join(root, "2026-12-10", "visitors.jsonl"), "w") as f:
                f.write('{"event": "shot", "code": "abcd1234", "stem": "壬", "at": 1}\n')
        return d, b
    d, b = seeded()
    T = Server(d, {"QI_UNTIL": "2000-01-01", "UC_BACKUP_DIR": b})
    try:
        assert wait_for(lambda: not os.path.exists(os.path.join(d, "2026-12-10", "photos")) and not os.path.exists(os.path.join(b, "2026-12-10", "photos")))
        assert os.path.exists(os.path.join(d, "2026-12-10", "visitors.jsonl")), "the anonymous record stays"
    finally:
        log = T.stop()
    assert "photos deleted from this computer" in log, log
    shutil.rmtree(d, ignore_errors=True)
    shutil.rmtree(b, ignore_errors=True)
    d, b = seeded()
    T = Server(d, {"QI_UNTIL": "2000-01-01", "UC_BACKUP_DIR": b, "QI_KEEP_LOCAL_PHOTOS": "1"})
    try:
        time.sleep(1)
        assert photo_files(d, "abcd1234") and photo_files(b, "abcd1234"), "QI_KEEP_LOCAL_PHOTOS=1 must keep them"
    finally:
        T.stop()
    shutil.rmtree(d, ignore_errors=True)
    shutil.rmtree(b, ignore_errors=True)


test("after the last day every photo on this computer and in the backup copy is deleted (unless kept on purpose)", photos_purged_after_the_last_day)


def key_never_named_or_logged():
    assert not any(KEY in n or KEY2 in n for n in all_names(data)), "a file is named with a key"
    assert KEY.encode() not in all_text(data) and KEY2.encode() not in all_text(data), "a key was written into the record"
    for text in logs:
        assert KEY not in text and KEY2 not in text, "a key was printed in the server log"


test("no key in any file name, any kept file, or the server's log", key_never_named_or_logged)
shutil.rmtree(data, ignore_errors=True)
print(f"\n{passed} passed")
